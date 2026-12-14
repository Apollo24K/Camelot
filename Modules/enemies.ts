import { ActionRowBuilder, ButtonStyle, ButtonBuilder } from "discord.js";
import { Buffs, CharacterRarity, DetailedStats, Gender, IenemyInfo, IentityInfo, IskillInfo } from "../types";
import buffInfo from "./buffs";
import delayedBuffs from "./delayedBuffs";
import { dealDamage, addHeal, customEmojis, freeze, unfreeze } from "./functions";
import skillInfo from "./skills";
import { AbilityResponse } from "./components";

export class enemyInfo implements IenemyInfo {
    private _name: string;
    private _species: string;
    private _title: string;
    private _gender: Gender;
    private _boss: boolean;
    private _setStats: object;
    private _multStats: object;
    private _addStats: object;
    private _loot: number[];
    private _image: Array<`https://${string}`>;
    private _floor: number[];
    private _id: number;
    private _ability?: IskillInfo;

    constructor(name: string, species: string, title: string, gender: Gender, boss: boolean, setStats: object, multStats: object, addStats: object, loot: number[], image: Array<`https://${string}`>, floor: number[], id: number, ability?: IskillInfo) {
        this._name = name;
        this._species = species;
        this._title = title;
        this._gender = gender;
        this._boss = boss;
        this._setStats = setStats;
        this._multStats = multStats;
        this._addStats = addStats;
        this._loot = loot;
        this._image = image;
        this._floor = floor;
        this._id = id;
        this._ability = ability;
    };

    get name() {
        return this._name;
    };
    get species() {
        return this._species;
    };
    get title() {
        return this._title;
    };
    get gender() {
        return this._gender;
    };
    get boss() {
        return this._boss;
    };
    get setStats() {
        return this._setStats;
    };
    get multStats() {
        return this._multStats;
    };
    get addStats() {
        return this._addStats;
    };
    get loot() {
        return this._loot;
    };
    get image() {
        return this._image;
    };
    get floor() {
        return this._floor;
    };
    get id() {
        return this._id;
    };
    get ability() {
        return this._ability;
    };

    get url() {
        return this.image[Math.floor(Math.random() * this.image.length)];
    };

    // Entity info
    get alias(): string[] {
        return [];
    };
    get rarity(): CharacterRarity {
        return "D";
    };
    get rarityEmoji(): string {
        return "<:DTier:869316616071032843>";
    };
    get rarityValue(): number {
        return 0;
    };
};

export const enemies: enemyInfo[] = [
    new enemyInfo("Slime", "Slime", "a Slime", "NB", false, { mdChance: 1 }, { md: 1.1 }, { hp: 10 }, [40], ["https://i.ibb.co/yWHMQT9/slime.png"], [1, 2, 3, 4, 6, 7, 8, 9], 0),
    new enemyInfo("Skeleton", "Skeleton", "a Skeleton", "NB", false, {}, {}, { shield: 10, br: 0.05 }, [41], ["https://i.ibb.co/Hz73P9Q/s.png", "https://i.ibb.co/SVKxHF4/s.png"], [1, 2, 3, 4, 6, 7, 8, 9], 1),
    new enemyInfo("Direwolf", "Direwolf", "a Direwolf", "NB", false, {}, {}, {}, [42], ["https://i.ibb.co/3yky5nD/D.png"], [1, 2, 3, 4, 6, 7, 8, 9], 2),
    new enemyInfo("Goblin", "Goblin", "a Goblin", "M", false, {}, {}, { shield: 30 }, [43], ["https://i.ibb.co/jfBtZ1Q/g1.png", "https://i.ibb.co/b1YMVnv/g3.png", "https://i.ibb.co/64vWDRt/g.png"], [3, 4, 6, 7, 8, 9, 11, 12, 13, 14], 3),
    new enemyInfo("Skeleton Soldier", "Skeleton", "a Skeleton", "M", true, {}, {}, {}, [41], ["https://i.ibb.co/chdgQGf/ss.png"], [5], 4),
    new enemyInfo("Retar", "Wolf", "a Wolf", "M", false, {}, {}, {}, [42], ["https://i.ibb.co/0BDYjvG/r.png"], [6, 7, 8, 9, 11, 12, 13, 14], 5),
    new enemyInfo("Werewolf", "Werewolf", "a Werewolf", "M", false, {}, {}, {}, [42], ["https://i.ibb.co/8x5RRPB/w.png", "https://i.ibb.co/VqkvYLW/w2.png", "https://i.ibb.co/qkXNdcp/w7.png", "https://i.ibb.co/YRs6L0y/w0.png"], [6, 7, 8, 9, 11, 12, 13, 14], 6),
    new enemyInfo("Illfang", "Kobold Lord", "the Kobold Lord", "M", true, { mdChance: 0.5 }, {}, {}, [664], ["https://i.ibb.co/GH0gJxG/il.png"], [10], 7),
    new enemyInfo("Skeleton Wolf", "Skeleton Wolf", "a Skeleton Wolf", "M", false, {}, {}, {}, [41, 42], ["https://i.ibb.co/Stp0dCT/sw.png"], [11, 12, 13, 14], 8),
    new enemyInfo("Death Spot", "Werewolf", "a Werewolf", "M", true, {}, {}, {}, [42], ["https://i.ibb.co/6JRGgSK/spot.png"], [15], 9),
    new enemyInfo("Silverwing", "Silverwing", "a Silverwing", "NB", false, { mdChance: 1 }, {}, {}, [44], ["https://i.ibb.co/X2fz8cc/silverwing.png"], [16, 17, 18, 19, 21, 22, 23, 24], 10),
    new enemyInfo("Lizardman", "Lizardman", "a Lizardman", "M", false, {}, {}, { shield: 100 }, [45], ["https://i.ibb.co/GnXmw3y/l3.png", "https://i.ibb.co/1Kym5M8/l2.png", "https://i.ibb.co/7Xk3LYz/l.png", "https://i.ibb.co/pvg2jGn/li.png", "https://i.ibb.co/d4sYN2k/L1.png"], [16, 17, 18, 19, 21, 22, 23, 24], 11),
    new enemyInfo("Geld", "Orc Lord", "the Orc Lord", "M", true, {}, {}, {}, [46], ["https://i.ibb.co/2q7VXkT/rc.png"], [20], 12),
    new enemyInfo("Serpent", "Serpent", "a Serpent", "NB", false, { mdChance: 1 }, {}, {}, [47], ["https://i.ibb.co/jGFxTrZ/s.png"], [21, 22, 23, 24], 13),
    new enemyInfo("Beru", "Ant King", "the Ant King", "M", true, { mdChance: 0.66 }, {}, {}, [669], ["https://i.ibb.co/6Dx3Mdd/b.png"], [25], 14),
    new enemyInfo("Kaonashi", "Ghost", "a Ghost", "NB", false, { mdChance: 1 }, {}, {}, [88], ["https://i.ibb.co/ZNRSPXs/gh.png"], [21, 22, 23, 24, 26, 27, 28, 29], 15),
    new enemyInfo("Zenberu", "Dragon Tusk", "a Dragon Tusk", "M", true, {}, {}, {}, [667], ["https://i.ibb.co/yV3YW6B/image.png"], [30], 16),
    new enemyInfo("Sky Dragon", "Sky Dragon", "a Sky Dragon", "NB", false, { mdChance: 1 }, {}, { cd: 0.4 }, [667], ["https://i.ibb.co/XDgVQmT/sd.png", "https://i.ibb.co/FJbBpc6/sd2.png"], [31, 32, 33, 34, 36, 37, 38, 39], 17),
    new enemyInfo("Gleam Eyes", "Minotaur", "a Minotaur", "M", true, {}, {}, { cd: 0.5 }, [89], ["https://i.ibb.co/VL0Kxmz/ge.png"], [35], 18),
    new enemyInfo("Bicorn", "Bicorn", "a Bicorn", "NB", false, {}, {}, {}, [89], ["https://i.ibb.co/hLwMYSn/bc.png"], [36, 37, 38, 39, 41, 42, 43, 44], 19),
    new enemyInfo("Entoma", "Arachnoid", "an Arachnoid", "F", true, { mdChance: 1 }, {}, {}, [669], ["https://i.ibb.co/XkFT4pM/e.png"], [40], 20),
    new enemyInfo("CZ2128 Delta", "Automaton", "an Automaton", "F", true, { mdChance: 1 }, {}, {}, [671], ["https://i.ibb.co/FsSx42T/cz.png"], [45], 21),
    new enemyInfo("Earth Golem", "Golem", "an Earth Golem", "M", false, {}, {}, {}, [668], ["https://i.ibb.co/C2fHr5M/gl.png"], [41, 42, 43, 44, 46, 47, 48, 49], 22),
    new enemyInfo("Narberal Gamma", "Doppelgänger", "a Doppelgänger", "F", true, { mdChance: 1 }, {}, {}, [674], ["https://i.ibb.co/f1WjFRH/g.png"], [50], 23),
    new enemyInfo("Ice Golem", "Golem", "an Ice Golem", "M", false, {}, {}, {}, [49], ["https://i.ibb.co/bN7RBX3/igg.png"], [46, 47, 48, 49, 51, 52, 53, 54], 24),
    new enemyInfo("Lupusregina Beta", "Werewolf", "a Werewolf", "F", true, { mdChance: 1 }, {}, {}, [673], ["https://i.ibb.co/F5Brx59/beta.png"], [55], 25),
    new enemyInfo("Fire Golem", "Golem", "a Fire Golem", "M", false, {}, {}, {}, [48], ["https://i.ibb.co/kVLJGgH/fg.png"], [51, 52, 53, 54, 56, 57, 58, 59], 26),
    new enemyInfo("Cocytus", "Vermin Lord", "a Vermin Lord", "M", true, { mdChance: 0.25 }, {}, {}, [49], ["https://i.ibb.co/Z6JGcQ4/c.png"], [60], 27),
    new enemyInfo("Wight", "Wight", "a Wight", "M", false, { mdChance: 0.5 }, {}, {}, [41], ["https://i.ibb.co/6yDHvNw/wk.png"], [61, 62, 63, 64, 66, 67, 68, 69, 71, 72, 73, 74], 28),
    new enemyInfo("Demiurge", "Arch Devil", "an Arch Devil", "M", true, { mdChance: 1 }, {}, {}, [92], ["https://i.ibb.co/1Z4Rb2N/d.png"], [65], 29),
    new enemyInfo("Death Dragon", "Death Dragon", "a Death Dragon", "M", false, { mdChance: 0.5 }, {}, {}, [41], ["https://i.ibb.co/yY5xhzB/d.png"], [66, 67, 68, 69, 71, 72, 73, 74], 30),
    new enemyInfo("Albert", "Death Paladin", "a Death Paladin", "M", true, { mdChance: 0.15 }, {}, {}, [672], ["https://i.ibb.co/tHkgdwJ/albert.png"], [70], 31),
    new enemyInfo("Adalman", "Wight King", "the Wight King", "M", true, { mdChance: 1 }, {}, {}, [41, 663], ["https://i.ibb.co/17mGxbM/a.png"], [75], 32),
    new enemyInfo("Treant", "Treant", "a Treant", "NB", false, {}, {}, {}, [670], ["https://i.ibb.co/yn6wcSR/Treant.png"], [76, 77, 78, 79, 81, 82, 83, 84], 33),
    new enemyInfo("Hercules", "Demigod", "a Demigod", "M", true, {}, {}, {}, [91], ["https://i.ibb.co/PTLf68Z/h.png"], [80], 34),
    new enemyInfo("Brain Eater", "Brain Eater", "a Brain Eater", "M", false, {}, {}, {}, [665], ["https://i.ibb.co/zXTZkW7/brain-eater.jpg"], [81, 82, 83, 84, 86, 87, 88, 89], 35),
    new enemyInfo("Enkidu", "Homunculus", "a Homunculus", "NB", true, { mdChance: 0.2 }, {}, {}, [90], ["https://i.ibb.co/qgLmpzb/hc.png"], [85], 36),
    new enemyInfo("Death Knight", "Death Knight", "a Death Knight", "M", false, {}, {}, {}, [41], ["https://i.ibb.co/JvSdTvr/death-knight.png"], [81, 82, 83, 84, 86, 87, 88, 89], 37),
    new enemyInfo("Albedo", "Succubus", "a Succubus", "F", true, {}, {}, {}, [675], ["https://i.ibb.co/XDZpgFd/ab.png"], [90], 38),
    new enemyInfo("Gilgamesh", "Demigod", "a Demigod", "M", true, { mdChance: 0.8 }, {}, {}, [663, 666], ["https://i.ibb.co/8zQhj3V/k.png"], [91], 39),
    new enemyInfo("King Hassan", "Servant", "a Servant", "M", true, {}, {}, {}, [663, 664], ["https://i.ibb.co/DtTZsRv/ha.png"], [92], 40),
    new enemyInfo("Diablo", "Primordial Demon", "a Primordial Demon", "M", true, { mdChance: 1 }, {}, {}, [92], ["https://i.ibb.co/yk3P2f9/noir.png"], [93], 41),
    new enemyInfo("Raphael", "Demon Slime", "the Voice of the World", "F", true, { mdChance: 0.5 }, {}, {}, [40], ["https://i.ibb.co/dgwF05f/R.png"], [94], 42),
    new enemyInfo("Guy Crimson", "Primordial Demon", "a Demon Lord", "M", true, { mdChance: 1 }, {}, {}, [92], ["https://i.ibb.co/y4Rjv3L/guy.png"], [95], 43),
    new enemyInfo("Igneel", "Dragon", "a Fire Dragon", "M", true, { mdChance: 1 }, {}, {}, [48, 667], ["https://i.ibb.co/6Bck42F/igneel.png"], [96], 44),
    new enemyInfo("Acnologia", "Dragon", "the Dragon King", "M", true, { mdChance: 1 }, {}, {}, [663, 667], ["https://i.ibb.co/qNXB6sm/acnnologia.png"], [97], 45),
    new enemyInfo("Vaision", "Dragon", "a Dragon Lord", "M", true, {}, {}, {}, [49, 667], ["https://i.ibb.co/DDVwf6b/pdl.png"], [98], 46),
    new enemyInfo("Ainz Ooal Gown", "Overlord", "the Overlord", "M", true, { mdChance: 1 }, {}, { mana: 120 }, [673], ["https://i.ibb.co/9NZgKGJ/aog.png"], [99], 47),
    new enemyInfo("Veldora", "True Dragon", "a True Dragon", "M", true, { mdChance: 0.75 }, {}, {}, [48, 667], ["https://i.ibb.co/ds61TGkm/veldora.png"], [100], 48),
    new enemyInfo("Ciel", "Lord of Wisdom", "a Manas", "NB", true, {}, {}, {}, [829], ["https://i.ibb.co/cXVv40nn/ciel.png"], [101], 49),
    new enemyInfo("McBurn", "The Blazing Demon", "the Beyond", "M", true, {}, {}, { mana: 120 }, [798], ["https://i.ibb.co/Y4Jhf9vF/mcburnsta1.png"], [102], 50),
    new enemyInfo("Father", "Homunculus", "the Dwarf in the Flask", "M", true, {}, {}, {}, [90, 804], ["https://i.ibb.co/xR0gfYT/Father-51.jpg"], [103], 51),
    new enemyInfo("Eliza (alter)", "Merchant", "the Dealer", "F", true, {}, {}, {}, [664, 854], ["https://i.ibb.co/mVpYmph7/c.webp"], [104], 52),
    new enemyInfo("Antares", "Dragon", "The Monarch of Destruction", "M", true, {}, {}, {}, [48, 667, 831], ["https://i.ibb.co/bgSjmKSC/Solo-leveling.webp"], [105], 53),
    new enemyInfo("Nereid", "Sea Nymph", "the Unyielding", "F", true, {}, {}, {}, [88, 830], ["https://i.ibb.co/n8sNFd3f/content.jpg"], [106], 54),
    new enemyInfo("Ryomen Sukuna", "Fingers", "the King of Curses", "M", true, { mg: 50 }, {}, {}, [663, 803], ["https://i.ibb.co/bMHzQvfy/images-7.webp"], [107], 55),
    new enemyInfo("Aneira (alter)", "Human", "the Queen of Frost", "F", true, {}, {}, {}, [832], ["https://i.ibb.co/5W81qNCw/c.png"], [108], 56),
    new enemyInfo("Rainee (alter)", "Human", "a Healer", "F", true, {}, {}, {}, [666, 825], ["https://i.ibb.co/ZRsdwRtW/c.webp"], [109], 57),
    new enemyInfo("Sung Jin Woo", "Human", "the Shadow Monarch", "M", true, {}, {}, {}, [92, 663, 833], ["https://i.ibb.co/Vb8bdLg/Gt-Bam-O3-WEAISL7z.jpg"], [110], 58),
    new enemyInfo("Oktavia von Seckendorff", "Witch", "the Mermaid Witch", "F", true, {}, {}, {}, [847], ["https://i.ibb.co/JR1CZ7f5/image-1.jpg"], [111], 59),
    new enemyInfo("Ophelia", "Witch", "the Wudan Witch", "F", true, {}, {}, {}, [847], ["https://i.ibb.co/dw0kfh5L/image-3.jpg"], [112], 60),
    new enemyInfo("Candeloro", "Witch", "the Dress-up Witch", "F", true, {}, {}, {}, [847], ["https://i.ibb.co/qLFJ70mk/image-4.jpg"], [113], 61),
    new enemyInfo("Homulily", "Witch", "the Nutcracker Witch", "F", true, {}, {}, {}, [847], ["https://i.ibb.co/nMjbdtjv/image-5.jpg"], [114], 62),
    new enemyInfo("Kriemhild Gretchen", "Witch", "the Witch of Salvation", "F", true, {}, {}, { mana: 200 }, [834], ["https://i.ibb.co/qMBdXLzC/image-9.jpg"], [115], 63),
    new enemyInfo("Medusa", "Gorgon", "the Petrifying Gorgon", "F", true, {}, {}, {}, [827], ["https://i.ibb.co/4vRtQPS/c.jpg"], [116], 64),
    new enemyInfo("Kuronosu", "Human", "the Time Manipulator", "M", true, { mana: 500 }, {}, {}, [826], ["https://i.ibb.co/20WKD1Y4/kuronosu.gif"], [117], 65),
    new enemyInfo("Espathera (alter)", "Human", "the Pathfinder", "F", true, {}, {}, {}, [826], ["https://i.ibb.co/pjB7hsJs/c.webp"], [118], 66),
    new enemyInfo("Iustitia", "Celestial", "the Arbiter", "F", true, {}, {}, {}, [826], ["https://i.ibb.co/DDRmSyfv/Iu-2.jpg"], [119], 67),
    new enemyInfo("Luxuria (alter)", "Human", "the Magnetic", "NB", true, { mana: 300 }, {}, {}, [826], ["https://i.ibb.co/hRmFmPty/c.webp"], [120], 68),
];

export const bossMobs: enemyInfo[] = [
    new enemyInfo("Rumbleguard", "Golem", "a Golem", "M", true, {}, {}, { mana: 120 }, [], ["https://i.ibb.co/5g62cgWT/c.png"], [], 0),
    new enemyInfo("Sylvanoss", "Treant", "a Treant", "M", true, {}, {}, { mana: 160 }, [], ["https://i.ibb.co/r2p7SJyM/c.png"], [], 1),
    new enemyInfo("Celestion", "Dragon", "a Dragon", "M", true, {}, {}, { mana: 200 }, [], ["https://i.ibb.co/992ngL1c/image.png"], [], 2),
    new enemyInfo("Malevokar", "Demon", "a Demon", "M", true, {}, {}, { mana: 300 }, [], ["https://i.ibb.co/mC7txbTX/image.png"], [], 3),

    new enemyInfo("Goblin King", "Goblin", "the Goblin King", "M", true, {}, {}, { mana: 300 }, [], ["https://i.imgur.com/my5sSRm.png"], [], 4),
    new enemyInfo("Goblin General", "Goblin", "a Goblin General", "M", true, {}, {}, { mana: 300 }, [], ["https://i.imgur.com/wOPVWnw.png"], [], 5),

    new enemyInfo("Pumpkin Lord", "Pumpkin", "the Pumpkin Lord", "M", true, {}, {}, { mana: 360 }, [], ["https://i.imgur.com/aiAdjFs.jpg"], [], 6),
    new enemyInfo("Pumpkin General", "Pumpkin", "a Pumpkin General", "M", true, {}, {}, { mana: 180 }, [], ["https://i.imgur.com/i6Odc7i.jpg"], [], 7),
    new enemyInfo("Pumpkin Imp", "Pumpkin", "a Pumpkin Imp", "NB", false, {}, {}, { mana: 60 }, [], ["https://i.imgur.com/Au6LNIx.jpg"], [], 8),

    new enemyInfo("Eggsplorer", "Egg", "the Eggsplorer", "M", true, {}, {}, { mana: 360 }, [], ["https://i.ibb.co/YQ2S4Km/eggsplorer.gif"], [], 9),
    new enemyInfo("Eggsecutioner", "Egg", "an Eggsecutioner", "M", true, {}, {}, { mana: 180 }, [], ["https://i.ibb.co/R0zrMJy/eggsecutioner.png"], [], 10),
    new enemyInfo("Scrambler", "Egg", "a Scrambler", "NB", false, {}, {}, { mana: 60 }, [], ["https://i.ibb.co/ykvrQ11/scrambler.png"], [], 11),

    new enemyInfo("Aneira", "Human", "the Queen of Frost", "F", true, {}, {}, {}, [], ["https://i.ibb.co/qFcwY4sX/aneiraf.png"], [], 12),
    new enemyInfo("Yeti", "Beast", "the Frozen Colossus", "M", true, {}, {}, {}, [], ["https://i.ibb.co/S75qkPQh/yetif.png"], [], 13),
    new enemyInfo("Wraiths", "Spirit", "the Hollow Choir", "NB", false, {}, {}, {}, [], ["https://i.ibb.co/Kxg8JNzv/wraithf.png"], [], 14),

];

export const crazeMobs2023: enemyInfo[] = [
    new enemyInfo("Dimensional Soul Eater", "Soul Eater", "a Soul Eater", "M", false, {}, {}, { def: 1000000000 }, [], ["https://i.imgur.com/hgLxMZi.png"], [], 0),
    new enemyInfo("Earth Golem", "Golem", "an Earth Golem", "M", false, {}, {}, { mr: 1000000000 }, [], ["https://i.ibb.co/C2fHr5M/gl.png"], [], 1),
    new enemyInfo("Vinsmoke Sanji", "Human", "a Prince", "M", false, {}, {}, { def: 1000000000, mr: 1000000000 }, [], ["https://i.imgur.com/VjKQEo7.png"], [], 2),
    new enemyInfo("Qual", "Demon", "the Elder Sage of Corruption", "M", false, {}, { hp: 5.072 }, { def: 130, mr: 130 }, [], ["https://i.ibb.co/pjhqgsj/c.png"], [], 3),
    new enemyInfo("Bojji", "Human", "a Prince", "M", false, {}, { hp: 0.4, atk: 0.8, md: 0.8 }, { dodge: 1, br: 1 }, [], ["https://i.ibb.co/njT6dJJ/c.png"], [], 4),
    new enemyInfo("Skeleton Soldier", "Skeleton", "a Skeleton", "M", false, {}, { hp: 1.27 }, { shield: 1000000 }, [], ["https://i.ibb.co/chdgQGf/ss.png"], [], 5),
    new enemyInfo("Mahito", "Cursed Spirit", "a Cursed Spirit", "M", true, {}, { hp: 0.7 }, { def: 120, mr: 120 }, [], ["https://i.imgur.com/Bs8wN1o.jpg"], [], 6),
    new enemyInfo("Sir Crocodile", "Human", "a Sand Human", "M", false, {}, { hp: 0.9053 }, { def: 150, mr: 150 }, [], ["https://i.ibb.co/3r4hQ7n/crocodile.png"], [], 7),
    new enemyInfo("Jiro Awasaka", "Human", "a Curse User", "M", false, {}, { hp: 7.783 }, { def: 1000, mr: 1000 }, [], ["https://i.ibb.co/Ld9t6TC/a.png"], [], 8),
    new enemyInfo("Durin", "Dragon", "a Dragon", "M", true, {}, { hp: 12.639, atk: 2, md: 2 }, { def: 10000, mr: 10000 }, [], ["https://i.ibb.co/87wCQ1N/durin.png"], [], 9),
    new enemyInfo("Kaito Kid", "Human", "a master thief", "M", false, {}, { hp: 5.545, atk: 1.33, md: 1.33 }, { def: 1000, mr: 1000 }, [], ["https://i.ibb.co/2hw39BL/c.png"], [], 10),
    new enemyInfo("Garou", "Human", "a Hero Hunter", "M", true, {}, { hp: 3.893, atk: 10, md: 10 }, { def: 200, mr: 200 }, [], ["https://i.ibb.co/hynQvJ1/c.png"], [], 11),
    new enemyInfo("Slime", "Slime", "a Slime", "NB", false, {}, { hp: 0.55 }, {}, [], ["https://i.ibb.co/yWHMQT9/slime.png"], [], 12),
    new enemyInfo("Satoru Gojo", "Human", "the strongest", "M", true, {}, { hp: 43.2813, atk: 2.734, md: 2.734 }, { dodge: 1, br: 1, def: 100000, mr: 100000 }, [], ["https://i.imgur.com/XxHMIba.png"], [], 13),

];

export const crazeMobs2024: enemyInfo[] = [
    /* 0 - Apofurbyn't: Deal magic damage */ new enemyInfo("His name is NOT Apofurby", "Furby", "a Furby", "M", false, {}, {}, { def: 1000000000 }, [], ["https://i.ibb.co/NmmCjVX/f.png"], [], 0),
    /* 1 - Dormarox: Deal physical damage */ new enemyInfo("Dormarox", "Golem", "the rock-eating Troll", "M", false, {}, {}, { mr: 1000000000 }, [], ["https://i.ibb.co/rs49qwx/t.png"], [], 1),
    /* 2 - Boa Hancock: Use luffy */ new enemyInfo("Boa Hancock", "Human", "the Snake Princess", "F", false, {}, {}, { def: 1000000000, mr: 1000000000 }, [], ["https://i.ibb.co/3YfY4dd/c.png"], [], 2),
    /* 3 - Aura: Have a larger mana pool than her */ new enemyInfo("Aura", "Demon", "the great Demon", "F", true, {}, {}, { def: 1000000000, mr: 1000000000, mana: 690, sm: 300 }, [], ["https://i.ibb.co/k0GmVpb/aura.png"], [], 3),
    /* 4 - Escanor: Fight him between 08:00-16:00*/ new enemyInfo("Escanor", "Human", "the Lion King", "M", true, {}, { hp: 8.674 }, { def: 5000, mr: 5000 }, [], ["https://i.ibb.co/qjBwR1d/c.png"], [], 4),
    /* 5 - Izuru Kira: Don't use weapons or armor */ new enemyInfo("Izuru Kira", "Human", "the Shinigami", "M", false, {}, { hp: 6.783 }, { def: 1000, mr: 1000 }, [], ["https://i.ibb.co/2K8RQt1/c.png"], [], 5),
    /* 6 MISSING - Zoro: He's lost */ new enemyInfo("Zoro", "Human", "the Pirate Hunter", "M", false, {}, { hp: 6.783 }, { def: 1000, mr: 1000 }, [], ["https://i.ibb.co/rdgvjc2/z.png"], [], 6),
    /* 7 - Pandemonium: Use rogue dagger to charm */ new enemyInfo("Pandemonium", "Pandemonium Larvae", "a Shikigami Snack", "F", false, {}, { hp: 2.674 }, { def: 1000000000, mr: 1000000000 }, [], ["https://i.ibb.co/DYv9PXG/c.png"], [], 7),
    /* 8 - Light Yagami: Use Brook */ new enemyInfo("Light Yagami", "Human", "the God of a New World", "M", false, {}, { hp: 6.283 }, { def: 1000000000, mr: 1000000000 }, [], ["https://i.ibb.co/8PXyV6Y/c.png"], [], 8),
    /* 9 - Lelouch: Use 2B to prevent eye contact */ new enemyInfo("Lelouch vi Britannia", "Human", "the Demon Emperor", "M", false, {}, { hp: 6.283 }, { def: 1000000000, mr: 1000000000 }, [], ["https://i.ibb.co/0jWj3bn/c.png"], [], 9),
    /* 10 - Larry: Twinshot Megumin */ new enemyInfo("Larry", "Cockroach", "Larry", "M", false, {}, { hp: 3.42, atk: 12.8, md: 12.8 }, { dodge: 1, br: 1, def: 1200, mr: 1200 }, [], ["https://i.ibb.co/YXSRsCL/larry.png"], [], 10),
    /* 11 - Wamuu: Run away */ new enemyInfo("Wamuu", "Human", "the Warrior of Wind", "M", false, {}, { atk: 1.8, md: 1.8, hp: 69.69 }, { def: 5000, mr: 5000 }, [], ["https://i.ibb.co/PzR845y/wamuu.png"], [], 11),
    /* 12 - Floor: Use Arima Kana */ new enemyInfo("Floor", "Floor", "the Floor", "M", true, {}, { hp: 3.42, atk: 12.8, md: 12.8 }, { dodge: 1, br: 1, def: 1200, mr: 1200 }, [], ["https://i.ibb.co/YtXbDwp/floor.png"], [], 12),
    /* 13 - Fuutarou Uesugi: Try QQ Girls, only one is correct */ new enemyInfo("Fuutarou Uesugi", "Human", "Mr. Honor-Roll", "M", false, {}, {}, {}, [], ["https://i.ibb.co/GT9fLQ8/c.png"], [], 13),
    /* 14 - Mob: Reach round 100 without dealing damage */ new enemyInfo("Mob", "Human", "the Psycho Helmet", "M", false, {}, { atk: 42, md: 42, hp: 99.99 }, { dodge: 0, br: 0 }, [], ["https://i.ibb.co/f8HX8Y9/c.png"], [], 14),
    /* 15 - Sukuna */ new enemyInfo("Sukuna", "Cursed Spirit", "the King of Curses", "M", true, {}, { hp: 333.33, atk: 5, md: 5 }, { def: 1000000000, mr: 1000000000 }, [], ["https://i.ibb.co/9p7zvsV/c.png"], [], 15),

];

export const crazeMobs: enemyInfo[] = [
    /* 0 - Soul Eater: Deal magic damage */ new enemyInfo("Dimensional Soul Eater", "Soul Eater", "a Soul Eater", "M", false, {}, {}, { def: 1000000000 }, [], ["https://i.imgur.com/hgLxMZi.png"], [], 0),
    /* 1 - Golem: Deal physical damage */ new enemyInfo("Earth Golem", "Golem", "an Earth Golem", "M", false, {}, {}, { mr: 1000000000 }, [], ["https://i.ibb.co/C2fHr5M/gl.png"], [], 1),
    /* 2 - Mime (E33): Deal true damage */ new enemyInfo("Mime (E33)", "Human", "the mime", "M", false, {}, {}, { def: 1000, mr: 1000, shield: 1000000000 }, [], ["https://i.ibb.co/CKb1nK9q/mime.png"], [], 2),
    /* 3 - Luffy: Equip a fish */ new enemyInfo("Monkey D. Luffy", "Human", "the Straw Hat Pirate", "M", true, {}, { hp: 56.674 }, { def: 1000000000, mr: 1000000000 }, [], ["https://i.ibb.co/kgn4Qpmd/luffy.png"], [], 3),
    /* 4 - APPLe: Use Ryuk */ new enemyInfo("APPLe", "Apple", "a cursed apple", "M", true, {}, { hp: 56.674 }, { def: 1000000000, mr: 1000000000 }, [], ["https://i.ibb.co/996Ls3rX/apple.png"], [], 4),
    /* 5 - Puss in Boots: Defeat him 9 times */ new enemyInfo("Puss in Boots", "Cat", "the cat in the boots", "M", false, {}, { hp: 3.183 }, { def: 600, mr: 600 }, [], ["https://i.ibb.co/rKF9rqgM/c.png"], [], 5),
    /* 6 - Thorfinn: Don't fight him */ new enemyInfo("Thorfinn", "Human", "Karlsefni", "M", false, {}, { hp: 53.783, atk: 0, md: 0 }, { def: 1000000000, mr: 1000000000 }, [], ["https://i.ibb.co/yB4R9s4L/c.png"], [], 6),
    /* 7 - Satsuki Kiryuuin: Use Ryuuko with no armor */ new enemyInfo("Satsuki Kiryuuin", "Human", "the Student Council President", "F", false, {}, { hp: 22.674 }, { def: 1000000000, mr: 1000000000 }, [], ["https://i.ibb.co/HTTw04X8/c.png"], [], 7),
    /* 8 - Akaza: Use Tanjiro, Giyuu in party */ new enemyInfo("Akaza", "Demon", "the Upper Moon 3", "M", true, {}, { hp: 62.283, atk: 2, md: 2 }, { def: 1000000000, mr: 1000000000 }, [], ["https://i.ibb.co/Kp8ZGj8V/c.png"], [], 8),
    /* 9 - Land: Use Übel, Serie in party */ new enemyInfo("Land", "Human", "a First Class Mage", "M", true, {}, { hp: 2.883 }, { def: 1000000000, mr: 1000000000 }, [], ["https://i.ibb.co/j9gwjVCX/c.png"], [], 9),
    /* 10 - World: Use Kanna to eat the world */ new enemyInfo("The World", "Planet", "the World", "NB", true, {}, { hp: Infinity }, { dodge: 1, br: 1, def: 1000000000, mr: 1000000000 }, [], ["https://i.ibb.co/YBtRjWsK/c.png"], [], 10),
    /* 11 - Reze */ new enemyInfo("Reze", "Devil", "the Bomb Devil", "F", true, {}, { hp: 1.783 }, { def: 600, mr: 600 }, [], ["https://i.ibb.co/8DcRNmCt/c.png"], [], 11),
    /* 12 - Natsuki Subaru */ new enemyInfo("Natsuki Subaru", "Human", "Barusu", "M", false, {}, {}, {}, [], ["https://i.ibb.co/DbZ2tZR/c.png"], [], 12),
    /* 13 - Mayuri Shiina - Save her from death */ new enemyInfo("Mayuri Shiina", "Human", "Mayushii", "F", false, {}, {}, {}, [], ["https://i.ibb.co/cch3W45d/c.png"], [], 13),

];


export const rollingCowMobs: enemyInfo[] = [
    new enemyInfo("Blazetread", "Cow", "a Blazetread", "NB", false, { hp: 9_999_999_999 }, {}, { atk: 400, md: 400, def: 400, mr: 400 }, [], ["https://i.ibb.co/XjDnyyb/blazetread.png"], [], 0),
    new enemyInfo("Lurknight", "Cow", "a Lurknight", "NB", false, { hp: 6_969_696_969 }, {}, { atk: 400, md: 400, def: 400, mr: 400 }, [], ["https://i.ibb.co/TPkmyMK/lurknight.png"], [], 1),
    new enemyInfo("Malamire", "Cow", "a Malamire", "NB", false, { hp: 9_999_999_999 }, {}, { atk: 400, md: 400, def: 400, mr: 400 }, [], ["https://i.ibb.co/pbNvWhH/malamire.png"], [], 2),
    new enemyInfo("Duskgroth", "Cow", "a Duskgroth", "NB", false, { hp: 9_999_999_999 }, {}, { atk: 400, md: 400, def: 400, mr: 400 }, [], ["https://i.ibb.co/Y8XLTvX/duskgroth.png"], [], 3),
    new enemyInfo("Cliffheart", "Cow", "a Cliffheart", "NB", false, { hp: 9_999_999_999 }, {}, { atk: 400, md: 400, def: 400, mr: 400 }, [], ["https://i.ibb.co/gSsXYsn/cliffheart.png"], [], 4),
    new enemyInfo("Jesterbull", "Cow", "a Jesterbull", "NB", false, { hp: 9_999_999_999 }, {}, { atk: 400, md: 400, def: 400, mr: 400 }, [], ["https://i.ibb.co/k0BF4rx/jb.png"], [], 5),

];

export const rankupDummy = new enemyInfo("Examiner", "Doll", "the Examiner", "NB", true, { hp: 9_999_999_999 }, {}, { atk: 400, md: 400, def: 660, mr: 660 }, [], ["https://i.ibb.co/bXW0gcv/examiner.png"], [], 0);

