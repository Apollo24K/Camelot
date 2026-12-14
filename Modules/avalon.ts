import { ChatInputCommandInteraction } from "discord.js";
import { achievements } from "./achievements";
import { customEmojis, addHeal, deleteReplyIn, imageChange, unfreeze } from "./functions";
import Trigger from "./trigger";
import { Buffs, DetailedStats, MatchStats, TriggerEvents, TriggerOptions } from "../types";
import { customHpBars } from "./customHpBars";

export default class Avalon {
    constructor({ myStats, eStats }: { myStats: any, eStats: any; }) {
        // this._userBuffs = Avalon.getBuffs();
        // this._enemyBuffs = Avalon.getBuffs();

    };

    static checkIfEnded(myStatsC: DetailedStats, eStatsC: DetailedStats, mybuffs: Buffs, ebuffs: Buffs, matchStats: MatchStats, notice: string[], interaction: ChatInputCommandInteraction, minionDefeated: any, editEmbed: any, endMatch: any) {
        if (myStatsC.forceLoose) {
            endMatch("l");
            return;
        };
        if (myStatsC.hp < 1) {
            if (matchStats.currentCharacter) {
                matchStats.trigger("minionDeath", myStatsC, eStatsC, mybuffs, ebuffs, {});
                return minionDefeated("my");
            };
            if (myStatsC.stayAlive > 0) {
                myStatsC.stayAlive--;
                myStatsC.hp = Math.floor(myStatsC.maxhp / 2);
                notice.push(`\n➕ ${myStatsC.name} stays alive...`);
                matchStats.turn = 1;
                editEmbed();
                return;
            };
            if (!eStatsC.blockRevival && myStatsC.revivedTotal < myStatsC.maxRevivals && myStatsC.rev > Math.random()) {
                myStatsC.revivedTotal++;
                myStatsC.hp = Math.floor(myStatsC.maxhp * myStatsC.revhp);
                notice.push(`\n🪽 ${myStatsC.name} survived! Restored **${myStatsC.hp}** HP`);
                matchStats.trigger("revival", myStatsC, eStatsC, mybuffs, ebuffs, {});
                unfreeze(myStatsC);
                matchStats.turn = 1;
                editEmbed();

                // Achievements
                achievements[24].check(interaction, interaction.user, myStatsC.revivedTotal), achievements[25].check(interaction, interaction.user, myStatsC.revivedTotal), achievements[26].check(interaction, interaction.user, myStatsC.revivedTotal); // The Show Must Go On
            } else if (myStatsC.phase && myStatsC.maxphase && myStatsC.phase < myStatsC.maxphase && eStatsC.hp >= 1) {
                myStatsC.hp = Math.max(myStatsC.maxhp, 1);
                notice.push(`\n🔄️ **PHASE CHANGE!** ${(myStatsC.phaseNotif) ? myStatsC.phaseNotif[myStatsC.phase - 1] : `${myStatsC.name} recovered all health.`}`);
                myStatsC.phase++;
                matchStats.trigger("phaseChange", myStatsC, eStatsC, mybuffs, ebuffs, {});
                unfreeze(myStatsC);
                editEmbed();
                return;
            } else {
                if (eStatsC.playerDeathMessage) {
                    if (Array.isArray(eStatsC.playerDeathMessage)) {
                        notice.push(`\n${eStatsC.playerDeathMessage[Math.floor(Math.random() * eStatsC.playerDeathMessage.length)]}`);
                    } else notice.push(`\n${eStatsC.playerDeathMessage}`);
                };
                // Player dies — but also check if enemy died simultaneously
                if (eStatsC.hp < 1) {
                    if (matchStats.currentOpponent) {
                        matchStats.trigger("minionDeath", eStatsC, myStatsC, ebuffs, mybuffs, {});
                        minionDefeated("e");
                    } else {
                        if (!myStatsC.blockRevival && eStatsC.revivedTotal < eStatsC.maxRevivals && eStatsC.rev > Math.random()) {
                            eStatsC.revivedTotal++;
                            eStatsC.hp = Math.floor(eStatsC.maxhp * eStatsC.revhp);
                            notice.push(`\n<:revival:1341347208590790759> ${eStatsC.name} survived! Restored **${eStatsC.hp}** HP`);
                            matchStats.trigger("revival", eStatsC, myStatsC, ebuffs, mybuffs, {});
                        } else if (eStatsC.phase && eStatsC.maxphase && eStatsC.phase < eStatsC.maxphase) {
                            eStatsC.hp = Math.max(eStatsC.maxhp, 1);
                            notice.push(`\n🔄️ **PHASE CHANGE!** ${(eStatsC.phaseNotif) ? eStatsC.phaseNotif[eStatsC.phase - 1] : `${eStatsC.name} recovered all health.`}`);
                            eStatsC.phase++;
                            matchStats.trigger("phaseChange", eStatsC, myStatsC, ebuffs, mybuffs, {});
                        } else {
                            if (eStatsC.deathMessage) {
                                if (Array.isArray(eStatsC.deathMessage)) {
                                    notice.push(`\n${eStatsC.deathMessage[Math.floor(Math.random() * eStatsC.deathMessage.length)]}`);
                                } else notice.push(`\n${eStatsC.deathMessage}`);
                            };
                            endMatch(matchStats.winconInvert ? "l" : "w");
                            return;
                        };
                    };
                };
                endMatch(matchStats.winconInvert ? "w" : "l");
            };
        } else if (eStatsC.hp < 1) {
            if (matchStats.currentOpponent) {
                matchStats.trigger("minionDeath", eStatsC, myStatsC, ebuffs, mybuffs, {});
                return minionDefeated("e");
            };
            if (!myStatsC.blockRevival && eStatsC.revivedTotal < eStatsC.maxRevivals && eStatsC.rev > Math.random()) {
                eStatsC.revivedTotal++;
                eStatsC.hp = Math.floor(eStatsC.maxhp * eStatsC.revhp);
                notice.push(`\n<:revival:1341347208590790759> ${eStatsC.name} survived! Restored **${eStatsC.hp}** HP`);
                matchStats.trigger("revival", eStatsC, myStatsC, ebuffs, mybuffs, {});
                matchStats.turn = 1;
                editEmbed();
                return;
            }
            else if (eStatsC.phase && eStatsC.maxphase && eStatsC.phase < eStatsC.maxphase) {
                eStatsC.hp = Math.max(eStatsC.maxhp, 1);
                notice.push(`\n🔄️ **PHASE CHANGE!** ${(eStatsC.phaseNotif) ? eStatsC.phaseNotif[eStatsC.phase - 1] : `${eStatsC.name} recovered all health.`}`);
                eStatsC.phase++;
                matchStats.trigger("phaseChange", eStatsC, myStatsC, ebuffs, mybuffs, {});
                matchStats.turn = 1;
                editEmbed();
            } else {
                if (eStatsC.deathMessage) {
                    if (Array.isArray(eStatsC.deathMessage)) {
                        notice.push(`\n${eStatsC.deathMessage[Math.floor(Math.random() * eStatsC.deathMessage.length)]}`);
                    } else notice.push(`\n${eStatsC.deathMessage}`);
                };
                endMatch(matchStats.winconInvert ? "l" : "w");
            };
        };
    };

