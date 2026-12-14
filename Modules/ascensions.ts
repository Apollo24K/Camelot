import _ from "lodash";
import { Ability, abilities } from "./abilities";

export type AscensionSchema = {
    char_ascension?: Record<string, number>;
    items?: Record<string, number>;
} | null | undefined;

export type AscensionNode = {
    name?: string;
    desc: string;
    apply: (ability: Ability, schema?: AscensionSchema) => void;
};

// charId -> ascension nodes (index 0 = rank 1). Max rank = array length.
// Nodes are applied in order to a fresh per-battle ability clone.
export const ascensions: Record<number, AscensionNode[]> = {
    // Sinon
    77: [
        {
            desc: "Active deals **15%** more damage.",
            apply: (ability) => { ability.activeBonus += 0.15; },
        },
        {
            desc: "Every **1%** of dodge rate on the enemy = **+0.5%** damage scaling on her active.",
            apply: (ability) => { ability.dodgeScalingBonus += 0.5; },
        },
        {
            desc: "Active costs **5** less 💧.",
            apply: (ability) => { ability.cost = Math.max(0, ability.cost - 5); },
        },
        {
            desc: "Every **1%** of dodge rate on the enemy = **+0.5%** damage scaling on her active.",
            apply: (ability) => { ability.dodgeScalingBonus += 0.5; },
        },
        {
            desc: "Active deals **15%** more damage.",
            apply: (ability) => { ability.activeBonus += 0.15; },
        },
        {
            desc: "Every **1%** of dodge rate on the enemy = **+0.5%** damage scaling on her active.",
            apply: (ability) => { ability.dodgeScalingBonus += 0.5; },
        },
        {
            desc: "Active costs **5** less 💧.",
            apply: (ability) => { ability.cost = Math.max(0, ability.cost - 5); },
        },
        {
            desc: "Every **1%** of dodge rate on the enemy = **+0.5%** damage scaling on her active.",
            apply: (ability) => { ability.dodgeScalingBonus += 0.5; },
        },
    ],
    // Eren Yeager
    274: [
        {
            desc: "Active costs **5** less mana.",
            apply: (ability) => { ability.cost = Math.max(0, ability.cost - 5); },
        },
        {
            desc: "Active can be used another time.",
            apply: (ability) => { ability.usage = ability.usage + 1; },
        },
        {
            desc: "Active costs **5** less mana.",
            apply: (ability) => { ability.cost = Math.max(0, ability.cost - 5); },
        },
        {
            desc: "Active can be used another time.",
            apply: (ability) => { ability.usage = ability.usage + 1; },
        },
        {
            desc: "Active costs **5** less mana.",
            apply: (ability) => { ability.cost = Math.max(0, ability.cost - 5); },
        },
        {
            desc: "Active can be used another time.",
            apply: (ability) => { ability.usage = ability.usage + 1; },
        },
    ],
    // Zeref
    8194: [
        {
            desc: "Increases MD by **4%** for every Dark Cage owned.",
            apply: (ability) => { ability.asc = 1; },
        },
        {
            desc: "Dark Blast Inferno now increases burn dmg by **25%** for **2** rounds and *burns* the enemy once.",
            apply: (ability) => { ability.asc = 2; },
        },
        {
            desc: "Increases MD by **+3%** for every Dark Cage owned.",
            apply: (ability) => { ability.asc = 3; },
        },
        {
            desc: "His party ability has a **0.5%** chance to *burn* enemy for **1** round for every **1000** Divine scrolls owned.",
            apply: (ability, schema) => {
                ability.asc = 4;
                ability.divineScrolls = (Number(schema?.items?.[56]) || 0) + (Number(schema?.items?.[57]) || 0);
            },
        },
        {
            desc: "Increases MD by **+3%** for every Dark Cage owned.",
            apply: (ability) => { ability.asc = 5; },
        },
        {
            desc: "Dark Blast Inferno : Converts **30%** the dmg dealt by any damage from BURNING into __Flaming Dark matter__ [ <:fdm:1574628682444570624> ]. After every use of active (:sparkles:), deals **5%** of __Flaming Dark matter__ as MD for every time the active was used.",
            apply: (ability) => { ability.asc = 6; ability.flamingDarkMatter = 0; },
        },
        {
            desc: "His party ability has **+0.5%** chance to *burn* enemy for **1** round for every **1000** Divine scrolls owned.",
            apply: (ability, schema) => {
                ability.asc = 7;
                ability.divineScrolls = (Number(schema?.items?.[56]) || 0) + (Number(schema?.items?.[57]) || 0);
            },
        },
        {
            name: "✧ Seikatsu Mahō ✧",
            desc: "Every **5th** round, he has a **1%** chance to summon a __Demon__ for every **1000** Divine scrolls owned, granting a **70%** chances of twinshotting for **1** round (2 rounds if class is Demonic/Wizard) and increases Flaming Dark matter by **0.25%**.",
            apply: (ability, schema) => {
                ability.asc = 8;
                ability.divineScrolls = (Number(schema?.items?.[56]) || 0) + (Number(schema?.items?.[57]) || 0);
            },
        },
    ],
    // Ichigo Kurosaki
    9000: [
        {
            desc: "**+10%** critical rate",
            apply: (ability) => { ability.asc = 1; },
        },
        {
            desc: "**+10%** ATK",
            apply: (ability) => { ability.asc = 2; },
        },
        {
            desc: "Replaces DEF (🛡️) with __Getsuga Tensho__ (<:sgetsuga:1573875881469018192>), dealing **120%** damage before reducing incoming damage that round by **10%** of the damage dealt (CD: 6 rounds)\n-# Damage mitigation is disabled in arena",
            apply: (ability) => { ability.asc = 3; },
        },
        {
            name: "✧ Hollow Blood ✧",
            desc: "Deals **+10%** damage",
            apply: (ability) => { ability.asc = 4; },
        },
        {
            desc: "Unlocks hollow version of __Getsuga Tensho__ (<:hgetsuga:1573875839991283842>): It deals **150%** damage instead and reduces incoming damage that round by **15%** of the damage dealt (CD: 6 rounds)\n-# Damage mitigation is disabled in arena",
            apply: (ability) => { ability.asc = 5; },
        },
        {
            name: "✧ Quincy Blood ✧",
            desc: "Permanently increases DEF & MR by **20%**",
            apply: (ability) => { ability.asc = 6; },
        },
        {
            desc: "Replaces Getsuga Tensho with __Getsuga Jujisho__ (<:ggetsuga:1573875781526880357>), dealing **2** hits of **90%** damage before reducing incoming damage that round by **25%** of the equivalent (CD: 6 rounds)\n-# Damage mitigation is disabled in arena",
            apply: (ability) => { ability.asc = 7; },
        },
        {
            name: "✧ True Shikai ✧",
            desc: "Doubles effects from Ascension **1** & **2**. Last ✨ (Final Getsuga Tensho) can consume up to **300** 💧 (doubled from original 150 💧)",
            apply: (ability) => { ability.asc = 8; },
        },
    ],
    // David Martinez
    10125: [
        {
            desc: "Using ✨ additionally boosts critical damage by **25%** for that round.",
            apply: (ability) => { ability.critdmgBuff += 0.25; },
        },
        {
            desc: "Cyberpsychosis grants **+10%** critical rate permanently (once).",
            apply: (ability) => { ability.crBuff += 0.1; },
        },
        {
            desc: "Cyberpsychosis reduces enemy's DEF & MR by **+5%** (once).",
            apply: (ability) => { ability.defMrShred += 0.05; },
        },
        {
            desc: "Active max HP cost **-2%**.",
            apply: (ability) => { ability.hpSac -= 0.02; },
        },
        {
            desc: "Cyberpsychosis recovers **+10%** missing HP.",
            apply: (ability) => { ability.mHpHeal += 0.1; },
        },
        {
            desc: "When in a party with Lucy EX, active's cooldown is reduced by **1** round.",
            apply: (ability) => { ability.asc = 6; },
        },
        {
            desc: "Active max HP cost instead scales off of current HP.",
            apply: (ability) => { ability.asc = 7; },
        },
        {
            name: "✧ I’ll Take You To The Moon! I Promise! ✧",
            desc: "Ascension **6** no longer requires being in a party with Lucy EX. With Lucy EX however, the enemy has **33%** less dodge chance in his battles.",
            apply: (ability) => { ability.asc = 8; },
        },
    ],
    // Rudeus EX
    17117: [
        {
            desc: "ATK (<:stonecannon:1340376201058844733>) instead deals **100%**-**130%** magic damage. Active (<:stormbolt:1340378654919884981>) instead deals **150%**-**230%** damage.",
            apply: (ability) => { ability.magicDamage += 0.1; ability.activeBonus += 0.15; },
        },
        {
            desc: "Active (<:stormbolt:1340378654919884981>) can be used **3** more times.",
            apply: (ability) => { ability.usage += 3; },
        },
        {
            desc: "DEF (<:quagmire:1340378636284461116>)'s DEF & MR reduction lasts for **+1** round. Its DEF & MR damage cap is increased to **2.5x**.",
            apply: (ability) => { ability.defMrDuration += 1; ability.defMrCap = 872; },
        },
        {
            desc: "ATK, DEF and active costs **10** less 💧.",
            apply: (ability) => { ability.manaCostReduction += 10; ability.cost = Math.max(0, ability.cost - 10); },
        },
        {
            name: "✧ The Laplace's Breakthrough ✧",
            desc: "Starting from round **20**: ATK instead deals **160%** magical damage. DEF instead sets dodge to **85%** and decreases enemy's DEF/MR by **30%**. Active instead deals **270%** magical damage. These will cost slightly more mana.",
            apply: (ability) => { ability.rudyBT = true; },
        },
    ],
    // Gintoki EX
    17742: [
        {
            desc: "Passive ATK & CR buff can stack **5** more times.",
            apply: (ability) => { ability.psvMaxStacks += 5; },
        },
        {
            desc: "Active puts **+27%** damage on hold, and has a **+25%** chance to counter the next hit every round. These values are also shared with the party every **3** rounds.",
            apply: (ability) => { ability.actDamageOnHold += 0.27; ability.actCounterChance += 0.25; },
        },
        {
            desc: "When under **30%** HP, deals and takes **+20%** more damage.",
            apply: (ability) => { ability.psvVulnerability += 0.2; },
        },
        {
            desc: "Active no longer has timeout. Injuries are spread over **+5** rounds.",
            apply: (ability) => { ability.actTimeout = false, ability.injuriesSpread += 5; },
        },
        {
            name: "✧ The White Yakasha ✧",
            desc: "Only **67%** of original Injuries are passed on to haunt. The remaining is converted into max HP buff for **6** rounds.",
            apply: (ability) => { ability.gintokiBT = true; },
        },
    ],
    // Lucy EX
    21930: [
        {
            desc: "Immediately uploads Daemon upon entering battle, crippling the enemy for **1** round.",
            apply: (ability) => { ability.asc = 1; },
        },
        {
            desc: "Immediately uses her active once when entering battle (Ignores active-replacing effects).",
            apply: (ability) => { ability.asc = 2; },
        },
        {
            desc: "Using active when the enemy is crippled allows her to deal *doubled* the initial damage.",
            apply: (ability) => { ability.asc = 3; },
        },
        {
            desc: "When in a party with David Martinez, she cripples the enemy once every **3** rounds instead of 4, both in her own battles and as a party support.",
            apply: (ability) => { ability.asc = 4; },
        },
        {
            name: "✧ You never had to save me. ✧",
            desc: "The restriction on Ascension **4** is lifted, so her cripple cadence is **3** rounds both in her own battles and when supporting a party. However with David Martinez, she also evades her first lethal death in her own battles. If successful, she will recover all health and double her cripple vulnerability effect. However, her instability will cause her to lose **8%** max HP every round.",
            apply: (ability) => { ability.asc = 5; },
        },
    ],
    // Acheron EX
    21931: [
        {
            desc: "When falling below **30%** HP, heals **+10%** max HP and rejuvenates **+20** 💧.",
            apply: (ability) => { ability.heal += 0.1; ability.mana += 20; },
        },
        {
            desc: "Active has **2** less rounds of cooldown.",
            apply: (ability) => { ability.cd -= 2; },
        },
        {
            desc: "For every debuff on the enemy, has **+5%** critical rate.",
            apply: (ability) => { ability.asc = 3; },
        },
        {
            desc: "Using active stuns the enemy for **1** round.",
            apply: (ability) => { ability.asc = 4; },
        },
        {
            name: "✧ Apocalypse, the Emancipator ✧",
            desc: "Before active is unleashed, boosts critical rate by **100%**. Excess critical rate are converted to critical damage (Max: +100%). After using active, the opponent takes **+5%** damage permanently (Max: +30%)",
            apply: (ability) => { ability.asc = 5; },
        },
    ],
    // X (TBHX)
    24256: [
        {
            desc: "Ability cooldown reduced by **1** round.",
            apply: (ability) => { ability.cd -= 1; },
        },
        {
            desc: "Required Trust for bonus effects lowered by **5%**",
            apply: (ability) => { ability.trt -= 0.05; },
        },
        {
            desc: "Ability cooldown reduced by **1** round.",
            apply: (ability) => { ability.cd -= 1; },
        },
        {
            desc: "Required Trust for bonus effects lowered by **5%**",
            apply: (ability) => { ability.trt -= 0.05; },
        },
        {
            desc: "Ability cooldown reduced by **1** round.",
            apply: (ability) => { ability.cd -= 1; },
        },
        {
            desc: "💎 in `XD` form requirement lowered to **3** consecutive hits",
            apply: (ability) => { ability.asc = 6; },
        },
        {
            desc: "Ability cooldown reduced by **1** round.",
            apply: (ability) => { ability.cd -= 1; },
        },
        {
            name: "<:Xskill:1446886746204799159>",
            desc: "💎 in `2D` form has max trigger cap raised to **10** times.",
            apply: (ability) => { ability.asc = 8; },
        },
    ],
};