export const raidBosses: enemyInfo[] = [
    new enemyInfo("Kael'thian", "Titan", "the Ashen Devourer", "M", true, {}, {}, { mana: 80, mg: 30 }, [689, 731, 732], ["https://i.ibb.co/5YGvbFG/c.png"], [], 0,
        new skillInfo(0, 100, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            if (myStats.usedBlockRound === matchStats.round) { // Def used last round (40% damage)
                dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:magma_ball:1340448973194006679> **${enemy.name}** threw scorching magma! **${enemy.name}**`, { atkMultiplier: 0.4, ignoreShield: true, dodge: false, block: false });
            } else { // Def not used last round (200% damage)
                dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:magma_ball:1340448973194006679> **${enemy.name}** threw scorching magma! **${enemy.name}**`, { atkMultiplier: 4, ignoreShield: true, dodge: false, block: false });
            }

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            // player: +100% CD, -3% cHP
            myStats.cd += 1;
            mybuff.cd.push(new buffInfo("+", 1, 9999));
            mybuff.hp.push(new buffInfo("+", -Math.floor(myStats.hp * 0.03), 9999));

            return AbilityResponse.SUCCESS;
        }, [["Receives **100%** more critical damage", "Applies a **3%** HP DoT on the player", `**Active**: Deals **400%** damage, unless the player blocked using the ${customEmojis.def} DEF action in the previous round, in which case it only deals **40%** damage (**100** <:mana:1047269152957661255>)`]])
    ),
    new enemyInfo("Kael'theron", "Titan", "the Ashen Devourer", "M", true, {}, {}, { mana: 100 }, [689, 731, 732], ["https://i.ibb.co/drsdyGm/c.png"], [], 1,
        new skillInfo(1, 150, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            if (myStats.usedBlockRound === matchStats.round) { // Def used last round (50% damage)
                dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:magma_ball:1340448973194006679> **${enemy.name}** threw scorching magma! **${enemy.name}**`, { atkMultiplier: 0.5, ignoreShield: true, dodge: false });
            } else { // Def not used last round (250% damage)
                dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:magma_ball:1340448973194006679> **${enemy.name}** threw scorching magma! **${enemy.name}**`, { atkMultiplier: 5, ignoreShield: true, dodge: false });
            }

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            // player: +100% CD, -5% cHP
            myStats.cd += 1;
            mybuff.cd.push(new buffInfo("+", 1, 9999));
            mybuff.hp.push(new buffInfo("+", -Math.floor(myStats.hp * 0.05), 9999));

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                // Erupts (ends fight) at round 20, can't be revived
                if (matchStats.round === 20) {
                    myStats.rev = 0;
                    myStats.hp = 0;
                    notice.push(`\n<:eruption:1340451903506616350> **${enemy.name}** erupted and ended the fight.`);
                };

                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["Receives **100%** more critical damage", "Applies a **5%** HP DoT on the player", "Erupts at round **20**, ending the fight", `**Active**: Deals **500%** damage, unless the player blocked using the ${customEmojis.def} DEF action in the previous round, in which case it only deals **50%** damage (**150** <:mana:1047269152957661255>)`]])
    ),

    new enemyInfo("Velourith", "Doppelgänger", "the Void Harbinger", "F", true, { mg: 5 }, {}, { mana: 120 }, [714, 715, 716, 717], ["https://i.ibb.co/Gpz18Kg/c.png"], [], 2,
        new skillInfo(2, 50, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.retaliationDamage += 0.1;
            notice.push(`\n<:retaliation:1340455881736716359> **${enemy.name}** increases her retaliation damage by **10%**`);

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.lightningResistance = 1;
            eStats.retaliationDamage = 0.4;

            const retaliationChance = 0.4;

            matchStats.on("attack", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                if (caster === myStats && !options.preventRetaliation && Math.random() < retaliationChance && matchStats.round % 2 === 0) {
                    dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:retaliation_attack:1340455894701576213> **${enemy.name}** retaliates! She`, { atkMultiplier: eStats.retaliationDamage });
                };
            });

            return AbilityResponse.SUCCESS;
        }, [["Immune to lightning damage", "Has a **40%** chance to retaliate after taking a hit, dealing **40%** damage", "**Active**: Increases her retaliation damage by **10%** (**50** <:mana:1047269152957661255>)"]])
    ),
    new enemyInfo("Veloura", "Doppelgänger", "the Void Harbinger", "F", true, { mg: 0 }, {}, { mana: 120 }, [714, 715, 716, 717], ["https://i.ibb.co/DCDzxsp/n.png"], [], 3,
        new skillInfo(3, 70, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.retaliationDamage += 0.15;
            notice.push(`\n<:retaliation:1340455881736716359> **${enemy.name}** increases her retaliation damage by **15%**`);

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.lightningResistance = 1;
            eStats.retaliationDamage = 0.66;

            const retaliationChance = 0.4;

            matchStats.on("attack", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                if (caster === myStats && !options.preventRetaliation && Math.random() < retaliationChance) {
                    dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:retaliation_attack:1340455894701576213> **${enemy.name}** retaliates! She`, { atkMultiplier: eStats.retaliationDamage });
                };
            });

            return AbilityResponse.SUCCESS;
        }, [["Immune to lightning damage", "Has a **40%** chance to retaliate after taking a hit, dealing **66%** damage", "**Active**: Increases her retaliation damage by **15%** (**70** <:mana:1047269152957661255>)"]])
    ),
    new enemyInfo("Velia", "Doppelgänger", "the Void Harbinger", "F", true, { mg: 0 }, {}, { mana: 120 }, [714, 715, 716, 717], ["https://i.ibb.co/Js46cdL/l.png"], [], 4,
        new skillInfo(4, 100, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.retaliationDamage += 0.25;
            notice.push(`\n<:retaliation:1340455881736716359> **${enemy.name}** increases her retaliation damage by **25%**`);

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.lightningResistance = 1;
            eStats.retaliationDamage = 0.8;

            const retaliationChance = 0.4;

            matchStats.on("attack", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                if (caster === myStats && !options.preventRetaliation && Math.random() < retaliationChance) {
                    dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:retaliation_attack:1340455894701576213> **${enemy.name}** retaliates! She`, { atkMultiplier: eStats.retaliationDamage });
                };
            });

            return AbilityResponse.SUCCESS;
        }, [["Immune to lightning damage", "Has a **40%** chance to retaliate after taking a hit, dealing **80%** damage", "**Active**: Increases her retaliation damage by **25%** (**100** <:mana:1047269152957661255>)"]])
    ),

    new enemyInfo("Zerthrax", "Titan", "the Storm Devourer", "M", true, {}, {}, { mana: 120 }, [693, 699, 767, 773], ["https://i.ibb.co/C0BtZzW/c.png"], [], 5,
        new skillInfo(5, 300, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            // Deal 500% damage
            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:vortex_attack:1340457236031602749> **${enemy.name}** created a vortex! **${enemy.name}**`, { atkMultiplier: 5, magicDamage: true, selfdmg: true });

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            // Always deals md
            eStats.mdChance = 1;

            // Steal mana
            eStats.sm += myStats.sm;
            if (eStats.sm > eStats.mana) eStats.sm = eStats.mana;
            myStats.sm = 0;

            // Increase md based on mana
            eStats.md += Math.floor(eStats.md * (0.001 * eStats.sm));

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                // Always deals md
                eStats.mdChance = 1;

                // Steal mana
                eStats.sm += myStats.sm;
                if (eStats.sm > eStats.mana) eStats.sm = eStats.mana;
                myStats.sm = 0;

                // Increase md based on mana
                eStats.md += Math.floor(eStats.md * (0.001 * eStats.sm));

                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["Permanently steals all mana from the player", "Increases its MD by **1%** for every **10** mana it has", "**Active**: Deals **500%** damage (**300** <:mana:1047269152957661255>)"]])
    ),

    new enemyInfo("Deluvion", "Leviathan", "the Crushing Wave", "M", true, {}, {}, { mana: 120 }, [695, 696, 697, 698], ["https://i.ibb.co/JrCjX0H/deluvion.png"], [], 6,
        new skillInfo(6, 90, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            eStats.counter = 2;
            notice.push(`\n<:counter:1340459549374546032> **${enemy.name}** prepares to counter the next **2** attacks`);

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            // On Counter: +50 DEF/MR
            matchStats.on("counter", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                ebuff.def.push(new buffInfo("+", 50, 9999));
                ebuff.mr.push(new buffInfo("+", 50, 9999));
                eStats.def += 50;
                eStats.mr += 50;
            });

            return AbilityResponse.SUCCESS;
        }, [["All counters increase its DEF by **50**", "**Active**: Counters the next **2** attacks (**90** <:mana:1047269152957661255>)"]])
    ),
    new enemyInfo("Deluvian", "Leviathan", "the Crushing Tide", "M", true, {}, {}, { mana: 120 }, [695, 696, 697, 698], ["https://i.ibb.co/XWT3Hg2/deluvian.png"], [], 7,
        new skillInfo(7, 110, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            eStats.counter = 3;
            notice.push(`\n<:counter:1340459549374546032>  **${enemy.name}** prepares to counter the next **3** attacks`);

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            // On Counter: +100 DEF/MR
            matchStats.on("counter", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                ebuff.def.push(new buffInfo("+", 100, 9999));
                ebuff.mr.push(new buffInfo("+", 100, 9999));
                eStats.def += 100;
                eStats.mr += 100;
            });

            return AbilityResponse.SUCCESS;
        }, [["All counters increase its DEF by **100**", "**Active**: Counters the next **3** attacks (**110** <:mana:1047269152957661255>)"]])
    ),

    new enemyInfo("Dusty", "Dust Elemental", "the Dust Storm", "M", true, {}, {}, { mana: 120 }, [702, 725, 744, 745], ["https://i.ibb.co/SDBcJcTk/dusty.png"], [], 8,
        new skillInfo(8, 120, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            const defScale = 0.075, roundsLast = 4, reflectDamage = 0.6;

            ebuff.def.push(new buffInfo("+", -Math.floor(eStats.def * defScale), roundsLast));
            ebuff.mr.push(new buffInfo("+", -Math.floor(eStats.mr * defScale), roundsLast));
            eStats.def -= Math.floor(eStats.def * defScale);
            eStats.mr -= Math.floor(eStats.mr * defScale);

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                if (eStats.dustyDamageStacks >= 2) {

                    // Reflects 20% damage for each stack used
                    const atkMultiplier = (eStats.dustyDamageStacks / 2) * reflectDamage;
                    dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:sand_absorb:1340461883748126881> **${enemy.name}** releases his accumulated damage! He`, { atkMultiplier, magicDamage: true });

                    // Remove half of the stacks
                    eStats.dustyDamageStacks /= 2;
                };

                return AbilityResponse.SUCCESS;
            }, roundsLast));

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            // Gain 2 stacks on every attack
            eStats.dustyDamageStacks = 0;
            matchStats.on("attack", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                if (caster === myStats) {
                    eStats.dustyDamageStacks += 2;
                };
            });

            return AbilityResponse.SUCCESS;
        }, [["Accumulates **60%** damage on each hit.", "**Active**: Releases **half** of all accumulated damage, and repeats this for the next **4** rounds, but loses **7.5%** of his DEF and MR during those rounds (**120** <:mana:1047269152957661255>)"]])
    ),

    new enemyInfo("Nekro", "Necromancer", "the Death Caller", "M", true, {}, {}, { mana: 120, mg: 10 }, [726, 739, 740, 741], ["https://i.ibb.co/1Yt4DdYZ/nekro.png"], [], 9,
        new skillInfo(9, 140, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            if (matchStats.currentOpponent === 0) {
                notice.push(`\n<:summon:1340620694655995925> **${enemy.name}** summoned a minion`);
                matchStats.eStatsCC = { ...eStats };
                matchStats.currentOpponent = 1;

                eStats.image = "https://i.ibb.co/yBQGNRCq/minion.png";
                embed.setImage(eStats.image);

                const minionHp = Math.floor(myStats.hp * 1.5);

                eStats.hp = minionHp;
                eStats.maxhp = minionHp;
                eStats.mg = 0;
            } else {
                eStats.sm += 140;
            };

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            // matchStats.on("attack", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
            //     if (caster === myStats) {
            //         const missingHpPercent = 1 - ((myStats.maxhp - myStats.hp) / myStats.maxhp);
            //         eStats.atk += Math.floor(eStats.atk * missingHpPercent * 0.75);
            //         eStats.md += Math.floor(eStats.md * missingHpPercent * 0.75);
            //     };
            // });

            // Inversely scales the minion's ATK and MD with the player's missing HP
            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                const missingHpPercent = 1 - ((myStats.maxhp - myStats.hp) / myStats.maxhp);
                eStats.atk += Math.floor(eStats.atk * missingHpPercent * 0.75);
                eStats.md += Math.floor(eStats.md * missingHpPercent * 0.75);

                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["Scales its own ATK and MD inversely with the player's missing HP (**+0-75%**)", "**Active**: Summons a minion with **150%** of your current HP (**140** <:mana:1047269152957661255>)"]])
    ),
    new enemyInfo("NecroVamp", "Necromancer", "the Death Eater", "M", true, {}, {}, { mana: 120, mg: 10 }, [726, 739, 740, 741], ["https://i.ibb.co/H0sjR0p/nekrovamp.png"], [], 10,
        new skillInfo(10, 150, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            if (matchStats.currentOpponent === 0) {
                notice.push(`\n<:summon:1340620694655995925> **${enemy.name}** summoned a minion`);
                matchStats.eStatsCC = { ...eStats };
                matchStats.currentOpponent = 1;

                eStats.image = "https://i.ibb.co/fcRvQBg/minion.png";
                embed.setImage(eStats.image);

                const minionHp = Math.floor(myStats.hp * 2);

                eStats.hp = minionHp;
                eStats.maxhp = minionHp;
                eStats.mg = 0;
            } else {
                eStats.sm += 150;
            };

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            // matchStats.on("attack", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
            //     if (caster === myStats) {
            //         const missingHpPercent = 1 - ((myStats.maxhp - myStats.hp) / myStats.maxhp);
            //         eStats.atk += Math.floor(eStats.atk * missingHpPercent * 1.1);
            //         eStats.md += Math.floor(eStats.md * missingHpPercent * 1.1);
            //     };
            // });

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                // Inversely scales the minion's ATK and MD with the player's missing HP
                const missingHpPercent = 1 - ((myStats.maxhp - myStats.hp) / myStats.maxhp);
                eStats.atk += Math.floor(eStats.atk * missingHpPercent * 1.1);
                eStats.md += Math.floor(eStats.md * missingHpPercent * 1.1);

                // Every round the minion is alive, the Necromancer increases his ATK, MD, DEF and MR by **1%**
                if (matchStats.currentOpponent === 1) {
                    ebuff.atk.push(new buffInfo("*", 1.01, 9999));
                    ebuff.md.push(new buffInfo("*", 1.01, 9999));
                    ebuff.def.push(new buffInfo("*", 1.01, 9999));
                    ebuff.mr.push(new buffInfo("*", 1.01, 9999));
                };

                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["Scales its own ATK and MD inversely with the player's missing HP (**+0-110%**)", "**Active**: Summons a minion with **200%** of your current HP (**150** <:mana:1047269152957661255>)", "  - Every round the minion is alive, the Necromancer increases his ATK, MD, DEF and MR by **1%**"]])
    ),

    new enemyInfo("Rootlord Morivar", "Eldritch Forest Parasite", "Father of Decay", "M", true, {}, {}, { mana: 120, mg: 15 }, [747, 748, 769], ["https://i.ibb.co/0yFsFCbk/morivar.png"], [], 11,
        new skillInfo(11, 120, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:drain_roots:1340624066956234792> **${enemy.name}** plants its roots! **${enemy.name}**`, { dodge: false, atkMultiplier: 1.2 });

            // steals 20% of player stats
            const satk = Math.floor(myStats.atk * 0.2);
            const sdef = Math.floor(myStats.def * 0.2);
            const smd = Math.floor(myStats.md * 0.2);
            const smr = Math.floor(myStats.mr * 0.2);

            const sdodge = Math.floor(myStats.dodge * 20) / 100;
            const scr = Math.floor(myStats.cr * 20) / 100;
            const scd = Math.floor(myStats.cd * 20) / 100;
            const sbr = Math.floor(myStats.br * 20) / 100;

            ebuff.atk.push(new buffInfo("+", satk, 4)); mybuff.atk.push(new buffInfo("+", -satk, 4));
            ebuff.def.push(new buffInfo("+", sdef, 4)); mybuff.def.push(new buffInfo("+", -sdef, 4));
            ebuff.md.push(new buffInfo("+", smd, 4)); mybuff.md.push(new buffInfo("+", -smd, 4));
            ebuff.mr.push(new buffInfo("+", smr, 4)); mybuff.mr.push(new buffInfo("+", -smr, 4));
            ebuff.dodge.push(new buffInfo("+", sdodge, 4)); mybuff.dodge.push(new buffInfo("+", -sdodge, 4));
            ebuff.cr.push(new buffInfo("+", scr, 4)); mybuff.cr.push(new buffInfo("+", -scr, 4));
            ebuff.cd.push(new buffInfo("+", scd, 4)); mybuff.cd.push(new buffInfo("+", -scd, 4));
            ebuff.br.push(new buffInfo("+", sbr, 4)); mybuff.br.push(new buffInfo("+", -sbr, 4));

            eStats.atk += satk; myStats.atk -= satk;
            eStats.def += sdef; myStats.def -= sdef;
            eStats.md += smd; myStats.md -= smd;
            eStats.mr += smr; myStats.mr -= smr;

            eStats.dodge += sdodge; myStats.dodge -= sdodge;
            eStats.cr += scr; myStats.cr -= scr;
            eStats.cd += scd; myStats.cd -= scd;
            eStats.br += sbr; myStats.br -= sbr;

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            // Drain 5/10% HP
            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                const drain = Math.floor(myStats.hp * (myStats.hp > myStats.maxhp * 0.7 ? 0.05 : 0.1));
                myStats.hp -= drain;
                addHeal(eStats, eStats, eStats, mybuff, ebuff, matchStats, notice, ``, drain, {});
                if (eStats.hp > eStats.maxhp) eStats.hp = eStats.maxhp;
                if (myStats.hp < 0) myStats.hp = 0;

                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["Drains **5%** HP every round, **10%** if the player has less than **70%** of their max HP left", "**Active**: Deals **120%** undodgeable damage and steals **20%** of the player's stats for **4** rounds (**120** <:mana:1047269152957661255>)"]])
    ),

    new enemyInfo("Sapwyrm", "Sapwyrm", "the Lifedrainer", "F", true, {}, {}, { mana: 120 }, [727, 728, 730, 771], ["https://i.ibb.co/Y4mWLFKS/sapwyrm.png"], [], 12,
        new skillInfo(12, 70, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            myStats.dodge = 0;
            myStats.br = 0;
            mybuff.dodge.push(new buffInfo("=", 0, 2));
            mybuff.br.push(new buffInfo("=", 0, 2));

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                if (Math.random() < 0.6) dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:poison_rage:1340625165175754844>  **${enemy.name}**`, { atkMultiplier: 1.5 });

                return AbilityResponse.SUCCESS;
            }, 2));

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            eStats.negateHeal = 1;

            matchStats.on("miss", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                if (target === myStats) eStats.hp -= Math.floor(myStats.hp * 0.03);
            });

            return AbilityResponse.SUCCESS;
        }, [["Prevents the player from healing", "Loses the equivalent of **3%** of the player's current HP when the player evades its attacks", "**Active**: Reduces the player's dodge chance and block rate to **0** for the next **2** rounds, and has a **60%** chance to deal **150%** damage (**70** <:mana:1047269152957661255>)"]])
    ),
    new enemyInfo("Greater Sapwyrm", "Sapwyrm", "the Lifebinder", "F", true, {}, {}, { mana: 120 }, [727, 728, 730, 771], ["https://i.ibb.co/2X18TjV/greater-sapwyrm.png"], [], 13,
        new skillInfo(13, 80, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            myStats.dodge = 0;
            myStats.br = 0;
            mybuff.dodge.push(new buffInfo("=", 0, 3));
            mybuff.br.push(new buffInfo("=", 0, 3));

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                if (Math.random() < 0.66) dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:poison_rage:1340625165175754844>  **${enemy.name}**`, { atkMultiplier: 1.6 });

                return AbilityResponse.SUCCESS;
            }, 3));

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            eStats.negateHeal = 1;

            matchStats.on("miss", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                if (target === myStats) eStats.hp -= Math.floor(myStats.hp * 0.035);
            });

            return AbilityResponse.SUCCESS;
        }, [["Prevents the player from healing", "Loses the equivalent of **3.5%** of the player's current HP when the player evades its attacks", "**Active**: Reduces the player's dodge chance and block rate to **0** for the next **3** rounds, and has a **66%** chance to deal **160%** damage (**80** <:mana:1047269152957661255>)"]])
    ),
    new enemyInfo("Elder Sapwyrm", "Sapwyrm", "the Forest Ravager", "F", true, {}, {}, { mana: 120 }, [727, 728, 730, 771], ["https://i.ibb.co/4R483ktJ/elder-sapwyrm.png"], [], 14,
        new skillInfo(14, 100, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            myStats.dodge += 0.1;
            myStats.br += 0.1;
            mybuff.dodge.push(new buffInfo("+", 0.1, 3));
            mybuff.br.push(new buffInfo("+", 0.1, 3));

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                if (Math.random() < 0.75) dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:poison_rage:1340625165175754844>  **${enemy.name}** is in rage mode! **${enemy.name}**`, { atkMultiplier: 1.8 });

                return AbilityResponse.SUCCESS;
            }, 3));

            // On player miss: 250% damage
            matchStats.on("miss", {
                maxRound: matchStats.round + 3, callback: ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                    if (target === myStats) {
                        dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:counter:1340459549374546032> **${enemy.name}**`, { atkMultiplier: 2.5, dodge: false, block: false });
                    };
                },
            });

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            eStats.negateHeal = 1;

            matchStats.on("miss", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                if (target === myStats) eStats.hp -= Math.floor(myStats.hp * 0.045);
            });

            return AbilityResponse.SUCCESS;
        }, [["Prevents the player from healing", "Loses the equivalent of **4.5%** of the player's current HP when the player evades its attacks", "**Active**: Increases the player's dodge chance and block rate by **10%** for the next **3** rounds, and has a **75%** chance to deal **180%** damage. During the next **3** rounds, if the player evades an attack, the enemy deals **250%** undodgeable and unblockable damage (**100** <:mana:1047269152957661255>)"]])
    ),

    new enemyInfo("Sledgefist", "Golem", "the Stonebreaker", "M", true, {}, {}, { mana: 120 }, [705, 707, 709, 768], ["https://i.ibb.co/B5n382Vc/sledgefist.png"], [], 14,
        new skillInfo(15, 120, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            if (myStats.shield > 0) {
                myStats.shield = 0;
                matchStats.trigger("shieldBreak", eStats, myStats, ebuff, mybuff);
                notice.push(`\n<:steal_shield:1340630053695918100> **${enemy.name}** has broken your shield!`);
            };

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            eStats.ignoreShield = true;

            // +0.025% of shield as atk and md (max 250%) //* 10k shield = 250% atk
            const buffMax = 2.0, buffScale = 0.00025;
            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                myStats.atk += Math.floor(myStats.batk * Math.min(myStats.shield * buffScale, buffMax));
                myStats.md += Math.floor(myStats.bmd * Math.min(myStats.shield * buffScale, buffMax));

                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["Only deals true damage (ignores shield)", "The player receives ATK & MD equal to **0.025%** of their shield, up to **200%**", "**Active**: Breaks the player's shield (**120** <:mana:1047269152957661255>)"]])
    ),
    new enemyInfo("Kraghammer", "Golem", "the Warbreaker", "M", true, {}, {}, { mana: 120 }, [705, 707, 709, 768], ["https://i.ibb.co/5gknttwn/kraghammer.png"], [], 16,
        new skillInfo(16, 150, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            const steal = Math.floor(myStats.shield * 0.5);
            eStats.shield += steal;
            myStats.shield = steal;
            matchStats.trigger("shieldBreak", eStats, myStats, ebuff, mybuff);

            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:steal_shield:1340630053695918100> **${enemy.name}**`, { overwriteDamage: eStats.shield, ignoreShield: true, dodge: false, block: false });

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            eStats.ignoreShield = true;

            // +0.025% of shield as atk and md (max 250%) //* 10k shield = 250% atk
            const buffMax = 2.0, buffScale = 0.00025;
            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                myStats.atk += Math.floor(myStats.batk * Math.min(myStats.shield * buffScale, buffMax));
                myStats.md += Math.floor(myStats.bmd * Math.min(myStats.shield * buffScale, buffMax));

                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["Only deals true damage (ignores shield)", "The player receives ATK & MD equal to **0.025%** of their shield, up to **200%**", "**Active**: Steals **50%** of the player's shield, then deals damage equal to his available shield (**150** <:mana:1047269152957661255>)"]])
    ),

    new enemyInfo("Cake Witch", "Witch", "the Baking Bad", "F", true, { mdChance: 1 }, {}, { mana: 120 }, [712, 742, 743], ["https://i.ibb.co/ccCZfzfk/cake-witch.png"], [], 17,
        new skillInfo(17, 55, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            const steal = Math.floor(myStats.md * 0.05);
            mybuff.md.push(new buffInfo("+", -steal, 9999));
            ebuff.md.push(new buffInfo("+", steal, 9999));
            myStats.md += -steal;
            eStats.md += steal;

            ebuff.mr.push(new buffInfo("+", Math.floor(eStats.mr * 0.03), 9999));
            eStats.mr += Math.floor(eStats.mr * 0.03);

            notice.push(`\n<:cakey:1340671224430329928> **${enemy.name}** stole **${steal}** MD and increased her MR by **3%**`);

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            matchStats.on("attack", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                if (caster === myStats && !options.magicDamage) {
                    myStats.maxhp -= Math.floor(myStats.maxhp * 0.05);
                    if (myStats.hp > myStats.maxhp) myStats.hp = myStats.maxhp;

                    notice.push(`\n<:cakey:1340671224430329928> **${enemy.name}** ate **5%** of your max HP`);
                };
            });

            return AbilityResponse.SUCCESS;
        }, [["After being dealt physical damage, reduces the player's max HP by **5%**", "**Active**: Steals **5%** MD and increases MR by **3%** (**55** <:mana:1047269152957661255>)"]])
    ),

    new enemyInfo("Velkris/Kyntheris", "Void Knight", "the Void Knights", "F", true, {}, {}, { mana: 120 }, [701, 703, 704, 711], ["https://i.ibb.co/NnKqLhHH/velkris.png"], [], 18,
        new skillInfo(18, 110, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            //* 0: Velkris is Main Character
            //* 1: Kyntheris is Summoned Boss (Minion)

            // Velkris switches into Kyntheris
            if (matchStats.currentOpponent === 0 && eStats.minionHealth > 0) {

                dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `\n<:switch:1340696278576926781> **Velkris** switched places with **Kyntheris** and`, { atkMultiplier: (1 + myStats.dodge) });
                myStats.dodge = 0; mybuff.dodge.push(new buffInfo("=", 0, 3));

                matchStats.eStatsCC = { ...eStats };
                matchStats.currentOpponent = 1;
                embed.setImage("https://i.ibb.co/MxTH1q1s/kyntheris.png");

                eStats.hp = eStats.minionHealth;
                // eStats.maxhp = Math.floor(eStats.maxhp * 0.9);
                // eStats.def = Math.floor(eStats.def * 0.9);
                // eStats.mr = Math.floor(eStats.mr * 1.1);
                // eStats.atk = Math.floor(eStats.atk * 0.9);
                // eStats.md = Math.floor(eStats.md * 1.1);
                eStats.mdChance = 1;

                myStats.delayedBuffs.push(new delayedBuffs(matchStats.round + Math.floor(105 / (eStats.mg + 5)), async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                    // Kyntheris switches into Velkris
                    if (matchStats.currentOpponent === 1) {
                        eStats.minionHealth = eStats.hp; matchStats.eStatsCC.minionHealth = eStats.minionHealth;

                        Object.assign(eStats, matchStats.eStatsCC);
                        eStats.hp = matchStats.eStatsCC.hp;
                        embed.setImage("https://i.ibb.co/NnKqLhHH/velkris.png");

                        matchStats.currentOpponent = 0;

                        //? Fixed Shield?
                        eStats.shield += 2500;
                        eStats.mdChance = 0;

                        // Velkris: +atk proportial to amount of shield (max: 150% atk) //?
                        myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                            if (matchStats.currentOpponent === 0) eStats.atk += Math.floor(eStats.atk * Math.min(eStats.shield * 0.0002, 1.5));

                            return AbilityResponse.SUCCESS;
                        }, 9999));
                        notice.push(`\n<:switch:1340696278576926781> **Kyntheris** switched places with **Velkris**`);
                    };

                    return AbilityResponse.SUCCESS;
                }));

                // Velkris stays in, Kyntheris is defeated
            } else if (matchStats.currentOpponent === 0 && eStats.minionHealth === 0) {

                notice.push(`\n<:minion_death:1340696282313789553>  **Velkris** is defeated! They can't switch back!`);
                addHeal(myStats, eStats, eStats, mybuff, ebuff, matchStats, notice, ``, Math.floor(myStats.maxhp * 0.05), {});

                // Velkris: +10% dodge, +7.5% atk (5 rounds) //? a bit low?
                eStats.dodge += 0.1; ebuff.dodge.push(new buffInfo("+", 0.1, 5));
                ebuff.atk.push(new buffInfo("+", Math.floor(eStats.atk * 0.075), 5));
                eStats.atk += Math.floor(eStats.atk * 0.075);
            };

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.minionHealth = Math.floor(eStats.maxhp * 0.8); //Kyntheris: 80% of max hp

            const randStats = ["atk", "def", "dodge", "br"];
            matchStats.currentOpponent === 0 ? eStats.mdChance = 0 : eStats.mdChance = 1;

            // On Minion Death, sets minion health to 0
            matchStats.on("minionDeath", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                if (caster === eStats) eStats.minionHealth = 0; matchStats.eStatsCC.minionHealth = eStats.minionHealth;
            });

            // Velkris: On Dodge: +5% atk, +2.5% def
            matchStats.on("dodge", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                if (target === myStats && matchStats.currentOpponent === 0) {
                    const atkScale = 0.05, defScale = 0.025;

                    ebuff.atk.push(new buffInfo("+", Math.floor(eStats.atk * atkScale), 9999));
                    eStats.atk += Math.floor(eStats.atk * atkScale);
                    ebuff.def.push(new buffInfo("+", Math.floor(eStats.def * defScale), 9999));
                    eStats.def += Math.floor(eStats.def * defScale);
                };
            });

            // Kyntheris: On Block: +5% md, +2.5% mr, 40% phys. damage
            matchStats.on("block", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                if (target === myStats && matchStats.currentOpponent === 1) {
                    const mdScale = 0.05, mrScale = 0.025;

                    ebuff.md.push(new buffInfo("+", Math.floor(eStats.md * mdScale), 9999));
                    eStats.md += Math.floor(eStats.md * mdScale);
                    ebuff.mr.push(new buffInfo("+", Math.floor(eStats.mr * mrScale), 9999));
                    eStats.mr += Math.floor(eStats.mr * mrScale);

                    dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:quick_strike:1340696280636067922> **Velkris** dealt a quick strike`, { atkMultiplier: 0.4, mdChance: 0, block: false });
                };
            });

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                // Velkris: Steals 5% of a random stat every 2 rounds
                if (matchStats.round % 3 === 0 && matchStats.currentOpponent === 0) {
                    let randStat = randStats[Math.floor(Math.random() * randStats.length)];
                    const stealScale = 0.1, stealRounds = 9999;

                    if (randStat === "dodge" || randStat === "br") {
                        ebuff[randStat].push(new buffInfo("+", Math.floor(eStats[randStat] + stealScale), stealRounds));
                        eStats[randStat] += Math.floor(eStats[randStat] + stealScale);
                        mybuff[randStat].push(new buffInfo("+", -Math.floor(myStats[randStat] + stealScale), stealRounds));
                        myStats[randStat] -= Math.floor(myStats[randStat] + stealScale);
                    } else {
                        if (randStat === "atk") {
                            // ATK
                            ebuff[randStat as keyof Buffs].push(new buffInfo("+", Math.floor(eStats[randStat] * stealScale), stealRounds));
                            eStats[randStat] += Math.floor(eStats[randStat] * stealScale);
                            mybuff[randStat as keyof Buffs].push(new buffInfo("+", -Math.floor(myStats[randStat] * stealScale), stealRounds));
                            myStats[randStat] -= Math.floor(myStats[randStat] * stealScale);

                            // MD
                            randStat = "md";
                            ebuff[randStat as keyof Buffs].push(new buffInfo("+", Math.floor(eStats[randStat] * stealScale), stealRounds));
                            eStats[randStat] += Math.floor(eStats[randStat] * stealScale);
                            mybuff[randStat as keyof Buffs].push(new buffInfo("+", -Math.floor(myStats[randStat] * stealScale), stealRounds));
                            myStats[randStat] -= Math.floor(myStats[randStat] * stealScale);
                        };

                        if (randStat === "def") {
                            // DEF
                            ebuff[randStat as keyof Buffs].push(new buffInfo("+", Math.floor(eStats[randStat] * stealScale), stealRounds));
                            eStats[randStat] += Math.floor(eStats[randStat] * stealScale);
                            mybuff[randStat as keyof Buffs].push(new buffInfo("+", -Math.floor(myStats[randStat] * stealScale), stealRounds));
                            myStats[randStat] -= Math.floor(myStats[randStat] * stealScale);

                            // MR
                            randStat = "mr";
                            ebuff[randStat as keyof Buffs].push(new buffInfo("+", Math.floor(eStats[randStat] * stealScale), stealRounds));
                            eStats[randStat] += Math.floor(eStats[randStat] * stealScale);
                            mybuff[randStat as keyof Buffs].push(new buffInfo("+", -Math.floor(myStats[randStat] * stealScale), stealRounds));
                            myStats[randStat] -= Math.floor(myStats[randStat] * stealScale);
                        };
                    };
                };

                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["Duo: Velkris, who gets stronger when the player dodges, and Kyntheris, who gets stronger when the player blocks an attack", "While Velkris is fighting, Kyntheris deals **40%** unblockable physical damage whenever the player blocks an attack", "While Kyntheris is fighting, every **3** rounds Velkris steals **10%** of a random stat for the rest of battle", "**Active**: Velkris switches with Kyntheris, Kyntheris switches with Velkris (**110** <:mana:1047269152957661255>)"]])
    ),

    new enemyInfo("Hooded Hopper", "Bunny", "the Shadow Hare", "M", true, {}, {}, { mana: 120 }, [708, 774, 775, 776], ["https://i.ibb.co/wFXPyyBx/hooded-hopper.png"], [], 19,
        new skillInfo(19, 40, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            const damage = dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:bleeding_attack:1340697423793754134> **${enemy.name}**`, { atkMultiplier: 1.2, magicDamage: true });

            if (damage > 0) {
                mybuff.hp.push(new buffInfo("+", -Math.floor(damage * 0.25), 9999));
            };

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.buffScale = 1;
            // eStats.buffIds = [];

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                // Reflects DoT, +50% DoT to Boss
                // Object.keys(ebuff).forEach((stat) => {
                //     ebuff[stat as keyof Buffs].forEach((buff) => {
                //         if (buff.isDebuff && !(eStats.buffIds.includes(buff.id))) {
                //             eStats.buffIds.push(buff.id);
                //             mybuff[stat as keyof Buffs].push(new buffInfo(buff.type, buff.val, buff.last, buff.change, buff.ctype, buff.cap));
                //             buff.val = buff.val * (eStats.buffScale + 0.5);
                //         };
                //     });
                // });

                // +25% DoT, removes boss debuffs
                if (matchStats.round % 10 === 0) {
                    Object.keys(ebuff).forEach((stat) => {
                        ebuff[stat as keyof Buffs] = ebuff[stat as keyof Buffs].filter((buff) => !buff.isDebuff);
                    });
                    // eStats.buffScale += 0.25;
                    notice.push(`\n<:bleeding_rage:1340697425630986240> **${enemy.name}** sheds its debuffs!`);
                };

                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["Dots applied to the Hooded Hopper are applied to the player as well", "After every **10th** round, removes debuffs afflicting itself", "**Active**: Deals **120%** damage and applies bleeding equal to **25%** the damage caused, lasting until the end of the fight (**40** <:mana:1047269152957661255>)"]])
    ),
    new enemyInfo("Hooded Striker", "Bunny", "the Shadow Hare", "M", true, {}, {}, { mana: 120 }, [708, 774, 775, 776], ["https://i.ibb.co/v6w1Z8g4/hooded-striker.png"], [], 20,
        new skillInfo(20, 55, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            const damage = dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:bleeding_attack:1340697423793754134> **${enemy.name}**`, { atkMultiplier: 1.5, magicDamage: true });

            if (damage > 0) {
                mybuff.hp.push(new buffInfo("+", -Math.floor(damage * 0.25), 9999));
            };

            // const randomBuff = Math.floor(Math.random() * 3);
            // const rBuffScale = 0.075, dodgeScale = 0.15;

            // if (randomBuff === 0) { // Burn: 7.5% of your attack stats
            //     mybuff.atk.push(new buffInfo("+", -Math.floor(myStats.atk * rBuffScale), 9999));
            //     mybuff.md.push(new buffInfo("+", -Math.floor(myStats.md * rBuffScale), 9999));
            //     myStats.atk -= Math.floor(myStats.atk * rBuffScale);
            //     myStats.md -= Math.floor(myStats.md * rBuffScale);
            // } else if (randomBuff === 1) { // Poison: 7.5% of your defense stats
            //     ebuff.def.push(new buffInfo("+", -Math.floor(eStats.def * rBuffScale), 9999));
            //     ebuff.mr.push(new buffInfo("+", -Math.floor(eStats.mr * rBuffScale), 9999));
            //     eStats.def -= Math.floor(eStats.def * rBuffScale);
            //     eStats.mr -= Math.floor(eStats.mr * rBuffScale);
            // } else { // Freeze: 15% of your dodge and block stats
            //     mybuff.dodge.push(new buffInfo("+", -dodgeScale, 9999));
            //     mybuff.br.push(new buffInfo("+", -Math.floor(myStats.br * rBuffScale), 9999));
            //     myStats.dodge -= dodgeScale;
            //     myStats.br -= Math.floor(myStats.br * rBuffScale);
            // };

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.buffScale = 1;
            // eStats.buffIds = [];

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                // Reflects DoT, +75% DoT to Boss
                // Object.keys(ebuff).forEach((stat) => {
                //     ebuff[stat as keyof Buffs].forEach((buff) => {
                //         if (buff.isDebuff && !(eStats.buffIds.includes(buff.id))) {
                //             eStats.buffIds.push(buff.id);
                //             mybuff[stat as keyof Buffs].push(new buffInfo(buff.type, buff.val, buff.last, buff.change, buff.ctype, buff.cap));
                //             buff.val = buff.val * (eStats.buffScale + 0.75);
                //         }
                //     });
                // });

                // Removes boss debuffs, +40% DoT
                if (matchStats.round % 8 === 0) {
                    Object.keys(ebuff).forEach((stat) => {
                        ebuff[stat as keyof Buffs] = ebuff[stat as keyof Buffs].filter((buff) => !buff.isDebuff);
                    });
                    // eStats.buffScale += 0.4;
                    notice.push(`\n<:bleeding_rage:1340697425630986240> **${enemy.name}** sheds its debuffs!`);
                };

                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["Dots applied to the Hooded Hopper are applied to the player as well", "After every **8th** round, removes debuffs afflicting itself", "**Active**: Deals **150%** damage and applies bleeding equal to **25%** the damage caused, lasting until the end of the fight (**55** <:mana:1047269152957661255>)"]])
    ),

    new enemyInfo("POSTMASTER MALEDICT", "M", "the Postmaster", "M", true, {}, {}, { mana: 120 }, [735, 736, 737, 738], ["https://i.ibb.co/DHk8Nfyz/POSTMASTER-MALEDICT.png"], [], 21,
        new skillInfo(21, 55, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            eStats.mailActive = true;
            notice.push(`\n<:mail_destruction:1340705160304787617> ACTIVATE, MAIL. TEERMINAAATIONNNN!!!`);

            // -15% DEF/MR (3 rounds)
            mybuff.def.push(new buffInfo("+", -Math.floor(myStats.def * 0.15), 3));
            mybuff.mr.push(new buffInfo("+", -Math.floor(myStats.mr * 0.15), 3));
            myStats.def -= Math.floor(myStats.def * 0.15);
            myStats.mr -= Math.floor(myStats.mr * 0.15);

            notice.push(`\n<:priority_processing:1340705158128205886> YOU'VE BEEN STAMPED FOR PRIORITY PROCESSING!`);

            return AbilityResponse.SUCCESS;
        }, async function (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) {

            eStats.mailActive = false;

            // Increases damage when player uses character ability
            const atkScale = 0.1;
            matchStats.on("ABILITY", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                if (caster === myStats) {
                    eStats.atk += Math.floor(eStats.atk * atkScale);
                    eStats.md += Math.floor(eStats.md * atkScale);
                    ebuff.atk.push(new buffInfo("+", eStats.atk * atkScale, 5));
                    ebuff.md.push(new buffInfo("+", eStats.md * atkScale, 5));
                    notice.push(`\n<:handling_fee:1340705156450484378> SPECIAL HANDLING FEE APPLIED!`);
                };
            });

            const buttonConfigs = [
                { id: 'ATK', trigger: 'attack', emoji: myStats.replaceButton?.atk?.emoji || '⚔️' },
                { id: 'DEF', trigger: 'defend', emoji: myStats.replaceButton?.def?.emoji || '🛡️' },
                { id: 'ABILITY', trigger: 'ability', emoji: myStats.replaceButton?.ability?.emoji || '✨' },
                { id: 'SKILL', trigger: 'cskill', emoji: myStats.replaceButton?.cskill?.emoji || '⚜️' },
                { id: 'SKIP', trigger: 'skip', emoji: myStats.replaceButton?.skip?.emoji || '<:dodge_chance:1047269150948606063>' }
            ] as const;

            let buttons = [
                new ButtonBuilder().setCustomId('ATK').setEmoji(buttonConfigs[0].emoji).setStyle(ButtonStyle.Secondary),
                new ButtonBuilder().setCustomId('DEF').setEmoji(buttonConfigs[1].emoji).setStyle(ButtonStyle.Secondary),
                new ButtonBuilder().setCustomId('ABILITY').setEmoji(buttonConfigs[2].emoji).setStyle(ButtonStyle.Secondary),
                new ButtonBuilder().setCustomId('SKILL').setEmoji(buttonConfigs[3].emoji).setStyle(ButtonStyle.Secondary).setDisabled(myStats.class !== -1 ? false : true),
                new ButtonBuilder().setCustomId('SKIP').setEmoji(buttonConfigs[4].emoji).setStyle(ButtonStyle.Secondary)
            ];
            let availableButtons = [0, 1, 2, 3];

            function updateButtons(buttons: ButtonBuilder[], myStats: DetailedStats, enemy: IentityInfo, eStats: DetailedStats) {
                const [
                    successIndex,
                    dangerIndex,
                    fakeDanger1,
                    fakeDanger2
                ] = availableButtons.sort(() => Math.random() - 0.5);

                if (eStats.mailActive) {
                    [fakeDanger1, fakeDanger2].forEach(index => {
                        index === 3
                            ? buttons[index] = new ButtonBuilder().setCustomId(buttonConfigs[index].id).setEmoji(buttonConfigs[index].emoji).setStyle(ButtonStyle.Danger).setDisabled(myStats.class !== -1 ? false : true)
                            : buttons[index] = new ButtonBuilder().setCustomId(buttonConfigs[index].id).setEmoji(buttonConfigs[index].emoji).setStyle(ButtonStyle.Danger);
                    });
                };

                successIndex === 3
                    ? buttons[successIndex] = new ButtonBuilder().setCustomId(buttonConfigs[successIndex].id).setEmoji(buttonConfigs[successIndex].emoji).setStyle(ButtonStyle.Success).setDisabled(myStats.class !== -1 ? false : true)
                    : buttons[successIndex] = new ButtonBuilder().setCustomId(buttonConfigs[successIndex].id).setEmoji(buttonConfigs[successIndex].emoji).setStyle(ButtonStyle.Success);

                dangerIndex === 3
                    ? buttons[dangerIndex] = new ButtonBuilder().setCustomId(buttonConfigs[dangerIndex].id).setEmoji(buttonConfigs[dangerIndex].emoji).setStyle(ButtonStyle.Danger).setDisabled(myStats.class !== -1 ? false : true)
                    : buttons[dangerIndex] = new ButtonBuilder().setCustomId(buttonConfigs[dangerIndex].id).setEmoji(buttonConfigs[dangerIndex].emoji).setStyle(ButtonStyle.Danger);

                eStats.mailButtonS = buttonConfigs[successIndex].trigger;
                eStats.mailButtonD = buttonConfigs[dangerIndex].trigger;
                eStats.mailButtonF1 = buttonConfigs[fakeDanger1].trigger;
                eStats.mailButtonF2 = buttonConfigs[fakeDanger2].trigger;

                return new ActionRowBuilder<ButtonBuilder>().addComponents(...buttons);
            };

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

                if (matchStats.round % 3 === 0 || eStats.mailActive) {
                    notice.push(`\n<:complaint_letter:1340484041140604988>  **${enemy.name}** sent a mail!`);
                    matchStats.interaction.editReply({ components: [updateButtons(buttons, myStats, enemy, eStats)] });

                    const cacelTriggerS = matchStats.on(eStats.mailButtonS, {
                        maxUsage: 1,
                        duration: 1,
                        callback: ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                            if (caster === myStats) {
                                matchStats.off(eStats.mailButtonS, trigger);
                                dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:mail_trash:1340705153916862504> **${enemy.name}**'s mail is in the trash and`, { atkMultiplier: 0.5, block: false, dodge: false });
                                return true;
                            };
                        },
                    });
                    const cacelTriggerD = matchStats.on(eStats.mailButtonD, {
                        maxUsage: 1,
                        duration: 1,
                        callback: ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                            if (caster === myStats) {
                                matchStats.off(eStats.mailButtonD, trigger);
                                dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:mail_demolishment:1340707065718640744> **${enemy.name}**'s mail demolished you and`, { atkMultiplier: 1.75, block: false, dodge: false, ignoreShield: true });
                                return true;
                            };
                        },
                    });
                    const cacelTriggerF1 = matchStats.on(eStats.mailButtonF1, {
                        maxUsage: 1,
                        duration: 1,
                        callback: ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                            if (caster === myStats) {
                                matchStats.off(eStats.mailButtonF1, trigger);
                                dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:mail_hit:1340705150674931755> **${enemy.name}**'s mail hit you and`, { ignoreShield: true, block: false, dodge: false });
                                return true;
                            };
                        },
                    });
                    const cacelTriggerF2 = matchStats.on(eStats.mailButtonF2, {
                        maxUsage: 1,
                        duration: 1,
                        callback: ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                            if (caster === myStats) {
                                matchStats.off(eStats.mailButtonF2, trigger);
                                dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:mail_hit:1340705150674931755> **${enemy.name}**'s mail hit you and`, { ignoreShield: true, block: false, dodge: false });
                                return true;
                            };
                        },
                    });

                    // Recover normal settings
                    eStats.mailActive = false;
                    availableButtons = [0, 1, 2, 3];
                    buttons = [new ButtonBuilder().setCustomId('ATK').setEmoji(buttonConfigs[0].emoji).setStyle(ButtonStyle.Secondary), new ButtonBuilder().setCustomId('DEF').setEmoji(buttonConfigs[1].emoji).setStyle(ButtonStyle.Secondary), new ButtonBuilder().setCustomId('ABILITY').setEmoji(buttonConfigs[2].emoji).setStyle(ButtonStyle.Secondary), new ButtonBuilder().setCustomId('SKILL').setEmoji(buttonConfigs[3].emoji).setStyle(ButtonStyle.Secondary).setDisabled(myStats.class !== -1 ? false : true), new ButtonBuilder().setCustomId('SKIP').setEmoji(buttonConfigs[4].emoji).setStyle(ButtonStyle.Secondary)];

                    myStats.delayedBuffs.push(new delayedBuffs(matchStats.round + 1, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                        const row = new ActionRowBuilder<ButtonBuilder>().addComponents(...buttons);
                        matchStats.interaction.editReply({ components: [row] });

                        cacelTriggerS();
                        cacelTriggerD();
                        cacelTriggerF1();
                        cacelTriggerF2();

                        return AbilityResponse.SUCCESS;
                    }));
                };

                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["Sends a mail every **3** rounds, then presents an option: The green button decreases the damage dealt, the red button increases it", "Increases its damage every time the player uses their active ability", "**Active**: Decreases the player's DEF and MR by **15%** for **3** rounds, and adds **2** more red buttons, only one is the real red button (**55** <:mana:1047269152957661255>)"]])
    ),

    new enemyInfo("Valkorath", "Dark Paladin", "the Dark Sentinel", "M", true, {}, {}, { mana: 120 }, [691, 692, 700, 706], ["https://i.ibb.co/nqzkvYBR/valkorath.png"], [], 22,
        new skillInfo(22, 90, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            const domainDuration = 5, crSet = 0.5, cdSet = 1.5;

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                eStats.domain = true;
                dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:lightning_domain:1340700503889412238> **${enemy.name}**'s domain`, { isLightning: true, atkMultiplier: 0.4, mdChance: (Math.random() < 0.5 ? 1 : 0), magicDamage: true });

                return AbilityResponse.SUCCESS;
            }, domainDuration));
            eStats.cr = crSet;
            eStats.cd = cdSet;
            ebuff.cr.push(new buffInfo("=", crSet, domainDuration));
            ebuff.cd.push(new buffInfo("=", cdSet, domainDuration));

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            eStats.shield = myStats.maxhp * 5;

            // On boss shield break: Reverses type of damage for 3 rounds
            matchStats.on("shieldBreak", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                if (target === eStats) {
                    if (myStats.mdChance > 0) myStats.mdChance = 0;
                    else myStats.mdChance = 1;
                    myStats.delayedBuffs.push(new delayedBuffs(matchStats.round + 3, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                        if (myStats.mdChance > 0) myStats.mdChance = 0;
                        else myStats.mdChance = 1;

                        return AbilityResponse.SUCCESS;
                    }));
                }
            });

            // +2.5% shield every round, every even round: magic dmg
            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                if (!eStats.domain) eStats.shield += eStats.shield * 0.075;
                if (matchStats.round % 2 === 0 || eStats.domain) eStats.mdChance = 1;
                else eStats.mdChance = 0;
                eStats.domain = false;

                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["Gains **5x** of the player's max HP as a shield at the start of battle", "Increases his shield by **7.5%** every round", "On shield break, reverses the player's damage type for **3** rounds", "Has a **50%** chance to deal magical damage", "**Active**: Enters a domain which lasts **5** rounds, in which he increases his crit rate by **50%**, sets his crit damage to **150%**, and deals **40%** lightning damage (**90** <:mana:1047269152957661255>)"]])
    ),
    new enemyInfo("Vortharion", "Dark Paladin", "the Warden of Shadows", "M", true, {}, {}, { mana: 120 }, [691, 692, 700, 706], ["https://i.ibb.co/TQTQXVy/vortharion.png"], [], 23,
        new skillInfo(23, 90, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            const domainDuration = 5, crSet = 0.6, cdSet = 1.75;

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                eStats.domain = true;
                dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:lightning_domain:1340700503889412238> **${enemy.name}**'s domain`, { isLightning: true, atkMultiplier: 0.45, mdChance: (Math.random() < 0.5 ? 1 : 0), magicDamage: true });

                return AbilityResponse.SUCCESS;
            }, domainDuration));

            eStats.cr = crSet;
            eStats.cd = cdSet;
            ebuff.cr.push(new buffInfo("=", crSet, domainDuration));
            ebuff.cd.push(new buffInfo("=", cdSet, domainDuration));

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            eStats.shield = myStats.maxhp * 0.6;

            const shieldBreakDuration = 4;

            // On boss shield break: Reverses type of damage, player: 0% dodge for 4 rounds
            matchStats.on("shieldBreak", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                if (target === eStats) {
                    if (myStats.mdChance > 0) myStats.mdChance = 0;
                    else myStats.mdChance = 1;
                    myStats.delayedBuffs.push(new delayedBuffs(matchStats.round + shieldBreakDuration, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                        if (myStats.mdChance > 0) myStats.mdChance = 0;
                        else myStats.mdChance = 1;

                        return AbilityResponse.SUCCESS;
                    }));

                    myStats.dodge = 0;
                    mybuff.dodge.push(new buffInfo("=", 0, shieldBreakDuration));
                }
            });

            // +17.5% shield every round, every even round: magic dmg
            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                if (!eStats.domain) eStats.shield += eStats.shield * 0.175;
                if (matchStats.round % 2 === 0 || eStats.domain) eStats.mdChance = 1;
                else eStats.mdChance = 0;
                eStats.domain = false;

                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["Gains **6x** of the player's max HP as a shield at the start of battle", "Increases his shield by **17.5%** every round", "On shield break, reverses the player's damage type for **4** rounds", "Has a **50%** chance to deal magical damage", "**Active**: Enters a domain which lasts **5** rounds, in which he increases his crit rate by **60%**, sets his crit damage to **175%**, and deals **45%** lightning damage (**90** <:mana:1047269152957661255>)"]])
    ),
    new enemyInfo("Duskraze", "Dark Paladin", "the Dark Emperor", "M", true, {}, {}, { mana: 120 }, [691, 692, 700, 706], ["https://i.ibb.co/hRLBMbvt/duskraze.png"], [], 24,
        new skillInfo(24, 90, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            const domainDuration = 5, crSet = 0.7, cdSet = 2;

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                eStats.domain = true;
                dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:lightning_domain:1340700503889412238> **${enemy.name}**'s domain`, { isLightning: true, atkMultiplier: 0.5, mdChance: (Math.random() < 0.5 ? 1 : 0), magicDamage: true });

                return AbilityResponse.SUCCESS;
            }, domainDuration));

            eStats.cr = crSet;
            eStats.cd = cdSet;
            ebuff.cr.push(new buffInfo("=", crSet, domainDuration));
            ebuff.cd.push(new buffInfo("=", cdSet, domainDuration));

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            eStats.shield = myStats.maxhp * 6; eStats.shieldOrb = 0;
            const shieldBreakDuration = 5;

            matchStats.on("shieldBreak", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                if (target === eStats) {
                    if (myStats.mdChance > 0) myStats.mdChance = 0;
                    else myStats.mdChance = 1;
                    myStats.delayedBuffs.push(new delayedBuffs(matchStats.round + shieldBreakDuration, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                        if (myStats.mdChance > 0) myStats.mdChance = 0;
                        else myStats.mdChance = 1;

                        return AbilityResponse.SUCCESS;
                    }));
                    myStats.dodge = 0;
                    mybuff.dodge.push(new buffInfo("=", 0, shieldBreakDuration));
                }
            });

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                if (!eStats.domain) {
                    eStats.shieldOrb += eStats.shield * 0.02; // Orb saves 2% of your shield every round
                    eStats.shield -= eStats.shield * 0.05;
                };

                // every even round: magic dmg
                if (matchStats.round % 2 === 0 || eStats.domain) eStats.mdChance = 1;
                else eStats.mdChance = 0;

                if (matchStats.round % 6 === 0) {
                    //? maybe as lightning damage?
                    //? Check damage
                    dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:void_orb:1340700501905379440> **${enemy.name}** used his VOID! **${enemy.name}**`, { overwriteDamage: Math.floor(eStats.shieldOrb * 0.8), dodge: false, block: false, ignoreShield: true });
                    eStats.shield += eStats.shieldOrb * 0.35;
                    eStats.shieldOrb = 0;
                };
                eStats.domain = false;

                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["Gains **6x** of the player's max HP as a shield at the start of battle", "Stores **2%** of his shield for his Void Orb every round, decreases his shield by **5%** each time", "On shield break, reverses the player's damage type for **5** rounds", "Has a **50%** chance to deal magical damage", "Every **6th** round, he uses Void Orb, dealing the stored amount of shield as damage", "**Active**: Enters a domain which lasts **5** rounds, in which he increases his crit rate by **70%**, sets his crit damage to **175%**, and deals **50%** lightning damage (**90** <:mana:1047269152957661255>)"]])
    ),
];

// Expedition enemies

export const expeditionEnemies: enemyInfo[] = [
    /* 0 - A Skeleton Wolf that fights behind a wall of bone. */
    new enemyInfo("Skeleton Wolf", "Skeleton Wolf", "a Skeleton Wolf", "M", false, {}, {}, {}, [], ["https://res.cloudinary.com/z8ygeb38/image/upload/v1797131040/skeletonwolf.png"], [], 1000,
        new skillInfo(1000, 20, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            let dmg = dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ **${enemy.name}**`, { atkMultiplier: 1.2, ignoreShield: true });
            // "damage dealt over 3 rounds": the DoT deals a third of the hit each round.
            mybuff.hp.push(new buffInfo("+", -Math.floor(dmg / 3), 3));

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.sm += Math.floor(eStats.mana / 2);
            notice.push(`\n💧 **${enemy.name}** gains **50%** of his mana pool as mana!`)

            myStats.delayedBuffs.push(new delayedBuffs(0, async function (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) {
                if (eStats.hp / eStats.maxhp < 0.5) {
                    eStats.mg += 20;
                    ebuff.mg.push(new buffInfo("+", 20, 9999));
                    notice.push(`\n**${enemy.name}** fell below **50%** HP and gains **20** 💦!`)
                    // @ts-ignore
                    this.used++;
                };

                return AbilityResponse.SUCCESS;
            }, 9999, 1));

            return AbilityResponse.SUCCESS;
        }, [["Starts by gaining mana equal to **50%** of own mana pool", "Upon falling below **50%** HP the first time, gains **+20** mana-regeneration", "**Active**: Deals **120%** true damage and inflicts a DoT equal to damage dealt over **3** rounds. (20 💧)"]])
    ),
    /* 1 - Ice Golem. */
    new enemyInfo("Ice Golem", "Golem", "an Ice Golem", "M", false, {}, {}, {}, [], ["https://res.cloudinary.com/z8ygeb38/image/upload/v1797131039/icygolem.png"], [], 1001,
        new skillInfo(1001, 40, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ **${enemy.name}**`, { atkMultiplier: 2, magicDamage: false, element: 1 });
            myStats.def -= Math.floor(myStats.def / 2);
            myStats.mr -= Math.floor(myStats.mr / 2);
            mybuff.def.push(new buffInfo("*", 0.5, 3));
            mybuff.mr.push(new buffInfo("*", 0.5, 3))

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            myStats.delayedBuffs.push(new delayedBuffs(0, async function (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) {
                if (eStats.hp / eStats.maxhp < 0.5) {
                    eStats.shield += Math.floor(eStats.maxhp * 0.12)
                    notice.push(`\n**${enemy.name}** fell below **50%** HP and gains a shield equal to **12%** max HP!`)
                    // @ts-ignore
                    this.used++;
                };

                return AbilityResponse.SUCCESS;
            }, 9999, 1));

            return AbilityResponse.SUCCESS;
        }, [["Only deals physical damage", "Upon falling below **50%** HP the first time, gains shield equal to **12%** max HP", "**Active**: Deals **200%** physical frost damage and reduces your DEF & MR by **50%** for **3** rounds. (40 💧)"]])
    ),
    /* 2 - Carrotowman. */
    new enemyInfo("Carrotowman", "Snowman", "a Carrot Warrior", "NB", false, { mdChance: 1 }, {}, {}, [], ["https://res.cloudinary.com/z8ygeb38/image/upload/v1797131039/carrotowman.png"], [], 1002,
        new skillInfo(1002, 40, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.carrotowman = true;
            notice.push(`\n✨ **${enemy.name}** empowers their next ATK to deal tripled damage!`);

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.carrotowman = false;
            eStats.replaceButton.atk = {
                "run": async (eStats, eStatsFixed, myStats, ebuff, mybuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                    dealDamage(eStats, myStats, ebuff, mybuff, matchStats, notice, `🥕 **${enemy.name}**`, { atkMultiplier: myStats.carrotowman ? 3.9 : 1.3, magicDamage: true, critBuff: 0.33, combodmg: true, selfdmg: true, selfheal: true, normalATK: true });
                    myStats.carrotowman = false;

                    return AbilityResponse.SUCCESS;
                }
            };

            return AbilityResponse.SUCCESS;
        }, [["Normal ATK is altered to Carrot Slash (🥕), dealing **130%** damage with **+33%** critical rate.", "**Active**: Charges 🥕, empowering their next ATK to deal tripled the damage (40 💧)"]])
    ),
    /* 3 - Festive Goblin */
    new enemyInfo("Festive Goblin", "Goblin", "an Treasure Hoarder", "M", false, {}, {}, {}, [], ["https://res.cloudinary.com/z8ygeb38/image/upload/v1797131040/snowgoblin.png"], [], 1003,
        new skillInfo(1003, 25, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.counter += 1;
            notice.push(`\n✨ **${enemy.name}** will counter the next hit!`);
            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `🎁 **Tumbling gifts**`, { atkMultiplier: 0.5, magicDamage: false });
            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `🎁 **Tumbling gifts**`, { atkMultiplier: 0.5, magicDamage: false });

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.counter ??= 0;
            eStats.counter += 5;
            eStats.fgTrigger = 0;
            
            matchStats.on("attack", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                if (target === eStats) {
                    if ((Math.random() < 0.35 || options.isCrit) && eStats.fgTrigger < 8) {
                        dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `🎁 **Tumbling gifts**`, { atkMultiplier: 0.5, magicDamage: false });
                        eStats.fgTrigger++;
                    };
                };
            });

            myStats.delayedBuffs.push(new delayedBuffs(0, async function (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) {
                eStats.fgTrigger = 0;

                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["Counters the first **5** hits", "Has a **35%** chance (100% chance if critical) to retaliate when receiving a hit with tumbling gifts, dealing **50%** physical damage. (Max: 8 times per round)", "**Active**: Counters the next hit, before triggering tumbling gifts twice. (25 💧)"]])
    ),
    /* 4 - Spectral Wolf */
    new enemyInfo("Spectral Wolf", "Wolf", "a Toxic Bite", "M", false, { mdChance: 1 }, {}, {}, [], ["https://res.cloudinary.com/z8ygeb38/image/upload/v1797131040/spwolf.png"], [], 1004,
        new skillInfo(1004, 35, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.swDoT += 0.004;
            // Direct dodge edits are wiped by resetCombatStats before the player's next
            // attack, so re-apply the 100% dodge at the start of that round instead.
            ebuff.dodge.push(new buffInfo("=", 1, 1));
            notice.push(`\n✨ **${enemy.name}** boosts own dodge rate to **100%** and increases passive DoT.`);

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.swDoT = 0.15;
            eStats.damageReduction ??= 0;
            eStats.damageReduction += 0.2;
            
            eStats.replaceButton.atk = {
                "run": async (eStats, eStatsFixed, myStats, ebuff, mybuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                    // Only one DoT per ATK, even though the slash lands three hits.
                    myStats.swDoTReady = true;
                    dealDamage(eStats, myStats, ebuff, mybuff, matchStats, notice, `⚔️ **${enemy.name}**`, { atkMultiplier: 0.4, magicDamage: true, combodmg: true, selfdmg: true, selfheal: true, normalATK: true, element: 1 });
                    dealDamage(eStats, myStats, ebuff, mybuff, matchStats, notice, `⚔️ **${enemy.name}**`, { atkMultiplier: 0.4, magicDamage: true, combodmg: true, selfdmg: true, selfheal: true, normalATK: true, element: 1 });
                    dealDamage(eStats, myStats, ebuff, mybuff, matchStats, notice, `⚔️ **${enemy.name}**`, { atkMultiplier: 0.4, magicDamage: true, combodmg: true, selfdmg: true, selfheal: true, normalATK: true, element: 1 });
                    myStats.swDoTReady = false;

                    return AbilityResponse.SUCCESS;
                }
            };

            eStats.swDoTReady = false;
            matchStats.on("attack", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                if (caster === eStats && eStats.swDoTReady) {
                    eStats.swDoTReady = false;
                    // "15% of your current HP over 2 rounds": half of it each round.
                    mybuff.hp.push(new buffInfo("+", -Math.floor(myStats.hp * eStats.swDoT / 2), 2));
                };
            });

            return AbilityResponse.SUCCESS;
        }, [["Takes **20%** less damage. ATK deals **3** hits of **40%** frost damage", "Attacks additionally inflict DoT equal to **15%** of your current HP over **2** rounds.", "**Active**: Raises dodge rate to **100%** for **1** round, and permanently increases passive DoT scaling by **0.4%** (35 💧)"]])
    ),
    /* 5 - Ice Dragon */
    new enemyInfo("Ice Dragon", "Dragon", "an Icy Rustle", "NB", false, { mana: 100 }, {}, {}, [], ["https://res.cloudinary.com/z8ygeb38/image/upload/v1797131039/icydragon.png"], [], 1005,
        new skillInfo(1005, 40, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            if (!eStats.spwUsed) {
                // The battle loop already paid the 40 cost; the first use costs another
                // 50 for a total of 90.
                if (eStats.sm < 50) {
                    // Not enough for the 90-mana opener: refund the loop's 40 cost and
                    // fall back to a normal magical attack instead of wasting the turn.
                    eStats.sm += 40;
                    if (eStats.sm > eStats.mana) eStats.sm = eStats.mana;
                    dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `⚔️ **${enemy.name}**`, { magicDamage: true, combodmg: true, selfdmg: true, selfheal: true });
                    return AbilityResponse.SUCCESS;
                };
                
                eStats.spwUsed = true;
                eStats.sm -= 50;
                eStats.md += Math.floor(eStats.md);
                ebuff.md.push(new buffInfo("*", 2, 9999));
                notice.push(`\n✨ **${enemy.name}** doubles own MD permanently!`)
                return AbilityResponse.SUCCESS;
            };

            eStats.md += Math.floor(eStats.md * 0.04)
            ebuff.md.push(new buffInfo("*", 1.04, 9999));
            myStats.shield = 0;
            myStats.counter = 0;

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.spwUsed = false;
            myStats.counter ??= 0;
            eStats.mdChance = 1;
            eStats.cr += 0.25;
            if (eStats.cr > 1) eStats.cr = 1;
            eStats.cd += 0.4;
            ebuff.cr.push(new buffInfo("+", 0.25, 9999));
            ebuff.cd.push(new buffInfo("+", 0.4, 9999));

            return AbilityResponse.SUCCESS;
        }, [["Always deals magical damage. Has **+25%** critical rate and **+40%** critical damage", "**Active**: First use: Doubles its MD permanently (90 💧). Future uses increase MD by **4%** and strip you of all shield and counter attempts (40 💧)"]])
    ),
    /* 6 - Frostbound Witch */
    new enemyInfo("Frostbound Witch", "Human", "a Wielder of Snowflakes", "F", false, { mdChance: 1 }, {}, {}, [], ["https://res.cloudinary.com/z8ygeb38/image/upload/v1797131039/frwitch.png"], [], 1006,
        new skillInfo(1006, 70, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            freeze(myStats, eStats, matchStats, { duration: 3, message: "bound by snowflakes" });

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            eStats.replaceButton.atk = {
                "run": async (eStats, eStatsFixed, myStats, ebuff, mybuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                    dealDamage(eStats, myStats, ebuff, mybuff, matchStats, notice, `🧹 **${enemy.name}**`, { overwriteDamage: Math.floor(myStats.md * (eStats.timeFrozen ? 0.6 : 0.3)), magicDamage: true, combodmg: true, selfdmg: true, selfheal: true, normalATK: true, element: 1 });
                    if (Math.random() < 0.25) freeze(eStats, myStats, matchStats, { duration: 2, message: "bound by snowflakes" });

                    return AbilityResponse.SUCCESS;
                }
            };

            return AbilityResponse.SUCCESS;
        }, [["Always deals magical damage.", "Normal ATK is altered to Broom Wipe (🧹), dealing **30%** MD (doubled against frozen targets) as absolute damage. This has a **25%** chance to freeze you for **1** round.", "**Active**: Freezes you for **2** rounds (70 💧)."]])
    ),
];

/**
 * Bosses assigned to specific expedition floors. Like everything else in this
 * file they are ordinary `enemyInfo` instances; their floor assignment lives
 * in `Modules/expedition/areas.ts`.
 */
export const expeditionBosses: enemyInfo[] = [
    /* 0 - Isle of the Blessed, floor 30. */
    new enemyInfo("Nimueh", "Human", "the Lady of the Lake", "F", true, {}, { hp: 1.1 }, { shield: 150 }, [], ["https://i.ibb.co/yn6wcSR/Treant.png"], [], 1004),
    /* 1 - Isle of the Blessed, floor 60. */
    new enemyInfo("Morgan le Fay", "Fae Sorceress", "the Queen of Brocéliande", "F", true, { mdChance: 1 }, {}, { mana: 40 }, [], ["https://i.ibb.co/ZNRSPXs/gh.png"], [], 1005,
        new skillInfo(1005, 80, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            // Mist of Avalon: 180% magic damage.
            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `🌫️ **${enemy.name}**'s **Mist of Avalon**`, { atkMultiplier: 1.8, magicDamage: true });

            // Your healing is reduced by 25% for two rounds.
            eStats.reduceHealing += 0.25;
            myStats.delayedBuffs.push(new delayedBuffs(matchStats.round + 3, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                eStats.reduceHealing -= 0.25;

                return AbilityResponse.SUCCESS;
            }));

            // Lose all shield for two rounds.
            myStats.shield = 0;
            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                myStats.shield = 0;

                return AbilityResponse.SUCCESS;
            }, 2));

            // Untargetable for one round.
            eStats.damageReduction = 1;
            myStats.delayedBuffs.push(new delayedBuffs(matchStats.round + 2, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                eStats.damageReduction = 0;

                return AbilityResponse.SUCCESS;
            }));

            notice.push(`\n🌫️ **${enemy.name}** vanishes into the mist, becoming untargetable for **1** round.`);

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.reduceHealing ??= 0;
            eStats.damageReduction ??= 0;

            // Every third round, heal for 8% max HP.
            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                if (matchStats.round % 3 === 0) {
                    addHeal(eStats, myStats, eStats, ebuff, mybuff, matchStats, notice, `✨`, Math.floor(eStats.maxhp * 0.08), {});
                };

                return AbilityResponse.SUCCESS;
            }, 9999));

            // Gain +10% MD for every buff on the player.
            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                const buffCount = Object.values(mybuff).reduce((total, buffs) => total + buffs.filter((buff) => !buff.isDebuff).length, 0);
                if (buffCount > 0) ebuff.md.push(new buffInfo("*", 1 + 0.1 * buffCount, 1));

                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["Every **3rd** round, heals for **8%** of max HP.", "Gains **+10%** MD for every buff on you.", "**Active**: Deals **180%** magic damage. Your healing is reduced by **25%** and your shield is removed for **2** rounds, then Morgan becomes untargetable for **1** round. (80 💧)"]])
    ),
    /* 2 - Isle of the Blessed, floor 50. */
    new enemyInfo("The Veil Warden", "Death Paladin", "the Keeper of the Veil", "M", true, { mdChance: 0.15 }, {}, { sm: 60, shield: 100 }, [], ["https://i.ibb.co/tHkgdwJ/albert.png"], [], 1006),
    /* 3 - Isle of the Blessed, floor 40. */
    new enemyInfo("The Shattered Knight", "Death Knight", "the Broken Oath", "M", true, {}, { atk: 1.1, md: 1.1 }, { shield: 100 }, [], ["https://i.ibb.co/JvSdTvr/death-knight.png"], [], 1007),
    /* 4 - Isle of the Blessed, floor 70. */
    new enemyInfo("NA", "NA", "NA", "M", true, {}, { hp: 1.25 }, { mana: 100, mg: 20 }, [], ["https://i.ibb.co/pKdH4WP/c.png"], [], 1008,
        new skillInfo(1008, 100, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.camlannUses = (eStats.camlannUses ?? 0) + 1;

            // Cleave: strip your prepared counter and block first, so nothing you set up survives.
            myStats.usedBlockRound = -1;
            myStats.counter = 0;

            const dodgeStreakBefore = myStats.dodgeStreak;
            const blockStreakBefore = myStats.blockStreak;

            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `⚔️ **${enemy.name}**'s **Camlann**`, { atkMultiplier: 2, magicDamage: false, canCounter: false });

            // Defiant Retaliation: dodging or blocking only strips your guard away.
            if (myStats.dodgeStreak > dodgeStreakBefore || myStats.blockStreak > blockStreakBefore) {
                ebuff.atk.push(new buffInfo("*", 1.2, 1));
                notice.push(`\n🗡️ **${enemy.name}** scorns your guard, gaining **+20%** ATK for the next round.`);
            };

            // Mutual Destruction: raw HP loss that no shield can absorb.
            const mordredLoss = Math.floor(eStats.maxhp * 0.02);
            const playerLoss = Math.floor(myStats.maxhp * 0.1);
            eStats.hp = Math.max(1, eStats.hp - mordredLoss);
            myStats.hp = Math.max(0, myStats.hp - playerLoss);
            notice.push(`\n💥 **Camlann** demands a tithe: you lose **${playerLoss}** HP, **${enemy.name}** loses **${mordredLoss}** HP.`);

            if (eStats.camlannUses % 3 === 0) {
                dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `☠️ **${enemy.name}**`, { atkMultiplier: 1, magicDamage: false, ignoreShield: true, dodge: false, block: false, canCrit: false });
            };

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            // Wraps himself in a shell of his last strength.
            eStats.shield = Math.floor(eStats.maxhp * 0.15);

            eStats.betrayal = 0;
            eStats.camlannUses = 0;
            eStats.counterBonus ??= 0;

            const seenDebuffs = new Set<number>();

            const addBetrayal = () => {
                if ((eStats.betrayal ?? 0) >= 5) return;
                eStats.betrayal = (eStats.betrayal ?? 0) + 1;
                eStats.counterBonus = (eStats.counterBonus ?? 0) + 0.06;

                // One permanent +6% ATK stack (linear), refreshed so it survives later checks.
                if (!eStats.betrayalBuff) eStats.betrayalBuff = new buffInfo("*", 1, 9999);
                if (!ebuff.atk.includes(eStats.betrayalBuff)) ebuff.atk.push(eStats.betrayalBuff);
                eStats.betrayalBuff.val = 1 + (0.06 * eStats.betrayal);

                notice.push(`\n🩸 **${enemy.name}** nurses his grudge: **Betrayal ${eStats.betrayal}/5** — ATK and counter damage **+${6 * eStats.betrayal}%**.`);
            };

            // Counts every debuff on him only once (multi-round debuffs stack once).
            const scanDebuffs = () => {
                (Object.keys(ebuff) as (keyof Buffs)[]).forEach((stat) => {
                    ebuff[stat].forEach((buff) => {
                        if (buff.isDebuff && !seenDebuffs.has(buff.id)) {
                            seenDebuffs.add(buff.id);
                            addBetrayal();
                        };
                    });
                });
            };

            // The Betrayer's Grudge: every critical hit he suffers hardens him.
            matchStats.on("crit", ({ target }) => {
                if (target === eStats) addBetrayal();
            });

            // The Betrayer's Grudge: every debuff he suffers hardens him.
            matchStats.on("action", () => scanDebuffs());

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                scanDebuffs();

                // Spiteful Defiance
                if (eStats.hp > 0 && eStats.hp / eStats.maxhp < 0.4) {
                    eStats.counter = Math.max(eStats.counter ?? 0, 1);
                    if (!eStats.spitefulDeclared) {
                        eStats.spitefulDeclared = true;
                        notice.push(`\n⚔️ **${enemy.name}** refuses to fall — every blow will be answered!`);
                    };
                };

                // Dying Breath
                if (eStats.hp > 0 && eStats.hp / eStats.maxhp < 0.25) {
                    if (!eStats.dyingBreath) {
                        eStats.dyingBreath = true;
                        notice.push(`\n☠️ **${enemy.name}** draws his **Dying Breath** — no healer nor shield will matter now.`);
                    

                        // Negates healing for both combatants.
                        eStats.negateHeal = 1;
                        myStats.negateHeal = 1;

                        // Nullifies every positive buff and shield on the player.
                        (Object.keys(mybuff) as (keyof Buffs)[]).forEach((stat) => {
                            mybuff[stat] = mybuff[stat].filter((buff) => buff.isDebuff);
                        });
                        myStats.shield = 0;
                    };
                };

                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [[
            "Starts battle with a shield equal to **15%** of his max HP.",
            "**The Betrayer's Grudge**: Each critical hit or debuff suffered grants **1** `Betrayal` (Max **5**). Each stack increases his ATK and counter damage by **6%**.",
            "**Spiteful Defiance**: Below **40%** HP, he gains a guaranteed counterattack every round.",
            "**Dying Breath**: Below **25%** HP, all healing is negated for both combatants, and all positive buffs and shields on the player are nullified.",
            "**Active**: Strips your prepared counter and block, then deals **200%** physical damage. Both you and them will loose some health equal to 10%/2% max HP (ignores shields, he cannot drop below **1** HP from this). If you dodge or block, he gains **+20%** ATK for the next round. On the every **3rd** use, he deals an additional **100%** true damage. (100 💧)",
        ]])
    ),
    /* 5 - Darkling Woods, floor 40. */
    new enemyInfo("The Hollow Oak", "Treant", "the Hollow Heart", "NB", true, {}, { hp: 1.15 }, { shield: 200 }, [], ["https://i.ibb.co/yn6wcSR/Treant.png"], [], 1009),
    /* 6 - Darkling Woods, floor 50. */
    new enemyInfo("The Moonlit Alpha", "Werewolf", "the Silver Alpha", "M", true, {}, { hp: 1.1, atk: 1.05 }, {}, [], ["https://i.ibb.co/8x5RRPB/w.png"], [], 1010),
    /* 7 - Darkling Woods, floor 60. */
    new enemyInfo("The Root Stalker", "Brain Eater", "the Thing Beneath", "M", true, { mdChance: 0.5 }, {}, { dodge: 0.05 }, [], ["https://i.ibb.co/zXTZkW7/brain-eater.jpg"], [], 1011),
    /* 8 - Darkling Woods, floor 70. */
    new enemyInfo("The Dark Heart", "Treant", "the Forest's Heart", "NB", true, {}, { hp: 1.25 }, { shield: 300 }, [], ["https://i.ibb.co/yn6wcSR/Treant.png"], [], 1012),
    /* 9 - Forest of Ascetir, floor 50. */
    new enemyInfo("The Green Knight", "Death Knight", "the Green Knight", "M", true, {}, { hp: 1.1 }, { shield: 250 }, [], ["https://i.ibb.co/JvSdTvr/death-knight.png"], [], 1013),
    /* 10 - Forest of Ascetir, floor 60. */
    new enemyInfo("The War Grove Warden", "Treant", "the Warden of Roots", "NB", true, {}, { hp: 1.2 }, { shield: 250 }, [], ["https://i.ibb.co/yn6wcSR/Treant.png"], [], 1014),
    /* 11 - Forest of Ascetir, floor 70. */
    new enemyInfo("The Root of the War", "Titan", "the War Made Flesh", "NB", true, {}, { hp: 1.2, atk: 1.1, md: 1.1 }, { mana: 120 }, [], ["https://i.ibb.co/5YGvbFG/c.png"], [], 1015),
    /* 12 - Blizzard Frostland, floor 60. */
    new enemyInfo("Merlin the Frostbound", "Enchanter", "Winter Prophet of Brocéliande", "M", true, { mdChance: 0.5 }, {}, {}, [], ["https://res.cloudinary.com/z8ygeb38/image/upload/v1797130250/60.png"], [], 1016,
        new skillInfo(1005, 65, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.merlinUsed++;
            switch (eStats.merlinUsed % 3) {
                case 0: {
                    eStats.merlinActive += dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ **${enemy.name}**`, { atkMultiplier: 0.2, magicDamage: true, mdChance: -1, ignoreShield: true, element: 1 });
                    eStats.merlinActive += dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ **${enemy.name}**`, { atkMultiplier: 0.2, magicDamage: true, mdChance: -1, ignoreShield: true, element: 1 });
                    eStats.merlinActive += dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ **${enemy.name}**`, { atkMultiplier: 0.2, magicDamage: true, mdChance: -1, ignoreShield: true, element: 1 });
                    dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `💡 **${enemy.name}**'s vision`, { overwriteDamage: Math.floor(eStats.merlinActive), magicDamage: true, dodge: false});
                    eStats.merlinActive = 0;
                    break;
                };
                case 1: eStats.merlinActive += dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ **${enemy.name}**`, { atkMultiplier: 1.4, magicDamage: true, mdChance: -1, ignoreShield: true }); break;
                case 2: eStats.merlinActive += dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ **${enemy.name}**`, { atkMultiplier: 1.8, magicDamage: true, mdChance: -1, ignoreShield: true, element: 1 }); break;
                default: break;
            };

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.merlinAPW ??= Math.floor(eStats.maxhp * 0.01);
            eStats.merlinUsed = 0;
            eStats.merlinActive = 0;

            // The Air-Prison Ward breaks below 40% HP, granting a shield equal to its stored value.
            myStats.delayedBuffs.push(new delayedBuffs(0, async function (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) {
                if (eStats.hp / eStats.maxhp < 0.4) {
                    const shGain = Math.floor(eStats.merlinAPW)
                    eStats.shield += shGain;
                    eStats.merlinAPW = -1;
                    notice.push(`\n**${enemy.name}** fell below **40%** HP... the ward broke and granted him ${shGain} shield.`)
                    // @ts-ignore
                    this.used++;
                };

                return AbilityResponse.SUCCESS;
            }, 9999, 1));

            matchStats.on("attack", ({ caster, target, matchStats, options }: any) => {
                if (caster === myStats && options.damage > 0 && eStats.merlinAPW >= 0) {
                    eStats.merlinAPW += options.damage * 0.05;
                    if (eStats.merlinAPW > eStats.maxhp) eStats.merlinAPW = eStats.maxhp;
                };

                return AbilityResponse.SUCCESS
            });

            matchStats.on("ATK", ({ caster, target, matchStats, options }: any) => {
                if (caster === myStats && matchStats.round % 3 === 0) {
                    myStats.atk -= Math.floor(myStats.atk * 0.18);
                    myStats.md -= Math.floor(myStats.md * 0.18);
                    mybuff.atk.push(new buffInfo("*", 0.82, 9));
                    mybuff.md.push(new buffInfo("*", 0.82, 9));

                    notice.push(`\n✨ Merlin reads your fate and decreases your ATK & MD!`)
                };
                return AbilityResponse.SUCCESS
            });

            matchStats.on("DEF", ({ caster, target, matchStats, options }: any) => {
                if (caster === myStats && matchStats.round % 3 === 0) {
                    myStats.dodge -= 0.18;
                    if (myStats.dodge < 0) myStats.dodge = 0;
                    myStats.br -= 0.18;
                    if (myStats.br < 0) myStats.br = 0;
                    mybuff.dodge.push(new buffInfo("+", -0.18, 9));
                    mybuff.br.push(new buffInfo("+", -0.18, 9));

                    notice.push(`\n✨ Merlin reads your fate and decreases your dodge & block rate!`)
                };
                return AbilityResponse.SUCCESS
            });

            matchStats.on("ABILITY", ({ caster, target, matchStats, options }: any) => {
                if (caster === myStats && matchStats.round % 3 === 0) {
                    myStats.mg = 0;
                    mybuff.mg.push(new buffInfo("=", 0, 3));
                    notice.push(`\n✨ Merlin reads your fate and limits your mana-regeneration!`)
                };
                return AbilityResponse.SUCCESS
            });

            matchStats.on("CSKILL", ({ caster, target, matchStats, options }: any) => {
                if (caster === myStats && matchStats.round % 3 === 0) {
                    const loss = Math.floor(myStats.hp * 0.04);
                    myStats.hp = Math.max(0, myStats.hp - loss);
                    notice.push(`\n✨ Merlin reads your fate and drains **${loss}** HP!`)
                };
                return AbilityResponse.SUCCESS
            });

            return AbilityResponse.SUCCESS;
        }, [["Starts with `Air-Prison Ward` equal to **1%** of Merlin's max HP. Each time you damage Merlin, the ward grows by **5%** of the damage dealt (Max: 100% max HP). Upon falling below **40%** HP the first time, the ward breaks and grants Merlin a shield equal to its value.", "Reads your fate every **3** rounds-- If you ATK, you will lose **18%** ATK & MD for **9** rounds. If you DEF, you will lose **18%** dodge and block rate for **9** rounds. If you use ABILITY, you will not regenerate mana normally for **3** rounds. If you use CSKILL, you will lose health equal to **4%** of your current HP.", "**Active** — __Prophecy of the Long Night__ (65 💧): Cycles between these abilities:\n> - Deals **140%** magic true damage.\n> - Deals **180%** magical frost true damage.\n> - Deals **3** hits of **20%** magical frost damage, before weaving a vision of endless winter, dealing undodgeable absolute damage equal to all damage dealt in the cycle."]])
    ),
    /* 13 - Blizzard Frostland, floor 70. */
    new enemyInfo("Camlann", "Human", "the End of Camelot", "M", true, {}, {}, {}, [], ["https://res.cloudinary.com/z8ygeb38/image/upload/v1797130249/70.png"], [], 1017,
        new skillInfo(1008, 100, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.camlannUses = (eStats.camlannUses ?? 0) + 1;

            // Cleave: strip your prepared counter and block first, so nothing you set up survives.
            myStats.usedBlockRound = -1;
            myStats.counter = 0;

            const dodgeStreakBefore = myStats.dodgeStreak;
            const blockStreakBefore = myStats.blockStreak;

            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `⚔️ **${enemy.name}**'s **Camlann**`, { atkMultiplier: 2, magicDamage: false, canCounter: false });

            // Defiant Retaliation: dodging or blocking only strips your guard away.
            if (myStats.dodgeStreak > dodgeStreakBefore || myStats.blockStreak > blockStreakBefore) {
                ebuff.atk.push(new buffInfo("*", 1.2, 1));
                notice.push(`\n🗡️ **${enemy.name}** scorns your guard, gaining **+20%** ATK for the next round.`);
            };

            // Mutual Destruction: raw HP loss that no shield can absorb.
            const mordredLoss = Math.floor(eStats.maxhp * 0.02);
            const playerLoss = Math.floor(myStats.maxhp * 0.1);
            eStats.hp = Math.max(1, eStats.hp - mordredLoss);
            myStats.hp = Math.max(0, myStats.hp - playerLoss);
            notice.push(`\n💥 **Camlann** demands a tithe: you lose **${playerLoss}** HP, **${enemy.name}** loses **${mordredLoss}** HP.`);

            if (eStats.camlannUses % 3 === 0) {
                dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `☠️ **${enemy.name}**`, { atkMultiplier: 1, magicDamage: false, ignoreShield: true, dodge: false, block: false, canCrit: false });
            };

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            // Wraps himself in a shell of his last strength.
            eStats.shield = Math.floor(eStats.maxhp * 0.15);

            eStats.betrayal = 0;
            eStats.camlannUses = 0;
            eStats.counterBonus ??= 0;

            const seenDebuffs = new Set<number>();

            const addBetrayal = () => {
                if ((eStats.betrayal ?? 0) >= 5) return;
                eStats.betrayal = (eStats.betrayal ?? 0) + 1;
                eStats.counterBonus = (eStats.counterBonus ?? 0) + 0.06;

                // One permanent +6% ATK stack (linear), refreshed so it survives later checks.
                if (!eStats.betrayalBuff) eStats.betrayalBuff = new buffInfo("*", 1, 9999);
                if (!ebuff.atk.includes(eStats.betrayalBuff)) ebuff.atk.push(eStats.betrayalBuff);
                eStats.betrayalBuff.val = 1 + (0.06 * eStats.betrayal);

                notice.push(`\n🩸 **${enemy.name}** nurses his grudge: **Betrayal ${eStats.betrayal}/5** — ATK and counter damage **+${6 * eStats.betrayal}%**.`);
            };

            // Counts every debuff on him only once (multi-round debuffs stack once).
            const scanDebuffs = () => {
                (Object.keys(ebuff) as (keyof Buffs)[]).forEach((stat) => {
                    ebuff[stat].forEach((buff) => {
                        if (buff.isDebuff && !seenDebuffs.has(buff.id)) {
                            seenDebuffs.add(buff.id);
                            addBetrayal();
                        };
                    });
                });
            };

            // The Betrayer's Grudge: every critical hit he suffers hardens him.
            matchStats.on("crit", ({ target }) => {
                if (target === eStats) addBetrayal();
            });

            // The Betrayer's Grudge: every debuff he suffers hardens him.
            matchStats.on("action", () => scanDebuffs());

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                scanDebuffs();

                // Spiteful Defiance
                if (eStats.hp > 0 && eStats.hp / eStats.maxhp < 0.4) {
                    eStats.counter = Math.max(eStats.counter ?? 0, 1);
                    if (!eStats.spitefulDeclared) {
                        eStats.spitefulDeclared = true;
                        notice.push(`\n⚔️ **${enemy.name}** refuses to fall — every blow will be answered!`);
                    };
                };

                // Dying Breath
                if (eStats.hp > 0 && eStats.hp / eStats.maxhp < 0.25) {
                    if (!eStats.dyingBreath) {
                        eStats.dyingBreath = true;
                        notice.push(`\n☠️ **${enemy.name}** draws his **Dying Breath** — no healer nor shield will matter now.`);
                    

                        // Negates healing for both combatants.
                        eStats.negateHeal = 1;
                        myStats.negateHeal = 1;

                        // Nullifies every positive buff and shield on the player.
                        (Object.keys(mybuff) as (keyof Buffs)[]).forEach((stat) => {
                            mybuff[stat] = mybuff[stat].filter((buff) => buff.isDebuff);
                        });
                        myStats.shield = 0;
                    };
                };

                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [[
            "Starts battle with a shield equal to **15%** of his max HP.",
            "**The Betrayer's Grudge**: Each critical hit or debuff suffered grants **1** `Betrayal` (Max **5**). Each stack increases his ATK and counter damage by **6%**.",
            "**Spiteful Defiance**: Below **40%** HP, he gains a guaranteed counterattack every round.",
            "**Dying Breath**: Below **25%** HP, all healing is negated for both combatants, and all positive buffs and shields on the player are nullified.",
            "**Active**: Strips your prepared counter and block, then deals **200%** physical damage. Both you and them will loose some health equal to 10%/2% max HP (ignores shields, he cannot drop below **1** HP from this). If you dodge or block, he gains **+20%** ATK for the next round. On the every **3rd** use, he deals an additional **100%** true damage. (100 💧)",
        ]])
    ),
    /* 14 - Isle of the Blessed, floor 10. */
    new enemyInfo("Barinthus", "Otherworldly Ferryman", "the Pilot of Avalon", "M", true, { mana: 120 }, {}, {}, [], ["https://i.ibb.co/ZNRSPXs/gh.png"], [], 1018,
        new skillInfo(1018, 45, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            // The Crossing: 100% magic damage.
            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `⛵ **${enemy.name}**'s **The Crossing**`, { atkMultiplier: 1, magicDamage: true });

            // Ferryman's tithe: 15 mana, never above his own mana cap.
            const stolen = Math.max(0, Math.min(15, eStats.mana - eStats.sm, myStats.sm));
            if (stolen > 0) {
                myStats.sm -= stolen;
                eStats.sm += stolen;
                if (typeof eStats.manaGained !== "undefined") eStats.manaGained += stolen;
                notice.push(`\n⛵ **${enemy.name}** ferries away **${stolen}** of your mana.`);
            };

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            // Starts the crossing behind a hull of shield equal to 10% of his max HP.
            eStats.shield = Math.floor(eStats.maxhp * 0.10);

            // Every attack that fails to reach him feeds the crossing.
            matchStats.on("miss", ({ trigger, caster, target, casterBuff, targetBuff, options }) => {
                if (target !== eStats) return;

                const gained = Math.max(0, Math.min(10, eStats.mana - eStats.sm));
                if (gained > 0) {
                    eStats.sm += gained;
                    if (typeof eStats.manaGained !== "undefined") eStats.manaGained += gained;
                    notice.push(`\n⛵ **${enemy.name}** gathers **${gained}** mana from the missed attack.`);
                };
            });

            return AbilityResponse.SUCCESS;
        }, [[
            "Starts battle with a shield equal to **10%** of his max HP.",
            "Gains **10** mana whenever an attack against him misses.",
            "**Active**: Deals **100%** magic damage and steals **15** mana from you, up to his mana cap (**45** 💧).",
        ]])
    ),
    /* 15 - Isle of the Blessed, floor 20. */
    new enemyInfo("Illfang", "Kobold Lord", "the Kobold Lord", "M", true, { mdChance: 0.5 }, {}, {}, [], ["https://i.ibb.co/GH0gJxG/il.png"], [], 1019),
    /* 16 - Darkling Woods, floor 10. */
    new enemyInfo("Death Spot", "Werewolf", "a Werewolf", "M", true, {}, {}, {}, [], ["https://i.ibb.co/6JRGgSK/spot.png"], [], 1020),
    /* 17 - Darkling Woods, floor 20. */
    new enemyInfo("Kaonashi", "Ghost", "a Ghost", "NB", true, { mdChance: 1 }, {}, {}, [], ["https://i.ibb.co/ZNRSPXs/gh.png"], [], 1021),
    /* 18 - Darkling Woods, floor 30. */
    new enemyInfo("Zenberu", "Dragon Tusk", "a Dragon Tusk", "M", true, {}, {}, {}, [], ["https://i.ibb.co/yV3YW6B/image.png"], [], 1022),
    /* 19 - Forest of Ascetir, floor 10. */
    new enemyInfo("Gleam Eyes", "Minotaur", "a Minotaur", "M", true, {}, {}, { cd: 0.5 }, [], ["https://i.ibb.co/VL0Kxmz/ge.png"], [], 1023),
    /* 20 - Forest of Ascetir, floor 20. */
    new enemyInfo("Entoma", "Arachnoid", "an Arachnoid", "F", true, { mdChance: 1 }, {}, {}, [], ["https://i.ibb.co/XkFT4pM/e.png"], [], 1024),
    /* 21 - Forest of Ascetir, floor 30. */
    new enemyInfo("Adalman", "Wight King", "the Wight King", "M", true, { mdChance: 1 }, {}, {}, [], ["https://i.ibb.co/17mGxbM/a.png"], [], 1025),
    /* 22 - Forest of Ascetir, floor 40. */
    new enemyInfo("Geld", "Orc Lord", "the Orc Lord", "M", true, {}, {}, { sm: 100, mana: 150 }, [], ["https://i.ibb.co/2q7VXkT/rc.png"], [], 1026, raidBosses[0].ability),
    /* 23 - Blizzard Frostland, floor 10. */
    new enemyInfo("Yuki Onna", "Snow Spirit", "Lady of the Silent Drift", "F", true, {}, {}, {}, [], ["https://res.cloudinary.com/z8ygeb38/image/upload/v1797130249/10.png"], [], 1027, 
        new skillInfo(1005, 65, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            
            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ **${enemy.name}**'s breath of winter dealt`, { atkMultiplier: 1.1, magicDamage: true, mdChance: -1, element: 1 });
            myStats.atk -= Math.floor(myStats.atk * 0.2);
            myStats.md -= Math.floor(myStats.md * 0.2);
            mybuff.atk.push(new buffInfo("*", 0.8, 9999));
            mybuff.md.push(new buffInfo("*", 0.8, 9999));

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {

            // Gain 15% shield upon falling below 50% HP
            myStats.delayedBuffs.push(new delayedBuffs(0, async function (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) {
                if (eStats.hp / eStats.maxhp < 0.5) {
                    eStats.shield += Math.floor(eStats.maxhp * 0.15);
                    notice.push(`\n**${enemy.name}** fell below half HP and gained a shield equal to **15%** of their max HP`)
                    // @ts-ignore
                    this.used++;
                };

                return AbilityResponse.SUCCESS;
            }, 9999, 1));

            matchStats.on("heal", ({ caster, target, matchStats, options }: any) => {
                if (target === myStats) {
                    eStats.shield += Math.floor(options.heal * 0.1);
                };
                return AbilityResponse.SUCCESS
            });

            return AbilityResponse.SUCCESS;
        }, [["The first time she falls below **50%** HP, gains a shield equal to **15%** of max HP.", "When you heal, she gains a shield equal to **10%** of the healing received.", "**Active** (__Breath of Winter__): Deals **110%** magic frost damage and decreases your ATK & MD by **20%** permanently. (65 💧)"]])
    ),
    /* 24 - Blizzard Frostland, floor 20. */
    new enemyInfo("The Frost Jötunn", "Frost Giant", "Breaker of the Glacier Gate", "M", true, {}, {}, {}, [], ["https://res.cloudinary.com/z8ygeb38/image/upload/v1797130249/20.png"], [], 1028,
        new skillInfo(1005, 70, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            const doubled = eStats.fgUsed >= 4;
            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ **${enemy.name}**'s glacier fist`, { atkMultiplier: doubled ? 2.8 : 1.4, magicDamage: false, element: 1 });
            eStats.shield += Math.floor(eStats.maxhp * (doubled ? 0.2 : 0.1));
            eStats.fgUsed++;

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.fgUsed = 0;
            eStats.shield += Math.floor(eStats.maxhp * 0.3);

            matchStats.on("shieldBreak", {
                maxUsage: 1,
                callback: ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                    if (target !== eStats) return false;
                    dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ **${enemy.name}**'s rock hurl`, { atkMultiplier: 2.5, magicDamage: false, element: 1 });
                    myStats.def -= Math.floor(myStats.def * 0.25);
                    myStats.mr -= Math.floor(myStats.mr * 0.25);

                    return AbilityResponse.SUCCESS
                },
            });

            return AbilityResponse.SUCCESS;
        }, [["Starts with a shield equal to **30%** max HP.", "The first time his shield breaks, deals **250%** physical frost damage to the opponent and decreases your DEF & MR by **25%**.", "**Active** (__Glacier Fist__): Deals **140%** physical frost damage and gains a shield equal to **10%** of max HP. After **4** uses, damage dealt and shield gain are doubled. (70 💧)"]])
    ),
    /* 25 - Blizzard Frostland, floor 30. */
    new enemyInfo("Ullr", "Norse God", "Master of the Winter Hunt", "M", true, {}, {}, {}, [], ["https://res.cloudinary.com/z8ygeb38/image/upload/v1797130249/30.png"], [], 1029,
        new skillInfo(1005, 50, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ **${enemy.name}**'s arrow`, { atkMultiplier: 1 + (eStats.ullrHunt ?? 0), magicDamage: false, element: 1, block: false });
            eStats.ullrHunt = 0;

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.ullrHunt = 0;
            eStats.counter = 0;

            matchStats.on("attack", ({ caster, target, matchStats, options }: any) => {
                if (caster === eStats && eStats.ullrHunt < 5) {
                    eStats.ullrHunt++;
                    if (eStats.ullrHunt >= 5) {
                        eStats.counter += myStats.counter ?? 0;
                        myStats.counter = 0;
                        dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ **${enemy.name}**'s arrow`, { atkMultiplier: 1 + (eStats.ullrHunt ?? 0), magicDamage: false, element: 1, block: false });
                        eStats.ullrHunt = 0;
                    };
                };
                return AbilityResponse.SUCCESS
            });

            return AbilityResponse.SUCCESS;
        }, [["Gains **1** `Hunt` when an attack hits, up to **5** stacks.", "Each `Hunt` increases his next active’s damage by **100%**. At max stacks, steals all counter attempts and immediately casts active with no mana cost.", "**Active** (__Arrow through the Snow__): Deals **100%** unblockable physical frost damage before clearing all `Hunt` on self. (50 💧)\n**Lore**:\n> Ullr is associated with skiing, archery, and winter in Norse tradition. On the Frozen Isle, he tests travelers’ skill in the snow. His hunt is a trial of aim and patience."]])
    ),
    /* 26 - Blizzard Frostland, floor 40. */
    new enemyInfo("Boreas", "Greek Wind God", "Ruler of the North Wind", "M", true, {}, {}, {}, [], ["https://res.cloudinary.com/z8ygeb38/image/upload/v1797130249/40.png"], [], 1030,
        new skillInfo(1005, 150, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ **${enemy.name}**`, { atkMultiplier: 5, magicDamage: true, dodge: false, element: 1 });
            const steal = 0.2
            eStats.dodge += steal;
            myStats.dodge -= steal;
            if (myStats.dodge < 0) myStats.dodge = 0;
            mybuff.dodge.push(new buffInfo("+", -steal, 9999));
            ebuff.dodge.push(new buffInfo("+", steal, 9999));

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            myStats.vulnerability ??= 1;

            myStats.delayedBuffs.push(new delayedBuffs(0, async function (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) {
                if (matchStats.round % 5 === 0) {
                    myStats.cr -= 0.1;
                    if (myStats.cr < 0) myStats.cr = 0;
                    mybuff.cr.push(new buffInfo("+", -0.1, 9999));
                    eStats.mg += 5;
                    ebuff.mg.push(new buffInfo("+", 5, 9999));
                };

                const dodge = Math.min(1, Math.max(0, myStats.dodge));
                myStats.vulnerability = 1 + (1 - dodge) * 4;

                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["Every **5th** round, reduces your critical rate by **10%** and increases mana regen by **5** permanently.", "Deals **4%** more damage the lower your dodge rate. (Max 400% at 0% dodge)", "**Active** (__Primal Roar__): Deals **500%** undodgeable frost damage and steals **20%** dodge rate permanently. (150 💧)\n**Lore**:\n> Boreas is the Greek personification of the north wind. He brings cold air from the north and is often depicted as a forceful presence. On the Isle, his gales sweep across the frozen coast."]])
    ),
    /* 27 - Blizzard Frostland, floor 50. */
    new enemyInfo("The Cailleach", "Gaelic Divine Figure", "Bringer of Winter", "F", true, {}, {}, {}, [], ["https://res.cloudinary.com/z8ygeb38/image/upload/v1797130249/50.png"], [], 1031,
        new skillInfo(1005, 80, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ **${enemy.name}**`, { atkMultiplier: 1.5, magicDamage: true, mdChance: -1 });
            let cr = myStats.cr;
            myStats.cr = myStats.cd;
            myStats.cd = cr;
            mybuff.cr.push(new buffInfo("=", myStats.cr, 9999));
            mybuff.cd.push(new buffInfo("=", myStats.cd, 9999));

            if (eStats.hp / eStats.maxhp < 0.5 && eStats.cailCount > 0) dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ **${enemy.name}**`, { atkMultiplier: 0.05 * eStats.cailCount, magicDamage: true, mdChance: -1 });

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.cailCount = 0;
            eStats.cailTrigger = false;
            eStats.counter = 0;

            matchStats.on("attack", ({ caster, target, matchStats, options }: any) => {
                if (target === eStats) {
                    myStats.def -= Math.floor(myStats.def * 0.03);
                    myStats.mr -= Math.floor(myStats.mr * 0.03);
                    mybuff.def.push(new buffInfo("*", 0.97, 9999));
                    mybuff.mr.push(new buffInfo("*", 0.97, 9999));
                    if (!eStats.cailTrigger) eStats.cailCount++;
                };
                return AbilityResponse.SUCCESS
            });

            myStats.delayedBuffs.push(new delayedBuffs(0, async function (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) {
                if (eStats.hp / eStats.maxhp < 0.5 && !eStats.cailTrigger) {
                    dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ **${enemy.name}**'s arrow`, { overwriteDamage: Math.floor(myStats.maxhp * 0.03 * eStats.cailCount), canCounter: false, element: 1 });
                    eStats.cailTrigger = true
                };

                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["When taking damage, decreases your DEF & MR by **3%** permanently.", "At **50%** HP, she strikes the ground with her slachdan staff, dealing **3%** of your max HP as uncounterable absolute frost damage for every hit received so far.", "**Active** (__Storm of the Cailleach__): Unleashes a howling gale, dealing **150%** magic damage to all enemies, before switching your critical rate and critical damage around. If below **50%** HP, she additionally deals **5%** magical frost damage for every hit received before slachdan strike. (80 💧)\n**Lore**:\n> The Cailleach appears in Scottish and Irish Gaelic traditions as a powerful winter figure, though details vary between tales. On the Isle, she embodies the season’s harshest storms. Defeating her marks the final trial before the thaw."]])
    ),
];