    static hpbar(hp: number, mana: number, hpBarId: number | null = 0) {

        const hpBarTheme = customHpBars[hpBarId || 0];

        return hpBarTheme.getHpBar(hp, mana);

        // let bar = "";
        // if (hp > 0 && mana > 0) bar += "<:dblhm:944322994749210735>";
        // else if (hp > 0) bar += "<:dblh:944322994895990855>";
        // else if (mana > 0) bar += "<:dblm:944322994971476038>";
        // else return "<:dbl:944322994585612319><:db:944322995067957288><:db:944322995067957288><:db:944322995067957288><:db:944322995067957288><:db:944322995067957288><:db:944322995067957288><:db:944322995067957288><:db:944322995067957288><:dbr:944322994778554400>";

        // hp > 0.1 ? hp -= 0.1 : hp = 0;
        // mana > 0.1 ? mana -= 0.1 : mana = 0;
        // let ret = 8;
        // while (ret--) {
        //     if (hp && mana) bar += "<:dbhm:944322994942144542>";
        //     else if (hp) bar += "<:dbh:944322995336409128>";
        //     else if (mana) bar += "<:dbm:944322995088916541>";
        //     else bar += "<:db:944322995067957288>";
        //     hp > 0.1 ? hp -= 0.1 : hp = 0;
        //     mana > 0.1 ? mana -= 0.1 : mana = 0;
        // };

        // if (hp && mana) bar += "<:dbrhm:944322997144158318>";
        // else if (hp) bar += "<:dbrh:944322995122503750>";
        // else if (mana) bar += "<:dbrm:944322995135086602>";
        // else bar += "<:dbr:944322994778554400>";
        // return bar;
    };

