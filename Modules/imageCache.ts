import crypto from "crypto";
import fs from "fs";
import path from "path";
import sharp from "sharp";
import { AttachmentBuilder } from "discord.js";
import { charactersEX, charactersS, charactersSS, charactersVIP } from "./chars";
import { skins } from "./skins";
import { rarityImageList } from "./rarityImages";
import LRUCache from "./LRUCache";

/**
 * Local character-image cache.
 *
 * Art is downloaded once, normalized with sharp, and stored under
 * `Storage/image-cache/<variant>/<key>.<ext>`. Commands then serve the file as
 * a Discord attachment instead of hotlinking i.ibb.co, whose `no-cache` header
 * makes cold images render blank.
 *
 * The cache is disposable: every lookup is derived from the source URL, so a
 * deleted directory simply repopulates.
 */

export type ImageVariant = "display" | "thumb";

export type CachedImage = {
    key: string;
    url: string;
    displayPath: string;
    thumbPath: string | null;
    ext: string;
    bytes: number;
    normalized: boolean;
};

export type ProcessBufferOptions = {
    urlExt?: string | null;
    contentType?: string;
    maxPx?: number;
    thumbPx?: number;
    /** GIFs at or below this size keep their animation. */
    gifKeepBytes?: number;
    /** Still images above this size (or `maxPx`) are re-encoded. */
    normalizeBytes?: number;
};

export type ProcessedImage = {
    display: Buffer;
    displayExt: string;
    thumb: Buffer;
    normalized: boolean;
    width: number;
    height: number;
};

export type WarmTarget = {
    url: string;
    priority: number;
    label: string;
    charId?: number;
    name?: string;
};

export type WarmStats = {
    enabled: boolean;
    running: boolean;
    queued: number;
    active: number;
    cached: number;
    failed: number;
    hits: number;
    misses: number;
    permanentFailures: number;
};

export type ManifestEntry = {
    url: string;
    display: string;
    thumb: string | null;
    ext: string;
    bytes: number;
    normalized: boolean;
};

export type ManifestFailure = {
    url: string;
    attempts: number;
    permanent: boolean;
    lastError: string;
    nextRetryAt: number;
};

export type Manifest = {
    version: number;
    targetHash: string;
    completedAt: number;
    entries: Record<string, ManifestEntry>;
    failures: Record<string, ManifestFailure>;
};

const MANIFEST_VERSION = 1;
const DISPLAY_EXTENSIONS = ["png", "jpg", "jpeg", "webp", "gif"];
const ALLOWED_EXTENSIONS = new Set(DISPLAY_EXTENSIONS);
const DEFAULT_CACHE_DIR = path.join("Storage", "image-cache");
const USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
const LOCK_STALE_MS = 30 * 60 * 1000;
const FAILURE_RETRY_MS = 30 * 60 * 1000;
const PERMANENT_STATUSES = new Set([400, 401, 403, 404, 410, 415, 451]);
export const RETRY_DELAYS_MS = [30_000, 120_000, 300_000];
export const MAX_ATTEMPTS = RETRY_DELAYS_MS.length;

export const PRIORITY = {
    live: 0,
    easy: 1,
    ex: 2,
    ssExSkin: 3,
    sVipSkin: 4,
    icon: 5,
} as const;

type Job = {
    url: string;
    priority: number;
    label: string;
    charId?: number;
    name?: string;
    attempts: number;
    notBefore?: number;
};

type FailureState = {
    attempts: number;
    permanent: boolean;
    lastError: string;
    nextRetryAt: number;
};

class ImageFetchError extends Error {
    readonly status?: number;
    readonly permanent: boolean;

    constructor(message: string, status?: number, permanent = false) {
        super(message);
        this.name = "ImageFetchError";
        this.status = status;
        this.permanent = permanent;
    }
}

// Metadata only; image bytes are never held in memory between commands.
const memory = new LRUCache<string, CachedImage | null>(1000);
const pendingLookups = new Map<string, Promise<CachedImage | null>>();
const preparedRoots = new Set<string>();
const failures = new Map<string, FailureState>();

const queue: Job[] = [];
const queuedUrls = new Set<string>();
const inflight = new Set<string>();
const drainWaiters: Array<() => void> = [];

let runningWorkers = 0;
let wakeTimer: NodeJS.Timeout | null = null;
let wakeAt = 0;
/** True when the queue only holds retries whose `notBefore` is still in the future. */
let waitingForWake = false;
let stopping = false;
let bulkPromise: Promise<WarmStats> | null = null;
let lastProgressLogAt = 0;
let bulkTotal = 0;