export const worldBossEnemies: enemyInfo[] = [
    new enemyInfo("Rudgiroth", "Human", "the Derek", "M", true, {}, {}, {}, [], ["https://i.ibb.co/d0fBdfw4/Rudgiroth.jpg"], [], 100,
        new skillInfo(100, 70, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ ${enemy.name}`, { atkMultiplier: 1.1, magicDamage: true });
            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ ${enemy.name}`, { atkMultiplier: 1.1, magicDamage: true });
            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ ${enemy.name}`, { atkMultiplier: 1.1, magicDamage: true });
            eStats.shield += myStats.maxhp - myStats.hp;

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.wbdart = 0;
            eStats.reduceHealing ??= 0;
            matchStats.on("attack", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                if (caster === eStats) {
                    mybuff.hp.push(new buffInfo("+", -Math.floor(myStats.hp * 0.06), 2));
                    eStats.wbdart++;
                    if (eStats.wbdart % 10 === 0) {
                        dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ Empowered dart`, { atkMultiplier: 2, magicDamage: true });
                        eStats.reduceHealing += 0.01;
                    };
                };
            });

            return AbilityResponse.SUCCESS;
        }, [[" After every attack, leaves behind a dart, dealing **6%** of your current HP over **2** rounds.", " Every **10** darts are empowered, dealing **200%** damage and reduce your healing effectiveness by **1%**.", "**Active**: Deals **3** hits of **110%** damage before granting self a shield equal to your missing HP. (70 💧)"]])
    ),
    new enemyInfo("Staccato", "Human", "the Wit", "F", true, {}, {}, {}, [], ["https://i.ibb.co/tpgZ7Z50/staccato.jpg"], [], 101,
        new skillInfo(101, 90, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            myStats.mr -= Math.floor(myStats.mr * 0.3);
            mybuff.mr.push(new buffInfo("*", 0.7, 5));
            myStats.vulnerabilityDynamic += 0.02;
            notice.push(`\n✨ ${enemy.name} increases your damage taken!`);

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.wbactiondmg = 0;
            eStats.mdChance = 1;
            myStats.vulnerabilityDynamic ??= 1;

            matchStats.on("action", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                if (caster === myStats && eStats.wbactiondmg < 4) {
                    dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `🪄 ${enemy.name}`, { atkMultiplier: 0.3, magicDamage: true });
                    eStats.wbactiondmg++;
                };
            });

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                eStats.wbactiondmg = 0;
                if (matchStats.round % 3 === 0) {
                    eStats.md += Math.floor(eStats.md * 0.04);
                    ebuff.md.push(new buffInfo("*", 1.04, 9999));
                };

                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["You take **30%** damage whenever you make an action (Max: 4 times per round).", "Increases own MD by **4%** every **3** rounds. Always deals magical damage.", "**Active**: Reduces your MR by **30%** for **5** rounds, and permanently increases your damage taken by **2%** (90 💧)"]])
    ),
    new enemyInfo("Nighthollow", "Monster", "the Clinging", "NB", true, {}, {}, {}, [], ["https://i.ibb.co/Cpdd621S/nighthollow.jpg"], [], 102,
        new skillInfo(102, 60, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.deflectDamage += 0.15;
            eStats.deflectDamageCritMulti = 2;

            myStats.delayedBuffs.push(new delayedBuffs(matchStats.round + 3, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                eStats.deflectDamage -= 0.15;
                eStats.deflectDamageCritMulti = 1;

                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.cr = 1;
            eStats.def += Math.floor(eStats.def * 0.4);
            ebuff.cr.push(new buffInfo("=", 1, 9999));
            ebuff.def.push(new buffInfo("*", 1.4, 9999));
            eStats.deflectDamage ??= 0;
            eStats.deflectDamageCritMulti ??= 1;

            matchStats.on("crit", {
                maxUsage: 60,
                callback: ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                    if (target == eStats) {
                        eStats.atk += Math.floor(eStats.atk * 0.02);
                        ebuff.atk.push(new buffInfo("*", 1.02, 9999));
                        eStats.def -= Math.floor(eStats.def * 0.01);
                        ebuff.def.push(new buffInfo("*", 0.99, 9999));

                        return AbilityResponse.SUCCESS;
                    };
                }
            });

            return AbilityResponse.SUCCESS;
        }, [["Begins battles with **100%** critical rate and **+40%** DEF. Receiving a critical hit increases own ATK by **2%** but decreases own DEF by **1%**. (Max: 60 triggers)", "**Active**: For **3** rounds, deflects **15%** of incoming damage. This is *doubled* when the hit is critical. (60 💧)"]])
    ),
    new enemyInfo("The End", "Monster", "the Sillyfurby", "NB", true, {}, {}, {}, [], ["https://i.ibb.co/n8YrzR1H/The-End.jpg"], [], 103,
        new skillInfo(103, 100, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.wbdomain = true;
            myStats.delayedBuffs.push(new delayedBuffs(matchStats.round + 3, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                eStats.wbdomain = false;
                // Stun
                freeze(eStats, myStats, matchStats, { duration: 2, message: "stunned themselves" });

                return AbilityResponse.SUCCESS;
            }));

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.wbatkreceived = 0;
            eStats.damageReduction ??= 0;
            eStats.wbdomain = false;
            matchStats.on("attack", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                if (target === eStats) {
                    addHeal(eStats, myStats, eStats, ebuff, mybuff, matchStats, notice, ``, Math.floor(myStats.maxhp * 0.06 * (eStats.wbdomain ? 2 : 1)), {});
                    eStats.wbatkreceived++;
                    if (eStats.wbatkreceived % 5 === 0 && eStats.wbatkreceived <= 50) {
                        eStats.cr += 0.01;
                        ebuff.cr.push(new buffInfo("+", 0.01, 9999));
                        eStats.damageReduction += 0.01;
                    };
                };
            });

            return AbilityResponse.SUCCESS;
        }, [["Upon taking damage, recovers HP equal to **6%** of your max HP.", "Every **5** attacks received increases own critical rate and damage reduction by **1%** (Max: 50%)", "**Active**: Doubles healing from passive for **3** rounds, but is stunned for **1** round after this. (100 💧)"]])
    ),
    new enemyInfo("Fish of the Tides", "Tidal Fish", "the Heedcaller", "F", true, {}, {}, {}, [], ["https://i.ibb.co/JrCjX0H/deluvion.png"], [], 104,
        new skillInfo(104, 60, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.tidalMeter += 20;
            if (eStats.tidalMeter > 100) eStats.tidalMeter = 100;
            notice.push(`\n🌊 **${enemy.name}** raised tidal meter to **${eStats.tidalMeter}%**`);
            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.tidalMeter = 0;

            const tidalBuff = 0.7;
            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                if (eStats.tidalMeter > 50) {
                    eStats.atk += Math.floor(eStats.atk * tidalBuff);
                    eStats.md += Math.floor(eStats.md * tidalBuff);
                };

                if (eStats.tidalMeter >= 100) {
                    dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `🌊 **${enemy.name}** summoned a Tsunami! **${enemy.name}**`, 2.5);
                    eStats.tidalMeter = 0;
                };
                return AbilityResponse.SUCCESS;
            }, 9999));

            matchStats.on("attack", ({ trigger, caster, target, casterBuff, targetBuff, matchStats }) => {
                if (target === eStats) {
                    eStats.tidalMeter += 5;
                };
            });

            matchStats.on("miss", ({ trigger, caster, target, casterBuff, targetBuff, matchStats }) => {
                if (caster === eStats) {
                    eStats.tidalMeter -= 10;
                };
            });

            return AbilityResponse.SUCCESS;
        }, [["Raises `Tidal Meter` by **5%** whenever attacked, but loses **10%** of it whenever it misses. When it is **>50%**, she gains **+70%** ATK & DEF. At **100%**, she deals **250%** damage and resets the meter.", "**Active**: Raises `Tidal Meter` by **20%**. (60 💧`)"]])
    ),
    new enemyInfo("Luminous (alter)", "Solo Hunter", "the Undefined", "F", true, {}, {}, {}, [], ["https://i.ibb.co/0ybwwL9G/c.gif"], [], 105,
        new skillInfo(105, 50, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ Piercing into the heavens... **${enemy.name}**`, 2);
            if (Math.random() <= myStats.cr) {
                dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ Slamming unto this earth... **${enemy.name}**`, 4);
            };
            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            const crgain = Math.max((myStats.br + myStats.dodge), 0);
            eStats.cr += crgain;
            myStats.br = 0;
            myStats.dodge = 0;
            mybuff.br.push(new buffInfo("=", 0, 9999));
            mybuff.dodge.push(new buffInfo("=", 0, 9999));
            notice.push(`\n✨ **${enemy.name}** gained **${Math.floor(crgain * 100)}** critical rate!`);

            return AbilityResponse.SUCCESS;
        }, [["Converts the sum of your block rate and dodge rate into critical rate for herself at the start of battle.", "**Active**: Deals **200%** damage, and has a chance equal to critical chance to deal **400%** damage. (50 💧)"]])
    ),
    new enemyInfo("Dalus the Nightmare", "Twister", "the Phantom Dreamer", "M", true, {}, {}, {}, [], ["https://i.ibb.co/gMMb1KRk/c.gif"], [], 106,
        new skillInfo(106, 100, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            return AbilityResponse.FAILURE;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            // Lose mana for ATK boost
            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                // Gain 3% ATK for every 1 💧consumed
                const atkBuff = Math.floor(eStats.atk * eStats.sm * 0.03);
                eStats.atk += atkBuff;
                eStats.sm = 0;

                if (matchStats.round % 2 === 0) {
                    let dmg = Math.floor(myStats.maxhp * 0.2);
                    if (dmg > 0) dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:rosie:1408505520641409127> **Rosie**`, { overwriteDamage: dmg, dodge: false });
                };
                return AbilityResponse.SUCCESS;
            }, 9999));

            // Mana Regen boost
            eStats.mg += 20;
            ebuff.mg.push(new buffInfo("+", 20, 9999));

            return AbilityResponse.SUCCESS;
        }, [["Consumes all 💧 at the start of every round, before gaining **3%** ATK & MD for every **1** 💧 consumed at the start of every round.", "Increases mana regeneration by **20**", "Rosie: Deals **20%** of your max HP as undodgeable absolute DMG (Ignores DEF/MR) every **2** rounds"]])
    ),
    new enemyInfo("Mari the poisonbearer", "Destabilizer", "the Tainted Keeper", "F", true, {}, {}, {}, [], ["https://i.ibb.co/FqYC1xpk/c.gif"], [], 107,
        new skillInfo(107, 1000, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            return AbilityResponse.FAILURE;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                if (matchStats.round % 3 === 0) {
                    Object.keys(ebuff).forEach((stat) => {
                        ebuff[stat as keyof Buffs].forEach((buff) => {
                            // Adds own debuffs x1.5 to enemy
                            if (buff.isDebuff) {
                                const debuff = new buffInfo(buff.type, buff.val * 1.5, buff.last, buff.change, buff.ctype, buff.cap);
                                mybuff[stat as keyof Buffs].push(debuff);
                            };
                        });

                        // Remove debuffs
                        ebuff[stat as keyof Buffs] = ebuff[stat as keyof Buffs].filter((buff) => !buff.isDebuff);
                    });

                    // Makes a random potion (75% chance ot success)
                    const rp = Math.random();
                    switch (true) {
                        case (rp < 0.25): {
                            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ **${enemy.name}** cast their signature poison!`, { overwriteDamage: Math.floor(myStats.maxhp * 0.1), dodge: false });
                            break;
                        };
                        case (rp < 0.5): {
                            myStats.maxhp -= Math.floor(myStats.maxhp * 0.03);
                            if (myStats.hp > myStats.maxhp) myStats.hp = myStats.maxhp;
                            notice.push(`\n✨ **${enemy.name}** reduced your max HP by **3%**!`);
                            break;
                        };
                        case (rp < 0.75): {
                            let satk = Math.floor(myStats.atk * 0.25);
                            let smd = Math.floor(myStats.md * 0.25);
                            myStats.atk -= satk;
                            myStats.md -= smd;
                            eStats.atk += satk;
                            eStats.md += smd;
                            notice.push(`\n✨ **${enemy.name}** stole **25%** of your ATK & MD for this round!`);
                            break;
                        };
                        case (rp <= 1): {
                            notice.push(`\n✨ **${enemy.name}** decides not to make a potion.`);
                            break;
                        };
                    };
                };
                return AbilityResponse.SUCCESS;
            }, 9999));
            return AbilityResponse.SUCCESS;
        }, [["Every **3** rounds, removes all debuffs from itself and applies **1.5x** of them to you.", "Every **3** rounds, makes a random potion with a **75%** chance of success. If it succeeds, either reduces your max HP by **3%**, steals **25%** of your ATK & MD for this round, or deals **10%** of your max HP as undodgeable absolute damage.", "**Active**: Makes a random potion with a **75%** chance of success. If it fails, deals **10%** of your max HP as undodgeable damage. If it succeeds, either reduces your max HP by **3%**, or steals **25%** of your ATK & MD for this round. (100 💧)"]])
    ),
    new enemyInfo("Anti Spiral", "Alien", "the Cosmic", "NB", true, {}, {}, {}, [], ["https://i.ibb.co/5YGvbFG/c.png"], [], 108,
        new skillInfo(108, 100, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ **${enemy.name}**`, { ignoreShield: true, magicDamage: true, critChance: 0, defMultiplier: 0.7 });
            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ **${enemy.name}**`, { ignoreShield: true, magicDamage: true, critChance: 0, defMultiplier: 0.5 });
            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ **${enemy.name}**`, { ignoreShield: true, magicDamage: true, critChance: 0, defMultiplier: 0.3 });
            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ **${enemy.name}**`, { ignoreShield: true, magicDamage: true, critChance: 0, defMultiplier: 0.1 });
            // Note: defMultiplier already accounts for both DEF and MR.
            freeze(myStats, myStats, matchStats, { duration: 2, message: `is stunned by **${enemy.name}**` });

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.asatkcount = 0;
            eStats.damageReduction ??= 0;
            eStats.reduceHealing ??= 0;
            eStats.cd += 0.03;

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                if (matchStats.round <= 30) {
                    eStats.cd += 0.03 * matchStats.round;
                    if (matchStats.round === 30) ebuff.cd.push(new buffInfo("+", 0.9, 9999));
                } else { // Multiversal Labyrinth
                    myStats.unbuffable = true;
                    eStats.damageReduction += 0.5;
                    matchStats.on("attack", {
                        maxUsage: 40,
                        callback: ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                            if (target === eStats) {
                                eStats.asatkcount++;
                                if (eStats.asatkcount === 40) { // Exit Multiversal Labyrinth
                                    myStats.unbuffable = false;
                                    eStats.damageReduction -= 0.5;
                                    dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `💢 **${enemy.name}**'s Infinity Big Bang Storm`, { atkMultiplier: 4, ignoreShield: true, magicDamage: true, critChance: 0 });
                                    eStats.reduceHealing += 0.25;
                                };
                                return true;
                            };
                        },
                    });
                };

                return AbilityResponse.SUCCESS;
            }));

            return AbilityResponse.SUCCESS;
        }, [["-# Infinite Evolution\nDuring the first **30** rounds, gains **3%** critical damage every round.", "-# Multiversal Labyrinth | Infinity Big Bang Storm\nOn round **30** onwards, stops the processing of non-instant stat buffs on you, while taking **50%** less damage. After being hit **40** times, looses this effect and deals **400%** critical damage before cutting your healing effectiveness by **25%**.", "**Active**:\n-# Giga Drill Breaker\nDeals **4** hits of **100%** true damage, ignoring **30%**, **50%**, **70%** and **90%** of DEF & MR respectively. This also stuns you for **2** rounds (100 💧)"]])
    ),
    new enemyInfo("Hajun", "Hadou God", "the Infinite", "M", true, {}, {}, {}, [], ["https://i.ibb.co/ymqppHPk/hajun.jpg"], [], 109,
        new skillInfo(109, 100, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            // Sixth Law: Annihilation
            eStats.ignoreDefPercent += 0.2;
            eStats.ignoreMrPercent += 0.2;
            notice.push(`\n✨ **${enemy.name}** ignores **+20%** of your DEF/MR.`);
            if (eStats.ignoreDefPercent >= 1 || eStats.ignoreMrPercent >= 1) {
                eStats.ignoreDefPercent = 1;
                eStats.ignoreMrPercent = 1;

                // Locusts
                let dmg = Math.floor(myStats.maxhp * 0.3);
                dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ **${enemy.name}**'s locusts`, { overwriteDamage: dmg, dodge: false });
                mybuff.hp.push(new buffInfo("+", -Math.floor(dmg / 5), 5));
            };
            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.ignoreDefPercent ??= 0;
            eStats.ignoreMrPercent ??= 0;
            myStats.vulnerabilityDynamic ??= 1;

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                myStats.vulnerabilityDynamic += 0.02;

                return AbilityResponse.SUCCESS;
            }));

            return AbilityResponse.SUCCESS;
        }, [["-# Heaven Tumor\nYou take **+2%** damage after every passing round (stackable)", "**Active**:\n-# Sixth Law: Annihilation\nAttacks ignore **+20%** DEF/MR (Max: 100%). After reaching **100%**, instead summons a sea of Locusts, dealing **30%** of your max HP as undodgeable absolute damage, before inflicting a DoT of the equivalent over **5** rounds. (100 💧)"]])
    ),
    new enemyInfo("Dio Brando", "Vampire", "the Lord", "M", true, {}, {}, {}, [], ["https://i.ibb.co/ymqppHPk/hajun.jpg"], [], 109,
        new skillInfo(110, 100, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            // The World
            eStats.dbabilityUsed++;
            notice.push(`\n✨ **${enemy.name}** ZA WARUDOOO!`);
            // Time stops for 1 round, then he unleashes his follow-ups
            freeze(myStats, myStats, matchStats, {
                duration: 1,
                message: `is stunned by **${enemy.name}**`,
                onExpire: () => {
                    for (let i = 1; i <= Math.max(eStats.dbabilityUsed, 5); i++) {
                        eStats.atk += Math.floor(eStats.atk * 0.1);
                        eStats.md += Math.floor(eStats.md * 0.1);
                        dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ **${enemy.name}**`, { atkMultiplier: 1, magicDamage: true });
                    };
                },
            });

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.dbFollowup = 0;
            eStats.dbHitReceived = 0;
            eStats.dbabilityUsed = 0;
            matchStats.on("attack", ({ trigger, caster, target, casterBuff, targetBuff, matchStats }) => {
                if (caster === eStats) {
                    myStats.hp -= Math.floor(myStats.hp * 0.04);
                    if (Math.random() <= 0.6 && eStats.dbFollowup < 2) {
                        eStats.dbFollowup++;
                        dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ **${enemy.name}** followed up and`, { ignoreShield: true, magicDamage: true, critChance: 0, defMultiplier: 0.7 });
                    };
                };

                if (target === eStats) {
                    eStats.dbHitReceived++;
                    if (eStats.dbHitReceived % 8 === 0 && eStats.dbHitReceived <= 40) eStats.damageReduction += 0.03;
                };
            });

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                eStats.dbFollowup = 0;

                return AbilityResponse.SUCCESS;
            }));

            return AbilityResponse.SUCCESS;
        }, [["Every time Dio lands an attack, he has a **60%** chance to immediately follow up with an extra hit dealing **60%** damage (Max: 2 times per round).", "Every attack landed steals **4%** of the target’s current HP.", "Every **8** attacks received permanently increases damage reduction by **3%** (Max: 15%).", "**Active**: Stops time for **1** round (considered as freeze). After that round, for every time the active was used, gains **20%** ATK & MD for this round and deals**100%** damage (100 💧)"]])
    ),
    new enemyInfo("Testarossa", "Killer Lord", "the Primordial White", "M", true, {}, {}, {}, [], ["https://i.ibb.co/ymqppHPk/hajun.jpg"], [], 109,
        new skillInfo(111, 100, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            // Nihilistic End
            if (matchStats.round < 40) {
                dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ **${enemy.name}**`, { atkMultiplier: 1.5, magicDamage: true });
            } else {
                dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ **${enemy.name}**`, { atkMultiplier: 1.5 + ((matchStats.round - 40) * 0.2), magicDamage: true });
            };

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            myStats.deathCounter = 0;
            eStats.reduceHealing ??= 0;

            matchStats.on("ABILITY", ({ trigger, caster, target, casterBuff, targetBuff, matchStats }) => {
                if (caster === myStats) {
                    myStats.deathCounter++;
                    if (myStats.deathCounter % 3 === 0) myStats.isAbilityBlocked = true;
                    notice.push(`\n✨ **${enemy.name}** blocks your ability this round!`);
                    myStats.delayedBuffs.push(new delayedBuffs(matchStats.round + 1, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                        myStats.isAbilityBlocked = false;
                        return AbilityResponse.SUCCESS;
                    }));
                };
            });

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                if (matchStats.round >= 40) {
                    if (matchStats.round === 40) notice.push(`\n✨ **${enemy.name}**'s casts Nihilistic End!`);
                    eStats.reduceHealing += 0.04;
                    if (eStats.reduceHealing > 1) eStats.reduceHealing = 1;
                    eStats.mg += 1;
                    ebuff.mg.push(new buffInfo("+", 1, 9999));
                };

                return AbilityResponse.SUCCESS;
            }));

            return AbilityResponse.SUCCESS;
        }, [["Whenever you use an ability, applies **1** Death Counter (DC) to you. At **3** DC, you become Suppressed for **2** rounds, preventing you from using Active (:sparkles:). DC reset after triggering.", "On round **40**, casts Nihilistic End, whereby you receive **4%** less healing and the enemy regenerates **1** more mana for every round beyond **40**.", "**Active**: Deals **150%** magical damage, with an additional **20%** for every round past **40**. (100 :droplet:)"]])
    ),
];

