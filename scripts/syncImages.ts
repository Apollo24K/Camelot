import crypto from "crypto";
import fs from "fs";
import path from "path";
import { characters } from "../Modules/chars";
import { skins } from "../Modules/skins";

/**
 * Mirrors remote art into `Images/<category>/<id>.<ext>`.
 *
 *   npm run images:chars
 *   npm run images:skins
 *   npm run images:chars -- --limit=20
 *   npm run images:chars -- --concurrency=4 --retries=6
 *   npm run images:chars -- --force
 *   npm run images:chars -- --dry-run
 *   npm run images:skins -- --verify
 *
 * Files are written atomically and existing files are skipped, so the script
 * can be stopped and restarted at any time. Progress is recorded under
 * `Storage/<category>-image-sync.json`; `Images/` and `Storage/` are gitignored.
 */

type Category = "characters" | "skins";

type Target = {
    id: number;
    name: string;
    label: "base" | "static";
    url: string;
    relativePath: string;
};

type Failure = {
    url: string;
    path: string;
    attempts: number;
    permanent: boolean;
    error: string;
};

type SyncState = {
    version: 1;
    category: Category;
    startedAt: number;
    updatedAt: number;
    total: number;
    completed: number;
    downloaded: number;
    skipped: number;
    failed: number;
    bytes: number;
    failures: Record<string, Failure>;
};

type Options = {
    category: Category;
    concurrency: number;
    retries: number;
    timeoutMs: number;
    limit: number | null;
    force: boolean;
    dryRun: boolean;
    verify: boolean;
};

type CategoryConfig = {
    dir: string;
    buildTargets: () => Target[];
};

const ROOT = process.cwd();
const STORAGE_DIR = path.join(ROOT, "Storage");
const TMP_DIR = path.join(STORAGE_DIR, "image-sync-tmp");
const USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
const RETRY_DELAYS_MS = [3_000, 8_000, 20_000, 30_000, 45_000, 60_000];
const MAX_BYTES = 30 * 1024 * 1024;

class FetchError extends Error {
    readonly status?: number;
    readonly permanent: boolean;

    constructor(message: string, status?: number, permanent = false) {
        super(message);
        this.name = "FetchError";
        this.status = status;
        this.permanent = permanent;
    }
}

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

function errorCode(error: unknown): string | undefined {
    return typeof error === "object" && error !== null && "code" in error
        ? String((error as { code?: unknown; }).code)
        : undefined;
}

function parseNumberArg(name: string, fallback: number): number {
    const prefix = `--${name}=`;
    const raw = process.argv.find((arg) => arg.startsWith(prefix))?.slice(prefix.length);
    if (raw === undefined) return fallback;
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : fallback;
}

function parseOptions(): Options {
    const categoryArg = process.argv.find((arg) => arg.startsWith("--category="))?.split("=")[1];
    const category: Category = categoryArg === "skins" ? "skins" : "characters";
    const limitRaw = process.argv.find((arg) => arg.startsWith("--limit="))?.split("=")[1];
    const limit = limitRaw === undefined ? null : Number(limitRaw);
    return {
        category,
        concurrency: Math.max(1, Math.min(32, parseNumberArg("concurrency", 3))),
        retries: Math.max(1, Math.min(12, parseNumberArg("retries", 6))),
        timeoutMs: parseNumberArg("timeout", 30_000),
        limit: limit !== null && Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : null,
        force: process.argv.includes("--force"),
        dryRun: process.argv.includes("--dry-run"),
        verify: process.argv.includes("--verify"),
    };
}

function buildTargetsForCharacters(): Target[] {
    const targets: Target[] = [];
    const seen = new Map<string, string>();

    const add = (charId: number, name: string, label: Target["label"], url: string, relativePath: string | undefined) => {
        if (!url || !relativePath) return;
        const existing = seen.get(relativePath);
        if (existing !== undefined) {
            if (existing !== url) console.warn(`[images] path collision for ${relativePath}: ${existing} vs ${url}`);
            return;
        }
        seen.set(relativePath, url);
        targets.push({ id: charId, name, label, url, relativePath });
    };

    for (const char of characters) {
        add(char.id, char.name, "base", char.image, char.imagePath);
        add(char.id, char.name, "static", char.staticImage ?? "", char.staticImagePath);
    }

    return targets;
}

function buildTargetsForSkins(): Target[] {
    const targets: Target[] = [];
    const seen = new Map<string, string>();

    for (const skin of skins) {
        if (!skin.image || !skin.imagePath) continue;
        const existing = seen.get(skin.imagePath);
        if (existing !== undefined) {
            if (existing !== skin.image) console.warn(`[images] path collision for ${skin.imagePath}: ${existing} vs ${skin.image}`);
            continue;
        }
        seen.set(skin.imagePath, skin.image);
        targets.push({ id: skin.id, name: skin.name, label: "base", url: skin.image, relativePath: skin.imagePath });
    }

    return targets;
}