const stats = { cached: 0, failed: 0, hits: 0, misses: 0 };

let manifestState: Manifest | null = null;
let manifestLoaded = false;
let completionsSinceFlush = 0;

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

function envFlag(name: string, fallback: boolean): boolean {
    const raw = process.env[name];
    if (raw === undefined || raw.trim() === "") return fallback;
    return !["0", "false", "no", "off"].includes(raw.trim().toLowerCase());
}

function envInt(name: string, fallback: number): number {
    const raw = process.env[name];
    if (raw === undefined || raw.trim() === "") return fallback;
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : fallback;
}

export function isEnabled(): boolean {
    return envFlag("IMAGE_CACHE_ENABLED", true);
}

export function cacheRoot(override?: string): string {
    const configured = override?.trim() || process.env.IMAGE_CACHE_DIR?.trim() || DEFAULT_CACHE_DIR;
    return path.resolve(process.cwd(), configured);
}

function displayDirectory(root: string): string {
    return path.join(root, "display");
}

function thumbDirectory(root: string): string {
    return path.join(root, "thumb");
}

function tempDirectory(root: string): string {
    return path.join(root, "tmp");
}

async function ensureDirectories(root: string): Promise<void> {
    if (preparedRoots.has(root)) return;
    await Promise.all([
        fs.promises.mkdir(displayDirectory(root), { recursive: true }),
        fs.promises.mkdir(thumbDirectory(root), { recursive: true }),
        fs.promises.mkdir(tempDirectory(root), { recursive: true }),
    ]);
    preparedRoots.add(root);
}

function log(message: string): void {
    console.log(`[imageCache] ${message}`);
}

function errorCode(error: unknown): string | undefined {
    return typeof error === "object" && error !== null && "code" in error
        ? String((error as { code?: unknown }).code)
        : undefined;
}

function errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

// ---------------------------------------------------------------------------
// Keys and paths
// ---------------------------------------------------------------------------

/** Stable short key for a source URL; safe for arbitrary hosts and query strings. */
export function cacheKey(url: string): string {
    return crypto.createHash("sha256").update(url).digest("hex").slice(0, 24);
}

export function extensionFromUrl(url: string): string | null {
    try {
        const { pathname } = new URL(url);
        const match = /\.([a-zA-Z0-9]+)$/.exec(pathname);
        const ext = match?.[1]?.toLowerCase();
        return ext && ALLOWED_EXTENSIONS.has(ext) ? ext : null;
    } catch {
        return null;
    }
}

function extensionFromContentType(contentType: string): string | null {
    switch (contentType.split(";")[0].trim().toLowerCase()) {
        case "image/png": return "png";
        case "image/jpeg":
        case "image/jpg": return "jpg";
        case "image/webp": return "webp";
        case "image/gif": return "gif";
        default: return null;
    }
}

function candidateExtensions(url: string): string[] {
    const urlExt = extensionFromUrl(url);
    if (!urlExt) return [...DISPLAY_EXTENSIONS];
    return [urlExt, ...DISPLAY_EXTENSIONS.filter((ext) => ext !== urlExt)];
}

async function pathExists(file: string): Promise<boolean> {
    try {
        await fs.promises.access(file);
        return true;
    } catch {
        return false;
    }
}

async function findDisplay(
    root: string,
    key: string,
    url: string,
): Promise<{ displayPath: string; ext: string; bytes: number; } | null> {
    for (const ext of candidateExtensions(url)) {
        const displayPath = path.join(displayDirectory(root), `${key}.${ext}`);
        try {
            const stat = await fs.promises.stat(displayPath);
            if (stat.isFile() && stat.size > 0) return { displayPath, ext, bytes: stat.size };
            await fs.promises.unlink(displayPath).catch(() => undefined);
        } catch {
            // Try the next candidate extension.
        }
    }
    return null;
}

function attachmentName(name: string): string {
    const safe = name.replace(/[^A-Za-z0-9._-]/g, "_");
    return safe || "image";
}

// ---------------------------------------------------------------------------
// Lookup
// ---------------------------------------------------------------------------