export const nightmareMobs: enemyInfo[] = [
    new enemyInfo("Fish of the Tidal", "Tidal Fish", "the Tidecaller", "F", true, { hp: 30_000, atk: 10_000, md: 10_000, def: 1_000, mr: 1_000, mana: 160 }, {}, {}, [], ["https://i.ibb.co/3ywY2yX7/c.gif"], [], 25,
        new skillInfo(25, 80, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.tidalMeter += 50;
            notice.push(`\n✨ Heed my call! **${enemy.name}** raised Tidal Meter to **${eStats.tidalMeter}**`);
            if (eStats.tidalMeter > 70) {
                addHeal(eStats, myStats, eStats, ebuff, mybuff, matchStats, notice, ``, Math.floor((eStats.maxhp - eStats.hp) * 0.33), {});
            } else dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `🐟 **${enemy.name}** dived through! **${enemy.name}**`, 4);

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.tidalMeter = 0;
            eStats.reduceHealing = 0.4;

            const tidalBuff = 1.1;
            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                if (eStats.tidalMeter > 50) {
                    eStats.atk += Math.floor(eStats.atk * tidalBuff);
                    eStats.md += Math.floor(eStats.md * tidalBuff);
                } else {
                    eStats.def += Math.floor(eStats.def * tidalBuff);
                    eStats.mr += Math.floor(eStats.def * tidalBuff);
                };

                if (eStats.tidalMeter >= 100) {
                    dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `🌊 **${enemy.name}** summoned a Tsunami! **${enemy.name}**`, 2.5);
                    eStats.tidalMeter = 50;
                };
                return AbilityResponse.SUCCESS;
            }, 9999));

            matchStats.on("attack", ({ trigger, caster, target, casterBuff, targetBuff, matchStats }) => {
                if (target === myStats) {
                    eStats.tidalMeter += 25;
                };
            });

            matchStats.on("miss", ({ trigger, caster, target, casterBuff, targetBuff, matchStats }) => {
                if (caster === eStats) {
                    eStats.tidalMeter -= 10;
                };
            });

            return AbilityResponse.SUCCESS;
        }, [["Enters battle with **0** `Tidal Meter`, the player recovers **40%** less HP. After receiving an attack, increases `Tidal Meter` by **25**. After missing an attack, lowers `Tidal Meter` by **10**.", "When `Tidal Meter` is above **50**, the fish has **+110%** ATK/MD. Else, the fish has **+110%** DEF/MR", "At the start of every round, if `Tidal Meter` is at **100** or more, summons a Tsunami, dealing **250%** DMG to the player, before resetting `Tidal Meter` to **50**", "**Active**: Chants the tides, increasing `Tidal Meter` by **50**. If `Tidal Meter` is above **70**, additionally recovers **33%** missing HP. Else, dives through and deals **400%** DMG to the player (**80** <:mana:1047269152957661255>)"]])
    ),
    new enemyInfo("Mari the poisonbearer", "Destabilizer", "Tainted Keeper", "F", true, { hp: 35_000, atk: 10_000, md: 10_000, def: 660, mr: 660, mana: 180 }, {}, {}, [], ["https://i.ibb.co/FqYC1xpk/c.gif"], [], 26,
        new skillInfo(26, 90, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.mariPoison++;
            // Every 2 uses, boost ATK by 60% permanently
            if (eStats.mariPoison === 2) {
                eStats.atk += Math.floor(eStats.atk * 0.6);
                ebuff.atk.push(new buffInfo("+", Math.floor(eStats.atk * 0.6), 9999));
                eStats.mariPoison = 0;
            };
            // steals 20% of ATK, MD, DEF, MR
            const satk = Math.floor(myStats.atk * 0.2);
            const sdef = Math.floor(myStats.def * 0.2);
            const smd = Math.floor(myStats.md * 0.2);
            const smr = Math.floor(myStats.mr * 0.2);

            ebuff.atk.push(new buffInfo("+", satk, 4)); mybuff.atk.push(new buffInfo("+", -satk, 4));
            ebuff.def.push(new buffInfo("+", sdef, 4)); mybuff.def.push(new buffInfo("+", -sdef, 4));
            ebuff.md.push(new buffInfo("+", smd, 4)); mybuff.md.push(new buffInfo("+", -smd, 4));
            ebuff.mr.push(new buffInfo("+", smr, 4)); mybuff.mr.push(new buffInfo("+", -smr, 4));

            eStats.atk += satk; myStats.atk -= satk;
            eStats.def += sdef; myStats.def -= sdef;
            eStats.md += smd; myStats.md -= smd;
            eStats.mr += smr; myStats.mr -= smr;

            // 1x Weaken
            mybuff.hp.push(new buffInfo("+", -Math.floor(eStats.md * 0.6), 9999));
            notice.push(`\n**${enemy.name}** stole **20%** stats and weakened **${char.name}**.`);
            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.mariPoison = 0;

            // 4x Weaken (60% MD taken every round)
            mybuff.hp.push(new buffInfo("+", -Math.floor(eStats.md * 0.6), 9999));
            mybuff.hp.push(new buffInfo("+", -Math.floor(eStats.md * 0.6), 9999));
            mybuff.hp.push(new buffInfo("+", -Math.floor(eStats.md * 0.6), 9999));
            mybuff.hp.push(new buffInfo("+", -Math.floor(eStats.md * 0.6), 9999));

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                if (matchStats.round % 3 === 0) {
                    Object.keys(ebuff).forEach((stat) => {
                        ebuff[stat as keyof Buffs].forEach((buff) => {
                            // Adds own debuffs x1.5 to enemy
                            if (buff.isDebuff) {
                                const debuff = new buffInfo(buff.type, buff.val * 1.5, buff.last, buff.change, buff.ctype, buff.cap);
                                mybuff[stat as keyof Buffs].push(debuff);
                            };
                        });

                        // Remove debuffs
                        ebuff[stat as keyof Buffs] = ebuff[stat as keyof Buffs].filter((buff) => !buff.isDebuff);
                    });
                }
                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["Applies **4** `Weaken` (DoT) to the player at the start of the fight, each causing them to take **60%** MD every round.", "Transfers all debuffs on self to the player every **3** rounds with **50%** more effectiveness", "**Active**: Steals **20%** ATK, MD, DEF & MR from the player, then applies another `Weaken` to the player. After **2** uses, this will additionally boost ATK by **60%**. (**90** <:mana:1047269152957661255>)"]])
    ),
    new enemyInfo("Sand Golem", "Goliath of Dunes", "the Titan of Dust", "M", true, { hp: 50_000, atk: 10_000, md: 10_000, def: 660, mr: 660, mana: 160 }, {}, {}, [], ["https://i.ibb.co/rRfdJn0J/c.gif"], [], 27,
        new skillInfo(27, 80, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            // Remove player buffs
            Object.keys(mybuff).forEach((e) => mybuff[e as keyof Buffs] = []);
            eStats.dodge += 0.5;
            if (eStats.dodge > 1) eStats.dodge = 1;
            ebuff.dodge.push(new buffInfo("+", 0.5, 1));
            myStats.dodge -= 0.5;
            if (myStats.dodge < 0) myStats.dodge = 0;
            mybuff.dodge.push(new buffInfo("+", -0.5, 1));
            notice.push(`\n**${enemy.name}** removed all buffs from the player and stole **50%** dodge.`);

            // Increase castle hp pool if it exists
            if (eStats.golemCastle > 0) {
                const castleHeal = Math.floor(eStats.maxhp * 0.15);
                eStats.golemCastle += castleHeal;
                notice.push(`\n**${enemy.name}** boosted \`Castle\`'s HP by **${castleHeal}** `);
            };
            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.golemCastle = Math.floor(eStats.maxhp * 0.5);

            // If golemCastle active = Allieviate DMG & boost CR
            if (eStats.golemCastle > 0) {
                eStats.cr += 0.5;
                eStats.cd += 0.7;
                if (eStats.cr > 1) eStats.cr = 1;
            };

            // Redirect 80% of DMG when possible
            matchStats.on("attack", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                if (caster === myStats && eStats.golemCastle > 0) {
                    const dmgRedirect = Math.floor(options.dmg * 0.8);
                    if (dmgRedirect + target.hp > 0) {
                        eStats.hp += dmgRedirect;
                        if (eStats.hp > eStats.maxhp) eStats.hp = eStats.maxhp;
                        eStats.golemCastle -= dmgRedirect;
                        if (eStats.golemCastle < 0) eStats.golemCastle = 0;
                        notice.push(`\n**${enemy.name}**'s castle collapsed and is no longer effective.`);
                    }
                };
            });

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                if (eStats.golemCastle > 0) {
                    eStats.cr += 0.5;
                    eStats.cd += 0.7;
                    if (eStats.cr > 1) eStats.cr = 1;
                };
                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["At the start of the fight, builds a `Castle`, having **50%** of its max HP", "When `Castle` is active, has **+50%** critical rate and **+70%** critical damage. Additionally, **80%** of damage taken is redirected to `Castle`", "Once `Castle` runs out of HP, it will break down and no longer be effective", "**Active**: Removes buffs from the player, then steals **50%** dodge rate from the player, lasting for **1** round. If `Castle` is still effective, increases `Castle`'s HP by **15%** of its max HP. (**80** <:mana:1047269152957661255>)"]])
    ),
    new enemyInfo("Luminous (alter)", "Solo hunter", "the cursed", "F", true, { hp: 30_000, atk: 13_000, md: 13_000, def: 660, mr: 660, mana: 180 }, {}, {}, [], ["https://i.ibb.co/0ybwwL9G/c.gif"], [], 28,
        new skillInfo(28, 90, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            // Consume 15% of own missing HP from the player and deal 250% DMG
            const hpDMG = Math.floor((eStats.maxhp - eStats.hp) * 0.15);
            myStats.hp -= hpDMG;
            if (myStats.hp < 0) myStats.hp = 0;
            const dmg = (Math.random() < myStats.dodge) ? notice.push(`\n💨 **${char.name}** dodged the attack!`) : dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `🖤 Ego consumed **${hpDMG}** HP from the player. **${enemy.name}**`, 2.5);
            if (dmg) {
                myStats.def -= Math.floor(myStats.def * 0.33);
                myStats.mr -= Math.floor(myStats.mr * 0.33);
                mybuff.def.push(new buffInfo("+", -Math.floor(myStats.def * 0.33), 3));
                mybuff.mr.push(new buffInfo("+", -Math.floor(myStats.mr * 0.33), 3));
            };

            matchStats.blockAbilities = 3; // CD for 4 rounds
            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            // Starts with 100% dodge rate, decreases by 3% every round.
            eStats.dodge = 1;
            ebuff.dodge.push(new buffInfo("=", 1, 9999));
            eStats.atk += Math.floor(eStats.atk * 0.01 * Math.floor(eStats.dodge / 0.02));
            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                eStats.dodge = eStats.dodge - (0.03 * matchStats.round);
                if (eStats.dodge < 0) eStats.dodge = 0;
                eStats.atk += Math.floor(eStats.atk * 0.01 * Math.floor(eStats.dodge / 0.02));
                return AbilityResponse.SUCCESS;
            }, 9999));

            // Has -7% MR after suffering a magical hit
            matchStats.on("attack", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                if (caster === myStats && options.magicDamage) {
                    eStats.mr -= Math.floor(eStats.mr * 0.07);
                    ebuff.mr.push(new buffInfo("+", -Math.floor(eStats.mr * 0.07), 2));
                };
            });

            // If not at 100% CR, sacrifices 5% current HP to increase CR by 5%
            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                if (eStats.cr < 1) {
                    eStats.hp -= Math.floor(eStats.hp * 0.05);
                    eStats.cr += 0.05;
                    ebuff.cr.push(new buffInfo("+", 0.05, 9999));
                    if (eStats.cr > 1) eStats.cr = 1;
                };
                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["At the start of the battle, has **100%** dodge rate, which decreases by **3%** every round.", "Her ATK is increased by **1%** for every **2%** dodge rate", "After being hit by a magical attack, has **-7%** MR for **2** rounds", "When critical rate is not at **100%** at the start of a round, sacrifices **5%** current HP to increase critical rate by **5%** permanently", "**Active**: Consumes **15%** of missing HP from the player, then deals **250%** DMG to the player. If the hit connects, additionally decreases the player's DEF & MR by **33%** for **3** rounds. (**90** <:mana:1047269152957661255>, CD: 4)"]])
    ),
    new enemyInfo("Bubble Captain", "Commander of Froth", "the Foaming Shark", "M", true, { hp: 40_000, atk: 13_000, md: 13_000, def: 660, mr: 660, mana: 180 }, {}, {}, [], ["https://i.ibb.co/mF0nqTnV/c.gif"], [], 29,
        new skillInfo(29, 80, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            // Every 2 uses = set dodge to 0%
            eStats.bubbleUsedActive++;
            if (eStats.bubbleUsedActive % 2 === 0) myStats.dodge = 0;

            // Consumes all Bubble, before restoring 2% max HP and dealing 10% ATK for every consumed as one single damage instance
            const heal = Math.floor(eStats.maxhp * 0.02 * eStats.bubble), atkScale = Math.floor(eStats.atk * 0.05 * eStats.bubble);
            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `🫧 **${enemy.name}** consumed **${eStats.bubble}** ${eStats.bubble > 1 ? `bubbles` : `bubble`}. **${enemy.name}**`, atkScale);
            addHeal(eStats, myStats, eStats, ebuff, mybuff, matchStats, notice, ``, heal, {});
            eStats.bubble = 0;

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.bubble = 0;
            eStats.bubbleUsedActive = 0;
            // Increases CR/Heals + Deals 30% DMG whenever attacked
            matchStats.on("attack", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                if (target === eStats) {
                    if (eStats.cr < 1) {
                        eStats.cr += 0.1;
                        if (eStats.cr > 1) {
                            eStats.cr = 1;
                            notice.push(`\n⚠️ **${enemy.name}** has reached **100%** critical rate.`);
                        };
                    } else {
                        addHeal(eStats, myStats, eStats, ebuff, mybuff, matchStats, notice, ``, Math.floor((eStats.maxhp - eStats.hp) * 0.07), {});
                    };
                    dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `🫧 **${enemy.name}**`, { atkMultiplier: 0.3, dodge: false });
                } else if (caster === eStats && Math.random() < 0.33) {
                    // 33% chance to apply dot and gain bubble when attacking
                    mybuff.hp.push(new buffInfo("+", -Math.floor(eStats.atk * 0.15), 9999));
                    eStats.bubble += 4;
                };
            });

            return AbilityResponse.SUCCESS;
        }, [["After receiving an attack, increases critical rate by **10%** permanently and deals **30%** undodgeable DMG. If critical rate is already at **100%**, instead recovers **7%** missing HP..", "The captain's attacks have a **33%** chance to trap the player every round, causing them to take **15%** ATK as DoT for the rest of the fight, and grant the captain **4x** `Bubble`", "**Active**: Consumes all `Bubble`, before restoring **2%** max HP and dealing **5%** ATK for every consumed as one single damage instance. Every **2** uses, additionally summons crewmates to target the player, where player has **0%** dodge before bubbles are consumed (**80** <:mana:1047269152957661255>)"]])
    ),
    new enemyInfo("Dalus the Nightmare", "Twister", "Phantom Dreamer", "M", true, { hp: 25_000, atk: 12_000, md: 12_000, def: 660, mr: 660, mana: 180 }, {}, {}, [], ["https://i.ibb.co/gMMb1KRk/c.gif"], [], 30,
        new skillInfo(30, 1000, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            // Do nothing
            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            // Evades 1st lethal hit
            eStats.evadeDeathStrike = 1;
            eStats.evadeDeathChance = 1;

            // Burst shield gain and vulnerability upon first death evasion
            matchStats.on("deathEvade", {
                maxUsage: 1,
                callback: ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }) => {
                    if (target == eStats) {
                        const shgain = eStats.maxhp;
                        eStats.shield += eStats.maxhp;
                        eStats.maxhp = 1;
                        eStats.hp = 1;
                        if (!myStats.vulnerability || myStats.vulnerability < 1.5) myStats.vulnerability = 1.5;
                        // Deal 10% max HP as absolute undodgeable DMG, and cleanses debuffs every 2 rounds
                        notice.push(`\n<:dalusrose:1387007950601719908> The show must... go on. **${enemy.name}** gained a **${shgain}** HP shield`);
                        Object.keys(ebuff).forEach((stat) => {
                            ebuff[stat as keyof Buffs] = ebuff[stat as keyof Buffs].filter((buff) => !buff.isDebuff);
                        });
                        return AbilityResponse.SUCCESS;
                    };
                }
            });

            // Lose mana for ATK boost
            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                // Gain 2% ATK for every 1 💧consumed
                const atkBuff = Math.floor(eStats.atk * eStats.sm * 0.02);
                eStats.atk += atkBuff;
                eStats.sm = 0;

                if (matchStats.round % 2 === 0) {
                    let dmg = Math.floor(eStats.maxhp * 0.05);
                    dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:rosie:1408505520641409127> **Rosie**`, { overwriteDamage: dmg, dodge: false });
                };
                return AbilityResponse.SUCCESS;
            }, 9999));

            // Mana Regen boost
            eStats.mg += 30;
            ebuff.mg.push(new buffInfo("+", 30, 9999));

            // Reduce player's healing by 70%
            eStats.reduceHealing = 0.7;

            return AbilityResponse.SUCCESS;
        }, [["Evades the **1st** lethal hit, and immediately gains a shield with **100%** max HP, retreats Rosie, before setting his max HP to **1**. This also causes the player to panic and take **+50%** DMG from then on (only the highest effect takes place)", "Consumes all 💧 at the start of every round, before gaining **5%** ATK & MD for every **1** 💧 consumed at the start of every round.", "Increases mana regeneration by **30**", "Rosie: Deals **5%** max HP as undodgeable absolute DMG (Ignores DEF/MR) every **2** rounds", "The player receives **70%** less healing"]])
    ),
    new enemyInfo("Solarion", "The Radiant", "the Lightbringer", "F", true, { hp: 40_000, atk: 12_000, md: 12_000, def: 660, mr: 660, mana: 120 }, {}, {}, [], ["https://i.ibb.co/398QqbZT/c.gif"], [], 31,
        new skillInfo(31, 60, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            // 5% max HP DoT on player + 100% DMG
            mybuff.hp.push(new buffInfo("+", -Math.floor(myStats.maxhp * 0.05), 9999));
            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `☀️ **${enemy.name}**`, { atkMultiplier: 1, mdChance: 1 });

            if (eStats.heat > myStats.heat) {
                // More heat than player = Deal another 200% MD
                dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `☀️ **${enemy.name}**`, { atkMultiplier: 2, mdChance: 1 });
            } else {
                // Gain 3 Heat
                eStats.heat += 3;
            };
            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            myStats.heat ??= 0;
            eStats.heat ??= 0;

            // Upon entrance deal 300% MD and proc aftereffects
            const dmg = (Math.random() < myStats.dodge) ? notice.push(`\n💨 **${char.name}** dodged the attack!`) : dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `☀️ The blazing heat shines down... **${enemy.name}**`, 2);
            if (dmg) {
                eStats.md += Math.floor(eStats.md * 0.7);
                notice.push(`\n✨ ${enemy.name} gained **+70%** MD.`);
            } else {
                myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                    dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `☀️ **${enemy.name}**`, { atkMultiplier: 1.2, mdChance: 1 });
                    return AbilityResponse.SUCCESS;
                }, 9999));
            };

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                // Gain 1 heat every round
                eStats.heat++;
                if (eStats.heat > myStats.heat) {
                    // More heat than player = increase MD by 10% and deal 70% MD
                    eStats.md += Math.floor(eStats.md * 0.1);
                    ebuff.md.push(new buffInfo("+", Math.floor(eStats.md * 0.1), 9999));
                    dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `☀️ **${enemy.name}**`, { atkMultiplier: 0.7, mdChance: 1 });
                } else {
                    // Less heat than player = gain 40 💧 & deal 20% MD
                    eStats.sm += 40;
                    if (eStats.sm > eStats.mana) eStats.sm = eStats.mana;
                    dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `☀️ **${enemy.name}**`, { atkMultiplier: 0.2, mdChance: 1 });
                };
                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["Upon entering battle, deals **200%** MD to the user. If the attack is avoided, deals **120%** MD as an additional attack every round. Else, increases MD by **70%**", "Gains **1x** `Heat` every round. At the start of the round, if Solarion has more `Heat` than the player, increases MD by **10%** permanently and deals **70%** MD. Else, restores **40** 💧 and deals *20%** MD.", "**Active**: Inflicts a **5%** max HP DoT on the enemy, before dealing **100%** MD to the player. If she has more `Heat` than the player, deals another instance of **200%** MD. Else, restores **20%** max HP and gains **3x** `Heat`. (**60** <:mana:1047269152957661255>)"]])
    ),
    new enemyInfo("Victoria the Dragonslayer", "Bane of Wyvern", "the Endcaller", "F", true, { hp: 30_000, atk: 10_000, md: 10_000, def: 660, mr: 660, mana: 180 }, {}, {}, [], ["https://i.ibb.co/KjKmFqMh/c.gif"], [], 32,
        new skillInfo(32, 100, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            // Boost player's CR to 100%
            mybuff.cr.push(new buffInfo("=", 1, 1));
            notice.push(`\n🐲 **${char.name}** will have **100%** critical rate the next round.`);
            matchStats.blockAbilities = 3; // CD for 4 rounds
            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.vigor = false;
            eStats.empathy = false;
            eStats.counter ??= 0;

            matchStats.on("counter", ({ trigger, caster, target, casterBuff, targetBuff, matchStats }) => {
                eStats.vigor = true;
            });

            matchStats.on("noncrit", ({ trigger, caster, target, casterBuff, targetBuff, matchStats }) => {
                if (target === eStats) eStats.empathy = true;
            });

            matchStats.on("crit", ({ trigger, caster, target, casterBuff, targetBuff, matchStats }) => {
                if (target === eStats) eStats.counter += 1;
            });

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                if (eStats.vigor && eStats.empathy) {
                    // Have both = Lose 8% max HP and immediately gain 15 mana
                    eStats.hp -= Math.floor(eStats.maxhp * 0.08);
                    if (eStats.hp < 0) eStats.hp = 0;
                    eStats.sm += 15;
                    if (eStats.sm > eStats.mana) eStats.sm = eStats.mana;
                } else if (eStats.vigor) {
                    // Vigor = +80% ATK
                    eStats.atk += Math.floor(eStats.atk * 0.8);
                } else if (eStats.empathy) {
                    // Empathy = Restore 4% max HP
                    addHeal(eStats, myStats, eStats, ebuff, mybuff, matchStats, notice, ``, Math.floor(eStats.maxhp * 0.04), {});
                };
                eStats.vigor = false;
                eStats.empathy = false;
                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["Counters the next hit upon receiving a critical hit", "Gains `Vigor` when anyone counters. Gains `Empathy` when receiving a non-critical hit.", "At the start of the round, if she has `Vigor`, consumes it to boost ATK by **80%** for **1** round. If she has `Empathy`, consumes it to recover **4%** max HP. If she has both, loses **8%** max HP and gains **15** 💧", "**Active**: Increases the player's critical rate to **100%** for the next round (**100** <:mana:1047269152957661255>, CD: 4)"]])
    ),
    new enemyInfo("Anastasia", "Crimson Veil", "the Blood-drawer", "F", true, { hp: 40_000, atk: 10_000, md: 10_000, def: 660, mr: 660, mana: 260 }, {}, {}, [], ["https://i.ibb.co/F4kDqRvR/c.gif"], [], 33,
        new skillInfo(33, 130, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            // Deal 10% of max HP as true dmg to the player
            const dmg = (eStats.def + eStats.mr < 100000) ? Math.floor((eStats.maxhp - eStats.hp) * 0.1) : 0;
            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ ${enemy.name}`, { overwriteDamage: dmg });
            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.anastasiaCleanse = false;
            if (char.gender === "M") {
                // If character is male = Loses 50% max HP upon entering battle
                myStats.hp -= Math.floor(myStats.maxhp * 0.5);
                if (myStats.hp < 0) myStats.hp = 0;

                // Own dodge rate +35%
                eStats.dodge += 0.35;
                if (eStats.dodge > 1) eStats.dodge = 1;
                ebuff.dodge.push(new buffInfo("+", 0.35, 9999));
            };

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                if (matchStats.round % 5 === 0) {
                    eStats.negateHeal = 1;
                    myStats.delayedBuffs.push(new delayedBuffs(matchStats.round + 1, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                        eStats.negateHeal = 0;
                        return AbilityResponse.SUCCESS;
                    }));

                    if (myStats.hp / myStats.maxhp > 0.6) {
                        // Under 60% HP = Charmed
                        if (myStats.vulnerability < 2) myStats.vulnerability = 2;
                        freeze(myStats, myStats, matchStats, {
                            duration: 1,
                            onExpire: (t) => { t.vulnerability = 1; },
                        });
                        notice.push(`\n✨ **${char.name}** was charmed for **1** round!`);
                    } else {
                        // Else: +200% ATK
                        eStats.atk *= 2;
                    };
                    // Takes 5% of her ATK as true absolute dmg
                    myStats.hp -= Math.floor(eStats.atk * 0.05);
                    if (myStats.hp < 1) myStats.hp = 1;

                    // If the player has more than 100 mana: Mana Disorder
                    if (myStats.sm >= 100) {
                        // Steal all mana ; Heal 15% max HP ; +25% ATK for 3 rounds ; Player cannot regen mana for 2 rounds
                        eStats.sm += myStats.sm;
                        if (eStats.sm > eStats.mana) eStats.sm = eStats.mana;
                        myStats.sm = 0;
                        addHeal(eStats, eStats, eStats, mybuff, ebuff, matchStats, notice, ``, Math.floor(eStats.maxhp * 0.15), {});
                        eStats.atk *= 1.25;
                        ebuff.atk.push(new buffInfo("*", 1.5, 3));
                        myStats.mg = 0;
                        mybuff.mg.push(new buffInfo("=", 0, 2));
                        notice.push(`\n⁉️ Anastasia put forth the disorder of mana`);
                    };

                    // If below 25% HP the first time
                    if ((eStats.hp / eStats.maxhp) < 0.25 && !eStats.anastasiaCleanse) {
                        eStats.anastasiaCleanse = true;
                        Object.keys(ebuff).forEach((stat) => {
                            ebuff[stat as keyof Buffs] = ebuff[stat as keyof Buffs].filter((buff) => !buff.isDebuff);
                            eStats.sm += 130;
                            if (eStats.sm > eStats.mana) eStats.sm = eStats.mana;
                            eStats.dodge += 0.2;
                            if (eStats.dodge > 1) eStats.dodge = 1;
                            ebuff.dodge.push(new buffInfo("+", 0.2, 9999));
                        });
                        notice.push(`\n🌑 Anastasia usurped upon the moon and found renewed power`);
                    };
                };
                return AbilityResponse.SUCCESS;
            }, 9999));

            // Immortality mechanic: Player must have 0 mana when she dies
            eStats.evadeDeathStrike ??= 0;
            eStats.evadeDeathChance ??= 0;
            eStats.evadeDeathChance += 99999;
            eStats.evadeDeathStrike += 99999;

            matchStats.on("deathEvade", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }: any) => {
                if (target === eStats) {
                    if (caster.sm > 0) {
                        addHeal(eStats, eStats, eStats, mybuff, ebuff, matchStats, notice, ``, Math.floor(eStats.maxhp * 0.3), {});
                        eStats.atk *= 0.33;
                        ebuff.atk.push(new buffInfo("*", 1.33, 9999));
                        eStats.dodge += 0.1;
                        if (eStats.dodge > 1) eStats.dodge = 1;
                        ebuff.dodge.push(new buffInfo("+", 0.1, 9999));
                        notice.push(`\n🩸 A lovely attempt. Now… my turn.`);
                    } else {
                        notice.push(`\n✨ So you did give everything... What a courageous fool.`);
                        eStats.hp = 0;
                    };
                };
            });
            return AbilityResponse.SUCCESS;
        }, [["If your character is male: The player loses **50%** max HP upon entering battle, she will have **+35%** dodge rate", "Every **5** rounds: She negates healing for **1** round. Then, if your HP is above **60%**, you become `Charmed` for **1** round (Cannot act this round and will take doubled the damage). Else she will have **+100%** ATK that round.", "The player takes **5%** of her ATK as unamplified unavoidable absolute damage (bypasses DEF/MR) every round (cannot be cleansed, considered a passive damage instance)", "Mana Disorder (:interrobang:) is triggered at the start of the round if your Mana reaches **100** or more. She steals all of the player's mana, recovers **15%** of Max HP, and gains **+50%** ATK/MD for **3** rounds. The player also cannot generate mana for **2** rounds", "When falling below **25%** HP at the start of the round for the first time: She cleanses all debuffs, recovers **130** :droplet:, and gains **+20%** dodge rate permanently", "**Immortality Mechanic (:skull_crossbones:)** – [Crimson Rite]: Anastasia’s will successfully *evade all lethal strikes*, unless the player has **0** :droplet: when she evades. Whenever she successfully evades, she restores **30%** Max HP and gains permanent: **+33%** ATK, **+10%** dodge rate", "**Active**: Deals **10%** Max HP as True Damage (**130** <:mana:1047269152957661255>)"]])
    ),
    new enemyInfo("Espathera", "Shifting Shadows", "Overtaker", "F", true, { hp: 35_000, atk: 10_000, md: 10_000, def: 660, mr: 660, mana: 160 }, {}, {}, [], ["https://i.ibb.co/m502tNJ2/c.gif"], [], 34,
        new skillInfo(34, 80, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            // Increase ATK & MD by 3% for every PIERCE, then gains 2 PIERCE
            const atkBuff = Math.floor(eStats.atk * 0.03 * eStats.espatheraPierce);
            const mdBuff = Math.floor(eStats.md * 0.03 * eStats.espatheraPierce);
            eStats.atk += atkBuff;
            eStats.md += mdBuff;
            ebuff.atk.push(new buffInfo("+", atkBuff, 9999));
            ebuff.md.push(new buffInfo("+", mdBuff, 9999));
            notice.push(`\n✨ **${enemy.name}** gained ATK, MD and pierce`);
            // If player's HP is below 15% = Execute
            if (myStats.hp / myStats.maxhp < 0.15) myStats.hp = 0;
            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.espatheraPierce = 0;
            mybuff.hp.push(new buffInfo("+", -Math.floor(myStats.hp * 0.08), 9999));

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                if (matchStats.round % 4 === 0) {
                    // Every 4 rounds: Deal 15% true DMG for every PIERCE
                    dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `✨ Lances materialized behind your back... **${enemy.name}**`, { atkMultiplier: 0.15 * eStats.espatheraPierce, ignoreShield: true, dodge: false, block: false });
                };
                return AbilityResponse.SUCCESS;
            }, 9999));

            matchStats.on("ABILITY", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }: any) => {
                if (caster === myStats) {
                    mybuff.hp.push(new buffInfo("+", -Math.floor(myStats.hp * 0.05), 2));
                    eStats.atk *= 0.67;
                    eStats.md *= 0.67;
                    ebuff.atk.push(new buffInfo("*", 0.67, 2));
                    ebuff.md.push(new buffInfo("*", 0.67, 2));
                };
            });

            matchStats.on("ATK", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }: any) => {
                // Drain 8%/16% max HP after every player's ATK
                if (caster === myStats) {
                    const drain = (myStats.maxhp * 0.08 * matchStats.round > 15 ? 2 : 1);
                    eStats.hp += drain;
                    if (eStats.hp > eStats.maxhp) eStats.hp = eStats.maxhp;
                    myStats.hp -= drain;
                    if (myStats.hp < 0) myStats.hp = 0;
                };
            });

            matchStats.on("attack", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }: any) => {
                eStats.espatheraPierce++;
            });
            return AbilityResponse.SUCCESS;
        }, [["Upon entering battle, inflicts a **5%** current HP DoT on the player", "After the player uses :sparkles:, inflicts another **5%** current HP DoT on the player for **2** rounds, but reduces own ATK & MD by **33%** for **2** rounds", "After the player uses ATK, drains **8%** max HP from the player. After **15** rounds, drains **16%** max HP instead.", "Any hit by the player/herself grants self **1x** `Pierce`", "Every **4** rounds, she deals **15%** true DMG for every `Pierce` (does not reset stacks) the next round", "**Active**: Increases ATK & MD by **3%** for every `Pierce` permanently, then gains **2** `Pierce`. If the player's HP is below **15%**, instantly eliminates them (**80** <:mana:1047269152957661255>)"]])
    ),
    new enemyInfo("Icecream", "Scream Gatherer", "100% unnatural", "F", true, { hp: 30_000, atk: 10_000, md: 10_000, def: 660, mr: 660, mana: 300 }, {}, {}, [], ["https://i.ibb.co/qFDkkQY9/c.gif"], [], 35,
        new skillInfo(35, 200, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            // Release toppings to the player
            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `🍦 ${enemy.name} released all their toppings. **${enemy.name}**`, { overwriteDamage: Math.floor(eStats.toppings), ignoreShield: true, dodge: false });

            if (eStats.icecreamField === 1) { // Switch battlefield
                eStats.icecreamField = 2;
                notice.push(`\n🍦 The battlefield is now __Iscream__`);
            } else {
                // Sets ATK & MD to 0 for 2 rounds
                myStats.atk = 0;
                myStats.md = 0;
                mybuff.atk.push(new buffInfo("=", 0, 2));
                mybuff.md.push(new buffInfo("=", 0, 2));
            };

            eStats.toppings = 0; // Reset toppings
            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.icecreamField = 2; // 1 = Reality ; 2 = Iscream
            eStats.atkCount = 0;
            eStats.toppings = 0;

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                if (eStats.icecreamField === 1) {
                    // Reality
                    myStats.atk += Math.floor(myStats.atk * 0.3);
                    myStats.md += Math.floor(myStats.md * 0.3);
                    eStats.atk += Math.floor(eStats.atk * 0.3);
                    eStats.md += Math.floor(eStats.md * 0.3);
                } else {
                    // Iscream
                    dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `**${enemy.name}**`, { atkMultiplier: 1 });
                };
                return AbilityResponse.SUCCESS;
            }, 9999));

            matchStats.on("ATK", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }: any) => {
                // Inflict Strawberry / Chocolate / Vanilla
                if (caster === eStats) {
                    let n = Math.floor(Math.random() * 3);
                    switch (n) {
                        case 0:
                            // Strawberry
                            let hpLoss = Math.floor(myStats.hp * 0.1);
                            myStats.hp -= hpLoss;
                            notice.push(`\n🍓 **${char.name}** lost **${hpLoss}** HP`);
                            break;
                        case 1:
                            // Chocolate
                            let manaLoss = Math.min(myStats.sm, 10);
                            myStats.sm -= manaLoss;
                            notice.push(`\n🍫 **${char.name}** lost **${manaLoss}** 💧`);
                            break;
                        case 2:
                            // Vanilla
                            myStats.maxhp -= Math.floor(myStats.maxhp * 0.03);
                            notice.push(`\n🥛 **${char.name}** lost **3%** max HP permanently`);
                            break;
                        default:
                            // Strawberry
                            let hpLoss2 = Math.floor(myStats.hp * 0.1);
                            myStats.hp -= hpLoss2;
                            notice.push(`\n🍓 **${char.name}** lost **${hpLoss2}** HP`);
                            break;
                    };
                };
            });

            matchStats.on("attack", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }: any) => {
                eStats.atkCount++;
                if (eStats.icecreamField === 2 && target === eStats) {
                    if (eStats.hp > 0) addHeal(eStats, eStats, eStats, mybuff, ebuff, matchStats, notice, ``, Math.floor(options.damage * 1.5), {});
                };
                if (eStats.atkCount % 5 === 0) {
                    if (eStats.icecreamField === 1) {
                        // If in Reality = Switch to Iscream
                        eStats.icecreamField = 2;
                        notice.push(`\n🍦 The battlefield is now __Iscream__`);
                    } else {
                        // If in Iscream = Swap to Reality
                        eStats.icecreamField = 1;
                        notice.push(`\n✨ The battlefield is now __Reality__`);
                    };
                };

                if (target === eStats) eStats.toppings += options.damage;
            });
            return AbilityResponse.SUCCESS;
        }, [["The battlefield is split into [Reality] and [Iscream]. The player starts off in [Iscream]. The battlefield switches every **5** attacks on-field. Damage taken by Icecream is recorded as `Toppings`.", "[Reality] : Both the player and Icecream has **+30%** ATK & MD.", "[Iscream] : The player takes **100%** DMG every round as an active damage instance. All non-lethal damage dealt on Icecream will be recovered with **+50%** efficiency.", "Icecream's attacks additionally inflict `Strawberry`, `Chocolate` or `Vanilla` on the player as an instant effect. (`Strawberry` : Lose **10%** current HP. `Chocolate` : Loses **10** :droplet: . `Vanilla` : Lower max HP by **3%**)", "**Active**: If there are any `Toppings`, releases them to the player as undodgeable true damage. Then, resets `Toppings` and switches battlefield to [Iscream] and records damage taken as `Toppings`. (**200** <:mana:1047269152957661255>)", "If the battlefield was already [Iscream], screams at the player, causing them to have **0** ATK & MD for **2** rounds"]])
    ),
    new enemyInfo("Juliette Mirage", "Twilight", "the Abyssal Starfall", "F", true, { hp: 60_000, atk: 12_000, md: 12_000, def: 660, mr: 660, mana: 180 }, {}, {}, [], ["https://i.ibb.co/Cpnn5z7w/c.gif"], [], 36,
        new skillInfo(36, 200, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            if (eStats.julietteState === 1) { // Mermaid of Lament
                eStats.reflectDamage += 0.15;
                eStats.dodge += 0.35;
                if (eStats.dodge > 1) eStats.dodge = 1;
                ebuff.dodge.push(new buffInfo("+", 0.35, 3));
                eStats.selfhealChance.push(1);
                eStats.selfheal.push(0.25);
                notice.push(`\n🌊 ${enemy.name} entered her Mermaid Form for **3** rounds`);

                myStats.delayedBuffs.push(new delayedBuffs(matchStats.round + 3, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                    eStats.reflectDamage -= 0.15;
                    eStats.selfhealChance.pop();
                    eStats.selfheal.pop();
                    return AbilityResponse.SUCCESS;
                }));
            } else {
                // Twilight Juliette

                matchStats.blockAbilities = 9; // Cooldown of 10 rounds

                // Steals 28% of ATK, MD, DEF, MR
                const satk = Math.floor(myStats.atk * 0.28);
                const sdef = Math.floor(myStats.def * 0.28);
                const smd = Math.floor(myStats.md * 0.28);
                const smr = Math.floor(myStats.mr * 0.28);

                ebuff.atk.push(new buffInfo("+", satk, 3)); mybuff.atk.push(new buffInfo("+", -satk, 3));
                ebuff.def.push(new buffInfo("+", sdef, 3)); mybuff.def.push(new buffInfo("+", -sdef, 3));
                ebuff.md.push(new buffInfo("+", smd, 3)); mybuff.md.push(new buffInfo("+", -smd, 3));
                ebuff.mr.push(new buffInfo("+", smr, 3)); mybuff.mr.push(new buffInfo("+", -smr, 3));

                eStats.atk += satk; myStats.atk -= satk;
                eStats.def += sdef; myStats.def -= sdef;
                eStats.md += smd; myStats.md -= smd;
                eStats.mr += smr; myStats.mr -= smr;
                notice.push(`\n🌠 ${enemy.name} used Starfall Reversal and stole **28%** ATK, MD, DEF and MR from ${char.name} for **3** rounds`);

                // Lower healing
                eStats.reduceHealing += 0.5;
                myStats.delayedBuffs.push(new delayedBuffs(matchStats.round + 3, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                    eStats.reduceHealing -= 0.5;
                    return AbilityResponse.SUCCESS;
                }));

                // Wisp dmg
                if (eStats.wisp >= 2) dealDamage(eStats, myStats, ebuff, mybuff, matchStats, notice, `🌠 ${enemy.name}`, { overwriteDamage: (eStats.maxhp - eStats.hp) * 0.33, magicDamage: true, dodge: false });
            };

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.julietteState = 1; // 1 = Mermaid of Lament ; 2 = Twilight Juliette
            eStats.oceanLament = 0;
            eStats.roundCount = 0; // Every 3 rounds AFTER changing into Twilight Juliette
            eStats.wisp = 0; // How many wisps does she have?

            eStats.maxhp += Math.floor(eStats.maxhp * 0.2);
            eStats.def += 200;
            eStats.mr += 200;
            ebuff.def.push(new buffInfo("+", 200, 9999));
            ebuff.mr.push(new buffInfo("+", 200, 9999));
            mybuff.mg.push(new buffInfo("+", -5, 9999));
            eStats.counter ??= 0;
            eStats.rev = 1;
            eStats.revhp = 1;
            eStats.maxRevivals = 1;
            eStats.revivedTotal = 0;
            eStats.reflectDamage ??= 0;
            eStats.reduceHealing ??= 0;

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                if (eStats.julietteState === 1) {
                    // Mermaid of Lament
                    if (Math.random() < 0.33) eStats.counter++; // 33% chance to counter the next hit
                    if (matchStats.round % 5 === 0) dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `🌊 **${enemy.name}** released the fury of the Ocean! **${enemy.name}**`, { atkMultiplier: 0.5 * eStats.oceanLament, selfheal: true, selfhealAmount: 0.15, selfhealChance: 1 });
                } else {
                    // Twilight Juliette
                    eStats.roundCount++;
                    if (eStats.roundCount % 3 === 0 && eStats.wisp < 4) {
                        eStats.wisp++;
                        let n = Math.floor(Math.random() * 4);
                        switch (n) {
                            case 0:
                                // Ursae
                                eStats.putDamageOnHold ??= 0;
                                eStats.putDamageOnHold += 0.18;
                                notice.push(`\n✨ **${enemy.name}** summoned __Ursae Majoris__`);
                                break;
                            case 1:
                                // Draconis
                                myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                                    if (Math.random() < 0.1) eStats.counter++;
                                    return AbilityResponse.SUCCESS;
                                }, 9999));
                                matchStats.on("counter", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }: any) => {
                                    if (target === eStats) {
                                        eStats.cr += 0.03;
                                        if (eStats.cr > 1) eStats.cr = 1;
                                        ebuff.cr.push(new buffInfo("+", 0.03, 9999));
                                    };
                                });
                                notice.push(`\n✨ **${enemy.name}** summoned __Draconis__`);
                                break;
                            case 2:
                                // Phoenicis
                                eStats.mr += 200;
                                ebuff.mr.push(new buffInfo("+", 200, 9999));
                                myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                                    // Cleanse debuffs
                                    Object.keys(ebuff).forEach((stat) => {
                                        ebuff[stat as keyof Buffs] = ebuff[stat as keyof Buffs].filter((buff) => !buff.isDebuff);
                                    });
                                    return AbilityResponse.SUCCESS;
                                }, 9999));
                                notice.push(`\n✨ **${enemy.name}** summoned __Phoenicis__`);
                                break;
                            case 3:
                                // Andromedae
                                eStats.br += 0.13;
                                if (eStats.br > 1) eStats.br = 1;
                                ebuff.br.push(new buffInfo("+", 0.13, 9999));
                                myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                                    // Passive block
                                    eStats.usedBlockRound = matchStats.round;
                                    return AbilityResponse.SUCCESS;
                                }, 9999));
                                matchStats.on("block", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }: any) => {
                                    if (target === eStats) {
                                        eStats.cd += 0.08;
                                        ebuff.cd.push(new buffInfo("+", 0.08, 9999));
                                    };
                                });
                                notice.push(`\n✨ **${enemy.name}** summoned __Andromedae__`);
                                break;
                            default:
                                break;
                        };
                    };

                    if (eStats.hp / eStats.maxhp <= 0.08) { // Final Sacrifice
                        dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `🌠 ${enemy.name} weaved the stars. **${enemy.name}**`, { overwriteDamage: Math.floor(myStats.maxhp * 0.2), ignoreShield: true, dodge: false });
                        if (myStats.hp > 0) eStats.hp = 0;
                    };
                };
                return AbilityResponse.SUCCESS;
            }, 9999));

            matchStats.on("revival", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }: any) => {
                // Phase change
                if (target === eStats) {
                    // Deal 20% of player's max HP as undodgeable true DMG
                    dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `🌠 ${enemy.name} weaved the stars. **${enemy.name}**`, { overwriteDamage: Math.floor(myStats.maxhp * 0.2), ignoreShield: true, dodge: false });

                    // Cleanse debuffs
                    Object.keys(ebuff).forEach((stat) => {
                        ebuff[stat as keyof Buffs] = ebuff[stat as keyof Buffs].filter((buff) => !buff.isDebuff);
                    });

                    // Enter Phase 2: Twilight Juliette
                    eStats.julietteState = 2;
                    eStats.reduceHealing = 0.7;
                };
            });

            matchStats.on("counter", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }: any) => {
                if (target === eStats && eStats.julietteState === 1) {
                    eStats.oceanLament++;
                };
            });

            matchStats.on("attack", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }: any) => {
                if (target === eStats && eStats.julietteState === 2 && eStats.hp / eStats.maxhp <= 0.08) {
                    // Final Sacrifice
                    dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `🌠 ${enemy.name} weaved the stars. **${enemy.name}**`, { overwriteDamage: Math.floor(myStats.maxhp * 0.2), ignoreShield: true, dodge: false });
                    if (myStats.hp > 0) eStats.hp = 0;
                };
            });
            return AbilityResponse.SUCCESS;
        }, [["Juliette has **2** phases -- Mermaid of Lament & Twilight Juliette\n__Phase 1 - Mermaid of Lament__:", "Gains **+20%** Max HP, **+200** DEF/MR, lasting permanently", "Player regenerates **-5** 💧 permanently", "**33%** chance to counter the next hit at the start of every round. Each counter grants **1x** `Ocean’s Lament`", "Every **5** Rounds – Deals **50%** DMG for every `Ocean’s Lament`, and heals for **15%** of total damage dealt", "Upon death, deals **20%** of the player's max HP as undodgeable true Damage, before purging all debuffs, restoring all HP and entering __Phase 2__", "**Active**: Transforms into Mermaid Form for **3** rounds, where she has **+35%** dodge, **25%** lifesteal, and reflects **15%** damage (**200** <:mana:1047269152957661255>)\n\n__Phase 2 – Twilight Juliette__:\nGains a random Celestial Wisp every **3** rounds (Up to **4**):", "`Ursae Majoris` – Reduces all damage taken by **18%**\n- `Draconis` – **10%** counter chance; counters raise crit rate by **3%**\n- `Phoenicis` – **+200** MR, immune to HP debuffs\n- `Andromedae` – **+13%** passive block chance. A successful block increases critical damage by **8%**", "The player receives **70%** less healing", "After receiving an attack, or at the start of the round, if she has less than **8%** max HP, she sacrifices herself, dealing **20%** of the player's max HP as undodgeable true damage. If the player survives, she dies.", "**Active**: Steals **28%** ATK, MD, DEF, MR for **3** rounds, and lowers the player's healing by **50%** for **3** rounds. If **2** or more wisps are active: deals bonus damage based on **33%** of missing HP (**200** <:mana:1047269152957661255> , CD: 10 rounds)"]])
    ),
];