    static statusIcon(side: DetailedStats) {
        let iconbar = "";

        // ABILITY-SPECIFIC
        if (side.stability) { // Stability - Yor Forger, Loid Forger, Accelerator
            switch (true) {
                case side.stability <= 0: iconbar += "<:stability0:1446880287396200599>"; break;
                case side.stability <= 25: iconbar += "<:stability1:1446880326029934714>"; break;
                case side.stability <= 50: iconbar += "<:stability2:1446880353263423528>"; break;
                case side.stability <= 75: iconbar += "<:stability3:1446880381327376425>"; break;
                case side.stability <= 100: iconbar += "<:stabilityfull:1446880407579656243>"; break;
                default: iconbar += "<:stabilityfull:1446880407579656243>"; break;
            };
        };

        if (side.nbs > 0) iconbar += "<:NBS:1449333178765541491>"; // Nightsoul Blessing - Mavuika
        if (side.hacking) iconbar += "<:9SHack:1373261619924172940>"; // Hacking - 2B & 9S EX
        if (side.marked > 0) iconbar += "𓇬"; // Mark of Skandha - Nahida
        if (side.temple > 0) iconbar += "💡"; // Temple - Nahida
        if (typeof side.dreamState === `number` && side.dreamState > -1) { // Dream State - Kisogi
            switch (side.dreamState) {
                case 0: iconbar += ":zzz:"; break;
                case 1: iconbar += "<:dream2:1449402981320626186>"; break;
                case 2: iconbar += "<:dream3:1449747554517389413>"; break;
            };
        };
        if (side.formX) { // X-State - X (TBHX)
            switch (side.formX) {
                case 1: iconbar += "🚶🏻‍♂️"; break;
                case 2: iconbar += "<:Xskill:1446886746204799159>"; break;
            };
        };

        if (side.elimination) { // Akame
            switch (Math.floor(side.elimination / 10)) {
                case 0: iconbar += "<:tierI:1461197271134634176>"; break;
                case 1: iconbar += "<:tierII:1461197224011894878>"; break;
                case 2: iconbar += "<:tierIII:1461197179036368998>"; break;
                case 3: iconbar += "<:tierIV:1461197108550832190>"; break;
                case 4: iconbar += "<:tierV:1461197069799653468>"; break;
            };
        };

        if (side.wing) { // Accelerator
            switch (side.wing) {
                case 1: iconbar += "<:blackwing:1459920122549633285>"; break;
                case 2: iconbar += "🪽"; break;
            };
        };

        if (side.ce && side.ceCap) {
            switch (true) {
                case (side.ce / side.ceCap) <= 0: iconbar += "<:ce1:1468213404463534090>"; break;
                case (side.ce / side.ceCap) <= 0.25: iconbar += "<:ce2:1468213982966845502>"; break;
                case (side.ce / side.ceCap) <= 0.5: iconbar += "<:ce3:1468214304158257203>"; break;
                case (side.ce / side.ceCap) <= 0.75: iconbar += "<:ce4:1468214557892677727>"; break;
                case (side.ce / side.ceCap) <= 1: iconbar += "<:ce5:1468214821437575178>"; break;
                default: side.ceCap ? iconbar += "<:ce5:1468214821437575178>" : ""; break;
            };
        };

        if (side.lunarDomain) iconbar += "<a:columult:1480218976184176847>"; // Columbina EX

        if (side.dragonbane >= 0) {
            switch (Math.floor(side.dragonbane / 5)) {
                case 0: iconbar += "<a:abi0:1477495568493445272>"; break;
                case 1: iconbar += "<a:abi1:1477495624638136380>"; break;
                case 2: iconbar += "<a:abi2:1477495683362721964>"; break;
                case 3: iconbar += "<a:abi3:1477495734789210112>"; break;
                default: iconbar += "<a:abi3:1477495734789210112>"; break;
            };
        };

        if (side.hiyukiState) { // Hiyuki EX
            switch (side.hiyukiState) {
                case 2: iconbar += "<:Foreclaimed:1504133701737517208>"; break;
                case 3: iconbar += "<a:Iai:1504133875813584996>"; break;
            };
        };

        if (side.manaCircle) iconbar += "<a:manacircle:1505922588277477540>";

        // GENERAL
        if (side.timeFrozen) iconbar += "<:noATK:1450109657426300948>";

        if (side.burnduration > 0) {
            switch (side.burntype) {
                case 1: iconbar += "<a:burn:1475075402295803914>"; break; // Default
                case 2: iconbar += "<a:plasma:1480572957788082267>"; break; // Wizard
                case 3: iconbar += "<a:vivium:1480572908496490710>"; break; // Arthur Leywin
                default: iconbar += "<a:burn:1475075402295803914>"; break;
            };
        };

        if (side.critbleed) iconbar += "<a:critbleed:1561929438109630474>";

        if (side.SPshield) {
            switch (side.SPshieldType) {
                case 1: iconbar += "<:spshield1:1501752295182827560>"; break; // NereID
                default: break;
            };
        };

        // Any future status
        return iconbar;
    };