async function loadCached(url: string): Promise<CachedImage | null> {
    const pending = pendingLookups.get(url);
    if (pending) return pending;

    const task = (async (): Promise<CachedImage | null> => {
        const root = cacheRoot();
        const key = cacheKey(url);
        const found = await findDisplay(root, key, url);
        if (!found) return null;

        const thumbPath = path.join(thumbDirectory(root), `${key}.webp`);
        const hasThumb = await pathExists(thumbPath);
        return {
            key,
            url,
            displayPath: found.displayPath,
            thumbPath: hasThumb ? thumbPath : null,
            ext: found.ext,
            bytes: found.bytes,
            normalized: found.ext === "webp",
        };
    })().catch(() => null).finally(() => {
        pendingLookups.delete(url);
    });

    pendingLookups.set(url, task);
    const cached = await task;
    memory.set(url, cached);
    return cached;
}

export async function getCached(url: string): Promise<CachedImage | null> {
    if (!isEnabled() || !url) return null;
    const cached = memory.get(url);
    if (cached !== undefined) return cached;
    return loadCached(url);
}

/** Memory-only lookup; never touches the disk. */
export function getCachedSync(url: string): CachedImage | null {
    if (!isEnabled() || !url) return null;
    return memory.get(url) ?? null;
}

function buildAttachment(cached: CachedImage, variant: ImageVariant, name: string): AttachmentBuilder | null {
    const source = variant === "thumb" ? cached.thumbPath : cached.displayPath;
    if (!source) return null;
    const ext = variant === "thumb" ? "webp" : cached.ext;
    return new AttachmentBuilder(source, { name: `${attachmentName(name)}.${ext}` });
}

export async function getAttachment(
    url: string,
    variant: ImageVariant,
    name: string,
): Promise<AttachmentBuilder | null> {
    if (!isEnabled() || !url) return null;
    const cached = await getCached(url);
    return cached ? buildAttachment(cached, variant, name) : null;
}

/**
 * Command-facing helper. Returns an `attachment://` URL plus the file to upload
 * when the image is cached, otherwise the original URL and a background warm.
 * Never throws.
 */
export async function resolveEmbed(
    url: string,
    variant: ImageVariant,
    name: string,
): Promise<{ url: string; file?: AttachmentBuilder; }> {
    if (!url || !isEnabled()) return { url };

    try {
        const file = await getAttachment(url, variant, name);
        if (file) {
            stats.hits++;
            return { url: `attachment://${file.name}`, file };
        }
    } catch (error) {
        console.error(`[imageCache] attachment failed for ${url}: ${errorMessage(error)}`);
    }

    stats.misses++;
    warm(url);
    return { url };
}

// ---------------------------------------------------------------------------
// Local-first lookup
// ---------------------------------------------------------------------------

const localProcessedCache = new Map<string, ProcessedImage>();
const LOCAL_PROCESSED_CACHE_MAX = 64;

/**
 * Like `resolveEmbed`, but prefers a local file. Commands that already have the
 * art on disk (`Images/...`) pass the local path here: when the file exists it
 * is normalized exactly like the warm cache (WebP display cap + thumbnail) and
 * attached directly, so no imgbb fetch is needed. Missing, unreadable, or
 * invalid files fall back to the normal cached/remote behaviour.
 */
export async function resolveEmbedLocal(
    localPath: string | undefined,
    url: string,
    variant: ImageVariant,
    name: string,
): Promise<{ url: string; file?: AttachmentBuilder; }> {
    if (localPath) {
        let processed = localProcessedCache.get(localPath);
        if (!processed) {
            try {
                const buffer = await fs.promises.readFile(localPath);
                processed = await processBuffer(buffer, { urlExt: extensionFromUrl(url) });
                if (localProcessedCache.size >= LOCAL_PROCESSED_CACHE_MAX) {
                    const oldest = localProcessedCache.keys().next().value;
                    if (oldest !== undefined) localProcessedCache.delete(oldest);
                }
                localProcessedCache.set(localPath, processed);
            } catch {
                // Missing or unreadable local file: use the remote path below.
            }
        }

        if (processed) {
            try {
                const ext = variant === "thumb" ? "webp" : processed.displayExt;
                const data = variant === "thumb" ? processed.thumb : processed.display;
                const file = new AttachmentBuilder(data, { name: `${attachmentName(name)}.${ext}` });
                return { url: `attachment://${file.name}`, file };
            } catch (error) {
                console.error(`[imageCache] local attachment failed for ${localPath}: ${errorMessage(error)}`);
            }
        }
    }

    return resolveEmbed(url, variant, name);
}

// ---------------------------------------------------------------------------
// Download and normalization
// ---------------------------------------------------------------------------