// Retired for the Christmas (2026) event — keep the definitions available for future events.
const legacyPhantasmagoriaBosses: enemyInfo[] = [

    new enemyInfo("Feyra", "Phantom", "the Monolith's Guard", "F", true, { mana: 1000, mg: 30 }, {}, {}, [], ["https://i.ibb.co/35LSQJRZ/Feyra.png"], [], 0,
        new skillInfo(0, 300, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            // Feyra
            if (eStats.abilityUsed >= 4) {
                // Finale
                myStats.dodge -= 0.1;
                mybuff.dodge.push(new buffInfo("+", -0.1, 9999));
                myStats.delayedBuffs.push(new delayedBuffs(matchStats.round + 2, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                    // Uses Finale the round after the next round
                    let level = Math.min(Math.floor(eStats.finaleCount / 10), 6);
                    let atkBuff = Math.min(0.15 * (eStats.phase - 1), 8);
                    dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<a:phanABILITY:1511752352942657626> **${enemy.name}**'s finale`, { atkMultiplier: atkBuff, magicDamage: true, combodmg: true, selfdmg: true, selfheal: true, canCounter: false });
                    eStats.counter++;
                    eStats.finaleCount++;
                    if (level === 6) {
                        eStats.sm += 50;
                        myStats.vulnerabilityDynamic += 0.01;
                    };
                    return AbilityResponse.SUCCESS;
                }));
                notice.push(`\n<a:info:1514630864594665524> **${enemy.name}** is about to unleash her Finale!`);

            } else if (eStats.abilityUsed < eStats.maxActs) {
                eStats.abilityUsed++;
                eStats.applyAct(eStats.abilityUsed);
            };
            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.phase = 1;
            eStats.maxphase = 201;
            eStats.abilityUsed = 0;
            eStats.maxActs = 4;
            eStats.finaleCount = 0;
            eStats.counter ??= 0;
            eStats.replaceButton = {};
            //eStats.thrill ??= 0;
            eStats.damageReduction ??= 0;
            //myStats.lastCountered ??= -2;
            eStats.feyraHits ??= 0;
            eStats.vulnerabilityDynamic ??= 1;
            myStats.vulnerabilityDynamic ??= 1;
            let flairProgress = 0;
            const flair = [
                `The Liminal Descent? It was never her fault.`,
                `She didn’t wish to leave the Phantasm -- the entry to the descent untended.`,
                `She was to be sleepless, in front of a “gate”, that kept the nameless spiral away.`,
                `Humans continue to be confused, and wander into danger in the spirit of adventurism.`,
                `Guarding the gate was her ~~job~~ unending sentence.`,
                `Even time pities her stillness amidst the wear and tear.`,
                `Rust climbs her body, chaining her to the very gates that shall not be passed.`,
                `Yet a charm from the descent steals her gaze.`,
                `“Does the loneliness not sting?”`,
                `“Is this truly necessary?”`,
                `“They are to meet their fated doom of age regardless, why stand for them?”`,
                `“Do you even remember the vows of your Lord?”`,
                `She resists the tears that stream--  or maybe she simply couldn’t cry...`,
                `Her muscles have long been stiff, and her eyes were calcified.`,
                `Only then did she decide to move- paving way for the the Liminal Descent to initiate their hunt.`,
                `The monolith has moved, and the apex predator has finally awakened.`
            ];

            notice.push(`\n<a:phanABILITY:1511752352942657626> **${enemy.name}** enters Act (I)`);

            eStats.replaceButton.atk = {
                "run": async (eStats, eStatsFixed, myStats, ebuff, mybuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                    dealDamage(eStats, myStats, ebuff, mybuff, matchStats, notice, `<a:phanATK:1512108126109827172> **${enemy.name}**`, { atkMultiplier: 1.2, magicDamage: true, combodmg: true, selfdmg: true, selfheal: true, normalATK: true });

                    return AbilityResponse.SUCCESS;
                }
            };

            eStats.applyAct = (num: number) => {
                switch (num) {
                    case 1: {
                        eStats.damageReduction += 0.15;
                        // matchStats.on("crit", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }: any) => {
                        //     if (caster === eStats && options.normalATK) eStats.thrill += 3;
                        // });
                        // matchStats.on("noncrit", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }: any) => {
                        //     if (caster === eStats && options.normalATK) eStats.thrill += 1;
                        // });
                        notice.push(`\n<a:phanABILITY:1511752352942657626> **${enemy.name}** moves to Act (II)`);
                        break;
                    };
                    case 2: {
                        // eStats.mg += 50;
                        // ebuff.mg.push(new buffInfo("+", 50, 9999));
                        notice.push(`\n<a:phanABILITY:1511752352942657626> **${enemy.name}** moves to Act (III)`);
                        break;
                    };
                    case 3: {
                        eStats.cr += 0.5;
                        if (eStats.cr > 1) eStats.cr = 1;
                        eStats.cd += 1;
                        // const newManaPool = Math.max(Math.floor(myStats.mana / 2), 1);
                        // myStats.mana = newManaPool;
                        // if (myStats.sm > myStats.mana) myStats.sm = myStats.mana;
                        // mybuff.mana.push(new buffInfo("=", newManaPool, 9999));
                        ebuff.cr.push(new buffInfo("+", 0.5, 9999));
                        ebuff.cd.push(new buffInfo("+", 1, 9999));
                        notice.push(`\n<a:phanABILITY:1511752352942657626> **${enemy.name}** moves to Act (IV)`);
                        break;
                    };
                    case 4: {
                        // matchStats.on("counter", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }: any) => {
                        //     if (target === eStats) {
                        //         if (eStats.replaceButton?.atk?.run !== undefined) {
                        //             eStats.replaceButton.atk.run(myStats, myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user);
                        //         } else dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `⚔️ **${enemy.name}**`, { magicDamage: true, combodmg: true, selfdmg: true, selfheal: true });
                        //     };
                        // });
                        notice.push(`\n<a:phanABILITY:1511752352942657626> **${enemy.name}** moves to her Final Act!`);
                        break;
                    };
                };
            };

            // Scale sub-linearly
            matchStats.on("phaseChange", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }: any) => {
                if (caster === eStats) {
                    eStats.maxhp = Math.floor(2000 * eStats.phase + 1000 * Math.pow(eStats.phase, 1.05));
                    ebuff.atk.push(new buffInfo("*", 1.05, 9999));
                    ebuff.md.push(new buffInfo("*", 1.05, 9999));
                    notice.push(`\n<:tally:1403331476916801566> Current Phase: **${eStats.phase}**`);
                    if (eStats.phase % 3 === 0 && eStats.phase <= 48) {
                        notice.push(`\n✧ *${flair[flairProgress]}* ✧`);
                        flairProgress++;
                    };
                    const newMaxActs = Math.min(Math.floor(eStats.phase / 10), 4);
                    while (eStats.abilityUsed < newMaxActs) {
                        eStats.abilityUsed++;
                        eStats.applyAct(eStats.abilityUsed);
                    };
                    if (newMaxActs > eStats.maxActs) eStats.maxActs = newMaxActs;

                    return AbilityResponse.SUCCESS;
                };
            });

            // matchStats.on("counter", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }: any) => {
            //     if (caster === myStats) {
            //         myStats.lastCountered = matchStats.round;

            //         return AbilityResponse.SUCCESS;
            //     };
            // });

            matchStats.on("attack", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }: any) => {
                if (caster === eStats) {
                    eStats.feyraHits++;

                    if (eStats.feyraHits % 5 === 0) {
                        // Spectral Dislocation
                        eStats.shield += Math.floor(eStats.maxhp * 0.1);
                        myStats.feyraShBreakBuff = matchStats.round;
                        notice.push(`\n<a:phanDEF:1511752314095141076> **${enemy.name}** gains a shield from Spectral Dislocation...`);
                    };

                    return AbilityResponse.SUCCESS;
                };
            });

            matchStats.on("shieldBreak", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }: any) => {
                if (target === eStats && myStats.feyraShBreakBuff + 2 > matchStats.round) {
                    eStats.vulnerabilityDynamic += 0.25;
                    notice.push(`\n<a:phanDEF:1511752314095141076> Ego break! **${enemy.name}** takes **25%** more damage for **2** rounds!`);
                    myStats.delayedBuffs.push(new delayedBuffs(matchStats.round + 2, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                        eStats.vulnerabilityDynamic -= 0.25;

                        return AbilityResponse.SUCCESS;
                    }));

                    return AbilityResponse.SUCCESS;
                };
            });

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                // Act (II)
                // if (eStats.abilityUsed >= 1) eStats.damageReduction = Math.min(0.01 * Math.floor(eStats.thrill / 10), 0.25);

                // Act (III)
                if (eStats.abilityUsed >= 2) {
                    if (eStats.counter >= 20) {
                        eStats.invertHealing = 1;
                        //eStats.invertHealCrit = true;
                    } else {
                        eStats.invertHealing = 0;
                        //eStats.invertHealCrit = false;
                    };
                };

                // Act (V)
                if (eStats.abilityUsed >= 4 && Math.random() < 0.33) eStats.counter++;

                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["After **5** successful hits, gains a **10%** max HP shield. Breaking her shield this or the next round causes her to take **25%** more damage for **2** rounds", "Active (**300** 💧) : Progresses an Act. Starts off in Act (I), and ending with Act (V). New acts carry the passives from previous acts. When already in the final act, simply casts __Finale___\n\n-# Act (I) : ATK deals **120%** damage (default).\n-# Act (II) : Takes **15%** less damage\n-# Act (III) : When counter attempts (counter the next hit effects) reach **20+**, opponent's healing instead deals damage.\n-# Act (IV) : **+50%** crit. rate, **+100%** critical damage.\n-# Act (V) : **33%** chance to counter a hit every round.\n\n__Finale__ :\n- Decreases the opponent's dodge by **10%** permanently. Deals **15%** uncounterable damage for every phase defeated in a single strike (Max: 800%), and counters the next hit (stackable). After **10** uses, using this refunds **50** 💧. The opponent also takes **1%** more damage permanently, up to **+99%**."]])
    ),
    // Morgath - Shadow Weaver (Phantasm Boss 2)
    new enemyInfo("Morgath", "Shadow Weaver", "the Liminal Descent", "M", true, { mana: 100, mg: 0 }, {}, {}, [], ["https://i.ibb.co/mrhR9F5q/The-Descent.png"], [], 1,
        new skillInfo(0, 0, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            // Cost
            if (!eStats.usedActive) {
                myStats.hp -= Math.floor(myStats.hp * (eStats.liminalKey ? 0.15 : 0.3));
                eStats.hp -= Math.floor(eStats.hp * (eStats.liminalKey ? 0 : 0.15));
                eStats.liminalKey--;

                eStats.usedActive = true;

                let oldAtk = myStats.atk;
                myStats.atk = myStats.md;
                ebuff.atk.push(new buffInfo("=", myStats.md, 9999));
                myStats.md = oldAtk;
                ebuff.md.push(new buffInfo("=", oldAtk, 9999));
                myStats.maxhp -= Math.floor(myStats.maxhp * 0.04);

                notice.push(`\n<a:phanABILITY:1511752352942657626> **${enemy.name}** sends the battle into a separate dimension...`);
                myStats.delayedBuffs.push(new delayedBuffs(matchStats.round + 6, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                    eStats.usedActive = false;

                    return AbilityResponse.SUCCESS;
                }));
            } else if (eStats.liminalKey) { // Mimick effects
                eStats.liminalKey--;
                let effectIndex = Math.floor(Math.random() * 9);
                switch (effectIndex) {
                    case 0: {
                        // Isolde EX
                        dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<a:phanABILITY:1511752352942657626> **Ioslde?**`, { overwriteDamage: Math.floor((eStats.maxhp - eStats.hp) * 0.25), magicDamage: true, dodge: false });
                        addHeal(eStats, myStats, eStats, ebuff, mybuff, matchStats, notice, ``, Math.floor((eStats.maxhp - eStats.hp) * 0.25), {});
                        break;
                    };
                    case 1: {
                        // Cid Kagenou
                        notice.push(`\n<:atomic:1076326318565765150> _**I?... AM... AOTMCI**_`);
                        dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<a:phanABILITY:1511752352942657626> **Cid Kagneuo?**`, { atkMultiplier: 2, magicDamage: true, dodge: false, block: false });
                        break;
                    };
                    case 2: {
                        // Sinon
                        if (myStats.mr < myStats.def) {
                            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<a:phanABILITY:1511752352942657626> **Sionn?**`, { atkMultiplier: 0.95 + myStats.dodge, magicDamage: true, mdChance: -1, critChance: 0, dodge: false });
                        } else {
                            dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<a:phanABILITY:1511752352942657626> **Sionn?**`, { atkMultiplier: 0.95 + myStats.dodge, critChance: 0, dodge: false });
                        };
                        break;
                    };
                    case 3: {
                        // Gilgamesh
                        notice.push(`\n<a:phanABILITY:1511752352942657626> **Giglmaesh?** began charging Ea?????`);
                        dealDamage(myStats, myStats, ebuff, mybuff, matchStats, notice, `<a:phanABILITY:1511752352942657626> **Giglmaesh?** used Ea! He`, { atkMultiplier: 2.5, magicDamage: true, dodge: false });
                        break;
                    };
                    case 4: {
                        // Luminous (alter)
                        const sacrifice = Math.ceil(eStats.maxhp * 0.24);
                        addHeal(eStats, myStats, eStats, ebuff, mybuff, matchStats, notice, ``, -sacrifice, {});
                        dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<a:phanABILITY:1511752352942657626> **Luinmous (atler)?**`, { atkMultiplier: 1.4, selfheal: false });
                        break;
                    };
                    case 5: {
                        eStats.counter += 2;
                        // Nao Tomori
                        dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<a:phanABILITY:1511752352942657626> **Noa Toomir?**`, { atkMultiplier: 1.2, magicDamage: true, combodmg: true, selfdmg: true, selfheal: true });
                        break;
                    };
                    case 6: {
                        // Albedo (GI) increases his ATK by 25% of his current DEF
                        let inc = Math.floor(myStats.def / 4);
                        myStats.atk += inc;
                        mybuff.atk.push(new buffInfo("+", inc, 9999));
                        notice.push(`\n<a:phanABILITY:1511752352942657626> **Abledo (GI)?** has increased his **ATK** by **25%** of his **DEF** (**+${inc}**)`);
                        break;
                    };
                    case 7: {
                        // Shalltear Bloodfallen
                        const drain = Math.floor(eStats.maxhp * 0.08);
                        myStats.hp -= drain;
                        addHeal(eStats, myStats, eStats, ebuff, mybuff, matchStats, notice, ``, drain, { showNotif: true });
                        if (eStats.hp > eStats.maxhp) eStats.hp = eStats.maxhp;
                        if (myStats.hp < 0) myStats.hp = 0;
                        notice.push(`\n<a:phanABILITY:1511752352942657626> **Sallthear Boolfadllen?** has drained **${drain}**HP from **${char.name}**`);
                        break;
                    };
                    case 8: {
                        // Rosalia
                        const dmg = dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<a:phanABILITY:1511752352942657626> **Roslaia?**`, { atkMultiplier: 1.15, magicDamage: true, mdChance: -1 });
                        if (dmg && Math.random() < 0.5) {
                            mybuff.hp.push(new buffInfo("+", -Math.floor(eStats.maxhp * 0.04), 2));
                            notice.push(`\n<a:phanCSKILL:1511752392591409412> **Roslaia?** caused bleeding for 2 rounds`);
                        };
                        break;
                    };
                    case 9: {
                        // Izuku Midoriya
                        dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<a:phanABILITY:1511752352942657626> **Izkuu Mirodiya?** uses nOe fro All at **???**%! He`, { atkMultiplier: 1.2, magicDamage: true, block: false });
                        // Sacrifice
                        addHeal(eStats, myStats, eStats, ebuff, mybuff, matchStats, notice, ``, -(eStats.hp * 0.07), {});
                        break;
                    };
                };
            };

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.phase = 1;
            eStats.maxphase = 201;
            eStats.mg = 0;
            eStats.liminalKey = 0;
            eStats.usedActive = false;
            eStats.counter ??= 0;
            ebuff.mg.push(new buffInfo("=", 0, 9999));

            matchStats.on("attack", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }: any) => {
                eStats.sm += 10;
                if (eStats.sm > eStats.mana) eStats.sm = eStats.mana;
                return AbilityResponse.SUCCESS;
            });

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
                if (eStats.sm >= 50) {
                    eStats.sm -= 50;
                    eStats.liminalKey++;
                    eStats.cr += 0.1;
                    eStats.cd += 0.2;
                    if (eStats.cr > 1) eStats.cr = 1;
                    ebuff.cr.push(new buffInfo("+", 0.1, 2));
                    ebuff.cd.push(new buffInfo("+", 0.2, 2));
                    notice.push(`\n<a:info:1514630864594665524> **${enemy.name}** has gained a Liminal Key`);
                };

                return AbilityResponse.SUCCESS;
            }, 9999));

            notice.push(`\n<a:phanABILITY:1511752352942657626> **${enemy.name}** emerges from the gates of Liminality...`);

            matchStats.on("phaseChange", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }: any) => {
                if (caster === eStats) {
                    eStats.maxhp = Math.floor(1800 * eStats.phase + 800 * Math.pow(eStats.phase, 1.05));
                    ebuff.atk.push(new buffInfo("*", 1.04, 9999));
                    ebuff.md.push(new buffInfo("*", 1.04, 9999));
                    notice.push(`\n<:tally:1403331476916801566> Current Phase: **${eStats.phase}**`);
                    return AbilityResponse.SUCCESS;
                };
            });

            return AbilityResponse.SUCCESS;
        }, [["Doesn't regenerate mana normally, but gains **10** :droplet: every time an attack lands on him or you.", "At the start of the round, converts **50** :droplet:to **1x** `Liminal Key` and gains **10%** critical rate and **20%** critical damage, lasting for **2** rounds.", "Active : Its :sparkles: costs **15%** current HP of both itself and the player to enter a separate dimension for **6** rounds. If it has a `Liminal Key`, consumes it to not lose HP, but the player loses double. Every time you enter the dimension, your ATK and MD stat is swapped, and you have **-4%** max HP.\n\nWhile in the dimension, the boss can spend **1x** `Liminal Key` to use :sparkles: again, following up with random mimicks...",]])
    ),
];

