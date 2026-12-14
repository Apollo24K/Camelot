import { CharacterRarity } from "../types";

/**
 * Rarity badge art. Kept in its own module so the image warm target list can
 * import it without pulling in `functions.ts` (which initializes Postgres).
 */
export const rarityImages: Record<CharacterRarity, string> = {
    "VIP": "https://i.ibb.co/dwT30xDn/vip.gif",
    "EX": "https://i.ibb.co/1GDqXkg/extra-dark.gif", // "https://i.ibb.co/0V1bDLm/ex.png";
    "SS": "https://i.ibb.co/GdhDTj1/n3qj4i2.png",
    "S": "https://i.ibb.co/8KZJLLZ/aSXEB8J.png",
    "A": "https://i.ibb.co/8MTkwzf/MNNSMIP.png",
    "B": "https://i.ibb.co/WswjB19/HHgIQsZ.png",
    "C": "https://i.ibb.co/ZHRxzFB/bF4Uwq7.png",
    "D": "https://i.ibb.co/Yp26KZG/qHR5lBz.png",
};

/** Fallback badge used for unknown rarities. */
export const defaultRarityImage = "https://i.ibb.co/j6Vhb5B/zPpfb14.jpg";

/** Every badge URL, used when pre-warming the cache. */
export const rarityImageList: string[] = [...Object.values(rarityImages), defaultRarityImage];
