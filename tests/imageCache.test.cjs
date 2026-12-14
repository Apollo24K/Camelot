const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const sharp = require("sharp");

// Point the cache at a throwaway directory before the module is loaded.
const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), "camelot-image-cache-"));
process.env.IMAGE_CACHE_DIR = cacheDir;
process.env.IMAGE_CACHE_ENABLED = "1";

const {
    cacheKey,
    extensionFromUrl,
    processBuffer,
    buildTargets,
    readManifest,
    writeManifest,
    isPermanentStatus,
    retryDelay,
    getCached,
    getAttachment,
    resolveEmbed,
    warm,
    warmStats,
    RETRY_DELAYS_MS,
} = require("../build/Modules/imageCache");
const { rarityImageList } = require("../build/Modules/rarityImages");
const { charactersS, charactersSS, charactersEX, charactersVIP } = require("../build/Modules/chars");
const { skins } = require("../build/Modules/skins");

test.after(() => {
    fs.rmSync(cacheDir, { recursive: true, force: true });
});

test("cacheKey is stable, short, and URL-specific", () => {
    const key = cacheKey("https://i.ibb.co/abc/c.png");
    assert.match(key, /^[0-9a-f]{24}$/);
    assert.equal(key, cacheKey("https://i.ibb.co/abc/c.png"));
    assert.notEqual(key, cacheKey("https://i.ibb.co/abc/c.png?x=1"));
    assert.notEqual(key, cacheKey("https://i.postimg.cc/other/c.png"));
});

test("extensionFromUrl handles query strings, casing, and odd hosts", () => {
    assert.equal(extensionFromUrl("https://i.ibb.co/x/Y.PNG"), "png");
    assert.equal(extensionFromUrl("https://i.ibb.co/x/Y.gif?raw=1"), "gif");
    assert.equal(extensionFromUrl("https://i.postimg.cc/x/y.jpg#frag"), "jpg");
    assert.equal(extensionFromUrl("https://i.ibb.co/x/y.webp"), "webp");
    assert.equal(extensionFromUrl("https://example.com/image"), null);
    assert.equal(extensionFromUrl("https://example.com/a.svg"), null);
    assert.equal(extensionFromUrl("not a url"), null);
});

test("small images are kept byte-for-byte with a capped thumbnail", async () => {
    const input = await sharp({
        create: { width: 64, height: 48, channels: 3, background: { r: 10, g: 20, b: 30 } },
    }).png().toBuffer();

    const result = await processBuffer(input, { urlExt: "png", contentType: "image/png" });

    assert.equal(result.displayExt, "png");
    assert.equal(result.normalized, false);
    assert.ok(result.display.equals(input), "small display copy must be untouched");

    const thumb = await sharp(result.thumb).metadata();
    assert.equal(thumb.format, "webp");
    assert.ok(thumb.width <= 256 && thumb.height <= 256, `thumb was ${thumb.width}x${thumb.height}`);
});

test("large still images are resized to WebP within the display cap", async () => {
    const input = await sharp({
        create: { width: 2000, height: 1500, channels: 3, background: { r: 200, g: 10, b: 10 } },
    }).png().toBuffer();

    const result = await processBuffer(input, { urlExt: "png", contentType: "image/png" });
    assert.equal(result.displayExt, "webp");
    assert.equal(result.normalized, true);

    const display = await sharp(result.display).metadata();
    assert.equal(display.format, "webp");
    assert.ok(display.width <= 1024 && display.height <= 1024, `display was ${display.width}x${display.height}`);

    const thumb = await sharp(result.thumb).metadata();
    assert.ok(thumb.width <= 256 && thumb.height <= 256, `thumb was ${thumb.width}x${thumb.height}`);
});

test("GIFs keep their animation only below the size threshold", async () => {
    const input = await sharp({
        create: { width: 1200, height: 800, channels: 3, background: { r: 40, g: 200, b: 90 } },
    }).gif().toBuffer();

    const kept = await processBuffer(input, { urlExt: "gif", contentType: "image/gif", gifKeepBytes: 10 * 1024 * 1024 });
    assert.equal(kept.displayExt, "gif");
    assert.ok(kept.display.equals(input), "small GIF must stay animated");

    const staticCopy = await processBuffer(input, { urlExt: "gif", contentType: "image/gif", gifKeepBytes: 0 });
    assert.equal(staticCopy.displayExt, "webp");
    const meta = await sharp(staticCopy.display).metadata();
    assert.equal(meta.format, "webp");
    assert.equal(meta.pages ?? 1, 1, "heavy GIF becomes a single frame");
    assert.ok(meta.width <= 1024 && meta.height <= 1024);
});

test("unknown extensions are normalized to WebP", async () => {
    const input = await sharp({
        create: { width: 32, height: 32, channels: 3, background: { r: 1, g: 2, b: 3 } },
    }).png().toBuffer();

    const result = await processBuffer(input, { urlExt: null, contentType: "" });
    assert.equal(result.displayExt, "webp");
    const meta = await sharp(result.display).metadata();
    assert.equal(meta.format, "webp");
});

