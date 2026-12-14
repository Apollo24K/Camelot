import { ItemCategory, ItemRarity, ItemType } from "../types";

export interface WildcardInput {
    category?: ItemCategory;
    grade?: ItemRarity;
    type?: ItemType;
    qty: number;
}

export const isValidWildcard = (wc: WildcardInput): boolean => !!(wc.category || wc.grade || wc.type);

export interface MergeRecipe {
    inputs?: Record<number, number>;
    weaponInputs?: Record<number, number>;
    wildcards?: WildcardInput[];
    output: number;
    coinCost?: number;
    label?: string;
}

export const mergeRecipes: MergeRecipe[] = [
    { inputs: { 786: 1, 852: 1 }, output: 853 },                   // 1x Coinmark + 1x Coinflip -> 1x Midas' Blessing
    // { inputs: { 788: 5 }, output: 844, coinCost: 50000 },        // 5x Hollow Crown → Sweet Surprise
    // { inputs: { 869: 15, 870: 15, 871: 15 }, output: 872 }, 
    { inputs: { 35: 768, 861: 100 }, weaponInputs: { 415: 1 }, wildcards: [{ grade: "legendary", type: "bow", qty: 5 }, { grade: "unique", type: "bow", qty: 10 }], output: 865 }, // Kyro: 768 Gold + 100 Frosted Skulls + 1x Tundral (mythical bow)
    { inputs: { 35: 768, 862: 100 }, weaponInputs: { 397: 1 }, wildcards: [{ grade: "legendary", type: "staff", qty: 5 }, { grade: "unique", type: "staff", qty: 10 }], output: 866 }, // Oakhaven Skies: 768 Gold + 100 Gingerbreads + 1x Crescent Skies (mythical staff)
    { inputs: { 35: 768, 863: 100 }, weaponInputs: { 423: 1 }, wildcards: [{ grade: "legendary", type: "dagger", qty: 5 }, { grade: "unique", type: "dagger", qty: 10 }], output: 867 }, // Candyshank: 768 Gold + 100 Candy Canes + 1x Arcane Slicer (mythical dagger)
    { inputs: { 35: 768, 864: 100 }, weaponInputs: { 405: 1 }, wildcards: [{ grade: "legendary", type: "axe", qty: 5 }, { grade: "unique", type: "axe", qty: 10 }], output: 868 }, // Heirloom of Festive Cheer: 768 Gold + 100 Festive Gifts + 1x Heirloom of Eternal Rest (mythical axe)
    // Example wildcard recipes:
    // { wildcards: [{ grade: "mythical", type: "bow", qty: 2 }, { grade: "mythical", qty: 8 }], output: 1234 },
];

// Backward compatibility aliases
export const runeMergeRecipes = mergeRecipes;
export type RuneMergeRecipe = MergeRecipe;
