const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const sharp = require("sharp");

// Point the cache at a throwaway directory before the module is loaded.
const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), "camelot-guess-images-"));
process.env.IMAGE_CACHE_DIR = cacheDir;
process.env.IMAGE_CACHE_ENABLED = "1";

const { resolveEmbedLocal } = require("../build/Modules/imageCache");

async function makePng(width, height) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "camelot-local-art-"));
    const file = path.join(dir, "c.png");
    await sharp({ create: { width, height, channels: 3, background: { r: 20, g: 40, b: 80 } } }).png().toFile(file);
    return { dir, file };
}

test("resolveEmbedLocal attaches a local file for display and thumb", async () => {
    const { dir, file } = await makePng(64, 48);
    try {
        const display = await resolveEmbedLocal(file, "https://i.ibb.co/x/c.png", "display", "guess");
        assert.ok(display.file, "expected a display attachment for an existing local file");
        assert.match(display.url, /^attachment:\/\/guess\.(png|webp|gif)$/);

        const thumb = await resolveEmbedLocal(file, "https://i.ibb.co/x/c.png", "thumb", "won");
        assert.ok(thumb.file);
        assert.equal(thumb.url, "attachment://won.webp");
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test("resolveEmbedLocal falls back to the original url when the local file is missing", async () => {
    const missing = path.join(os.tmpdir(), `camelot-missing-${Date.now()}-${process.pid}.png`);
    process.env.IMAGE_CACHE_ENABLED = "0"; // avoid the background warm fetch
    try {
        const result = await resolveEmbedLocal(missing, "https://i.ibb.co/missing/c.png", "display", "show");
        assert.equal(result.url, "https://i.ibb.co/missing/c.png");
        assert.equal(result.file, undefined);
    } finally {
        process.env.IMAGE_CACHE_ENABLED = "1";
    }
});

test("resolveEmbedLocal still uses local art when remote attachments are disabled", async () => {
    const { dir, file } = await makePng(32, 32);
    process.env.IMAGE_CACHE_ENABLED = "0";
    try {
        const result = await resolveEmbedLocal(file, "https://example.com/c.png", "thumb", "reveal");
        assert.ok(result.file);
        assert.equal(result.url, "attachment://reveal.webp");
    } finally {
        process.env.IMAGE_CACHE_ENABLED = "1";
        fs.rmSync(dir, { recursive: true, force: true });
    }
});