const CATEGORIES: Record<Category, CategoryConfig> = {
    characters: { dir: path.join(ROOT, "Images", "characters"), buildTargets: buildTargetsForCharacters },
    skins: { dir: path.join(ROOT, "Images", "skins"), buildTargets: buildTargetsForSkins },
};

function sniffImage(buffer: Buffer): string | null {
    if (buffer.length >= 8
        && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return "png";
    if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "jpg";
    if (buffer.length >= 6
        && buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x38) return "gif";
    if (buffer.length >= 12
        && buffer.toString("ascii", 0, 4) === "RIFF"
        && buffer.toString("ascii", 8, 12) === "WEBP") return "webp";
    return null;
}

async function existingFileIsUsable(file: string, verify: boolean): Promise<boolean> {
    try {
        const stat = await fs.promises.stat(file);
        if (!stat.isFile() || stat.size <= 0) return false;
        if (!verify) return true;

        const handle = await fs.promises.open(file, "r");
        try {
            const buffer = Buffer.alloc(16);
            await handle.read(buffer, 0, buffer.length, 0);
            return sniffImage(buffer) !== null;
        } finally {
            await handle.close();
        }
    } catch {
        return false;
    }
}

async function fetchImage(target: Target, options: Options): Promise<Buffer> {
    let response: Response;
    try {
        response = await fetch(target.url, {
            redirect: "follow",
            signal: AbortSignal.timeout(options.timeoutMs),
            headers: {
                "user-agent": USER_AGENT,
                accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
                referer: "https://ibb.co/",
            },
        });
    } catch (error) {
        throw new FetchError(`fetch failed: ${errorMessage(error)}`);
    }

    if (!response.ok) {
        const permanent = [400, 401, 403, 404, 410, 415, 451].includes(response.status);
        throw new FetchError(`HTTP ${response.status}`, response.status, permanent);
    }

    const contentType = (response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    if (contentType && !contentType.startsWith("image/") && contentType !== "application/octet-stream") {
        throw new FetchError(`non-image content-type: ${contentType}`, response.status, true);
    }

    const declared = Number(response.headers.get("content-length") ?? "");
    if (Number.isFinite(declared) && declared > MAX_BYTES) {
        throw new FetchError(`image too large: ${declared} bytes`, response.status, true);
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.byteLength === 0) throw new FetchError("empty response body", response.status, true);
    if (buffer.byteLength > MAX_BYTES) throw new FetchError(`image too large: ${buffer.byteLength} bytes`, response.status, true);

    if (!sniffImage(buffer)) {
        throw new FetchError(`unrecognized image bytes (content-type ${contentType || "missing"})`, response.status, true);
    }

    return buffer;
}

async function downloadWithRetry(target: Target, options: Options): Promise<{ buffer: Buffer; attempts: number; }> {
    let lastError: unknown;
    for (let attempt = 1; attempt <= options.retries; attempt++) {
        try {
            return { buffer: await fetchImage(target, options), attempts: attempt };
        } catch (error) {
            lastError = error;
            const permanent = error instanceof FetchError ? error.permanent : false;
            if (permanent || attempt >= options.retries) break;

            const delay = RETRY_DELAYS_MS[Math.min(attempt - 1, RETRY_DELAYS_MS.length - 1)];
            const jitter = Math.floor(Math.random() * 750);
            console.warn(`[images] retry ${attempt}/${options.retries} for ${target.relativePath} in ${Math.round((delay + jitter) / 1000)}s: ${errorMessage(error)}`);
            await sleep(delay + jitter);
        }
    }

    const permanent = lastError instanceof FetchError ? lastError.permanent : false;
    const status = lastError instanceof FetchError ? lastError.status : undefined;
    throw new FetchError(errorMessage(lastError), status, permanent);
}

async function writeAtomic(file: string, buffer: Buffer, force: boolean): Promise<void> {
    const temp = path.join(TMP_DIR, `${path.basename(file)}.${process.pid}.${crypto.randomBytes(4).toString("hex")}.tmp`);
    try {
        await fs.promises.writeFile(temp, buffer);
        if (force) await fs.promises.unlink(file).catch(() => undefined);
        await fs.promises.rename(temp, file);
    } catch (error) {
        await fs.promises.unlink(temp).catch(() => undefined);
        throw error;
    }
}

function formatDuration(ms: number): string {
    if (!Number.isFinite(ms) || ms <= 0) return "?";
    const seconds = Math.round(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
}

async function main(): Promise<void> {
    const options = parseOptions();
    const category = CATEGORIES[options.category];
    const statePath = path.join(STORAGE_DIR, `${options.category}-image-sync.json`);
    const allTargets = category.buildTargets();
    const targets = options.limit === null ? allTargets : allTargets.slice(0, options.limit);

    const labelCounts = targets.reduce<Record<string, number>>((acc, target) => {
        acc[target.label] = (acc[target.label] ?? 0) + 1;
        return acc;
    }, {});
    const labelSummary = Object.entries(labelCounts).map(([label, count]) => `${count} ${label}`).join(", ");
    console.log(`[images] ${options.category}: ${targets.length} targets (${labelSummary}), concurrency ${options.concurrency}, retries ${options.retries}`);

    if (options.dryRun) {
        for (const target of targets.slice(0, 10)) {
            console.log(`[images] ${target.label.padEnd(6)} #${target.id} ${target.relativePath} <- ${target.url}`);
        }
        if (targets.length > 10) console.log(`[images] ... and ${targets.length - 10} more`);
        return;
    }

    await fs.promises.mkdir(category.dir, { recursive: true });
    await fs.promises.mkdir(TMP_DIR, { recursive: true });

    const startedAt = Date.now();
    const state: SyncState = {
        version: 1,
        category: options.category,
        startedAt,
        updatedAt: startedAt,
        total: targets.length,
        completed: 0,
        downloaded: 0,
        skipped: 0,
        failed: 0,
        bytes: 0,
        failures: {},
    };

    let completed = 0;
    let downloaded = 0;
    let skipped = 0;
    let failed = 0;
    let bytes = 0;
    let stopped = false;
    let cursor = 0;
    let lastProgressAt = 0;
    let lastFlushAt = 0;
    let flushPromise: Promise<void> | null = null;

    const flushState = (final = false): Promise<void> => {
        const now = Date.now();
        if (!final && now - lastFlushAt < 5_000) return Promise.resolve();
        if (flushPromise) return flushPromise;
        lastFlushAt = now;

        state.updatedAt = now;
        state.completed = completed;
        state.downloaded = downloaded;
        state.skipped = skipped;
        state.failed = failed;
        state.bytes = bytes;
        state.failures = { ...state.failures };

        const payload = `${JSON.stringify(state, null, 2)}\n`;
        flushPromise = (async () => {
            const temp = `${statePath}.tmp`;
            await fs.promises.writeFile(temp, payload);
            await fs.promises.rename(temp, statePath);
        })().catch((error) => {
            console.error(`[images] could not write state: ${errorMessage(error)}`);
        }).finally(() => {
            flushPromise = null;
        });
        return flushPromise;
    };

    const logProgress = (force = false): void => {
        const now = Date.now();
        if (!force && now - lastProgressAt < 10_000 && completed % 100 !== 0) return;
        lastProgressAt = now;

        const elapsed = now - startedAt;
        const rate = completed > 0 ? completed / (elapsed / 60_000) : 0;
        const remaining = targets.length - completed;
        const eta = rate > 0 ? (remaining / rate) * 60_000 : Infinity;
        console.log(`[images] ${completed}/${targets.length} (${downloaded} new, ${skipped} existing, ${failed} failed) ${(bytes / 1024 / 1024).toFixed(1)} MB | ${rate.toFixed(1)}/min | ETA ${formatDuration(eta)}`);
    };

    process.on("SIGINT", () => {
        if (stopped) return;
        stopped = true;
        console.warn("[images] stopping after the current downloads; rerun to resume");
    });

    const worker = async (): Promise<void> => {
        for (;;) {
            if (stopped) return;
            const index = cursor++;
            if (index >= targets.length) return;
            const target = targets[index];
            const absolute = path.resolve(ROOT, target.relativePath);

            if (!options.force && await existingFileIsUsable(absolute, options.verify)) {
                skipped++;
                completed++;
                logProgress();
                continue;
            }

            try {
                const { buffer, attempts } = await downloadWithRetry(target, options);
                await writeAtomic(absolute, buffer, options.force);
                downloaded++;
                bytes += buffer.byteLength;
                state.failures[target.relativePath] && delete state.failures[target.relativePath];
                if (attempts > 1) console.log(`[images] saved ${target.relativePath} after ${attempts} attempts`);
            } catch (error) {
                failed++;
                const permanent = error instanceof FetchError ? error.permanent : false;
                const code = errorCode(error);
                state.failures[target.relativePath] = {
                    url: target.url,
                    path: target.relativePath,
                    attempts: options.retries,
                    permanent,
                    error: `${errorMessage(error)}${code ? ` (${code})` : ""}`,
                };
                console.warn(`[images] failed #${target.id} ${target.name} (${target.relativePath}): ${errorMessage(error)}`);
            }

            completed++;
            logProgress();
            void flushState();
            await sleep(50 + Math.floor(Math.random() * 50));
        }
    };

    await Promise.all(Array.from({ length: options.concurrency }, () => worker()));
    await flushState(true);
    logProgress(true);

    if (failed > 0) {
        const first = Object.values(state.failures).slice(0, 10);
        console.warn(`[images] ${options.category} finished with ${failed} failure(s); first ${first.length}:`);
        for (const failure of first) console.warn(`  - ${failure.path}: ${failure.error}`);
        console.warn(`[images] full failure list: ${statePath}`);
    } else {
        console.log(`[images] ${options.category} finished with no failures`);
    }
}

main().catch((error) => {
    console.error(`[images] fatal: ${errorMessage(error)}`);
    process.exitCode = 1;
});