    static padStats(stats: DetailedStats) {
        let line1 = customEmojis.atk, line2 = customEmojis.md;

        let len = Math.max(`${stats.atk}`.length, `${stats.md}`.length);
        line1 += `\`${" ".repeat(len - `${stats.atk}`.length)}${stats.atk}\`` + customEmojis.def;
        line2 += `\`${" ".repeat(len - `${stats.md}`.length)}${stats.md}\`` + customEmojis.mr;

        len = Math.max(`${stats.def}`.length, `${stats.mr}`.length);
        line1 += `\`${" ".repeat(len - `${stats.def}`.length)}${stats.def}\`` + customEmojis.cr;
        line2 += `\`${" ".repeat(len - `${stats.mr}`.length)}${stats.mr}\`` + customEmojis.dodge;

        len = Math.max(`${Math.floor(stats.cr * 100)}`.length, `${Math.floor(stats.dodge * 100)}`.length);
        line1 += `\`${" ".repeat(len - `${Math.floor(stats.cr * 100)}`.length)}${Math.floor(stats.cr * 100)}%\`` + customEmojis.cd;
        line2 += `\`${" ".repeat(len - `${Math.floor(stats.dodge * 100)}`.length)}${Math.floor(stats.dodge * 100)}%\`` + customEmojis.mg;

        len = Math.max(`${Math.floor(stats.cd * 100)}`.length, `${stats.mg}`.length);
        line1 += `\`${" ".repeat(len - `${Math.floor(stats.cd * 100)}`.length)}${Math.floor(stats.cd * 100)}%\``;
        line2 += `\`${" ".repeat(len - `${stats.mg}`.length)}+${stats.mg}\``;

        return line1 + "\n" + line2;
    };

    static getDifficulty(epDiff: number) { // epDiff = myEP/eEP
        if (epDiff >= 1.25) return "<a:arrow_green:916716811842621450> Threat Level: **Easy**";
        if (epDiff >= 0.75) return "<a:arrow_orange:916716747623641210> Threat Level: **Medium**";
        if (epDiff >= 0.5) return "<a:arrow_red:916716702618767401> Threat Level: **Hard**";
        return "<a:arrow_black:916718325386588221> Threat Level: **Impossible**";
    };

    static getMatchStats(interaction: ChatInputCommandInteraction, flags: any = {}) {
        const matchStats: MatchStats = {
            turn: 1,
            round: 1,
            user: interaction.user.id,
            roundCheck: 1,
            ended: false,
            interaction: interaction,
            actionSequence: flags.actionSequence ?? [],
            turnSkill: 0,
            timeout: 0,
            defUsed: 0,
            p1usedblock: -1,
            p2usedblock: -1,
            combodmg: 0,
            revivedTotal: 0,
            collector: {},
            abilityUsed: 0,
            blockAbilities: 0,
            loot: 0,
            lootm: 1,
            xpboost: 0,
            currentCharacter: 0, // 1 = minion
            currentOpponent: 0,
            myStatsCC: {},
            eStatsCC: {},
            tdChance: 0,
            shieldBreak: 0,
            allowExecution: flags.allowExecution ?? true,
            damageFormula: "default" as "default" | `log_scale_${number}`,

            sendWarning: function ({ content, ephemeral = true }: { content: string, ephemeral?: boolean; }) {
                // Suppress warning if action sequence is active
                if (this.actionSequence.length > 0) return;
                if (matchStats.interaction.commandName === "arena") return (interaction.channel?.isSendable()) ? interaction.channel.send(content).then((msg) => setTimeout(() => msg.delete(), deleteReplyIn)).catch((err) => console.log(err)) : false;

                this.interaction.followUp({ content, ephemeral });
            },

            listeners: {} as Record<TriggerEvents, Trigger[]>,
            on: function (event: TriggerEvents, options: TriggerOptions | ((...args: any[]) => any)): () => void {
                if (this.listeners[event] === undefined) this.listeners[event] = [];

                let triggerId: number;

                if (typeof options === "object") {
                    const trigger = new Trigger({ ...options, event });
                    triggerId = trigger.id;

                    this.listeners[event]?.push(trigger);
                } else {
                    const trigger = new Trigger({ event, callback: options });
                    triggerId = trigger.id;

                    this.listeners[event]?.push(trigger);
                };

                return (() => this.off(event, triggerId));
            },
            off: function (event: TriggerEvents, trigger: Trigger | number) {
                if (this.listeners[event] !== undefined) {
                    this.listeners[event] = this.listeners[event]?.filter(listener => listener !== trigger && listener.id !== trigger);
                };
            },
            trigger: function (event: TriggerEvents, caster: any, target: any, casterBuff: any, targetBuff: any, options: any = {}) {
                this.listeners[event]?.forEach(trigger => {
                    if (trigger.target !== undefined && target !== trigger.target) return;

                    const used = trigger.callback({ trigger, caster, target, casterBuff, targetBuff, matchStats: this, options });
                    if (used) trigger.used++;
                    trigger.duration--;

                    if (trigger.used >= trigger.maxUsage) {
                        this.off(event, trigger);
                    };

                    if (trigger.duration < 1) {
                        this.off(event, trigger);
                    };

                    if (trigger.maxRound < this.round) {
                        this.off(event, trigger);
                    };
                });
            },
        };
        Object.keys(flags).forEach((e) => (matchStats as any)[e] = flags[e]);
        return matchStats;
    };

