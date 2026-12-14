/**
 * Local image path conventions.
 *
 * Art is mirrored from its remote host into `Images/<category>/<id>.<ext>`.
 * The path is derived from the source URL so data files do not need a hand
 * maintained path next to every link. Missing local files are harmless: the
 * `Asset` helper tries the local path first and falls back to the source URL.
 */

export type LocalImageCategory =
    | "characters"
    | "skins"
    | "items"
    | "enemies"
    | "classes"
    | "mounts";

const ALLOWED_EXTENSIONS = new Set(["png", "jpg", "jpeg", "gif", "webp"]);

/** Extension used for the local copy, taken from the source URL. */
export function sourceImageExtension(sourceUrl: string): string {
    if (sourceUrl) {
        try {
            const { pathname } = new URL(sourceUrl);
            const match = /\.([a-zA-Z0-9]+)$/.exec(pathname);
            const ext = match?.[1]?.toLowerCase();
            if (ext && ALLOWED_EXTENSIONS.has(ext)) return ext;
        } catch {
            // Relative or malformed URL; fall through to the regex below.
        }

        const match = /\.([a-zA-Z0-9]+)(?:[?#]|$)/.exec(sourceUrl);
        const ext = match?.[1]?.toLowerCase();
        if (ext && ALLOWED_EXTENSIONS.has(ext)) return ext;
    }

    return "png";
}

/** Relative path, from the bot's working directory, for a local image copy. */
export function localImagePath(
    category: LocalImageCategory,
    id: number,
    sourceUrl: string,
    suffix = "",
): string {
    return `Images/${category}/${id}${suffix}.${sourceImageExtension(sourceUrl)}`;
}
