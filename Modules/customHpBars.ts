
type hpBarComponents = {
    start: {
        empty: string;
        hp_only: string;
        mana_only: string;
        full: string;
    };
    middle: {
        empty: string;
        hp_only: string;
        mana_only: string;
        full: string;
    };
    end: {
        empty: string;
        hp_only: string;
        mana_only: string;
        full: string;
    };
};

export default class CustomHpBar {
    private _name: string;
    private _id: number;
    private _color: number;
    private _bar: hpBarComponents;

    constructor(name: string, id: number, color: number, bar: hpBarComponents) {
        this._name = name;
        this._id = id;
        this._color = color;
        this._bar = bar;
    };

    get name() {
        return this._name;
    };
    get id() {
        return this._id;
    };
    get color() {
        return this._color;
    };
    get bar() {
        return this._bar;
    };

    getHpBar(hp: number, mana: number) {
        let bar = "";
        if (hp > 0 && mana > 0) bar += this._bar.start.full;
        else if (hp > 0) bar += this._bar.start.hp_only;
        else if (mana > 0) bar += this._bar.start.mana_only;
        else return this._bar.start.empty + this._bar.middle.empty.repeat(8) + this._bar.end.empty;

        hp > 0.1 ? hp -= 0.1 : hp = 0;
        mana > 0.1 ? mana -= 0.1 : mana = 0;
        let ret = 8;
        while (ret--) {
            if (hp && mana) bar += this._bar.middle.full;
            else if (hp) bar += this._bar.middle.hp_only;
            else if (mana) bar += this._bar.middle.mana_only;
            else bar += this._bar.middle.empty;
            hp > 0.1 ? hp -= 0.1 : hp = 0;
            mana > 0.1 ? mana -= 0.1 : mana = 0;
        };

        if (hp && mana) bar += this._bar.end.full;
        else if (hp) bar += this._bar.end.hp_only;
        else if (mana) bar += this._bar.end.mana_only;
        else bar += this._bar.end.empty;
        return bar;
    };

};