async function download(url: string): Promise<{ buffer: Buffer; contentType: string; }> {
    const timeoutMs = envInt("IMAGE_WARM_TIMEOUT_MS", 15_000);
    const maxBytes = envInt("IMAGE_WARM_MAX_BYTES", 26_214_400);

    let response: Response;
    try {
        response = await fetch(url, {
            redirect: "follow",
            signal: AbortSignal.timeout(timeoutMs),
            headers: {
                "user-agent": USER_AGENT,
                accept: "image/*,*/*;q=0.8",
            },
        });
    } catch (error) {
        throw new ImageFetchError(`fetch failed: ${errorMessage(error)}`);
    }

    if (!response.ok) {
        throw new ImageFetchError(`HTTP ${response.status}`, response.status, isPermanentStatus(response.status));
    }

    const contentType = (response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    if (!contentType.startsWith("image/")) {
        throw new ImageFetchError(`non-image content-type: ${contentType || "missing"}`, response.status, true);
    }

    const declared = Number(response.headers.get("content-length") ?? "");
    if (Number.isFinite(declared) && declared > maxBytes) {
        throw new ImageFetchError(`image too large: ${declared} bytes`, response.status, true);
    }

    if (!response.body) {
        const buffer = Buffer.from(await response.arrayBuffer());
        if (buffer.byteLength > maxBytes) {
            throw new ImageFetchError(`image too large: ${buffer.byteLength} bytes`, response.status, true);
        }
        return { buffer, contentType };
    }

    const reader = response.body.getReader();
    const chunks: Buffer[] = [];
    let total = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        total += value.byteLength;
        if (total > maxBytes) {
            await reader.cancel().catch(() => undefined);
            throw new ImageFetchError(`image too large: >${maxBytes} bytes`, response.status, true);
        }
        chunks.push(Buffer.from(value));
    }

    return { buffer: Buffer.concat(chunks, total), contentType };
}

function isGifBuffer(buffer: Buffer, contentType: string): boolean {
    // Trust the actual bytes first; content-type is a fallback for odd servers.
    if (buffer.length >= 3 && buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46) return true;
    return contentType === "image/gif";
}

/**
 * Turns a downloaded image into the display copy and a small thumbnail.
 * GIFs keep their animation when small enough; everything heavy becomes WebP.
 */
