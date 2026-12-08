const { initializeApp } = require("firebase-admin/app");
const { getDatabase } = require("firebase-admin/database");
const { createHmac } = require("node:crypto");
const logger = require("firebase-functions/logger");
const { defineSecret } = require("firebase-functions/params");
const { onRequest } = require("firebase-functions/v2/https");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { gradeAnswerWithGemini, validateGradeRequest } = require("./answer-grading");
const { shouldCloseRoom } = require("./room-lifecycle");

initializeApp();

const GRADING_RATE_LIMIT_PER_MINUTE = 30;
const GRADING_RATE_LIMIT_PER_DAY = 120;
const GRADING_RATE_LIMIT_RETENTION_MS = 2 * 24 * 60 * 60 * 1000;
const GEMINI_API_KEY = defineSecret("GEMINI_API_KEY");
const GRADING_ORIGINS = [
    "https://historydocuments.github.io",
    "http://localhost:4173",
    "http://localhost:5173",
    "http://127.0.0.1:4173",
    "http://127.0.0.1:5173"
];

async function consumeGradingQuota(ip, now, key) {
    const ipHash = createHmac("sha256", key).update(ip).digest("hex");
    const minute = Math.floor(now / 60000);
    const day = Math.floor(now / 86400000);
    const limitRef = getDatabase().ref(`answerGradingRateLimits/${ipHash}`);
    const result = await limitRef.transaction((current) => {
        const minuteCount = current && current.minute === minute ? Number(current.minuteCount) || 0 : 0;
        const dayCount = current && current.day === day ? Number(current.dayCount) || 0 : 0;
        if (minuteCount >= GRADING_RATE_LIMIT_PER_MINUTE || dayCount >= GRADING_RATE_LIMIT_PER_DAY) return;
        return {
            minute,
            minuteCount: minuteCount + 1,
            day,
            dayCount: dayCount + 1,
            updatedAt: now
        };
    }, undefined, false);
    return result.committed;
}

exports.gradeGameAnswer = onRequest({
    region: "us-central1",
    cors: GRADING_ORIGINS,
    maxInstances: 2,
    timeoutSeconds: 15,
    secrets: [GEMINI_API_KEY]
}, async (req, res) => {
    if (req.method === "OPTIONS") return res.status(204).end();
    if (req.method !== "POST") {
        res.set("Allow", "POST, OPTIONS");
        return res.status(405).json({ error: "method_not_allowed" });
    }
    if (!GRADING_ORIGINS.includes(req.get("origin"))) {
        return res.status(403).json({ error: "origin_not_allowed" });
    }

    const { value, error } = validateGradeRequest(req.body);
    if (error) return res.status(400).json({ error });
    if (!req.ip) return res.status(503).json({ error: "rate_limit_unavailable" });

    const apiKey = GEMINI_API_KEY.value();
    try {
        const allowed = await consumeGradingQuota(req.ip, Date.now(), apiKey);
        if (!allowed) return res.status(429).json({ error: "rate_limited" });
    } catch (error) {
        logger.error("Could not enforce semantic grading rate limit", {
            errorName: error instanceof Error ? error.name : "UnknownError"
        });
        return res.status(503).json({ error: "rate_limit_unavailable" });
    }

    try {
        const result = await gradeAnswerWithGemini(value, apiKey);
        return res.status(200).json(result);
    } catch (error) {
        logger.error("Semantic answer grading failed", {
            errorName: error instanceof Error ? error.name : "UnknownError"
        });
        return res.status(502).json({ error: "grading_unavailable" });
    }
});

exports.cleanupAnswerGradingLimits = onSchedule({
    schedule: "every 24 hours",
    timeZone: "Etc/UTC",
    maxInstances: 1
}, async () => {
    const limitsRef = getDatabase().ref("answerGradingRateLimits");
    const limitsSnapshot = await limitsRef.get();
    const cutoff = Date.now() - GRADING_RATE_LIMIT_RETENTION_MS;
    const expiredKeys = [];

    limitsSnapshot.forEach((limitSnapshot) => {
        const updatedAt = Number(limitSnapshot.child("updatedAt").val());
        if (!Number.isFinite(updatedAt) || updatedAt <= cutoff) expiredKeys.push(limitSnapshot.key);
    });

    if (expiredKeys.length) {
        const updates = Object.fromEntries(expiredKeys.map((key) => [key, null]));
        await limitsRef.update(updates);
        logger.info("Deleted expired semantic grading limits", { deletedCount: expiredKeys.length });
    }
});

exports.cleanupEmptyClassroomRooms = onSchedule({
    schedule: "every 1 minutes",
    timeZone: "Etc/UTC",
    maxInstances: 1
}, async () => {
    const database = getDatabase();
    const roomsRef = database.ref("classroomRooms");
    const roomsSnapshot = await roomsRef.get();
    const inactiveRoomCodes = [];
    const now = Date.now();

    roomsSnapshot.forEach((roomSnapshot) => {
        const room = roomSnapshot.val();
        if (room && shouldCloseRoom(room, now)) inactiveRoomCodes.push(roomSnapshot.key);
    });

    let deletedCount = 0;
    for (const roomCode of inactiveRoomCodes) {
        const result = await roomsRef.child(roomCode).transaction((room) => {
            if (!room || !shouldCloseRoom(room, Date.now())) return;
            return null;
        }, undefined, false);

        if (!result.committed) continue;
        await database.ref(`classroomRoomChats/${roomCode}`).remove();
        deletedCount += 1;
    }

    if (deletedCount) logger.info("Deleted inactive multiplayer rooms", { deletedCount });

    const wikiRoomsRef = database.ref("wikipediaSpeedrunRooms");
    const wikiRoomsSnapshot = await wikiRoomsRef.get();
    const expiredWikiRoomCodes = [];
    wikiRoomsSnapshot.forEach((roomSnapshot) => {
        const room = roomSnapshot.val();
        if (room && shouldCloseRoom(room, now)) {
            expiredWikiRoomCodes.push(roomSnapshot.key);
        }
    });

    let deletedWikiRoomCount = 0;
    for (const roomCode of expiredWikiRoomCodes) {
        const result = await wikiRoomsRef.child(roomCode).transaction((room) => {
            if (!room || !shouldCloseRoom(room, Date.now())) return;
            return null;
        }, undefined, false);

        if (result.committed) deletedWikiRoomCount += 1;
    }

    if (deletedWikiRoomCount) logger.info("Deleted expired Wikipedia speedrun rooms", { deletedWikiRoomCount });
});