export const customHpBars: CustomHpBar[] = [
    // new CustomHpBar("Default", 0, 0x000000, {
    //     start: { empty: "<:dbl:944322994585612319>", hp_only: "<:dblh:944322994895990855>", mana_only: "<:dblm:944322994971476038>", full: "<:dblhm:944322994749210735>" },
    //     middle: { empty: "<:db:944322995067957288>", hp_only: "<:dbh:944322995336409128>", mana_only: "<:dbm:944322995088916541>", full: "<:dbhm:944322994942144542>" },
    //     end: { empty: "<:dbr:944322994778554400>", hp_only: "<:dbrh:944322995122503750>", mana_only: "<:dbrm:944322995135086602>", full: "<:dbrhm:944322997144158318>" },
    // }),
    new CustomHpBar("Default", 0, 0x000000, {
        start: { empty: "<:dbl:944322994585612319>", hp_only: "<:dblh:944322994895990855>", mana_only: "<:dblm:944322994971476038>", full: "<:dblhm:944322994749210735>" },
        middle: { empty: "<:db:944322995067957288>", hp_only: "<:dbh:944322995336409128>", mana_only: "<:dbm:944322995088916541>", full: "<:dbhm:944322994942144542>" },
        end: { empty: "<:dbr:944322994778554400>", hp_only: "<:dbrh:944322995122503750>", mana_only: "<:dbrm:944322995135086602>", full: "<:dbrhm:944322997144158318>" },
    }),

    new CustomHpBar("Coffee Brew", 1, 0xe0c4ac, {
        start: { empty: "<:dbl:1408770662310482020>", hp_only: "<:dblh:1408770639711436860>", mana_only: "<:dblm:1408770644761378928>", full: "<:dblhm:1408770642790056107>" },
        middle: { empty: "<:db:1408770656207765505>", hp_only: "<:dbh:1408770658497855558>", mana_only: "<:dbm:1408770646871248998>", full: "<:dbhm:1408770660452270201>" },
        end: { empty: "<:dbr:1408770648666279976>", hp_only: "<:dbrh:1408770650117636127>", mana_only: "<:dbrm:1408770654655873134>", full: "<:dbrhm:1408770652525035530>" },
    }),

    new CustomHpBar("Pinkish Fantasy", 2, 0xffc0cb, {
        start: { empty: "<:dbl:1408775597869760532>", hp_only: "<:dblh:1408775599446691972>", mana_only: "<:dblm:1408775585567608944>", full: "<:dblhm:1408775583281844375>" },
        middle: { empty: "<:db:1408775592052133988>", hp_only: "<:dbh:1408775594249814066>", mana_only: "<:dbm:1408775587924938903>", full: "<:dbhm:1408775596171071608>" },
        end: { empty: "<:dbr:1408775589745262664>", hp_only: "<:dbrh:1408775547865141340>", mana_only: "<:dbrm:1408775552986382428>", full: "<:dbrhm:1408775550213816341>" },
    }),

    new CustomHpBar("Golden Grasslands", 3, 0x0057b7, {
        start: { empty: "<:dbl:1408905623290253312>", hp_only: "<:dblh:1408905624980553799>", mana_only: "<:dblm:1408905603358658580>", full: "<:dblhm:1408905627148877905>" },
        middle: { empty: "<:db:1408905617632137356>", hp_only: "<:dbh:1408905619901120674>", mana_only: "<:dbm:1408905605242028192>", full: "<:dbhm:1408905621637435464>" },
        end: { empty: "<:dbr:1408905606831538226>", hp_only: "<:dbrh:1408905609155182623>", mana_only: "<:dbrm:1408905614238814258>", full: "<:dbrhm:1408905611818700872>" },
    }),

    new CustomHpBar("Falling Leaves", 4, 0xe78700, {
        start: { empty: "<:dbl:1412184144393539694>", hp_only: "<:dblh:1412184147841257502>", mana_only: "<:dblm:1412184113389109419>", full: "<:dblhm:1412184151557406834>" },
        middle: { empty: "<:db:1412184133299605545>", hp_only: "<:dbh:1412184137711751239>", mana_only: "<:dbm:1412184116241236068>", full: "<:dbhm:1412184140706480269>" },
        end: { empty: "<:dbr:1412184120683008161>", hp_only: "<:dbrh:1412184124822913235>", mana_only: "<:dbrm:1412184130208272434>", full: "<:dbrhm:1412184127507140788>" },
    }),

    new CustomHpBar("Autumn Leaves", 5, 0xa0522d, {
        start: { empty: "<:dbl:1415266537748828203>", hp_only: "<:dblh:1415266542815285268>", mana_only: "<:dblm:1415266553150046259>", full: "<:dblhm:1415266548976713882>" },
        middle: { empty: "<:db:1415266524532314272>", hp_only: "<:dbh:1415266531268366437>", mana_only: "<:dbm:1415266558237868052>", full: "<:dbhm:1415266535798476890>" },
        end: { empty: "<:dbr:1415266560745934848>", hp_only: "<:dbrh:1415266565607129141>", mana_only: "<:dbrm:1415266578114674842>", full: "<:dbrhm:1415266572775198750>" },
    }),

    new CustomHpBar("Velvet Night", 6, 0xae0303, {
        start: { empty: "<:dbl:1415266537748828203>", hp_only: "<:dblh:1431679718356287619>", mana_only: "<:dblm:1431679624512929934>", full: "<:dblhm:1431679721292435617>" },
        middle: { empty: "<:db:1415266524532314272>", hp_only: "<:dbh:1431679710726717500>", mana_only: "<:dbm:1431679627042226236>", full: "<:dbhm:1431679712937382049>" },
        end: { empty: "<:dbr:1415266560745934848>", hp_only: "<:dbrh:1431679631358038077>", mana_only: "<:dbrm:1431679697766449314>", full: "<:dbrhm:1431679641524899871>" },
    }),

    new CustomHpBar("Poison Silk", 7, 0x00c125, {
        start: { empty: "<:dbl:1431960329780330496>", hp_only: "<:dblh:1431960334226423909>", mana_only: "<:dblm:1431960342707306597>", full: "<:dblhm:1431960338282188832>" },
        middle: { empty: "<:db:1431960311946149918>", hp_only: "<:dbh:1431960318099066890>", mana_only: "<:dbm:1431960345550782615>", full: "<:dbhm:1431960324239790122>" },
        end: { empty: "<:dbr:1431965091603026010>", hp_only: "<:dbrh:1431961483490623509>", mana_only: "<:dbrm:1431961475668377651>", full: "<:dbrhm:1431961487446118454>" },
    }),

    new CustomHpBar("Pumpkin Parade", 8, 0xff6400, {
        start: { empty: "<:dbl:1431968892984754277>", hp_only: "<:dblh:1431968897409618082>", mana_only: "<:dblm:1431968903143227452>", full: "<:dblhm:1431968900697817148>" },
        middle: { empty: "<:db:1431968923389001738>", hp_only: "<:dbh:1431968885418233966>", mana_only: "<:dbm:1431968906444013659>", full: "<:dbhm:1431968890317045851>" },
        end: { empty: "<:dbr:1431968909585809488>", hp_only: "<:dbrh:1431968913683386452>", mana_only: "<:dbrm:1431968920197136394>", full: "<:dbrhm:1431968917051674755>" },
    }),

    new CustomHpBar("Winter Brew", 9, 0x83b6ff, {
        start: { empty: "<:dbl:1415266537748828203>", hp_only: "<:dblh:1452624226044608562>", mana_only: "<:dblm:1452624231941668914>", full: "<:dblhm:1452624229496258620>" },
        middle: { empty: "<:db:1415266524532314272>", hp_only: "<:dbh:1452624218176094248>", mana_only: "<:dbm:1452624233892020224>", full: "<:dbhm:1452624221086945320>" },
        end: { empty: "<:dbr:1415266560745934848>", hp_only: "<:dbrh:1452624240309305356>", mana_only: "<:dbrm:1452624295078395904>", full: "<:dbrhm:1452624292394045520>" },
    }),

    new CustomHpBar("Lucky Ribbon", 10, 0x1a0000, {
        start: { empty: "<:dbl:1452627831417864315>", hp_only: "<:dblh:1452627837256470538>", mana_only: "<:dblm:1452627834232242206>", full: "<:dblhm:1452627828435714099>" },
        middle: { empty: "<:db:1452627856818438175>", hp_only: "<:dbh:1452627862799650848>", mana_only: "<:dbm:1452627860195115146>", full: "<:dbhm:1452627854096470178>" },
        end: { empty: "<:dbr:1452627843887530044>", hp_only: "<:dbrh:1452627850979971147>", mana_only: "<:dbrm:1452627846928400589>", full: "<:dbrhm:1452627840871829585>" },
    }),

    new CustomHpBar("Padoru", 11, 0x0069db, {
        start: { empty: "<:dbl:1415266537748828203>", hp_only: "<a:dblh:1452628774544998460>", mana_only: "<a:dblm:1452628781339512915>", full: "<a:dblhm:1452628778118414398>" },
        middle: { empty: "<:db:1415266524532314272>", hp_only: "<a:dbh:1452628798871830630>", mana_only: "<a:dbm:1452628785210855516>", full: "<a:dbhm:1452628804173562018>" },
        end: { empty: "<:dbr:1415266560745934848>", hp_only: "<a:dbrh:1452628787396218890>", mana_only: "<a:dbrm:1452628794920927343>", full: "<a:dbrhm:1452628791510696028>" },
    }),

    new CustomHpBar("Neon Heartbeats", 12, 0xff3bad, {
        start: { empty: "<:dbl:1415266537748828203>", hp_only: "<:dblh:1472230710839345304>", mana_only: "<:dblm:1472230715927036189>", full: "<:dblhm:1472230713742069852>" },
        middle: { empty: "<:db:1415266524532314272>", hp_only: "<:dbh:1472230705953247264>", mana_only: "<:dbm:1472230718342959176>", full: "<:dbhm:1472230708226297927>" },
        end: { empty: "<:dbr:1415266560745934848>", hp_only: "<:dbrh:1472230721086029835>", mana_only: "<:dbrm:1472230703340191989>", full: "<:dbrhm:1472230700584538275>" },
    }),

    new CustomHpBar("Cupid's Pulse", 13, 0x31013c, {
        start: { empty: "<:dbl:1472231799647109162>", hp_only: "<:dblh:1472231763580551248>", mana_only: "<:dblm:1472231771398734017>", full: "<:dblhm:1472231768177512538>" },
        middle: { empty: "<:db:1472231789383913482>", hp_only: "<:dbh:1472231792743551138>", mana_only: "<:dbm:1472231774544334954>", full: "<:dbhm:1472231796153384971>" },
        end: { empty: "<:dbr:1472231777501446316>", hp_only: "<:dbrh:1472231780424749118>", mana_only: "<:dbrm:1472231786535715049>", full: "<:dbrhm:1472231783402836165>" },
    }),

    new CustomHpBar("Floating Easter", 14, 0xccff41, {
        start: { empty: "<:dbl:1415266537748828203>", hp_only: "<:dblh:1490347466808365127>", mana_only: "<:dblm:1490347477667283055>", full: "<:dblhm:1490347475092111601>" },
        middle: { empty: "<:db:1415266524532314272>", hp_only: "<:dbh:1490347493421223987>", mana_only: "<:dbm:1490347480137601164>", full: "<:dbhm:1490347463746261032>" },
        end: { empty: "<:dbr:1415266560745934848>", hp_only: "<:dbrh:1490347482754842684>", mana_only: "<:dbrm:1490347489671254057>", full: "<:dbrhm:1490347487347605717>" },
    }),

    new CustomHpBar("Bunny Dash", 15, 0xe5e1e0, {
        start: { empty: "<:dbl:1415266537748828203>", hp_only: "<a:dblh:1490348688751460412>", mana_only: "<:dblm:944322994971476038>", full: "<a:drlhm:1490348697261703261>" },
        middle: { empty: "<:db:1415266524532314272>", hp_only: "<a:dbh:1490348699262386346>", mana_only: "<:dbm:944322995088916541>", full: "<a:dbhm:1490348686566359183>" },
        end: { empty: "<:dbr:1415266560745934848>", hp_only: "<a:dbrh:1490348691394007061>", mana_only: "<:dbrm:944322995135086602>", full: "<a:dbrhm:1490348694153723966>" },
    }),

    new CustomHpBar("Beach Break", 16, 0x71c9ff, {
        start: { empty: "<:dbl:1415266537748828203>", hp_only: "<:dblh:1516036453832986724>", mana_only: "<:dblm:1516036468005667127>", full: "<:dblhm:1516036461298843760>" },
        middle: { empty: "<:db:1415266524532314272>", hp_only: "<:dbh:1516036494320468039>", mana_only: "<:dbm:1516036475429585019>", full: "<:dbhm:1516036499924062238>" },
        end: { empty: "<:dbr:1415266560745934848>", hp_only: "<:dbrh:1516036477870669934>", mana_only: "<:dbrm:1516036492366053486>", full: "<:dbrhm:1516036484669505597>" }
    }),

    new CustomHpBar("Liminal Clover", 17, 0xa8a7a2, {
        start: { empty: "<:dbl:1512302196551848046>", hp_only: "<:dblh:1512302238280978463>", mana_only: "<:dblm:1512302261416624188>", full: "<:dblhm:1512302294308491284>" },
        middle: { empty: "<:db:1512302332312944650>", hp_only: "<:dbh:1512302356832977136>", mana_only: "<:dbm:1512302397160947864>", full: "<:dbhm:1512302426433257554>" },
        end: { empty: "<:dbr:1512302468338548917>", hp_only: "<:dbrh:1512302491016892416>", mana_only: "<:dbrm:1512302519194222683>", full: "<:dbrhm:1512302542602899546>" },
    }),

    new CustomHpBar("Blood Moon", 18, 0xb91c1c, {
        start: { empty: "<:dbl:1564994061268549632>", hp_only: "<:dblh:1564994028066312232>", mana_only: "<:dblm:1564994034873671740>", full: "<:dblhm:1564994032227196928>" },
        middle: { empty: "<:db:1564994052833681409>", hp_only: "<:dbh:1564994055698645032>", mana_only: "<:dbm:1564994038204203008>", full: "<:dbhm:1564994058013769888>" },
        end: { empty: "<:dbr:1564994041081364570>", hp_only: "<:dbrh:1564994043774107668>", mana_only: "<:dbrm:1564994049629491290>", full: "<:dbrhm:1564994046324244600>" },
    }),

    new CustomHpBar("Haunted Lantern", 19, 0x7349ac, {
        start: { empty: "<:dbl:1564995470185603173>", hp_only: "<:dblh:1564995473042051103>", mana_only: "<:dblm:1564995475935989780>", full: "<:dblhm:1564995478414958603>" },
        middle: { empty: "<:db:1564995462870736986>", hp_only: "<:dbh:1564995465240649738>", mana_only: "<:dbm:1564995483569496075>", full: "<:dbhm:1564995467954233456>" },
        end: { empty: "<:dbr:1564995495686832178>", hp_only: "<:dbrh:1564995498161475664>", mana_only: "<:dbrm:1564995481233399848>", full: "<:dbrhm:1564995500145512518>" },
    }),

    new CustomHpBar("Hellsylvania", 20, 0x8a0303, {
        start: { empty: "<:dbl:1564996872928501861>", hp_only: "<:dblh:1564996827290411018>", mana_only: "<:dblm:1564996834685096096>", full: "<:dblhm:1564996830838657084>" },
        middle: { empty: "<:db:1564996860702363659>", hp_only: "<:dbh:1564996865034948708>", mana_only: "<:dbm:1564996838753575023>", full: "<:dbhm:1564996869166473277>" },
        end: { empty: "<:dbr:1564996842876305551>", hp_only: "<:dbrh:1564996846735335564>", mana_only: "<:dbrm:1564996857275490374>", full: "<:dbrhm:1564996853978894417>" },
    }),

    new CustomHpBar("Pumpkin Spice", 21, 0x63c328, {
        start: { empty: "<:dbl:1565390689251098825>", hp_only: "<a:dblh:1565390668090576946>", mana_only: "<a:dblm:1565390648293458010>", full: "<a:dblhm:1565390663812382750>" },
        middle: { empty: "<:db:1565390678890913853>", hp_only: "<a:dbh:1565390676290572360>", mana_only: "<a:dbm:1565390645151924445>", full: "<a:dbhm:1565390672742056098>" },
        end: { empty: "<:dbr:1565390692304425151>", hp_only: "<a:dbrh:1565390641507205250>", mana_only: "<a:dbrm:1565390699988263012>", full: "<a:dbrhm:1565390696188346492>" },
    }),


    new CustomHpBar("Haunted Mire", 22, 0x006a6e, {
        start: { empty: "<a:dbl:1566081348349853796>", hp_only: "<a:dblh:1566081352523317398>", mana_only: "<a:dblm:1566081311007834204>", full: "<a:dblhm:1566081307870765156>" },
        middle: { empty: "<a:db:1566081334751793303>", hp_only: "<a:dbh:1566081342117249024>", mana_only: "<a:dbm:1566081314317275287>", full: "<a:dbhm:1566081345845985440>" },
        end: { empty: "<a:dbr:1566081317727113367>", hp_only: "<a:dbrh:1566081322408091698>", mana_only: "<a:dbrm:1566081330423267439>", full: "<a:dbrhm:1566081326484824214>" },
    }),

    new CustomHpBar("Soulbound", 23, 0xae0303, {
        start: { empty: "<a:dbl:1566083620366458981>", hp_only: "<a:dblh:1566083574623506525>", mana_only: "<a:dblm:1566083580185280582>", full: "<a:dblhm:1566083568621322372>" },
        middle: { empty: "<a:db:1566083583163240580>", hp_only: "<a:dbh:1566083592298434570>", mana_only: "<a:dbm:1566083596094152744>", full: "<a:dbhm:1566083587432779999>" },
        end: { empty: "<a:dbr:1566083601148411954>", hp_only: "<a:dbrh:1566083611164283131>", mana_only: "<a:dbrm:1566083615652061235>", full: "<a:dbrhm:1566083606462603294>" },
    }),

    new CustomHpBar("Stitched Spirits", 24, 0x826d8c, {
        start: { empty: "<:dbl:1566089395675860992>", hp_only: "<:dblh:1566089399651803338>", mana_only: "<:dblm:1566089408917143653>", full: "<:dblhm:1566089404492292196>" },
        middle: { empty: "<:db:1566089383424037027>", hp_only: "<:dbh:1566089387178065970>", mana_only: "<:dbm:1566089413006721266>", full: "<:dbhm:1566089391800062082>" },
        end: { empty: "<:dbr:1566089416873746432>", hp_only: "<:dbrh:1566089437128040479>", mana_only: "<:dbrm:1566089445566844929>", full: "<:dbrhm:1566089441767067769>" },
    }),

    new CustomHpBar("Aurora Waves", 25, 0x8b85b1, {
        start: { empty: "<a:dbl:1579842277398937670>", hp_only: "<a:dblh:1579842285200347259>", mana_only: "<a:dblm:1579842303890169946>", full: "<a:dblhm:1579842297414029383>" },
        middle: { empty: "<a:db:1579842359728807966>", hp_only: "<a:dbh:1579842365705814087>", mana_only: "<a:dbm:1579842311133601852>", full: "<a:dbhm:1579842373473669211>" },
        end: { empty: "<a:dbr:1579842317827834066>", hp_only: "<a:dbrh:1579842325205491742>", mana_only: "<a:dbrm:1579842337947787315>", full: "<a:dbrhm:1579842332507775026>" },
    }),

    new CustomHpBar("Snowy Sled", 26, 0xa8b0b8, {
        start: { empty: "<:dbl:1581848947742478366>", hp_only: "<:dblh:1581848909486235718>", mana_only: "<:dblm:1581848915580555264>", full: "<:dblhm:1581848912321581056>" },
        middle: { empty: "<:db:1581848931615117312>", hp_only: "<:dbh:1581848933821448202>", mana_only: "<:dbm:1581848917883101394>", full: "<:dbhm:1581848936153620623>" },
        end: { empty: "<:dbr:1581848921045606461>", hp_only: "<:dbrh:1581848923411320914>", mana_only: "<:dbrm:1581848929165775039>", full: "<:dbrhm:1581848926443544748>" },
    }),

    new CustomHpBar("Merry Wrap", 27, 0xe6b83a, {
        start: { empty: "<:dbl:1581851415549317241>", hp_only: "<:dblh:1581851418904498186>", mana_only: "<:dblm:1581851426139938817>", full: "<:dblhm:1581851423568560208>" },
        middle: { empty: "<:db:1581851441096822834>", hp_only: "<:dbh:1581851443479183480>", mana_only: "<:dbm:1581851428433960970>", full: "<:dbhm:1581851445735723038>" },
        end: { empty: "<:dbr:1581851431244402848>", hp_only: "<:dbrh:1581851434167566367>", mana_only: "<:dbrm:1581851438772916314>", full: "<:dbrhm:1581851436449402960>" },
    }),
];
