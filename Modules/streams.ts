/**
 * Build streams are lightweight identity tags shown by `/stream`.
 * They do not affect gameplay. Add a stream here and it becomes available
 * to items/abilities and to the command automatically.
 */
export const streamMeta = {
    hp: { name: "HP", emoji: "<:HP:1062043800979116143>", description: "Covers HP manipulation, draining and healing." },
    atk: { name: "ATK", emoji: "<:ATK:1063214925528440832>", description: "Interacts with ATK buffs and dealing physical damage" },
    md: { name: "MD", emoji: "<:magic_dmg:948568336621527040>", description: "Interacts with MD buffs and dealing magical damage" },
    crit: { name: "Crit", emoji: "<:crit_rate:1047269144195776512>", description: "Interacts with Critical rate, critical damage, and other critical bonuses/manipulation" },
    noncrit: { name: "Non-Crit", emoji: "🦋", description: "Interacts with non-critical hits, and effects that gain value when hits are non-critical" },
    dodge: { name: "Dodge", emoji: "<:dodge_chance:1047269150948606063>", description: "Interacts with dodge chance and effects that trigger when dodging" },
    block: { name: "Block", emoji: "<:block_rate:1217949026281066599>", description: "Interacts with block chance and effects that trigger when blocking" },
    counter: { name: "Counter", emoji: "<:counter:1340459549374546032>", description: "Interacts with counterattacks and effects that trigger when countering" },
    mana: { name: "Mana", emoji: "<:mana:1047269152957661255>", description: "Interacts with mana-regen, mana pool, and further mana-manipulation" },
    shield: { name: "Shield", emoji: "<:shield:1062050038211166310>", description: "Interacts with shield generation / shield breaking" },
    frost: { name: "Frost", emoji: "❄️", description: "Interacts with the <a:frost1:1504497507185725473><a:frost2:1504497408233705512> element. Frost hits inflict **1x** `Frost`" },
    burn: { name: "Burn", emoji: "<a:burn:1475075402295803914>", description: "Interacts with the <a:burn:1475075402295803914> element/status. Burn duration / damage bonus / manipulation" },
    lightning: { name: "Lightning", emoji: "<:lightning:1340309243827458139>", description: "Interacts with the <a:lightning1:1466832810005364928><a:lightning2:1466832855190737036><a:lightning3:1466832917014778085> element. Lightning damage bonus / twinshots" },
    stability: { name: "Stability", emoji: "<a:stability:1451561886339436675>", description: "Interacts with the <:stab1:1464513839323414549><:stab2:1464513732926509161><:stab3:1464513789935353866> mechanic, displayed via <a:stability:1451561886339436675> next to hp and mana bar. There may be different effects when stability is high/low." },
    dot: { name: "DoT", emoji: "<a:critbleed:1561929438109630474>", description: "Interacts with damage over time effects like bleed and poison" },
    dn: { name: "Death Negation", emoji: "🪽", description: "Interacts with surviving lethal hits, from death evasion to revival" },
    dmshred: { name: "DEF/MR shred", emoji: "<a:defmrshred:1579543373541417064>", description: "Interacts with decreasing or bypassing some of the enemy's DEF/MR" },
    amp: { name: "Damage Amplification", emoji: "<a:vulnerability:1579545192782897373>", description: "Interacts with all forms of generic damage amplification (e.g. Vulnerability)" },
    farming: { name: "Farming", emoji: "<a:farming:1579546793585418403>", description: "Ends battles quickly, or boosts XP or coin gain from victories" },
} as const;

export type Stream = keyof typeof streamMeta;

export const streamOrder = Object.keys(streamMeta) as Stream[];