//--------------------------------------------//
//         PHANTASMAGORIA EVENT BOSSES        //
//--------------------------------------------//

// Feyra & Morgath are kept above as `legacyPhantasmagoriaBosses` but hidden for this event.
// Only the four event bosses below are selectable while the event is running.

function createPhantasmBoss1(): enemyInfo {
    const hpBase = 2300;
    const hpGrowth = 1150;

    return new enemyInfo("Froska", "Human", "The Oculist", "M", true, { mana: 1000, mg: 20 }, {}, {}, [], ["https://res.cloudinary.com/z8ygeb38/image/upload/v1797130632/froska.png"], [], 0,
        new skillInfo(0, 20, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.md = Math.floor(eStats.md * 1.04);
            ebuff.md.push(new buffInfo("*", 1.04, 9999));

            const shieldGain = Math.floor(eStats.maxhp * 0.2);
            eStats.shield += shieldGain;

            notice.push(`\n<a:phanABILITY:1511752352942657626> **${enemy.name}** permanently boosts his MD by **4%** and gains a **${shieldGain}** shield!`);

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice, embed, user, ...list) => {
            eStats.phase = 1;
            eStats.maxhp = Math.floor(hpBase * eStats.phase + hpGrowth * Math.pow(eStats.phase, 1.05));
            eStats.hp = eStats.maxhp;
            eStats.maxphase = 201;
            eStats.counter ??= 0;
            eStats.vulnerabilityDynamic ??= 1;
            myStats.vulnerabilityDynamic ??= 1;
            eStats.replaceButton = {};
            eStats.mdChance = 1;

            notice.push(`\n<a:phanABILITY:1511752352942657626> **${enemy.name}** emerges from the Phantasm...`);

            matchStats.on("phaseChange", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }: any) => {
                if (caster === eStats) {
                    eStats.maxhp = Math.floor(hpBase * eStats.phase + hpGrowth * Math.pow(eStats.phase, 1.05));
                    ebuff.atk.push(new buffInfo("*", 1.04, 9999));
                    ebuff.md.push(new buffInfo("*", 1.04, 9999));
                    notice.push(`\n<:tally:1403331476916801566> Current Phase: **${eStats.phase}**`);
                    return AbilityResponse.SUCCESS;
                };
            });

            matchStats.on("attack", ({ trigger, caster, target, casterBuff, targetBuff, matchStats, options }: any) => {
                // Skip retaliation if the current phase is already defeated to avoid healing past phaseChange.
                if (target === eStats && !options.preventRetaliation && options.damage > 0 && eStats.hp > 0) {
                    const isFrostOrBurn = options.element === 1 || options.isBurn || options.isPyro;
                    if (isFrostOrBurn) {
                        const healAmount = Math.floor(eStats.maxhp * 0.03);
                        addHeal(eStats, myStats, eStats, ebuff, mybuff, matchStats, notice, ``, healAmount, {});
                        notice.push(`\n<:retaliation_attack:1340455894701576213> **${enemy.name}** recovers **${healAmount}** HP and retaliates!`);
                        dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:retaliation_attack:1340455894701576213> **${enemy.name}**`, { atkMultiplier: 0.5, magicDamage: true, mdChance: -1 });
                    } else {
                        const shieldGain = Math.floor(eStats.maxhp * 0.2);
                        eStats.shield += shieldGain;
                        notice.push(`\n<:retaliation_attack:1340455894701576213> **${enemy.name}** gains a **${shieldGain}** shield and retaliates!`);
                        dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<:retaliation_attack:1340455894701576213> **${enemy.name}**`, { atkMultiplier: 2.5, magicDamage: true, mdChance: -1 });
                    };
                };

                if (caster === eStats && target === myStats && options.damage > 0 && eStats.shield > myStats.shield) {
                    const dotDamage = Math.floor(eStats.shield * 0.1);
                    if (dotDamage > 0) {
                        mybuff.hp.push(new buffInfo("+", -dotDamage, 2));
                        notice.push(`\n🩸 **${enemy.name}**'s shield inflicts a **${dotDamage}** DoT over **2** rounds!`);
                    };
                };
            });

            return AbilityResponse.SUCCESS;
        }, [["Deals magical damage on normal attacks", "Retaliates after every damage instance received: if **Frost** or **Burn**, recovers **3%** max HP and deals **50%** magical damage; otherwise, gains a shield equal to **20%** max HP and deals **250%** magical damage", "On every attack landed while he has more shield than you, inflicts a DoT equal to **10%** of his shield over **2** rounds", "Every phase change increases his max HP, and permanently boosts his ATK & MD by **4%**", "**Active** (**20** 💧): permanently boosts MD by **4%** and immediately gains **20%** max HP as shield"]])
    );
};