export async function processBuffer(input: Buffer, options: ProcessBufferOptions = {}): Promise<ProcessedImage> {
    const urlExt = options.urlExt ?? null;
    const contentType = (options.contentType ?? "").toLowerCase();
    const maxPx = options.maxPx ?? envInt("IMAGE_NORMALIZE_MAX_PX", 1024);
    const thumbPx = options.thumbPx ?? envInt("IMAGE_THUMB_MAX_PX", 256);
    const gifKeepBytes = options.gifKeepBytes ?? 1024 * 1024;
    const normalizeBytes = options.normalizeBytes ?? 512 * 1024;

    const metadata = await sharp(input, { failOn: "none" }).metadata();
    const width = metadata.width ?? 0;
    const height = metadata.height ?? 0;
    const maxDimension = Math.max(width, height);
    const gif = isGifBuffer(input, contentType);
    const knownExt = extensionFromContentType(contentType)
        ?? (urlExt && ALLOWED_EXTENSIONS.has(urlExt) ? urlExt : null);

    let display: Buffer;
    let displayExt: string;
    let normalized = false;

    if (gif && input.byteLength <= gifKeepBytes) {
        // Keep the animation intact.
        display = input;
        displayExt = "gif";
    } else if (gif || maxDimension > maxPx || input.byteLength > normalizeBytes || !knownExt) {
        display = await sharp(input, { failOn: "none", pages: 1 })
            .rotate()
            .resize({ width: maxPx, height: maxPx, fit: "inside", withoutEnlargement: true })
            .webp({ quality: 85 })
            .toBuffer();
        displayExt = "webp";
        normalized = true;
    } else {
        display = input;
        displayExt = knownExt;
    }

    const thumb = await sharp(input, { failOn: "none", pages: 1 })
        .rotate()
        .resize({ width: thumbPx, height: thumbPx, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer();

    return { display, displayExt, thumb, normalized, width, height };
}

export function isPermanentStatus(status: number): boolean {
    return PERMANENT_STATUSES.has(status);
}

/** Delay before the next attempt, given the attempt number that just failed (1-based). */
export function retryDelay(attempt: number): number {
    const index = Math.min(Math.max(attempt, 1), RETRY_DELAYS_MS.length) - 1;
    return RETRY_DELAYS_MS[index];
}

async function atomicWrite(root: string, targetPath: string, data: Buffer): Promise<void> {
    const tempPath = path.join(
        tempDirectory(root),
        `${path.basename(targetPath)}.${process.pid}.${crypto.randomBytes(4).toString("hex")}.tmp`,
    );
    try {
        await fs.promises.writeFile(tempPath, data);
        await fs.promises.rename(tempPath, targetPath);
    } catch (error) {
        await fs.promises.unlink(tempPath).catch(() => undefined);
        throw error;
    }
}

async function removeOtherVariants(root: string, key: string, keepExt: string): Promise<void> {
    await Promise.all(DISPLAY_EXTENSIONS
        .filter((ext) => ext !== keepExt)
        .map((ext) => fs.promises.unlink(path.join(displayDirectory(root), `${key}.${ext}`)).catch(() => undefined)));
}

async function fetchAndStore(job: Job): Promise<CachedImage> {
    const root = cacheRoot();
    await ensureDirectories(root);

    const { buffer, contentType } = await download(job.url);
    const processed = await processBuffer(buffer, {
        urlExt: extensionFromUrl(job.url),
        contentType,
    });

    const key = cacheKey(job.url);
    const displayPath = path.join(displayDirectory(root), `${key}.${processed.displayExt}`);
    const thumbPath = path.join(thumbDirectory(root), `${key}.webp`);

    // Thumb first: the display file is the authoritative "cached" marker, so a
    // crash between the two writes is treated as a miss and simply retried.
    await atomicWrite(root, thumbPath, processed.thumb);
    await atomicWrite(root, displayPath, processed.display);
    await removeOtherVariants(root, key, processed.displayExt);

    return {
        key,
        url: job.url,
        displayPath,
        thumbPath,
        ext: processed.displayExt,
        bytes: processed.display.byteLength,
        normalized: processed.normalized,
    };
}

// ---------------------------------------------------------------------------
// Queue and workers
// ---------------------------------------------------------------------------

function insertJob(job: Job): void {
    let index = queue.length;
    while (index > 0 && queue[index - 1].priority > job.priority) index--;
    queue.splice(index, 0, job);
}

function enqueue(job: Job, force = false): void {
    if (stopping) return;
    if (memory.get(job.url)) return;
    if (queuedUrls.has(job.url) || inflight.has(job.url)) return;

    if (!force) {
        const failure = failures.get(job.url);
        if (failure?.permanent) return;
        if (failure && failure.nextRetryAt > Date.now()) return;
    }

    queuedUrls.add(job.url);
    insertJob(job);
    waitingForWake = false;
    ensureWorkers();
}

function scheduleWake(delayMs: number): void {
    const at = Date.now() + Math.max(0, delayMs);
    if (wakeTimer && wakeAt <= at) return;
    if (wakeTimer) clearTimeout(wakeTimer);
    wakeAt = at;
    wakeTimer = setTimeout(() => {
        wakeTimer = null;
        wakeAt = 0;
        waitingForWake = false;
        if (queue.length > 0) ensureWorkers();
    }, Math.max(0, delayMs));
    wakeTimer.unref?.();
}

function takeJob(): Job | undefined {
    const now = Date.now();
    let earliest = Infinity;
    for (let i = 0; i < queue.length; i++) {
        const job = queue[i];
        if (job.notBefore && job.notBefore > now) {
            earliest = Math.min(earliest, job.notBefore);
            continue;
        }
        queue.splice(i, 1);
        queuedUrls.delete(job.url);
        inflight.add(job.url);
        waitingForWake = false;
        return job;
    }
    if (earliest !== Infinity) {
        waitingForWake = true;
        scheduleWake(earliest - now);
    }
    return undefined;
}

function ensureWorkers(): void {
    if (stopping || waitingForWake) return;
    const desired = Math.max(1, envInt("IMAGE_WARM_CONCURRENCY", 2));
    while (runningWorkers < desired && queue.length > 0) {
        runningWorkers++;
        void worker().catch((error) => {
            console.error(`[imageCache] worker failed: ${errorMessage(error)}`);
        }).finally(() => {
            runningWorkers--;
            if (queue.length > 0) ensureWorkers();
        });
    }
}

async function worker(): Promise<void> {
    for (;;) {
        const job = takeJob();
        if (!job) return;
        try {
            await processJob(job);
        } finally {
            checkDrain();
        }
        // Small pause between jobs so a warm run does not hammer imgbb in bursts.
        if (queue.length > 0) await new Promise((resolve) => setTimeout(resolve, 100));
    }
}

function checkDrain(): void {
    if (inflight.size > 0) return;
    if (queue.length > 0 && !stopping) return;
    const waiters = drainWaiters.splice(0);
    for (const resolve of waiters) resolve();
}

function drain(): Promise<void> {
    if (inflight.size === 0 && (queue.length === 0 || stopping)) return Promise.resolve();
    return new Promise((resolve) => {
        drainWaiters.push(resolve);
    });
}

async function processJob(job: Job): Promise<void> {
    let cached: CachedImage;
    try {
        cached = await fetchAndStore(job);
    } catch (error) {
        // Free the URL before scheduling a retry, otherwise `enqueue` sees it as in flight.
        inflight.delete(job.url);
        stats.failed++;
        handleFailure(job, error);
        logProgress();
        return;
    }

    memory.set(job.url, cached);
    failures.delete(job.url);
    stats.cached++;
    inflight.delete(job.url);
    logProgress();
    await recordManifestEntry(cached);
}

function handleFailure(job: Job, error: unknown): void {
    const message = errorMessage(error);
    const state = failures.get(job.url);
    const attempts = (state?.attempts ?? 0) + 1;
    const code = errorCode(error);

    if (code === "ENOSPC") {
        stopping = true;
        queue.length = 0;
        queuedUrls.clear();
        console.error(`[imageCache] disk full while caching ${job.url}; stopping warm`);
        failures.set(job.url, { attempts, permanent: false, lastError: message, nextRetryAt: Date.now() + FAILURE_RETRY_MS });
        return;
    }

    const permanent = error instanceof ImageFetchError
        ? error.permanent
        : !isTransientNetworkError(error);

    if (permanent) {
        failures.set(job.url, { attempts, permanent: true, lastError: message, nextRetryAt: Number.MAX_SAFE_INTEGER });
        const who = job.charId !== undefined ? ` (char #${job.charId}${job.name ? ` ${job.name}` : ""})` : "";
        console.error(`[imageCache] permanent failure${who} ${job.url}: ${message}`);
        return;
    }

    if (attempts < MAX_ATTEMPTS) {
        failures.set(job.url, {
            attempts,
            permanent: false,
            lastError: message,
            nextRetryAt: Date.now() + retryDelay(attempts),
        });
        enqueue({ ...job, attempts, notBefore: Date.now() + retryDelay(attempts) }, true);
        return;
    }

    failures.set(job.url, { attempts, permanent: false, lastError: message, nextRetryAt: Date.now() + FAILURE_RETRY_MS });
    log(`giving up on ${job.url} after ${attempts} attempts: ${message}`);
}

function isTransientNetworkError(error: unknown): boolean {
    if (error instanceof ImageFetchError) return !error.permanent;
    const code = errorCode(error);
    if (code && ["ETIMEDOUT", "ECONNRESET", "ECONNREFUSED", "ENOTFOUND", "EAI_AGAIN", "EPIPE", "UND_ERR_CONNECT_TIMEOUT", "UND_ERR_HEADERS_TIMEOUT", "UND_ERR_BODY_TIMEOUT"].includes(code)) {
        return true;
    }
    if (error instanceof Error && ["TimeoutError", "AbortError"].includes(error.name)) return true;
    return false;
}

function logProgress(): void {
    const done = stats.cached + stats.failed;
    if (done === 0) return;
    if (done % 25 !== 0 && Date.now() - lastProgressLogAt < 60_000) return;
    lastProgressLogAt = Date.now();
    const total = bulkTotal > 0 ? `/${bulkTotal}` : "";
    log(`cached ${stats.cached}${total} (fail ${stats.failed}, queue ${queue.length}, active ${inflight.size})`);
}

export function warm(url: string, priority: number = PRIORITY.live): void {
    if (!isEnabled() || !url || stopping) return;
    const cached = memory.get(url);
    if (cached) return;

    void getCached(url).then((hit) => {
        if (hit) return;
        const failure = failures.get(url);
        if (failure?.permanent) return;
        if (failure && failure.nextRetryAt > Date.now()) return;
        enqueue({ url, priority, label: "live", attempts: 0 });
    }).catch(() => undefined);
}

export function warmStats(): WarmStats {
    let permanent = 0;
    for (const failure of failures.values()) if (failure.permanent) permanent++;
    return {
        enabled: isEnabled(),
        running: bulkPromise !== null,
        queued: queue.length,
        active: inflight.size,
        cached: stats.cached,
        failed: stats.failed,
        hits: stats.hits,
        misses: stats.misses,
        permanentFailures: permanent,
    };
}

// ---------------------------------------------------------------------------
// Manifest
// ---------------------------------------------------------------------------

function emptyManifest(): Manifest {
    return { version: MANIFEST_VERSION, targetHash: "", completedAt: 0, entries: {}, failures: {} };
}

export async function readManifest(root: string = cacheRoot()): Promise<Manifest | null> {
    try {
        const parsed = JSON.parse(await fs.promises.readFile(path.join(root, "manifest.json"), "utf8")) as Partial<Manifest>;
        if (!parsed || typeof parsed !== "object" || parsed.version !== MANIFEST_VERSION) return null;
        if (!parsed.entries || typeof parsed.entries !== "object" || Array.isArray(parsed.entries)) return null;
        return {
            version: MANIFEST_VERSION,
            targetHash: typeof parsed.targetHash === "string" ? parsed.targetHash : "",
            completedAt: Number(parsed.completedAt) || 0,
            entries: parsed.entries,
            failures: parsed.failures && typeof parsed.failures === "object" ? parsed.failures : {},
        };
    } catch {
        return null;
    }
}

export async function writeManifest(manifest: Manifest, root: string = cacheRoot()): Promise<void> {
    await ensureDirectories(root);
    await atomicWrite(root, path.join(root, "manifest.json"), Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`));
}

async function currentManifest(): Promise<Manifest> {
    if (!manifestLoaded) {
        manifestState = (await readManifest()) ?? emptyManifest();
        manifestLoaded = true;
    }
    return manifestState!;
}

async function flushManifest(completedAt?: number): Promise<void> {
    if (!manifestLoaded || !manifestState) return;
    if (completedAt !== undefined) manifestState.completedAt = completedAt;

    const failureEntries: Record<string, ManifestFailure> = {};
    for (const [url, failure] of failures) {
        failureEntries[cacheKey(url)] = { url, ...failure };
    }
    manifestState.failures = failureEntries;

    await writeManifest(manifestState);
}

async function recordManifestEntry(cached: CachedImage): Promise<void> {
    const manifest = await currentManifest();
    manifest.entries[cached.key] = {
        url: cached.url,
        display: path.basename(cached.displayPath),
        thumb: cached.thumbPath ? path.basename(cached.thumbPath) : null,
        ext: cached.ext,
        bytes: cached.bytes,
        normalized: cached.normalized,
    };

    completionsSinceFlush++;
    if (completionsSinceFlush < 25) return;
    completionsSinceFlush = 0;
    await flushManifest().catch((error) => console.error(`[imageCache] manifest write failed: ${errorMessage(error)}`));
}

function hydrateFailures(manifest: Manifest): void {
    for (const failure of Object.values(manifest.failures ?? {})) {
        if (!failure?.url) continue;
        failures.set(failure.url, {
            attempts: Number(failure.attempts) || 0,
            permanent: Boolean(failure.permanent),
            lastError: String(failure.lastError ?? ""),
            nextRetryAt: Number(failure.nextRetryAt) || 0,
        });
    }
}

// ---------------------------------------------------------------------------
// Warm targets
// ---------------------------------------------------------------------------

/**
 * Characters and skins the bot actually uses: S/SS/EX/VIP base art, their skins,
 * and the rarity badges. All URLs are deduplicated.
 */
export function buildTargets(): WarmTarget[] {
    const targets: WarmTarget[] = [];
    const seen = new Set<string>();
    const rarityByChar = new Map<number, string>();
    for (const char of charactersS) rarityByChar.set(char.id, char.rarity);
    for (const char of charactersSS) rarityByChar.set(char.id, char.rarity);
    for (const char of charactersEX) rarityByChar.set(char.id, char.rarity);
    for (const char of charactersVIP) rarityByChar.set(char.id, char.rarity);

    const add = (url: string, priority: number, label: string, charId?: number, name?: string) => {
        if (!url || seen.has(url)) return;
        seen.add(url);
        targets.push({ url, priority, label, charId, name });
    };

    for (const char of charactersSS) add(char.image, PRIORITY.easy, "SS base", char.id, char.name);
    for (const char of charactersS) add(char.image, PRIORITY.easy, "S base", char.id, char.name);
    for (const char of charactersEX) add(char.image, PRIORITY.ex, "EX base", char.id, char.name);
    for (const char of charactersVIP) add(char.image, PRIORITY.sVipSkin, "VIP base", char.id, char.name);

    for (const skin of skins) {
        const rarity = rarityByChar.get(skin.cid);
        if (!rarity) continue;
        const priority = rarity === "S" || rarity === "VIP" ? PRIORITY.sVipSkin : PRIORITY.ssExSkin;
        add(skin.image, priority, `${rarity} skin`, skin.cid, skin.name);
    }

    for (const url of rarityImageList) add(url, PRIORITY.icon, "rarity icon");

    return targets.sort((a, b) => a.priority - b.priority || a.url.localeCompare(b.url));
}

export function targetHash(targets: WarmTarget[]): string {
    const urls = [...new Set(targets.map((target) => target.url))].sort();
    return crypto.createHash("sha256").update(urls.join("\n")).digest("hex").slice(0, 32);
}

// ---------------------------------------------------------------------------
// Lock and bulk warm
// ---------------------------------------------------------------------------

type LockInfo = { pid: number; startedAt: number; };

function lockPath(): string {
    return path.join(cacheRoot(), ".warm.lock");
}

async function readLock(): Promise<LockInfo | null> {
    try {
        const parsed = JSON.parse(await fs.promises.readFile(lockPath(), "utf8")) as Partial<LockInfo>;
        if (typeof parsed?.pid !== "number" || typeof parsed?.startedAt !== "number") return null;
        return { pid: parsed.pid, startedAt: parsed.startedAt };
    } catch {
        return null;
    }
}

function isProcessAlive(pid: number): boolean {
    if (!Number.isInteger(pid) || pid <= 0) return false;
    if (pid === process.pid) return true;
    try {
        process.kill(pid, 0);
        return true;
    } catch (error) {
        return errorCode(error) === "EPERM";
    }
}

async function acquireLock(): Promise<(() => Promise<void>) | null> {
    const root = cacheRoot();
    await ensureDirectories(root);

    const file = lockPath();
    const payload = JSON.stringify({ pid: process.pid, startedAt: Date.now() });
    const release = async () => {
        await fs.promises.unlink(file).catch(() => undefined);
    };

    try {
        await fs.promises.writeFile(file, payload, { flag: "wx" });
        return release;
    } catch (error) {
        if (errorCode(error) !== "EEXIST") throw error;
    }

    const existing = await readLock();
    const stale = !existing || !isProcessAlive(existing.pid) || Date.now() - existing.startedAt > LOCK_STALE_MS;
    if (!stale) return null;

    await fs.promises.unlink(file).catch(() => undefined);
    try {
        await fs.promises.writeFile(file, payload, { flag: "wx" });
        return release;
    } catch {
        return null;
    }
}

export function startBulkWarm(): Promise<WarmStats> {
    if (!isEnabled()) return Promise.resolve(warmStats());
    if (bulkPromise) return bulkPromise;
    bulkPromise = runBulkWarm().finally(() => {
        bulkPromise = null;
    });
    return bulkPromise;
}

async function runBulkWarm(): Promise<WarmStats> {
    stopping = false;
    const release = await acquireLock();
    if (!release) {
        log("bulk warm already running elsewhere");
        return warmStats();
    }

    try {
        const root = cacheRoot();
        await ensureDirectories(root);

        const targets = buildTargets();
        bulkTotal = targets.length;
        const hash = targetHash(targets);
        const manifest = await currentManifest();
        hydrateFailures(manifest);

        const reusedManifest = manifest.targetHash === hash && manifest.completedAt > 0;
        manifest.targetHash = hash;

        let missing = 0;
        for (const target of targets) {
            const found = await findDisplay(root, cacheKey(target.url), target.url);
            if (found) continue;
            missing++;
            enqueue({
                url: target.url,
                priority: target.priority,
                label: target.label,
                charId: target.charId,
                name: target.name,
                attempts: 0,
            });
        }

        log(`bulk warm: ${targets.length} targets, ${missing} missing, ${targets.length - missing} already cached${reusedManifest ? " (manifest hash match)" : ""}`);

        if (missing === 0) {
            await flushManifest(Date.now());
            log("bulk warm: cache already complete");
            return warmStats();
        }

        await drain();

        await flushManifest(Date.now());
        log(`bulk warm finished: cached ${stats.cached}, failed ${stats.failed}, permanent ${warmStats().permanentFailures}`);
        return warmStats();
    } finally {
        await release();
        bulkTotal = 0;
    }
}