test("buildTargets covers S/SS/EX/VIP art, their skins, and rarity icons", () => {
    const base = [...charactersS, ...charactersSS, ...charactersEX, ...charactersVIP];
    const inScope = new Set(base.map((char) => char.id));
    const expectedSkins = skins.filter((skin) => inScope.has(skin.cid));

    const targets = buildTargets();
    const urls = new Set(targets.map((target) => target.url));
    const expected = new Set([
        ...base.map((char) => char.image),
        ...expectedSkins.map((skin) => skin.image),
        ...rarityImageList,
    ]);

    assert.equal(targets.length, urls.size, "target URLs must be deduplicated");
    assert.equal(urls.size, expected.size);
    for (const char of base) assert.ok(urls.has(char.image), `missing base art: ${char.name}`);
    for (const skin of expectedSkins) assert.ok(urls.has(skin.image), `missing skin: ${skin.name}`);
    assert.equal(targets.filter((target) => target.label === "rarity icon").length, rarityImageList.length);

    const priorities = targets.map((target) => target.priority);
    assert.ok(priorities.every((priority) => priority >= 1 && priority <= 5));
    assert.deepEqual(priorities, [...priorities].sort((a, b) => a - b), "targets must be priority ordered");
});

test("manifest round-trips atomically", async () => {
    const manifest = {
        version: 1,
        targetHash: "abc123",
        completedAt: 12345,
        entries: {
            k1: { url: "https://i.ibb.co/a.png", display: "k1.png", thumb: "k1.webp", ext: "png", bytes: 10, normalized: false },
        },
        failures: {
            k2: { url: "https://i.ibb.co/b.png", attempts: 2, permanent: false, lastError: "timeout", nextRetryAt: 999 },
        },
    };

    await writeManifest(manifest, cacheDir);
    assert.deepEqual(await readManifest(cacheDir), manifest);
    assert.deepEqual(fs.readdirSync(path.join(cacheDir, "tmp")), [], "atomic write must clean up temp files");
});

test("corrupt or mismatched manifests are treated as missing", async () => {
    fs.writeFileSync(path.join(cacheDir, "manifest.json"), "{not json");
    assert.equal(await readManifest(cacheDir), null);

    fs.writeFileSync(path.join(cacheDir, "manifest.json"), JSON.stringify({ version: 99, entries: {} }));
    assert.equal(await readManifest(cacheDir), null);
});

test("HTTP status classification and retry delays", () => {
    for (const status of [400, 401, 403, 404, 410, 415, 451]) {
        assert.equal(isPermanentStatus(status), true, `${status} should be permanent`);
    }
    for (const status of [408, 429, 500, 502, 503]) {
        assert.equal(isPermanentStatus(status), false, `${status} should be transient`);
    }
    assert.deepEqual([1, 2, 3].map(retryDelay), RETRY_DELAYS_MS);
    assert.equal(retryDelay(99), RETRY_DELAYS_MS[RETRY_DELAYS_MS.length - 1]);
});

test("cached files resolve to attachment URLs without network access", async () => {
    const url = "https://i.ibb.co/testchar/c.png";
    const key = cacheKey(url);
    fs.mkdirSync(path.join(cacheDir, "display"), { recursive: true });
    fs.mkdirSync(path.join(cacheDir, "thumb"), { recursive: true });

    const png = await sharp({ create: { width: 32, height: 32, channels: 3, background: { r: 1, g: 1, b: 1 } } }).png().toBuffer();
    const webp = await sharp({ create: { width: 16, height: 16, channels: 3, background: { r: 2, g: 2, b: 2 } } }).webp().toBuffer();
    fs.writeFileSync(path.join(cacheDir, "display", `${key}.png`), png);
    fs.writeFileSync(path.join(cacheDir, "thumb", `${key}.webp`), webp);

    const cached = await getCached(url);
    assert.equal(cached.ext, "png");
    assert.equal(cached.bytes, png.length);
    assert.ok(cached.thumbPath);

    const file = await getAttachment(url, "display", "guess");
    assert.equal(file.name, "guess.png");

    const display = await resolveEmbed(url, "display", "guess");
    assert.equal(display.url, "attachment://guess.png");
    assert.ok(display.file);

    const thumb = await resolveEmbed(url, "thumb", "detail");
    assert.equal(thumb.url, "attachment://detail.webp");
    assert.ok(thumb.file);
});

test("IMAGE_CACHE_ENABLED=0 disables attachments", async () => {
    const url = "https://i.ibb.co/testchar/c.png";
    process.env.IMAGE_CACHE_ENABLED = "0";
    try {
        assert.equal(await getAttachment(url, "display", "guess"), null);
        const result = await resolveEmbed(url, "display", "guess");
        assert.equal(result.url, url);
        assert.equal(result.file, undefined);
    } finally {
        process.env.IMAGE_CACHE_ENABLED = "1";
    }
});

test("warm queue downloads images and records 404s as permanent", async () => {
    const http = require("node:http");
    const png = await sharp({
        create: { width: 40, height: 40, channels: 3, background: { r: 9, g: 9, b: 9 } },
    }).png().toBuffer();

    const server = http.createServer((request, response) => {
        if (request.url === "/art.png") {
            response.writeHead(200, { "content-type": "image/png" });
            response.end(png);
            return;
        }
        response.writeHead(404).end();
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

    const { port } = server.address();
    const okUrl = `http://127.0.0.1:${port}/art.png`;
    const missingUrl = `http://127.0.0.1:${port}/missing.png`;

    try {
        warm(okUrl);
        warm(missingUrl);

        const deadline = Date.now() + 15_000;
        let cached = null;
        while (Date.now() < deadline) {
            cached = await getCached(okUrl);
            const state = warmStats();
            if (cached && state.active === 0 && state.queued === 0 && state.permanentFailures >= 1) break;
            await new Promise((resolve) => setTimeout(resolve, 100));
        }

        assert.ok(cached, "image should have been cached");
        assert.equal(cached.ext, "png");
        assert.ok(warmStats().permanentFailures >= 1, "404 must be recorded as a permanent failure");

        const embed = await resolveEmbed(okUrl, "display", "warm");
        assert.equal(embed.url, "attachment://warm.png");
        assert.ok(embed.file);
    } finally {
        server.close();
    }
});