function createPhantasmBoss2(): enemyInfo {
    const hpBase = 2300;
    const hpGrowth = 1150;

    return new enemyInfo("Ginruise", "Gingerbread", "The Bakery Brawler", "NB", true, { mana: 1000, mg: 20 }, {}, {}, [], ["https://res.cloudinary.com/z8ygeb38/image/upload/v1797130632/Ginruise.png"], [], 1,
        new skillInfo(0, 60, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice) => {
            if (matchStats.round < (eStats.activeCooldownUntil ?? 0)) {
                eStats.sm += 60;
                return AbilityResponse.FAILURE;
            };

            eStats.activeCooldownUntil = matchStats.round + 5;
            myStats.vulnerabilityDynamic = (myStats.vulnerabilityDynamic ?? 1) + 0.5;
            myStats.unbuffable = true;

            myStats.delayedBuffs.push(new delayedBuffs(matchStats.round + 5, async (myStats) => {
                myStats.vulnerabilityDynamic = (myStats.vulnerabilityDynamic ?? 1.5) - 0.5;
                myStats.unbuffable = false;
                return AbilityResponse.SUCCESS;
            }));

            notice.push(`\n<a:phanABILITY:1511752352942657626> **${enemy.name}** inflicts **+50%** vulnerability and **BUFFLESS** on **${char.name}** for **5** rounds!`);

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice) => {
            eStats.phase = 1;
            eStats.maxhp = Math.floor(hpBase * eStats.phase + hpGrowth * Math.pow(eStats.phase, 1.05));
            eStats.hp = eStats.maxhp;
            eStats.maxphase = 201;
            eStats.counter ??= 0;
            eStats.vulnerabilityDynamic ??= 1;
            myStats.vulnerabilityDynamic ??= 1;
            eStats.replaceButton = {};
            eStats.bakedCounter = 1;
            eStats.bakedEnraged = false;

            notice.push(`\n<a:phanABILITY:1511752352942657626> **${enemy.name}** emerges from the Phantasm...`);

            matchStats.on("phaseChange", ({ caster }: any) => {
                if (caster === eStats) {
                    eStats.maxhp = Math.floor(hpBase * eStats.phase + hpGrowth * Math.pow(eStats.phase, 1.05));
                    ebuff.atk.push(new buffInfo("*", 1.04, 9999));
                    ebuff.md.push(new buffInfo("*", 1.04, 9999));
                    notice.push(`\n<:tally:1403331476916801566> Current Phase: **${eStats.phase}**`);
                    return AbilityResponse.SUCCESS;
                };
            });

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice) => {
                if (matchStats.round > 40 && !eStats.bakedEnraged) {
                    eStats.bakedEnraged = true;
                    const bonusAtk = Math.floor(eStats.def * 5);
                    const bonusMd = Math.floor(eStats.mr * 5);
                    eStats.atk += bonusAtk;
                    eStats.md += bonusMd;
                    ebuff.atk.push(new buffInfo("+", bonusAtk, 9999));
                    ebuff.md.push(new buffInfo("+", bonusMd, 9999));
                    notice.push(
                        `\n🔥 **${enemy.name}** intensifies! Gained **+${bonusAtk}** ATK and **+${bonusMd}** MD permanently, and becomes **freshly baked** every **3** rounds!`
                    );
                };

                eStats.bakedCounter = (eStats.bakedCounter ?? 0) + 1;
                const bakeInterval = matchStats.round > 40 ? 3 : 5;
                if (eStats.bakedCounter >= bakeInterval) {
                    eStats.bakedCounter = 0;
                    const highMana = myStats.mana > 0 && (myStats.sm / myStats.mana) > 0.8;
                    const atkMultiplier = highMana ? 2.5 : 5;
                    const stealPct = highMana ? 0.1 : 0.5;

                    notice.push(`\n🍪 **${enemy.name}** becomes **freshly baked**!`);
                    dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `🍪 **${enemy.name}**`, {
                        atkMultiplier,
                        canCounter: false,
                    });

                    const stealDef = Math.max(0, Math.floor(myStats.def * stealPct));
                    const stealMr = Math.max(0, Math.floor(myStats.mr * stealPct));
                    if (stealDef > 0) {
                        eStats.def += stealDef;
                        ebuff.def.push(new buffInfo("+", stealDef, 9999));
                        myStats.def -= stealDef;
                        mybuff.def.push(new buffInfo("+", -stealDef, 9999));
                    };
                    if (stealMr > 0) {
                        eStats.mr += stealMr;
                        ebuff.mr.push(new buffInfo("+", stealMr, 9999));
                        myStats.mr -= stealMr;
                        mybuff.mr.push(new buffInfo("+", -stealMr, 9999));
                    };
                    notice.push(`\n🍪 **${enemy.name}** stole **${stealDef}** DEF and **${stealMr}** MR!`);
                };

                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["Becomes **freshly baked** every **5** rounds, dealing **500%** uncounterable damage before permanently stealing **50%** of your DEF & MR (reduced to **250%** damage and **10%** DEF & MR steal if you have more than **80%** mana)", "After round **40**, permanently increases own ATK by **500%** of own DEF and MD by **500%** of own MR, and becomes **freshly baked** every **3** rounds", "Every phase change increases its max HP, and permanently boosts its ATK & MD by **4%**", "**Active** (**60** 💧 || **CD**: `5`): inflicts **+50%** vulnerability and **BUFFLESS** (cannot process buffs) on you for **5** rounds"]])
    );
};

function createPhantasmBoss3(): enemyInfo {
    const hpBase = 2300;
    const hpGrowth = 1150;

    return new enemyInfo("Mintjest", "Human", "The Sugar-Spun Pierrot", "F", true, { mana: 1000, mg: 20 }, {}, {}, [], ["https://res.cloudinary.com/z8ygeb38/image/upload/v1797130632/Mintjest.png"], [], 2,
        new skillInfo(0, 50, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice) => {
            Object.keys(ebuff).forEach((stat) => {
                ebuff[stat as keyof Buffs].forEach((buff) => {
                    if (!buff.isDebuff) buff.last += 2;
                });
            });

            notice.push(`\n<a:phanABILITY:1511752352942657626> **${enemy.name}** invites **${char.name}** on a *Rollercoaster ride!*`);

            let totalDamage = 0;
            for (let i = 0; i < 4; i++) {
                totalDamage += dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `🎢 **${enemy.name}**`, {
                    atkMultiplier: 0.5,
                });
            };

            const shieldGain = Math.floor(totalDamage * 0.2);
            eStats.shield += shieldGain;
            notice.push(`\n<a:phanABILITY:1511752352942657626> **${enemy.name}** gains a **${shieldGain}** shield from the ride!`);

            return AbilityResponse.SUCCESS;
        }, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice) => {
            eStats.phase = 1;
            eStats.maxhp = Math.floor(hpBase * eStats.phase + hpGrowth * Math.pow(eStats.phase, 1.05));
            eStats.hp = eStats.maxhp;
            eStats.maxphase = 201;
            eStats.counter ??= 0;
            eStats.vulnerabilityDynamic ??= 1;
            myStats.vulnerabilityDynamic ??= 1;
            eStats.replaceButton = {};

            notice.push(`\n<a:phanABILITY:1511752352942657626> **${enemy.name}** emerges from the Phantasm...`);

            matchStats.on("phaseChange", ({ caster }: any) => {
                if (caster === eStats) {
                    eStats.maxhp = Math.floor(hpBase * eStats.phase + hpGrowth * Math.pow(eStats.phase, 1.05));
                    ebuff.atk.push(new buffInfo("*", 1.04, 9999));
                    ebuff.md.push(new buffInfo("*", 1.04, 9999));
                    notice.push(`\n<:tally:1403331476916801566> Current Phase: **${eStats.phase}**`);
                    return AbilityResponse.SUCCESS;
                };
            });

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice) => {
                if (matchStats.round % 2 !== 0) return AbilityResponse.SUCCESS;

                const hits = matchStats.round > 40 ? 6 : 3;
                notice.push(`\n<a:phanABILITY:1511752352942657626> **${enemy.name}** sends an invitation with **${hits}** hits of **30%** damage!`);

                let landed = 0;
                for (let i = 0; i < hits; i++) {
                    if (dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `<a:phanABILITY:1511752352942657626> **${enemy.name}**`, { atkMultiplier: 0.3 }) > 0) landed++;
                };

                if (landed > 0) {
                    for (let i = 0; i < landed; i++) {
                        ebuff.atk.push(new buffInfo("*", 1.5, 4));
                        ebuff.cr.push(new buffInfo("+", 0.5, 4));
                    };
                    notice.push(`\n<a:phanABILITY:1511752352942657626> **${enemy.name}** gains **+${landed * 50}%** ATK & critical rate for **4** rounds!`);
                };

                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["Every **even** round, sends forward an invitation, changing own ATK to dealing **3** hits of **30%** damage each. For every hit that successfully lands, gains **+50%** ATK & critical rate for **4** rounds", "After **40** rounds, own invitation deals **6** hits instead", "Every phase change increases its max HP, and permanently boosts its ATK & MD by **4%**", "**Active** (**50** 💧): extends all buffs on self by **2** rounds and lands **4** hits of **50%** damage, before gaining a shield equal to **20%** of the damage dealt"]])
    );
};

function createPhantasmBoss4(): enemyInfo {
    const hpBase = 2300;
    const hpGrowth = 1150;

    return new enemyInfo("Tattergeist", "Ragdoll", "The Fiend of Curses", "F", true, { mana: 1000, mg: 20 }, {}, {}, [], ["https://res.cloudinary.com/z8ygeb38/image/upload/v1797130631/Tatterguise.png"], [], 3,
        new skillInfo(0, 9999, async () => AbilityResponse.FAILURE, async (myStats, eStats, mybuff, ebuff, char, enemy, matchStats, notice) => {
            eStats.phase = 1;
            eStats.maxhp = Math.floor(hpBase * eStats.phase + hpGrowth * Math.pow(eStats.phase, 1.05));
            eStats.hp = eStats.maxhp;
            eStats.maxphase = 201;
            eStats.counter ??= 0;
            eStats.vulnerabilityDynamic ??= 1;
            myStats.vulnerabilityDynamic ??= 1;
            eStats.replaceButton = {};

            eStats.stability = 100;
            eStats.stabilityRefreshes ??= 0;
            eStats.stabilityZeroRounds ??= 0;
            eStats.lifelineCursesDisabled ??= false;
            eStats.deflectDamage = 0.75;

            const syncStability = () => {
                if (eStats.stability > 100) eStats.stability = 100;
                if (eStats.stability < 0) eStats.stability = 0;
                eStats.deflectDamage = eStats.stability > 0 ? 0.75 : 0;
            };

            notice.push(`\n<a:phanABILITY:1511752352942657626> **${enemy.name}** emerges from the Phantasm and binds **${char.name}** with a tether...`);

            matchStats.on("phaseChange", ({ caster }: any) => {
                if (caster === eStats) {
                    eStats.maxhp = Math.floor(hpBase * eStats.phase + hpGrowth * Math.pow(eStats.phase, 1.05));
                    ebuff.atk.push(new buffInfo("*", 1.04, 9999));
                    ebuff.md.push(new buffInfo("*", 1.04, 9999));
                    notice.push(`\n<:tally:1403331476916801566> Current Phase: **${eStats.phase}**`);
                    return AbilityResponse.SUCCESS;
                };
            });

            matchStats.on("attack", ({ target, options }: any) => {
                if (target !== eStats) return;
                if (!options || !(options.damage > 0)) return;

                const chance = (options.isLightning || options.isCrit) ? 1 : 0.05;
                if (Math.random() >= chance) return;

                eStats.stability -= 1;
                syncStability();

                if (eStats.stability <= 0) {
                    notice.push(`\n<a:phanABILITY:1511752352942657626> **${enemy.name}**'s rag box tears open, its hold over **${char.name}** faltering...`);
                };
            });

            myStats.delayedBuffs.push(new delayedBuffs(0, async (myStats, myStatsFixed, eStats, mybuff, ebuff, char, enemy, matchStats, notice) => {
                syncStability();

                if (eStats.stability > 30) {
                    notice.push(`\n🪢 **${enemy.name}** pulls the tether taut — **${char.name}** is forced to strike themself!`);
                    dealDamage(myStats, myStats, mybuff, mybuff, matchStats, notice, `🪢 **${char.name}**`, {
                        atkMultiplier: 1.5,
                        dodge: false,
                        canCounter: false,
                        canTwinshot: false,
                        critbleed: false,
                        selfheal: false,
                        execute: false,
                    });
                };

                if (eStats.stability <= 0) {
                    eStats.stabilityZeroRounds++;

                    if (!eStats.lifelineCursesDisabled) {
                        const curseDamage = Math.max(1, Math.floor(myStats.maxhp * 0.04));
                        mybuff.hp.push(new buffInfo("+", -curseDamage, 5));
                        notice.push(`\n<a:phanABILITY:1511752352942657626> **${enemy.name}** curses **${char.name}**'s lifeline, siphoning **${curseDamage}** HP over **5** rounds!`);
                    };

                    if (eStats.stabilityZeroRounds >= 4) {
                        eStats.stabilityZeroRounds = 0;
                        eStats.stability = 100;
                        eStats.stabilityRefreshes++;

                        if (eStats.stabilityRefreshes >= 20) {
                            eStats.lifelineCursesDisabled = true;
                            notice.push(`\n<a:phanABILITY:1511752352942657626> **${enemy.name}** has exhausted its curse on **${char.name}**'s lifeline.`);
                        };

                        syncStability();

                        matchStats.trigger("stabilRefresh", eStats, eStats, ebuff, ebuff, {});

                        notice.push(`\n<a:phanABILITY:1511752352942657626> **${enemy.name}** retreats into its rag box and renews its hold!`);
                        dealDamage(myStats, eStats, mybuff, ebuff, matchStats, notice, `💫 **${enemy.name}**`, { atkMultiplier: 4 });
                    };
                } else {
                    eStats.stabilityZeroRounds = 0;
                };

                return AbilityResponse.SUCCESS;
            }, 9999));

            return AbilityResponse.SUCCESS;
        }, [["Starts battle with **100%** `STABILITY`. While it has `STABILITY`, tethers you and hides in a rag box, deflecting **75%** of all damage received", "After receiving a hit, has a **5%** chance to lose **1%** `STABILITY` (**100%** if the hit is lightning or critical)", "While above **30%** `STABILITY`, forces you to attack yourself every round for **150%** undodgeable damage", "For every round at **0%** `STABILITY`, curses your lifeline, dealing **20%** max HP damage over **5** rounds", "After **4** rounds at **0%** `STABILITY`, refreshes to **100%** and deals **400%** damage once", "After **20** refreshes, no longer curses your lifeline", "Every phase change increases its max HP, and permanently boosts its ATK & MD by **4%**"]])
    );
};

export const phantasmagoriaBosses: enemyInfo[] = [
    createPhantasmBoss1(),
    createPhantasmBoss2(),
    createPhantasmBoss3(),
    createPhantasmBoss4(),
];

export class floorInfo {
    private _floor: number;
    private _boss: boolean;
    private _winsNeeded: number;
    private _monsters: number[];
    private _stats: object;

    constructor(floor: number, boss: boolean, winsNeeded: number, monsters: number[], stats: object) {
        this._floor = floor;
        this._boss = boss;
        this._winsNeeded = winsNeeded;
        this._monsters = monsters;
        this._stats = stats;
    };

    get floor() {
        return this._floor;
    };
    get boss() {
        return this._boss;
    };
    get winsNeeded() {
        return this._winsNeeded;
    };
    get monsters() {
        return this._monsters;
    };
    get monster() {
        return enemies[this._monsters[Math.floor(Math.random() * this._monsters.length)]];
    };
    stats(monstr: enemyInfo) {
        let defaultStats: any = {
            "name": monstr.name,
            "hp": 180,
            "maxhp": 180,
            "atk": 40,
            "def": 20,
            "ep": 0,
            "md": 30,
            "mr": 20,
            "cr": 0.18,
            "cd": 1.25,
            "td": 30,
            "br": 0.15,
            "dodge": 0.1,
            "mana": 80,
            "mg": 15,
            "sm": 20,
            "rev": 0,
            "revhp": 0.5,
            "shield": 0,
            "mdChance": 0,
        };
        Object.entries(this._stats).forEach((e) => defaultStats[e[0]] = e[1]);

        // Monster Stat Adjustments
        Object.entries(monstr.setStats).forEach((e) => defaultStats[e[0]] = e[1]);
        Object.entries(monstr.multStats).forEach((e) => defaultStats[e[0]] = Math.floor(defaultStats[e[0]] * e[1]));
        Object.entries(monstr.addStats).forEach((e) => defaultStats[e[0]] += e[1]);

        defaultStats["maxhp"] = defaultStats["hp"];
        defaultStats["td"] = (defaultStats["atk"] + defaultStats["md"]) / 2;
        defaultStats.ep = Math.floor(((1 / (1 - defaultStats.dodge)) * (defaultStats.hp / Math.pow(0.99895, Math.max(defaultStats.def, defaultStats.mr))) / (200 / (Math.max(defaultStats.atk, defaultStats.md) * (1 + ((defaultStats.cr > 1 ? 1 : (defaultStats.cr < 0) ? 0 : defaultStats.cr) * (defaultStats.cd - 1)))))) * 100) / 100;
        return defaultStats;
    };
};

/*
    DEF Table
     1% dmg reduction =   10 DEF
    10% dmg reduction =  100 DEF
    20% dmg reduction =  212 DEF
    25% dmg reduction =  274 DEF
    33% dmg reduction =  386 DEF
    50% dmg reduction =  660 DEF
    66% dmg reduction = 1045 DEF
    75% dmg reduction = 1320 DEF
    90% dmg reduction = 2192 DEF
*/