    static getBuffs(): Buffs {
        return {
            "hp": [], // [new buffInfo("*", 1.5, 3), new buffInfo("+", 30, 5, 10)]
            "atk": [],
            "def": [],
            "ep": [],
            "md": [],
            "mr": [],
            "cr": [],
            "cd": [],
            "td": [],
            "br": [],
            "agility": [],
            "dodge": [],
            "mana": [],
            "mg": [],
            "sm": [],
            "rev": [],
            "revhp": [],
        };
    };

    static applyBuffs(stats: DetailedStats, eStats: DetailedStats, obj: Buffs, ebuff: Buffs, matchstats: MatchStats, notice: string[]) {
        (Object.keys(obj) as (keyof Buffs)[]).forEach((stat) => {
            if (obj[stat].length) obj[stat].forEach((buff) => {
                // While unbuffable (BUFFLESS), still process debuffs and tick durations down.
                if (!stats.unbuffable || buff.isDebuff) {
                    if (stat === "hp" && buff.type === "+") {
                        const heal = buff.isDebuff
                            ? Math.min(buff.range[1], Math.max(buff.range[0], (buff.val * Math.pow(0.99895, Math.max(stats.def, stats.mr)))))
                            : Math.min(buff.range[1], Math.max(buff.range[0], buff.val));
                        addHeal(stats, eStats, stats, obj, ebuff, matchstats, notice, ``, heal, {});
                    } else {
                        switch (buff.type) {
                            case "*": stats[stat] = Math.floor(stats[stat] * Math.min(buff.range[1], Math.max(buff.range[0], buff.val))); break;
                            case "+": stats[stat] += Math.min(buff.range[1], Math.max(buff.range[0], buff.val)); break;
                            case "=": stats[stat] = Math.min(buff.range[1], Math.max(buff.range[0], buff.val)); break;
                            default: false; break;
                        };
                    };
                    switch (buff.ctype) {
                        case "*": buff.val = Math.floor(buff.val * buff.change); break;
                        case "+": buff.val += buff.change; break;
                        case "=": buff.val = buff.change; break;
                        default: false; break;
                    };
                };
                buff.last--;
            });
            if (obj[stat].length) obj[stat] = obj[stat].filter((buff) => buff.last > 0);
        });
        stats.sm += stats.mg;
        if (typeof stats.manaGained !== 'undefined') stats.manaGained += stats.mg;
        if (stats.sm > stats.mana) stats.sm = stats.mana;
    };

    static consumeActiveMana(matchStats: any, myStatsC: any, buffs: any, myChar: any, notice: any, Embed: any, thumbnail: any) {
        if (myStatsC.consumeMana > 0) {
            myStatsC.sm -= myStatsC.consumeMana;
            if (myStatsC.consumeMana > myStatsC.sm) {
                myStatsC.heap1.forEach((e: any) => {
                    buffs[e.type].forEach((a: any, i: number) => {
                        if (a.id === e.id) buffs[e.type].splice(i, 1);
                    });
                    if (e.type === "mg") myStatsC[e.type] += e.buff;
                    else if (e.type !== "hp") myStatsC[e.type] -= e.buff;
                });
                myStatsC.consumeMana = 0;
                myStatsC.heap1 = [];
                imageChange(Embed, matchStats, myStatsC, thumbnail);
                return notice.push(`\n⚜️ **${myChar.name}** stopped ${myChar.gender === "F" ? "her" : "his"} transformation`);
            };
        };
    };

};
