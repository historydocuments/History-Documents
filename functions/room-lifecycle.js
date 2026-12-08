const ROOM_INACTIVITY_MS = 10 * 60 * 1000;

function hasConnectedPlayers(room) {
    return Object.values(room.presence || {}).some((connected) => connected === true);
}

function shouldCloseRoom(room, now) {
    if (!room) return true;
    const presenceIsTracked = room.presence && typeof room.presence === "object" && !Array.isArray(room.presence);
    if (presenceIsTracked && !hasConnectedPlayers(room)) return true;
    const lastActiveAt = Number(room.lastActiveAt || room.updatedAt || room.createdAt);
    return Number.isFinite(lastActiveAt) && lastActiveAt <= now - ROOM_INACTIVITY_MS;
}

module.exports = { hasConnectedPlayers, shouldCloseRoom };