export const floors: floorInfo[] = [
    new floorInfo(0, false, 0, [], {}),

    // Easy 1-100
    new floorInfo(1, false, 2, [0, 1, 2], { "hp": 210, "atk": 42, "def": 20, "md": 32, "mr": 15 }),
    new floorInfo(2, false, 3, [0, 1, 2], { "hp": 230, "atk": 44, "def": 22, "md": 37, "mr": 18 }),
    new floorInfo(3, false, 3, [0, 1, 2, 3], { "hp": 240, "atk": 50, "def": 24, "md": 45, "mr": 22 }),
    new floorInfo(4, false, 3, [0, 1, 2, 3], { "hp": 270, "atk": 50, "def": 25, "md": 50, "mr": 25 }),
    new floorInfo(5, true, 1, [4], { "hp": 340, "atk": 64, "def": 30, "md": 40, "mr": 25, "dodge": 0.1, "shield": 50 }),
    new floorInfo(6, false, 5, [0, 1, 2, 3, 5, 6], { "hp": 360, "atk": 70, "def": 36, "md": 54, "mr": 32 }),
    new floorInfo(7, false, 5, [0, 1, 2, 3, 5, 6], { "hp": 410, "atk": 80, "def": 40, "md": 60, "mr": 36 }),
    new floorInfo(8, false, 5, [0, 1, 2, 3, 5, 6], { "hp": 470, "atk": 92, "def": 44, "md": 76, "mr": 38 }),
    new floorInfo(9, false, 5, [0, 1, 2, 3, 5, 6], { "hp": 500, "atk": 100, "def": 50, "md": 86, "mr": 44 }),
    new floorInfo(10, true, 1, [7], { "hp": 550, "atk": 105, "def": 58, "md": 86, "mr": 47 }),
    new floorInfo(11, false, 8, [3, 5, 6, 8], { "hp": 600, "atk": 120, "def": 60, "md": 96, "mr": 52 }),
    new floorInfo(12, false, 8, [3, 5, 6, 8], { "hp": 630, "atk": 136, "def": 66, "md": 118, "mr": 60 }),
    new floorInfo(13, false, 8, [3, 5, 6, 8], { "hp": 660, "atk": 144, "def": 66, "md": 120, "mr": 64 }),
    new floorInfo(14, false, 8, [3, 5, 6, 8], { "hp": 680, "atk": 155, "def": 70, "md": 136, "mr": 66 }),
    new floorInfo(15, true, 1, [9], { "hp": 760, "atk": 180, "def": 70, "md": 150, "mr": 90 }),
    new floorInfo(16, false, 8, [10, 11], { "hp": 780, "atk": 180, "def": 80, "md": 190, "mr": 90 }),
    new floorInfo(17, false, 8, [10, 11], { "hp": 810, "atk": 180, "def": 84, "md": 195, "mr": 91 }),
    new floorInfo(18, false, 8, [10, 11], { "hp": 870, "atk": 187, "def": 89, "md": 208, "mr": 96 }),
    new floorInfo(19, false, 8, [10, 11], { "hp": 910, "atk": 200, "def": 92, "md": 220, "mr": 100 }),
    new floorInfo(20, true, 1, [12], { "hp": 1200, "atk": 200, "def": 100, "md": 200, "mr": 100 }),
    new floorInfo(21, false, 8, [10, 11, 13, 15], { "hp": 1100, "atk": 220, "def": 100, "md": 250, "mr": 105 }),
    new floorInfo(22, false, 8, [10, 11, 13, 15], { "hp": 1160, "atk": 230, "def": 106, "md": 260, "mr": 110 }),
    new floorInfo(23, false, 8, [10, 11, 13, 15], { "hp": 1230, "atk": 236, "def": 110, "md": 272, "mr": 115 }),
    new floorInfo(24, false, 8, [10, 11, 13, 15], { "hp": 1280, "atk": 250, "def": 112, "md": 280, "mr": 116 }),
    new floorInfo(25, true, 1, [14], { "hp": 1040, "atk": 300, "def": 276, "md": 300, "mr": 267, "shield": 250 }),
    new floorInfo(26, false, 8, [15], { "hp": 1320, "atk": 260, "def": 120, "md": 300, "mr": 168 }),
    new floorInfo(27, false, 8, [15], { "hp": 1360, "atk": 280, "def": 128, "md": 305, "mr": 174 }),
    new floorInfo(28, false, 8, [15], { "hp": 1420, "atk": 280, "def": 128, "md": 305, "mr": 174 }),
    new floorInfo(29, false, 8, [15], { "hp": 1500, "atk": 282, "def": 130, "md": 306, "mr": 175 }),
    new floorInfo(30, true, 1, [16], { "hp": 1480, "atk": 310, "def": 260, "md": 310, "mr": 250 }),
    new floorInfo(31, false, 8, [17], { "hp": 1580, "atk": 270, "def": 150, "md": 316, "mr": 210 }),
    new floorInfo(32, false, 8, [17], { "hp": 1670, "atk": 275, "def": 157, "md": 320, "mr": 212 }),
    new floorInfo(33, false, 8, [17], { "hp": 1795, "atk": 280, "def": 160, "md": 321, "mr": 214 }),
    new floorInfo(34, false, 8, [17], { "hp": 1850, "atk": 284, "def": 170, "md": 323, "mr": 218 }),
    new floorInfo(35, true, 1, [18], { "hp": 1910, "atk": 365, "def": 110, "md": 300, "mr": 90 }),
    new floorInfo(36, false, 8, [17, 19], { "hp": 1970, "atk": 304, "def": 200, "md": 320, "mr": 228 }),
    new floorInfo(37, false, 8, [17, 19], { "hp": 2060, "atk": 314, "def": 210, "md": 323, "mr": 230 }),
    new floorInfo(38, false, 8, [17, 19], { "hp": 2180, "atk": 314, "def": 220, "md": 323, "mr": 232 }),
    new floorInfo(39, false, 8, [17, 19], { "hp": 2300, "atk": 314, "def": 230, "md": 323, "mr": 236 }),
    new floorInfo(40, true, 1, [20], { "hp": 2460, "atk": 310, "def": 142, "md": 337, "mr": 186 }),
    new floorInfo(41, false, 8, [19, 22], { "hp": 2700, "atk": 280, "def": 275, "md": 260, "mr": 186, "shield": 300 }),
    new floorInfo(42, false, 8, [19, 22], { "hp": 2810, "atk": 281, "def": 278, "md": 262, "mr": 190, "shield": 320 }),
    new floorInfo(43, false, 8, [19, 22], { "hp": 2920, "atk": 283, "def": 280, "md": 265, "mr": 192, "shield": 345 }),
    new floorInfo(44, false, 8, [19, 22], { "hp": 3025, "atk": 284, "def": 290, "md": 266, "mr": 194, "shield": 370 }),
    new floorInfo(45, true, 1, [21], { "hp": 2930, "atk": 310, "def": 152, "md": 350, "mr": 192 }),
    new floorInfo(46, false, 8, [22, 24], { "hp": 3220, "atk": 284, "def": 294, "md": 270, "mr": 196, "shield": 400 }),
    new floorInfo(47, false, 8, [22, 24], { "hp": 3240, "atk": 293, "def": 294, "md": 283, "mr": 197, "shield": 450 }),
    new floorInfo(48, false, 8, [22, 24], { "hp": 3370, "atk": 293, "def": 294, "md": 283, "mr": 197, "shield": 500 }),
    new floorInfo(49, false, 8, [22, 24], { "hp": 3460, "atk": 300, "def": 300, "md": 290, "mr": 200, "shield": 600 }),
    new floorInfo(50, true, 1, [23], { "hp": 3200, "atk": 360, "def": 206, "md": 360, "mr": 256 }),
    new floorInfo(51, false, 8, [24, 26], { "hp": 3420, "atk": 340, "def": 276, "md": 330, "mr": 226 }),
    new floorInfo(52, false, 8, [24, 26], { "hp": 3470, "atk": 343, "def": 280, "md": 332, "mr": 227 }),
    new floorInfo(53, false, 8, [24, 26], { "hp": 3520, "atk": 348, "def": 283, "md": 333, "mr": 229 }),
    new floorInfo(54, false, 8, [24, 26], { "hp": 3560, "atk": 350, "def": 284, "md": 334, "mr": 230 }),
    new floorInfo(55, true, 1, [25], { "hp": 3328, "atk": 370, "def": 224, "md": 393, "mr": 262 }),
    new floorInfo(56, false, 8, [26], { "hp": 3570, "atk": 378, "def": 284, "md": 354, "mr": 230 }),
    new floorInfo(57, false, 8, [26], { "hp": 3570, "atk": 390, "def": 286, "md": 359, "mr": 232 }),
    new floorInfo(58, false, 8, [26], { "hp": 3620, "atk": 393, "def": 287, "md": 364, "mr": 233 }),
    new floorInfo(59, false, 8, [26], { "hp": 3660, "atk": 396, "def": 290, "md": 370, "mr": 235 }),
    new floorInfo(60, true, 1, [27], { "hp": 3480, "atk": 364, "def": 367, "md": 316, "mr": 385, "shield": 500 }),
    new floorInfo(61, false, 8, [28], { "hp": 3660, "atk": 345, "def": 220, "md": 408, "mr": 320 }),
    new floorInfo(62, false, 8, [28], { "hp": 3710, "atk": 357, "def": 226, "md": 419, "mr": 322 }),
    new floorInfo(63, false, 8, [28], { "hp": 3800, "atk": 360, "def": 237, "md": 431, "mr": 330 }),
    new floorInfo(64, false, 8, [28], { "hp": 3830, "atk": 370, "def": 240, "md": 444, "mr": 337 }),
    new floorInfo(65, true, 1, [29], { "hp": 3777, "atk": 420, "def": 254, "md": 490, "mr": 292 }),
    new floorInfo(66, false, 8, [28, 30], { "hp": 3960, "atk": 377, "def": 250, "md": 467, "mr": 338 }),
    new floorInfo(67, false, 8, [28, 30], { "hp": 4100, "atk": 380, "def": 260, "md": 470, "mr": 340 }),
    new floorInfo(68, false, 8, [28, 30], { "hp": 4250, "atk": 390, "def": 267, "md": 480, "mr": 342 }),
    new floorInfo(69, false, 8, [28, 30], { "hp": 4444, "atk": 400, "def": 270, "md": 486, "mr": 343 }),
    new floorInfo(70, true, 1, [31], { "hp": 4000, "atk": 600, "def": 314, "md": 460, "mr": 302 }),
    new floorInfo(71, false, 8, [28, 30], { "hp": 4870, "atk": 400, "def": 270, "md": 489, "mr": 353 }),
    new floorInfo(72, false, 8, [28, 30], { "hp": 5070, "atk": 420, "def": 280, "md": 508, "mr": 354 }),
    new floorInfo(73, false, 8, [28, 30], { "hp": 5100, "atk": 430, "def": 283, "md": 542, "mr": 355 }),
    new floorInfo(74, false, 8, [28, 30], { "hp": 5240, "atk": 430, "def": 291, "md": 572, "mr": 358 }),
    new floorInfo(75, true, 1, [32], { "hp": 4800, "atk": 500, "def": 274, "md": 684, "mr": 361 }),
    new floorInfo(76, false, 8, [33], { "hp": 6666, "atk": 580, "def": 293, "md": 562, "mr": 295 }),
    new floorInfo(77, false, 8, [33], { "hp": 7000, "atk": 584, "def": 294, "md": 563, "mr": 297 }),
    new floorInfo(78, false, 8, [33], { "hp": 7320, "atk": 600, "def": 296, "md": 568, "mr": 299 }),
    new floorInfo(79, false, 8, [33], { "hp": 7500, "atk": 620, "def": 300, "md": 570, "mr": 307 }),
    new floorInfo(80, true, 1, [34], { "hp": 8500, "atk": 777, "def": 64, "md": 555, "mr": 52 }),
    new floorInfo(81, false, 8, [33, 35, 37], { "hp": 8000, "atk": 680, "def": 300, "md": 620, "mr": 308 }),
    new floorInfo(82, false, 8, [33, 35, 37], { "hp": 8200, "atk": 710, "def": 310, "md": 670, "mr": 311 }),
    new floorInfo(83, false, 8, [33, 35, 37], { "hp": 8420, "atk": 728, "def": 316, "md": 676, "mr": 313 }),
    new floorInfo(84, false, 8, [33, 35, 37], { "hp": 8650, "atk": 736, "def": 320, "md": 687, "mr": 316 }),
    new floorInfo(85, true, 1, [36], { "hp": 8340, "atk": 726, "def": 274, "md": 787, "mr": 346 }),
    new floorInfo(86, false, 8, [35, 37], { "hp": 9340, "atk": 766, "def": 324, "md": 713, "mr": 306 }),
    new floorInfo(87, false, 8, [35, 37], { "hp": 10000, "atk": 768, "def": 325, "md": 717, "mr": 312 }),
    new floorInfo(88, false, 8, [35, 37], { "hp": 10600, "atk": 774, "def": 328, "md": 757, "mr": 318 }),
    new floorInfo(89, false, 8, [35, 37], { "hp": 11111, "atk": 777, "def": 333, "md": 777, "mr": 333 }),
    new floorInfo(90, true, 1, [38], { "hp": 10000, "atk": 820, "def": 420, "md": 632, "mr": 420 }),
    new floorInfo(91, true, 1, [39], { "hp": 11020, "atk": 645, "def": 272, "md": 864, "mr": 333 }),
    new floorInfo(92, true, 1, [40], { "hp": 8450, "atk": 1280, "def": 278, "md": 864, "mr": 236 }),
    new floorInfo(93, true, 1, [41], { "hp": 9620, "atk": 845, "def": 302, "md": 1134, "mr": 363 }),
    new floorInfo(94, true, 1, [42], { "hp": 11000, "atk": 1000, "def": 400, "md": 1000, "mr": 400, "br": 0.25 }),
    new floorInfo(95, true, 1, [43], { "hp": 10066, "atk": 915, "def": 325, "md": 1154, "mr": 375 }),
    new floorInfo(96, true, 1, [44], { "hp": 10000, "atk": 928, "def": 332, "md": 1161, "mr": 421 }),
    new floorInfo(97, true, 1, [45], { "hp": 10400, "atk": 944, "def": 347, "md": 1206, "mr": 426, "cr": 0.22 }),
    new floorInfo(98, true, 1, [46], { "hp": 12300, "atk": 1234, "def": 262, "md": 1065, "mr": 307 }),
    new floorInfo(99, true, 1, [47], { "hp": 12500, "atk": 1000, "def": 400, "md": 1111, "mr": 400 }),
    new floorInfo(100, true, 1, [48], { "hp": 13500, "atk": 1147, "def": 320, "md": 1224, "mr": 333 }),

    // Difficult 101-200
    new floorInfo(101, false, 12, [0, 1, 2], { "hp": 13000, "atk": 1277, "def": 304, "md": 1132, "mr": 343 }),
    new floorInfo(102, false, 12, [0, 1, 2], { "hp": 13200, "atk": 1300, "def": 307, "md": 1173, "mr": 344 }),
    new floorInfo(103, false, 12, [0, 1, 2, 3], { "hp": 13400, "atk": 1310, "def": 310, "md": 1178, "mr": 345 }),
    new floorInfo(104, false, 12, [0, 1, 2, 3], { "hp": 13700, "atk": 1316, "def": 312, "md": 1185, "mr": 346 }),
    new floorInfo(105, true, 3, [4], { "hp": 14000, "atk": 1313, "def": 354, "md": 982, "mr": 297, "shield": 800 }),
    new floorInfo(106, false, 12, [0, 1, 2, 3, 5, 6], { "hp": 14400, "atk": 1320, "def": 320, "md": 1200, "mr": 349 }),
    new floorInfo(107, false, 12, [0, 1, 2, 3, 5, 6], { "hp": 14720, "atk": 1324, "def": 323, "md": 1220, "mr": 352 }),
    new floorInfo(108, false, 12, [0, 1, 2, 3, 5, 6], { "hp": 14960, "atk": 1330, "def": 324, "md": 1236, "mr": 353 }),
    new floorInfo(109, false, 12, [0, 1, 2, 3, 5, 6], { "hp": 15210, "atk": 1333, "def": 326, "md": 1246, "mr": 355 }),
    new floorInfo(110, true, 3, [7], { "hp": 16180, "atk": 1320, "def": 322, "md": 1250, "mr": 286 }),
    new floorInfo(111, false, 12, [3, 5, 6, 8], { "hp": 16000, "atk": 1340, "def": 340, "md": 1184, "mr": 309 }),
    new floorInfo(112, false, 12, [3, 5, 6, 8], { "hp": 16200, "atk": 1355, "def": 341, "md": 1207, "mr": 312 }),
    new floorInfo(113, false, 12, [3, 5, 6, 8], { "hp": 16500, "atk": 1362, "def": 341, "md": 1212, "mr": 314 }),
    new floorInfo(114, false, 12, [3, 5, 6, 8], { "hp": 16730, "atk": 1370, "def": 343, "md": 1220, "mr": 318 }),
    new floorInfo(115, true, 3, [9], { "hp": 17030, "atk": 1357, "def": 362, "md": 1164, "mr": 389 }),
    new floorInfo(116, false, 12, [10, 11], { "hp": 17080, "atk": 1321, "def": 321, "md": 1421, "mr": 357 }),
    new floorInfo(117, false, 12, [10, 11], { "hp": 17120, "atk": 1329, "def": 323, "md": 1458, "mr": 362 }),
    new floorInfo(118, false, 12, [10, 11], { "hp": 17160, "atk": 1334, "def": 326, "md": 1487, "mr": 364 }),
    new floorInfo(119, false, 12, [10, 11], { "hp": 17200, "atk": 1342, "def": 330, "md": 1515, "mr": 365 }),
    new floorInfo(120, true, 3, [12], { "hp": 18200, "atk": 1460, "def": 380, "md": 1460, "mr": 380 }),
    new floorInfo(121, false, 12, [10, 11, 13, 15], { "hp": 17500, "atk": 1320, "def": 342, "md": 1562, "mr": 366 }),
    new floorInfo(122, false, 12, [10, 11, 13, 15], { "hp": 17600, "atk": 1338, "def": 346, "md": 1578, "mr": 368 }),
    new floorInfo(123, false, 12, [10, 11, 13, 15], { "hp": 17710, "atk": 1353, "def": 350, "md": 1585, "mr": 369 }),
    new floorInfo(124, false, 12, [10, 11, 13, 15], { "hp": 17780, "atk": 1372, "def": 355, "md": 1608, "mr": 370 }),
    new floorInfo(125, true, 3, [14], { "hp": 16140, "atk": 1700, "def": 367, "md": 1700, "mr": 356, "shield": 2000 }),
    new floorInfo(126, false, 12, [15], { "hp": 17200, "atk": 1487, "def": 320, "md": 1728, "mr": 370 }),
    new floorInfo(127, false, 12, [15], { "hp": 17240, "atk": 1500, "def": 325, "md": 1742, "mr": 371 }),
    new floorInfo(128, false, 12, [15], { "hp": 17300, "atk": 1520, "def": 332, "md": 1764, "mr": 373 }),
    new floorInfo(129, false, 12, [15], { "hp": 17370, "atk": 1541, "def": 340, "md": 1780, "mr": 375 }),
    new floorInfo(130, true, 3, [16], { "hp": 18080, "atk": 1750, "def": 366, "md": 1750, "mr": 337 }),
    new floorInfo(131, false, 12, [17], { "hp": 17880, "atk": 1470, "def": 280, "md": 1800, "mr": 370 }),
    new floorInfo(132, false, 12, [17], { "hp": 17920, "atk": 1498, "def": 291, "md": 1835, "mr": 372 }),
    new floorInfo(133, false, 12, [17], { "hp": 17970, "atk": 1515, "def": 304, "md": 1864, "mr": 373 }),
    new floorInfo(134, false, 12, [17], { "hp": 18040, "atk": 1540, "def": 320, "md": 1883, "mr": 374 }),
    new floorInfo(135, true, 3, [18], { "hp": 18220, "atk": 1919, "def": 363, "md": 1723, "mr": 307 }),
    new floorInfo(136, false, 12, [17, 19], { "hp": 18370, "atk": 1597, "def": 320, "md": 1925, "mr": 375 }),
    new floorInfo(137, false, 12, [17, 19], { "hp": 18410, "atk": 1608, "def": 326, "md": 1947, "mr": 376 }),
    new floorInfo(138, false, 12, [17, 19], { "hp": 18500, "atk": 1613, "def": 329, "md": 1966, "mr": 377 }),
    new floorInfo(139, false, 12, [17, 19], { "hp": 18620, "atk": 1619, "def": 332, "md": 1985, "mr": 378 }),
    new floorInfo(140, true, 3, [20], { "hp": 18260, "atk": 1846, "def": 312, "md": 2043, "mr": 386 }),
    new floorInfo(141, false, 12, [19, 22], { "hp": 18800, "atk": 1876, "def": 425, "md": 1735, "mr": 366, "shield": 1200 }),
    new floorInfo(142, false, 12, [19, 22], { "hp": 19140, "atk": 1886, "def": 426, "md": 1747, "mr": 367, "shield": 1300 }),
    new floorInfo(143, false, 12, [19, 22], { "hp": 19320, "atk": 1899, "def": 429, "md": 1756, "mr": 370, "shield": 1400 }),
    new floorInfo(144, false, 12, [19, 22], { "hp": 19500, "atk": 1910, "def": 430, "md": 1768, "mr": 375, "shield": 1500 }),
    new floorInfo(145, true, 3, [21], { "hp": 18930, "atk": 1924, "def": 324, "md": 2250, "mr": 372 }),
    new floorInfo(146, false, 12, [22, 24], { "hp": 19650, "atk": 1998, "def": 414, "md": 1777, "mr": 366, "shield": 1600 }),
    new floorInfo(147, false, 12, [22, 24], { "hp": 19780, "atk": 2037, "def": 415, "md": 1790, "mr": 370, "shield": 1700 }),
    new floorInfo(148, false, 12, [22, 24], { "hp": 19840, "atk": 2077, "def": 416, "md": 1792, "mr": 371, "shield": 1800 }),
    new floorInfo(149, false, 12, [22, 24], { "hp": 19960, "atk": 2094, "def": 417, "md": 1800, "mr": 374, "shield": 2000 }),
    new floorInfo(150, true, 3, [23], { "hp": 20402, "atk": 2302, "def": 326, "md": 2304, "mr": 364 }),
    new floorInfo(151, false, 12, [24, 26], { "hp": 20500, "atk": 2264, "def": 396, "md": 2016, "mr": 356 }),
    new floorInfo(152, false, 12, [24, 26], { "hp": 20720, "atk": 2289, "def": 400, "md": 2023, "mr": 360 }),
    new floorInfo(153, false, 12, [24, 26], { "hp": 20950, "atk": 2304, "def": 400, "md": 2045, "mr": 369 }),
    new floorInfo(154, false, 12, [24, 26], { "hp": 21000, "atk": 2323, "def": 400, "md": 2064, "mr": 374 }),
    new floorInfo(155, true, 3, [25], { "hp": 19356, "atk": 2438, "def": 324, "md": 2727, "mr": 362 }),
    new floorInfo(156, false, 12, [26], { "hp": 21000, "atk": 2478, "def": 382, "md": 2154, "mr": 326 }),
    new floorInfo(157, false, 12, [26], { "hp": 21230, "atk": 2512, "def": 383, "md": 2174, "mr": 327 }),
    new floorInfo(158, false, 12, [26], { "hp": 21400, "atk": 2537, "def": 386, "md": 2199, "mr": 329 }),
    new floorInfo(159, false, 12, [26], { "hp": 21500, "atk": 2555, "def": 390, "md": 2222, "mr": 336 }),
    new floorInfo(160, true, 3, [27], { "hp": 21700, "atk": 2444, "def": 400, "md": 2236, "mr": 420, "shield": 1240 }),
    new floorInfo(161, false, 12, [28], { "hp": 20780, "atk": 2466, "def": 295, "md": 2720, "mr": 382 }),
    new floorInfo(162, false, 12, [28], { "hp": 20800, "atk": 2486, "def": 300, "md": 2750, "mr": 385 }),
    new floorInfo(163, false, 12, [28], { "hp": 21000, "atk": 2500, "def": 312, "md": 2777, "mr": 388 }),
    new floorInfo(164, false, 12, [28], { "hp": 21160, "atk": 2547, "def": 325, "md": 2800, "mr": 390 }),
    new floorInfo(165, true, 3, [29], { "hp": 20000, "atk": 2720, "def": 354, "md": 3000, "mr": 392 }),
    new floorInfo(166, false, 12, [28, 30], { "hp": 21212, "atk": 2600, "def": 330, "md": 2888, "mr": 390 }),
    new floorInfo(167, false, 12, [28, 30], { "hp": 21250, "atk": 2646, "def": 340, "md": 2920, "mr": 392 }),
    new floorInfo(168, false, 12, [28, 30], { "hp": 21340, "atk": 2700, "def": 350, "md": 2956, "mr": 395 }),
    new floorInfo(169, false, 12, [28, 30], { "hp": 21412, "atk": 2736, "def": 360, "md": 3000, "mr": 400 }),
    new floorInfo(170, true, 3, [31], { "hp": 20000, "atk": 3200, "def": 420, "md": 3000, "mr": 400 }),
    new floorInfo(171, false, 12, [28, 30], { "hp": 21500, "atk": 2800, "def": 365, "md": 3100, "mr": 400 }),
    new floorInfo(172, false, 12, [28, 30], { "hp": 21740, "atk": 2834, "def": 370, "md": 3142, "mr": 402 }),
    new floorInfo(173, false, 12, [28, 30], { "hp": 21820, "atk": 2855, "def": 373, "md": 3177, "mr": 403 }),
    new floorInfo(174, false, 12, [28, 30], { "hp": 22000, "atk": 2900, "def": 375, "md": 3200, "mr": 404 }),
    new floorInfo(175, true, 3, [32], { "hp": 20400, "atk": 2736, "def": 314, "md": 3500, "mr": 420 }),
    new floorInfo(176, false, 12, [33], { "hp": 25000, "atk": 3215, "def": 313, "md": 3027, "mr": 327 }),
    new floorInfo(177, false, 12, [33], { "hp": 25700, "atk": 3220, "def": 315, "md": 3043, "mr": 328 }),
    new floorInfo(178, false, 12, [33], { "hp": 26262, "atk": 3223, "def": 323, "md": 3064, "mr": 333 }),
    new floorInfo(179, false, 12, [33], { "hp": 26666, "atk": 3236, "def": 323, "md": 3080, "mr": 333 }),
    new floorInfo(180, true, 3, [34], { "hp": 30000, "atk": 3800, "def": 86, "md": 3400, "mr": 72 }),
    new floorInfo(181, false, 12, [33, 35, 37], { "hp": 27200, "atk": 3250, "def": 325, "md": 3100, "mr": 342 }),
    new floorInfo(182, false, 12, [33, 35, 37], { "hp": 27700, "atk": 3273, "def": 327, "md": 3123, "mr": 344 }),
    new floorInfo(183, false, 12, [33, 35, 37], { "hp": 28200, "atk": 3300, "def": 330, "md": 3150, "mr": 347 }),
    new floorInfo(184, false, 12, [33, 35, 37], { "hp": 28760, "atk": 3325, "def": 333, "md": 3200, "mr": 350 }),
    new floorInfo(185, true, 3, [36], { "hp": 27440, "atk": 3026, "def": 324, "md": 3427, "mr": 386 }),
    new floorInfo(186, false, 12, [35, 37], { "hp": 29000, "atk": 3367, "def": 356, "md": 3240, "mr": 316 }),
    new floorInfo(187, false, 12, [35, 37], { "hp": 29400, "atk": 3389, "def": 360, "md": 3270, "mr": 320 }),
    new floorInfo(188, false, 12, [35, 37], { "hp": 29780, "atk": 3400, "def": 364, "md": 3288, "mr": 323 }),
    new floorInfo(189, false, 12, [35, 37], { "hp": 30000, "atk": 3412, "def": 367, "md": 3300, "mr": 325 }),
    new floorInfo(190, true, 3, [38], { "hp": 27120, "atk": 3314, "def": 500, "md": 3127, "mr": 500 }),
    new floorInfo(191, true, 3, [39], { "hp": 28390, "atk": 3326, "def": 312, "md": 3607, "mr": 392 }),
    new floorInfo(192, true, 3, [40], { "hp": 28450, "atk": 3671, "def": 397, "md": 3434, "mr": 347 }),
    new floorInfo(193, true, 3, [41], { "hp": 28620, "atk": 3402, "def": 356, "md": 3737, "mr": 400 }),
    new floorInfo(194, true, 3, [42], { "hp": 28000, "atk": 3800, "def": 420, "md": 3800, "mr": 420, "br": 0.25 }),
    new floorInfo(195, true, 3, [43], { "hp": 28440, "atk": 3636, "def": 340, "md": 3912, "mr": 390 }),
    new floorInfo(196, true, 3, [44], { "hp": 29280, "atk": 3758, "def": 362, "md": 3832, "mr": 400 }),
    new floorInfo(197, true, 3, [45], { "hp": 30000, "atk": 3407, "def": 367, "md": 3852, "mr": 392, "cr": 0.25 }),
    new floorInfo(198, true, 3, [46], { "hp": 30800, "atk": 3534, "def": 375, "md": 3927, "mr": 400 }),
    new floorInfo(199, true, 3, [47], { "hp": 33600, "atk": 3578, "def": 322, "md": 3811, "mr": 359 }),
    new floorInfo(200, true, 3, [48], { "hp": 33070, "atk": 3797, "def": 368, "md": 3967, "mr": 406 }),

    // Hardcore 201-300
    new floorInfo(201, false, 15, [0, 1, 2], { "hp": 34000, "atk": 3727, "def": 364, "md": 4000, "mr": 383 }),
    new floorInfo(202, false, 15, [0, 1, 2], { "hp": 34670, "atk": 3783, "def": 366, "md": 4065, "mr": 384 }),
    new floorInfo(203, false, 15, [0, 1, 2, 3], { "hp": 35245, "atk": 3807, "def": 369, "md": 4128, "mr": 386 }),
    new floorInfo(204, false, 15, [0, 1, 2, 3], { "hp": 35985, "atk": 3833, "def": 372, "md": 4167, "mr": 388 }),
    new floorInfo(205, true, 5, [4], { "hp": 36170, "atk": 4313, "def": 384, "md": 3628, "mr": 347, "shield": 3200 }),
    new floorInfo(206, false, 15, [0, 1, 2, 3, 5, 6], { "hp": 36472, "atk": 4373, "def": 373, "md": 3934, "mr": 389 }),
    new floorInfo(207, false, 15, [0, 1, 2, 3, 5, 6], { "hp": 37080, "atk": 4417, "def": 375, "md": 4056, "mr": 390 }),
    new floorInfo(208, false, 15, [0, 1, 2, 3, 5, 6], { "hp": 37864, "atk": 4492, "def": 376, "md": 4134, "mr": 392 }),
    new floorInfo(209, false, 15, [0, 1, 2, 3, 5, 6], { "hp": 38416, "atk": 4573, "def": 379, "md": 4207, "mr": 393 }),
    new floorInfo(210, true, 5, [7], { "hp": 38980, "atk": 4672, "def": 382, "md": 4274, "mr": 363 }),
    new floorInfo(211, false, 15, [3, 5, 6, 8], { "hp": 39393, "atk": 4774, "def": 362, "md": 4584, "mr": 336 }),
    new floorInfo(212, false, 15, [3, 5, 6, 8], { "hp": 40174, "atk": 4866, "def": 363, "md": 4646, "mr": 340 }),
    new floorInfo(213, false, 15, [3, 5, 6, 8], { "hp": 41874, "atk": 4896, "def": 365, "md": 4716, "mr": 350 }),
    new floorInfo(214, false, 15, [3, 5, 6, 8], { "hp": 42474, "atk": 4943, "def": 367, "md": 4765, "mr": 358 }),
    new floorInfo(215, true, 5, [9], { "hp": 42570, "atk": 5000, "def": 366, "md": 4564, "mr": 387 }),
    new floorInfo(216, false, 15, [10, 11], { "hp": 43080, "atk": 4721, "def": 371, "md": 5033, "mr": 397 }),
    new floorInfo(217, false, 15, [10, 11], { "hp": 43880, "atk": 4802, "def": 373, "md": 5092, "mr": 398 }),
    new floorInfo(218, false, 15, [10, 11], { "hp": 44230, "atk": 4884, "def": 375, "md": 5146, "mr": 399 }),
    new floorInfo(219, false, 15, [10, 11], { "hp": 44590, "atk": 4963, "def": 377, "md": 5215, "mr": 400 }),
    new floorInfo(220, true, 5, [12], { "hp": 46120, "atk": 5160, "def": 400, "md": 5160, "mr": 400 }),
    new floorInfo(221, false, 15, [10, 11, 13, 15], { "hp": 46920, "atk": 4923, "def": 360, "md": 5262, "mr": 386 }),
    new floorInfo(222, false, 15, [10, 11, 13, 15], { "hp": 47650, "atk": 5010, "def": 367, "md": 5320, "mr": 388 }),
    new floorInfo(223, false, 15, [10, 11, 13, 15], { "hp": 48000, "atk": 5087, "def": 369, "md": 5396, "mr": 389 }),
    new floorInfo(224, false, 15, [10, 11, 13, 15], { "hp": 48500, "atk": 5146, "def": 370, "md": 5458, "mr": 390 }),
    new floorInfo(225, true, 5, [14], { "hp": 45440, "atk": 5754, "def": 387, "md": 5754, "mr": 387, "shield": 4000 }),
    new floorInfo(226, false, 15, [15], { "hp": 47200, "atk": 5187, "def": 360, "md": 5688, "mr": 390 }),
    new floorInfo(227, false, 15, [15], { "hp": 47640, "atk": 5238, "def": 362, "md": 5731, "mr": 391 }),
    new floorInfo(228, false, 15, [15], { "hp": 47890, "atk": 5304, "def": 366, "md": 5807, "mr": 393 }),
    new floorInfo(229, false, 15, [15], { "hp": 48430, "atk": 5394, "def": 369, "md": 5888, "mr": 395 }),
    new floorInfo(230, true, 5, [16], { "hp": 47880, "atk": 5956, "def": 416, "md": 5956, "mr": 379 }),
    new floorInfo(231, false, 15, [17], { "hp": 48260, "atk": 5400, "def": 316, "md": 6000, "mr": 410 }),
    new floorInfo(232, false, 15, [17], { "hp": 48670, "atk": 5477, "def": 318, "md": 6089, "mr": 411 }),
    new floorInfo(233, false, 15, [17], { "hp": 48999, "atk": 5526, "def": 321, "md": 6154, "mr": 412 }),
    new floorInfo(234, false, 15, [17], { "hp": 49260, "atk": 5613, "def": 325, "md": 6219, "mr": 414 }),
    new floorInfo(235, true, 5, [18], { "hp": 48720, "atk": 6424, "def": 383, "md": 6073, "mr": 402 }),
    new floorInfo(236, false, 15, [17, 19], { "hp": 50000, "atk": 5967, "def": 332, "md": 6395, "mr": 395 }),
    new floorInfo(237, false, 15, [17, 19], { "hp": 50650, "atk": 6047, "def": 336, "md": 6450, "mr": 397 }),
    new floorInfo(238, false, 15, [17, 19], { "hp": 51320, "atk": 6108, "def": 341, "md": 6527, "mr": 400 }),
    new floorInfo(239, false, 15, [17, 19], { "hp": 51620, "atk": 6213, "def": 350, "md": 6604, "mr": 402 }),
    new floorInfo(240, true, 5, [20], { "hp": 50560, "atk": 6246, "def": 337, "md": 6833, "mr": 408 }),
    new floorInfo(241, false, 15, [19, 22], { "hp": 49530, "atk": 6816, "def": 426, "md": 6036, "mr": 386, "shield": 2400 }),
    new floorInfo(242, false, 15, [19, 22], { "hp": 49980, "atk": 6846, "def": 430, "md": 6112, "mr": 387, "shield": 2560 }),
    new floorInfo(243, false, 15, [19, 22], { "hp": 49350, "atk": 6875, "def": 434, "md": 6174, "mr": 391, "shield": 2720 }),
    new floorInfo(244, false, 15, [19, 22], { "hp": 49780, "atk": 6917, "def": 437, "md": 6219, "mr": 395, "shield": 2880 }),
    new floorInfo(245, true, 5, [21], { "hp": 51840, "atk": 6798, "def": 362, "md": 7236, "mr": 402 }),
    new floorInfo(246, false, 15, [22, 24], { "hp": 50240, "atk": 7000, "def": 440, "md": 6300, "mr": 400, "shield": 3000 }),
    new floorInfo(247, false, 15, [22, 24], { "hp": 50796, "atk": 7041, "def": 442, "md": 6366, "mr": 403, "shield": 3200 }),
    new floorInfo(248, false, 15, [22, 24], { "hp": 51224, "atk": 7083, "def": 444, "md": 6404, "mr": 405, "shield": 3400 }),
    new floorInfo(249, false, 15, [22, 24], { "hp": 51830, "atk": 7117, "def": 446, "md": 6470, "mr": 408, "shield": 3600 }),
    new floorInfo(250, true, 5, [23], { "hp": 53860, "atk": 7384, "def": 384, "md": 7512, "mr": 412 }),
    new floorInfo(251, false, 15, [24, 26], { "hp": 54220, "atk": 7309, "def": 448, "md": 7046, "mr": 410 }),
    new floorInfo(252, false, 15, [24, 26], { "hp": 54960, "atk": 7333, "def": 450, "md": 7105, "mr": 413 }),
    new floorInfo(253, false, 15, [24, 26], { "hp": 55610, "atk": 7351, "def": 451, "md": 7155, "mr": 415 }),
    new floorInfo(254, false, 15, [24, 26], { "hp": 56180, "atk": 7370, "def": 452, "md": 7187, "mr": 418 }),
    new floorInfo(255, true, 5, [25], { "hp": 55780, "atk": 7333, "def": 392, "md": 7777, "mr": 420 }),
    new floorInfo(256, false, 15, [26], { "hp": 57140, "atk": 7470, "def": 453, "md": 7199, "mr": 420 }),
    new floorInfo(257, false, 15, [26], { "hp": 57770, "atk": 7493, "def": 454, "md": 7223, "mr": 422 }),
    new floorInfo(258, false, 15, [26], { "hp": 58220, "atk": 7510, "def": 455, "md": 7275, "mr": 424 }),
    new floorInfo(259, false, 15, [26], { "hp": 58790, "atk": 7532, "def": 456, "md": 7302, "mr": 425 }),
    new floorInfo(260, true, 5, [27], { "hp": 57020, "atk": 7544, "def": 436, "md": 7236, "mr": 464, "shield": 4000 }),
    new floorInfo(261, false, 15, [28], { "hp": 60610, "atk": 7383, "def": 376, "md": 7902, "mr": 396 }),
    new floorInfo(262, false, 15, [28], { "hp": 61110, "atk": 7417, "def": 380, "md": 7972, "mr": 398 }),
    new floorInfo(263, false, 15, [28], { "hp": 61720, "atk": 7453, "def": 383, "md": 8021, "mr": 399 }),
    new floorInfo(264, false, 15, [28], { "hp": 62226, "atk": 7495, "def": 385, "md": 8083, "mr": 400 }),
    new floorInfo(265, true, 5, [29], { "hp": 63330, "atk": 7753, "def": 364, "md": 8000, "mr": 406 }),
    new floorInfo(266, false, 15, [28, 30], { "hp": 63780, "atk": 7545, "def": 386, "md": 8133, "mr": 402 }),
    new floorInfo(267, false, 15, [28, 30], { "hp": 64250, "atk": 7586, "def": 388, "md": 8171, "mr": 403 }),
    new floorInfo(268, false, 15, [28, 30], { "hp": 64810, "atk": 7633, "def": 390, "md": 8219, "mr": 404 }),
    new floorInfo(269, false, 15, [28, 30], { "hp": 65270, "atk": 7680, "def": 392, "md": 8257, "mr": 406 }),
    new floorInfo(270, true, 5, [31], { "hp": 64700, "atk": 8376, "def": 450, "md": 7947, "mr": 430 }),
    new floorInfo(271, false, 15, [28, 30], { "hp": 65860, "atk": 8146, "def": 395, "md": 8532, "mr": 422 }),
    new floorInfo(272, false, 15, [28, 30], { "hp": 66140, "atk": 8205, "def": 396, "md": 8577, "mr": 424 }),
    new floorInfo(273, false, 15, [28, 30], { "hp": 66666, "atk": 8228, "def": 400, "md": 8600, "mr": 424 }),
    new floorInfo(274, false, 15, [28, 30], { "hp": 67070, "atk": 8289, "def": 403, "md": 8640, "mr": 427 }),
    new floorInfo(275, true, 5, [32], { "hp": 66666, "atk": 7777, "def": 333, "md": 8888, "mr": 444 }),
    new floorInfo(276, false, 15, [33], { "hp": 67680, "atk": 9100, "def": 382, "md": 8484, "mr": 407 }),
    new floorInfo(277, false, 15, [33], { "hp": 68240, "atk": 9133, "def": 385, "md": 8533, "mr": 409 }),
    new floorInfo(278, false, 15, [33], { "hp": 68740, "atk": 9153, "def": 387, "md": 8592, "mr": 410 }),
    new floorInfo(279, false, 15, [33], { "hp": 69000, "atk": 9186, "def": 390, "md": 8631, "mr": 411 }),
    new floorInfo(280, true, 5, [34], { "hp": 72000, "atk": 12000, "def": 125, "md": 11000, "mr": 125 }),
    new floorInfo(281, false, 15, [33, 35, 37], { "hp": 69420, "atk": 9240, "def": 393, "md": 8821, "mr": 414 }),
    new floorInfo(282, false, 15, [33, 35, 37], { "hp": 69790, "atk": 9273, "def": 395, "md": 8877, "mr": 415 }),
    new floorInfo(283, false, 15, [33, 35, 37], { "hp": 70120, "atk": 9304, "def": 397, "md": 8919, "mr": 416 }),
    new floorInfo(284, false, 15, [33, 35, 37], { "hp": 70630, "atk": 9333, "def": 400, "md": 8960, "mr": 418 }),
    new floorInfo(285, true, 5, [36], { "hp": 69420, "atk": 8536, "def": 384, "md": 9687, "mr": 402 }),
    new floorInfo(286, false, 15, [35, 37], { "hp": 71250, "atk": 9379, "def": 400, "md": 9000, "mr": 420 }),
    new floorInfo(287, false, 15, [35, 37], { "hp": 71717, "atk": 9404, "def": 401, "md": 9048, "mr": 422 }),
    new floorInfo(288, false, 15, [35, 37], { "hp": 72400, "atk": 9433, "def": 403, "md": 9077, "mr": 424 }),
    new floorInfo(289, false, 15, [35, 37], { "hp": 73000, "atk": 9461, "def": 404, "md": 9114, "mr": 425 }),
    new floorInfo(290, true, 5, [38], { "hp": 60120, "atk": 8000, "def": 800, "md": 7465, "mr": 800 }),
    new floorInfo(291, true, 5, [39], { "hp": 74380, "atk": 8888, "def": 385, "md": 9999, "mr": 412 }),
    new floorInfo(292, true, 5, [40], { "hp": 74840, "atk": 10627, "def": 421, "md": 9527, "mr": 397 }),
    new floorInfo(293, true, 5, [41], { "hp": 75620, "atk": 10402, "def": 386, "md": 11329, "mr": 420 }),
    new floorInfo(294, true, 5, [42], { "hp": 72000, "atk": 12000, "def": 420, "md": 12000, "mr": 420, "br": 0.25 }),
    new floorInfo(295, true, 5, [43], { "hp": 74280, "atk": 11636, "def": 364, "md": 12812, "mr": 400 }),
    new floorInfo(296, true, 5, [44], { "hp": 78280, "atk": 12958, "def": 396, "md": 13612, "mr": 423 }),
    new floorInfo(297, true, 5, [45], { "hp": 80760, "atk": 13407, "def": 347, "md": 14352, "mr": 362, "cr": 0.25 }),
    new floorInfo(298, true, 5, [46], { "hp": 80808, "atk": 14000, "def": 420, "md": 15000, "mr": 460 }),
    new floorInfo(299, true, 5, [47], { "hp": 88470, "atk": 14578, "def": 367, "md": 15205, "mr": 424 }),
    new floorInfo(300, true, 5, [48], { "hp": 99999, "atk": 18250, "def": 464, "md": 19999, "mr": 518 }),
];

// Hidden Dungeon Floors (1-20) — isolated from normal progression, accessed via entry items
export const hiddenFloors: floorInfo[] = [
    new floorInfo(0, false, 0, [], {}),
    new floorInfo(1, true, 5, [49], { "hp": 150000, "atk": 22000, "def": 660, "md": 25000, "mr": 660, "cr": 0.4, "cd": 1.5, "shield": 2000 }),
    new floorInfo(2, true, 5, [50], { "hp": 150000, "atk": 22000, "def": 660, "md": 25000, "mr": 660, "cr": 0.4, "cd": 1.5, "shield": 2000 }),
    new floorInfo(3, true, 5, [51], { "hp": 110000, "atk": 22000, "def": 660, "md": 22000, "mr": 660, "cr": 0.4, "cd": 1.5 }),
    new floorInfo(4, true, 5, [52], { "hp": 150000, "atk": 25000, "def": 625, "md": 27000, "mr": 625, "cr": 0.45, "cd": 1.6 }),
    new floorInfo(5, true, 5, [53], { "hp": 150000, "atk": 26000, "def": 650, "md": 28000, "mr": 650, "cr": 0.45, "cd": 1.6 }),
    new floorInfo(6, true, 5, [54], { "hp": 120000, "atk": 26000, "def": 675, "md": 26000, "mr": 675, "cr": 0.45, "cd": 1.6 }),
    new floorInfo(7, true, 5, [55], { "hp": 150000, "atk": 26000, "def": 700, "md": 26000, "mr": 700, "cr": 0.48, "cd": 1.65 }),
    new floorInfo(8, true, 5, [56], { "hp": 135000, "atk": 26000, "def": 700, "md": 26000, "mr": 700, "cr": 0.48, "cd": 1.65 }),
    new floorInfo(9, true, 5, [57], { "hp": 140000, "atk": 26000, "def": 700, "md": 26000, "mr": 700, "cr": 0.48, "cd": 1.65 }),
    new floorInfo(10, true, 5, [58], { "hp": 145000, "atk": 26000, "def": 700, "md": 26000, "mr": 700, "cr": 0.5, "cd": 1.7 }),
    new floorInfo(11, true, 5, [59], { "hp": 100000, "atk": 26000, "def": 700, "md": 30000, "mr": 700, "cr": 0.5, "cd": 1.7 }),
    new floorInfo(12, true, 5, [60], { "hp": 100000, "atk": 26000, "def": 700, "md": 30000, "mr": 700, "cr": 0.5, "cd": 1.7 }),
    new floorInfo(13, true, 5, [61], { "hp": 160000, "atk": 26000, "def": 725, "md": 30000, "mr": 725, "cr": 0.55, "cd": 1.75 }),
    new floorInfo(14, true, 5, [62], { "hp": 80000, "atk": 26000, "def": 725, "md": 30000, "mr": 725, "cr": 0.55, "cd": 1.75 }),
    new floorInfo(15, true, 5, [63], { "hp": 200000, "atk": 28000, "def": 725, "md": 30000, "mr": 725, "cr": 0.55, "cd": 1.75 }),
    new floorInfo(16, true, 5, [64], { "hp": 175000, "atk": 37000, "def": 725, "md": 39000, "mr": 725, "cr": 0.55, "cd": 1.8 }),
    new floorInfo(17, true, 5, [65], { "hp": 180000, "atk": 38000, "def": 725, "md": 38000, "mr": 725, "cr": 0.6, "cd": 1.8 }),
    new floorInfo(18, true, 5, [66], { "hp": 130000, "atk": 34000, "def": 725, "md": 34000, "mr": 725, "cr": 0.6, "cd": 1.8 }),
    new floorInfo(19, true, 5, [67], { "hp": 190000, "atk": 40000, "def": 1000, "md": 42000, "mr": 1050, "cr": 0.48, "cd": 1.86, "shield": 14000 }),
    new floorInfo(20, true, 5, [68], { "hp": 195000, "atk": 41000, "def": 1025, "md": 43000, "mr": 1075, "cr": 0.49, "cd": 1.88, "shield": 14500 }),
];

// Loot Drops
for (const enemy of enemies) {
    if (!enemy.loot.length) console.log(`${enemy.id}) ${enemy.name} missing loot`);
};

// Floor EP's
// function cat1(num) {
//     if (num > 1) return 1;
//     if (num < 0) return 0;
//     return num;
// };

// function getEP(id, hp, atk, def, md=atk, mr=def, cd=1.25, cr=0.18, dodge=0.1) {
//     return Math.floor(((1/(1-dodge))*(hp/Math.pow(0.99895,Math.max(def, mr))) / (200/(Math.max(atk, md)*(1+(cat1(cr)*(cd-1))))))*100) / 100;
// };

// for (const floor of floors) {
//     if (!floor.floor) continue;
//     const fl = floor.stats(floor.monster);
//     if (fl.hp > 180) console.log(getEP(0, fl.hp, fl.atk, fl.def, fl.md, fl.mr, fl.cd, fl.cr, fl.dodge))
// };
