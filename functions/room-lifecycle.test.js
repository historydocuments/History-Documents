const assert = require("node:assert/strict");
const test = require("node:test");
const { shouldCloseRoom } = require("./room-lifecycle");

const now = 1_800_000_000_000;

test("closes a room as soon as it has no connected players", () => {
    assert.equal(shouldCloseRoom({ presence: {}, lastActiveAt: now }, now), true);
    assert.equal(shouldCloseRoom({ presence: { player: false }, lastActiveAt: now }, now), true);
});

test("keeps an occupied room active until ten minutes without activity", () => {
    assert.equal(shouldCloseRoom({ presence: { player: true }, lastActiveAt: now - 599_999 }, now), false);
    assert.equal(shouldCloseRoom({ presence: { player: true }, lastActiveAt: now - 600_000 }, now), true);
});

test("uses creation time for older rooms without an activity timestamp", () => {
    assert.equal(shouldCloseRoom({ presence: { player: true }, createdAt: now - 599_999 }, now), false);
    assert.equal(shouldCloseRoom({ presence: { player: true }, createdAt: now - 600_000 }, now), true);
    assert.equal(shouldCloseRoom({ createdAt: now - 599_999 }, now), false);
    assert.equal(shouldCloseRoom({ createdAt: now - 600_000 }, now), true);
});