export const getAscensionRank = (charId: number, schema: AscensionSchema): number => {
    const nodes = ascensions[charId];
    if (!nodes) return 0;
    return Math.min(Math.max(schema?.char_ascension?.[charId] ?? 0, 0), nodes.length);
};

// Shared node list rendering (checkmark = unlocked, lock = not yet unlocked).
export const formatAscensionNodes = (charId: number, rank: number): string => {
    const nodes = ascensions[charId];
    if (!nodes) return "";
    return nodes.map((n, i) => i < rank
        ? `<a:check:873196253276700682> <:lvl:1559387729467416586> **${i + 1} ${n.name ? `: __${n.name}__` : ""}**\n> - ${n.desc}`
        : `<:locked:1559392336994115666> <:lvl:1559387729467416586> **${i + 1} ${n.name ? `: __${n.name}__` : ""}**\n> - ${n.desc}`).join("\n\n");
};

// Builds a per-battle ascended ability clone. Support/party call sites must pass
// the ability OWNER's schema (not the runner's) so party effects scale correctly.
export const getUserAbility = (charId: number, schema: AscensionSchema): Ability | undefined => {
    if (!(charId in abilities)) return undefined;
    const ability = _.cloneDeep(abilities[charId]) as Ability;
    const nodes = ascensions[charId];
    if (!nodes) return ability;
    const rank = getAscensionRank(charId, schema);
    for (let i = 0; i < rank; i++) nodes[i].apply(ability, schema);
    return ability;
};
