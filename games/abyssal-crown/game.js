"use strict";(()=>{
// 攻略構成。第5・第6地域の固有コンテンツは別途設計待ち。
const adventureModes = {
    short: {
        regions: [5, 5, 5, 5],
        finalRushFrom: null,
        shopMaterialQuantity: 1,
        forgeSynthesisLimit: 2,
    },
    normal: {
        regions: [7, 7, 7, 7, 7, 5],
        finalRushFrom: 36,
        shopMaterialQuantity: 1,
        forgeSynthesisLimit: 2,
    },
};
const bossRushPreparation = { healFraction: 0.25, upgrades: 1, syntheses: 2 };
function modeOf(run) { return run.mode === "normal" ? "normal" : "short"; }
function floorInfo(run) { return floorConfiguration(modeOf(run), run.floor); }
function contentRegion(run) { return Math.min(3, floorInfo(run).region); }
function tombFloor(run) { return modeOf(run) === "normal" ? 8 : 6; }
function modeName(run) { return modeOf(run) === "normal" ? "通常攻略（仮）" : "短縮攻略"; }
function shopMaterialQuantity(run) { return isInfiniteRun(run) ? infiniteSettings.shopMaterialQuantity : adventureModes[modeOf(run)].shopMaterialQuantity; }
function floorConfiguration(mode, floor) {
    const config = adventureModes[mode];
    const total = config.regions.reduce((a, b) => a + b, 0);
    if (!Number.isInteger(floor) || floor < 1 || floor > total)
        return null;
    let start = 1;
    for (let region = 0; region < config.regions.length; region++) {
        const end = start + config.regions[region] - 1;
        if (floor <= end) {
            const rush = config.finalRushFrom !== null && floor >= config.finalRushFrom;
            return { region, position: floor - start + 1, start, end, total, rush, boss: rush || floor === end };
        }
        start = end + 1;
    }
    return null;
}
const relicDescriptions = {
    "R001": "最初の攻撃の初段に威力＋5。",
    "R002": "全種類を数え、3枚目の残りコストを0にする。呼応式の王剣を直接0にすると威力93、主刃なら116。",
    "R003": "各階で候補の引き直しとルート変更を各1回行える。",
    "R004": "初めてHPダメージを受けたとき、2枚引く。",
    "R005": "多段攻撃の最終段に威力＋5。竜牙乱舞EXなら＋10。",
    "R006": "最初の攻撃後に防壁＋4。",
    "R007": "ターン開始時にHPが10以下なら、その戦闘中は毎ターンの気力と引く枚数が各＋1。",
    "R008": "3枚目が攻撃なら初段に威力＋5。",
    "R009": "3枚目が攻撃なら気力＋1。次のカードのコスト−1。",
    "R010": "戦闘終了時にHPが7以下なら8回復。",
    "R011": "最初の攻撃の初段に威力＋15。",
    "R012": "第1ターンの4枚目のコスト−1。",
    "R013": "最初にコストを軽減した攻撃の初段に威力＋6。",
    "R014": "同じターンの攻撃3枚目で対象が生存していれば、威力8の追撃。",
    "R015": "実コスト0のカードを使うと1枚引く。",
    "R016": "気力を獲得すると1枚引く。",
    "R017": "一度に2枚以上引く効果に追加で1枚。",
    "R018": "軽減した攻撃で敵を倒すと気力＋1。",
    "R019": "同じターンの4枚目を使うと1枚引く。",
    "R020": "同じターンに実コスト0のカードを3枚使うと気力＋1。",
    "R022": "3枚目が攻撃なら初段に威力＋8。",
    "R024": "カードのコストを正の値から0に軽減して使うと防壁＋8。",
    "R025": "各戦闘の初期手札＋1枚。取得時のみ最大HP−4。",
    "R026": "戦闘開始時に防壁＋6。",
    "R027": "一度に10以上のHPダメージを受けるとき、3軽減。",
    "R029": "一度に8以上の防壁を得る効果に追加で防壁＋4。",
    "R030": "各戦闘の初期手札＋1枚。取得時のみ最大HP−3。",
    "R031": "元コスト3以上の攻撃後に気力＋1。",
    "R032": "元コスト3以上のカードを実コスト0で使うと1枚引き、防壁＋6。",
    "R033": "一度に3枚以上引く効果に追加で1枚。",
    "R034": "元コスト2以上のカードを実コスト0で使うと2枚引く。",
    "R035": "元コスト2以上の攻撃を実コスト0で使うと初段に威力＋10。",
    "R036": "攻撃のコストを2以上軽減すると防壁＋10。元コスト3以上なら合計＋15。",
    "R037": "第1ターンに一度に2枚以上引くと、次の攻撃のコスト−1。",
    "R038": "元コスト2以上の攻撃を2以上軽減して使うと1枚引く。多段ならさらに防壁＋4。",
    "R039": "攻撃で敵の正の防壁を0にし、対象が生存していればHPに12ダメージ。強敵戦・ボス戦では18。",
    "R040": "一度に2枚以上引いたとき、最初に引いたカードのコストをそのターンだけ−1。",
    "R041": "攻撃カード1枚の合計威力が50以上なら防壁＋8。",
    "R042": "別々のカード3枚以上から戦闘中に合計12以上の防壁を得ると防壁＋12。その時点でHPが満タンなら次ターンにさらに1枚引く。",
    "R044": "各ターン最初の攻撃時、対象に毒1。",
    "R045": "戦闘開始時、敵全体に毒3。",
    "R046": "各ターン最初の直接毒付与カードの毒＋1（カード補正の合計上限＋3）。",
    "R047": "毒状態の敵の撃破時、気力＋1、1枚引く。各ターン1回。",
    "R048": "各ターン最初に敵へ毒を付与すると防壁＋4。",
    "R049": "敵の死亡時に残る毒の30％を他の敵へ転写（各敵上限10）。",
    "R050": "敵の毒が20以上になったとき気力＋1、1枚引く。1戦闘1回。",
    "R051": "毒を消費するカードの使用時、防壁＋3。",
    "R052": "毒10以上の敵は毒の自然減衰が止まる。即時発動は減衰する。",
    "R053": "毒状態の敵からの攻撃は各段のダメージを1軽減。"
};
function playerText(text) {
    return text
        .replace(/このターンの先行攻撃1枚につきコスト−1/g, 'このターンに先に使った攻撃カード1枚につき、このカードのコスト−1')
        .replace(/次の攻撃＋10、その次＋5/g, '次の攻撃の初段＋10、その次の初段＋5')
        .replace(/次の元コスト(\d+)以上の攻撃−/g, '次に使う元のコストが$1以上の攻撃カードのコスト−')
        .replace(/次の元コスト(\d+)以上のカード−/g, '次に使う元のコストが$1以上のカードのコスト−')
        .replace(/次の攻撃−/g, '次に使う攻撃カードのコスト−')
        .replace(/元コスト(\d+)以上の攻撃/g, '元のコストが$1以上の攻撃カード')
        .replace(/元コスト(\d+)以上のカード/g, '元のコストが$1以上のカード')
        .replace(/元コスト(\d+)以上/g, '元のコストが$1以上')
        .replace(/気力0攻撃/g, '実際のコストが0の攻撃カード')
        .replace(/気力0で使用時/g, '実際のコスト0で使用時')
        .replace(/気力0を(\d+)枚/g, 'コスト0のカードを$1枚')
        .replace(/直前が気力0/g, '直前のカードの実際のコストが0')
        .replace(/0になれば/g, 'コストが0になれば')
        .replace(/Elite\/Boss/g, '強敵戦・ボス戦')
        .replace(/Elite|ELITE|エリート/g, '強敵')
        .replace(/Boss|BOSS/g, 'ボス')
        .replace(/Block/g, '防壁')
        .replace(/Energy/g, '気力')
        .replace(/Cost/g, 'コスト')
        .replace(/Hit/g, 'ヒット')
        .replace(/Turn/g, 'ターン')
        .replace(/Draw(\d+)/g, 'カードを$1枚引く');
}
function relicDetails(id) {
    const relic = E[id];
    if (!relic)
        return '';
    const timing = relic.scope === 'battle' ? '1戦闘につき1回。' : relic.scope === 'turn' ? '各ターンにつき1回。' : '効果は常時または記載の条件で発動。';
    const extra = id === 'R002' ? ' 3枚目のコストが既に0の場合、この効果による軽減は発生しません。' : id === 'R012' ? ' 4枚目のコストが1以上の場合に軽減します。' : id === 'R037' || id === 'R040' ? ' ターン開始時の通常の手札補充は対象外です。' : '';
    const expiry = ['R009', 'R037'].includes(id) ? ' 待機中の軽減は対象を使うか、ターン終了時に消えます。' : '';
    const threshold = ['R031', 'R032', 'R034', 'R035', 'R036', 'R038'].includes(id) ? ' 対象の元のコストは、特殊強化を反映した後、恒常・戦闘中の軽減を適用する前の値です。' : '';
    return timing + ' ' + playerText(relicDescriptions[id] || relic.text) + extra + threshold + expiry;
}
function relicSummary(id) {
    const relic = E[id];
    if (!relic)
        return '';
    const prefix = relic.scope === 'battle' ? '1戦闘1回。' : relic.scope === 'turn' ? '各ターン1回。' : '';
    return prefix + relic.text;
}
function cardDetails(ref) {
    const d = cardStats(ref), extra = [];
    if (d.discount) {
        extra.push('軽減は次に使用する' + (d.discount.poisonOnly ? '直接毒を付与するカード' : d.discount.multiOnly ? '多段攻撃カード' : d.discount.attack ? '攻撃カード' : 'カード') + 'に適用され、対象カードを使うか、このターンが終わるまで持続します。' + (d.discount.min ? '対象は元のコストが' + d.discount.min + '以上のカードです。元のコストは特殊強化を反映した後、恒常・戦闘中の軽減を適用する前の値です。' : '') + 'コストは0未満にはなりません。');
        if ((d.id === 'C015' && ref.upgradeLevel >= 1) || (['C016', 'C021', 'C024', 'C027'].includes(d.id) && ref.upgradeLevel === 2))
            extra.push('「コストが0」の追加条件は、正のコストが軽減によって0になったときに成立します。もともと0の場合は成立しません。');
    }
    if (d.id === 'C002')
        extra.push('この戦闘が終わるまで持続し、複数回使うと累積します。共鳴の特殊強化がある場合のみ、千刃にも同じ補正を与えます。');
    if (d.id === 'C006')
        extra.push('このターンに先に使った攻撃カード1枚ごとに、このカードのコストが1下がります。0未満にはなりません。');
    if (['C008', 'C020', 'C025'].includes(d.id))
        extra.push('コスト軽減の判定には戦闘中の一時的な軽減が必要です。特殊強化や恒常的な変更だけでは、この条件は成立しません。');
    if (d.id === 'C013')
        extra.push('効果はこのターンだけ持続します。このカード以外で、コストが実際に軽減された次のカードを使ったときに発動します。');
    if (d.id === 'C011')
        extra.push('対象が生存している場合に封印します。通常戦では敵の次の行動の攻撃以外の効果を無効にし、強敵戦・ボス戦ではそれらを半減します。攻撃ダメージは無効化しません。');
    if (d.id === 'C007' && ref.upgradeLevel === 2)
        extra.push('各ヒットへの加算値が2倍になります。カードの基本ダメージそのものは2倍になりません。');
    if (d.id === 'C028')
        extra.push('累計軽減は、この戦闘中に先に使ったカードで実際に軽減されたコストの合計です。');
    if (d.id === 'C004' && ref.forgeId)
        extra.push('正の防壁を完全に破壊し、対象が生き残った場合に、破壊前の防壁を基準として追撃します。端数は切り捨てます。');
    if (d.exhaust)
        extra.push('使用後はこの戦闘中、除外札になります。');
    return [cardEffect(d), ...extra].filter(Boolean).join(' ');
}
function materialKind(id) {
    if (id === 'crown')
        return '王冠片・特殊強化用';
    if (id === 'refined')
        return 'ボス固有・通常強化回数の補充用';
    return ['grave', 'fang', 'furnace', 'abyss'].includes(id) ? 'ボス固有・特殊強化用素材' : '強化用素材';
}
function nextRandomInt(e, t) {
    let n = e.rng;
    return ((n ^= n << 13),
        (n ^= n >>> 17),
        (n ^= n << 5),
        (e.rng = n >>> 0),
        Math.floor((e.rng / 4294967296) * t));
}
function shuffleCards(e, t) {
    for (let n = t.length - 1; n > 0; n--) {
        let s = nextRandomInt(e, n + 1);
        [t[n], t[s]] = [t[s], t[n]];
    }
    return t;
}
function sampleOne(e, t) {
    return t[nextRandomInt(e, t.length)];
}
var Be = ["沈黙の聖堂", "白夜の氷海", "灰の熔鉱炉", "忘却の王庭"], Zt = [
    "鐘の音だけが、沈んだ都の時を刻んでいる。",
    "青い氷の向こうで、海を裂く影がうねる。",
    "水の底で、いまも竜の炉が燃えている。",
    "何代もの王の夢が、ひとつの影に重なる。",
], H = (e) => Math.floor((e - 1) / 5), $ = [
    {
        name: "灯喰い",
        art: 0,
        hp: 19,
        drops: ["iron", "light", "chain"],
        moves: [{ damage: 4 }, { damage: 3, hits: 2 }, { guard: 3, power: 1 }],
    },
    {
        name: "漂う水母",
        art: 1,
        hp: 17,
        drops: ["mana", "echo", "light"],
        moves: [{ damage: 3, poison: 1 }, { damage: 5 }, { aid: 3, weak: 1 }],
    },
    {
        name: "墓喰らいの王",
        art: 9,
        hp: 55,
        drops: ["grave"],
        shell: 4,
        moves: [{ damage: 6 }, { guard: 4, power: 1 }, { damage: 2, hits: 3 }],
        rage: [{ damage: 3, hits: 2 }, { power: 1, guard: 4 }, { damage: 9 }],
    },
    {
        name: "氷翼エイ",
        art: 11,
        hp: 37,
        drops: ["phase", "sea", "mana"],
        moves: [{ damage: 7 }, { damage: 4, hits: 2 }, { aid: 5, power: 1 }],
    },
    {
        name: "聖堂の番蟹",
        art: 12,
        hp: 42,
        drops: ["ice", "iron", "chain"],
        shell: 4,
        moves: [{ damage: 5, weak: 1 }, { guard: 6, damage: 3 }, { damage: 8 }],
    },
    {
        name: "リヴァイアサン",
        art: 10,
        hp: 102,
        drops: ["fang"],
        moves: [
            { damage: 3, hits: 3 },
            { damage: 6, guard: 8 },
            { damage: 8, weak: 1 },
        ],
        rage: [{ damage: 4, hits: 3 }, { power: 1, guard: 9 }, { damage: 11 }],
    },
    {
        name: "炉心兵",
        art: 3,
        hp: 54,
        drops: ["heavy", "iron", "fire"],
        shell: 6,
        moves: [{ damage: 9 }, { power: 2, guard: 8 }, { damage: 5, hits: 2 }],
    },
    {
        name: "煤の祈祷師",
        art: 4,
        hp: 47,
        drops: ["fire", "mana", "phase"],
        moves: [{ damage: 6, weak: 1 }, { aid: 7, poison: 2 }, { damage: 10 }],
    },
    {
        name: "熔鉄竜ヴァル",
        art: 5,
        hp: 151,
        drops: ["furnace"],
        moves: [
            { damage: 5, hits: 2 },
            { damage: 7, poison: 2 },
            { guard: 9, power: 2 },
        ],
        rage: [{ damage: 13 }, { damage: 4, hits: 3, weak: 1 }, { guard: 11, power: 2 }],
    },
    {
        name: "骸の海蛇",
        art: 6,
        hp: 76,
        drops: ["heavy", "sea", "echo"],
        moves: [{ damage: 6, hits: 2 }, { damage: 8, poison: 3 }, { damage: 14 }],
    },
    {
        name: "紫紺の司祭",
        art: 7,
        hp: 71,
        drops: ["phase", "mana", "chain"],
        shell: 9,
        moves: [
            { damage: 8, weak: 1 },
            { aid: 10, power: 2 },
            { damage: 6, hits: 2 },
        ],
    },
    {
        name: "深淵王エレボス",
        art: 8,
        hp: 236,
        drops: ["abyss"],
        shell: 12,
        moves: [{ damage: 14 }, { damage: 6, hits: 2, weak: 1 }, { damage: 9, guard: 14 }],
        rage: [{ damage: 6, hits: 3 }, { damage: 10, poison: 2 }, { guard: 14, power: 2 }, { damage: 20 }],
    },
];
const enemyDifficultyScale = { calm: 0.8, normal: 1.09, night: 1.32 };
// 第5地域の門衛と第6地域の5連戦。数値は試遊用の初期設定。
const provisionalBosses = [
    { id: 12, floor: 35, name: "深潮の門衛ネレウス", normalHp: 400, art: 20, shell: 12, moves: [{ damage: 12 }, { guard: 14, power: 1 }, { damage: 5, hits: 3 }], rage: [{ damage: 7, hits: 2 }, { guard: 12, power: 2 }, { damage: 20 }] },
    { id: 13, floor: 36, name: "白潮の大蛇リュム", normalHp: 500, art: 21, shell: 4, moves: [{ damage: 5, hits: 3 }, { damage: 10, poison: 2 }, { guard: 10, power: 1 }], rage: [{ damage: 6, hits: 3 }, { damage: 14, poison: 2 }, { guard: 12, power: 2 }] },
    { id: 14, floor: 37, name: "熔淵竜ヴォルガ", normalHp: 600, art: 22, shell: 8, moves: [{ damage: 16 }, { guard: 12, power: 2 }, { damage: 7, hits: 2 }], rage: [{ damage: 21 }, { damage: 5, hits: 4 }, { guard: 14, power: 2 }] },
    { id: 15, floor: 38, name: "夢喰いの巫女ミラ", normalHp: 700, art: 23, shell: 6, moves: [{ damage: 9, weak: 1 }, { guard: 12, poison: 2 }, { damage: 6, hits: 3 }], rage: [{ damage: 12, weak: 1 }, { guard: 14, power: 2 }, { damage: 7, hits: 3 }] },
    { id: 16, floor: 39, name: "冠守の巨兵アルゴス", normalHp: 800, art: 24, shell: 20, moves: [{ guard: 18 }, { damage: 14, power: 1 }, { damage: 6, hits: 3 }], rage: [{ guard: 20, power: 1 }, { damage: 21 }, { damage: 7, hits: 3 }] },
    { id: 17, floor: 40, name: "深冠王アビス", normalHp: 1000, art: 25, shell: 15, moves: [{ damage: 14 }, { damage: 5, hits: 3, weak: 1 }, { guard: 15, power: 2 }, { damage: 18 }], rage: [{ damage: 7, hits: 3 }, { damage: 13, poison: 2 }, { guard: 18, power: 2 }, { damage: 24 }] }
].map(info => ({ ...info, hp: info.normalHp / enemyDifficultyScale.normal, drops: [], reward: null, provisional: true, note: "初回プレイテスト用。固有報酬と数値バランスは今後調整。" }));
for (const boss of provisionalBosses)
    $.push(boss);
function provisionalBossFor(run) {
    return modeOf(run) === "normal" && !isInfiniteRun(run) ? provisionalBosses.find(b => b.floor === run.floor) : undefined;
}
function spawnEnemy(e, t) {
    let n = contentRegion(e), s = e.stage === "boss", r = e.stage === "elite", o = (s && provisionalBossFor(e)?.id) || 3 * n + (s ? 2 : t), a = $[o], i = floorInfo(e).position - 1, c = enemyDifficultyScale[e.difficulty], f = Math.round((a.hp + (s ? 0 : i * (n + 1))) * (r ? 0.79 : 1) * c);
    if (isInfiniteRun(e))
        f = Math.min(1000000000, Math.round(f * Math.min(infiniteSettings.maxMultiplier, 1 + Math.floor((g.infinite.depth - 1) / infiniteSettings.depthScaleEvery) * infiniteSettings.hpIncreasePerCycle)));
    return {
        id: o,
        spec: o,
        ...(s && o >= 12 ? { bossVariant: "trial1" } : {}),
        hp: f,
        max: f,
        block: a.shell || 0,
        str: 0,
        poison: 0,
        weak: 0,
        sealed: !1,
        phase: 1,
        step: 0,
        scale: c * (r ? 0.72 : 1),
    };
}
function enemyIntent(e, t) {
    let n = e.spec >= 12 && !e.bossVariant ? $[11] : $[e.spec], s = e.phase === 2 ? n.rage : n.moves, r = { ...s[e.step % s.length] };
    r.damage && (r.damage = Math.max(1, Math.floor((r.damage + e.str) * e.scale * (e.weak ? 0.75 : 1))));
    for (let o of ["power", "guard", "poison", "aid", "weak"])
        r[o] && e.sealed && (r[o] = t ? Math.ceil(r[o] / 2) : 0);
    return r;
}
function describeIntent(e) {
    return ([
        e.damage ? "攻撃 " + e.damage + (e.hits ? "×" + e.hits : "") : "",
        e.guard ? "防壁 " + e.guard : "",
        e.aid ? "全体防壁 " + e.aid : "",
        e.power ? "力＋" + e.power : "",
        e.weak ? "脱力 " + e.weak : "",
        e.poison ? "毒 " + e.poison : "",
    ]
        .filter(Boolean)
        .join(" ・ ") || "封印中");
}
function intentPreview(e, t) {
    if (e.poison >= e.hp)
        return "毒で撃破";
    let n = $[e.spec].rage && e.phase === 1 && (e.hp - e.poison) * 2 <= e.max ? { ...e, phase: 2, step: 0 } : e;
    return describeIntent(enemyIntent(n, t));
}
var ct = {
    cards: {
        C001: { name: "探索EX", cost: 0, ref: "+5G、Draw2" },
        C002: { name: "研ぎ澄ますEX", cost: 0, ref: "《剣舞EX》各Hit+2、戦闘中累積" },
        C003: { name: "千刃EX", cost: 2, ref: "4×8。累計攻撃6枚ごとに以後各Hit+1/閾値。海竜牙:最終+5" },
        C004: {
            name: "王剣・霜炉風迅／呼応式",
            cost: 3,
            ref: "基礎62/主刃77。処刑人腕輪で直接0:93/主刃116。使用後次攻撃−1。Block完全破壊時50%(破壁75%)追加HPダメージ。Cost0使用時Energy+1",
        },
        C005: { name: "剣舞EX・軽量鍛造", cost: 1, ref: "5×6。研ぎ澄ます対象。海竜牙:最終+5" },
        C006: { name: "刃の嵐", cost: 3, ref: "6×6。このターン先行攻撃1枚ごと−1(min0)。海竜牙込み41" },
        C007: { name: "竜牙乱舞EX", cost: 3, ref: "8×8。ダメージ加算値2倍。海竜牙:最終+10" },
        C008: {
            name: "急降下＋・位相圧縮",
            cost: 2,
            ref: "23。戦闘中初回固有−1で表示1。軽減使用時Draw2。以後表示2",
        },
        C009: { name: "連撃準備", cost: 0, ref: "次攻撃−1、多段なら最終+4、除外" },
        C010: { name: "断空連閃", cost: 2, ref: "7×4。Cost0カード2枚以上使用済みなら7×6。海竜牙込み33/47" },
        C011: { name: "封機剣・断式", cost: 1, ref: "26。命中時特殊能力封印1ターン。Elite/Boss一段階弱体" },
        C012: { name: "灰走り", cost: 0, ref: "次攻撃−1、撃破時Draw1、除外" },
        C013: { name: "整流", cost: 0, ref: "このターン次の軽減カード使用時Draw1、除外" },
        C014: { name: "灰燼乱舞", cost: 2, ref: "8×5。Cost0カード3枚以上使用済みなら8×7。海竜牙込み45/61" },
        C015: { name: "晶走り", cost: 0, ref: "次攻撃−1、0化なら+6、除外" },
        C016: { name: "無響加速EX", cost: 0, ref: "次攻撃−2、0化ならDraw1(1ターン1回)、除外なし" },
        C017: { name: "氷晶乱舞", cost: 2, ref: "6×6。敵Blockありなら最終+10。海竜牙込み41/51" },
        C018: { name: "氷歩", cost: 0, ref: "次攻撃−1、Block完全破壊ならDraw1、除外" },
        C019: { name: "重刃連結", cost: 3, ref: "14×4。元Cost2+攻撃使用済みなら最終+10。海竜牙込み61/71" },
        C020: { name: "滑走斬", cost: 1, ref: "17。軽減使用時Draw1" },
        C021: { name: "断鎖加速", cost: 0, ref: "次の元Cost3+攻撃−2、0化ならEnergy+1、除外" },
        C022: { name: "潮流加速EX", cost: 0, ref: "Draw2。Cost0を2枚以上使用済みなら追加Draw1、除外なし" },
        C023: { name: "深潮連環", cost: 0, ref: "Draw2。このターン次のCost0攻撃でEnergy+1、除外" },
        C024: { name: "深層加速EX", cost: 0, ref: "次の元Cost2+攻撃−2、0化ならDraw2、除外なし" },
        C025: { name: "深王断", cost: 3, ref: "58。軽減状態なら+12=70" },
        C026: { name: "回流", cost: 1, ref: "Draw2。直前カードCost0ならEnergy+1" },
        C027: { name: "流脈加速", cost: 0, ref: "次の元Cost2+カード−1、0化ならDraw1、除外" },
        C028: { name: "重脈連断", cost: 3, ref: "16×3。累計Cost軽減量3+なら最終Hit+16" },
    },
    relics: {
        R001: { name: "血濡れ砥石", ref: "最初の攻撃+5(多段は初Hit)" },
        R002: { name: "処刑人腕輪", ref: "各ターン3枚目Cost0。全カード計数。王剣直接0で93/主刃116" },
        R003: { name: "運命羅針盤", ref: "候補リロール1、ルート変更1/Floor" },
        R004: { name: "深海指輪", ref: "最初のHPダメージ時Draw2" },
        R005: { name: "海竜牙", ref: "多段最終+5、竜牙EX+10" },
        R006: { name: "王者鞘", ref: "各ターン最初の攻撃でBlock4" },
        R007: { name: "沈没王宝珠", ref: "1戦1回、ターン開始HP<=10で最大Energy+1/Draw+1" },
        R008: { name: "運命炉", ref: "3枚目が攻撃なら+5" },
        R009: { name: "王者鎖・刻", ref: "3枚目が攻撃ならEnergy+1、次カード−1" },
        R010: { name: "溶鉄心臓", ref: "戦闘終了HP<=7で8回復" },
        R011: { name: "炉王剣冠", ref: "最初の攻撃+15" },
        R012: { name: "零式歯車", ref: "Turn1の4枚目−1" },
        R013: { name: "空王指輪", ref: "各ターン最初の軽減攻撃+6" },
        R014: { name: "追撃制御核", ref: "初めて攻撃3枚使用で別枠8" },
        R015: { name: "高速給油機構", ref: "最初のCost0でDraw1" },
        R016: { name: "炉心分配器", ref: "最初のEnergy獲得でDraw1" },
        R017: { name: "風読み羽根", ref: "各ターン最初のDraw2+効果に追加Draw1" },
        R018: { name: "残熱転換器", ref: "最初の軽減攻撃撃破でEnergy+1" },
        R019: { name: "煤けた歯車", ref: "最初の4枚目カードでDraw1" },
        R020: { name: "二段燃焼機構", ref: "最初に同ターンCost0を3枚使用でEnergy+1" },
        R021: { name: "灰熱制御弁", ref: "休眠/軽微。未確定を創作しない" },
        R022: { name: "灰燼王指輪", ref: "3枚目が攻撃なら+8" },
        R023: { name: "共鳴遮断板", ref: "休眠/軽微。未確定を創作しない" },
        R024: { name: "晶脈変換器・重", ref: "最初にカードCostが0化した時Block8" },
        R025: { name: "黒晶冠", ref: "初期手札+1、最大HP−4(反映済)" },
        R026: { name: "霜壁発生器", ref: "開始Block6" },
        R027: { name: "氷壁偏向板", ref: "最初の10+HPダメージを3軽減" },
        R028: { name: "低温蓄圧器", ref: "Block累計10+関連でEnergy+1。既存の回数/タイミング制限を守る" },
        R029: { name: "凍壁圧縮核", ref: "最初の単一Block8+効果に追加4" },
        R030: { name: "凍結王冠", ref: "初期手札+1、最大HP−3(反映済)" },
        R031: { name: "鎖断ち滑車", ref: "最初の元Cost3+攻撃後Energy+1" },
        R032: { name: "鎖王心核", ref: "最初の元Cost3+カード実Cost0でDraw1/Block6" },
        R033: { name: "水脈濾過器", ref: "最初のDraw3+効果に追加Draw1" },
        R034: { name: "逆流歯車・連環", ref: "最初の元Cost2+カード実Cost0でDraw2" },
        R035: { name: "沈鐘王水冠", ref: "最初の元Cost2+攻撃実Cost0で+10" },
        R036: {
            name: "風圧蓄積環・風壁増幅",
            ref: "1戦1回、最初の攻撃Cost2+軽減でBlock10。元Cost3+なら+5(max15)",
        },
        R037: { name: "風渡り銀羽", ref: "Turn1最初のDraw2+効果後、次攻撃−1(外部一時)" },
        R038: { name: "裂空翼核", ref: "1戦1回、元Cost2+攻撃が2+軽減後Draw1。多段ならBlock4" },
        R039: { name: "晶騎士の砕冠", ref: "1戦1回、Block完全破壊で+12、Elite/Boss+18" },
        R040: { name: "古層の転輪", ref: "1戦1回、一度にDraw2+した時最初に引いたカード−1(そのターン)" },
        R041: { name: "震殻の脈石", ref: "1戦1回、単一攻撃50+でBlock8" },
        R042: {
            name: "三環の護脈",
            ref: "1戦1回、異なる3カードから合計Block12+でBlock+12。HP最大なら次Turn Draw+1",
        },
        R043: { name: "環流の留め具", ref: "1戦1回、累計Cost軽減3+でEnergy+1。未割当なので装備扱いしない" },
    },
};
var Z = [
    {
        cards: ["B01", "B02", "C006"],
        relic: "R006",
        gold: 20,
        ore: "grave",
        ability: "残りHPが半分になると攻勢に転じ、多段攻撃で畳みかける。",
        sourceStatus: "原作3択、効果と素材・遺物はゲーム版",
    },
    {
        cards: ["C007", "B03", "B04"],
        relic: "R005",
        gold: 25,
        ore: "fang",
        ability: "竜牙の連撃と潮の防壁、相手の力を奪う波を操る。",
        sourceStatus: "竜牙乱舞・25Gは確認済み。他2枚と遺物・素材はゲーム版",
    },
    {
        cards: ["C014", "C012", "C019"],
        relic: "R022",
        gold: 35,
        ore: "furnace",
        ability: "炎の連撃と加速、重い一撃を使い分ける。",
        sourceStatus: "35Gと精錬片2個の記録を採用。配分と条件はゲーム版",
    },
    {
        cards: ["C025", "C023", "C024"],
        relic: "R035",
        gold: 50,
        ore: "abyss",
        ability: "潮を重ねて力を溜め、深淵の一撃を放つ。",
        sourceStatus: "ゲーム版",
    },
].map((e, t) => ({
    ...e,
    enemy: t * 3 + 2,
    count: 2,
    crowns: 1,
    heal: t === 3 ? 0 : 25,
    refined: t === 2 ? 2 : 0,
    gear: null,
})), pe = [
    { card: "C010", ore: "chain", relic: "R014" },
    { card: "C017", ore: "ice", relic: "R039" },
    { card: "C011", ore: "fire", relic: "R012" },
    { card: "C028", ore: "heavy", relic: "R038" },
], Se = [
    ["iron", "light", "chain", "echo"],
    ["ice", "phase", "sea", "light"],
    ["fire", "heavy", "mana", "chain"],
    ["sea", "phase", "echo", "heavy"],
], j = {
    iron: "鉄鉱片",
    light: "軽鋼片",
    chain: "連刃結晶",
    mana: "魔力結晶",
    echo: "残響石",
    fire: "灰熱核",
    ice: "氷晶核",
    sea: "深海結晶",
    phase: "位相結晶",
    heavy: "重脈鉱石",
    grave: "墓王の刻印",
    fang: "竜牙片",
    furnace: "熔鉄竜の炉心",
    abyss: "深淵王の宝石",
    refined: "精錬された王冠片",
    crown: "王冠片",
}, Js = [
    ["C002", "C005", "C009", "C015", "N06", "N09", "N16"],
    ["C008", "C018", "C022", "N07", "N10", "N17"],
    ["C013", "C021", "C016", "N13", "N14", "N15"],
    ["C020", "C026", "C027", "N08", "N11", "N18"],
];
function firstWaveRelicEligible(run, id) { const pack = id >= "R084" && id <= "R093" ? "guard" : id >= "R074" && id <= "R083" ? "chain" : id >= "R064" && id <= "R073" ? "multi" : id >= "R054" && id <= "R063" ? "heavy" : id >= "R044" && id <= "R053" ? "poison" : null; return !!pack && !!run.packs?.includes(pack); }
function acquisitionFor(e) {
    if (/^R0(?:8[4-9]|9[0-3])$/.test(e))
        return { acquisition: "pack", sourceIds: [], label: "防壁パック" };
    if (/^R0(?:6[4-9]|7[0-9]|8[0-3])$/.test(e))
        return { acquisition: "pack", sourceIds: [], label: e <= "R073" ? "多段攻撃パック" : "連続使用パック" };
    if (["C115", "C116", "C117"].includes(e))
        return { acquisition: "pack", sourceIds: [], label: e === "C117" ? "連続使用パック" : "多段攻撃パック" };
    if (/^C1(?:0[4-9]|1[0-4])$/.test(e))
        return { acquisition: "pack", sourceIds: [], label: "防壁パック" };
    if (/^C(?:09[3-9]|10[0-3])$/.test(e))
        return { acquisition: "pack", sourceIds: [], label: "連続使用パック" };
    if (/^R0(?:5[4-9]|6[0-3])$/.test(e))
        return { acquisition: "pack", sourceIds: [], label: "高コスト攻撃パック" };
    if (/^C0(?:8[4-9]|9[0-2])$/.test(e))
        return { acquisition: "pack", sourceIds: [], label: "高コスト攻撃パック" };
    if (/^C0(?:7[7-9]|8[0-3])$/.test(e))
        return { acquisition: "pack", sourceIds: [], label: "多段攻撃パック" };
    if (e === "C076")
        return { acquisition: "pack", sourceIds: [], label: "多段攻撃パック" };
    if (["C074", "C075"].includes(e))
        return { acquisition: "firstwaveCommon", sourceIds: [], label: "恒常（第1弾）" };
    if (/^C07[0-3]$/.test(e))
        return { acquisition: "pack", sourceIds: [], label: "高コスト攻撃パック" };
    if (/^C06[5-9]$/.test(e))
        return { acquisition: "pack", sourceIds: [], label: "防壁パック" };
    if (/^C0(?:5[3-9]|6[0-4])$/.test(e))
        return { acquisition: "pack", sourceIds: [], label: e <= "C057" ? "高コスト攻撃パック" : "連続使用パック" };
    if (/^C0(?:4[7-9]|5[0-2])$/.test(e))
        return { acquisition: "pack", sourceIds: [], label: "多段攻撃パック" };
    if (/^R0(?:4[4-9]|5[0-3])$/.test(e))
        return { acquisition: "pack", sourceIds: [], label: "毒パック" };
    if (/^C0(?:29|3[0-9]|4[0-6])$/.test(e))
        return { acquisition: "pack", sourceIds: [], label: "毒パック" };
    if (e === "C004" || e === "R011")
        return { acquisition: "event", sourceIds: [6], label: "6階・炉都王の墓" };
    if (["N01", "N02", "C001"].includes(e))
        return { acquisition: "initial", sourceIds: [], label: "初期デッキ" };
    if (["R021", "R023", "R028", "R043"].includes(e))
        return { acquisition: "inactive", sourceIds: [], label: "入手不可" };
    let t = Z.find((r) => r.cards.includes(e) || r.relic === e);
    if (t)
        return {
            acquisition: "boss",
            sourceIds: [t.enemy],
            label: $[t.enemy].name + "・" + 5 * (1 + Math.floor(t.enemy / 3)) + "階",
        };
    let n = pe.findIndex((r) => r.card === e || r.relic === e);
    if (n >= 0)
        return { acquisition: "elite", sourceIds: [3 * n, 3 * n + 1], label: Be[n] + "の強敵" };
    let s = Js.findIndex((r) => r.includes(e));
    return s >= 0
        ? { acquisition: "zone", sourceIds: [s], label: Be[s] + "・戦闘、宝箱、商店、イベント" }
        : {
            acquisition: "common",
            sourceIds: [],
            label: e.startsWith("R") ? "各地の強敵・宝箱・商店・イベント" : "各地の戦闘、宝箱、商店、イベント",
        };
}
function materialSource(e) {
    let t = Z.find((n) => n.ore === e);
    return t
        ? $[t.enemy].name + "の固定報酬"
        : e === "crown"
            ? "第1〜4地域の主。35〜40階は試遊用ボスと既存の戦闘間報酬を使用。"
            : e === "refined"
                ? "熔鉄竜ヴァルの固定報酬"
                : [
                    ...$.filter((n) => n.drops.includes(e)).map((n) => n.name),
                    ...pe.flatMap((n, i) => (n.ore === e ? [Be[i] + "の強敵"] : [])),
                    ...Se.flatMap((n, s) => (n.includes(e) ? [Be[s] + "の宝箱・商店"] : [])),
                    ...(e === "iron" ? ["炉都王の墓で剣を見送る", "探索・発掘"] : []),
                    "鍛冶場の交換",
                ].join("、");
}
var jn = Object.fromEntries(Object.entries(j).map(([e, t]) => [
    e,
    {
        id: e,
        name: t,
        sourceStatus: "new",
        acquisition: ["refined", "crown", "grave", "fang", "furnace", "abyss"].includes(e) ? "boss" : "zone",
        sourceIds: $.flatMap((n, s) => n.drops.includes(e) || (e === "refined" && s === 8) || (e === "crown" && s < 12 && n.rage) ? [s] : []),
        stage: 0,
        rarity: Object.keys(j).indexOf(e) >= 10 ? "legend" : "common",
    },
])), V = {};
function defineRecipe(e, t, n, s, r = 1, o = 6, a = 0, i = 0, c = "", f = e, u = "new") {
    V[f] = {
        id: f,
        card: e,
        name: t,
        ore: n,
        effect: s,
        qty: r,
        gold: o,
        crowns: a,
        level: i,
        previous: c,
        sourceStatus: u,
        acquisition: "forge",
        sourceIds: [e, n],
    };
}
// 新規素材強化の試験初期値。直接毒付与札は毒＋1、それ以外は防壁＋3。
for (let i = 29; i <= 46; i++) {
    const id = "C" + String(i).padStart(3, "0"), direct = [29, 30, 34, 35, 39, 44].includes(i);
    defineRecipe(id, direct ? "毒結晶" : "瘴気の護り", direct ? "mana" : "echo", direct ? "直接毒付与＋1（直接付与がある強化段階のみ）。" : "防壁＋3。", 1, 6);
}
for (let i = 47; i <= 52; i++)
    defineRecipe("C" + String(i).padStart(3, "0"), "連刃研磨", "chain", "各段の威力＋1。", 1, 6);
for (let i = 53; i <= 64; i++) {
    const id = "C" + String(i).padStart(3, "0"), guard = [59, 61, 64].includes(i);
    defineRecipe(id, guard ? "護りの鍛造" : "打撃の鍛造", i <= 57 ? "heavy" : "echo", guard ? "防壁＋3。" : "威力＋3。", 1, 6);
}
for (let i = 65; i <= 69; i++)
    defineRecipe("C" + String(i).padStart(3, "0"), "守護の鍛造", "iron", "防壁＋3。", 1, 6);
for (let i = 70; i <= 73; i++) {
    const id = "C" + String(i).padStart(3, "0"), guard = i >= 72;
    defineRecipe(id, guard ? "護りの鍛造" : "打撃の鍛造", "heavy", guard ? "防壁＋3。" : "威力＋3。", 1, 6);
}
defineRecipe("C074", "大刃の鍛造", "heavy", "全対象への威力＋4。", 1, 6);
defineRecipe("C075", "放出の増幅", "mana", "気力1につき威力＋1。", 1, 6);
defineRecipe("C076", "無限連刃", "chain", "Xが1以上のとき攻撃回数＋1。", 1, 6);
for (let i = 77; i <= 83; i++) {
    const id = "C" + String(i).padStart(3, "0"), attack = i === 82;
    defineRecipe(id, attack ? "連刃研磨" : "連刃の護り", "chain", attack ? "各段の威力＋1。" : "防壁＋3。", 1, 6);
}
for (let i = 84; i <= 92; i++) {
    const id = "C" + String(i).padStart(3, "0"), attack = i >= 90;
    defineRecipe(id, attack ? "打撃の鍛造" : "重刃の護り", "heavy", attack ? "威力＋3。" : "防壁＋3。", 1, 6);
}
for (let i = 93; i <= 103; i++) {
    const id = "C" + String(i).padStart(3, "0"), attack = [97, 101, 102].includes(i);
    defineRecipe(id, attack ? "連鎖の鍛造" : "連鎖の護り", "echo", attack ? "威力＋3。" : "防壁＋3。", 1, 6);
}
for (let i = 104; i <= 114; i++) {
    const id = "C" + String(i).padStart(3, "0"), attack = i === 109 || i === 110;
    defineRecipe(id, attack ? "城砕きの鍛造" : "守護の鍛造", "iron", attack ? (i === 110 ? "気力1につき威力＋1。" : "威力＋3。") : "防壁＋3。", 1, 6);
}
for (const id of ["C115", "C116", "C117"])
    defineRecipe(id, id === "C117" ? "連鎖の護り" : "連刃研磨", id === "C117" ? "echo" : "chain", id === "C117" ? "防壁＋3。" : "各段の威力＋1。", 1, 6);
defineRecipe("N01", "刃研ぎ", "iron", "威力＋4。", 1, 3);
defineRecipe("N02", "補強", "iron", "防壁＋4。", 1, 3);
defineRecipe("C001", "発掘", "echo", "戦闘の初回に鉄鉱片1個。");
defineRecipe("C002", "共鳴", "mana", "千刃にも同じ補正。");
defineRecipe("C003", "連刃", "chain", "段数＋1。");
defineRecipe("C004", "霜炉", "grave", "破壊時、元防壁の50%を追撃。次の攻撃−1。", 1, 5, 1, 0, "", "frost");
defineRecipe("C004", "霜炉風迅", "fang", "実コスト0で気力＋1。使用後の攻撃に順に＋10、＋5。", 1, 8, 1, 1, "frost", "wind");
defineRecipe("C004", "霜炉風迅／呼応式", "furnace", "主刃・破壁・風迅を切替。呼応で1枚確保。主刃77、腕輪で直接0なら93／主刃116。", 1, 12, 1, 2, "wind", "resonance");
defineRecipe("C005", "軽量鍛造", "light", "基準コスト−1。剣舞のドローを失う。", 1, 6, 0, 0, "", "C005", "original");
defineRecipe("C006", "旋風", "grave", "先行攻撃があれば段数＋1。");
defineRecipe("C007", "竜魂", "fang", "最終段＋5。EXは加算2倍。");
defineRecipe("C008", "位相圧縮", "phase", "戦闘中の初回だけコスト−1。", 1, 6, 0, 0, "", "C008", "original");
defineRecipe("C009", "持続", "mana", "軽減量＋1。");
defineRecipe("C010", "空裂", "chain", "追加段の必要枚数−1。");
defineRecipe("C011", "断式", "fire", "全ての敵に脱力1。");
defineRecipe("C012", "残火", "furnace", "次の攻撃で撃破すると気力＋1。");
defineRecipe("C013", "循環", "echo", "軽減時のドロー＋1。");
defineRecipe("C014", "灰熱", "furnace", "このターンに気力0を1枚以上使用済みなら各段＋2。");
defineRecipe("C015", "晶壁", "ice", "防壁＋6。");
defineRecipe("C016", "無音", "phase", "軽減量＋1。");
defineRecipe("C017", "砕氷", "ice", "防壁破壊で防壁＋9。");
defineRecipe("C018", "氷壁", "ice", "防壁＋7。");
defineRecipe("C019", "重鋼", "furnace", "先行の重い攻撃による最終段補正＋12。");
defineRecipe("C020", "滑流", "light", "直前が気力0ならコスト−1。");
defineRecipe("C021", "鎖解", "heavy", "元コスト2以上から有効。");
defineRecipe("C022", "潮汐", "sea", "このターン初回の使用で防壁＋5。");
defineRecipe("C023", "深流", "abyss", "防壁＋12。");
defineRecipe("C024", "深圧", "abyss", "元コスト1以上から有効。");
defineRecipe("C025", "王威", "abyss", "軽減時にさらに＋18。");
defineRecipe("C026", "還流", "echo", "直前が気力0ならさらに1枚引く。");
defineRecipe("C027", "脈動", "mana", "防壁＋5。");
defineRecipe("C028", "重脈", "heavy", "条件達成時の最終段補正＋12。");
defineRecipe("B01", "弔鐘", "grave", "弱った敵への補正＋12。");
defineRecipe("B02", "遺志", "grave", "防壁＋10。");
defineRecipe("B03", "鱗鎧", "fang", "防壁＋10。");
defineRecipe("B04", "逆潮", "fang", "脱力＋1。");
for (let [e, t, n, s] of [
    ["N03", "双月", "chain", "段数＋1。"],
    ["N04", "潮目", "sea", "ドロー＋1。"],
    ["N06", "毒牙", "iron", "毒＋5。"],
    ["N07", "氷砦", "ice", "防壁＋9。"],
    ["N08", "盾縁", "iron", "威力＋6。"],
    ["N09", "瘴気", "echo", "毒＋5。"],
    ["N10", "永凍", "ice", "脱力＋1。"],
    ["N11", "灯火", "mana", "ドロー＋1。"],
    ["N12", "静寂", "light", "防壁＋5。"],
    ["N13", "攻城", "heavy", "威力＋12。"],
    ["N14", "残照", "fire", "除外札ごとの補正＋3。"],
    ["N15", "重芯", "heavy", "威力＋10。"],
    ["N16", "早駆", "light", "威力＋4。"],
    ["N17", "氷牙", "ice", "各段＋3。"],
    ["N18", "精神統一", "mana", "ドロー＋1。"],
    ["N19", "堅牢", "iron", "防壁＋7。"],
])
    defineRecipe(e, t, n, s);
function nextRecipe(e) {
    return Object.values(V).find((t) => t.card === e.id && t.previous === e.forgeId);
}
var ge = (e, t) => {
    let n = acquisitionFor(e);
    return n.acquisition === "common" || (n.acquisition === "zone" && n.sourceIds.includes(t));
};
var E = {};
for (let [e, t] of Object.entries(ct.relics)) {
    let n = Number(e.slice(1)), s = [21, 23, 28, 43].includes(n)
        ? "inactive"
        : [2, 6, 8, 9, 13, 17, 22].includes(n)
            ? "turn"
            : [3, 5, 10, 25, 30].includes(n)
                ? "always"
                : "battle";
    E[e] = {
        id: e,
        name: t.name,
        text: playerText(relicDescriptions[e] || t.ref.replace("(反映済)", "（取得時のみ）").replace("3枚目が", "各ターン3枚目が")),
        scope: s,
        source: [8, 9, 22, 21, 23, 28, 43].includes(n) ? "provisional" : "original",
    };
}
// 第1弾の毒遺物。ID R044〜R053 は各PR01〜PR10に対応。
for (const [id, name, text, scope] of [
    ["R044", "毒蛇の牙", "各ターン最初の攻撃時、対象に毒1。", "turn"],
    ["R045", "瘴気の小瓶", "戦闘開始時、敵全体に毒3。", "battle"],
    ["R046", "腐食結晶", "各ターン最初の直接毒付与カードの毒＋1（カード補正の合計上限＋3）。", "turn"],
    ["R047", "毒脈の心臓", "毒状態の敵の撃破時、気力＋1、1枚引く。各ターン1回。", "turn"],
    ["R048", "緑晶の盾", "各ターン最初に敵へ毒を付与すると防壁＋4。", "turn"],
    ["R049", "疫病の核", "敵の死亡時に残る毒の30％を他の敵へ転写（各敵上限10）。", "always"],
    ["R050", "猛毒の刻印", "敵の毒が20以上になったとき気力＋1、1枚引く。1戦闘1回。", "battle"],
    ["R051", "毒吸いの指輪", "毒を消費するカードの使用時、防壁＋3。", "always"],
    ["R052", "蝕毒の砂時計", "毒10以上の敵は毒の自然減衰が止まる。即時発動は減衰する。", "always"],
    ["R053", "蛇皮の護符", "毒状態の敵からの攻撃は各段のダメージを1軽減。", "always"]
])
    E[id] = { id, name, text: relicDescriptions[id], scope, source: "new" };
for (const [id, name, text, scope] of [["R054", "重刃の砥石", "高コスト攻撃の総威力＋3。", "always"], ["R055", "巨兵の心臓", "毎ターン最初の高コスト攻撃のコスト−1。", "turn"], ["R056", "重装の護符", "毎ターン最初の高コスト攻撃使用時に防壁5。", "turn"], ["R057", "巨剣の鞘", "戦闘開始時、山札から高コスト攻撃をランダムに1枚引く。", "battle"], ["R058", "破限の歯車", "ターン内に高コスト攻撃を2枚使うと気力＋1。", "turn"], ["R059", "蓄力の結晶", "ターン終了時、使用カード5枚以下かつ残り気力1以上なら次ターン気力＋1。", "turn"], ["R060", "巨刃の紋章", "元コスト3以上の攻撃の総威力＋6。", "always"], ["R061", "断城の鉄杭", "高コスト攻撃で敵の防壁を破壊したとき、その敵に追加威力8。各ターン1回。", "turn"], ["R062", "王鉄の炉心", "戦闘中に高コスト攻撃を5枚使うと、以後の高コスト攻撃の総威力＋5。", "battle"], ["R063", "無償の刻印", "高コスト攻撃を消費気力0で使うと1枚引く。各ターン1回。", "turn"]]) {
    relicDescriptions[id] = text;
    E[id] = { id, name, text, scope, source: "new" };
}
for (const [id, name, text, scope] of [["R064", "連刃の砥石", "毎ターン最初の多段攻撃の各段の威力＋1。", "turn"], ["R065", "追撃の腕輪", "毎ターン最初の多段攻撃の攻撃段数＋1。", "turn"], ["R066", "刃鳴りの護符", "多段攻撃の最終段の威力＋2。", "always"], ["R067", "連撃の心臓", "ターン内の攻撃回数が10に到達すると気力＋1。", "turn"], ["R068", "刃風の羽根", "ターン内の攻撃回数が6に到達すると1枚引く。", "turn"], ["R069", "剣鱗の盾", "多段攻撃を使うたび、段数に等しい防壁を得る。", "always"], ["R070", "双刃の紋章", "毎ターン最初の多段攻撃の初段と最終段の威力＋3。", "turn"], ["R071", "剣雨の結晶", "敵全体を対象とする多段攻撃の各段の威力＋1。", "always"], ["R072", "百刃の王印", "戦闘中の攻撃回数20到達後、多段攻撃の各段＋1。", "battle"], ["R073", "断刃の破片", "多段攻撃で敵の防壁を破壊したとき、その敵に威力5。各ターン1回。", "turn"], ["R074", "先駆けの羽根", "ターン最初のカードが攻撃なら総威力＋4。", "turn"], ["R075", "連鎖の歯車", "毎ターン5枚目のカード使用時に気力＋1。", "turn"], ["R076", "流転の羅針盤", "毎ターン4枚目のカード使用時に1枚引く。", "turn"], ["R077", "交差の紋章", "攻撃直後に防御カードを使うと防壁4。各ターン1回。", "turn"], ["R078", "追風の刃", "防御直後の攻撃の総威力＋5。各ターン1回。", "turn"], ["R079", "終幕の護符", "ターン終了時、カード使用数5枚以上なら防壁5。", "turn"], ["R080", "加速の銀輪", "毎ターン6枚目の使用後、次のコスト1以上の固定コストカードを−1。", "turn"], ["R081", "刻連の短剣", "毎ターン3枚目のカードが攻撃なら総威力＋6。", "turn"], ["R082", "無窮の心核", "戦闘中カード25枚に到達後、以降の各ターン開始時に1枚引く。", "battle"], ["R083", "連環の宝珠", "毎ターン8枚目のカード使用時、ランダムな敵に威力15。", "turn"]]) {
    relicDescriptions[id] = text;
    E[id] = { id, name, text, scope, source: "new" };
}
for (const [id, name, text, scope] of [["R084", "守護の紋章", "毎ターン最初の防御カードによる防壁＋3。", "turn"], ["R085", "城壁の礎", "戦闘開始時に防壁10。", "battle"], ["R086", "不壊の盾片", "ターン開始時に残存防壁を最大5まで維持。カードの維持効果とは加算しない。", "always"], ["R087", "守勢の羅針盤", "ターン内防壁獲得量20到達で1枚引く。各ターン1回。", "turn"], ["R088", "鉄壁の炉心", "ターン内防壁獲得量30到達で気力＋1。各ターン1回。", "turn"], ["R089", "反響する装甲", "敵の攻撃を完全防御すると、その敵に威力5。敵ターン中1回。", "turn"], ["R090", "破盾の宝珠", "カードによって防壁を5以上消費すると1枚引く。各ターン1回。", "turn"], ["R091", "再生装甲", "敵の攻撃で防壁が0になった後、防壁4。敵ターン中1回。", "turn"], ["R092", "守護王の心核", "戦闘累計防壁60到達後、各ターン開始時に防壁5。", "battle"], ["R093", "残盾の護符", "ターン終了時に防壁15以上なら防壁3。", "turn"]]) {
    relicDescriptions[id] = text;
    E[id] = { id, name, text, scope, source: "new" };
}
var $e = Object.keys(E).filter((e) => E[e].scope !== "inactive"), Jt = { battle: "1戦闘につき1回", turn: "各ターンにつき1回", always: "常時", inactive: "入手不可" };
for (let e of Object.values(E))
    Object.assign(e, acquisitionFor(e.id), {
        sourceStatus: e.source,
        stage: 0,
        rarity: ["common", "pack"].includes(acquisitionFor(e.id).acquisition) ? "common" : "legend",
    });
var Y = {
    battle: ["戦闘", "敵を倒して金貨とカードを得る。", 0],
    elite: ["強敵", "敵が2体。勝てば遺物も手に入る。", 2],
    boss: ["階層の主", "強大な主を倒し、さらに深くへ。", 4],
    rest: ["休息", "最大HPの35%を回復するか、1枚強化。", 11],
    forge: ["鍛造", "強化1回か削除1回。素材合成は別枠。", 10],
    chest: ["宝箱", "遺物・金貨・カードから選ぶ。", 8],
    shop: ["商店", "素材、カード、遺物と各種サービス。", 9],
    event: ["漂流の記憶", "深みに沈む誰かの記憶を辿る。", 5],
}, De = [
    [
        "硝子の祭壇",
        "青い炎の奥から、潮騒に紛れて声がする。「血を少し。代わりに、古き王の記憶を」",
        "HPを8払い、遺物を得る",
        "金貨を20拾う",
    ],
    [
        "名もなき墓",
        "墓標の裏に、二つの貝殻が埋め込まれている。ひとつは脈打ち、もうひとつは金色に輝く。",
        "最大HPと現在HPを8増やす",
        "金貨を55得る",
    ],
    [
        "海底の星",
        "割れた天球儀の中で、小さな星が消えようとしている。そっと掌に包むと、温かい。",
        "HPを22回復する",
        "星を砕き、希少カードを得る",
    ],
];
De.push([
    "炉都王の墓",
    "墓標に刺さった王剣が、あなたの命を求めている。ここでしか手に入らない。",
    "王の剣を抜く　最大HP−8",
    "剣を残す　鉄鉱片2個",
]);
var Ne = { calm: "凪", normal: "潮流", night: "深淵" };
var rs = 20;
// 第1弾の承認済み分類。既存50系列のみ登録。新規の未実装カードを候補にしない。
const firstWavePacks = { original: "オリジナル", poison: "毒", multi: "多段攻撃", heavy: "高コスト攻撃", guard: "防壁", chain: "連続使用" };
const firstWaveClassification = {
    "N01": {
        "packs": [],
        "source": "初期専用",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃"
        ]
    },
    "N02": {
        "packs": [],
        "source": "初期専用",
        "region": null,
        "category": "防御",
        "tags": [
            "防壁獲得"
        ]
    },
    "C001": {
        "packs": [],
        "source": "初期専用",
        "region": null,
        "category": "特殊",
        "tags": [
            "金貨獲得",
            "ドロー",
            "素材獲得（素材強化時）"
        ]
    },
    "N03": {
        "packs": [],
        "source": "恒常",
        "region": null,
        "category": "攻撃",
        "tags": [
            "多段攻撃"
        ]
    },
    "N15": {
        "packs": [],
        "source": "恒常",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃",
            "高コスト攻撃"
        ]
    },
    "N16": {
        "packs": [],
        "source": "恒常",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃"
        ]
    },
    "N19": {
        "packs": [],
        "source": "恒常",
        "region": null,
        "category": "防御",
        "tags": [
            "防壁獲得"
        ]
    },
    "C016": {
        "packs": [],
        "source": "強敵限定汎用",
        "region": null,
        "category": "補助",
        "tags": [
            "コスト軽減",
            "条件付きドロー"
        ]
    },
    "N04": {
        "packs": [],
        "source": "地域固有",
        "region": 1,
        "category": "防御",
        "tags": [
            "防壁獲得",
            "ドロー"
        ]
    },
    "C009": {
        "packs": [],
        "source": "地域固有",
        "region": 1,
        "category": "補助",
        "tags": [
            "コスト軽減",
            "最終段強化",
            "除外"
        ]
    },
    "N11": {
        "packs": [],
        "source": "地域固有",
        "region": 2,
        "category": "補助",
        "tags": [
            "ドロー",
            "除外"
        ]
    },
    "C015": {
        "packs": [],
        "source": "地域固有",
        "region": 2,
        "category": "補助",
        "tags": [
            "コスト軽減",
            "初段強化",
            "除外"
        ]
    },
    "C013": {
        "packs": [],
        "source": "地域固有",
        "region": 3,
        "category": "補助",
        "tags": [
            "条件付きドロー",
            "ターン中強化",
            "除外"
        ]
    },
    "C021": {
        "packs": [],
        "source": "地域固有",
        "region": 3,
        "category": "補助",
        "tags": [
            "コスト軽減",
            "気力回復",
            "除外"
        ]
    },
    "C022": {
        "packs": [],
        "source": "地域固有",
        "region": 4,
        "category": "補助",
        "tags": [
            "ドロー",
            "連続使用（EX）",
            "使用数参照"
        ]
    },
    "C018": {
        "packs": [],
        "source": "地域固有",
        "region": 4,
        "category": "補助",
        "tags": [
            "コスト軽減",
            "条件付きドロー",
            "防壁破壊",
            "除外"
        ]
    },
    "C026": {
        "packs": [],
        "source": "地域固有",
        "region": 5,
        "category": "補助",
        "tags": [
            "ドロー",
            "直前カード参照（EX・素材強化）",
            "気力回復"
        ]
    },
    "C027": {
        "packs": [],
        "source": "地域固有",
        "region": 5,
        "category": "補助",
        "tags": [
            "コスト軽減",
            "条件付きドロー",
            "除外"
        ]
    },
    "C006": {
        "packs": [],
        "source": "ボス固有",
        "region": null,
        "category": "攻撃",
        "tags": [
            "多段攻撃",
            "高コスト攻撃",
            "コスト軽減",
            "連続使用",
            "使用数参照"
        ]
    },
    "B01": {
        "packs": [],
        "source": "ボス固有",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃",
            "高コスト攻撃",
            "敵HP参照"
        ]
    },
    "B02": {
        "packs": [],
        "source": "ボス固有",
        "region": null,
        "category": "補助",
        "tags": [
            "気力回復",
            "初段強化",
            "防壁獲得",
            "除外"
        ]
    },
    "C007": {
        "packs": [],
        "source": "ボス固有",
        "region": null,
        "category": "攻撃",
        "tags": [
            "多段攻撃",
            "高コスト攻撃",
            "各段強化"
        ]
    },
    "B03": {
        "packs": [],
        "source": "ボス固有",
        "region": null,
        "category": "防御",
        "tags": [
            "防壁獲得",
            "ドロー",
            "次ターン効果"
        ]
    },
    "B04": {
        "packs": [],
        "source": "ボス固有",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃",
            "高コスト攻撃",
            "脱力"
        ]
    },
    "C012": {
        "packs": [],
        "source": "ボス固有",
        "region": null,
        "category": "補助",
        "tags": [
            "コスト軽減",
            "条件付きドロー",
            "撃破参照",
            "除外"
        ]
    },
    "C014": {
        "packs": [],
        "source": "ボス固有",
        "region": null,
        "category": "攻撃",
        "tags": [
            "多段攻撃",
            "高コスト攻撃",
            "段数追加",
            "連続使用",
            "使用数参照"
        ]
    },
    "C019": {
        "packs": [],
        "source": "ボス固有",
        "region": null,
        "category": "攻撃",
        "tags": [
            "多段攻撃",
            "高コスト攻撃",
            "最終段強化",
            "連続使用"
        ]
    },
    "C023": {
        "packs": [],
        "source": "ボス固有",
        "region": null,
        "category": "補助",
        "tags": [
            "ドロー",
            "気力回復",
            "除外"
        ]
    },
    "C024": {
        "packs": [],
        "source": "ボス固有",
        "region": null,
        "category": "補助",
        "tags": [
            "コスト軽減",
            "条件付きドロー"
        ]
    },
    "C025": {
        "packs": [],
        "source": "ボス固有",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃",
            "高コスト攻撃",
            "軽減参照"
        ]
    },
    "C010": {
        "packs": [],
        "source": "強敵固有",
        "region": null,
        "category": "攻撃",
        "tags": [
            "多段攻撃",
            "高コスト攻撃",
            "段数追加",
            "連続使用",
            "使用数参照"
        ]
    },
    "C011": {
        "packs": [],
        "source": "強敵固有",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃",
            "封印"
        ]
    },
    "C017": {
        "packs": [],
        "source": "強敵固有",
        "region": null,
        "category": "攻撃",
        "tags": [
            "多段攻撃",
            "高コスト攻撃",
            "最終段強化",
            "敵防壁参照"
        ]
    },
    "C028": {
        "packs": [],
        "source": "強敵固有",
        "region": null,
        "category": "攻撃",
        "tags": [
            "多段攻撃",
            "高コスト攻撃",
            "最終段強化",
            "軽減参照"
        ]
    },
    "C004": {
        "packs": [],
        "source": "イベント固有",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃",
            "高コスト攻撃"
        ]
    },
    "N14": {
        "packs": [
            "original"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃",
            "除外参照"
        ]
    },
    "N18": {
        "packs": [
            "original"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "補助",
        "tags": [
            "ドロー",
            "気力回復",
            "除外"
        ]
    },
    "N06": {
        "packs": [
            "original",
            "poison"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃",
            "毒付与"
        ]
    },
    "N09": {
        "packs": [
            "original",
            "poison"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "デバフ",
        "tags": [
            "毒付与",
            "全体付与",
            "除外"
        ]
    },
    "N17": {
        "packs": [
            "original",
            "multi"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "多段攻撃"
        ]
    },
    "C002": {
        "packs": [
            "original",
            "multi"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "補助",
        "tags": [
            "各段強化",
            "戦闘中強化"
        ]
    },
    "C005": {
        "packs": [
            "original",
            "multi"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "多段攻撃",
            "高コスト攻撃",
            "ドロー（軽量鍛造時なし）"
        ]
    },
    "C003": {
        "packs": [
            "original",
            "multi"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "多段攻撃",
            "高コスト攻撃",
            "使用数参照",
            "各段強化",
            "戦闘累計攻撃カード参照"
        ]
    },
    "C008": {
        "packs": [
            "original",
            "heavy"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃",
            "高コスト攻撃",
            "軽減参照",
            "条件付きドロー"
        ]
    },
    "N13": {
        "packs": [
            "original",
            "heavy"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃",
            "高コスト攻撃",
            "戦闘累計防壁獲得量参照"
        ]
    },
    "N12": {
        "packs": [
            "original",
            "guard"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "防御",
        "tags": [
            "防壁獲得",
            "除外"
        ]
    },
    "N08": {
        "packs": [
            "original",
            "guard"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃",
            "防壁参照"
        ]
    },
    "N10": {
        "packs": [
            "original",
            "guard"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "防御",
        "tags": [
            "防壁獲得",
            "脱力",
            "全体付与"
        ]
    },
    "N07": {
        "packs": [
            "original",
            "guard"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "防御",
        "tags": [
            "防壁獲得"
        ]
    },
    "C020": {
        "packs": [
            "original",
            "chain"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃",
            "初手使用",
            "連続使用",
            "軽減参照",
            "条件付きドロー"
        ]
    }
};
// 既存50系列は入手経路に関係なくオリジナルに所属する。
for (const info of Object.values(firstWaveClassification))
    if (!info.packs.includes("original"))
        info.packs.unshift("original");
Object.assign(firstWaveClassification, {
    "C029": {
        "packs": [
            "poison"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "デバフ",
        "tags": [
            "毒付与"
        ]
    },
    "C030": {
        "packs": [
            "poison"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "補助",
        "tags": [
            "毒付与",
            "ドロー",
            "除外"
        ]
    },
    "C031": {
        "packs": [
            "poison"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "補助",
        "tags": [
            "毒参照",
            "条件付きドロー",
            "毒付与（＋以上）",
            "除外"
        ]
    },
    "C032": {
        "packs": [
            "poison"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "補助",
        "tags": [
            "毒強化",
            "ターン中強化"
        ]
    },
    "C033": {
        "packs": [
            "poison"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "補助",
        "tags": [
            "コスト軽減",
            "ドロー",
            "除外"
        ]
    },
    "C034": {
        "packs": [
            "poison"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "多段攻撃",
            "毒付与"
        ]
    },
    "C035": {
        "packs": [
            "poison"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "防御",
        "tags": [
            "防壁獲得",
            "毒付与"
        ]
    },
    "C036": {
        "packs": [
            "poison"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃",
            "毒参照"
        ]
    },
    "C037": {
        "packs": [
            "poison"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "デバフ",
        "tags": [
            "毒増幅",
            "毒参照"
        ]
    },
    "C038": {
        "packs": [
            "poison"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "防御",
        "tags": [
            "防壁獲得",
            "毒参照"
        ]
    },
    "C039": {
        "packs": [
            "poison"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃",
            "毒付与",
            "脱力"
        ]
    },
    "C040": {
        "packs": [
            "poison"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "デバフ",
        "tags": [
            "毒転写",
            "毒参照"
        ]
    },
    "C041": {
        "packs": [
            "poison"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "補助",
        "tags": [
            "毒強化",
            "戦闘中強化",
            "除外"
        ]
    },
    "C042": {
        "packs": [
            "poison"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃",
            "高コスト攻撃",
            "毒消費"
        ]
    },
    "C043": {
        "packs": [
            "poison"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "デバフ",
        "tags": [
            "毒即時発動",
            "毒参照",
            "除外"
        ]
    },
    "C044": {
        "packs": [
            "poison"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "防御",
        "tags": [
            "防壁獲得",
            "毒付与",
            "全体付与"
        ]
    },
    "C045": {
        "packs": [
            "poison"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃",
            "高コスト攻撃",
            "毒参照"
        ]
    },
    "C046": {
        "packs": [
            "poison"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃",
            "高コスト攻撃",
            "毒消費",
            "除外"
        ]
    }
});
Object.assign(firstWaveClassification, {
    "C047": {
        "packs": [
            "multi"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "多段攻撃"
        ]
    },
    "C048": {
        "packs": [
            "multi"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "多段攻撃"
        ]
    },
    "C049": {
        "packs": [
            "multi"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "多段攻撃",
            "最終段強化"
        ]
    },
    "C050": {
        "packs": [
            "multi"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "多段攻撃",
            "ドロー"
        ]
    },
    "C051": {
        "packs": [
            "multi"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "多段攻撃",
            "高コスト攻撃"
        ]
    },
    "C052": {
        "packs": [
            "multi"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "多段攻撃",
            "高コスト攻撃",
            "最終段強化"
        ]
    }
});
Object.assign(firstWaveClassification, {
    "C053": {
        "packs": [
            "heavy"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃",
            "高コスト攻撃"
        ]
    },
    "C054": {
        "packs": [
            "heavy"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃",
            "高コスト攻撃",
            "防壁獲得"
        ]
    },
    "C055": {
        "packs": [
            "heavy"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃",
            "高コスト攻撃",
            "連続使用"
        ]
    },
    "C056": {
        "packs": [
            "heavy"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃",
            "高コスト攻撃",
            "敵防壁参照"
        ]
    },
    "C057": {
        "packs": [
            "heavy"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃",
            "高コスト攻撃",
            "軽減参照"
        ]
    },
    "C058": {
        "packs": [
            "chain"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃",
            "初手使用",
            "連続使用"
        ]
    },
    "C059": {
        "packs": [
            "chain"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "防御",
        "tags": [
            "防壁獲得",
            "連続使用"
        ]
    },
    "C060": {
        "packs": [
            "chain"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃",
            "連続使用"
        ]
    },
    "C061": {
        "packs": [
            "chain"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "防御",
        "tags": [
            "防壁獲得",
            "連続使用"
        ]
    },
    "C062": {
        "packs": [
            "chain"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃",
            "連続使用",
            "条件付きドロー"
        ]
    },
    "C063": {
        "packs": [
            "chain"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃",
            "使用数参照",
            "連続使用"
        ]
    },
    "C064": {
        "packs": [
            "chain"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "防御",
        "tags": [
            "防壁獲得",
            "使用数参照",
            "連続使用"
        ]
    }
});
Object.assign(firstWaveClassification, {
    "C065": {
        "packs": [
            "guard"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "防御",
        "tags": [
            "防壁獲得",
            "防壁参照"
        ]
    },
    "C066": {
        "packs": [
            "guard"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "防御",
        "tags": [
            "防壁獲得"
        ]
    },
    "C067": {
        "packs": [
            "guard"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "防御",
        "tags": [
            "防壁獲得",
            "ドロー"
        ]
    },
    "C068": {
        "packs": [
            "guard"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "防御",
        "tags": [
            "防壁獲得",
            "防壁参照"
        ]
    },
    "C069": {
        "packs": [
            "guard"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "防御",
        "tags": [
            "防壁獲得",
            "防壁参照"
        ]
    }
});
Object.assign(firstWaveClassification, {
    "C070": {
        "packs": [
            "heavy"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "多段攻撃",
            "高コスト攻撃",
            "段数追加",
            "実消費参照"
        ]
    },
    "C071": {
        "packs": [
            "heavy"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "単発攻撃",
            "高コスト攻撃",
            "コスト軽減",
            "ドロー"
        ]
    },
    "C072": {
        "packs": [
            "heavy"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "防御",
        "tags": [
            "防壁獲得",
            "連続使用"
        ]
    },
    "C073": {
        "packs": [
            "heavy"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "防御",
        "tags": [
            "防壁獲得",
            "手札参照"
        ]
    }
});
firstWaveClassification.C076 = { "packs": ["multi"], "source": "パック抽選", "region": null, "category": "攻撃", "tags": ["Xコスト", "可変段数攻撃", "多段攻撃（実行段数依存）"] };
for (const id of ["C074", "C075"])
    firstWaveClassification[id] = { packs: [], source: "恒常", region: null, category: "攻撃", tags: ["全体攻撃"] };
Object.assign(firstWaveClassification, {
    "C077": {
        "packs": [
            "multi"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "補助",
        "tags": [
            "段数追加",
            "最終段強化"
        ]
    },
    "C078": {
        "packs": [
            "multi"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "補助",
        "tags": [
            "各段強化",
            "ターン中強化",
            "ドロー",
            "除外"
        ]
    },
    "C079": {
        "packs": [
            "multi"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "補助",
        "tags": [
            "コスト軽減",
            "ドロー",
            "除外"
        ]
    },
    "C080": {
        "packs": [
            "multi"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "防御",
        "tags": [
            "防壁獲得",
            "段数参照"
        ]
    },
    "C081": {
        "packs": [
            "multi"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "補助",
        "tags": [
            "各段強化",
            "除外"
        ]
    },
    "C082": {
        "packs": [
            "multi"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "攻撃",
        "tags": [
            "多段攻撃",
            "全体攻撃",
            "高コスト攻撃"
        ]
    },
    "C083": {
        "packs": [
            "multi"
        ],
        "source": "パック抽選",
        "region": null,
        "category": "補助",
        "tags": [
            "各段強化",
            "戦闘中強化",
            "ドロー",
            "除外"
        ]
    }
});
function validPackSelection(packs) {
    if (!Array.isArray(packs) || !packs.length || new Set(packs).size !== packs.length || packs.some(p => !Object.hasOwn(firstWavePacks, p)))
        return false;
    return packs.length >= 2 || packs[0] === "original";
}
// 旧セーブの混在選択は維持し、新規のローグライク開始だけ新条件を適用。
function validNewPackSelection(packs) {
    return validPackSelection(packs) && (packs.includes("original") ? packs.length === 1 : packs.length >= 2);
}
function firstWaveCardEligible(id, packs, region, source) {
    const card = firstWaveClassification[id];
    if (!card)
        return false;
    if (card.source === "恒常")
        return true;
    if (card.source === "パック抽選")
        return card.packs.some(pack => packs.includes(pack));
    if (card.source === "地域固有")
        return card.region === region;
    return card.source === "強敵限定汎用" && source === "elite";
}
// 未実装系列は分類台帳にあっても k に存在しないため抽選しない。
// 候補が不足した場合、許可された同じ戦闘種別のレアリティだけで補い、それでも不足なら枠を減らす。
const firstWaveRewardSettings = { normalUpperPercent: 30, eliteUpperPercent: 30, choices: 3 };
function firstWaveRollCards(run, source) {
    if (!validPackSelection(run.packs))
        throw Error("選択パックが不正です");
    const region = floorInfo(run).region + 1, selected = [];
    const tiers = source === "battle" ? ["common", "rare"] : ["rare", "legend"];
    const pool = Object.keys(k).filter(id => firstWaveCardEligible(id, run.packs, region, source));
    for (let slot = 0; slot < firstWaveRewardSettings.choices; slot++) {
        const wanted = slot === 0 ? tiers[0] : (nextRandomInt(run, 100) < (source === "battle" ? firstWaveRewardSettings.normalUpperPercent : firstWaveRewardSettings.eliteUpperPercent) ? tiers[1] : tiers[0]);
        let options = pool.filter(id => !selected.includes(id) && k[id].rarity === wanted);
        if (!options.length)
            options = pool.filter(id => !selected.includes(id) && k[id].rarity === tiers[1 - tiers.indexOf(wanted)]);
        if (options.length)
            selected.push(options[nextRandomInt(run, options.length)]);
    }
    return selected;
}
function packNames(packs) {
    return packs ? packs.map(id => firstWavePacks[id]).join("・") : "不明（旧データ）";
}
const firstWaveShopPrices = { common: { min: 10, max: 30 }, rare: { min: 40, max: 60 }, legend: { min: 100, max: 120 }, step: 5 };
function firstWaveGeneralCards(run, count) {
    if (!validPackSelection(run.packs))
        throw Error("選択パックが不正です");
    const region = floorInfo(run).region + 1;
    return shuffleCards(run, Object.keys(k).filter(id => firstWaveCardEligible(id, run.packs, region, "general"))).slice(0, count);
}
function firstWaveShopPrice(run, id) {
    const range = firstWaveShopPrices[k[id]?.rarity];
    if (!range || typeof range !== "object")
        throw Error("カードの価格を決定できません");
    return range.min + firstWaveShopPrices.step * nextRandomInt(run, Math.floor((range.max - range.min) / firstWaveShopPrices.step) + 1);
}
function firstWaveBossCards(run, fixed) {
    const chosen = fixed.slice(), region = floorInfo(run).region + 1;
    const pool = Object.keys(k).filter(id => firstWaveCardEligible(id, run.packs, region, "general") && ["rare", "legend"].includes(k[id].rarity));
    for (let slot = 0; slot < 2; slot++) {
        const rarity = nextRandomInt(run, 2) ? "legend" : "rare";
        let candidates = pool.filter(id => !chosen.includes(id) && k[id].rarity === rarity);
        if (!candidates.length)
            candidates = pool.filter(id => !chosen.includes(id));
        if (candidates.length)
            chosen.push(candidates[nextRandomInt(run, candidates.length)]);
    }
    return chosen;
}
// 参照コストは強化・恒久変更とカード自身の条件変化を反映し、外部の予約・遺物軽減を含まない。
Object.assign(firstWaveClassification, { "C084": { "packs": ["heavy"], "source": "パック抽選", "region": null, "category": "補助", "tags": ["コスト軽減", "ドロー", "除外"] }, "C085": { "packs": ["heavy"], "source": "パック抽選", "region": null, "category": "補助", "tags": ["総威力強化"] }, "C086": { "packs": ["heavy"], "source": "パック抽選", "region": null, "category": "補助", "tags": ["特定カードドロー", "ドロー", "除外"] }, "C087": { "packs": ["heavy"], "source": "パック抽選", "region": null, "category": "補助", "tags": ["総威力強化", "ターン中強化"] }, "C088": { "packs": ["heavy"], "source": "パック抽選", "region": null, "category": "補助", "tags": ["気力回復", "次ターン効果", "ドロー", "除外"] }, "C089": { "packs": ["heavy"], "source": "パック抽選", "region": null, "category": "補助", "tags": ["踏み倒し", "ドロー", "除外"] }, "C090": { "packs": ["heavy"], "source": "パック抽選", "region": null, "category": "攻撃", "tags": ["単発攻撃", "全体攻撃", "高コスト攻撃", "防壁獲得"] }, "C091": { "packs": ["heavy"], "source": "パック抽選", "region": null, "category": "攻撃", "tags": ["単発攻撃", "高コスト攻撃", "コスト軽減", "連続使用"] }, "C092": { "packs": ["heavy"], "source": "パック抽選", "region": null, "category": "攻撃", "tags": ["単発攻撃", "全体攻撃", "高コスト攻撃", "除外"] } });
Object.assign(firstWaveClassification, { "C093": { "packs": ["chain"], "source": "パック抽選", "region": null, "category": "補助", "tags": ["ドロー", "連続使用（＋以上）", "除外"] }, "C094": { "packs": ["chain"], "source": "パック抽選", "region": null, "category": "補助", "tags": ["総威力強化", "連続使用（EX）", "条件付きドロー"] }, "C095": { "packs": ["chain"], "source": "パック抽選", "region": null, "category": "補助", "tags": ["気力回復", "連続使用", "条件付きドロー", "除外"] }, "C096": { "packs": ["chain"], "source": "パック抽選", "region": null, "category": "補助", "tags": ["総威力強化", "連続使用", "ターン中強化", "除外"] }, "C097": { "packs": ["chain"], "source": "パック抽選", "region": null, "category": "攻撃", "tags": ["単発攻撃", "直前カード参照", "連続使用"] }, "C098": { "packs": ["chain"], "source": "パック抽選", "region": null, "category": "防御", "tags": ["防壁獲得", "直前カード参照", "連続使用"] }, "C099": { "packs": ["chain"], "source": "パック抽選", "region": null, "category": "補助", "tags": ["ドロー", "コスト軽減", "連続使用", "除外"] }, "C100": { "packs": ["chain"], "source": "パック抽選", "region": null, "category": "補助", "tags": ["気力回復", "条件付きドロー", "連続使用", "除外"] }, "C101": { "packs": ["chain"], "source": "パック抽選", "region": null, "category": "攻撃", "tags": ["単発攻撃", "全体攻撃", "高コスト攻撃", "連続使用"] }, "C102": { "packs": ["chain"], "source": "パック抽選", "region": null, "category": "攻撃", "tags": ["単発攻撃", "高コスト攻撃", "使用数参照", "連続使用"] } });
firstWaveClassification.C103 = { packs: ["chain"], source: "パック抽選", region: null, category: "補助", tags: ["コスト軽減", "ドロー", "除外"] };
Object.assign(firstWaveClassification, { "C104": { "packs": ["guard"], "source": "パック抽選", "region": null, "category": "補助", "tags": ["コスト軽減", "ドロー", "除外"] }, "C105": { "packs": ["guard"], "source": "パック抽選", "region": null, "category": "補助", "tags": ["防壁強化", "ターン中強化"] }, "C106": { "packs": ["guard"], "source": "パック抽選", "region": null, "category": "防御", "tags": ["防壁維持", "次ターン効果", "除外"] }, "C107": { "packs": ["guard"], "source": "パック抽選", "region": null, "category": "防御", "tags": ["防壁獲得", "戦闘中強化", "次ターン効果", "ドロー", "除外"] }, "C108": { "packs": ["guard"], "source": "パック抽選", "region": null, "category": "防御", "tags": ["防壁獲得", "反撃"] }, "C109": { "packs": ["guard"], "source": "パック抽選", "region": null, "category": "攻撃", "tags": ["単発攻撃", "防壁消費"] }, "C110": { "packs": ["guard"], "source": "パック抽選", "region": null, "category": "攻撃", "tags": ["単発攻撃", "全体攻撃", "Xコスト", "防壁消費", "除外"] }, "C111": { "packs": ["guard"], "source": "パック抽選", "region": null, "category": "防御", "tags": ["防壁獲得", "次ターン効果"] }, "C112": { "packs": ["guard"], "source": "パック抽選", "region": null, "category": "補助", "tags": ["防壁強化", "ターン中強化", "除外"] }, "C113": { "packs": ["guard"], "source": "パック抽選", "region": null, "category": "防御", "tags": ["防壁獲得", "防壁維持", "次ターン効果", "除外"] }, "C114": { "packs": ["guard"], "source": "パック抽選", "region": null, "category": "補助", "tags": ["防壁強化", "戦闘中強化", "除外"] } });
Object.assign(firstWaveClassification, { "C115": { "packs": ["multi"], "source": "パック抽選", "region": null, "category": "攻撃", "tags": ["多段攻撃", "防壁破壊", "追加ダメージ"] }, "C116": { "packs": ["multi"], "source": "パック抽選", "region": null, "category": "攻撃", "tags": ["多段攻撃", "ランダム攻撃"] }, "C117": { "packs": ["chain"], "source": "パック抽選", "region": null, "category": "補助", "tags": ["条件付きドロー", "気力回復（EX）", "連続使用", "戦闘中強化", "除外"] } });
// 実際に使用順・直前のカードを参照する効果に基づく対象判定。表示用タグは参照しない。
function firstWaveHasChainCondition(ref) {
    if (ref.id === "C022" || ref.id === "C094")
        return ref.upgradeLevel === 2;
    if (ref.id === "C026")
        return ref.upgradeLevel === 2 || !!ref.forgeId;
    if (ref.id === "C093")
        return ref.upgradeLevel >= 1;
    return new Set(["C006", "C010", "C014", "C019", "C020", "C055", "C058", "C059", "C060", "C061", "C062", "C063", "C064", "C072", "C091", "C095", "C096", "C097", "C098", "C099", "C100", "C101", "C102", "C117"]).has(ref.id);
}
function firstWaveReferenceCost(run, ref) {
    const stats = cardStats(ref), c = run.combat;
    let cost = Math.max(0, stats.cost - ref.perm);
    if (!c)
        return cost;
    if (ref.id === "C091" && c.attacks === 0)
        cost = Math.max(0, cost - 1);
    if (ref.id === "C006")
        cost = Math.max(0, cost - c.attacks);
    if (ref.forgeId === "C008" && !c.once.C008)
        cost = Math.max(0, cost - 1);
    if (ref.forgeId === "C020" && c.last === 0)
        cost = Math.max(0, cost - 1);
    return cost;
}
function firstWaveBoss5Cards(run) {
    const chosen = [];
    const pool = Object.keys(k).filter(id => { const info = firstWaveClassification[id]; return info?.source === "パック抽選" && info.packs.some(p => run.packs.includes(p)) && ["rare", "legend"].includes(k[id].rarity); });
    for (let slot = 0; slot < 5; slot++) {
        const rarity = nextRandomInt(run, 2) ? "legend" : "rare";
        let candidates = pool.filter(id => !chosen.includes(id) && k[id].rarity === rarity);
        if (!candidates.length)
            candidates = pool.filter(id => !chosen.includes(id));
        if (candidates.length)
            chosen.push(candidates[nextRandomInt(run, candidates.length)]);
    }
    return chosen;
}
function firstWaveBoss5Eligible(id, packs) {
    const info = firstWaveClassification[id];
    return !!info && info.source === "パック抽選" && info.packs.some(p => packs.includes(p)) && ["rare", "legend"].includes(k[id].rarity);
}
var k = {};
function defineOriginal(e, t, n, s = {}) {
    let r = "C" + String(e).padStart(3, "0"), { name: o, cost: a } = ct.cards[r];
    k[r] = {
        id: r,
        name: o,
        cost: a,
        art: t,
        kind: s.damage ? "attack" : "skill",
        rarity: [4, 7, 14, 16, 24, 25, 28].includes(e)
            ? "legend"
            : [3, 5, 6, 8, 10, 11, 17, 19, 22, 23].includes(e)
                ? "rare"
                : "common",
        source: e === 4 ? "provisional" : "original",
        text: n,
        ...s,
    };
}
var he = (e = 1, t = 0, n = !0) => ({ discount: { amount: e, min: t, attack: n } });
defineOriginal(1, 9, "金貨＋5。2枚引く。", { draw: 2 });
defineOriginal(2, 10, "この戦闘中、剣舞の全段に＋2。重複する。");
defineOriginal(3, 2, "戦闘中の先行攻撃6枚ごとに全段＋1。", { damage: 4, hits: 8 });
defineOriginal(4, 4, "主刃77。腕輪で0なら93／主刃116。破壊時に追撃。次の攻撃−1。コスト0なら気力＋1。", {
    damage: 62,
    ...he(),
});
defineOriginal(5, 2, "研ぎ澄ますで全段を強化できる。", { damage: 5, hits: 6 });
defineOriginal(6, 2, "このターンの先行攻撃1枚につきコスト−1。", { damage: 6, hits: 6 });
defineOriginal(7, 4, "各段のダメージ加算値が2倍。", { damage: 8, hits: 8 });
defineOriginal(8, 0, "初回コスト−1。軽減時に2枚引く。", { damage: 23 });
defineOriginal(9, 5, "次の攻撃−1。多段なら最終段＋4。", { ...he(), exhaust: !0 });
defineOriginal(10, 2, "このターンにコスト0を2枚使用済みなら6段。", { damage: 7, hits: 4 });
defineOriginal(11, 0, "特殊能力を1ターン封印。強敵とボスには半減。", { damage: 26 });
defineOriginal(12, 3, "次の攻撃−1。撃破したら1枚引く。", { ...he(), exhaust: !0 });
defineOriginal(13, 3, "このターン、次の軽減カードで1枚引く。", { exhaust: !0 });
defineOriginal(14, 2, "このターンに気力0を3枚以上使用済みなら＋2段。", { damage: 8, hits: 5 });
defineOriginal(15, 5, "次の攻撃−1。0になれば初段＋6。", { ...he(), exhaust: !0 });
defineOriginal(16, 3, "次の攻撃−2。0になれば1枚引く（毎ターン1回）。", { ...he(2) });
defineOriginal(17, 7, "敵に防壁があると最終段＋10。", { damage: 6, hits: 6 });
defineOriginal(18, 7, "次の攻撃−1。防壁を破壊したら1枚引く。", { ...he(), exhaust: !0 });
defineOriginal(19, 4, "このターンに元コスト2以上の攻撃を使っていれば最終段＋10。", { damage: 14, hits: 4 });
defineOriginal(20, 0, "軽減時に1枚引く。", { damage: 17 });
defineOriginal(21, 5, "次の元コスト3以上の攻撃−2。0になれば気力＋1。", { ...he(2, 3), exhaust: !0 });
defineOriginal(22, 3, "2枚引く。このターンにコスト0を2枚使用済みならさらに1枚。", { draw: 2 });
defineOriginal(23, 3, "2枚引く。このターン、次のコスト0攻撃で気力＋1。", { draw: 2, exhaust: !0 });
defineOriginal(24, 5, "次の元コスト2以上の攻撃−2。0になれば2枚引く。", { ...he(2, 2) });
defineOriginal(25, 4, "コスト軽減時は威力＋12。", { damage: 58 });
defineOriginal(26, 3, "2枚引く。直前がコスト0なら気力＋1。", { draw: 2 });
defineOriginal(27, 3, "次の元コスト2以上のカード−1。0になれば1枚引く。", { ...he(1, 2, !1), exhaust: !0 });
defineOriginal(28, 4, "戦闘中の先行コスト軽減合計3以上で最終段＋16。", { damage: 16, hits: 3 });
function defineCard(e, t, n, s, r, o) {
    k[e] = {
        id: e,
        name: t,
        cost: n,
        art: s,
        text: r,
        kind: o.damage ? "attack" : o.guard ? "guard" : "skill",
        rarity: "common",
        source: "new",
        ...o,
    };
}
defineCard("N01", "斬撃", 1, 0, "", { damage: 10, rarity: "basic" });
defineCard("N02", "防御", 1, 1, "", { guard: 8, rarity: "basic" });
defineCard("N03", "双連斬", 1, 2, "", { damage: 5, hits: 2 });
defineCard("N04", "潮読み", 1, 3, "1枚引く。", { guard: 5, draw: 1 });
defineCard("N06", "毒棘", 1, 6, "毒を6与える。", { damage: 8, poison: 6 });
defineCard("N07", "氷城", 2, 7, "", { guard: 23 });
defineCard("N08", "盾撃", 1, 1, "防壁5以上なら威力を加算。", { damage: 5, rarity: "common" });
defineCard("N09", "蝕む霧", 1, 6, "全ての敵に毒を8与える。", { poison: 8, exhaust: !0 });
defineCard("N10", "凍結結界", 1, 7, "敵全体に脱力を2与える。", { guard: 7, weak: 2, rarity: "rare" });
defineCard("N11", "忘却の灯", 0, 5, "2枚引く。", { draw: 2, exhaust: !0 });
defineCard("N12", "沈黙の契り", 0, 1, "", { guard: 6, exhaust: !0 });
defineCard("N13", "城塞崩し", 2, 4, "戦闘中の累計防壁の半分を加算。", { damage: 19, rarity: "rare" });
defineCard("N14", "残滓の刃", 1, 0, "除外札1枚につき威力＋6。", { damage: 12 });
defineCard("N15", "重撃", 2, 4, "", { damage: 15 });
defineCard("N16", "速斬", 0, 0, "", { damage: 3 });
defineCard("N17", "双牙", 1, 2, "", { damage: 4, hits: 2 });
defineCard("N18", "集中", 0, 5, "", { draw: 1, exhaust: !0 });
defineCard("N19", "鉄壁", 2, 1, "", { guard: 13 });
defineCard("B01", "王殺し", 2, 4, "", { damage: 16, rarity: "legend" });
defineCard("B02", "限界突破", 0, 5, "", { exhaust: !0, rarity: "legend" });
defineCard("B03", "潮壁", 1, 7, "", { guard: 10, rarity: "legend" });
defineCard("B04", "深海の咆哮", 2, 3, "", { damage: 18, rarity: "legend" });
// 第1弾・毒パック。設計ID P06/P07 は既存 N06/N09 を使用する。
const poisonPackIds = ["C029", "C030", "C031", "C032", "C033", "C034", "C035", "C036", "C037", "C038", "C039", "C040", "C041", "C042", "C043", "C044", "C045", "C046"];
const poisonPackDirect = new Set(["C029", "C030", "C034", "C035", "C039", "C044"]);
for (const [id, name, cost, kind, rarity] of [
    ["C029", "毒針", 0, "skill", "common"], ["C030", "毒性反応", 0, "skill", "common"], ["C031", "瘴気循環", 0, "skill", "rare"], ["C032", "毒液濃縮", 0, "skill", "common"], ["C033", "毒脈解放", 0, "skill", "rare"],
    ["C034", "毒刃", 1, "attack", "common"], ["C035", "瘴壁", 1, "guard", "common"], ["C036", "毒穿ち", 1, "attack", "common"], ["C037", "腐食", 1, "skill", "rare"], ["C038", "毒霧の守り", 1, "guard", "common"], ["C039", "衰弱毒", 1, "attack", "rare"], ["C040", "感染連鎖", 1, "skill", "rare"],
    ["C041", "猛毒の契り", 2, "skill", "legend"], ["C042", "毒喰らい", 2, "attack", "rare"], ["C043", "腐滅の刻", 2, "skill", "legend"], ["C044", "瘴気結界", 2, "guard", "common"], ["C045", "毒蝕の呪い", 2, "attack", "rare"], ["C046", "死毒爆発", 3, "attack", "legend"]
])
    defineCard(id, name, cost, 6, "", { kind, rarity });
// 多段攻撃パックの実装済み6系列。残りは未実装として抽選対象に含めない。
const multiPackIds = ["C047", "C048", "C049", "C050", "C051", "C052"];
for (const [id, name, cost, rarity] of [["C047", "瞬連斬", 0, "common"], ["C048", "三連斬", 1, "common"], ["C049", "追い刃", 1, "common"], ["C050", "斬撃観測", 1, "common"], ["C051", "百花連刃", 3, "rare"], ["C052", "終刃乱舞", 3, "legend"]])
    defineCard(id, name, cost, 2, "", { kind: "attack", rarity });
const heavyChainPackIds = ["C053", "C054", "C055", "C056", "C057", "C058", "C059", "C060", "C061", "C062", "C063", "C064", "C070", "C071", "C072", "C073"];
for (const [id, name, cost, kind, rarity] of [
    ["C053", "破城斬", 2, "attack", "common"], ["C054", "震撃", 2, "attack", "common"], ["C055", "追重撃", 2, "attack", "common"], ["C056", "粉砕", 3, "attack", "rare"], ["C057", "王断", 3, "attack", "legend"],
    ["C058", "先陣", 0, "attack", "common"], ["C059", "軽身", 0, "guard", "common"], ["C060", "連鎖斬", 1, "attack", "common"], ["C061", "連鎖防御", 1, "guard", "common"], ["C062", "疾風斬", 1, "attack", "common"], ["C063", "連動撃", 1, "attack", "common"], ["C064", "連鎖障壁", 2, "guard", "rare"], ["C070", "重刃連撃", 2, "attack", "rare"], ["C071", "重刃の残響", 2, "attack", "rare"], ["C072", "重装防壁", 1, "guard", "common"], ["C073", "不動の構え", 0, "guard", "common"]
])
    defineCard(id, name, cost, 4, "", { kind, rarity });
const guardPackIds = ["C065", "C066", "C067", "C068", "C069"];
for (const [id, name, cost, rarity] of [["C065", "余剰防壁", 0, "common"], ["C066", "堅守", 1, "common"], ["C067", "守勢観測", 1, "common"], ["C068", "重ね盾", 1, "common"], ["C069", "護壁増幅", 2, "rare"]])
    defineCard(id, name, cost, 1, "", { kind: "guard", rarity });
// 恒常カード：大薙ぎ払いと気力放出。
defineCard("C074", "大薙ぎ払い", 3, 4, "", { kind: "attack", rarity: "common", allEnemies: true });
defineCard("C075", "気力放出", 0, 4, "", { kind: "attack", rarity: "common", allEnemies: true, xCost: true });
defineCard("C076", "無限連閃", 0, 2, "", { kind: "attack", rarity: "legend", xCost: true });
const multiEffectIds = ["C077", "C078", "C079", "C080", "C081", "C082", "C083"];
for (const [id, name, cost, kind, rarity] of [["C077", "連刃準備", 0, "skill", "common"], ["C078", "刃の集中", 1, "skill", "rare"], ["C079", "連刃解放", 0, "skill", "rare"], ["C080", "連刃防壁", 0, "guard", "common"], ["C081", "連撃の構え", 1, "skill", "rare"], ["C082", "円月連斬", 2, "attack", "rare"], ["C083", "剣聖の契り", 2, "skill", "legend"]])
    defineCard(id, name, cost, 2, "", { kind, rarity, allEnemies: id === "C082" });
const heavyExtraIds = ["C084", "C085", "C086", "C087", "C088", "C089", "C090", "C091", "C092"];
for (const [id, name, cost, kind, rarity] of [["C084", "重刃解放", 0, "skill", "rare"], ["C085", "重撃準備", 0, "skill", "common"], ["C086", "静心", 0, "skill", "common"], ["C087", "重刃の構え", 1, "skill", "common"], ["C088", "力の蓄積", 1, "skill", "common"], ["C089", "限界の先", 1, "skill", "legend"], ["C090", "断界斬", 3, "attack", "common"], ["C091", "決意の一撃", 3, "attack", "rare"], ["C092", "天崩", 4, "attack", "legend"]])
    defineCard(id, name, cost, 4, "", { kind, rarity, allEnemies: id === "C090" || id === "C092" });
const chainExtraIds = ["C103", "C093", "C094", "C095", "C096", "C097", "C098", "C099", "C100", "C101", "C102"];
for (const [id, name, cost, kind, rarity] of [["C103", "連鎖解放", 0, "skill", "rare"], ["C093", "連鎖観測", 0, "skill", "common"], ["C094", "加速する刃", 0, "skill", "rare"], ["C095", "連鎖点火", 0, "skill", "rare"], ["C096", "流転の構え", 1, "skill", "rare"], ["C097", "交差斬", 1, "attack", "common"], ["C098", "返し盾", 1, "guard", "common"], ["C099", "追風", 1, "skill", "rare"], ["C100", "連鎖再起", 1, "skill", "legend"], ["C101", "旋風連斬", 2, "attack", "common"], ["C102", "終極連鎖", 3, "attack", "legend"]])
    defineCard(id, name, cost, 4, "", { kind, rarity, allEnemies: id === "C101" });
const guardExtraIds = ["C104", "C105", "C106", "C107", "C108", "C109", "C110", "C111", "C112", "C113", "C114"];
for (const [id, name, cost, kind, rarity] of [["C104", "防壁解放", 0, "skill", "rare"], ["C105", "盾の構え", 0, "skill", "common"], ["C106", "残壁", 1, "guard", "rare"], ["C107", "守護の契り", 1, "guard", "rare"], ["C108", "盾の返礼", 1, "guard", "common"], ["C109", "防壁転換", 1, "attack", "common"], ["C110", "背水の崩城", 0, "attack", "legend"], ["C111", "二重城壁", 2, "guard", "common"], ["C112", "鉄城の陣", 2, "skill", "rare"], ["C113", "不落の城塞", 3, "guard", "legend"], ["C114", "守護王の誓い", 3, "skill", "legend"]])
    defineCard(id, name, cost, 1, "", { kind, rarity, xCost: id === "C110", allEnemies: id === "C110" });
defineCard("C115", "刃の余波", 1, 2, "", { kind: "attack", rarity: "common" });
defineCard("C116", "乱れ斬り", 1, 2, "", { kind: "attack", rarity: "common" });
defineCard("C117", "無窮の構え", 2, 4, "", { kind: "skill", rarity: "legend" });
var _t = ["N01", "N01", "N01", "N01", "N01", "N02", "N02", "N02", "N02", "C001"], Et = { attack: "攻撃", guard: "防御", skill: "技巧" }, Ot = { basic: "基本", common: "通常", rare: "希少", legend: "伝説" }, es = ["通常", "＋", "EX"], ts = structuredClone(k), Ks = {
    C003: [3, 3, 4],
    C004: [28, 43, 62],
    C005: [3, 4, 5],
    C006: [4, 5, 6],
    C007: [5, 7, 8],
    C008: [16, 23, 31],
    C010: [5, 6, 7],
    C011: [10, 18, 26],
    C014: [5, 6, 8],
    C017: [4, 5, 6],
    C019: [8, 11, 14],
    C020: [8, 12, 17],
    C025: [30, 44, 58],
    C028: [8, 12, 16],
    C115: [2, 3, 4], C116: [3, 4, 4],
    C109: [0, 0, 0], C110: [4, 5, 6],
    C097: [7, 10, 13], C101: [8, 11, 15], C102: [15, 20, 25],
    C090: [16, 22, 28], C091: [27, 36, 45], C092: [32, 44, 56],
    C082: [3, 4, 4],
    C074: [18, 24, 30], C075: [5, 7, 9], C076: [5, 7, 9],
    C070: [8, 11, 15], C071: [14, 20, 27],
    C053: [20, 27, 34], C054: [12, 17, 23], C055: [13, 18, 24], C056: [25, 33, 42], C057: [32, 42, 52], C058: [3, 4, 5], C060: [5, 7, 9], C062: [6, 9, 12], C063: [6, 9, 12],
    C047: [1, 2, 2], C048: [2, 3, 4], C049: [3, 4, 5], C050: [2, 3, 4], C051: [2, 3, 3], C052: [4, 5, 5],
    C034: [2, 3, 5], C036: [6, 8, 10], C039: [3, 5, 7], C042: [8, 12, 12], C045: [10, 14, 18], C046: [15, 20, 25],
    N01: [6, 9, 12],
    N03: [4, 5, 7],
    N06: [4, 6, 12],
    N08: [5, 8, 12],
    N13: [12, 18, 24],
    N14: [7, 12, 17],
    N15: [15, 22, 30],
    N16: [3, 5, 8],
    N17: [4, 6, 8],
    B01: [16, 23, 31],
    B04: [18, 25, 34],
}, Qs = {
    C003: [4, 6, 8],
    C005: [4, 5, 6],
    C006: [4, 5, 6],
    C007: [7, 7, 8],
    C010: [3, 4, 4],
    C014: [4, 5, 5],
    C017: [4, 5, 6],
    C019: [3, 4, 4],
    C115: [2, 2, 2], C116: [4, 4, 5],
    C082: [2, 2, 3],
    C070: [2, 2, 2],
    C034: [2, 2, 2], C047: [2, 2, 3], C048: [3, 3, 3], C049: [2, 2, 2], C050: [2, 2, 2], C051: [8, 8, 10], C052: [5, 5, 6],
}, _s = {
    N02: [5, 7, 9],
    N04: [4, 6, 9],
    N07: [15, 20, 25],
    N10: [5, 8, 12],
    N12: [4, 7, 10],
    N19: [13, 18, 24],
    C108: [3, 5, 8], C111: [10, 14, 18], C113: [20, 25, 30],
    C098: [4, 6, 8],
    C090: [4, 6, 9],
    C072: [5, 7, 9],
    C080: [2, 4, 6],
    C065: [2, 4, 6], C066: [7, 9, 11], C067: [5, 7, 9], C068: [5, 7, 9],
    C054: [4, 6, 9], C059: [2, 3, 4], C061: [4, 6, 8], C064: [8, 11, 14],
    C035: [5, 7, 9], C038: [5, 7, 9], C044: [10, 14, 18],
    B03: [10, 14, 18],
    B02: [0, 4, 8],
}, zt = { C008: 1, C012: 1, C013: 1, C015: 1, C018: 1 };
function makeCard(e, t = 0, n = 0, s = "", r = acquisitionFor(e).label) {
    return { id: e, uid: t, upgradeLevel: n, forgeId: s, origin: r, perm: 0 };
}
// Target selection follows what the current form actually affects, not just its broad card kind.
function cardRequiresTarget(ref) {
    const data = cardStats(ref);
    if (data.kind === "attack" && !data.allEnemies && data.id !== "C116")
        return true;
    if (data.poisonScope === "one")
        return true;
    return ["C037", "C040"].includes(data.id) || (data.id === "C043" && ref.upgradeLevel === 0);
}
function nextUpgrade(e) {
    return { ...e, upgradeLevel: Math.min(2, e.upgradeLevel + 1) };
}
function cardStats(e) {
    let { id: t, upgradeLevel: n, forgeId: s } = e, r = n === 2, o = n >= 1, a = !!s, i = ts[t], c = {
        ...i,
        stage: n,
        forged: a,
        forgeName: V[s]?.name,
        damage: Ks[t]?.[n],
        guard: _s[t]?.[n],
        hits: Qs[t]?.[n] || i.hits,
    }, f = (z, G, Ce) => [z, G, Ce][n], u = t === "C011" ? "封機剣" : i.name.split("・")[0].replace(/(EX|＋)$/, "");
    c.name =
        t === "C004" && s === "resonance"
            ? "王剣・霜炉風迅／呼応式"
            : u + ["", "＋", "EX"][n] + (a ? "・" + c.forgeName : "");
    let d = (z, G = 0, Ce = !0) => {
        c.discount = { amount: z, min: G, attack: Ce };
    }, v = (z) => {
        ((c.draw = z), (c.text = z + "枚引く。"));
    }, y = (z) => (c.guard = (c.guard || 0) + z);
    if (["C115", "C116", "C117"].includes(t)) {
        if (a) {
            if (c.kind === "attack")
                c.damage++;
            else
                c.guard = (c.guard || 0) + 3;
        }
        if (t === "C115")
            c.text = "最終段で防壁を破壊すると追加威力" + f(4, 6, 10) + "。";
        if (t === "C116")
            c.text = "各段ごとにランダムな敵を攻撃。";
        if (t === "C117") {
            c.exhaust = true;
            c.text = "戦闘中、以降の5枚目に" + (o ? 2 : 1) + "枚引く。" + (r ? "さらに気力＋1。" : "");
        }
        c.originalCost = c.cost;
        return Object.assign(c, { acquisition: "pack", sourceIds: [], label: t === "C117" ? "連続使用パック" : "多段攻撃パック", sourceStatus: "new" });
    }
    if (guardExtraIds.includes(t)) {
        if (a) {
            if (c.kind === "attack")
                c.damage += c.xCost ? 1 : 3;
            else
                c.guard = (c.guard || 0) + 3;
        }
        if (t === "C104") {
            c.discount = { amount: 2, min: 0, attack: false, guardOnly: true };
            c.exhaust = !r;
            c.draw = o ? 1 : 0;
            c.text = "次の防御カードのコスト−2。" + (o ? "1枚引く。" : "");
        }
        if (t === "C105")
            c.text = "次の防御カードによる防壁＋" + f(3, 5, 7) + "。";
        if (t === "C106") {
            c.exhaust = !o;
            c.text = "次ターンに残存防壁を最大" + f(5, 5, 8) + "維持。";
        }
        if (t === "C107") {
            c.exhaust = !o;
            c.draw = r ? 1 : 0;
            c.text = "戦闘中、次ターン以降の開始時に防壁3。" + (r ? "1枚引く。" : "");
        }
        if (t === "C108")
            c.text = "このターン最初の完全防御時、攻撃した敵に威力" + f(5, 8, 11) + "の反撃。";
        if (t === "C109")
            c.text = "防壁を最大" + f(6, 9, 12) + "消費し、消費量の2倍の威力。";
        if (t === "C110") {
            c.exhaust = true;
            c.text = "残り気力と防壁を全消費。敵全体に消費気力と防壁に応じた威力。";
        }
        if (t === "C111")
            c.text = "次ターン開始時に防壁" + f(5, 7, 10) + "。";
        if (t === "C112") {
            c.exhaust = !r;
            c.text = "このターン、以降の防御カード使用ごとに防壁＋" + f(3, 5, 5) + "。";
        }
        if (t === "C113") {
            c.exhaust = true;
            c.text = "次ターンに残存防壁をすべて維持。";
        }
        if (t === "C114") {
            c.exhaust = true;
            c.text = "戦闘中、防御カード使用ごとに防壁＋" + f(2, 3, 4) + "。";
        }
        c.originalCost = c.cost;
        return Object.assign(c, { acquisition: "pack", sourceIds: [], label: "防壁パック", sourceStatus: "new" });
    }
    if (chainExtraIds.includes(t)) {
        if (a) {
            if (c.kind === "attack")
                c.damage += 3;
            else
                c.guard = (c.guard || 0) + 3;
        }
        if (t === "C103") {
            c.discount = { amount: 2, min: 0, attack: false, chainOnly: true };
            c.exhaust = !r;
            c.draw = o ? 1 : 0;
            c.text = "次の連続使用条件を持つカードのコスト−2。" + (o ? "1枚引く。" : "");
        }
        if (t === "C093") {
            c.exhaust = !r;
            c.draw = 1;
            c.text = "1枚引く。" + (o ? "3枚目以降ならさらに1枚。" : "");
        }
        if (t === "C094")
            c.text = "次の攻撃の総威力＋" + f(3, 5, 5) + "。" + (r ? "4枚目以降なら1枚引く。" : "");
        if (t === "C095") {
            c.exhaust = !r;
            c.text = "5枚目以降なら気力＋1" + (o ? "、1枚引く" : "") + "。同名カードは各ターン1回。";
        }
        if (t === "C096") {
            c.exhaust = !r;
            c.text = "このターンの4枚目以降の攻撃の総威力＋" + f(3, 5, 5) + "。";
        }
        if (t === "C097")
            c.text = "直前が防御カードなら威力＋" + f(4, 6, 8) + "。";
        if (t === "C098")
            c.text = "直前が攻撃カードなら防壁＋" + f(3, 3, 4) + "。";
        if (t === "C099") {
            c.exhaust = !o;
            c.draw = r ? 3 : 2;
            c.text = c.draw + "枚引く。5枚目以降なら次のカードのコスト−1。";
        }
        if (t === "C100") {
            c.exhaust = !r;
            c.text = "5枚目以降なら気力＋2、" + (o ? 2 : 1) + "枚引く。";
        }
        if (t === "C101")
            c.text = "敵全体に攻撃。4枚目以降なら威力＋" + f(6, 8, 10) + "。";
        if (t === "C102")
            c.text = "先に使用したカード数×" + f(3, 4, 5) + "を威力に加算（上限" + f(30, 40, 50) + "）。";
        c.originalCost = c.cost;
        return Object.assign(c, { acquisition: "pack", sourceIds: [], label: "連続使用パック", sourceStatus: "new" });
    }
    if (heavyExtraIds.includes(t)) {
        if (a) {
            if (c.kind === "attack")
                c.damage += 3;
            else
                c.guard = (c.guard || 0) + 3;
        }
        if (t === "C084") {
            c.discount = { amount: 2, min: 2, attack: true };
            c.exhaust = !r;
            c.draw = o ? 1 : 0;
            c.text = "次の高コスト攻撃のコスト−2。" + (o ? "1枚引く。" : "");
        }
        if (t === "C085")
            c.text = "次の高コスト攻撃の総威力＋" + f(4, 6, 9) + "。";
        if (t === "C086") {
            c.exhaust = !r;
            c.draw = o ? 1 : 0;
            c.text = "山札から高コスト攻撃をランダムに1枚引く。" + (o ? "さらに1枚引く。" : "");
        }
        if (t === "C087")
            c.text = "このターン中、高コスト攻撃の総威力＋" + f(5, 8, 10) + "。";
        if (t === "C088") {
            c.exhaust = !r;
            c.draw = o ? 1 : 0;
            c.text = "次のターン開始時に気力＋2。" + (o ? "1枚引く。" : "");
        }
        if (t === "C089") {
            c.exhaust = true;
            c.draw = n;
            c.text = "次に使用する元コスト3以上の攻撃カードの消費気力を0にする。" + (n ? n + "枚引く。" : "");
        }
        if (t === "C090")
            c.text = "敵全体に攻撃。";
        if (t === "C091")
            c.text = "ターン最初の攻撃カードならコスト−1。";
        if (t === "C092") {
            c.exhaust = true;
            c.text = "敵全体に攻撃。";
        }
        c.originalCost = c.cost;
        return Object.assign(c, { acquisition: "pack", sourceIds: [], label: "高コスト攻撃パック", sourceStatus: "new" });
    }
    if (multiEffectIds.includes(t)) {
        if (a) {
            if (c.kind === "attack")
                c.damage++;
            else
                c.guard = (c.guard || 0) + 3;
        }
        if (t === "C077")
            c.text = "次の多段攻撃の段数＋" + (r ? 2 : 1) + (n === 1 ? "、最終段＋2" : "") + "。";
        if (t === "C078") {
            c.exhaust = !r;
            c.draw = o ? 1 : 0;
            c.text = "このターン中、多段攻撃の各段＋1。" + (o ? "1枚引く。" : "");
        }
        if (t === "C079") {
            c.discount = { amount: 2, min: 0, attack: false, multiOnly: true };
            c.exhaust = !r;
            c.draw = o ? 1 : 0;
            c.text = "次の多段攻撃カードのコスト−2。" + (o ? "1枚引く。" : "");
        }
        if (t === "C080")
            c.text = "次の多段攻撃の段数に等しい防壁を獲得。";
        if (t === "C081") {
            c.exhaust = !r;
            c.text = "次の多段攻撃の各段＋" + (o ? 3 : 2) + "。";
        }
        if (t === "C082")
            c.text = "敵全体に多段攻撃。";
        if (t === "C083") {
            c.exhaust = true;
            c.draw = r ? 1 : 0;
            c.text = "戦闘中、多段攻撃の各段＋" + (o ? 2 : 1) + "。" + (r ? "1枚引く。" : "");
        }
        c.originalCost = c.cost;
        return Object.assign(c, { acquisition: "pack", sourceIds: [], label: "多段攻撃パック", sourceStatus: "new" });
    }
    if (t === "C076") {
        c.text = "残り気力を全消費し、消費した気力と同じ回数だけ攻撃。気力0では使用できない。" + (a ? "素材強化で攻撃回数＋1。" : "");
        c.originalCost = c.cost;
        return Object.assign(c, { acquisition: "pack", sourceIds: [], label: "多段攻撃パック", sourceStatus: "new" });
    }
    if (t === "C074" || t === "C075") {
        if (a)
            c.damage += t === "C074" ? 4 : 1;
        c.text = t === "C074" ? "敵全体に攻撃。" : "残り気力を全消費し、敵全体に消費気力に応じた威力で攻撃。気力0では使用できない。";
        c.originalCost = c.cost;
        return Object.assign(c, { acquisition: "firstwaveCommon", sourceIds: [], label: "恒常（第1弾）", sourceStatus: "new" });
    }
    if (guardPackIds.includes(t)) {
        if (a)
            c.guard = (c.guard || 0) + 3;
        if (t === "C065")
            c.text = "使用直前の防壁が10以上なら追加防壁3。";
        if (t === "C067") {
            c.draw = r ? 2 : 1;
            c.text = c.draw + "枚引く。";
        }
        if (t === "C068")
            c.text = "使用直前の防壁が10以上なら追加防壁5。";
        if (t === "C069")
            c.text = "使用直前の防壁の" + (r ? 75 : 50) + "％を追加獲得（上限" + f(15, 20, 30) + "）。";
        c.originalCost = c.cost;
        return Object.assign(c, { acquisition: "pack", sourceIds: [], label: "防壁パック", sourceStatus: "new" });
    }
    if (heavyChainPackIds.includes(t)) {
        if (a) {
            if (c.kind === "attack")
                c.damage += 3;
            else
                c.guard = (c.guard || 0) + 3;
        }
        if (t === "C070")
            c.text = "実際の消費気力が0なら攻撃回数＋1。";
        if (t === "C071") {
            c.discount = { amount: 1, min: 2, attack: true };
            c.draw = r ? 1 : 0;
            c.text = "次の高コスト攻撃のコスト−1。" + (r ? "1枚引く。" : "");
        }
        if (t === "C072")
            c.text = "このターンに高コスト攻撃を使用済みなら追加防壁" + f(5, 7, 9) + "。";
        if (t === "C073")
            c.text = "手札に高コスト攻撃があれば防壁" + f(4, 6, 9) + "。";
        if (t === "C055")
            c.text = "このターンに高コスト攻撃を使用済みなら威力＋" + f(8, 12, 16) + "。";
        if (t === "C056")
            c.text = "対象に防壁があれば威力＋" + f(8, 12, 16) + "。";
        if (t === "C057")
            c.text = "コスト軽減時に威力＋" + f(8, 12, 16) + "。";
        if (t === "C058")
            c.text = "ターン最初のカードなら威力＋" + f(3, 4, 6) + "。";
        if (t === "C059")
            c.text = "3枚目以降なら追加防壁" + f(2, 3, 4) + "。";
        if (t === "C060")
            c.text = "3枚目以降なら威力＋" + f(5, 7, 10) + "。";
        if (t === "C061")
            c.text = "3枚目以降なら追加防壁" + f(3, 3, 4) + "。";
        if (t === "C062")
            c.text = "4枚目以降なら1枚引く。";
        if (t === "C063")
            c.text = "先に使用したカード数×" + f(1, 1, 2) + "を威力に加算（上限" + f(6, 8, 12) + "）。";
        if (t === "C064")
            c.text = "先に使用したカード数×2の防壁を追加（上限" + f(10, 14, 18) + "）。";
        c.originalCost = c.cost;
        return Object.assign(c, { acquisition: "pack", sourceIds: [], label: t <= "C057" || t >= "C070" ? "高コスト攻撃パック" : "連続使用パック", sourceStatus: "new" });
    }
    if (multiPackIds.includes(t)) {
        if (a)
            c.damage++;
        if (t === "C049")
            c.text = "最終段＋" + f(2, 3, 5) + "。";
        if (t === "C050") {
            c.draw = r ? 2 : 1;
            c.text = c.draw + "枚引く。";
        }
        if (t === "C052")
            c.text = "最終段＋" + f(10, 15, 20) + "。";
        c.originalCost = c.cost;
        return Object.assign(c, { acquisition: "pack", sourceIds: [], label: "多段攻撃パック", sourceStatus: "new" });
    }
    if (poisonPackIds.includes(t)) {
        const poisonAmounts = { C029: [4, 5, 6], C030: [1, 1, 1], C031: [0, 2, 2], C034: [3, 4, 5], C035: [1, 2, 3], C039: [2, 3, 4], C044: [2, 3, 4] };
        const amounts = poisonAmounts[t];
        if (amounts && amounts[n]) {
            c.poison = amounts[n] + Number(a && poisonPackDirect.has(t));
            c.poisonScope = t === "C044" ? "all" : "one";
        }
        if (a && !poisonPackDirect.has(t))
            c.guard = (c.guard || 0) + 3;
        if (t === "C029")
            c.text = "対象に毒" + c.poison + "。";
        if (t === "C030") {
            c.draw = r ? 2 : 1;
            c.exhaust = !o;
            c.text = "対象に毒" + c.poison + "。" + c.draw + "枚引く。";
        }
        if (t === "C031") {
            c.exhaust = !r;
            c.text = "毒状態の敵がいれば2枚引く。" + (o ? "対象に毒" + c.poison + "。" : "");
        }
        if (t === "C032")
            c.text = "このターンの直接毒付与＋" + f(1, 2, 3) + "（戦闘中効果と合計最大＋3）。";
        if (t === "C033") {
            c.discount = { amount: 2, min: 0, attack: false, poisonOnly: true };
            c.exhaust = !r;
            c.draw = o ? 1 : 0;
            c.text = "次の直接毒付与カードのコスト−2。" + (o ? "1枚引く。" : "");
        }
        if (t === "C034" || t === "C035")
            c.text = "対象に毒" + c.poison + "。";
        if (t === "C036")
            c.text = "対象が毒状態なら威力＋" + f(6, 8, 10) + "。";
        if (t === "C037")
            c.text = "対象の毒を50％増幅（追加上限" + f(5, 7, 10) + "）。";
        if (t === "C038")
            c.text = "毒状態の敵がいれば防壁＋" + f(3, 4, 6) + "。";
        if (t === "C039") {
            c.weak = f(1, 1, 2);
            c.weakScope = "one";
            c.text = "攻撃がHPに通れば対象に毒" + c.poison + "・脱力" + c.weak + "。";
        }
        if (t === "C040")
            c.text = "対象の毒の" + f(30, 50, 50) + "％を他の敵へ転写（各上限" + f(4, 6, 8) + "）。";
        if (t === "C041") {
            c.exhaust = !o;
            c.text = "戦闘中の直接毒付与＋" + (r ? 2 : 1) + "（合計最大＋3）。";
        }
        if (t === "C042")
            c.text = "対象の毒を最大" + (r ? 12 : 8) + "消費し、その2倍を威力に加算。";
        if (t === "C043") {
            c.exhaust = !r;
            c.text = (o ? "敵全体" : "対象") + "の毒を即時発動し、毒を1減らす。";
        }
        if (t === "C044")
            c.text = "敵全体に毒" + c.poison + "。";
        if (t === "C045")
            c.text = "対象の毒の" + f(50, 75, 100) + "％を威力に加算。毒を消費しない。";
        if (t === "C046") {
            c.exhaust = true;
            c.text = "対象の毒をすべて消費し、その" + (r ? 2 : 1.5) + "倍を威力に加算。";
        }
        c.originalCost = c.cost;
        return Object.assign(c, { acquisition: "pack", sourceIds: [], label: "毒パック", sourceStatus: "new" });
    }
    switch (t) {
        case "C001":
            ((c.cost = r ? 0 : 1),
                (c.gold = 3 + n),
                v(o ? 2 : 1),
                (c.text = "金貨＋" + c.gold + "（戦闘中3回まで）。" + c.text));
            break;
        case "C002":
            ((c.cost = o ? 0 : 1), (c.text = "この戦闘中、剣舞の各段＋" + (r ? 2 : 1) + "。累積する。"));
            break;
        case "C003":
            a && c.hits++;
            break;
        case "C004":
            ((c.text = a
                ? "防壁破壊時に元防壁の50%を追撃。次の攻撃−1。"
                : "炉都王の墓の剣。鍛冶場で力を解放する。"),
                a || delete c.discount,
                (s === "wind" || s === "resonance") && (c.text += "実コスト0で気力＋1。"),
                s === "wind" && (c.text += "次の攻撃＋10、その次＋5。"),
                s === "resonance" &&
                    (c.text =
                        "主刃77。腕輪で直接0なら93／主刃116。防壁破壊時に追撃。次の攻撃−1。気力0で使用時、気力＋1。"));
            break;
        case "C005":
            c.cost = a ? 1 : 2;
            if (!a) {
                c.draw = 1;
                c.text += "1枚引く。";
            }
            break;
        case "C007":
            r || (c.text = "海竜の連撃。");
            break;
        case "C008":
            c.text = o ? "軽減時に2枚引く。" : "";
            break;
        case "C009":
            (d(a ? 2 : 1),
                (c.text =
                    "次の攻撃−" + c.discount.amount + "。" + (o ? "多段なら最終段＋" + (r ? 4 : 2) + "。" : "")));
            break;
        case "C010":
            c.text = "このターンに気力0を" + (a ? 1 : 2) + "枚使用済みなら＋2段。";
            break;
        case "C011":
            a && (c.weak = 1);
            break;
        case "C012":
            c.text = "次の攻撃−1。" + (o ? "撃破時に" + n + "枚引く。" : "");
            break;
        case "C013":
            ((c.cost = o ? 0 : 1),
                (c.text = "このターン、次の軽減カードで" + ((r ? 2 : 1) + Number(a)) + "枚引く。"));
            break;
        case "C015":
            ((c.text = "次の攻撃−1。" + (o ? "0になれば初段＋" + (r ? 10 : 6) + "。" : "")), a && y(6));
            break;
        case "C016":
            (d((o ? 2 : 1) + Number(a)),
                (c.text = "次の攻撃−" + c.discount.amount + "。" + (r ? "0になれば1枚引く（毎ターン1回）。" : "")));
            break;
        case "C018":
            ((c.text = "次の攻撃−1。" + (o ? "防壁破壊時に" + n + "枚引く。" : "")), a && y(7));
            break;
        case "C019":
            c.text = "このターンに元コスト2以上の攻撃を使用済みなら最終段＋" + (a ? 22 : 10) + "。";
            break;
        case "C020":
            c.text = o ? "ターン最初の使用またはコスト軽減時に1枚引く（重複なし）。" : "ターン最初の使用なら1枚引く。";
            break;
        case "C021":
            (d(o ? 2 : 1, a ? 2 : 3),
                (c.text =
                    "次の元コスト" +
                        c.discount.min +
                        "以上の攻撃−" +
                        c.discount.amount +
                        "。" +
                        (r ? "0になれば気力＋1。" : "")));
            break;
        case "C022":
            (v(o ? 2 : 1), r && (c.text += "このターンに気力0を2枚使用済みならさらに1枚。"));
            break;
        case "C023":
            (v(o ? 2 : 1), r && (c.text += "このターン、次の気力0攻撃で気力＋1。"), a && y(12));
            break;
        case "C024":
            (d(o ? 2 : 1, a ? 1 : 2),
                (c.text =
                    "次の元コスト" +
                        c.discount.min +
                        "以上の攻撃−" +
                        c.discount.amount +
                        "。" +
                        (r ? "0になれば2枚引く。" : "")));
            break;
        case "C025":
            c.text = "軽減時に威力＋" + (f(6, 9, 12) + (a ? 18 : 0)) + "。";
            break;
        case "C026":
            (v(o ? 2 : 1), r && (c.text += "直前が気力0なら気力＋1。"));
            break;
        case "C027":
            (d(1, o ? 2 : 3, !1),
                (c.text = "次の元コスト" + c.discount.min + "以上のカード−1。" + (r ? "0になれば1枚引く。" : "")),
                a && y(5));
            break;
        case "C028":
            c.text = "先行の累計軽減3以上で最終段＋" + (a ? 28 : 16) + "。";
            break;
        case "N01":
            a && (c.damage += 4);
            break;
        case "N02":
            a && y(4);
            break;
        case "N03":
            a && c.hits++;
            break;
        case "N04":
            v(1 + Number(a));
            break;
        case "N06":
        case "N09":
            ((c.poison = (t === "N06" ? f(4, 6, 8) : f(5, 8, 12)) + (a ? 5 : 0)),
                (c.text = (t === "N09" ? "敵全体に" : "攻撃がHPに通った場合、対象に") + "毒を" + c.poison + "与える。"));
            break;
        case "N07":
            a && y(9);
            break;
        case "N08":
            c.text = "防壁5以上なら威力＋" + f(3, 5, 7) + "。";
            a && (c.damage += 6);
            break;
        case "N10":
        case "B04":
            ((c.weak = f(1, 2, 3) + Number(a)), (c.text = "敵全体に脱力を" + c.weak + "与える。"));
            break;
        case "N11":
            v(f(1, 2, 3) + Number(a));
            break;
        case "N12":
            a && y(5);
            break;
        case "N13":
            a && (c.damage += 12);
            break;
        case "N14":
            c.text = "除外札1枚につき威力＋" + (a ? 9 : 6) + "。";
            break;
        case "N15":
            a && (c.damage += 10);
            break;
        case "N16":
            a && (c.damage += 4);
            break;
        case "N17":
            a && (c.damage += 3);
            break;
        case "N18":
            (v(1 + Number(r) + Number(a)), o && (c.text += "気力＋1。"));
            break;
        case "N19":
            a && y(7);
            break;
        case "B01":
            c.text = "HP半分以下の敵へ威力＋" + (f(12, 18, 24) + (a ? 12 : 0)) + "。";
            break;
        case "B02":
            ((c.text = "気力＋1。次の攻撃の初段＋" + f(6, 10, 15) + "。"), a && y(10));
            break;
        case "B03":
            ((c.text = "次のターンに追加で1枚引く。"), a && y(10));
            break;
    }
    (a &&
        ["C001", "C002", "C006", "C007", "C008", "C011", "C012", "C014", "C017", "C020", "C022", "C026"].includes(t) &&
        (c.text += V[s].effect),
        (c.originalCost = t === "C005" ? 2 : c.cost));
    c.text = playerText(c.text);
    let W = acquisitionFor(t);
    return ((c.source =
        t.startsWith("C") && (n === (zt[t] ?? 2) || t === "C007" || (t === "C005" && n === 1))
            ? "original"
            : "new"),
        Object.assign(c, W, { sourceStatus: c.source }));
}
for (let e of Object.keys(ts))
    k[e] = cardStats(makeCard(e));
function cardEffect(e) {
    return (e.guard ? "防壁＋" + e.guard + "。" : "") + e.text + (e.exhaust ? " 除外。" : "");
}
function ownedCard(e, t) {
    return e.deck.find((n) => n.uid === t);
}
var pt = (e) => k[e]?.name || E[e]?.name || e;
var ht = Object.keys(j).slice(0, 10);
function gainMaterial(e, t, n = 1) {
    t === "crown" ? ((e.crowns += n), (e.totalCrowns += n)) : (e.materials[t] = (e.materials[t] || 0) + n);
}
var Re = (e, t) => (t === "crown" ? e.crowns : e.materials[t] || 0);
function canCraft(e, t, n) {
    return (e.stage === "forge" &&
        (e.synthesisLeft == null || e.synthesisLeft > 0) &&
        nextRecipe(t) === n &&
        n.level <= t.upgradeLevel &&
        e.gold >= n.gold &&
        e.crowns >= n.crowns &&
        Re(e, n.ore) >= n.qty);
}
function craftCard(e, t, n) {
    let s = e.deck.find((o) => o.uid === t), r = V[n];
    return !s || !r || !canCraft(e, s, r)
        ? !1
        : ((e.gold -= r.gold),
            (e.crowns -= r.crowns),
            (e.materials[r.ore] -= r.qty),
            (s.forgeId = r.id),
            e.synthesisLeft != null && e.synthesisLeft--,
            s.forgeId === "resonance" && (e.rig = !0),
            (e.notice = cardStats(s).name + "を鍛造した"),
            !0);
}
function exchangeOre(e, t, n) {
    return e.stage !== "forge" || e.rushPrep || !ht.includes(t) || !ht.includes(n) || t === n || Re(e, t) < 2
        ? !1
        : ((e.materials[t] -= 2), gainMaterial(e, n), !0);
}
function refillForge(e) {
    return e.stage !== "forge" || e.rushPrep || !e.materials.refined || e.points >= 2
        ? !1
        : (e.materials.refined--, e.points++, !0);
}
function freshMetrics() {
    return { complete: true, maxCardDamage: 0, maxTurnDamage: 0, maxTurnCards: 0, maxTurnHits: 0, maxBlock: 0, maxTurnEnergy: 0, maxTurnRelics: 0, totalTurns: 0, turnDamage: 0, turnHits: 0, turnEnergy: 0, turnRelics: 0 };
}
function metricsFor(run) { return run.metrics ??= { ...freshMetrics(), complete: false }; }
function validMetrics(m) {
    return ce({ complete: q, maxCardDamage: w, maxTurnDamage: w, maxTurnCards: w, maxTurnHits: w, maxBlock: w, maxTurnEnergy: w, maxTurnRelics: w, totalTurns: w, turnDamage: w, turnHits: w, turnEnergy: w, turnRelics: w })(m);
}
function resetTurnMetrics(run) {
    const m = metricsFor(run);
    m.totalTurns++;
    m.turnDamage = 0;
    m.turnHits = 0;
    m.turnEnergy = 0;
    m.turnRelics = 0;
}
function metricsText(m) {
    return (m.complete ? '' : '途中から集計。') + '最大攻撃 ' + m.maxCardDamage + '　1ターン最大ダメージ ' + m.maxTurnDamage + '　最大使用 ' + m.maxTurnCards + '枚　最大ヒット数 ' + m.maxTurnHits + '<br>最大防壁 ' + m.maxBlock + '　1ターン最大気力獲得 ' + m.maxTurnEnergy + '　最大遺物発動 ' + m.maxTurnRelics + '回　総ターン ' + m.totalTurns;
}
function validPersonalBest(b) {
    return ce({ mode: T(["short", "normal"]), difficulty: cn, maxCardDamage: w, maxTurnDamage: w, maxTurnCards: w, maxTurnHits: w, maxBlock: w, maxTurnEnergy: w, maxTurnRelics: w, minClearTurns: (x) => x === null || w(x) })(b);
}
function rememberPersonalBest(state, run, win) {
    state.bests ??= [];
    const mode = modeOf(run), m = metricsFor(run);
    let b = state.bests.find(x => x.mode === mode && x.difficulty === run.difficulty);
    if (!b) {
        b = { mode, difficulty: run.difficulty, maxCardDamage: 0, maxTurnDamage: 0, maxTurnCards: 0, maxTurnHits: 0, maxBlock: 0, maxTurnEnergy: 0, maxTurnRelics: 0, minClearTurns: null };
        state.bests.push(b);
    }
    for (const key of ["maxCardDamage", "maxTurnDamage", "maxTurnCards", "maxTurnHits", "maxBlock", "maxTurnEnergy", "maxTurnRelics"])
        b[key] = Math.max(b[key], m[key]);
    if (win && m.complete && m.totalTurns > 0)
        b.minClearTurns = b.minClearTurns === null ? m.totalTurns : Math.min(b.minClearTurns, m.totalTurns);
}
function battleLog(e, t) {
    (e.log.unshift(playerText(t)), (e.log.length = Math.min(e.log.length, 100)));
}
function triggerRelic(e, t, n = !0) {
    let s = e.combat;
    if (!n || !e.relics.includes(t))
        return !1;
    let r = E[t].scope, o = r === "turn" ? s.turnOnce : s.once;
    return r === "inactive" || (r !== "always" && o[t])
        ? !1
        : ((o[t] = 1),
            (metricsFor(e).turnRelics++),
            (metricsFor(e).maxTurnRelics = Math.max(metricsFor(e).maxTurnRelics, metricsFor(e).turnRelics)),
            (s.procs[t] = (s.procs[t] || 0) + 1),
            s.recent.push(t),
            battleLog(s, "◇ " + E[t].name),
            !0);
}
function healRun(e, t) {
    e.hp = Math.min(e.max, e.hp + t);
}
function gainRelic(e, t) {
    return !E[t] || E[t].scope === "inactive" || e.relics.includes(t)
        ? !1
        : (e.relics.push(t),
            (e.max -= t === "R025" ? 4 : t === "R030" ? 3 : 0),
            (e.hp = Math.min(e.max, e.hp)),
            !0);
}
function drawCards(e, t, n = !0) {
    let s = e.combat;
    if (t <= 0)
        return;
    if (n) {
        let o = t;
        (triggerRelic(e, "R017", o >= 2) && t++, triggerRelic(e, "R033", o >= 3) && t++);
    }
    let r = [];
    for (let o = 0; o < t &&
        (!s.pile.length &&
            s.discard.length &&
            ((s.pile = shuffleCards(e, s.discard)), (s.discard = []), battleLog(s, "捨て札をシャッフル")),
            !!s.pile.length); o++) {
        let a = s.pile.pop();
        (s.hand.push(a), r.push(a));
    }
    n &&
        r.length &&
        (battleLog(s, r.length + "枚引いた"),
            triggerRelic(e, "R037", s.turn === 1 && r.length >= 2) &&
                s.buffs.push({ tag: "R037", attack: !0, amount: 1 }),
            triggerRelic(e, "R040", r.length >= 2) &&
                s.buffs.push({ tag: "R040", uid: r[0], amount: 1, untilEnd: !0 }));
}
function gainEnergy(e, t = 1) {
    let n = e.combat;
    ((n.energy += t), (metricsFor(e).turnEnergy += t), (metricsFor(e).maxTurnEnergy = Math.max(metricsFor(e).maxTurnEnergy, metricsFor(e).turnEnergy)), battleLog(n, "気力＋" + t), triggerRelic(e, "R016") && drawCards(e, 1));
}
function gainBlock(e, t, n) {
    let s = e.combat;
    if ((triggerRelic(e, "R029", t >= 8) && (t += 4),
        (s.block += t),
        (metricsFor(e).maxBlock = Math.max(metricsFor(e).maxBlock, s.block)),
        (s.blocked += t),
        (s.blockGainedTurn = (s.blockGainedTurn || 0) + t),
        battleLog(s, "防壁＋" + t),
        n !== void 0)) {
        s.fromCards[n] = (s.fromCards[n] || 0) + t;
        let r = Object.values(s.fromCards);
        triggerRelic(e, "R042", r.length >= 3 && r.reduce((o, a) => o + a, 0) >= 12) &&
            (e.hp === e.max && s.nextDraw++, gainBlock(e, 12));
    }
    if (triggerRelic(e, "R087", s.blockGainedTurn >= 20))
        drawCards(e, 1);
    if (triggerRelic(e, "R088", s.blockGainedTurn >= 30))
        gainEnergy(e, 1);
    triggerRelic(e, "R092", s.blocked >= 60);
}
function addEnemyPoison(e, target, amount, isInfliction = true) {
    if (!target.hp || amount <= 0)
        return;
    target.poison += amount;
    if (isInfliction && triggerRelic(e, "R048"))
        gainBlock(e, 4);
    if (triggerRelic(e, "R050", target.poison >= 20)) {
        gainEnergy(e, 1);
        drawCards(e, 1);
    }
}
function damageHealth(e, t, n, poisonedAtHit = t.poison > 0) {
    if (t.hp <= 0)
        return;
    let s = Math.min(n, t.hp);
    ((t.hp -= s),
        (e.damage += s),
        (metricsFor(e).turnDamage += s),
        (metricsFor(e).maxTurnDamage = Math.max(metricsFor(e).maxTurnDamage, metricsFor(e).turnDamage)),
        (e.combat.damage += s),
        t.hp
            ? $[t.spec].rage &&
                t.hp * 2 <= t.max &&
                t.phase === 1 &&
                ((t.phase = 2), (t.step = 0), battleLog(e.combat, "敵が第二形態に移行"))
            : (e.kills++, battleLog(e.combat, $[t.spec].name + "を撃破")));
    if (!t.hp) {
        if (poisonedAtHit && triggerRelic(e, "R047")) {
            gainEnergy(e, 1);
            drawCards(e, 1);
        }
        if (t.poison > 0 && triggerRelic(e, "R049")) {
            const amount = Math.min(10, Math.floor(t.poison * 0.3));
            for (const other of e.combat.enemies)
                if (other !== t && other.hp)
                    addEnemyPoison(e, other, amount);
        }
    }
}
function countPlannedHits(e, amount) {
    const s = e.combat;
    s.plannedHitsTurn = (s.plannedHitsTurn || 0) + amount;
    s.plannedHitsBattle = (s.plannedHitsBattle || 0) + amount;
}
function countInstantEvent(e) {
    const s = e.combat;
    s.instantEventsTurn = (s.instantEventsTurn || 0) + 1;
    s.instantEventsBattle = (s.instantEventsBattle || 0) + 1;
}
function applyHit(e, t, n) {
    if (typeof e.trialHits === "number")
        e.trialHits++;
    metricsFor(e).turnHits++;
    metricsFor(e).maxTurnHits = Math.max(metricsFor(e).maxTurnHits, metricsFor(e).turnHits);
    let s = t.block, before = t.hp;
    t.block = Math.max(0, t.block - n);
    damageHealth(e, t, Math.max(0, n - s));
    if (t.hp < before) {
        const c = e.combat;
        c.landedHitsTurn = (c.landedHitsTurn || 0) + 1;
        c.landedHitsBattle = (c.landedHitsBattle || 0) + 1;
    }
    return s > 0 && !t.block;
}
function hurtPlayer(e, t, n = !1) {
    let s = e.combat;
    if (!n) {
        let r = Math.min(t, s.block);
        ((t -= r), (s.block -= r));
    }
    t &&
        (triggerRelic(e, "R027", t >= 10) && (t -= 3),
            (e.hp = Math.max(0, e.hp - t)),
            battleLog(s, "HP −" + t),
            e.hp > 0 && triggerRelic(e, "R004") && drawCards(e, 2));
}
function incrementTurnFlag(e, t) {
    e.turnOnce[t] = (e.turnOnce[t] || 0) + 1;
}
function openBattle(e) {
    let n = {
        enemies: e.stage === "elite"
            ? [spawnEnemy(e, 0), spawnEnemy(e, 1)]
            : [spawnEnemy(e, e.stage === "boss" ? 2 : sampleOne(e, [0, 1]))],
        hand: [],
        pile: shuffleCards(e, e.deck.map((s) => s.uid)),
        discard: [],
        out: [],
        block: 0,
        energy: 0,
        poison: 0,
        weak: 0,
        turn: 0,
        played: 0,
        attacks: 0,
        zeros: 0,
        big: !1,
        attacksAll: 0,
        plannedHitsTurn: 0, plannedHitsBattle: 0, landedHitsTurn: 0, landedHitsBattle: 0, instantEventsTurn: 0, instantEventsBattle: 0,
        playedAll: 0,
        saved: 0,
        blocked: 0,
        fromCards: {},
        last: -1,
        turnOnce: {},
        once: {},
        procs: {},
        buffs: [],
        sharp: 0,
        depth: !1,
        nextDraw: 0,
        nextEnergy: 0,
        highCostTurn: 0, highCostBattle: 0,
        wind: [],
        stance: e.rig ? "main" : "none",
        echo: !1,
        mainHeld: !1,
        switched: !1,
        log: [],
        recent: [],
        damage: 0,
    };
    ((e.combat = n), startTurn(e));
    if (triggerRelic(e, "R057")) {
        const eligible = n.pile.filter(uid => { const card = ownedCard(e, uid); return card && cardStats(card).kind === "attack" && !cardStats(card).xCost && firstWaveReferenceCost(e, card) >= 2; });
        if (eligible.length) {
            const uid = eligible[nextRandomInt(e, eligible.length)];
            n.pile.splice(n.pile.indexOf(uid), 1);
            n.pile.push(uid);
            drawCards(e, 1);
        }
    }
    if (triggerRelic(e, "R085"))
        gainBlock(e, 10);
    if (triggerRelic(e, "R045"))
        for (const target of n.enemies)
            addEnemyPoison(e, target, 3);
}
function startTurn(e) {
    resetTurnMetrics(e);
    let t = e.combat;
    const retained = t.retainAll ? t.block : Math.min(t.block, Math.max(t.retainBlock || 0, e.relics.includes("R086") ? 5 : 0));
    (t.turn++,
        (t.turnOnce = {}),
        (t.played = t.zeros = t.attacks = 0),
        (t.block = retained), (t.retainBlock = 0), (t.retainAll = false), (t.counters = []),
        (t.plannedHitsTurn = t.landedHitsTurn = t.instantEventsTurn = 0),
        (t.highCostTurn = 0), (t.blockGainedTurn = 0),
        (t.previousKind = undefined),
        (t.big = !1),
        (t.mainHeld = !1),
        (t.switched = !1),
        (t.buffs = []),
        triggerRelic(e, "R007", e.hp <= 10) && (t.depth = !0),
        (t.energy = (t.depth ? 4 : 3) + (t.nextEnergy || 0)),
        (t.nextEnergy = 0));
    if (t.once.R092)
        gainBlock(e, 5);
    if (t.nextBlock)
        gainBlock(e, t.nextBlock);
    t.nextBlock = 0;
    if (t.once.C107)
        gainBlock(e, t.once.C107);
    let n = t.nextDraw + (t.depth ? 1 : 0) + Number(!!t.once.R082);
    (t.turn === 1 &&
        (triggerRelic(e, "R026") && gainBlock(e, 6),
            e.relics.includes("R025") && n++,
            e.relics.includes("R030") && n++),
        drawCards(e, 5 + n, !1),
        (t.nextDraw = 0),
        battleLog(t, "第" + t.turn + "ターン  気力" + t.energy + " ／ 手札" + t.hand.length));
}
function resolveEnemyTurn(e) {
    let t = e.combat;
    if (!t || !e.hp)
        return !1;
    if (triggerRelic(e, "R093", t.block >= 15))
        gainBlock(e, 3);
    if (triggerRelic(e, "R079", t.played >= 5))
        gainBlock(e, 5);
    if (triggerRelic(e, "R059", t.played <= 5 && t.energy >= 1))
        t.nextEnergy = (t.nextEnergy || 0) + 1;
    ((t.recent = []), t.discard.push(...t.hand), (t.hand = []), t.weak && t.weak--);
    for (let n of t.enemies) {
        if (n.hp && n.poison) {
            const damage = n.poison;
            battleLog(t, $[n.spec].name + "に毒 " + damage);
            if (!(e.relics.includes("R052") && n.poison >= 10))
                n.poison--;
            damageHealth(e, n, damage, true);
        }
        n.block = 0;
    }
    if (t.enemies.every((n) => !n.hp))
        return !0;
    for (let n of t.enemies) {
        if (!n.hp)
            continue;
        let s = enemyIntent(n, e.stage !== "battle");
        let hitHp = false;
        if ((battleLog(t, $[n.spec].name + "  " + describeIntent(s)), s.damage)) {
            const hpBeforeAttack = e.hp, blockBeforeAttack = t.block;
            for (let r = 0; r < (s.hits || 1); r++) {
                const previousHp = e.hp;
                hurtPlayer(e, Math.max(0, s.damage - (e.relics.includes("R053") && n.poison > 0 ? 1 : 0)));
                hitHp ||= e.hp < previousHp;
                if (!e.hp)
                    return !0;
            }
            const effectiveDamage = Math.max(0, s.damage - (e.relics.includes("R053") && n.poison > 0 ? 1 : 0));
            const fullyBlocked = effectiveDamage > 0 && e.hp === hpBeforeAttack && blockBeforeAttack >= effectiveDamage * (s.hits || 1);
            if (fullyBlocked && n.hp && triggerRelic(e, "R089")) {
                const blocked = Math.min(n.block, 5);
                n.block -= blocked;
                countInstantEvent(e);
                damageHealth(e, n, 5 - blocked);
            }
            if (blockBeforeAttack > 0 && t.block === 0 && triggerRelic(e, "R091"))
                gainBlock(e, 4);
            if (fullyBlocked && t.counters?.length) {
                const counters = t.counters.splice(0);
                for (const damage of counters) {
                    if (!n.hp)
                        break;
                    const blocked = Math.min(n.block, damage);
                    n.block -= blocked;
                    countInstantEvent(e);
                    damageHealth(e, n, damage - blocked);
                }
            }
        }
        if ((s.guard && (n.block += s.guard), s.aid))
            for (let r of t.enemies)
                r.hp && (r.block += s.aid);
        (s.power && (n.str += s.power),
            s.weak && (!s.damage || hitHp) && (t.weak += s.weak),
            s.poison && (!s.damage || hitHp) && (t.poison += s.poison),
            n.weak && n.weak--,
            n.step++,
            (n.sealed = !1));
    }
    return (t.poison && hurtPlayer(e, t.poison--, !0), e.hp && startTurn(e), !0);
}
function cardCondition(run, ref, enemy, cost, saved) {
    const c = run.combat, id = ref.id, level = ref.upgradeLevel;
    const count = (label, value, needed) => ({ label, met: value >= needed, progress: Math.min(value, needed) + "/" + needed });
    const flag = (label, met, target = false) => ({ label, met: !!met, progress: "", target });
    if (["C059", "C060", "C061", "C093"].includes(id) && (id !== "C093" || level >= 1))
        return count("このカードを3枚目以降に使用", c.played + 1, 3);
    if (["C062", "C101"].includes(id))
        return count("このカードを4枚目以降に使用", c.played + 1, 4);
    if (["C095", "C099", "C100"].includes(id)) {
        const x = count("このカードを5枚目以降に使用", c.played + 1, 5);
        return id === "C095" && c.turnOnce.C095 ? { ...x, met: false, progress: "発動済み" } : x;
    }
    if (id === "C094" && level === 2)
        return count("このカードを4枚目以降に使用", c.played + 1, 4);
    if (id === "C010" || id === "C014") {
        const primary = count("段数追加：先に使用した気力0のカード", c.zeros, id === "C014" ? 3 : ref.forgeId ? 1 : 2);
        return id === "C014" && ref.forgeId ? { ...primary, short: "段数", secondary: { ...count("各段強化：先に使用した気力0のカード", c.zeros, 1), short: "各段" } } : primary;
    }
    if (id === "C028")
        return count("戦闘中のコスト軽減", c.saved, 3);
    if (id === "C003")
        return count("戦闘中に先に使用した攻撃", c.attacksAll, 6);
    if (id === "C006")
        return count("このターンに先に使用した攻撃", c.attacks, 1);
    if (id === "C005")
        return count("戦闘中の研ぎ澄ます", c.sharp, 1);
    if (id === "N13")
        return count("戦闘中の累計防壁", c.blocked, 2);
    if (id === "N14")
        return count("除外されたカード", c.out.length, 1);
    if (["C063", "C064", "C102"].includes(id))
        return count("このターンに先に使用したカード", c.played, 1);
    if (id === "N08")
        return count("現在の防壁", c.block, 5);
    if (id === "C065" || id === "C068")
        return count("使用前の防壁", c.block, 10);
    if (id === "C055" || id === "C072" || id === "C019")
        return flag("高コスト攻撃を先に使用", c.big);
    if (id === "C097")
        return flag("直前が防御カード", c.previousKind === "guard");
    if (id === "C098")
        return flag("直前が攻撃カード", c.previousKind === "attack");
    if (id === "C056" || id === "C017")
        return flag("対象の防壁あり", enemy.block > 0, true);
    if (id === "B01")
        return flag("対象のHPが半分以下", enemy.hp * 2 <= enemy.max, true);
    if (id === "C036")
        return flag("対象が毒状態", enemy.poison > 0, true);
    if (["C037", "C040", "C042", "C045", "C046"].includes(id))
        return flag("対象に毒がある", enemy.poison > 0, true);
    if (id === "C043")
        return level ? flag("毒状態の敵がいる", c.enemies.some(x => x.hp > 0 && x.poison > 0)) : flag("対象に毒がある", enemy.poison > 0, true);
    if (id === "N06" || id === "C039")
        return { label: "攻撃がHPに命中した場合", met: false, progress: "命中後に判定", target: true, pending: true };
    if (id === "C115")
        return { label: "最終段で防壁を破壊し敵が生存", met: false, progress: "命中後に判定", target: true, pending: true };
    if (id === "C069" || id === "C109" || id === "C110")
        return flag("使用前の防壁あり", c.block > 0);
    if (id === "C031" || id === "C038")
        return flag("毒状態の敵がいる", c.enemies.some(x => x.hp > 0 && x.poison > 0));
    if (id === "C057" || id === "C025" || (id === "C008" && level >= 1))
        return flag("コスト軽減", saved > 0);
    if (id === "C058")
        return flag("ターン最初に使用", c.played === 0);
    if (id === "C070")
        return flag("消費気力0", cost === 0);
    if (id === "C073")
        return flag("他の高コスト攻撃が手札にある", c.hand.some(uid => { const card = ownedCard(run, uid); return uid !== ref.uid && card && cardStats(card).kind === 'attack' && !cardStats(card).xCost && firstWaveReferenceCost(run, card) >= 2; }));
    if (id === "C091")
        return flag("このターン最初の攻撃", c.attacks === 0);
    if (id === "C020") {
        const primary = flag(level >= 1 ? "ドロー：最初に使用 または コスト軽減" : "ドロー：最初に使用", c.played === 0 || (level >= 1 && saved > 0));
        return ref.forgeId ? { ...primary, short: "ドロー", secondary: { ...flag("コスト軽減：直前のカードが気力0", c.last === 0), short: "軽減" } } : primary;
    }
    if (id === "C022" && (level === 2 || ref.forgeId)) {
        const forgeReady = !c.turnOnce.C022, extra = { ...flag("防壁：このターン初回の使用", forgeReady), short: "防壁" };
        return level === 2 ? { ...count("追加ドロー：先に使用した気力0のカード", c.zeros, 2), short: ref.forgeId ? "ドロー" : undefined, secondary: ref.forgeId ? extra : undefined, forgeReady } : { ...extra, forgeReady };
    }
    if (id === "C026" && (level === 2 || !!ref.forgeId))
        return flag("直前のカードが気力0", c.last === 0);
    if (id === "C001") {
        const used = c.once.C001 || 0, forgeReady = !c.once.N001;
        return { label: "金貨獲得（戦闘中3回まで）", met: used < 3, progress: used >= 3 ? "発動済み" : used + "/3", short: ref.forgeId ? "金貨" : undefined, secondary: ref.forgeId ? { ...flag("素材獲得：戦闘中初回", forgeReady), progress: forgeReady ? "" : "発動済み", short: "素材" } : undefined, forgeReady };
    }
    return null;
}
function previewCard(e, t, n) {
    let s = e.combat, r = cardStats(t), o = r.id, a = r.kind === "attack", i = s.played === 2, c = [], f = [], u = [], effects = [], d = t.upgradeLevel, v = t.forgeId, y = r.xCost ? s.energy : Math.max(0, r.cost - t.perm), W = y;
    const permanent = y;
    !r.xCost && t.perm > 0 && r.cost > 0 && c.push("恒久的なコスト変更 −" + Math.min(r.cost, t.perm) + "（出所は未記録）");
    if (o === "C091" && cardCondition(e, t, n, W, 0).met && y > 0) {
        y = Math.max(0, y - 1);
        W = y;
        c.push(r.name + "：最初の攻撃 −1");
    }
    let z = (h, p) => {
        let x = Math.min(p, W);
        return (x > 0 && ((W -= x), c.push(pt(h) + " −" + x)), x > 0);
    }, G = (h, p = !0) => {
        if (!p || !e.relics.includes(h))
            return !1;
        let x = E[h].scope;
        return x !== "always" && (x === "turn" ? s.turnOnce : s.once)[h] ? !1 : (f.push(h), !0);
    };
    (!r.xCost && v === "C020" && cardCondition(e, t, n, W, 0).secondary.met && z("滑流", 1),
        !r.xCost && v === "C008" && !s.once.C008 && z(o, 1),
        !r.xCost && o === "C006" && z(o, s.attacks),
        G("R012", s.turn === 1 && s.played === 3 && W > 0) && !r.xCost && z("R012", 1),
        G("R055", a && !r.xCost && firstWaveReferenceCost(e, t) >= 2) && z("R055", 1));
    for (let h of s.buffs)
        (r.xCost && !h.effectOnly) ||
            (h.attack && !a) ||
            (h.poisonOnly && !r.poison) ||
            (h.chainOnly && !firstWaveHasChainCondition(t)) ||
            (h.guardOnly && r.kind !== "guard") ||
            (h.multiOnly && !(r.kind === "attack" && (r.id === "C076" ? (W > 0 && W + Number(!!v) > 1) : (r.hits || 1) > 1))) ||
            (h.tag === "C089" ? Math.max(0, r.cost - t.perm) : e.packs ? firstWaveReferenceCost(e, t) : r.cost) < (h.tag === "C089" ? 3 : h.min || 0) ||
            (h.uid !== void 0 && h.uid !== t.uid) ||
            (!h.effectOnly && !h.free && z(h.tag, h.amount), u.push(h));
    let Ce = G("R002", i && W > 0) && !r.xCost && z("R002", W), Ve = y - W, ot = Ve > 0 && !W, ye = (h) => u.some((p) => p.tag === h), ne = [];
    if (u.some(h => h.free)) {
        for (const h of u.filter(x => x.free))
            c.push(pt(h.tag) + "：踏み倒し（消費気力0）");
        W = 0;
    }
    const condition = cardCondition(e, t, n, W, Ve);
    if (a) {
        const addEffect = (name, detail) => { effects.push({ name, detail }); };
        let h = o === "C076" ? (W > 0 ? W + Number(!!v) : 0) : r.hits || 1, p = r.damage * (r.xCost && o !== "C076" ? W : 1), x = 0, oe = 0, at = 0;
        if (o === "C109") {
            const n = Math.min(s.block, [6, 9, 12][d]);
            p += 2 * n;
            addEffect(r.name, "防壁" + n + "を消費し、威力＋" + (2 * n) + "。");
        }
        if (o === "C110") {
            const bonus = Math.floor(s.block * [1, 1.25, 1.5][d]);
            p += bonus;
            addEffect(r.name, "防壁" + s.block + "を消費し、威力＋" + bonus + "。");
        }
        const multi = h > 1;
        if (G("R065", multi)) {
            h++;
            addEffect("追撃の腕輪", "多段攻撃の段数＋1。");
        }
        if (G("R064", multi)) {
            at++;
            addEffect("連刃の砥石", "多段攻撃の各段＋1。");
        }
        if (G("R066", multi)) {
            oe += 2;
            addEffect("刃鳴りの護符", "最終段＋2。");
        }
        if (G("R070", multi)) {
            x += 3;
            oe += 3;
            addEffect("双刃の紋章", "初段と最終段にそれぞれ＋3。");
        }
        if (G("R071", multi && !!r.allEnemies)) {
            at++;
            addEffect("剣雨の結晶", "全体多段攻撃の各段＋1。");
        }
        if (multi && s.once.R072) {
            at++;
            addEffect("百刃の王印", "戦闘中の多段攻撃の各段＋1。");
        }
        if (G("R074", s.played === 0))
            oe += 4;
        if (G("R078", s.previousKind === "guard"))
            oe += 5;
        if (G("R081", s.played === 2))
            oe += 6;
        for (const effect of u) {
            h += effect.extraHits || 0;
            at += effect.eachDamage || 0;
            oe += effect.lastDamage || 0;
        }
        if (s.played >= 3 && s.turnOnce.C096) {
            oe += s.turnOnce.C096;
            addEffect("流転の構え", "4枚目以降の攻撃の総威力＋" + s.turnOnce.C096 + "。");
        }
        if (!r.xCost && firstWaveReferenceCost(e, t) >= 2) {
            if (e.relics.includes("R054")) {
                oe += 3;
                addEffect("重刃の砥石", "高コスト攻撃の総威力＋3。");
            }
            if (e.relics.includes("R060") && firstWaveReferenceCost(e, t) >= 3) {
                oe += 6;
                addEffect("巨刃の紋章", "元コスト3以上の攻撃の総威力＋6。");
            }
            if (s.once.R062) {
                oe += 5;
                addEffect("王鉄の炉心", "高コスト攻撃の総威力＋5。");
            }
        }
        if (!r.xCost && firstWaveReferenceCost(e, t) >= 2 && s.turnOnce.C087) {
            oe += s.turnOnce.C087;
            addEffect("重刃の構え", "このターンの高コスト攻撃の総威力＋" + s.turnOnce.C087 + "。");
        }
        if (h > 1)
            at += (s.turnOnce.C078 || 0) + (s.once.C083 || 0);
        if (((o === "C070" && condition.met) && ((h += 1), addEffect(r.name, "消費気力0のため攻撃回数＋1。")),
            ((o === "C010" || o === "C014") && condition.met) && ((h += 2), addEffect(r.name, "このターンに使った気力0のカードの条件達成で攻撃回数＋2。")),
            o === "C003" && ((at += Math.floor(s.attacksAll / 6) + (s.once.C002 || 0)),
                Math.floor(s.attacksAll / 6) > 0 && addEffect(r.name, "この戦闘中の先行攻撃" + s.attacksAll + "枚により、各段＋" + Math.floor(s.attacksAll / 6) + "。"),
                s.once.C002 && addEffect("研ぎ澄ます・共鳴", "この戦闘中、千刃の各段＋" + s.once.C002 + "。")),
            v === "C006" && s.attacks && (h++, addEffect("旋風", "このターンの先行攻撃により攻撃回数＋1。")),
            v === "C007" && ((oe += 5), addEffect("竜魂", "最終段の加算値＋5" + (d === 2 ? "。EXでは加算値が2倍" : "") + "。")),
            v === "C014" && condition.secondary.met && ((at += 2), addEffect("灰熱", "気力0のカードを使用済みのため各段＋2。")),
            o === "B01" && condition.met && ((x += [12, 18, 24][d] + (v ? 12 : 0)), addEffect(r.name, "対象のHPが半分以下のため初段＋" + ([12, 18, 24][d] + (v ? 12 : 0)) + "。")),
            o === "C005" && ((at += s.sharp), s.sharp && addEffect("研ぎ澄ます", "戦闘中の累計で剣舞の各段＋" + s.sharp + "。ターンを越えて持続。")),
            v === "resonance")) {
            let F = s.stance === "main" || (i && s.mainHeld);
            p = Ce ? (F ? 116 : 93) : F ? 77 : 62;
            addEffect("王剣・呼応式", (F ? "主刃が有効。 " : "主刃は無効。 ") + (Ce ? "処刑人腕輪で直接コスト0。" : "") + "基準威力 " + p + "。");
        }
        (o === "C097" && condition.met && ((p += [4, 6, 8][d]), addEffect(r.name, "直前が防御のため威力を加算。")),
            o === "C101" && condition.met && ((p += [6, 8, 10][d]), addEffect(r.name, "4枚目以降のため威力を加算。")),
            o === "C102" && ((p += Math.min(s.played * [3, 4, 5][d], [30, 40, 50][d])), s.played > 0 && addEffect(r.name, "先行カード数に応じて威力を加算。")),
            o === "C055" && condition.met && ((p += [8, 12, 16][d]), addEffect(r.name, "先行した高コスト攻撃により威力＋" + [8, 12, 16][d] + "。")),
            o === "C056" && condition.met && ((p += [8, 12, 16][d]), addEffect(r.name, "対象に防壁があるため威力＋" + [8, 12, 16][d] + "。")),
            o === "C057" && condition.met && ((p += [8, 12, 16][d]), addEffect(r.name, "コスト軽減により威力＋" + [8, 12, 16][d] + "。")),
            o === "C058" && condition.met && ((p += [3, 4, 6][d]), addEffect(r.name, "ターン最初のカードのため威力＋" + [3, 4, 6][d] + "。")),
            o === "C060" && condition.met && ((p += [5, 7, 10][d]), addEffect(r.name, "3枚目以降のため威力＋" + [5, 7, 10][d] + "。")),
            o === "C063" && ((p += Math.min(s.played * [1, 1, 2][d], [6, 8, 12][d])), s.played > 0 && addEffect(r.name, "先行カードの枚数により威力を加算。")),
            o === "C036" && condition.met && ((p += [6, 8, 10][d]), addEffect(r.name, "対象が毒状態のため威力＋" + [6, 8, 10][d] + "。")),
            o === "C042" && ((p += 2 * Math.min(n.poison, d === 2 ? 12 : 8)), n.poison && addEffect(r.name, "対象の毒を消費して威力を加算。")),
            o === "C045" && ((p += Math.floor(n.poison * [0.5, 0.75, 1][d])), n.poison && addEffect(r.name, "対象の毒を参照して威力を加算（消費なし）。")),
            o === "C046" && ((p += Math.floor(n.poison * (d === 2 ? 2 : 1.5))), n.poison && addEffect(r.name, "対象の毒を消費して威力を加算。")),
            o === "N08" && condition.met && ((p += [3, 5, 7][d]), addEffect(r.name, "防壁5以上のため威力＋" + [3, 5, 7][d] + "。")),
            o === "N13" && ((p += Math.floor(s.blocked / 2)), s.blocked >= 2 && addEffect(r.name, "この戦闘で得た防壁 " + s.blocked + " の半分、威力＋" + Math.floor(s.blocked / 2) + "。")),
            o === "N14" && ((p += (v ? 9 : 6) * s.out.length), s.out.length && addEffect(r.name, "除外札 " + s.out.length + "枚により威力＋" + ((v ? 9 : 6) * s.out.length) + "。")),
            o === "C049" && ((oe += [2, 3, 5][d]), addEffect(r.name, "最終段＋" + [2, 3, 5][d] + "。")),
            o === "C052" && ((oe += [10, 15, 20][d]), addEffect(r.name, "最終段＋" + [10, 15, 20][d] + "。")),
            o === "C017" && condition.met && ((oe += 10), addEffect(r.name, "対象に防壁があるため最終段＋10。")),
            o === "C019" && condition.met && ((oe += v ? 22 : 10), addEffect(r.name, "元コスト2以上の攻撃を使用済みのため最終段＋" + (v ? 22 : 10) + "。")),
            o === "C025" && condition.met && ((x += [6, 9, 12][d] + (v ? 18 : 0)), addEffect(r.name, "コスト軽減により初段＋" + ([6, 9, 12][d] + (v ? 18 : 0)) + "。")),
            o === "C028" && condition.met && ((oe += v ? 28 : 16), addEffect(r.name, "先行した累計コスト軽減 " + s.saved + " により最終段＋" + (v ? 28 : 16) + "。")),
            h > 1 &&
                ye("C009") &&
                ((oe += u.filter((F) => F.tag === "C009").reduce((F, Ke) => F + (Ke.bonus ?? 4), 0)), addEffect("連撃準備", "多段攻撃の最終段に＋" + u.filter((F) => F.tag === "C009").reduce((F, Ke) => F + (Ke.bonus ?? 4), 0) + "。")),
            ot && ye("C015") && ((x += u.filter((F) => F.tag === "C015").reduce((F, Ke) => F + (Ke.bonus ?? 6), 0)), addEffect("晶走り", "コストが0になったため初段に＋" + u.filter((F) => F.tag === "C015").reduce((F, Ke) => F + (Ke.bonus ?? 6), 0) + "。")),
            G("R001") && (x += 5),
            G("R005", h > 1) && (oe += 5),
            G("R008", i) && (x += 5),
            G("R011") && (x += 15),
            G("R013", Ve > 0) && (x += 6),
            G("R022", i) && (x += 8),
            G("R035", !W && r.cost >= 2) && (x += 10),
            (x += (s.wind[0] || 0) + (s.once.B002 || 0)),
            s.wind[0] && addEffect("王剣・風迅", "後続の攻撃の初段＋" + s.wind[0] + "。"),
            s.once.B002 && addEffect("限界突破", "次の攻撃の初段＋" + s.once.B002 + "。"),
            s.weak && addEffect("脱力", "各段のダメージが75％になり、端数を切り捨てます。"));
        for (let F = 0; F < h; F++) {
            let Ke = at + (F === 0 ? x : 0) + (F === h - 1 ? oe : 0);
            ne.push(Math.floor((p + Ke * (o === "C007" && d === 2 ? 2 : 1)) * (s.weak ? 0.75 : 1)));
        }
    }
    return {
        condition,
        cost: W,
        xCost: !!r.xCost,
        permanent,
        causes: c,
        used: u,
        triggers: f,
        effects,
        saved: Ve,
        zeroed: ot,
        direct: Ce,
        hits: ne,
        total: ne.reduce((h, p) => h + p, 0),
    };
}
function resolveCard(e, t, n, auto = false) {
    let s = e.combat;
    if (!s || !s.hand.includes(t) || !e.hp)
        return !1;
    if (isInfiniteRun(e) && s.played >= infiniteSettings.maxCardsPerTurn) {
        e.notice = "1ターンの使用上限です。ターンを終了してください。";
        return false;
    }
    let r = s.enemies.find((p) => p.id === n && p.hp > 0);
    if (!r)
        return !1;
    let o = ownedCard(e, t), a = cardStats(o), i = a.id, c = a.kind === "attack", f = o.upgradeLevel, u = o.forgeId, d = f === 2, v = previewCard(e, o, r), referenceCost = e.packs ? firstWaveReferenceCost(e, o) : a.cost, { cost: y, hits: W, saved: z, zeroed: G } = v;
    if (isInfiniteRun(e) && (v.total > infiniteSettings.maxBattleValue || !Number.isSafeInteger(v.total) || s.block > infiniteSettings.maxBattleValue || e.damage > Number.MAX_SAFE_INTEGER - infiniteSettings.maxBattleValue)) {
        e.notice = "数値の上限に達したため、この戦闘を続行できません。";
        return false;
    }
    if (y > s.energy || (a.xCost && y === 0))
        return !1;
    const attackTargets = a.allEnemies ? s.enemies.filter(target => target.hp > 0).map(target => ({ target, hits: previewCard(e, o, target).hits })) : [{ target: r, hits: W }];
    const randomHitValues = i === "C116" ? new Map(s.enemies.filter(target => target.hp > 0).map(target => [target.id, previewCard(e, o, target).hits])) : null;
    if (willSwitch(e, o, auto))
        switchStance(e, "break");
    if (u === "resonance") {
        battleLog(s, (s.mainHeld && s.played === 2 ? "3枚目の王剣・主刃＋破壁" : tt[s.stance]) +
            "　" +
            (v.direct ? "処刑人腕輪で直接0" : "実コスト " + y) +
            "　威力 " +
            v.total);
    }
    (s.hand.splice(s.hand.indexOf(t), 1),
        (s.energy -= y),
        (s.recent = []),
        (s.damage = 0),
        (s.buffs = s.buffs.filter((p) => !v.used.includes(p))));
    for (let p of v.triggers)
        triggerRelic(e, p);
    let Ve = s.played === 2, blockBeforeCard = s.block, previousKind = s.previousKind;
    (s.played++,
        s.playedAll++,
        e.played++,
        (metricsFor(e).maxTurnCards = Math.max(metricsFor(e).maxTurnCards, s.played)),
        (s.last = y),
        (s.saved += z),
        y || s.zeros++,
        c && (s.attacks++, s.attacksAll++, (s.big ||= referenceCost >= 2), s.wind.shift(), delete s.once.B002),
        u === "C008" && (s.once.C008 = 1),
        (s.mainHeld = !1),
        (s.previousKind = a.kind));
    let ye = !1, attackHitHp = false, ne = a.draw || 0, h = 0;
    if (triggerRelic(e, "R075", s.played === 5))
        gainEnergy(e, 1);
    if (triggerRelic(e, "R076", s.played === 4))
        drawCards(e, 1);
    if (triggerRelic(e, "R077", a.kind === "guard" && previousKind === "attack"))
        gainBlock(e, 4);
    if (triggerRelic(e, "R080", s.played === 6))
        s.buffs.push({ tag: "R080", amount: 1, min: 1 });
    if (triggerRelic(e, "R083", s.played === 8)) {
        const alive = s.enemies.filter(target => target.hp > 0);
        if (alive.length) {
            const target = alive[nextRandomInt(e, alive.length)], damage = 15, blocked = Math.min(target.block, damage);
            target.block -= blocked;
            countInstantEvent(e);
            damageHealth(e, target, damage - blocked);
        }
    }
    triggerRelic(e, "R082", s.playedAll >= 25);
    if (s.played === 5 && s.chainDraw) {
        drawCards(e, s.chainDraw);
        if (s.chainEnergy)
            gainEnergy(e, s.chainEnergy);
    }
    if (c && !a.xCost && referenceCost >= 2) {
        s.highCostTurn = (s.highCostTurn || 0) + 1;
        s.highCostBattle = (s.highCostBattle || 0) + 1;
        if (triggerRelic(e, "R056"))
            gainBlock(e, 5);
        if (triggerRelic(e, "R058", s.highCostTurn >= 2))
            gainEnergy(e, 1);
        if (triggerRelic(e, "R062", s.highCostBattle >= 5)) { }
        if (triggerRelic(e, "R063", y === 0))
            drawCards(e, 1);
    }
    if (c && triggerRelic(e, "R044"))
        addEnemyPoison(e, r, 1);
    if ((i === "C042" || i === "C046") && triggerRelic(e, "R051"))
        gainBlock(e, 3);
    if (i === "C109" || i === "C110") {
        const consumed = i === "C109" ? Math.min(s.block, [6, 9, 12][f]) : s.block;
        s.block -= consumed;
        if (triggerRelic(e, "R090", consumed >= 5))
            drawCards(e, 1);
    }
    let guardBonus = 0;
    if (a.kind === "guard") {
        guardBonus = (s.turnOnce.C105 || 0) + (s.turnOnce.C112 || 0) + (s.once.C114 || 0) + (triggerRelic(e, "R084") ? 3 : 0);
        delete s.turnOnce.C105;
    }
    if (i === "C042")
        r.poison = Math.max(0, r.poison - Math.min(r.poison, d ? 12 : 8));
    if (i === "C046")
        r.poison = 0;
    if (((a.guard || guardBonus) && gainBlock(e, (a.guard || 0) + guardBonus, t), c)) {
        countPlannedHits(e, W.length);
        if (W.length > 1 && triggerRelic(e, "R069"))
            gainBlock(e, W.length);
        for (const effect of v.used)
            if (effect.blockPerHit)
                gainBlock(e, W.length);
        for (const entry of attackTargets) {
            let target = entry.target, hits = entry.hits, p = target.block;
            for (let hitIndex = 0; hitIndex < hits.length; hitIndex++) {
                if (randomHitValues) {
                    const alive = s.enemies.filter(enemy => enemy.hp > 0);
                    if (!alive.length)
                        break;
                    target = alive[nextRandomInt(e, alive.length)];
                }
                const x = randomHitValues ? randomHitValues.get(target.id)[hitIndex] : hits[hitIndex];
                if (!target.hp)
                    break;
                const hpBeforeHit = target.hp, brokeBlock = applyHit(e, target, x);
                attackHitHp ||= target.hp < hpBeforeHit;
                if (brokeBlock) {
                    ye = true;
                    if (W.length > 1 && target.hp && triggerRelic(e, "R073")) {
                        countInstantEvent(e);
                        damageHealth(e, target, 5);
                    }
                    if (i === "C115" && hitIndex === hits.length - 1 && target.hp) {
                        countInstantEvent(e);
                        damageHealth(e, target, [4, 6, 10][f]);
                    }
                    if (i === "C004" && u && target.hp) {
                        const oe = Math.floor(p * (s.stance === "break" ? 0.75 : 0.5));
                        damageHealth(e, target, oe);
                        battleLog(s, "王剣の追撃 " + oe);
                    }
                    if (target.hp && !a.xCost && referenceCost >= 2 && triggerRelic(e, "R061")) {
                        countInstantEvent(e);
                        damageHealth(e, target, 8);
                    }
                    if (target.hp && triggerRelic(e, "R039")) {
                        countInstantEvent(e);
                        damageHealth(e, target, e.stage === "battle" ? 12 : 18);
                    }
                }
            }
        }
        if (triggerRelic(e, "R006", s.attacks === 1))
            gainBlock(e, 4);
        if (triggerRelic(e, "R014", s.attacks === 3 && !!r.hp)) {
            countPlannedHits(e, 1);
            if (applyHit(e, r, 8)) {
                ye = true;
                if (r.hp && triggerRelic(e, "R039")) {
                    countInstantEvent(e);
                    damageHealth(e, r, e.stage === "battle" ? 12 : 18);
                }
            }
        }
        (triggerRelic(e, "R041", v.total >= 50) && gainBlock(e, 8),
            triggerRelic(e, "R009", Ve) && (h++, s.buffs.push({ tag: "R009", amount: 1 })),
            triggerRelic(e, "R018", z > 0 && attackTargets.some(item => !item.target.hp)) && h++,
            triggerRelic(e, "R031", a.cost >= 3) && h++,
            triggerRelic(e, "R036", z >= 2) && gainBlock(e, a.cost >= 3 ? 15 : 10),
            triggerRelic(e, "R038", a.cost >= 2 && z >= 2) && (drawCards(e, 1), W.length > 1 && gainBlock(e, 4)),
            !y && s.turnOnce.C023 && ((h += s.turnOnce.C023), delete s.turnOnce.C023));
    }
    if (a.poison && (!c || attackHitHp)) {
        const targets = (c || a.poisonScope === "one" ? [r] : s.enemies).filter(p => p.hp);
        const relicBonus = Number(targets.length > 0 && triggerRelic(e, "R046"));
        const bonus = Math.min(3, (s.turnOnce.C032 || 0) + (s.once.C041 || 0) + relicBonus);
        for (const target of targets)
            addEnemyPoison(e, target, a.poison + bonus);
    }
    if (a.weak && (a.weakScope !== "one" || attackHitHp))
        for (let p of a.weakScope === "one" ? [r] : s.enemies)
            p.hp && (p.weak += a.weak);
    if (i === "C072" && v.condition.met)
        gainBlock(e, [5, 7, 9][f], t);
    if (i === "C073" && v.condition.met)
        gainBlock(e, [4, 6, 9][f], t);
    if (i === "C065" && v.condition.met)
        gainBlock(e, 3, t);
    if (i === "C068" && v.condition.met)
        gainBlock(e, 5, t);
    if (i === "C069") {
        const bonus = Math.min([15, 20, 30][f], Math.floor(blockBeforeCard * (d ? 0.75 : 0.5)));
        if (bonus)
            gainBlock(e, bonus, t);
    }
    if (i === "C117") {
        s.chainDraw = (s.chainDraw || 0) + (f ? 2 : 1);
        if (d)
            s.chainEnergy = (s.chainEnergy || 0) + 1;
    }
    if (i === "C105")
        s.turnOnce.C105 = (s.turnOnce.C105 || 0) + [3, 5, 7][f];
    if (i === "C106")
        s.retainBlock = (s.retainBlock || 0) + [5, 5, 8][f];
    if (i === "C107")
        s.once.C107 = (s.once.C107 || 0) + 3;
    if (i === "C108")
        (s.counters || (s.counters = [])).push([5, 8, 11][f]);
    if (i === "C111")
        s.nextBlock = (s.nextBlock || 0) + [5, 7, 10][f];
    if (i === "C112")
        s.turnOnce.C112 = (s.turnOnce.C112 || 0) + (f ? 5 : 3);
    if (i === "C113")
        s.retainAll = true;
    if (i === "C114")
        s.once.C114 = (s.once.C114 || 0) + [2, 3, 4][f];
    if (i === "C093" && f >= 1 && v.condition.met)
        ne++;
    if (i === "C094") {
        s.buffs.push({ tag: i, amount: 1, attack: true, effectOnly: true, lastDamage: f ? 5 : 3 });
        if (d && v.condition.met)
            ne++;
    }
    if (i === "C095" && v.condition.met) {
        s.turnOnce.C095 = 1;
        gainEnergy(e, 1);
        if (f)
            ne++;
    }
    if (i === "C096")
        s.turnOnce.C096 = (s.turnOnce.C096 || 0) + (f ? 5 : 3);
    if (i === "C098" && v.condition.met)
        gainBlock(e, [3, 3, 4][f], t);
    if (i === "C099" && v.condition.met)
        s.buffs.push({ tag: i, amount: 1 });
    if (i === "C100" && v.condition.met) {
        gainEnergy(e, 2);
        ne += f ? 2 : 1;
    }
    if (i === "C085")
        s.buffs.push({ tag: i, amount: 1, attack: true, min: 2, effectOnly: true, lastDamage: [4, 6, 9][f] });
    if (i === "C086") {
        const eligible = s.pile.filter(uid => { const card = ownedCard(e, uid); return card && cardStats(card).kind === "attack" && !cardStats(card).xCost && firstWaveReferenceCost(e, card) >= 2; });
        if (eligible.length) {
            const uid = eligible[nextRandomInt(e, eligible.length)];
            s.pile.splice(s.pile.indexOf(uid), 1);
            s.pile.push(uid);
            drawCards(e, 1);
        }
    }
    if (i === "C087")
        s.turnOnce.C087 = (s.turnOnce.C087 || 0) + [5, 8, 10][f];
    if (i === "C088")
        s.nextEnergy = (s.nextEnergy || 0) + 2;
    if (i === "C089")
        s.buffs.push({ tag: i, amount: 1, attack: true, min: 3, free: true });
    if (i === "C077")
        s.buffs.push({ tag: i, amount: 1, multiOnly: true, effectOnly: true, extraHits: d ? 2 : 1, lastDamage: f === 1 ? 2 : 0 });
    if (i === "C078")
        s.turnOnce.C078 = (s.turnOnce.C078 || 0) + 1;
    if (i === "C080")
        s.buffs.push({ tag: i, amount: 1, multiOnly: true, effectOnly: true, blockPerHit: true });
    if (i === "C081")
        s.buffs.push({ tag: i, amount: 1, multiOnly: true, effectOnly: true, eachDamage: f ? 3 : 2 });
    if (i === "C083")
        s.once.C083 = (s.once.C083 || 0) + (f ? 2 : 1);
    if (i === "C059" && v.condition.met)
        gainBlock(e, [2, 3, 4][f], t);
    if (i === "C061" && v.condition.met)
        gainBlock(e, [3, 3, 4][f], t);
    if (i === "C062" && v.condition.met)
        ne++;
    if (i === "C064") {
        const bonus = Math.min((s.played - 1) * 2, [10, 14, 18][f]);
        if (bonus)
            gainBlock(e, bonus, t);
    }
    if (i === "C031" && v.condition.met)
        ne += 2;
    if (i === "C032")
        s.turnOnce.C032 = (s.turnOnce.C032 || 0) + [1, 2, 3][f];
    if (i === "C041")
        s.once.C041 = Math.min(3, (s.once.C041 || 0) + (d ? 2 : 1));
    if (i === "C037" && r.hp)
        addEnemyPoison(e, r, Math.min([5, 7, 10][f], Math.floor(r.poison * 0.5)), false);
    if (i === "C038" && v.condition.met)
        gainBlock(e, [3, 4, 6][f], t);
    if (i === "C040" && r.hp)
        for (const target of s.enemies)
            if (target.hp && target !== r)
                addEnemyPoison(e, target, Math.min([4, 6, 8][f], Math.floor(r.poison * [0.3, 0.5, 0.5][f])));
    if (i === "C043") {
        let occurred = false;
        for (const target of f ? s.enemies : [r])
            if (target.hp && target.poison > 0) {
                const amount = target.poison;
                target.poison--;
                damageHealth(e, target, amount, true);
                occurred = true;
            }
        if (occurred) {
            countPlannedHits(e, 1);
            countInstantEvent(e);
            metricsFor(e).turnHits++;
            metricsFor(e).maxTurnHits = Math.max(metricsFor(e).maxTurnHits, metricsFor(e).turnHits);
        }
    }
    if ((i === "C001" &&
        (v.condition.met
            ? ((e.gold += a.gold), battleLog(s, "金貨＋" + a.gold), (s.once.C001 = (s.once.C001 || 0) + 1))
            : battleLog(s, "探索の金貨は上限に到達"),
            u &&
                v.condition.forgeReady &&
                ((s.once.N001 = 1),
                    (e.materials.iron = (e.materials.iron || 0) + 1),
                    battleLog(s, "発掘　鉄鉱片＋1"))),
        i === "C002")) {
        let p = d ? 2 : 1;
        ((s.sharp += p), u && (s.once.C002 = (s.once.C002 || 0) + p));
    }
    if ((i === "C004" &&
        (u === "wind" || u === "resonance") &&
        (y || h++, (u === "wind" || s.stance === "wind") && s.wind.push(10, 5)),
        i === "B02" && (h++, (s.once.B002 = (s.once.B002 || 0) + [6, 10, 15][f])),
        i === "B03" && s.nextDraw++,
        i === "N18" && f && h++,
        i === "C008" && f && v.condition.met && (ne = 2),
        i === "C011" && r.hp && (r.sealed = !0),
        i === "C013" && (s.turnOnce.C013 = (s.turnOnce.C013 || 0) + (d ? 2 : 1) + +!!u),
        i === "C023" && d && incrementTurnFlag(s, i),
        u === "C017" && ye && gainBlock(e, 9, t),
        i === "C020" && v.condition.met && ne++,
        i === "C022" && d && v.condition.met && ne++,
        u === "C022" && v.condition.forgeReady && (incrementTurnFlag(s, i), gainBlock(e, 5, t)),
        i === "C026" && (d || u) && v.condition.met && (d && h++, u && ne++),
        z && i !== "C013" && s.turnOnce.C013)) {
        let p = s.turnOnce.C013;
        (delete s.turnOnce.C013, drawCards(e, p));
    }
    for (let { tag: p, bonus: x } of v.used)
        (p === "C012" && !r.hp && (drawCards(e, (x ?? 1) % 10), (x || 0) >= 10 && h++),
            p === "C018" && ye && drawCards(e, x ?? 1),
            G &&
                (p === "C027" && x !== 0 && drawCards(e, 1),
                    p === "C016" && x !== 0 && !s.turnOnce.C016 && (incrementTurnFlag(s, "C016"), drawCards(e, 1)),
                    p === "C021" && x !== 0 && h++,
                    p === "C024" && x !== 0 && drawCards(e, 2)));
    if (triggerRelic(e, "R067", s.plannedHitsTurn >= 10))
        gainEnergy(e, 1);
    if (triggerRelic(e, "R068", s.plannedHitsTurn >= 6))
        drawCards(e, 1);
    triggerRelic(e, "R072", s.plannedHitsBattle >= 20);
    if (a.discount) {
        let p = { C009: 2 * f, C015: [0, 6, 10][f], C012: f + (u ? 10 : 0), C018: f };
        s.buffs.push({ tag: i, ...a.discount, bonus: p[i] ?? Number(d) });
    }
    return (ne && drawCards(e, ne),
        triggerRelic(e, "R015", !y) && drawCards(e, 1),
        triggerRelic(e, "R019", s.played === 4) && drawCards(e, 1),
        triggerRelic(e, "R020", s.zeros === 3) && h++,
        triggerRelic(e, "R024", G) && gainBlock(e, 8),
        triggerRelic(e, "R032", !y && a.cost >= 3) && (drawCards(e, 1), gainBlock(e, 6)),
        triggerRelic(e, "R034", !y && a.cost >= 2) && drawCards(e, 2),
        h && gainEnergy(e, h),
        (a.exhaust ? s.out : s.discard).push(t),
        c && (metricsFor(e).maxCardDamage = Math.max(metricsFor(e).maxCardDamage, s.damage)),
        battleLog(s, a.name +
            "  気力" +
            y +
            (c ? "  → " + enemyName(r) + "  " + W.join("+") + "（HP −" + s.damage + "）" : "") +
            (ye ? " 防壁破壊" : "")),
        !0);
}
function enemyName(e) {
    return playerText($[e.spec].name);
}
var tt = { none: "未装備", main: "主刃", break: "破壁", wind: "風迅" };
function switchStance(e, t) {
    let n = e.combat;
    return !e.rig || !n || n.switched || !["main", "break", "wind"].includes(t) || n.stance === t
        ? !1
        : ((n.mainHeld = n.stance === "main" && n.played === 2 && t === "break"),
            (n.stance = t),
            (n.switched = !0),
            battleLog(n, "三環式　" + tt[t] + (n.mainHeld ? "・次の王剣に主刃を保持" : "")),
            !0);
}
function callSword(e) {
    let t = e.combat;
    if (!e.rig || !t || t.echo)
        return !1;
    for (let n of [t.pile, t.discard]) {
        let s = n.findIndex((r) => cardStats(e.deck.find((o) => o.uid === r)).id === "C004");
        if (s >= 0)
            return (t.hand.push(...n.splice(s, 1)), (t.echo = !0), battleLog(t, "呼応で王剣を手札に加えた"), !0);
    }
    return !1;
}
function freshSave() {
    return {
        version: 4,
        balanceRevision: 1,
        forms: [],
        settings: {
            music: 22,
            sfx: 45,
            speed: 1,
            tutorial: !0,
            quick: false,
            askTarget: false,
            autoRing: false,
            undo: true,
            warn: true,
            muted: false,
        },
        seen: [],
        records: [],
        vault: [],
        bests: [],
        infinite: null,
        run: null,
        wins: 0,
        runs: 0,
    };
}
function recordCollection(e) {
    rememberForms(e);
    if (e === g && e.infinite)
        recordInfinite();
    let t = e.run;
    t &&
        (e.seen = [
            ...new Set([
                ...e.seen,
                ...t.deck.map((n) => cardStats(n).id),
                ...t.relics,
                ...Object.keys(t.materials),
                ...(t.totalCrowns ? ["crown"] : []),
            ]),
        ]);
}
function gainCard(e, t, n = acquisitionFor(t).label) {
    e.deck.push(makeCard(t, ++e.serial, 0, "", n));
}
function startRun(e, t, n, s = "normal", mode = "short", packs) {
    if (packs !== undefined && !validNewPackSelection(packs))
        throw Error("パックの選択条件を満たしていません");
    let r = n >>> 0 || 1, o = 50, a = {
        name: t.trim().slice(0, 16),
        seed: r,
        rng: r,
        difficulty: s,
        mode,
        packs: packs?.slice(),
        synthesisLeft: adventureModes[mode].forgeSynthesisLimit,
        rushPrep: false,
        hp: o,
        max: o,
        gold: 0,
        materials: {},
        crowns: 0,
        totalCrowns: 0,
        tomb: "unseen",
        killsBoss: [],
        prize: null,
        oreShop: [],
        shopPrices: undefined,
        afterglow: !1,
        deck: [],
        serial: 0,
        relics: [],
        rig: !1,
        floor: 1,
        stage: "map",
        choices: [],
        event: 0,
        reward: [],
        goods: [],
        wares: [],
        sold: [],
        receipt: [],
        history: [],
        rerolled: !1,
        changed: !1,
        combat: null,
        battles: 0,
        kills: 0,
        played: 0,
        damage: 0,
        metrics: freshMetrics(),
        seconds: 0,
        notice: "",
        points: 0,
    };
    a.name ||
        (a.name = sampleOne(a, [
            "リュネ",
            "カイ",
            "ノエル",
            "リオ",
            "シオン",
            "イルマ",
            "アステル",
            "レイ",
            "ナギ",
            "エルナ",
            "ルカ",
            "ミラ",
        ]));
    for (let i of _t)
        gainCard(a, i);
    return ((e.run = a), e.runs++, recordCollection(e), prepareMap(a), a);
}
function prepareMap(e) {
    let info = floorInfo(e), t = isBossFloor(e) ? 0 : ((info.position - 1) % 4) + 1;
    ((e.stage = "map"),
        (e.choices =
            t === 0
                ? ["boss"]
                : t === 1
                    ? ["battle", "chest", "event"]
                    : t === 2
                        ? ["battle", "elite", "forge"]
                        : t === 3
                            ? ["battle", "elite", sampleOne(e, ["event", "chest", "shop"])]
                            : ["rest", "shop", "forge"]),
        (e.choices = shuffleCards(e, e.choices)));
}
function nextFloor(e, t = "", n = e.stage) {
    (e.history.push(e.floor + "階　" + Y[n]?.[0] + "　" + t),
        (e.notice = t),
        e.floor === tombFloor(e) && e.tomb === "unseen" && (e.tomb = "passed"),
        (e.prize = null),
        (e.oreShop = []),
        (e.shopPrices = undefined),
        (e.floor = isInfiniteRun(e) && e.floor === 20 ? 1 : e.floor + 1),
        isInfiniteRun(e) && infiniteAdvanced(e),
        (e.reward = []),
        (e.goods = []),
        (e.wares = []),
        (e.receipt = []),
        (e.sold = []),
        (e.rerolled = e.changed = !1),
        (e.points = 0),
        (e.rushPrep = false),
        prepareMap(e));
}
function rollRelics(e, t) {
    return shuffleCards(e, $e.filter((n) => !e.relics.includes(n) && (acquisitionFor(n).acquisition === "common" || firstWaveRelicEligible(e, n)))).slice(0, t);
}
function rollCards(e, t = 0) {
    let n = contentRegion(e), s = [], r = Object.values(k).filter((o) => ge(o.id, n));
    for (let o = 0; o < 3; o++) {
        let a = r.filter((d) => acquisitionFor(d.id).acquisition === "zone" && !s.includes(d.id)), i = o === 0 ? a : r.filter((d) => !s.includes(d.id)), c = nextRandomInt(e, 100), f = o === 1 ? "rare" : c < (t ? 10 : 4) ? "legend" : c < (t ? 50 : 30) ? "rare" : "common", u = (o === 1 ? r.filter((d) => !s.includes(d.id)) : i).filter((d) => d.rarity === f);
        s.push(sampleOne(e, u.length ? u : i).id);
    }
    return s;
}
function offerRewards(e) {
    let t = contentRegion(e), n = e.prize.kind;
    if (n === "boss5")
        return firstWaveBoss5Cards(e);
    if (n === "boss")
        return e.packs && !isInfiniteRun(e) ? firstWaveBossCards(e, Z[t].cards) : [...Z[t].cards];
    if ((n === "battle" || n === "elite") && e.packs && !isInfiniteRun(e))
        return firstWaveRollCards(e, n);
    let s = rollCards(e, n === "elite" ? 1 : 0);
    return n === "elite" ? [pe[t].card, ...s.slice(0, 2)] : s;
}
function reroll(e) {
    if (!e.relics.includes("R003") ||
        e.rerolled ||
        !["loot", "map"].includes(e.stage) ||
        isBossFloor(e) ||
        (e.stage === "loot" && (!e.prize || e.prize.kind === "legacy")))
        return !1;
    if (e.stage === "map") {
        let t = ["chest", "event", "rest", "forge", "shop", "battle", "elite"];
        e.choices = shuffleCards(e, t.filter((n) => !e.choices.includes(n))).slice(0, 3);
    }
    else
        e.reward = offerRewards(e);
    return ((e.rerolled = !0), !0);
}
function changeRoute(e, t) {
    return e.stage !== "map" ||
        !e.relics.includes("R003") ||
        e.changed ||
        isBossFloor(e) ||
        t === "boss" ||
        e.choices.includes(t) ||
        !Y[t]
        ? !1
        : ((e.choices[2] = t), (e.changed = !0), !0);
}
function enterRoom(e, t) {
    return e.stage !== "map" || !e.choices.includes(t)
        ? !1
        : ((e.stage = t),
            (e.notice = ""),
            ["battle", "elite", "boss"].includes(t) && openBattle(e),
            t === "shop" &&
                ((e.oreShop = [...Se[contentRegion(e)]]), (e.goods = e.packs ? firstWaveGeneralCards(e, 3) : rollCards(e, 1)), (e.wares = rollRelics(e, 2)), (e.shopPrices = e.packs ? Object.fromEntries(e.goods.map(id => [id, firstWaveShopPrice(e, id)])) : undefined)),
            (t === "forge" || t === "rest") && (e.points = 1),
            t === "forge" && (e.synthesisLeft = isInfiniteRun(e) ? null : adventureModes[modeOf(e)].forgeSynthesisLimit),
            (t === "chest" || t === "event") &&
                ((e.event = t === "event" && e.floor === tombFloor(e) && e.tomb === "unseen" ? 3 : nextRandomInt(e, 3)),
                    (e.wares = rollRelics(e, 1)),
                    (e.goods = e.packs ? firstWaveGeneralCards(e, 3) : rollCards(e, 1))),
            !0);
}
var ee = (e, run) => run?.shopPrices && Object.hasOwn(run.shopPrices, e) ? run.shopPrices[e] : j[e]
    ? 8
    : E[e]
        ? 48
        : k[e]
            ? { basic: 10, common: 16, rare: 22, legend: 32 }[k[e].rarity]
            : e === "heal"
                ? 15
                : e === "remove"
                    ? 20
                    : 15;
function purchaseItem(e, t) {
    if (e.stage !== "shop" || e.sold.includes(t) || e.gold < ee(t, e))
        return !1;
    if (t === "heal" && e.hp < e.max)
        healRun(e, 25);
    else if (e.oreShop.includes(t))
        gainMaterial(e, t, shopMaterialQuantity(e));
    else if (e.goods.includes(t) && (e.packs ? firstWaveCardEligible(t, e.packs, floorInfo(e).region + 1, "general") : ge(t, contentRegion(e))) && (!isInfiniteRun(e) || e.deck.length < 100))
        gainCard(e, t, "商店・" + e.floor + "階");
    else if (!e.wares.includes(t) || !gainRelic(e, t))
        return !1;
    return (e.sold.push(t), (e.gold -= ee(t, e)), !0);
}
function smithCard(e, t, n = !1) {
    let s = e.deck.find((a) => a.uid === t), r = n ? "remove" : "up";
    if (!s ||
        (n
            ? e.deck.length <= 5 || e.deck.filter((a) => a.uid !== t && cardStats(a).kind === "attack").length === 0
            : s.upgradeLevel >= 2))
        return !1;
    if (e.stage === "shop") {
        if (e.gold < ee(r) || e.sold.includes(r))
            return !1;
        ((e.gold -= ee(r)), e.sold.push(r));
    }
    else if ((e.stage === "rest" || e.stage === "forge") && e.points) {
        if (n && (e.stage !== "forge" || e.rushPrep))
            return !1;
        e.points--;
    }
    else
        return !1;
    let o = cardStats(s).name + (n ? "を削除" : "を強化");
    return (n
        ? ((e.deck = e.deck.filter((a) => a.uid !== t)),
            (e.rig = e.deck.some((a) => a.forgeId === "resonance")))
        : s.upgradeLevel++,
        e.stage === "rest" ? nextFloor(e, o) : (e.notice = o),
        !0);
}
function finishRoom(e, t) {
    if (isInfiniteRun(e) && g.infinite.depth >= infiniteSettings.maxDepth) {
        e.notice = "階数の上限です";
        return false;
    }
    let n = "";
    if (isInfiniteRun(e) && e.stage === "event" && e.event === 2 && t === 1 && e.deck.length >= 100)
        return false;
    if (e.stage === "chest" && [0, 1, 2].includes(t)) {
        if (t === 2 && isInfiniteRun(e) && e.deck.length >= 100)
            return false;
        if (t === 0) {
            if (!gainRelic(e, e.wares[0]))
                return !1;
            n = E[e.wares[0]].name + "を入手";
        }
        (t === 1 && ((e.gold += 30), (n = "金貨＋30")),
            t === 2 && (gainCard(e, e.goods[1]), (n = k[e.goods[1]].name + "を入手")));
        let s = sampleOne(e, Se[contentRegion(e)]);
        (gainMaterial(e, s, 2), (n += "　" + j[s] + "×2"));
    }
    else if (e.stage === "event" && [0, 1].includes(t))
        if (((n = De[e.event][2 + t]), e.event === 3)) {
            if (e.floor !== tombFloor(e) || e.tomb !== "unseen")
                return !1;
            if (t)
                ((e.tomb = "passed"), gainMaterial(e, "iron", 2));
            else {
                if (e.max <= 8 || e.deck.some((s) => s.id === "C004"))
                    return !1;
                ((e.max -= 8),
                    (e.hp = Math.min(e.hp, e.max)),
                    gainCard(e, "C004"),
                    gainRelic(e, "R011"),
                    (e.tomb = "taken"),
                    (n = "最大HP−8　王剣と炉王剣冠を得た"));
            }
        }
        else if (e.event === 0)
            if (t)
                e.gold += 20;
            else {
                if (e.hp <= 8 || !gainRelic(e, e.wares[0]))
                    return !1;
                e.hp -= 8;
            }
        else
            e.event === 1
                ? t
                    ? (e.gold += 55)
                    : ((e.max += 8), (e.hp += 8))
                : t
                    ? gainCard(e, e.goods[1])
                    : healRun(e, 22);
    else if (e.stage === "rest" && !t)
        (healRun(e, Math.ceil(e.max * 0.35)), (n = "休息した"));
    else if (["shop", "forge", "rest"].includes(e.stage) && t === -1 && !e.afterglow)
        n = "先へ進んだ";
    else
        return !1;
    return (nextFloor(e, n), !0);
}
function claimEliteFixed(run, accept) {
    const prize = run.prize;
    if (run.stage !== "loot" || prize?.kind !== "elite" || !prize.eliteFixed || prize.eliteFixedDone || (accept && run.deck.length >= 100))
        return false;
    if (accept) {
        gainCard(run, prize.eliteFixed, "強敵固有・" + run.floor + "階");
        run.receipt.push("カード " + k[prize.eliteFixed].name);
    }
    prize.eliteFixedDone = true;
    return true;
}
function claimEliteRelic(run, id) {
    const prize = run.prize;
    if (run.stage !== "loot" || prize?.kind !== "elite" || !prize.relicChoices?.includes(id) || prize.relicPicked || run.relics.includes(id))
        return false;
    if (!gainRelic(run, id))
        return false;
    prize.relicPicked = id;
    run.receipt.push("遺物 " + E[id].name);
    return true;
}
function claimReward(e, t) {
    if (isInfiniteRun(e) && g.infinite.depth >= infiniteSettings.maxDepth) {
        e.notice = "階数の上限です";
        return false;
    }
    let n = e.prize;
    if ((isInfiniteRun(e) || e.packs) && e.deck.length >= 100 && t !== "skip")
        return false;
    if (e.stage !== "loot" || !n?.paid || n.claimed || (n.relicChoices?.length && !n.relicPicked) || (n.eliteFixed && !n.eliteFixedDone) || (t !== "skip" && !e.reward.includes(t)))
        return !1;
    if (t !== "skip") {
        let r = contentRegion(e);
        if (((n.kind === "boss" || n.kind === "boss5") && (n.selected ? n.selected.includes(t) || (n.kind === "boss5" && !firstWaveBoss5Eligible(t, e.packs)) : !Z[r].cards.includes(t))) ||
            (n.kind !== "boss" && n.kind !== "boss5" && !(e.packs && (n.kind === "battle" || (n.kind === "elite" && n.eliteFixed)) ? firstWaveCardEligible(t, e.packs, floorInfo(e).region + 1, n.kind) && (n.kind === "battle" ? ["common", "rare"] : ["rare", "legend"]).includes(k[t].rarity) : ge(t, r) || (n.kind === "elite" && t === pe[r].card))))
            return !1;
        gainCard(e, t, (n.kind === "elite" ? "強敵" : $[n.enemy].name) + "・" + e.floor + "階");
        if ((n.kind === "boss" || n.kind === "boss5") && n.selected) {
            n.selected.push(t);
            if (n.selected.length < 2 && e.reward.some(id => !n.selected.includes(id))) {
                e.notice = "あと1枚選ぶか、残りを見送れます。";
                return !0;
            }
        }
    }
    n.claimed = !0;
    if (n.kind === "boss5") {
        e.prize = null;
        e.reward = [];
        e.receipt = [];
        e.stage = "forge";
        e.rushPrep = true;
        e.points = bossRushPreparation.upgrades;
        e.synthesisLeft = bossRushPreparation.syntheses;
        e.notice = "第5地域ボスの戦利品を受け取り、次の戦闘に備えます。";
        return true;
    }
    let s = t === "skip" ? "カードを見送った" : k[t].name + "を入手";
    return e.floor === floorInfo(e).total && !isInfiniteRun(e)
        ? ((e.stage = "forge"), (e.afterglow = !0), (e.points = 2), (e.synthesisLeft = null), (e.notice = s), !0)
        : (nextFloor(e, s, n.kind === "legacy" ? "battle" : n.kind), !0);
}
function finishAfterglow(e) {
    let t = e.run;
    return !t?.afterglow || t.stage !== "forge" || t.floor !== floorInfo(t).total
        ? !1
        : ((t.afterglow = !1), finishRun(e, !0), !0);
}
function finishRun(e, t) {
    let n = e.run;
    ((n.stage = t ? "win" : "loss"), t && e.wins++);
    rememberPersonalBest(e, n, t);
    let { name: s, floor: r, damage: o, difficulty: a, seed: i, battles: c, seconds: f, played: u, kills: d, } = n;
    (e.records.unshift({
        name: s,
        floor: r,
        damage: o,
        difficulty: a,
        mode: modeOf(n),
        ...(n.packs ? { packs: n.packs.slice() } : {}),
        seed: i,
        battles: c,
        seconds: f,
        played: u,
        kills: d,
        win: t,
        date: new Date().toISOString().slice(0, 10),
        deck: n.deck.map((v) => cardStats(v).name),
        relics: n.relics.slice(),
        metrics: structuredClone(metricsFor(n)),
    }),
        (e.records.length = Math.min(30, e.records.length)));
}
function resolveBattleAction(e, t, n) {
    let s = e.run;
    if (!s.combat ||
        !["battle", "boss", "elite"].includes(s.stage) ||
        !(t === void 0 ? resolveEnemyTurn(s) : resolveCard(s, t, n, e.settings.autoRing)))
        return !1;
    if (!s.hp)
        ((s.combat = null), s.battles++, finishRun(e, !1));
    else if (s.combat.enemies.every((r) => !r.hp)) {
        let r = s.combat.enemies[0].spec;
        (s.battles++,
            (s.combat = null),
            s.hp <= 7 && s.relics.includes("R010") && healRun(s, 8),
            payVictory(s, r),
            s.mode === "normal" && s.floor === 40 && finishRun(e, !0),
            recordCollection(e));
    }
    return !0;
}
function payVictory(e, t) {
    if (e.prize || !["battle", "elite", "boss"].includes(e.stage) || !e.hp)
        return !1;
    if (modeOf(e) === "normal" && e.floor >= 35 && e.stage === "boss") {
        const boss = provisionalBossFor(e);
        if (!boss || (t !== boss.id && t !== 11))
            return false;
        if (e.floor === 35 && e.packs && !isInfiniteRun(e)) {
            e.prize = { kind: "boss5", enemy: t, paid: true, claimed: false, unique: "", relic: "", selected: [] };
            e.receipt = [];
            const extra = rollRelics(e, 1)[0];
            if (extra && gainRelic(e, extra)) {
                e.prize.relic = extra;
                e.receipt.push("遺物 " + E[extra].name);
            }
            else {
                e.gold += 50;
                e.receipt.push("遺物候補なし　金貨＋50");
            }
            e.reward = offerRewards(e);
            e.stage = "loot";
            return true;
        }
        if (e.floor < 40) {
            e.stage = "forge";
            e.rushPrep = true;
            e.points = bossRushPreparation.upgrades;
            e.synthesisLeft = bossRushPreparation.syntheses;
            let before = e.hp;
            if (e.floor >= 36)
                healRun(e, Math.ceil(e.max * bossRushPreparation.healFraction));
            e.notice = "ボス撃破。回復 " + (e.hp - before) + " HP";
        }
        return !0;
    }
    let n = contentRegion(e), s = Z[n], r = pe[n], o = e.stage === "boss", a = e.stage === "elite";
    if (o && ((!isInfiniteRun(e) && e.killsBoss.includes(t)) || t !== s.enemy))
        return !1;
    let i = o ? s.gold : a ? 30 : 16, c = (e.prize = {
        kind: e.stage,
        enemy: t,
        paid: !0,
        claimed: !1,
        unique: o ? s.cards.join(",") : a ? r.card : "",
        relic: "",
        ...(o && e.packs && !isInfiniteRun(e) ? { selected: [] } : {}),
        ...(a && e.packs && !isInfiniteRun(e) ? { relicChoices: [], relicPicked: "", eliteFixed: r.card, eliteFixedDone: false } : {}),
    });
    ((e.gold += i), (e.receipt = ["金貨＋" + i]));
    let f = (u, d) => {
        (gainMaterial(e, u, d), e.receipt.push(j[u] + " ×" + d));
    };
    if (o) {
        if ((!e.killsBoss.includes(t) && e.killsBoss.push(t),
            f("crown", s.crowns),
            f(s.ore, s.count),
            s.refined && f("refined", s.refined),
            s.heal)) {
            let u = e.hp;
            (healRun(e, s.heal), e.receipt.push("HP＋" + (e.hp - u)));
        }
        gainRelic(e, s.relic) && (c.relic = s.relic);
        if (e.packs && !isInfiniteRun(e)) {
            const extra = rollRelics(e, 1)[0];
            if (extra && gainRelic(e, extra))
                e.receipt.push("遺物 " + E[extra].name);
            else {
                e.gold += 50;
                e.receipt.push("遺物候補なし　金貨＋50");
            }
        }
    }
    else if ((f(sampleOne(e, $[t].drops), 1), a)) {
        f(r.ore, 2);
        let u = e.relics.includes(r.relic) ? rollRelics(e, 1)[0] : r.relic;
        u && gainRelic(e, u) && (c.relic = u);
        if (e.packs && !isInfiniteRun(e)) {
            c.relicChoices = rollRelics(e, 3);
            c.relicPicked = "";
            if (!c.relicChoices.length) {
                e.gold += 50;
                e.receipt.push("遺物候補なし　金貨＋50");
            }
        }
    }
    return ((e.reward = offerRewards(e)), (e.stage = "loot"), !0);
}
var Ze = "abyssal.crown.v4", Gt = "abyssal.crown.v3", O = (e = 0, t = 1e9) => (n) => Number.isSafeInteger(n) && n >= e && n <= t, ie = (e) => typeof e == "string" && e.length <= 500, q = (e) => typeof e == "boolean", T = (e) => (t) => e.includes(t), B = (e, t = 200, n = 0) => (s) => Array.isArray(s) && s.length >= n && s.length <= t && s.every(e), wt = (e) => e !== null &&
    typeof e == "object" &&
    !Array.isArray(e) &&
    Object.keys(e).every((t) => /^(?:[BCRN]\d{3}|\d+)$/.test(t) && O()(e[t])), ce = (e) => (t) => t !== null &&
    typeof t == "object" &&
    !Array.isArray(t) &&
    Object.entries(e).every(([n, s]) => s(t[n])) &&
    Object.keys(t).every((n) => Object.hasOwn(e, n)), st = (e) => (t) => t === void 0 || e(t), Me = (e) => new Set(e).size === e.length, w = O(0, Number.MAX_SAFE_INTEGER), Is = O(1, 4294967295), je = O(1, 1000000000), rn = O(1, 40), Ts = T(Object.keys(Y)), qt = T(Object.keys(k)), Vt = T($e), cn = T(Object.keys(Ne)), Ds = {
    name: ie,
    seed: Is,
    difficulty: cn,
    mode: st(T(["short", "normal"])),
    packs: st(validPackSelection),
    floor: rn,
    battles: w,
    damage: w,
    kills: w,
    played: w,
    seconds: w,
    relics: B(Vt, $e.length),
}, ln = ce({
    id: O(0, 17),
    spec: O(0, 17),
    bossVariant: st(T(["trial1"])),
    hp: w,
    max: O(1, 1000000000),
    block: w,
    str: w,
    poison: w,
    weak: w,
    sealed: q,
    phase: T([1, 2]),
    step: w,
    scale: (e) => typeof e == "number" && e > 0 && e < 2,
}), fn = ce({
    tag: T([...Object.keys(k), ...$e]),
    attack: st(q),
    poisonOnly: st(q), multiOnly: st(q), chainOnly: st(q), guardOnly: st(q), effectOnly: st(q), free: st(q),
    extraHits: st(O(0, 2)), eachDamage: st(O(0, 10)), lastDamage: st(O(0, 10)), blockPerHit: st(q),
    min: st(O(0, 3)),
    amount: O(1, 3),
    uid: st(je),
    bonus: st(O(0, 12)),
    untilEnd: st(q),
}), un = ce({
    enemies: B(ln, 2, 1),
    hand: B(je),
    pile: B(je),
    discard: B(je),
    out: B(je),
    block: w,
    energy: w,
    poison: w,
    weak: w,
    turn: O(1),
    played: w,
    attacks: w,
    zeros: w,
    big: q,
    attacksAll: w,
    plannedHitsTurn: st(w), plannedHitsBattle: st(w),
    landedHitsTurn: st(w), landedHitsBattle: st(w),
    instantEventsTurn: st(w), instantEventsBattle: st(w),
    playedAll: w,
    saved: w,
    blocked: w,
    fromCards: wt,
    last: O(-1),
    turnOnce: wt,
    once: wt,
    procs: wt,
    buffs: B(fn, 5e3),
    sharp: w,
    depth: q,
    nextDraw: w,
    nextEnergy: st(w),
    highCostTurn: st(w), highCostBattle: st(w),
    previousKind: st(T(["attack", "guard", "skill"])),
    blockGainedTurn: st(w), chainDraw: st(w), chainEnergy: st(w), retainBlock: st(w), retainAll: st(q), nextBlock: st(w), counters: st(B(w, 1000)),
    wind: B(w, 1e3),
    stance: T(["main", "wind", "break", "none"]),
    echo: q,
    mainHeld: q,
    switched: q,
    log: B(ie, 100),
    recent: B(Vt, 100),
    damage: w,
}), dn = ce({
    ...Ds,
    metrics: st(validMetrics),
    rng: Is,
    hp: w,
    max: O(1, 500),
    gold: w,
    deck: B(ce({
        uid: je,
        id: qt,
        upgradeLevel: O(0, 2),
        perm: O(0, 3),
        forgeId: T(["", ...Object.keys(V)]),
        origin: ie,
    }), 100, 5),
    materials: (e) => e !== null &&
        typeof e == "object" &&
        !Array.isArray(e) &&
        Object.entries(e).every(([t, n]) => t !== "crown" && Object.hasOwn(j, t) && O()(n)),
    crowns: w,
    totalCrowns: w,
    tomb: T(["unseen", "passed", "taken"]),
    killsBoss: B(T(Z.map((e) => e.enemy)), 4),
    oreShop: B(T(Object.keys(j)), 4),
    shopPrices: st((v) => v !== null && typeof v === "object" && !Array.isArray(v) && Object.entries(v).every(([id, price]) => qt(id) && O(10, 120)(price) && price % 5 === 0)),
    afterglow: q,
    rushPrep: st(q),
    synthesisLeft: st((v) => v === null || O(0, 100)(v)),
    prize: (e) => e === null ||
        ce({
            kind: T(["battle", "elite", "boss", "boss5", "legacy"]),
            enemy: O(0, 17),
            paid: q,
            claimed: q,
            unique: ie,
            relic: T(["", ...$e]),
            selected: st(B(qt, 2)),
            relicChoices: st(B(Vt, 3)),
            relicPicked: st(T(["", ...$e])),
            eliteFixed: st(qt), eliteFixedDone: st(q),
        })(e),
    serial: je,
    rig: q,
    stage: T([...Object.keys(Y), "map", "loot", "win", "loss"]),
    choices: B(Ts, 3, 1),
    event: O(0, De.length - 1),
    reward: B(qt, 5),
    goods: B(qt, 3),
    wares: B(Vt, 2),
    sold: B(T([...Object.keys(k), ...$e, ...Object.keys(j), "up", "remove", "heal"])),
    receipt: B(ie),
    history: B(ie),
    rerolled: q,
    changed: q,
    combat: (e) => e === null || un(e),
    notice: ie,
    points: O(0, 2),
}), mn = ce({
    version: T([4]),
    balanceRevision: st(T([1])),
    forms: (value) => B((id) => validForms.has(id), validForms.size)(value),
    settings: ce({
        music: O(0, 100),
        sfx: O(0, 100),
        speed: T([0, 1, 2]),
        tutorial: q,
        quick: q,
        askTarget: q,
        autoRing: q,
        undo: q,
        warn: q,
        muted: q,
    }),
    run: (e) => e === null || dn(e),
    seen: B(T([...Object.keys(k), ...$e, ...Object.keys(j)]), Object.keys(k).length + $e.length + Object.keys(j).length),
    records: B(ce({ ...Ds, win: q, date: ie, deck: B(ie), metrics: st(validMetrics) }), 30),
    vault: st(B(validVaultEntry, 100)),
    bests: st(B(validPersonalBest, 6)),
    infinite: st((v) => v === null || ce({ sourceName: ie, sourceHash: (v) => typeof v === "string" && /^[0-9a-f]{8}$/.test(v), origin: T(["self", "shared", "sandbox", "infinite", "unknown"]), depth: O(1, 1000000), best: O(1, 1000000), run: dn })(v)),
    runs: w,
    wins: w,
});
function validateSave(e, infiniteRun = false, infDepth = 0) {
    if (!mn(e) ||
        !Me(e.forms) ||
        !Me(e.seen) ||
        e.wins > e.runs ||
        e.forms.some((key) => !e.seen.includes(key.split(".")[0])))
        return !1;
    if (!infiniteRun && e.infinite) {
        if (e.infinite.best < e.infinite.depth || !validateSave({ ...e, run: e.infinite.run, infinite: undefined }, true, e.infinite.depth))
            return false;
    }
    let t = e.run;
    if (!t)
        return !0;
    if (!floorConfiguration(modeOf(t), t.floor))
        return false;
    if (t.rushPrep && !(modeOf(t) === "normal" && t.floor >= 35 && t.floor <= 39 && t.stage === "forge" && !t.prize))
        return false;
    let expectedBoss = infiniteRun ? infDepth % infiniteSettings.bossInterval === 0 : floorInfo(t).boss;
    let n = t.deck.map((o) => o.uid), s = t.combat;
    if (!Me(n) ||
        !t.name.trim() ||
        t.name.length > 16 ||
        !t.deck.every((c) => e.forms.includes(formKey(c))) ||
        !t.relics.every((id) => e.seen.includes(id)) ||
        !Object.keys(t.materials).every((id) => e.seen.includes(id)) ||
        (t.totalCrowns && !e.seen.includes("crown")) ||
        !Me(t.sold) ||
        !Me(t.wares) ||
        !Me(t.oreShop) ||
        (t.stage === "shop" && t.oreShop.length !== Se[contentRegion(t)].length) ||
        (t.afterglow && t.prize?.kind !== "boss") ||
        (t.stage === "win" && t.prize && !t.prize.claimed) ||
        (!infiniteRun && t.floor < tombFloor(t) && t.tomb === "taken") ||
        t.deck.filter((c) => c.id === "C004").length > 1 ||
        t.deck.some((c) => c.id === "C004" && t.tomb !== "taken") ||
        (t.stage === "rest" && t.points > 1) ||
        (!["rest", "forge", "win"].includes(t.stage) && t.points !== 0) ||
        Math.max(...n) > t.serial ||
        !Me(t.relics) ||
        !Me(t.choices) ||
        t.hp > t.max ||
        !t.deck.some((o) => cardStats(o).kind === "attack") ||
        (t.stage === "loss") != (t.hp === 0) ||
        (t.floor > floorInfo(t).total) ||
        (t.stage === "win" && t.floor !== floorInfo(t).total) ||
        expectedBoss !== t.choices.includes("boss") ||
        t.choices.length !== (expectedBoss ? 1 : 3) ||
        (Ts(t.stage) && !t.afterglow && !t.rushPrep && !t.choices.includes(t.stage)) ||
        (t.stage === "loot" && ((!t.packs || !["battle", "boss", "boss5", "elite"].includes(t.prize?.kind)) && t.reward.length !== 3 || !Me(t.reward))) ||
        (["shop", "event", "chest"].includes(t.stage) && (t.goods.length !== 3 || !Me(t.goods))) ||
        !!s !== ["boss", "elite", "battle"].includes(t.stage))
        return !1;
    let r = contentRegion(t);
    if (t.rig !== t.deck.some((o) => o.forgeId === "resonance") ||
        t.deck.some((o) => o.forgeId && (V[o.forgeId].card !== o.id || V[o.forgeId].level > o.upgradeLevel)) ||
        t.crowns > t.totalCrowns ||
        (!infiniteRun && (t.totalCrowns !== t.killsBoss.length || t.totalCrowns > 4)) ||
        !Me(t.killsBoss) ||
        (t.afterglow && (t.stage !== "forge" || t.floor !== floorInfo(t).total || !t.prize?.claimed)))
        return !1;
    if (t.stage === "loot") {
        let o = t.prize;
        if (!o ||
            !o.paid ||
            (o.kind !== "legacy" && !(o.kind === "boss5" ? t.choices.includes("boss") : t.choices.includes(o.kind))) ||
            (o.kind === "boss" && o.unique !== Z[r].cards.join(",")) ||
            (o.kind === "elite" && (o.unique !== pe[r].card || (o.eliteFixed && (o.eliteFixed !== pe[r].card || o.eliteFixedDone === undefined)))) ||
            o.claimed ||
            (o.kind !== "boss5" && contentRegion(t) !== Math.floor(o.enemy / 3)) ||
            (o.relic && !t.relics.includes(o.relic)) ||
            (o.relicChoices && (o.kind !== "elite" || !Me(o.relicChoices) || o.relicChoices.some(id => acquisitionFor(id).acquisition !== "common" && !firstWaveRelicEligible(t, id)) || (o.relicPicked && (!o.relicChoices.includes(o.relicPicked) || !t.relics.includes(o.relicPicked))) || o.relicChoices.some(id => id !== o.relicPicked && t.relics.includes(id)))))
            return !1;
        if (o.kind === "boss5") {
            if (!t.packs || modeOf(t) !== "normal" || t.floor !== 35 || !expectedBoss || !o.selected || ![11, 12].includes(o.enemy) || !Me(o.selected) || o.selected.length > 1 || o.selected.some(id => !t.reward.includes(id)) || t.reward.some(id => !firstWaveBoss5Eligible(id, t.packs)))
                return false;
        }
        else if (o.kind === "boss") {
            if (!expectedBoss ||
                !t.killsBoss.includes(o.enemy) ||
                o.enemy !== Z[r].enemy ||
                (o.selected ? (t.reward.slice(0, 3).join() !== Z[r].cards.join() || !Me(o.selected) || o.selected.some(id => !t.reward.includes(id)) || o.selected.length > 1 || t.reward.slice(3).some(id => !firstWaveCardEligible(id, t.packs, floorInfo(t).region + 1, "general") || !["rare", "legend"].includes(k[id].rarity))) : t.reward.join() !== Z[r].cards.join()))
                return !1;
        }
        else if ((expectedBoss && o.kind !== "legacy") ||
            t.reward.some((a, i) => (o.kind === "elite" && o.eliteFixed ? !firstWaveCardEligible(a, t.packs, floorInfo(t).region + 1, "elite") || !["rare", "legend"].includes(k[a].rarity) : o.kind === "elite" && i === 0 ? a !== pe[r].card : t.packs && o.kind === "battle" ? !firstWaveCardEligible(a, t.packs, floorInfo(t).region + 1, "battle") || !["common", "rare"].includes(k[a].rarity) : !ge(a, r))))
            return !1;
    }
    else if (t.prize && !t.afterglow && t.stage !== "win")
        return !1;
    if (t.goods.some((o) => t.packs ? !firstWaveCardEligible(o, t.packs, floorInfo(t).region + 1, "general") : !ge(o, r)) ||
        (t.shopPrices !== undefined && (t.stage !== "shop" || Object.keys(t.shopPrices).some(id => !t.goods.includes(id)) || t.goods.some(id => !Object.hasOwn(t.shopPrices, id)) || Object.entries(t.shopPrices).some(([id, value]) => { const range = firstWaveShopPrices[k[id]?.rarity]; return !range || typeof range !== "object" || value < range.min || value > range.max; }))) ||
        t.wares.some((o) => acquisitionFor(o).acquisition !== "common" && !firstWaveRelicEligible(t, o)) ||
        t.oreShop.some((o) => !Se[r].includes(o)) ||
        (t.stage === "event" && t.event === 3 && (t.floor !== tombFloor(t) || t.tomb !== "unseen")) ||
        (t.stage === "boss" && !infiniteRun && !(modeOf(t) === "normal" && t.floor >= 35) && t.killsBoss.includes(Z[r].enemy)) ||
        (s && ((!t.rig && s.stance !== "none") || (t.rig && s.stance === "none"))))
        return !1;
    if (s) {
        let o = [...s.pile, ...s.discard, ...s.hand, ...s.out];
        if (!Me(o) ||
            n.length !== o.length ||
            !n.every((a) => o.includes(a)) ||
            !Me(s.enemies.map((a) => a.id)) ||
            !s.enemies.some((a) => a.hp) ||
            s.enemies.length !== (t.stage === "elite" ? 2 : 1) ||
            s.enemies.some((a) => a.id !== a.spec ||
                a.hp > a.max ||
                (t.stage === "boss" && !infiniteRun && modeOf(t) === "normal" && t.floor >= 35
                    ? (a.spec !== provisionalBossFor(t)?.id && a.spec !== 11)
                    : Math.floor(a.spec / 3) !== contentRegion(t)) ||
                !!$[a.spec].rage != (t.stage === "boss") ||
                (a.phase === 2 && !$[a.spec].rage)) ||
            s.buffs.some((a) => a.uid !== void 0 && !n.includes(a.uid)) ||
            Object.keys(s.procs).some((id) => !t.relics.includes(id)) ||
            s.recent.some((id) => !t.relics.includes(id)) ||
            Object.keys(s.fromCards).some((id) => !n.includes(+id)) ||
            [s.once, s.turnOnce, s.procs].some((obj) => Object.keys(obj).some((id) => !Object.hasOwn(k, id) && !Vt(id) && !["N001", "B002"].includes(id))) ||
            (s.mainHeld && (!s.switched || s.stance !== "break" || s.played !== 2)) ||
            (!t.rig && (s.echo || s.switched)) ||
            s.zeros > s.played ||
            s.attacks > s.played)
            return !1;
    }
    return !0;
}
function parseSaveJSON(e) {
    if (e.length > 2e6)
        throw Error("ファイルが大きすぎます");
    let t = JSON.parse(e);
    if (t?.version === 1 && ((t.version = 2), (t.settings.speed ??= 1), (t.settings.tutorial ??= !0), t.run))
        for (let n of t.run.deck)
            n.perm ??= 0;
    if (t?.version === 2)
        upgradeLegacySave(t);
    if (t?.version === 3) {
        t.version = 4;
        t.settings = { ...freshSave().settings, ...t.settings };
        t.forms = [];
        if (!mn(t))
            throw Error("旧セーブが不正です");
        recordCollection(t);
    }
    if (!validateSave(t))
        throw Error("無効なセーブデータ");
    // 旧版の短縮攻略には合成回数の履歴がない。進行中の通常鍛造は
    // 一度だけ新ルールの2回を付与し、以降は残数を保存する。
    if (t.balanceRevision === undefined) {
        if (t.run && modeOf(t.run) === "short" && t.run.stage === "forge" && !t.run.afterglow && t.run.synthesisLeft == null) {
            t.run.synthesisLeft = adventureModes.short.forgeSynthesisLimit;
            t.run.notice = ("旧版には合成回数の履歴がないため、この施設の残りを" + t.run.synthesisLeft + "回から開始します。 " + (t.run.notice || "")).slice(0, 500);
        }
        t.balanceRevision = 1;
    }
    t.vault ??= [];
    t.bests ??= [];
    t.infinite ??= null;
    return t;
}
var Hs = Object.fromEntries([...Object.keys(k).filter((e) => e.startsWith("C") || /^N(0[1-9]|1[0-4])$/.test(e)), "N05"].map((e) => [
    e,
    e === "N05" ? "C005" : e,
]));
function upgradeLegacySave(e) {
    e.version = 3;
    let t = (a) => {
        if (!Object.hasOwn(Hs, a))
            throw Error("旧カードIDが不明です");
        return Hs[a];
    };
    e.seen = [...new Set(e.seen.map((a) => (a === "N05" ? "C005" : a)))];
    let n = e.run;
    if (!n)
        return;
    let s = n.floor;
    if (!O(1, 15)(s))
        throw Error("階の値が不正です");
    s > 5 && (n.floor += 5);
    let r = H(n.floor);
    if (((n.deck = n.deck.map((a) => {
        if (!ce({ uid: je, id: ie, up: q, perm: O(0, 3) })(a))
            throw Error("旧カードを読み込めません");
        let i = t(a.id), c = a.id === "N05"
            ? a.up
                ? 2
                : 0
            : i.startsWith("C")
                ? Math.min(2, (zt[i] ?? 2) + Number(a.up))
                : a.up
                    ? 2
                    : 1, f = i === "C004" ? "resonance" : i === "C005" || i === "C008" ? i : "";
        return { ...makeCard(i, a.uid, c, f, "旧版から継承"), perm: a.perm };
    })),
        (n.rig = n.deck.some((a) => a.forgeId === "resonance")),
        (n.tomb = n.rig ? "taken" : n.floor > 6 ? "passed" : "unseen"),
        (n.killsBoss = Z.filter((a, i) => i !== 1 && ((i + 1) * 5 < n.floor || ((i + 1) * 5 === n.floor && ["loot", "win"].includes(n.stage)))).map((a) => a.enemy)),
        (n.crowns = n.totalCrowns = n.killsBoss.length),
        (n.materials = {}),
        (n.afterglow = !1),
        (n.oreShop = n.stage === "shop" ? [...Se[r]] : []),
        (n.prize =
            n.stage === "loot"
                ? { kind: "legacy", enemy: r * 3, unique: "", paid: !0, claimed: !1, relic: "" }
                : null),
        n.combat)) {
        for (let a of n.combat.enemies) {
            if (a.id !== a.spec || Math.floor(a.spec / 3) !== H(s))
                throw Error("旧戦闘の敵が不正です");
            s > 5 && ((a.spec += 3), (a.id += 3));
        }
        n.rig || (n.combat.stance = "none");
        for (let a of n.combat.buffs)
            a.tag === "N05" && (a.tag = "C005");
    }
    let o = (a) => {
        let i = [];
        for (let c of a) {
            let f = t(c);
            ((!ge(f, r) || i.includes(f)) && (f = Object.keys(k).find((u) => ge(u, r) && !i.includes(u))),
                i.push(f));
        }
        return i;
    };
    ((n.reward = o(n.reward)),
        (n.goods = o(n.goods)),
        (n.wares = n.wares.filter((a) => acquisitionFor(a).acquisition === "common")),
        (n.sold = n.sold.map((a) => (a === "N05" ? "C005" : a))));
}
var as = {
    crown: "M2 6l5 4 5-7 5 7 5-4-3 12H5z M6 21h12 M5 15h14 M12 9v3",
    book: "M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15 M5 8l4 1 M5 12l4 1 M15 9l4-1 M15 13l4-1",
    feather: "M3 22L18 6 M5 19Q2 5 16 2L22 2l-1 6-5 3h4l-4 5-5 1 2 2Z",
    gear: "M10 2h4l1 3 2 1 3-1 2 4-2.5 2v2L22 15l-2 4-3-1-2 1-1 3h-4l-1-3-2-1-3 1-2-4 2.5-2v-2L2 9l2-4 3 1 2-1z M16 12a4 4 0 1 0-8 0 4 4 0 1 0 8 0",
    compass: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M8 16l2-6 6-2-2 6z M10 10l4 4 M12 1v3 M12 20v3 M1 12h3 M20 12h3",
    next: "M6 4l9 8-9 8 M14 5l7 7-7 7",
    play: "M5 3l15 9L5 21z",
    time: "M3 5v6h6 M3.5 10A9 9 0 1 1 5 18 M12 7v5l4 2",
    music: "M8 18V5l13-3v14M8 8l13-3 M8 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M21 16a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
    sound: "M2 9v6h4l6 5V4L6 9z M16 8q4 4 0 8 M19 5q7 7 0 14",
    mute: "M2 9v6h4l6 5V4L6 9z M16 9l6 6 M16 15l6-6",
    help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 5 2q-2 1-2 3 M12 17v.4",
    x: "M5 5l14 14M19 5L5 19",
    hp: "M12 21L3 12C-3 4 7 0 12 7c5-7 15-3 9 5z",
    shield: "M12 2L3 6q0 12 9 16 9-4 9-16z M12 6v11",
    energy: "M14 2L4 14h7l-1 8 10-12h-7z",
    gold: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6l4 6-4 6-4-6z",
    deck: "M6 4h13v17H6z M3 18V1h13 M12.5 8l3 4.5-3 4.5-3-4.5z",
    gem: "M6 3h12l5 7-11 12L1 10z M1 10h22 M12 3l-5 7 5 12 5-12z",
    menu: "M3 6h18M3 12h18M3 18h18",
    sword: "M7 14L17 4l5-2-2 5-10 10zM5 12l7 7 M8 16l-6 6 M2 19l3 3",
    check: "M3 12l6 6 12-12",
    back: "M20 12H4m7-8-8 8 8 8",
    down: "M12 2v14m-6-6 6 6 6-6 M3 16v5h18v-5",
    up: "M12 16V2m-6 6 6-6 6 6 M3 16v5h18v-5",
};
function m(e) {
    return `<svg viewBox="0 0 24 24" class="icon ${e}" aria-hidden="true"><path d="${as[e] || as.gem}"/></svg>`;
}
var Bt = `<svg viewBox="0 0 320 50" class="crest" aria-hidden="true">
<g stroke="currentColor" stroke-width="1" fill="none">
<path d="M8 30h115l8 5h10m-33-5 8-5 12 5h9 M312 30H197l-8 5h-10m33-5-8-5-12 5h-9"/>
<path d="M160 2l4 18 10-10-3 13 13-6-7 19q-17 7-34 0l-7-19 13 6-3-13 10 10Z M144 32q16 5 32 0 M145 40q15 6 30 0" stroke-width="1.6"/>
<path fill="currentColor" d="M160 17l4 9-4 6-4-6Z M115 30l4-3 4 3-4 3z M205 30l-4-3-4 3 4 3z M2 30l4-2 4 2-4 2z M318 30l-4-2-4 2 4 2z"/>
</g></svg>`;
var J = (e) => e.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;"), sn = (e) => String(e).padStart(2, "0"), kt = (e) => Math.floor(e / 60) + "分" + sn(e % 60) + "秒", re = (e, t = !1) => t && e >= 20
    ? `<span class="art bossTrialArt" style="background-position:${((e - 20) % 3) * 50}% ${Math.floor((e - 20) / 3) * 100}%"></span>`
    : t && e >= 9
        ? `<span class="art depths" style="background-position:${((e - 9) % 2) * 100}% ${e >= 11 ? 100 : 0}%"></span>`
        : `<span class="art ${t ? "foeArt" : e >= 8 ? "bottom" : ""}" style="background-position:${((e % (t ? 3 : 4)) * 100) / (t ? 2 : 3)}% ${t ? Math.floor(e / 3) * 50 : e >= 8 ? 100 : e >= 4 ? 45.5 : 0}%"></span>`, l = (e, t, n = "", s = !1) => `<button type="button" data-a="${e}" class="${n}" ${s ? "disabled" : ""}>${t}</button>`, Ue = (e, t, n) => `<button type="button" aria-label="${n}" title="${n}" class="ib" data-a="${e}">${m(t)}</button>`, vt = (e, t, n = "") => `<header class="heading"><small>${e}</small><h2>${t}</h2>${n ? "<p>" + n + "</p>" : ""}</header>`, ke = (e) => e && e.stage !== "loss" && e.stage !== "win";
// Each first-wave card has its own tile; existing cards retain their established artwork.
const cardArtGroups = {
    poison: ["C029", "C036", "C032", "C030", "C037", "C034", "C035", "C038", "C040", "C031", "C041", "C046", "C042", "C033", "C045", "C043", "C039", "C044"],
    multi: ["C047", "C048", "C049", "C050", "C051", "C080", "C077", "C078", "C079", "C081", "C052", "C076", "", "", "", "", "", "", "C082", "C083", "C115", "C116"],
    heavy: ["C053", "C056", "C055", "C054", "C071", "C087", "C088", "C057", "C072", "C091", "C090", "C092", "C084", "C085", "C086", "C070", "C075", "C089", "C074", "C073"],
    guard: ["C065", "C066", "C067", "C068", "C069", "C112", "C105", "C106", "C113", "C108", "C111", "C114", "C104", "", "", "C107", "", "C109", "C110"],
    chain: ["C103", "C093", "C094", "C095", "C096", "C097", "C098", "C099", "C100", "C101", "C102", "C117", "C058", "C059", "C060", "C061", "C062", "C063", "C064"]
};
const cardArtLocations = {};
for (const [pack, ids] of Object.entries(cardArtGroups))
    ids.forEach((id, index) => { if (id)
        cardArtLocations[id] = { sheet: pack + (index >= 12 ? "-b" : ""), tile: index % 12 }; });
function cardArtInfo(id) { return cardArtLocations[id] || null; }
function cardArt(card) {
    const art = cardArtInfo(card.id);
    if (!art)
        return re(card.art);
    const x = (art.tile % 4) * 100 / 3, y = Math.floor(art.tile / 4) * 50;
    return `<span class="art fw-art fw-${art.sheet}" style="background-position:${x}% ${y}%"></span>`;
}
function titleView(e, t) {
    let n = e.run;
    return `<section class="title">
  <div class="corner">${l("save", "セーブ管理", "saveLink")}${Ue("help", "help", "遊び方")}${Ue("mute", t ? "mute" : "sound", t ? "音をオン" : "音をオフ")}</div>
  <div class="brand">${Bt}<h1>深淵<span>の</span>王冠</h1><div class="english">ABYSSAL CROWN</div></div>
  <nav>
   ${l("new", m("compass") + "新しく始める", "primary big")}
   ${e.infinite && e.infinite.run.stage !== "loss" ? l("infiniteContinue", "無限深淵の続き　" + e.infinite.depth + "階", "big") : ""}
   ${l("continue", m("time") + "続きから" + (ke(n) ? "<small>" + n.floor + " 階</small>" : ""), "big", !ke(n))}
   <div class="sub">${l("book", m("book") + "図鑑")}${l("vault", m("deck") + "保管庫")}${l("records", m("feather") + "記録")}${l("settings", m("gear") + "設定")}</div>
   ${l("checkUpdate", "最新版を確認・更新", "link updateLink")}
   
  </nav>
  <div class="version">Ver. 2.8.0-dev.1 試作<br>更新ID 8271a26d</div>

${l("downloads", m("down") + "ゲーム本体", "download link")}
 </section>`;
}
function statusBar(e) {
    return `<header class="hud"><div class="inner">
 <div class="floor">${m("crown")}<b>${isInfiniteRun(e) ? g.infinite.depth : e.floor}</b> 階 <span class="wide">／ ${floorInfo(e).region >= 4 ? (floorInfo(e).rush ? "第6地域（仮）" : "第5地域（仮）") : Be[contentRegion(e)]}</span></div>
 <div class="hpStat">${m("hp")}<b>${e.hp}</b>/${e.max}</div>
 <div class="goldStat">${m("gold")}${e.gold}</div>
 <div class="group">${l("deck", m("deck") + " " + e.deck.length, "flat")}${l("relics", m("gem") + " " + e.relics.length, "flat")}${Ue("menu", "menu", "メニュー")}</div>
 </div></header>`;
}
var nn = (e, t) => t === "boss"
    ? modeOf(e) === "normal" && e.floor >= 35 ? "それぞれ異なる行動を持つ試遊用ボス。報酬・準備は進行に応じて付与。" : e.floor === floorInfo(e).total
        ? "王を討ち、深淵から生還せよ。"
        : "固有カード3択、王冠片と素材。HPを25回復。"
    : t === "event" && e.floor === tombFloor(e)
        ? "王剣と炉王剣冠。代償は最大HP8。"
        : t === "elite"
            ? "2体戦。固有札「" + k[pe[contentRegion(e)].card].name + "」と希少素材。"
            : Y[t][1];
function routeButton(e, t) {
    let [n, , s] = Y[t], r = t === "boss", o = contentRegion(e) * 3, boss = r ? (provisionalBossFor(e)?.id ?? o + 2) : o + 2, a = r || t === "elite" || t === "battle";
    const route = l("enter:" + t, re(a ? $[r ? boss : o + (t === "elite" ? 1 : 0)].art : t === "event" && e.floor === tombFloor(e) ? 4 : s, a) +
        `<div><small>${t === "elite" ? "強敵戦" : t === "boss" ? "ボス戦" : Y[t][0]}</small><h3>${r ? playerText($[boss].name) : t === "event" && e.floor === tombFloor(e) ? "炉都王の墓" : n}</h3><p>${nn(e, t)}</p></div><span class="routeNext">${m("next")}</span>`, "route " + t);
    if (t !== "elite")
        return route;
    const id = pe[contentRegion(e)].card;
    return '<div class="routeWithDetail">' + route + detailLink(id, '公開中の固有カード「' + J(k[id].name) + '」の詳細') + '</div>';
}
function $s(e) {
    let info = floorInfo(e), t = contentRegion(e);
    return `<div class="content map">
 ${vt("第 " + (info.region + 1) + " 地域", info.region >= 4 ? (info.rush ? "大型ボスラッシュ" : "第5地域（仮）") : Be[t], info.region >= 4 ? "通常敵は既存の地域から登場。後半ボスの性能は試遊用です。" : Zt[t])}
 <div class="track">${Array.from({ length: info.end - info.start + 1 }, (n, s) => {
        let r = info.start + s;
        return `<span class="${e.floor === r ? "here" : e.floor > r ? "done" : ""}">${e.floor > r ? m("check") : (info.rush || r === info.end) ? m("crown") : r}</span>`;
    }).join("")}</div>
 <div class="divider">${isInfiniteRun(e) ? "無限深淵 " + g.infinite.depth + "階（仮）／区間 " : "第 "}${e.floor} 階　${isBossFloor(e) ? "階層の主・ボス戦" : "進む道を選ぶ"}</div>
 <section class="routes">${e.choices.map((n) => routeButton(e, n)).join("")}</section>
 ${e.relics.includes("R003") && e.choices.length === 3 ? `<div class="row">${l("roll", "候補を引き直す", "", e.rerolled)}${l("route", "道を入れ替える", "", e.changed)}</div>` : ""}
 ${stockButton(e)}<div class="footnote">${e.notice ? J(e.notice) : J(e.name) + "　／　" + Ne[e.difficulty] + "　／　" + modeName(e) + "　／　全" + info.total + "階"}</div>${acquiredDetails(e)}
 </div>`;
}
function conditionBadge(c) {
    const status = c.pending ? '命中後に判定' : c.mixed ? '対象で変動' : c.progress === '発動済み' ? '発動済み' : c.met ? '✓ 達成' : '・未達';
    return '<small class="cardCondition ' + (c.mixed || c.pending ? 'mixed' : c.met ? 'met' : 'unmet') + '">' + J(c.short ? c.short + ' ' : '条件 ') + J(status) + (!c.pending && c.progress && c.progress !== '発動済み' ? ' ' + J(c.progress) : '') + '</small>';
}
function cardButton(e, t, n = "", s, disabled = false) {
    let r = s?.hits || Array(e.hits || 1).fill(e.damage || 0), o = e.kind === "attack"
        ? r.every((a) => a === r[0])
            ? r[0] + (r.length > 1 ? " × " + r.length : "")
            : s.total + "（" + r.length + "段）"
        : "";
    return l(t, `<div class="picture">${cardArt(e)}<b class="cost ${s?.saved ? "cheap" : ""}">${e.xCost ? "X" : (s?.cost ?? e.cost)}</b><small>${Et[e.kind]}</small></div>
 <div class="cardBody"><strong>${e.name}</strong>${s?.condition ? conditionBadge(s.condition) + (s.condition.secondary ? conditionBadge(s.condition.secondary) : '') : ''}${s?.overlap ? '<b class="overlap">主刃＋破壁</b>' : ""}${o ? '<b class="dmg">' + m("sword") + o + "</b>" : ""}${s?.guardPreview != null ? '<b class="dmg">防壁＋' + s.guardPreview + '</b>' : ''}<div>${cardEffect(e)}</div></div>`, "card " + (e.id === "C004" ? "royal " : "") + e.rarity + " " + e.kind + " " + n, disabled);
}
function statText(e) {
    return ("気力 " +
        e.cost +
        "　" +
        (e.damage ? "威力 " + e.damage + (e.hits ? "×" + e.hits : "") + "　" : "") +
        cardEffect(e));
}
function cardRows(e, t = "info") {
    return (e
        .map((n) => {
        let s = cardStats(n), r = cardStats(nextUpgrade(n));
        return '<div class="itemOption">' + l((t === "info" ? "owned" : t) + ":" + n.uid, cardArt(s) +
            `<div><b>${s.name}</b> <small>＃${n.uid}</small><p>${statText(s)}</p>${t === "up" ? '<p class="aqua">→ ' + r.name + "　" + statText(r) + "</p>" : ""}</div>`, "entry", t === "up" && n.upgradeLevel === 2) + l("contextOwned:" + n.uid, "カードの詳細", "link detailLink") + '</div>';
    })
        .join("") || "<p>該当するカードはありません。</p>");
}
function enemyView(e, t, n) {
    let s = $[t.spec], r = enemyIntent(t, e.stage !== "battle"), o = [
        t.poison ? "毒 " + t.poison : "",
        t.weak ? "脱力 " + t.weak : "",
        t.sealed ? "封印" : "",
        t.str ? "力＋" + t.str : "",
        t.phase === 2 ? "第二形態" : "",
    ]
        .filter(Boolean)
        .join("　");
    return l("target:" + t.id, `<div class="intent">${m(r.damage ? "sword" : "shield")} ${intentPreview(t, e.stage !== "battle")}</div><div class="portrait">${re(s.art, !0)}<h3>${playerText(s.name)}</h3></div>
 <div class="bar"><span style="width:${(100 * t.hp) / t.max}%"></span><b>${t.hp} / ${t.max}</b></div>
 <div class="statuses">${m("shield")} ${t.block}　${o || "詳細"}</div>`, "enemy " + (n === t.id ? "target" : ""));
}
function battleView(e, t, n) {
    let s = e.combat, r = s.enemies.filter((d) => d.hp), o = r.find((d) => d.id === t) || r[0], a = n && s.hand.includes(n) ? ownedCard(e, n) : null, i = a ? forecast(e, a, o) : null, c = a ? cardStats(a) : null, f = s.buffs.map((d) => pt(d.tag) + (d.effectOnly ? " 待機" : " −" + d.amount));
    (s.once.B002 && f.push("限界突破＋" + s.once.B002),
        s.sharp && f.push("剣舞＋" + s.sharp),
        s.wind.length && f.push("風迅＋" + s.wind[0]),
        s.turnOnce.C013 && f.push("整流"),
        s.turnOnce.C023 && f.push("深潮連環"));
    let u = c && i
        ? `<div><b>${c.name}　</b>${c.kind === "attack" ? "威力 " + i.total + (i.hits.length > 1 ? "（" + i.hits.join("＋") + "）" : "") + "　" : ""}${cardEffect(c)}
 <span class="aqua">　元 ${c.originalCost} ／ 恒常 ${i.permanent} ／ 実 ${i.cost}　${i.causes.join("、")}　${forecastText(e, a, o)}</span></div>`
        : `<div>${s.recent.length ? "◇ " + s.recent.map(pt).join("・") : J(s.log[0] || "")}<br><span>${r.length > 1 ? "攻撃対象を選択　／　" : "敵をタップして詳細　／　"}${g.settings.quick ? "タップで使用 ・ 長押しで詳細" : "手札を選んで使用"}</span></div>`;
    return `<section class="battlefield">
 <div class="battleTop"><div>ターン <b>${s.turn}</b>　${e.prize ? "模擬戦" : e.stage === "elite" ? "強敵戦" : e.stage === "boss" ? "ボス戦" : Y[e.stage][0]}</div>
 <div>${e.rig ? l("gear", tt[s.stance] + "・三環式", "link") : ""}${l("log", m("feather") + "ログ", "link")}${Ue("help", "help", "戦闘の遊び方")}</div></div>
 <div class="enemies">${r.map((d) => enemyView(e, d, o.id)).join("")}</div>
 <div class="player">
 <div class="vitals"><strong>${m("energy")}${s.energy}<small> / ${s.depth ? 4 : 3}</small></strong><b>${m("shield")}${s.block}</b>
 ${s.poison ? "<em>毒 " + s.poison + "</em>" : ""}${s.weak ? "<em>脱力 " + s.weak + "</em>" : ""}</div>
 <span>使用 ${s.played}枚　攻撃札 ${s.attacks}枚　攻撃回数 ${s.plannedHitsTurn || 0}　HP命中 ${s.landedHitsTurn || 0}　0気力 ${s.zeros}枚</span></div>
 ${f.length ? l("log", f.join("　"), "buffs") : ""}
 ${battleTools(e)}<div class="hand" id="hand">${s.hand
        .map((d) => {
        let v = ownedCard(e, d), y = forecast(e, v, o);
        if (y.condition?.target && r.length > 1 && r.some(enemy => forecast(e, v, enemy).condition?.met !== y.condition.met))
            y.condition = { ...y.condition, mixed: true };
        const guardPreview = forecastGuard(e, v, o, y);
        return '<div class="handItem">' + cardButton(cardStats(v), "select:" + d, (d === n ? "chosen " : "") + (y.cost > s.energy || (y.xCost && !s.energy) ? "tired" : ""), { ...y, guardPreview }) + '<button type="button" class="handInspect" data-a="inspectHand:' + d + '" aria-label="' + J(cardStats(v).name) + 'の効果の内訳を見る">効果の内訳</button></div>';
    })
        .join("") || "<p>手札なし</p>"}</div>
 <div class="piles">${l("zone:pile", "山札 " + s.pile.length, "link")}<span>手札 ${s.hand.length}<span class="hint" hidden> ↔</span></span>${l("zone:discard", "捨て札 " + s.discard.length, "link")}${l("zone:out", "除外 " + s.out.length, "link")}</div>
 <div class="command">${g.settings.quick && a ? "<div><b>" + c.name + "　攻撃する敵をタップ</b></div>" : u}<div class="actions">
 ${g.settings.quick ? (a ? l("cancelAim", "対象選択をやめる") : l("settings", "操作設定")) : l("play", i ? (s.energy >= i.cost && !(i.xCost && !s.energy) ? (c.kind === "attack" ? "攻撃する" : "使用する") + "　" + m("energy") + i.cost : "気力不足") : "使用する", "primary", !i || s.energy < i.cost || (i.xCost && !s.energy))}
 ${l("end", "ターン終了", "end")}</div></div>
 </section>`;
}
function rewardView(e, t) {
    let n = k[t], s = e.prize, r = $[s.enemy], o = s.kind === "boss" || s.kind === "boss5", a = E[s.relic], relicPending = !!s.relicChoices?.length && !s.relicPicked, fixedPending = !!s.eliteFixed && !s.eliteFixedDone, rewardPending = relicPending || fixedPending;
    return `<div class="content loot">
 ${vt("勝利", o ? playerText(r.name) + "を撃破" : s.kind === "elite" ? "強敵を撃破" : "戦利品")}
 <div class="payout"><small>獲得済み</small>${e.receipt.map((i) => receiptDetails(i)).join("")}</div>
 ${a ? `<div class="drop">${m("gem")} <b>遺物　${a.name}</b>　自動装備<p>${relicSummary(a.id)}</p>${detailLink(a.id, "遺物の詳細")}</div>` : ""}
 ${fixedPending ? '<div class="divider">強敵固有カード</div><div class="referenceRow"><b>' + J(k[s.eliteFixed].name) + '</b><p>' + J(statText(k[s.eliteFixed])) + '</p>' + detailLink(s.eliteFixed, "カードの詳細") + l("eliteFixed:take", "固有カードを得る", "full", e.deck.length >= 100) + l("eliteFixed:skip", "固有カードを見送る", "full") + '</div>' : ''}
 ${relicPending ? '<div class="divider">遺物を1個選ぶ</div><div class="referenceList">' + s.relicChoices.map(id => '<div class="referenceRow">遺物　<b>' + J(E[id].name) + '</b><p>' + J(relicSummary(id)) + '</p>' + detailLink(id, "遺物の詳細") + l("takeRelic:" + id, "この遺物を選ぶ", "full") + '</div>').join("") + '</div>' : ''}
 <div class="divider">${o ? (s.selected ? "カードを最大2枚選ぶ（" + s.selected.length + " / 2）" : "主の技を1つ継ぐ") : "カードを1枚選ぶ"}</div>
 <section class="rewards">${e.reward.map((i) => `<div class="rewardOption">${cardButton(k[i], "pick:" + i, i === t ? "chosen" : "", undefined, rewardPending || !!s.selected?.includes(i))}${s.selected?.includes(i) ? "<small>取得済み</small>" : ""}${detailLink(i, "カードの詳細")}</div>`).join("")}</section>
 <div class="explain">${n ? "<b>" + n.name + "</b>　" + Ot[n.rarity] + "　" + statText(n) + "<br>" + l("info:" + n.id, "育成と合成を見る", "link") : o ? (s.kind === "boss5" ? "第5地域のボス報酬。" : Z[contentRegion(e)].ability) : "選んだカードの効果と育成先を確認できます。"}</div>
 <div class="row">${l("skip", "見送る", "", rewardPending)}${e.relics.includes("R003") && !o && s.kind !== "legacy" ? l("roll", "引き直す", "", e.rerolled) : ""}${l("claim", "デッキに加える", "primary", !n || rewardPending)}</div></div>`;
}
function receiptDetails(text) {
    if (text.startsWith("カード ")) {
        const card = Object.values(k).find(item => item.name === text.slice(4));
        if (card)
            return '<span class="receiptItem"><b>' + J(text) + '</b><small>カード</small>' + detailLink(card.id, "カードの詳細") + '</span>';
    }
    if (text.startsWith("遺物 ")) {
        const relic = Object.values(E).find(item => item.name === text.slice(3));
        if (relic)
            return '<span class="receiptItem"><b>' + J(text) + '</b><small>遺物</small>' + detailLink(relic.id, "遺物の詳細") + '</span>';
    }
    const id = Object.keys(j).find(key => text.startsWith(j[key] + " ×"));
    return id ? '<span class="receiptItem"><b>' + J(text) + '</b><small>' + materialKind(id) + '</small>' + detailLink(id, "素材の詳細") + '</span>' : '<b>' + J(text) + '</b>';
}
function acquiredDetails(run) {
    const notice = run.notice || "";
    if (!notice)
        return "";
    const cards = [...new Set(run.deck.map(c => c.id))].filter(id => notice.includes(k[id].name));
    const relics = run.relics.filter(id => notice.includes(E[id].name));
    const materials = Object.keys(j).filter(id => notice.includes(j[id]) && Re(run, id) > 0);
    return [...cards.map(id => detailLink(id, "カード「" + k[id].name + "」の詳細")), ...relics.map(id => detailLink(id, "遺物「" + E[id].name + "」の詳細")), ...materials.map(id => detailLink(id, "素材「" + j[id] + "」の詳細"))].join("");
}
function resultView(e) {
    let t = e.stage === "win";
    return `<div class="content result">${Bt}${vt(t ? "VICTORY" : "DEFEAT", t ? "深淵の王冠を手にした" : "深淵に沈んだ", t ? "最後の鐘が鳴り、海の底に朝が訪れた。" : "波が記憶をさらう。次の潮を待とう。")}
 <div class="box"><h3>${J(e.name)}　／　${modeName(e)}　／　${Ne[e.difficulty]}</h3><div class="stats">${[
        ["到達階", e.floor],
        ["戦闘", e.battles],
        ["撃破", e.kills],
        ["総ダメージ", e.damage],
        ["使用枚数", e.played],
        ["時間", kt(e.seconds)],
    ]
        .map(([n, s]) => "<div>" + n + "<b>" + s + "</b></div>")
        .join("")}</div>
 <p>戦闘記録<br>${metricsText(metricsFor(e))}</p>
 <div class="row">${l("deck", "デッキ " + e.deck.length)}${l("relics", "遺物 " + e.relics.length)}</div><p>SEED　${e.seed}</p>${l("resultText", "結果をテキストで共有", "full")}</div>
 ${t ? l("vaultSaveWin", "完成デッキを保管庫に保存", "full") + l("practice", "完成デッキで深淵王と模擬戦", "full") : ""}<div class="row">${l("home", "タイトル")}${l("new", "再挑戦", "primary")}</div></div>`;
}
function roomView(e) {
    let t = e.stage, [n, s, r] = Y[t], o = De[e.event], a = "";
    if (t === "shop")
        a = `<div class="minerals">${e.oreShop.map((i) => '<div class="itemOption">' + l("purchase:" + i, j[i] + " ×" + shopMaterialQuantity(e) + "　" + ee(i, e) + "G", "", e.sold.includes(i) || e.gold < ee(i, e)) + '<small>' + materialKind(i) + '</small>' + detailLink(i, "素材の詳細") + '</div>').join("")}</div><div class="shopItems">${[
            ...e.goods,
            ...e.wares,
        ]
            .map((i) => {
            let c = k[i], f = E[i], u = e.sold.includes(i);
            return '<div class="itemOption">' + l("purchase:" + i, (c ? cardArt(c) : m("gem")) +
                `<div><b>${c ? "カード" : "遺物"}　${c?.name || f.name}</b><p>${c ? statText(c) : relicSummary(i)}</p></div><em>${u ? "売切" : ee(i, e) + " G"}</em>`, "entry", u || ee(i, e) > e.gold) + detailLink(i, c ? "カードの詳細" : "遺物の詳細") + '</div>';
        })
            .join("")}</div><div class="row">${["heal", "up", "remove"].map((i, c) => l(i === "heal" ? "purchase:heal" : "smith:" + i, ["回復25", "強化", "削除"][c] + " " + ee(i, e) + "G", "", e.sold.includes(i) || e.gold < ee(i, e) || (i === "heal" && e.hp === e.max))).join("")}</div>`;
    else if (t === "chest") {
        let i = E[e.wares[0]], c = k[e.goods[1]];
        a = `<p>どれを選んでも、選択後に抽選される地域の強化用素材を2個手に入る。</p>${i ? l("choose:0", m("gem") + "遺物　" + i.name + "<p>" + relicSummary(i.id) + "</p>") + detailLink(i.id, "遺物の詳細") : ""}
  ${l("choose:1", m("gold") + "金貨 30 G")}${l("choose:2", m("deck") + "カード　" + c.name + "<p>" + statText(c) + "</p>")}${detailLink(c.id, "カードの詳細")}`;
    }
    else
        t === "event" && e.event === 3
            ? (a = `<p>最大HPを8払い、カード「王剣」と遺物「炉王剣冠」を各1個入手。剣を残すと強化用素材「鉄鉱片」2個を入手。</p>${detailLink("C004", "王剣の詳細")}${detailLink("R011", "炉王剣冠の詳細")}${detailLink("iron", "鉄鉱片の詳細")}${l("tomb", o[2], "primary", e.max <= 8 || e.deck.some((i) => i.id === "C004"))}${l("choose:1", o[3])}`)
            : t === "event"
                ? (a =
                    l("choose:0", o[2] + (e.event === 0 ? "　" + (E[e.wares[0]]?.name || "") : ""), "", e.event === 0 && (e.hp <= 8 || !e.wares.length)) + (e.event === 0 && e.wares[0] ? '<p>遺物　' + E[e.wares[0]].name + '　' + relicSummary(e.wares[0]) + '</p>' + detailLink(e.wares[0], "遺物の詳細") : '') + l("choose:1", o[3] + (e.event === 2 ? "　カード「" + k[e.goods[1]].name + "」" : "")) + (e.event === 2 ? '<p>カード　' + statText(k[e.goods[1]]) + '</p>' + detailLink(e.goods[1], "カードの詳細") : ''))
                : (a =
                    (t === "rest" ? l("choose:0", "休む　HP＋" + Math.ceil(e.max * 0.35), "", e.hp === e.max) : "") +
                        l("smith:up", "通常強化　残り" + e.points + "回", "", !e.points) +
                        (t === "forge"
                            ? l("synthesis", m("gem") + "素材合成　" + (e.synthesisLeft == null ? "無制限" : "残り" + e.synthesisLeft + "回"), "primary", e.synthesisLeft === 0) +
                                (e.rushPrep ? "" : l("trade", "素材を交換　2個で1個")) +
                                (!e.rushPrep && e.materials.refined
                                    ? l("refine", "精錬された王冠片を1個消費　残り＋1（上限2）", "", e.points >= 2)
                                    : "")
                            : "") +
                        (t === "forge" && !e.rushPrep ? l("smith:remove", "カードを削除　1回分消費", "", !e.points) : ""));
    return `<div class="content room ${t}">${vt(t === "event" ? (e.event === 3 ? "固有イベント" : "ランダムイベント") : Y[t][0], t === "event" ? o[0] : e.rushPrep ? "次戦の準備" : e.afterglow ? "最後の鍛造" : n, t === "event" ? o[1] : e.rushPrep ? "HP " + e.hp + "/" + e.max + "。回復適用済み。通常強化と素材合成はそれぞれ利用できます。" : e.afterglow ? "深淵王を倒した。最後の戦利品を鍛えて、完成したデッキを記録に残そう。" : s)}
 ${t === "shop" ? "" : re(t === "event" && e.event === 3 ? 4 : r)}
 <div class="box">${a}</div>${t === "forge" ? stockButton(e) : ""}${e.afterglow ? l("conclude", "踏破を記録する", "primary full") : ["forge", "rest", "shop"].includes(t) ? l("choose:-1", "先へ進む　" + m("next"), "link") : ""}</div>`;
}
function relicRows(e, t, n) {
    return (e
        .map((s) => {
        let r = E[s], o = t?.combat;
        return `<div class="entry relic">${m("gem")}<div><b>遺物　${r.name}</b> <small>${Jt[r.scope]} ・ ${acquisitionFor(s).label} ${n?.includes(s) ? "・取得済" : ""}${o ? "・発動 " + (o.procs[s] || 0) + "回" : ""}</small><p>${r.text}</p>${detailLink(s, "遺物の詳細")}</div></div>`;
    })
        .join("") || "<p>遺物をまだ持っていません。</p>");
}
var Es = `<h3>探索</h3><p>短縮攻略は4地域・全20階、通常攻略は全40階。通常攻略の第5・第6地域は既存データを使用した試作。戦闘で金貨とカードを集め、宝箱や強敵から遺物を獲得しよう。第2地域の最初の階の「炉都王の墓」で王剣を選べる。</p>
 <h3>戦闘</h3><p>敵の上に次の行動を表示。敵をタップして対象を選び、手札を選んで「攻撃する」か「使用する」を押す。手札が多いときは横にスワイプ。不要なカードは使わなくてよい。</p>
 <p>ターン終了で残りの手札を捨て、敵が行動する。次のターンは防壁が消え、気力3と手札5枚で始まる。山札が尽きると捨て札を混ぜる。HPが0になれば敗北。</p>
 <h3>操作設定</h3><p>手札の長押し・右クリック・Iキーで詳細。クイック使用ではタップで即時使用。1手戻すと同じターンの直前の行動だけを取り消せます。勝利・ターン終了・ロード後は戻せません。</p><h3>用語</h3><p>気力はカードを使うための値。左上の数値が実コスト。緑は軽減中。次の攻撃カードのコスト軽減は、該当する攻撃を使うまで持ち越す。</p>
 <p>防壁は攻撃を防ぐ値。先にダメージを吸収。正の防壁を攻撃で0にすると破壊。敵の防壁は敵の行動直前に消える。</p>
 <p>毒は敵行動の直前に敵へ、直後に自分へ、防壁を無視してダメージを与え、1減る。脱力は攻撃力を25%下げ、行動後に1減る。力は各段を強化。除外札は戦闘終了まで戻らない。</p>
 <p>3枚目はそのターンの全カードで数える。「使用済み」は現在の1枚を含まない。遺物の「最初」は特記がなければ戦闘ごと。</p>
 <h3>鍛造と記録</h3><p>1回の強化で通常から＋、または＋からEXへ進む。通常の鍛造では強化か削除を1回選べる。精錬された王冠片で回数を補充できる。素材合成は別枠。合成を先にしても効果は残る。王剣だけは3段階で複合鍛造できる。素材と入手先は図鑑で確認。最後の鍛造は2回。セーブ管理からコードやファイルを書き出せる。</p>`, Os = [
    [
        "深淵の王冠を求めて",
        "行き先を1つ選んで深く潜ろう。戦闘でカードを集め、休息や鍛造でデッキを整える。最初は戦闘がおすすめ。",
        9,
    ],
    [
        "予告を見て、身を守る",
        "敵の上に次の行動が表示される。攻撃が来るときは「防御」で防壁を張ろう。次のターンが始まると防壁は消える。",
        1,
    ],
    [
        "カードを育てる",
        "確認ありではカードを選んで使用。クイックではタップで即時使用。探索は金貨を得てカードを引く。通常の鍛造では強化を1回行える。2段階強化するとEX。素材合成は別枠。",
        2,
    ],
];
function stockButton(e) {
    return l("stock", m("gem") +
        "素材 " +
        Object.values(e.materials).reduce((t, n) => t + n, 0) +
        "　" +
        m("crown") +
        " 王冠片 " +
        e.crowns +
        " ／ 累計 " +
        e.totalCrowns, "stock");
}
function recipeCost(e, t) {
    return `<div class="oreLine"><b>${e.name}</b>　${e.gold} G<p>${j[e.ore]} ×${e.qty}${t ? "（所持" + Re(t, e.ore) + "）" : ""}${e.crowns ? " ・ 王冠片 ×1" : ""}</p>${detailLink(e.ore, "素材の詳細")}${e.crowns ? detailLink("crown", "王冠片の詳細") : ""}<p>${e.previous ? V[e.previous].name + "済み・" : ""}${["全段階", "＋以上", "EX限定"][e.level]}　${playerText(e.effect)}</p></div>`;
}
function recipesView(e) {
    return (`<p>素材合成　${e.synthesisLeft == null ? "無制限" : "残り" + e.synthesisLeft + "回"}。通常強化とは別枠です。同名カードは番号で区別。現在 ${e.gold} G ／ 王冠片 ${e.crowns}個</p>` +
        e.deck
            .slice()
            .sort((t, n) => Number(!!nextRecipe(n) && canCraft(e, n, nextRecipe(n))) -
            Number(!!nextRecipe(t) && canCraft(e, t, nextRecipe(t))))
            .map((t) => {
            let n = nextRecipe(t), s = cardStats(t);
            return '<div class="itemOption">' + l("craft:" + t.uid, cardArt(s) +
                `<div><b>${s.name}　＃${t.uid}</b>${n ? `<p>${n.name} ・ ${j[n.ore]} ${Re(e, n.ore)}/${n.qty} ・ ${n.gold} G</p><small class="${canCraft(e, t, n) ? "aqua" : ""}">${canCraft(e, t, n) ? "合成可能" : "必要条件を見る"}</small>` : "<p>合成済み</p>"}</div>`, "entry", !n || e.synthesisLeft === 0) + l("contextOwned:" + t.uid, "カードの詳細", "link detailLink") + (n ? detailLink(n.ore, "素材の詳細") : "") + '</div>';
        })
            .join(""));
}
function comparePair(e, t) {
    return [e, t]
        .map((n, s) => `<div class="tier ${s ? "current" : ""}"><small>${s ? "変更後" : "現在"}</small><div><b>${cardStats(n).name}</b><p>${statText(cardStats(n))}</p></div></div>`)
        .join("");
}
function tradeView(e, t = "") {
    return ("<p>" +
        (t
            ? j[t] + "を2個消費。受け取る素材を選択。"
            : "手放す素材を選んでください。基本素材2個を別の基本素材1個に交換します。") +
        '</p><div class="minerals">' +
        ht
            .filter((n) => n !== t)
            .map((n) => '<div class="itemOption">' + l(t ? "convert:" + t + ":" + n : "trade:" + n, j[n] + " ×" + Re(e, n), "", !t && Re(e, n) < 2) + detailLink(n, "詳細") + '</div>')
            .join("") +
        "</div>");
}
var fe, Ye = 0, $t, Xt = !1;
function setAudio(e, t) {
    (($t = e), (Xt = t));
}
function le(e, t, n, s = 0, r = "sine") {
    if (!fe || Xt || !n || document.hidden)
        return;
    let o = fe.currentTime + s, a = fe.createOscillator(), i = fe.createGain();
    ((a.frequency.value = e),
        (a.type = r),
        i.gain.setValueAtTime(1e-4, o),
        i.gain.exponentialRampToValueAtTime(Math.max(2e-4, n), o + Math.min(0.12, t / 8)),
        i.gain.exponentialRampToValueAtTime(1e-4, o + t),
        a.connect(i).connect(fe.destination),
        a.start(o),
        a.stop(o + t + 0.02));
}
function musicStep() {
    if (!fe || Xt || !$t.music || document.hidden)
        return;
    let e = [0, 7, 12, 15, 10, 7, 3, 10, 5, 12, 15, 19, 8, 15, 10, 7], t = [0, -9, -7, -4][Math.floor(Ye / 4) % 4], n = 130.81, s = $t.music * 65e-5;
    (Ye % 4 === 0 && (le(n * 2 ** (t / 12), 4, s * 1.6), le(n * 2 ** ((t + 7) / 12), 3.8, s)),
        le(n * 2 ** (e[Ye % 16] / 12), 2.9, s, 0, "triangle"),
        Ye % 3 === 0 && le(n * 2 ** (e[(Ye + 2) % 16] / 12) * 2, 2.7, s * 0.32, 0.32),
        Ye++);
}
function playEffect(e = "click") {
    try {
        (fe || ((fe = new AudioContext()), setInterval(musicStep, 830), musicStep()),
            fe.state === "suspended" && fe.resume());
        let t = $t.sfx * 0.001;
        e === "hit"
            ? (le(95, 0.26, t * 2, 0, "triangle"), le(174, 0.13, t, 0.03, "sawtooth"))
            : e === "loot"
                ? [392, 494, 587, 784].forEach((n, s) => le(n, 0.8, t, s * 0.09))
                : e === "guard"
                    ? (le(523, 0.45, t), le(784, 0.32, t * 0.65, 0.04))
                    : le(661, 0.16, t * 0.6);
    }
    catch { }
}
const recipes = Object.values(V);
const cardIds = Object.keys(k);
const formKey = (c) => [c.id, c.upgradeLevel, c.forgeId || "-"].join(".");
function family(id) {
    const forms = [];
    for (const stage of [0, 1, 2]) {
        forms.push(makeCard(id, 0, stage));
        for (const f of recipes)
            if (f.card === id && f.level <= stage)
                forms.push(makeCard(id, 0, stage, f.id));
    }
    return forms;
}
const formList = cardIds.flatMap(family);
const validForms = new Set(formList.map(formKey));
function rememberForms(state) {
    if (state.run)
        state.forms = [...new Set([...state.forms, ...state.run.deck.map(formKey)])];
}
const effectGroups = {
    攻撃: [1, 5, 6, 8, 9, 11, 13, 14, 18, 22, 31, 35, 36, 37, 38, 39, 41],
    防壁: [6, 24, 26, 29, 32, 36, 38, 39, 41, 42],
    ドロー: [4, 7, 15, 16, 17, 19, 25, 30, 32, 33, 34, 37, 38, 40, 42],
    コスト軽減: [2, 9, 12, 37, 40],
    "気力回復・増加": [7, 9, 18, 20, 31],
    "HP・回復": [4, 7, 10, 25, 27, 30, 42],
    探索: [3],
    "軽減・気力0で発動": [13, 15, 18, 20, 24, 32, 34, 35, 36, 38],
};
const sourceNames = {
    common: "一般",
    pack: "パック抽選",
    firstwaveCommon: "恒常（第1弾）",
    zone: "地域限定",
    initial: "初期デッキ",
    elite: "強敵",
    boss: "ボス",
    event: "固有イベント",
};
const usesFor = (id) => recipes.filter((v) => v.ore === id || (id === "crown" && v.crowns > 0));
const normalizeText = (s) => s.normalize("NFKC").toLocaleLowerCase("ja").replace(/\s/g, "");
function newFilter() {
    return {
        query: "",
        kind: Object.keys(Et),
        rarity: "",
        cost: "",
        stage: "",
        special: "",
        source: "",
        seen: "",
        tag: "",
        stock: "",
        sort: "no",
        desc: false,
        all: false,
        open: false,
        offset: 0,
    };
}
const filters = {
    card: newFilter(),
    deck: newFilter(),
    ore: newFilter(),
    relic: newFilter(),
};
const nameSort = new Intl.Collator("ja", { numeric: true });
function catalog(cat, filter, state) {
    const run = state.run;
    const cards = cat === "card" || cat === "deck";
    const grouped = cat === "card" && !filter.all;
    const query = normalizeText(filter.query);
    const rows = [];
    const pool = cat === "deck" ? run?.deck || [] : cards ? formList : cat === "ore" ? Object.keys(j) : $e;
    const byId = new Set();
    for (const item of pool) {
        const id = cards ? item.id : item;
        const data = cards ? cardStats(item) : cat === "ore" ? jn[id] : E[id];
        const { name, rarity } = data, kind = "kind" in data ? data.kind : "";
        const cost = "cost" in data ? Math.max(0, data.cost - item.perm) : 0;
        const stage = cards ? item.upgradeLevel : 0;
        const stock = cat === "ore" && run ? Re(run, id) : 0;
        const special = cards && !!item.forgeId;
        const source = data.acquisition;
        const sources = cat === "ore" && ht.includes(id)
            ? [
                "trade",
                ...($.some((enemy) => enemy.drops.includes(id)) ? ["combat"] : []),
                ...(Se.some((zone) => zone.includes(id)) ? ["supply"] : []),
                ...(pe.some((enemy) => enemy.ore === id) ? ["elite"] : []),
                ...(id === "iron" ? ["event", "explore"] : []),
            ]
            : [source];
        const tags = cat === "ore"
            ? [
                ...(usesFor(id).length ? ["素材合成"] : []),
                ...(ht.includes(id) ? ["交換"] : []),
                ...(id === "refined" ? ["回数補充"] : []),
            ]
            : cat === "relic"
                ? Object.keys(effectGroups).filter((x) => effectGroups[x].includes(+id.slice(1)))
                : [];
        const familyOnly = grouped && !filter.stage && !filter.special;
        const seen = cards && !familyOnly ? state.forms.includes(formKey(item)) : state.seen.includes(id);
        if ((filter.seen && (filter.seen === "yes") !== seen) ||
            (filter.source && !sources.includes(filter.source)) ||
            (filter.rarity && rarity !== filter.rarity))
            continue;
        if (cards &&
            (!filter.kind.includes(kind) ||
                (filter.stage && String(stage) !== filter.stage) ||
                (filter.special && (filter.special === "yes") !== special)))
            continue;
        if ((filter.tag && !tags.includes(filter.tag)) ||
            (filter.stock && (filter.stock === "yes") !== stock > 0))
            continue;
        if (query &&
            !normalizeText(name).includes(query) &&
            !(cards && normalizeText(k[id].name).includes(query)))
            continue;
        // A family uses its normal cost unless a stage or synthesis is explicitly requested.
        const basis = familyOnly ? makeCard(id) : item;
        const shownCost = familyOnly ? k[id].cost : cost;
        if (filter.cost && (("xCost" in data && data.xCost) ? filter.cost !== "X" : String(shownCost) !== filter.cost))
            continue;
        if (grouped && byId.has(id))
            continue;
        byId.add(id);
        const no = cat === "deck"
            ? item.uid
            : cards
                ? cardIds.indexOf(id) + 1
                : cat === "ore"
                    ? Object.keys(j).indexOf(id) + 1
                    : +id.slice(1);
        const shown = familyOnly ? k[id] : data;
        rows.push({
            id,
            no,
            name: shown.name,
            data: shown,
            item: basis,
            match: item,
            seen,
            stage: familyOnly ? 0 : stage,
            stock,
            tags,
            source,
            cost: shownCost,
            kind: Object.keys(Et).indexOf(kind),
            rarity: Object.keys(Ot).indexOf(rarity),
            key: cards ? formKey(item) : id,
        });
    }
    rows.sort((a, b) => {
        const diff = typeof a[filter.sort] === "number"
            ? a[filter.sort] - b[filter.sort]
            : nameSort.compare(a[filter.sort], b[filter.sort]);
        return (filter.desc ? -1 : 1) * diff || a.no - b.no || a.key.localeCompare(b.key);
    });
    return { rows, total: grouped ? cardIds.length : pool.length };
}
// The simulation and both controls share the same hit, cost, and stance rules.
function willSwitch(run, card, auto) {
    const c = run.combat;
    return (auto &&
        run.rig &&
        card.id === "C004" &&
        card.forgeId === "resonance" &&
        c.stance === "main" &&
        !c.switched &&
        c.played === 2);
}
function forecast(run, card, enemy, settings = g.settings) {
    const c = run.combat;
    const stats = previewCard(run, card, enemy);
    const ready = willSwitch(run, card, settings.autoRing);
    const overlap = card.forgeId === "resonance" && (ready || (c.mainHeld && c.played === 2));
    const ratio = ready || c.stance === "break" ? 75 : 50;
    const breakHit = card.id === "C004" &&
        card.forgeId &&
        enemy.block > 0 &&
        stats.total >= enemy.block &&
        stats.total - enemy.block < enemy.hp
        ? Math.floor((enemy.block * ratio) / 100)
        : 0;
    return { ...stats, ready, overlap, ratio, breakHit };
}
// Simulate only on an isolated copy; report block credited to this defense card,
// excluding indirect relic block and never exposing the simulated draws.
function forecastGuard(run, card, enemy, prediction) {
    if (cardStats(card).kind !== "guard")
        return null;
    if (isInfiniteRun(run) && (run.combat.played >= infiniteSettings.maxCardsPerTurn || prediction.total > infiniteSettings.maxBattleValue || run.combat.block > infiniteSettings.maxBattleValue || run.damage > Number.MAX_SAFE_INTEGER - infiniteSettings.maxBattleValue))
        return null;
    const copy = structuredClone(run), combat = copy.combat;
    const before = combat.fromCards[card.uid] || 0;
    combat.energy = Math.max(combat.energy, prediction.cost);
    if (!resolveCard(copy, card.uid, enemy.id, g.settings.autoRing))
        return null;
    return Math.max(0, (combat.fromCards[card.uid] || 0) - before);
}
function forecastText(run, card, enemy) {
    const p = forecast(run, card, enemy);
    let parts = [];
    if (p.hits.length) {
        if (p.overlap)
            parts.push("主刃＋破壁" + (p.ready ? "（自動）" : ""));
        if (p.direct)
            parts.push("処刑人腕輪で直接0");
        if (card.id === "C004" && card.forgeId)
            parts.push("防壁全破壊時 " + p.ratio + "%追撃" + (p.breakHit ? "（＋" + p.breakHit + "）" : ""));
        if (p.cost <= run.combat.energy) {
            const sim = structuredClone(run);
            resolveCard(sim, card.uid, enemy.id, g.settings.autoRing);
            const next = sim.combat.enemies.find((o) => o.id === enemy.id);
            parts.push(enemyName(enemy) + " HP " + enemy.hp + " → " + next.hp);
        }
    }
    return parts.join("　");
}
function echoAvailable(run) {
    const c = run.combat;
    return run.rig && !c.echo && [...c.pile, ...c.discard].some((id) => ownedCard(run, id).id === "C004");
}
let previous = null, resolving = false;
function forgetAction() {
    previous = null;
}
function canUndo() {
    const run = te ?? g.run;
    return !!(g.settings.undo &&
        !resolving &&
        previous &&
        previous.active === run &&
        run?.combat &&
        run.combat.turn === previous.turn);
}
function commitAction(action, target = D) {
    const run = te ?? g.run;
    if (resolving || !run?.combat || !run.hp)
        return false;
    const c = run.combat;
    const snapshot = g.settings.undo && action.kind !== "end"
        ? {
            before: structuredClone(g),
            practice: te ? structuredClone(te) : null,
            active: run,
            turn: c.turn,
            target,
            revealed: false,
            label: "",
        }
        : null;
    resolving = true;
    try {
        let ok = false;
        if (action.kind === "mode")
            ok = switchStance(run, action.stance);
        if (action.kind === "echo")
            ok = callSword(run);
        if (action.kind === "card")
            ok = te
                ? resolveCard(run, action.uid, action.target, g.settings.autoRing)
                : resolveBattleAction(g, action.uid, action.target);
        if (action.kind === "end")
            ok = te ? resolveEnemyTurn(run) : resolveBattleAction(g);
        if (!ok)
            return false;
        if (!te)
            recordCollection(g);
        if (!snapshot || !run.combat || !run.hp || !c.enemies.some((x) => x.hp) || c.turn !== snapshot.turn)
            forgetAction();
        else {
            const old = snapshot.practice ?? snapshot.before.run;
            snapshot.revealed =
                action.kind === "card" && (run.rng !== old.rng || c.hand.length > old.combat.hand.length - 1);
            snapshot.label =
                action.kind === "card"
                    ? cardStats(ownedCard(run, action.uid)).name
                    : action.kind === "echo"
                        ? "呼応"
                        : "三環式の切替";
            previous = snapshot;
        }
        return true;
    }
    finally {
        resolving = false;
    }
}
function undoAction(hide = false) {
    if (!canUndo())
        return false;
    const snap = previous;
    const settings = g.settings, elapsed = g.run?.seconds;
    forgetAction();
    g = snap.before;
    te = activeInfinite ? g.infinite?.run : snap.practice;
    if (g.run && elapsed !== undefined)
        g.run.seconds = elapsed;
    g.settings = settings;
    if (hide)
        settings.warn = false;
    D = snap.target;
    _ = -1;
    Vs = 0;
    clearTimeout(As);
    X("toast").className = "";
    syncView();
    return true;
}
function requestUndo() {
    if (!canUndo())
        return;
    if (previous.revealed && g.settings.warn) {
        openPanel("1手巻き戻す", `<p>「${previous.label}」で新しいカードや情報が見えました。先の情報を知った状態で行動を選び直しますか？</p><label><input type="checkbox" id="skipWarning"> 今後この注意を表示しない</label>` +
            Je(l("close", "キャンセル") + l("confirmUndo", "巻き戻す", "primary")));
    }
    else
        undoAction();
}
const signature = "AC4.";
function checksum(bytes) {
    let h = 2166136261;
    for (const byte of bytes)
        h = Math.imul(h ^ byte, 16777619);
    return (h >>> 0).toString(16).padStart(8, "0");
}
function codeFor(save) {
    if (!validateSave(save))
        throw Error("保存内容を確認できません");
    const bytes = new TextEncoder().encode(JSON.stringify(save));
    let text = "";
    for (let i = 0; i < bytes.length; i += 8192)
        text += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return signature + checksum(bytes) + "." + btoa(text);
}
function decodeSave(raw) {
    if (raw.length > 3000000)
        throw Error("サイズ超過");
    const value = raw.trim();
    if (value.startsWith("{"))
        return parseSaveJSON(value);
    const code = value.replace(/\s/g, "");
    if (!/^AC4\.[0-9a-f]{8}\.[a-zA-Z0-9+/]+={0,2}$/.test(code))
        throw Error("形式が不正です");
    const [, hash, data] = code.split(".");
    const bytes = Uint8Array.from(atob(data), (x) => x.charCodeAt(0));
    if (hash !== checksum(bytes) || bytes.length > 2000000)
        throw Error("不完全なコードです");
    return parseSaveJSON(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
}
let memoryBackup = null;
function savePanel() {
    me = null;
    openPanel("セーブ管理", `<div class="saveTools"><p>${Oe ? "自動保存が使えません。閉じる前にコードかファイルを保管してください。" : "冒険・図鑑・記録・設定をまとめて移せます。読み込み後は直前の手に戻せません。"}</p>
 <h3>セーブコードを書き出す</h3>
 <textarea id="codeOut" readonly spellcheck="false" aria-label="セーブコード全文" rows="3"></textarea>
 ${Je(l("generate", "再生成") + l("copyCode", m("down") + "全コピー", "primary"))}
 <div role="status" id="copyNote"></div>
 <h3>セーブコードを読み込む</h3>
 <textarea id="codeIn" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="貼り付け用" placeholder="ここにコードを貼り付ける" rows="3"></textarea>
 ${l("checkCode", "内容を確認する", "full")}
 <p role="alert" class="warning" id="invalid"></p>
 <h3>ファイルで移す</h3>${Je(l("saveText", "コード保存 (.txt)") + l("export", "JSON保存"))}
 ${l("import", m("up") + "ファイルを読み込む (.txt / .json)", "full")}
 ${readBackup() ? l("restore", "上書き前のバックアップを見る", "full") : ""}
 <p>旧版のJSONでは、所持カードから確認できる形態のみ登録します。</p></div>`, "save");
    generateCode();
}
function generateCode() {
    updateClock();
    try {
        X("codeOut").value = codeFor(g);
        X("copyNote").textContent = "全文をコピーしてメモなどに保管してください。";
    }
    catch {
        X("copyNote").textContent = "コードを作成できません。JSONで書き出してください。";
    }
}
async function copyCode() {
    const box = X("codeOut"), note = X("copyNote");
    if (!box.value)
        return;
    box.focus();
    box.select();
    box.setSelectionRange(0, box.value.length);
    try {
        await navigator.clipboard.writeText(box.value);
        note.textContent = "セーブコードをコピーしました。";
    }
    catch {
        note.textContent =
            "自動コピーできませんでした。選択した全文を長押し、または Ctrl / ⌘ ＋ C でコピーしてください。";
    }
}
function checkSave(raw) {
    me = null;
    try {
        const next = decodeSave(raw), run = next.run;
        me = next;
        openPanel("読み込みの確認", `<div class="loadPreview">${run ? `<b>${J(run.name)}　${Ne[run.difficulty]}</b><p>第${run.floor}階　HP ${run.hp} / ${run.max}　${run.gold} G<br>デッキ ${run.deck.length}枚　${run.combat ? "戦闘中・第" + run.combat.turn + "ターン" : (Y[run.stage]?.[0] ?? { win: "踏破", loss: "敗北", map: "探索", loot: "戦利品" }[run.stage])}</p>` : "冒険なし"}<p>収集 ${next.forms.length}形態　踏破 ${next.wins}回</p></div>
  <p>図鑑・記録・設定も上書きします。現在のデータは1件バックアップします。${Oe ? "自動保存が使えない間は、この画面を開いている間だけ保持します。" : ""}</p>` +
            Je(l("save", "キャンセル") + l("load", "上書きして読み込む", "primary")), "preview");
    }
    catch {
        const msg = "形式が未対応か、データに不足や誤りがあります。全文を確認してください。";
        if (Nt === "save" && X("invalid"))
            X("invalid").textContent = msg;
        else
            openPanel("読み込めません", "<p>" + msg + "</p>" + l("save", "セーブ管理に戻る", "full"));
    }
}
function acceptSave() {
    if (!me || Nt !== "preview" || !validateSave(me))
        return;
    updateClock();
    const next = me;
    let temporary = false;
    try {
        const backup = ze
            ? localStorage.getItem(Ze) || localStorage.getItem(Gt) || JSON.stringify(g)
            : JSON.stringify(g);
        localStorage.setItem(Ze + ".backup", backup);
        localStorage.setItem(Ze, JSON.stringify(next));
        memoryBackup = null;
    }
    catch {
        if (!Oe) {
            me = null;
            openPanel("保存容量が不足しています", "<p>読み込みを中止しました。現在のデータはそのままです。</p>" + l("save", "セーブ管理", "full"));
            return;
        }
        memoryBackup = JSON.stringify(g);
        temporary = true;
    }
    g = next;
    me = null;
    ze = false;
    te = null;
    activeInfinite = false;
    nt = g.settings.muted;
    Ee = !g.run;
    qe = Date.now();
    _ = D = -1;
    ue = "";
    Vs = 0;
    forgetAction();
    closePanel();
    renderGame();
    toastMessage(temporary ? "読み込みました。閉じる前に書き出してください" : "データを読み込みました");
}
function downloadCode() {
    generateCode();
    if (!X("codeOut").value)
        return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([X("codeOut").value], { type: "text/plain;charset=utf-8" }));
    a.download = "AbyssalCrown-AC4.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
const originTypes = ["clear", "custom", "endless", "unknown"];
const validOriginInfo = ce({ author: st((v) => typeof v === "string" && v.length <= 80), mode: st(T(["short", "normal"])), difficulty: st(cn), floor: st(O(1, 1000000)), clearedAt: st((v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) });
function validDeckData(d) {
    if (!ce({
        format: T([1]), dataVersion: T(["2.2.0"]),
        cards: B(ce({ id: qt, upgradeLevel: O(0, 2), forgeId: T(["", ...Object.keys(V)]), perm: O(0, 3) }), 100, 5),
        relics: B(Vt, $e.length), maxHp: O(1, 500), baseEnergy: T([3]), baseDraw: T([5]),
        rig: q, mode: T(["short", "normal"]), difficulty: cn, seed: Is, explorer: T([""]),
        originType: st(T(originTypes)), originInfo: st(validOriginInfo), packs: st(validPackSelection)
    })(d))
        return false;
    return Me(d.relics) && d.cards.some(c => k[c.id].kind === "attack") &&
        d.cards.filter(c => c.id === "C004").length <= 1 &&
        d.rig === d.cards.some(c => c.forgeId === "resonance") &&
        d.cards.every(c => !c.forgeId || (V[c.forgeId].card === c.id && V[c.forgeId].level <= c.upgradeLevel));
}
function validVaultEntry(e) {
    return ce({ name: (s) => typeof s === "string" && s.trim().length > 0 && s.length <= 40,
        favorite: q, origin: T(["self", "shared", "sandbox", "infinite", "unknown"]), created: (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s),
        bestDepth: st(O(1, 1000000)), data: validDeckData })(e);
}
function snapshotDeck(run) {
    return { format: 1, dataVersion: "2.2.0", cards: run.deck.map(c => ({ id: c.id, upgradeLevel: c.upgradeLevel, forgeId: c.forgeId, perm: c.perm })),
        relics: run.relics.slice(), maxHp: run.max, baseEnergy: 3, baseDraw: 5, rig: run.rig,
        mode: modeOf(run), difficulty: run.difficulty, seed: run.seed, explorer: "", ...(run.packs ? { packs: run.packs.slice() } : {}) };
}
function runDeck(run, type) {
    const data = snapshotDeck(run);
    data.originType = type;
    if (type === "clear") {
        data.originInfo = { author: run.name && run.name.length <= 80 ? run.name : undefined, mode: modeOf(run), difficulty: run.difficulty, floor: run.floor };
        const matches = g.records.filter(r => r.win && r.name === run.name && r.seed === run.seed && modeOf(r) === modeOf(run) && r.difficulty === run.difficulty && r.floor === run.floor && r.battles === run.battles && r.damage === run.damage && r.played === run.played && r.seconds === run.seconds && JSON.stringify(r.deck) === JSON.stringify(run.deck.map(c => cardStats(c).name)) && JSON.stringify(r.relics) === JSON.stringify(run.relics));
        if (matches.length === 1 && /^\d{4}-\d{2}-\d{2}$/.test(matches[0].date))
            data.originInfo.clearedAt = matches[0].date;
    }
    return data;
}
function codeData(entry) {
    const data = structuredClone(entry.data);
    if (!data.originType) {
        if (entry.origin === "self") {
            data.originType = "clear";
            data.originInfo = { mode: data.mode, difficulty: data.difficulty };
        }
        else if (entry.origin === "sandbox")
            data.originType = "custom";
        else if (entry.origin === "infinite")
            data.originType = "endless";
        else
            data.originType = "unknown";
    }
    return data;
}
function deckCode(data) {
    if (!validDeckData(data))
        throw Error("デッキの内容を確認できません");
    const bytes = new TextEncoder().encode(JSON.stringify(data));
    let text = "";
    for (let i = 0; i < bytes.length; i += 8192)
        text += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return "ACD1." + checksum(bytes) + "." + btoa(text);
}
function decodeDeckCode(raw) {
    if (typeof raw !== "string" || raw.length > 100000)
        throw Error("コードが長すぎます");
    const code = raw.trim().replace(/\s/g, "");
    if (!/^ACD1\.[0-9a-f]{8}\.[a-zA-Z0-9+/]+={0,2}$/.test(code))
        throw Error("コード形式またはバージョンが対応していません");
    const [, hash, encoded] = code.split(".");
    let bytes;
    try {
        bytes = Uint8Array.from(atob(encoded), x => x.charCodeAt(0));
    }
    catch {
        throw Error("コードが壊れています");
    }
    if (bytes.length > 50000 || checksum(bytes) !== hash)
        throw Error("コードが途中で切れているか、壊れています");
    let data;
    try {
        data = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    }
    catch {
        throw Error("データを読み取れません");
    }
    // 由来情報だけが未知・不正でも、正当なビルドの読み込みを妨げない。
    if (data && typeof data === "object" && !Array.isArray(data)) {
        if (!originTypes.includes(data.originType))
            delete data.originType;
        if (data.originInfo !== undefined) {
            const raw = data.originInfo, info = {};
            if (raw && typeof raw === "object" && !Array.isArray(raw)) {
                if (typeof raw.author === "string" && raw.author.length <= 80)
                    info.author = raw.author;
                if (["short", "normal"].includes(raw.mode))
                    info.mode = raw.mode;
                if (cn(raw.difficulty))
                    info.difficulty = raw.difficulty;
                if (O(1, 1000000)(raw.floor))
                    info.floor = raw.floor;
                if (typeof raw.clearedAt === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.clearedAt))
                    info.clearedAt = raw.clearedAt;
            }
            if (Object.keys(info).length)
                data.originInfo = info;
            else
                delete data.originInfo;
        }
    }
    if (!validDeckData(data))
        throw Error("カード・強化・数値またはデータ版が対応していません");
    return data;
}
function addVault(data, name, origin) {
    if (!validDeckData(data) || !name.trim() || name.trim().length > 40 || g.vault.length >= 100)
        return false;
    g.vault.push({ name: name.trim(), favorite: false, origin, created: new Date().toISOString().slice(0, 10), data: structuredClone(data) });
    persist();
    return true;
}
const originLabel = { self: "攻略クリア", shared: "コード読み込み", sandbox: "自由構築", infinite: "無限深淵", unknown: "分類不明" };
const originTypeLabel = { clear: "攻略クリア", custom: "自由構築", endless: "無限深淵", unknown: "不明" };
let vaultFilter = "all", vaultSort = "new", vaultSearch = "", vaultFavoritesOnly = false, pendingDeck = null;
function originInfoView(data) {
    const info = data.originInfo || {};
    const parts = [info.author ? "作成者：" + J(info.author) : "", info.mode ? "攻略モード：" + modeName({ mode: info.mode }) : "", info.difficulty ? "難易度：" + Ne[info.difficulty] : "", info.floor ? "到達フロア：" + info.floor + "階" : "", info.clearedAt ? "クリア日：" + J(info.clearedAt) : ""].filter(Boolean);
    return '<p>元の構築方法：' + originTypeLabel[data.originType || "unknown"] + (parts.length ? '<br>' + parts.join('　') : '') + '</p>';
}
function vaultPanel() {
    const filtered = g.vault.map((entry, index) => ({ entry, index })).filter(x => (vaultFilter === "all" || x.entry.origin === vaultFilter) && (!vaultFavoritesOnly || x.entry.favorite) && x.entry.name.toLocaleLowerCase().includes(vaultSearch.toLocaleLowerCase()));
    if (vaultSort === "name")
        filtered.sort((a, b) => nameSort.compare(a.entry.name, b.entry.name));
    else if (vaultSort === "old")
        filtered.reverse();
    else
        filtered.sort((a, b) => b.index - a.index);
    openPanel("デッキ保管庫", '<p>完成デッキや共有コードを端末に保存します。セーブコードにも含まれます。最大100件。</p>' +
        '<label>名前検索<input id="vaultSearch" maxlength="40" value="' + J(vaultSearch) + '"></label>' +
        '<label>分類<select id="vaultFilter"><option value="all">すべて</option><option value="self">攻略クリア</option><option value="shared">コード読み込み</option><option value="sandbox">自由構築</option><option value="infinite">無限深淵</option><option value="unknown">分類不明</option></select></label>' +
        '<label><input id="vaultFavoritesOnly" type="checkbox" ' + (vaultFavoritesOnly ? 'checked' : '') + '> お気に入りのみ</label>' +
        '<label>並び順<select id="vaultSort"><option value="new">新しい順</option><option value="old">古い順</option><option value="name">名前順</option></select></label>' +
        l("vaultImport", "デッキコードを読み込む", "full") + l("sandboxNew", "自由構築", "full") +
        filtered.map(({ entry: x, index: i }) => l("vaultOpen:" + i, (x.favorite ? "★ " : "") + J(x.name) + "<small> " + originLabel[x.origin] + "・" + x.data.cards.length + "枚" + (x.bestDepth ? "・最高" + x.bestDepth + "階" : "") + "</small>", "entry full")).join("") +
        (filtered.length ? "" : "<p>該当するデッキはありません。</p>"), "vault");
    document.getElementById("vaultFilter").value = vaultFilter;
    document.getElementById("vaultSort").value = vaultSort;
}
function vaultDetail(i) {
    const x = g.vault[i];
    if (!x)
        return;
    const list = x.data.cards.map((c, index) => { const ref = makeCard(c.id, 1, c.upgradeLevel, c.forgeId); return '<div class="referenceRow">カード　' + J(cardStats(ref).name) + l('contextVaultCard:' + i + ':' + index, '詳細', 'link detailLink') + '</div>'; }).join("");
    openPanel(J(x.name), '<p>分類：' + originLabel[x.origin] + "<br>保管日：" + J(x.created) + "<br>選択パック：" + J(packNames(x.data.packs)) + "<br>最大HP " + x.data.maxHp + "　カード " + x.data.cards.length + "枚　遺物 " + x.data.relics.length + "個</p>" + originInfoView(codeData(x)) + (x.origin === "shared" ? "<p>由来はコードの提供情報であり、攻略の証明ではありません。</p>" : "") + "<h3>カード</h3>" + list + "<h3>遺物</h3>" + (x.data.relics.map(id => '<div class="referenceRow">遺物　' + J(E[id].name) + detailLink(id, "詳細") + '</div>').join("") || "<p>なし</p>") +
        l("vaultDuplicate:" + i, "このデッキを複製", "full") + l("sandboxEdit:" + i, "自由構築で編集して別保存", "full") + l("trialSetup:" + i, "試練の間で試す", "primary full") + l("infiniteAsk:" + i, "無限深淵へ（試作）", "full") + l("vaultCode:" + i, "デッキコードを出力", "full") + l("vaultFavorite:" + i, x.favorite ? "お気に入りを解除" : "お気に入りに追加", "full") +
        '<label>名前を変更<input id="vaultName" maxlength="40" value="' + J(x.name) + '"></label>' + l("vaultRename:" + i, "名前を保存", "full") +
        l("vaultDeleteAsk:" + i, "削除", "full") + l("vault", "保管庫に戻る", "full"), "vaultDetail");
}
function vaultCodePanel(i) {
    const x = g.vault[i];
    if (!x)
        return;
    openPanel("デッキコード", '<p>このコードはデッキだけを共有します。セーブコードとは別です。</p><textarea id="deckCodeOut" readonly rows="5" aria-label="デッキコード全文">' + deckCode(codeData(x)) + '</textarea>' + l("vaultCopy", "全文コピー", "primary full") + '<p id="vaultCopyNote"></p>' + l("vaultOpen:" + i, "戻る", "full"), "vaultCode");
}
async function copyDeckCode() {
    const box = document.getElementById("deckCodeOut");
    box.focus();
    box.select();
    box.setSelectionRange(0, box.value.length);
    try {
        await navigator.clipboard.writeText(box.value);
        document.getElementById("vaultCopyNote").textContent = "全文をコピーしました。";
    }
    catch {
        document.getElementById("vaultCopyNote").textContent = "選択した全文をコピーしてください。";
    }
}
function importDeckPanel() {
    pendingDeck = null;
    openPanel("デッキコードを読み込む", '<p>読み込む前に内容を確認できます。現在の冒険や図鑑は変わりません。</p><textarea id="deckCodeIn" rows="5" spellcheck="false" aria-label="デッキコード"></textarea><p id="deckCodeError" role="alert"></p>' + l("vaultCheck", "内容を確認", "primary full") + l("vault", "戻る", "full"), "vaultImport");
}
function previewDeckImport(raw) {
    try {
        pendingDeck = decodeDeckCode(raw);
        const d = pendingDeck;
        openPanel("読み込み内容を確認", '<p>分類：コード読み込み<br>選択パック：' + J(packNames(d.packs)) + '<br>最大HP ' + d.maxHp + "<br>カード " + d.cards.length + "枚・遺物 " + d.relics.length + "個</p>" + originInfoView(d) + "<p>由来はコードの提供情報であり、攻略の証明ではありません。</p>" + d.cards.map((c, index) => { const ref = makeCard(c.id, 1, c.upgradeLevel, c.forgeId); return '<div class="referenceRow">カード　' + J(cardStats(ref).name) + l('contextPreviewCard:' + index, '詳細', 'link detailLink') + '</div>'; }).join("") + "<h3>遺物</h3>" + (d.relics.map(id => '<div class="referenceRow">遺物　' + J(E[id].name) + detailLink(id, "詳細") + '</div>').join("") || "なし") + '<label>保存名<input id="vaultName" maxlength="40" value="共有デッキ"></label>' + l("vaultAccept", "保管庫に追加", "primary full") + l("vaultImport", "戻る", "full"), "vaultPreview");
    }
    catch (e) {
        pendingDeck = null;
        document.getElementById("deckCodeError").textContent = e instanceof Error ? e.message : "読み込めません";
    }
}
let lastTrial = null;
function trialSetup(i) {
    const entry = g.vault[i];
    if (!entry)
        return;
    const enemies = $.map((x, id) => '<option value="' + id + '">' + J(playerText(x.name)) + ((id >= 12 || id % 3 === 2) ? "（ボス）" : "") + '</option>').join("");
    openPanel("試練の間", '<p>「' + J(entry.name) + '」のコピーで模擬戦を行います。通常の冒険や記録には影響しません。</p>' +
        '<label>敵<select id="trialEnemy">' + enemies + '</select></label><label><input id="trialElite" type="checkbox"> 強敵扱い（特殊能力の封印が半減）</label>' +
        '<label>敵の最大HP<input id="trialHp" type="number" min="1" max="100000" value="300"></label>' +
        '<label>敵の初期防壁<input id="trialBlock" type="number" min="0" max="10000" value="0"></label>' +
        '<label>SEED<input id="trialSeed" type="number" min="1" max="4294967295" value="1"></label>' +
        l("trialStart:" + i, "模擬戦を始める", "primary full") + l("vaultOpen:" + i, "戻る", "full"), "trialSetup");
}
function startTrial(config) {
    if (!validDeckData(config.data) || !O(0, $.length - 1)(config.enemy) || !O(1, 100000)(config.hp) ||
        !O(0, 10000)(config.block) || !Is(config.seed))
        return false;
    lastTrial = structuredClone(config);
    const temp = freshSave();
    const run = startRun(temp, config.data.explorer || "試練", config.seed, config.data.difficulty, config.data.mode, config.data.packs);
    run.deck = config.data.cards.map((c, i) => ({ ...c, uid: i + 1, origin: "試練の間" }));
    run.serial = run.deck.length;
    run.relics = config.data.relics.slice();
    run.max = run.hp = config.data.maxHp;
    run.rig = config.data.rig;
    const special = provisionalBosses.find(x => x.id === config.enemy);
    run.mode = special ? "normal" : "short";
    run.floor = special ? special.floor : Math.floor(config.enemy / 3) * 5 + 1;
    run.stage = special || config.enemy % 3 === 2 ? "boss" : config.elite ? "elite" : "battle";
    openBattle(run);
    const foe = spawnEnemy(run, config.enemy % 3);
    foe.hp = foe.max = config.hp;
    foe.block = config.block;
    run.combat.enemies = [foe];
    run.trialHits = 0;
    te = run;
    Ee = false;
    _ = D = -1;
    forgetAction();
    syncView();
    return true;
}
function trialFinish(run, combat) {
    const win = run.hp > 0;
    const result = '<p>' + (win ? "敵を倒した。" : "敗北した。") + ' ' + combat.turn + 'ターン ／ ' + combat.playedAll + '枚使用 ／ ' + (run.trialHits || 0) + ' ヒット ／ 敵HPへの累計ダメージ ' + run.damage + '。</p><p>ダメージは防壁を除いた敵HPの実際の減少量で、毒なども含みます。通常の冒険と記録には反映しません。</p>';
    te = null;
    _ = D = -1;
    forgetAction();
    syncView();
    openPanel("模擬戦終了", result + (lastTrial ? l("trialAgain", "同じ条件でもう一度", "primary full") : "") + l("vault", "保管庫へ", "full"), "trialResult");
}
let sandboxCards = [], sandboxRelics = [];
let sandboxExtraCards = [], sandboxExtraRelics = [], sandboxHp = 50, sandboxName = "自由構築デッキ";
let sandboxMode = "short", sandboxDifficulty = "normal", sandboxSeed = 1, sandboxPacks;
function sandboxReset() { sandboxCards = []; sandboxRelics = []; sandboxExtraCards = []; sandboxExtraRelics = []; sandboxHp = 50; sandboxName = "自由構築デッキ"; sandboxMode = "short"; sandboxDifficulty = "normal"; sandboxSeed = 1; sandboxPacks = undefined; }
function sandboxEdit(i) {
    const entry = g.vault[i];
    if (!entry)
        return;
    sandboxCards = structuredClone(entry.data.cards);
    sandboxRelics = entry.data.relics.slice();
    sandboxExtraCards = [...new Set(sandboxCards.map(c => c.id))];
    sandboxExtraRelics = sandboxRelics.slice();
    sandboxMode = entry.data.mode;
    sandboxDifficulty = entry.data.difficulty;
    sandboxSeed = entry.data.seed;
    sandboxPacks = entry.data.packs?.slice();
    sandboxHp = entry.data.maxHp;
    sandboxName = (entry.name + "（編集）").slice(0, 40);
    sandboxPanel();
}
function sandboxRemember() {
    const hp = document.getElementById("sandboxHp"), name = document.getElementById("sandboxName");
    if (hp)
        sandboxHp = Number(hp.value);
    if (name)
        sandboxName = name.value;
}
function sandboxPanel() {
    const available = Object.keys(k).filter(id => (g.seen.includes(id) || sandboxExtraCards.includes(id)));
    const relics = $e.filter(id => g.seen.includes(id) || sandboxExtraRelics.includes(id));
    openPanel("自由構築", '<p>発見済みのカードと遺物から構成します。通常の冒険や収集記録は変わりません。</p>' +
        '<label>カード<select id="sandboxCard">' + available.map(id => '<option value="' + id + '">' + J(k[id].name) + '</option>').join("") + '</select></label>' +
        '<label>通常強化<select id="sandboxStage"><option value="0">通常</option><option value="1">＋</option><option value="2">EX</option></select></label>' +
        '<label>特殊強化<select id="sandboxForge"><option value="">なし</option>' + recipes.filter(r => (g.seen.includes(r.card) || sandboxExtraCards.includes(r.card))).map(r => '<option value="' + r.id + '">' + J(k[r.card].name + "・" + r.name) + '</option>').join("") + '</select></label>' +
        l("sandboxAdd", "カードを1枚追加", "full", !available.length || sandboxCards.length >= 100) +
        '<h3>カード ' + sandboxCards.length + '枚</h3>' + sandboxCards.map((c, i) => l("sandboxRemove:" + i, J(cardStats(makeCard(c.id, i + 1, c.upgradeLevel, c.forgeId)).name) + "　削除", "full")).join("") +
        '<h3>発見済みの遺物</h3>' + relics.map(id => l("sandboxRelic:" + id, (sandboxRelics.includes(id) ? "✓ " : "") + J(E[id].name), "full")).join("") +
        '<label>最大HP<input id="sandboxHp" type="number" value="' + sandboxHp + '" min="1" max="500"></label>' +
        '<label>保存名<input id="sandboxName" maxlength="40" value="' + J(sandboxName) + '"></label>' +
        l("sandboxSave", "保管庫に保存", "primary full") + l("vault", "戻る", "full"), "sandbox");
}
function sandboxData(hp) {
    return { format: 1, dataVersion: "2.2.0", cards: structuredClone(sandboxCards), relics: sandboxRelics.slice(), maxHp: hp, baseEnergy: 3, baseDraw: 5,
        rig: sandboxCards.some(c => c.forgeId === "resonance"), mode: sandboxMode, difficulty: sandboxDifficulty, seed: sandboxSeed, explorer: "", originType: "custom", ...(sandboxPacks ? { packs: sandboxPacks.slice() } : {}) };
}
// 既存の敵を使う探索テスト。数値は後から差し替える設定値。
const infiniteSettings = { bossInterval: 5, depthScaleEvery: 20, hpIncreasePerCycle: 0.1, maxMultiplier: 1000, maxDepth: 1000000, maxCardsPerTurn: 5000, maxBattleValue: 1000000000000, shopMaterialQuantity: 2 };
let activeInfinite = false;
function isBossFloor(run) { return isInfiniteRun(run) ? g.infinite.depth % infiniteSettings.bossInterval === 0 : floorInfo(run).boss; }
function isInfiniteRun(run) { return !!(activeInfinite && g.infinite && run === g.infinite.run); }
function recordInfinite() {
    if (!g.infinite)
        return;
    const run = g.infinite.run;
    g.forms = [...new Set([...g.forms, ...run.deck.map(formKey)])];
    g.seen = [...new Set([...g.seen, ...run.deck.map(c => c.id), ...run.relics, ...Object.keys(run.materials), ...(run.totalCrowns ? ["crown"] : [])])];
}
function beginInfinite(i) {
    const entry = g.vault[i];
    if (!entry || !validDeckData(entry.data))
        return false;
    const data = entry.data, scratch = freshSave(), run = startRun(scratch, "深淵探索", data.seed, data.difficulty, "short", data.packs);
    run.deck = data.cards.map((c, i) => ({ ...c, uid: i + 1, origin: "無限深淵" }));
    run.serial = run.deck.length;
    run.relics = data.relics.slice();
    run.hp = run.max = data.maxHp;
    run.rig = data.rig;
    run.tomb = run.deck.some(c => c.id === "C004") ? "taken" : "passed";
    entry.bestDepth = Math.max(entry.bestDepth || 0, 1);
    g.infinite = { sourceName: entry.name, sourceHash: deckCode(entry.data).split(".")[1], origin: entry.origin, depth: 1, best: entry.bestDepth || 1, run };
    activeInfinite = true;
    te = run;
    Ee = false;
    forgetAction();
    recordInfinite();
    syncView();
    return true;
}
function resumeInfinite() {
    if (!g.infinite || g.infinite.run.stage === "loss")
        return false;
    activeInfinite = true;
    te = g.infinite.run;
    Ee = false;
    _ = D = -1;
    forgetAction();
    syncView();
    return true;
}
function leaveInfinite() { activeInfinite = false; te = null; Ee = true; forgetAction(); syncView(); }
function infiniteAdvanced(run) {
    if (!isInfiniteRun(run))
        return;
    if (g.infinite.depth >= infiniteSettings.maxDepth)
        throw Error("到達可能な階数の上限です");
    g.infinite.depth++;
    g.infinite.best = Math.max(g.infinite.best, g.infinite.depth);
    for (const source of g.vault.filter(x => deckCode(x.data).split(".")[1] === g.infinite.sourceHash && x.origin === g.infinite.origin))
        source.bestDepth = Math.max(source.bestDepth || 1, g.infinite.best);
    if (run.floor === 1)
        run.killsBoss = [];
    if (run.history.length > 50)
        run.history.splice(0, run.history.length - 50);
}
function infiniteBattleComplete(run) {
    const c = run.combat;
    if (!run.hp) {
        run.combat = null;
        run.battles++;
        run.stage = "loss";
        recordInfinite();
        syncView();
        openPanel("無限深淵 終了", '<p>到達 ' + g.infinite.depth + '階。保管庫の元デッキは残っています。</p>' + l("infiniteSave", "現在のデッキを保管", "full") + l("infiniteHome", "タイトルへ", "full"), "infiniteLoss");
    }
    else if (c.enemies.every(x => !x.hp)) {
        const enemy = c.enemies[0].spec;
        run.battles++;
        run.combat = null;
        if (run.hp <= 7 && run.relics.includes("R010"))
            healRun(run, 8);
        payVictory(run, enemy);
        recordInfinite();
        syncView();
    }
}
let currentTab = "card";
const selectField = (id, label, options, selected) => `<label>${label}<select id="${id}">${Object.entries(options)
    .map(([value, title]) => `<option value="${value}" ${value === selected ? "selected" : ""}>${title}</option>`)
    .join("")}</select></label>`;
const sameOptions = (items) => Object.fromEntries(items.map((x) => [x, x]));
function completion(title, keys, owned) {
    const n = keys.filter((id) => owned.includes(id)).length, pct = Math.floor((n * 100) / keys.length);
    return `<div class="meter"><span>${title}</span><b>${n} / ${keys.length}</b><small>${pct}%</small><progress value="${n}" max="${keys.length}"></progress></div>`;
}
function renderCatalog(tab = "card", restore = false) {
    currentTab = tab;
    const f = filters[tab], deck = tab === "deck", card = deck || tab === "card", ore = tab === "ore";
    const sources = Object.fromEntries(Object.entries(sourceNames).filter(([key]) => card || Object.values(ore ? jn : E).some((x) => x.acquisition === key)));
    if (ore) {
        delete sources.zone;
        Object.assign(sources, {
            combat: "敵のドロップ",
            elite: "強敵の固定報酬",
            supply: "宝箱・商店",
            trade: "素材交換",
            event: "固有イベント",
            explore: "探索・発掘",
        });
    }
    const rarities = Object.fromEntries(Object.entries(Ot).filter(([key]) => card || Object.values(ore ? jn : E).some((x) => x.rarity === key)));
    const sorts = {
        no: deck ? "個体番号" : "図鑑番号",
        name: "名前",
        rarity: "レア度",
        ...(card
            ? { kind: "種類", cost: "コスト", stage: "強化段階" }
            : ore
                ? { stock: "所持数" }
                : { source: "入手先" }),
    };
    const field = (key, label, options) => selectField("f-" + key, label, { "": "すべて", ...options }, f[key]);
    const tabs = deck
        ? ""
        : `<div class="bookTabs">${[
            ["card", "カード"],
            ["relic", "遺物"],
            ["ore", "素材"],
        ]
            .map(([id, title]) => l("book:" + id, title, tab === id ? "active" : ""))
            .join("")}</div>
 <div class="meters">${card ? completion("系統", cardIds, g.seen) + completion("全形態", [...validForms], g.forms) + completion("特殊形態", formList.filter((x) => x.forgeId).map(formKey), g.forms) : completion(ore ? "素材" : "遺物", ore ? Object.keys(j) : $e, g.seen)}</div>`;
    const cardControls = card
        ? `<div class="kinds">${Object.entries(Et)
            .map(([id, label]) => `<label><input type="checkbox" data-kind="${id}" ${f.kind.includes(id) ? "checked" : ""}>${label}</label>`)
            .join("")}${l("kinds:all", "全選択", "link")}${l("kinds:none", "全解除", "link")}</div>`
        : "";
    const extras = card
        ? field("cost", "恒常コスト", sameOptions([...new Set(formList.map((c) => { const d = cardStats(c); return d.xCost ? "X" : String(d.cost); }))].sort())) +
            field("stage", "強化段階", es) +
            field("special", "特殊合成", { yes: "あり", no: "なし" })
        : field("tag", ore ? "用途" : "効果", sameOptions(ore ? ["素材合成", "交換", "回数補充"] : Object.keys(effectGroups))) + (ore ? field("stock", "所持数", { yes: "所持あり", no: "未所持" }) : "");
    const form = tab === "card"
        ? selectField("f-display", "表示", { family: "系統別", all: "全形態" }, f.all ? "all" : "family")
        : "";
    openPanel(deck ? "デッキ　" + (te ?? g.run).deck.length + "枚" : "図鑑", `<div class="archive">${tabs}
 <input id="f-query" type="search" aria-label="名前検索" placeholder="${card ? "カード名・特殊強化名を検索" : "名前を検索"}" value="${J(f.query)}" autocomplete="off">
 <div class="sortLine">${form}${selectField("f-sort", "並び順", sorts, f.sort)}${l("reverse", f.desc ? "降順" : "昇順")}</div>
 <details id="conditions" ${f.open ? "open" : ""}><summary>絞り込み</summary>${cardControls}<div class="filterGrid">
 ${extras}${field("rarity", "レア度", rarities)}${field("source", "入手元", sources)}${deck ? "" : field("seen", "発見状況", { yes: "発見済み", no: "未発見" })}</div></details>
 <div class="resultBar"><span id="matches" aria-live="polite"></span>${l("resetFilters", "リセット", "link")}</div>
 <div id="entries"></div></div>`, "catalog", true);
    X("conditions").ontoggle = () => {
        if (Nt === "catalog" && currentTab === tab)
            f.open = X("conditions").open;
    };
    refreshCatalog();
    if (restore)
        se.scrollTop = f.offset;
}
function refreshCatalog() {
    const cat = currentTab, f = filters[cat], { rows, total } = catalog(cat, f, te ? { ...g, run: te } : g);
    const grouped = cat === "card" && !f.all;
    X("matches").textContent =
        rows.length +
            " / " +
            total +
            (grouped ? " 系統" + (!f.stage && !f.special ? "　通常のコスト基準" : "　対象形態のコスト基準") : " 件");
    const list = rows
        .map((v) => {
        const status = v.seen ? "発見済み" : "未発見";
        if (cat === "ore" || cat === "relic")
            return l("detail:" + v.id, `<div><b>${m("gem")} ${v.name}</b>　<small>${status} ・ ${Ot[v.data.rarity]}</small>
   <p>${cat === "ore" ? "所持 " + v.stock + " 個　" + v.tags.join("・") : v.data.text}</p>
   <span class="sourceLine">${cat === "ore" ? materialSource(v.id) : acquisitionFor(v.id).label}</span></div>`, "entry indexRow");
        const c = v.item, action = cat === "deck" ? "owned:" + c.uid : "detail:" + formKey(v.match);
        const mark = cat === "deck" ? "＃" + c.uid : "No." + String(v.no).padStart(2, "0") + "　" + status;
        return `<div class="folio">${cardButton({ ...v.data, cost: v.cost }, action, v.seen ? "seen" : "")}<div><span>${mark}</span><span>${Ot[v.data.rarity]} ・ ${es[c.upgradeLevel]}</span></div></div>`;
    })
        .join("");
    X("entries").innerHTML = list
        ? cat === "card" || cat === "deck"
            ? '<div class="library">' + list + "</div>"
            : list
        : '<p class="noMatch">該当する項目はありません。</p>' + l("resetFilters", "条件をリセット", "full");
}
function filterInput(t) {
    if (Nt !== "catalog")
        return;
    const f = filters[currentTab];
    if (t.dataset.kind)
        f.kind = Array.from(se.querySelectorAll("input[data-kind]:checked"), (x) => x.dataset.kind);
    else if (t.id === "f-display")
        f.all = t.value === "all";
    else if (t.id.startsWith("f-"))
        f[t.id.slice(2)] = t.value;
    else
        return;
    refreshCatalog();
}
function changeFilters(action, param) {
    const f = filters[currentTab];
    f.open = X("conditions").open;
    if (action === "reverse")
        f.desc = !f.desc;
    if (action === "resetFilters")
        filters[currentTab] = newFilter();
    if (action === "kinds")
        f.kind = param === "all" ? Object.keys(Et) : [];
    renderCatalog(currentTab);
}
function knownForm(c) {
    return g.forms.includes(formKey(c))
        ? c.forgeId
            ? "作成済み"
            : "発見済み"
        : c.forgeId
            ? "未作成"
            : "未発見";
}
function performanceLine(c) {
    const d = cardStats(c);
    return [
        `コスト ${d.xCost ? "X" : Math.max(0, d.cost - c.perm)}`,
        d.damage ? `威力 ${d.damage} × ${d.hits || 1}` : "",
        d.guard ? "防壁 " + d.guard : "",
        d.draw ? "カードを" + d.draw + "枚引く" : "",
        d.exhaust ? "使用後に除外" : "",
    ]
        .filter(Boolean)
        .join("　");
}
function compareTier(c, highlight) {
    const d = cardStats(c);
    return `<div class="compare ${highlight === formKey(c) ? "highlight" : ""}" id="form-${formKey(c)}"><small>${knownForm(c)}</small><b>${d.name}</b>
 <p class="aqua">${performanceLine(c)}</p><p>${cardDetails(c)}</p></div>`;
}
function recipePanel(recipe, highlight) {
    const all = family(recipe.card).filter((c) => c.forgeId === recipe.id);
    const active = te ?? g.run;
    const held = active ? Re(active, recipe.ore) : 0;
    const prev = recipe.previous ? V[recipe.previous] : null;
    const need = (id, qty, have) => l("material:" + id, j[id] + " ×" + qty, "link recipeLink") +
        (active ? " （所持 " + have + (have < qty ? "・不足 " + (qty - have) : "") + "）" : "");
    return `<section class="recipe" id="recipe-${recipe.id}"><h3>${recipe.name}</h3>
 <p>前提　${prev ? l("step:" + prev.id, prev.name + " 済み", "link") : k[recipe.card].name} ・ ${["全段階", "＋以上", "EX限定"][recipe.level]}</p>
 <p>${need(recipe.ore, recipe.qty, held)}${recipe.crowns ? "<br>" + need("crown", recipe.crowns, active?.crowns || 0) : ""}　${recipe.gold} G</p>
 <p class="sourceLine">${materialSource(recipe.ore)}</p><p>${playerText(recipe.effect)}</p>
 ${all
        .map((c) => {
        const before = { ...c, forgeId: recipe.previous };
        return (`<div class="before"><b>${es[c.upgradeLevel]}　合成元</b>　${cardStats(before).name}<br>${performanceLine(before)}　${cardStats(before).text}</div>` +
            compareTier(c, highlight));
    })
        .join("")}</section>`;
}
const detailFrames = [];
function detailLink(id, label = "詳細") {
    return l("contextDetail:" + id, label, "link detailLink");
}
const recordedFormsByName = new Map(formList.map(c => [cardStats(c).name, c]));
function recordedCard(name) {
    const ref = recordedFormsByName.get(name);
    return '<div class="referenceRow">カード　' + J(name) + (ref ? detailLink(formKey(ref), '詳細') : '') + '</div>';
}
function recordedRelic(id) {
    return E[id] ? '<div class="referenceRow">遺物　' + J(E[id].name) + detailLink(id, '詳細') + '</div>' : '';
}
function rememberDetailFrame() {
    const fields = [...se.querySelectorAll('input,select,textarea')].map(x => ({ value: x.value, checked: 'checked' in x && x.checked }));
    const expanded = [...se.querySelectorAll('details')].map(x => x.open);
    detailFrames.push({ html: se.open ? se.innerHTML : null, kind: Nt, className: se.className, scroll: se.scrollTop, fields, expanded });
}
function openContextDetail(id) {
    const base = id.split(".")[0];
    if (!Object.hasOwn(k, base) && !Object.hasOwn(E, base) && !Object.hasOwn(j, base))
        return;
    rememberDetailFrame();
    openDetail(id);
}
function returnFromDetail() {
    const frame = detailFrames.pop();
    if (!frame)
        return;
    if (frame.html === null) {
        closePanel();
        return;
    }
    se.innerHTML = frame.html;
    se.className = frame.className;
    Nt = frame.kind;
    [...se.querySelectorAll('input,select,textarea')].forEach((x, i) => {
        if (!frame.fields[i])
            return;
        x.value = frame.fields[i].value;
        if ('checked' in x)
            x.checked = frame.fields[i].checked;
    });
    [...se.querySelectorAll('details')].forEach((x, i) => { x.open = !!frame.expanded[i]; });
    if (Nt === 'catalog' && X('conditions'))
        X('conditions').ontoggle = () => { if (Nt === 'catalog')
            filters[currentTab].open = X('conditions').open; };
    if (!se.open)
        se.showModal();
    se.scrollTop = frame.scroll;
}
const backButton = () => detailFrames.length ? l("detailBack", "元の画面に戻る", "full") : l("backIndex", "一覧に戻る", "full");
function showCard(id, focus = "", owned) {
    const base = k[id], sword = id === "C004";
    const path = recipes.filter((r) => r.card === id);
    const intro = sword
        ? `<div class="lineage">${m("crown")} 伝説の王剣　1周に1枚<p>第2地域の最初の階で最大HPを8捧げ、炉王剣冠と共に得る。通常強化と並行して、3体の主の力を宿せる。</p>${path.map((x) => l("step:" + x.id, x.name, "link")).join("")}<p>呼応式は戦闘開始時に主刃。破壁では防壁全破壊時の追撃が50%から75%に。風迅では次の攻撃に＋10、その次に＋5。呼応は戦闘中1回。</p></div>`
        : "";
    openPanel(owned ? cardStats(owned).name : base.name, `<div class="comparePage">${detailFrames.length || Nt === "catalog" || Nt === "detail" || Nt === "material" ? backButton() : ""}
 <div class="identity">${cardArt(base)}<div><b>${Ot[base.rarity]} ・ ${Et[base.kind]}</b><p>${acquisitionFor(id).label}<br>所属：${J(firstWaveClassification[id]?.packs.map(p => firstWavePacks[p]).join('・') || '共通・固有')}</p>${owned ? "＃" + owned.uid + "　" + J(owned.origin) : g.seen.includes(id) ? "系統発見済み" : "系統未発見"}</div></div>
 ${owned ? '<section class="compare highlight"><h3>このカードの現在の性能</h3><b>' + J(cardStats(owned).name) + '</b><p>' + performanceLine(owned) + '</p><p>' + cardDetails(owned) + '</p></section>' : ''}${intro}<h3>通常強化</h3>${family(id)
        .filter((c) => !c.forgeId)
        .map((c) => compareTier(c, focus))
        .join("")}
 <h3>特殊合成</h3>${path.map((r) => recipePanel(r, focus)).join("")}
 ${detailFrames.length || Nt === "catalog" || Nt === "detail" || Nt === "material" ? backButton() : l("close", "閉じる", "full")}</div>`, "detail");
    if (focus &&
        (detailFrames.length || filters.card.all || filters.card.stage || filters.card.special || filters.card.query || owned))
        jumpTo("form-" + focus);
}
function jumpTo(id) {
    const el = X(id);
    if (el)
        se.scrollTop += el.getBoundingClientRect().top - se.getBoundingClientRect().top - 72;
}
function showMaterial(id) {
    const links = usesFor(id);
    openPanel(j[id], backButton() +
        `<h3>${materialKind(id)}　${g.seen.includes(id) ? "発見済み" : "未発見"}　所持 ${(te ?? g.run) ? Re(te ?? g.run, id) : 0}個</h3>
 <p>${Ot[jn[id].rarity]} ・ ${materialSource(id)}</p>
 ${ht.includes(id) ? "<p>鍛造で基本素材2個を別の基本素材1個に交換できる。</p>" : ""}
 ${id === "refined" ? "<p>1個消費で鍛造回数を1回補充。残り2回まで。</p>" : "<h3>合成レシピ</h3>"}` +
        links
            .map((r) => l("recipe:" + r.id, `<div><b>カード ${k[r.card].name} ・ ${r.name}</b><p>${j[r.ore]} ×${r.qty}　${r.crowns ? "王冠片 ×" + r.crowns + "　" : ""}${r.gold} G</p><p>${playerText(r.effect)}　前提 ${r.previous ? V[r.previous].name + "済み・" : ""}${["全段階", "＋以上", "EX限定"][r.level]}</p></div>`, "entry"))
            .join(""), "material");
}
function openDetail(key) {
    if (Nt === "catalog") {
        filters[currentTab].offset = se.scrollTop;
        filters[currentTab].open = X("conditions").open;
    }
    const id = key.split(".")[0];
    if (Object.hasOwn(j, id))
        return showMaterial(id);
    if (Object.hasOwn(E, id)) {
        const d = E[id];
        return openPanel(d.name, backButton() +
            `<h3>遺物 ・ ${g.seen.includes(id) ? "発見済み" : "未発見"} ・ ${Ot[d.rarity]}</h3><p>${acquisitionFor(id).label}<br>所属：${J(Object.keys(firstWavePacks).filter(p => firstWaveRelicEligible({ packs: [p] }, id)).map(p => firstWavePacks[p]).join('・') || (acquisitionFor(id).acquisition === 'common' ? '共通（従来遺物）' : '固有'))}</p><p>${relicDetails(id)}</p><p>複数の条件を満たした場合は、ゲーム内の処理順に発動します。</p>${backButton()}`, "detail");
    }
    showCard(id, key);
}
const combatOptions = ["quick", "askTarget", "autoRing", "undo", "warn"];
function controlSettings(opts) {
    const setting = (key, label, off, on) => selectField(key, label, { "0": off, "1": on }, opts[key] ? "1" : "0");
    return `<h3>戦闘操作</h3>
 ${setting("quick", "カードの使用", "選択してから確認", "クイック使用")}
 ${setting("askTarget", "クイック時の単体攻撃（複数の敵）", "選択中の敵に使う", "カードの後に敵を選ぶ")}
 <p>手札を長押し、または右クリックで詳細を確認。対象選択をやめるには同じカードを再度タップ。</p>
 ${setting("autoRing", "王剣の三環式", "手動切替", "自動で主刃から破壁へ")}
 <p>呼応式が3枚目で主刃かつ切替可能なら、使用時に破壁へ。主刃への復帰と呼応は手動です。</p>
 ${setting("undo", "直前の1手を巻き戻す", "無効", "有効")}
 ${setting("warn", "ドローなどで新しい情報が見えたとき", "注意を表示しない", "巻き戻す前に確認")}
 <p>同じターンの直前の1行動だけ戻せます。勝利・ターン終了・読み込み後は戻せません。</p>`;
}
function battleTools(run) {
    const c = run.combat, opts = g.settings;
    const ring = run.rig
        ? l("gear", `${opts.autoRing ? "自動" : "手動"} ・ ${tt[c.stance]}　切替 ${+!c.switched}　呼応${c.echo ? "済" : echoAvailable(run) ? "可" : "不可"}`, "ringStatus")
        : "";
    return `<div class="battleTools">${l("undo", "↶ 1手戻す", "rewind", !canUndo())}<div><b>${opts.quick ? "クイック" : "確認あり"}</b><small>${!opts.undo ? "巻き戻し無効" : canUndo() ? "直前 ・ " + previous.label : "このターンの履歴なし"}</small></div>${ring}</div>`;
}
function inspectRelics(run, ref, enemy, prediction) {
    const before = run.combat;
    const sim = structuredClone(run);
    const simCombat = sim.combat;
    const priorProcs = { ...simCombat.procs };
    const oldBlock = simCombat.block;
    const oldHand = simCombat.hand.length;
    const oldSharp = simCombat.sharp;
    const oldEcho = simCombat.once.C002 || 0;
    const oldEnemy = simCombat.enemies.map(x => ({ id: x.id, hp: x.hp, poison: x.poison, weak: x.weak, sealed: x.sealed }));
    const oldBuffs = simCombat.buffs.slice();
    // The clone is independent of the live battle and its random number state.
    if (simCombat.energy < prediction.cost)
        simCombat.energy = prediction.cost;
    const initialEnergy = simCombat.energy;
    if (!resolveCard(sim, ref.uid, enemy.id, g.settings.autoRing))
        return { relics: [], changes: [] };
    const relics = Object.keys(simCombat.procs).filter(id => (simCombat.procs[id] || 0) > (priorProcs[id] || 0));
    const changes = [];
    const drawn = simCombat.hand.length - (oldHand - 1);
    if (drawn > 0)
        changes.push("カードを" + drawn + "枚引く。");
    if (simCombat.block !== oldBlock)
        changes.push("防壁 " + oldBlock + " → " + simCombat.block + "。");
    const extraEnergy = simCombat.energy - (initialEnergy - prediction.cost);
    if (extraEnergy > 0)
        changes.push("使用後に気力＋" + extraEnergy + "。");
    if (simCombat.sharp > oldSharp)
        changes.push("戦闘中の剣舞強化 ＋" + oldSharp + " → ＋" + simCombat.sharp + "。");
    if ((simCombat.once.C002 || 0) > oldEcho)
        changes.push("千刃への共鳴補正 ＋" + oldEcho + " → ＋" + simCombat.once.C002 + "。");
    if (before.turnOnce.C013 && !simCombat.turnOnce.C013)
        changes.push("整流　このコスト軽減カードにより、蓄積した効果で" + before.turnOnce.C013 + "枚引く。");
    if (before.turnOnce.C023 && !simCombat.turnOnce.C023)
        changes.push("深潮連環　次の気力0攻撃により気力＋" + before.turnOnce.C023 + "。");
    for (const after of simCombat.enemies) {
        const old = oldEnemy.find(x => x.id === after.id);
        if (!old)
            continue;
        if (after.poison > old.poison)
            changes.push(enemyName(after) + "に毒＋" + (after.poison - old.poison) + "。");
        if (after.weak > old.weak)
            changes.push(enemyName(after) + "に脱力＋" + (after.weak - old.weak) + "。");
        if (after.sealed && !old.sealed)
            changes.push(enemyName(after) + "の特殊能力を封印。");
    }
    const oldCount = (tag) => oldBuffs.filter(x => x.tag === tag).length;
    const newTags = [...new Set(simCombat.buffs.map(x => x.tag))];
    for (const tag of newTags) {
        const now = simCombat.buffs.filter(x => x.tag === tag);
        if (now.length > oldCount(tag)) {
            const extra = now.slice(oldCount(tag));
            changes.push(pt(tag) + "の待機効果を付与" + extra.map(x => x.amount ? "（コスト最大−" + x.amount + "）" : "").join("") + "。");
        }
    }
    return { relics, changes };
}
function conditionDetail(c) {
    return '<p><b>条件：' + J(c.label) + '</b>　' + (c.pending ? '未確定' : c.progress === '発動済み' ? '発動済み' : c.met ? '達成' : '未達成') + ' ' + J(c.progress === '発動済み' ? '' : c.progress || '') + (c.target ? '（対象ごとに異なる場合があります）' : '') + '</p>';
}
function namedEffectDetail(name) {
    const match = Object.values(k).find(card => card.name === name) || Object.values(E).find(relic => relic.name === name);
    return match ? ' ' + detailLink(match.id, '効果の詳細') : '';
}
function inspectCard(uid) {
    const run = te ?? g.run, c = run?.combat;
    if (!c?.hand.includes(uid) || se.open)
        return;
    const ref = ownedCard(run, uid), data = cardStats(ref), enemies = c.enemies.filter((e) => e.hp > 0);
    if (!enemies.length)
        return;
    const current = enemies.find(enemy => enemy.id === D) || enemies[0];
    const p = forecast(run, ref, current);
    const base = data.kind === "attack" ? data.damage + " × " + (data.hits || 1) : data.guard ? "防壁＋" + data.guard : "直接ダメージなし";
    const special = ref.forgeId && V[ref.forgeId]
        ? '<p><b>特殊強化　' + J(V[ref.forgeId].name) + '</b>　' + J(V[ref.forgeId].effect) + '<br>強化後の基礎性能を表示しています。</p>' : "";
    const cost = p.causes.length ? p.causes.map(x => '<li>' + J(x) + '</li>').join("") : '<li>現在、コストへの追加の補正はありません。</li>';
    const waiting = p.used.length ? '<h3>このカードに適用される待機中の効果</h3><ul>' + p.used.map(x => '<li><b>' + J(pt(x.tag)) + '</b>　' + (x.free ? '消費気力を0にする。' : x.effectOnly ? ('待機効果：' + (x.extraHits ? '段数＋' + x.extraHits + '。' : '') + (x.eachDamage ? '各段＋' + x.eachDamage + '。' : '') + (x.lastDamage ? '最終段＋' + x.lastDamage + '。' : '') + (x.blockPerHit ? '段数分の防壁を獲得。' : '')) : ('コストを最大' + x.amount + '軽減。')) +
        (E[x.tag] ? ' ' + J(E[x.tag].text) : '') +
        (x.tag === "C009" && data.kind === "attack" && p.hits.length > 1 ? " 多段攻撃の最終段にも影響します。" : "") +
        (x.tag === "C015" ? " コストが0になった場合は初段にも影響します。" : "") +
        (x.tag === "C012" ? " この攻撃で撃破すると追加のドローや気力獲得が発生する場合があります。" : "") +
        (x.tag === "C018" ? " この攻撃で防壁を破壊するとドローが発生する場合があります。" : "") +
        (["C016", "C021", "C024", "C027"].includes(x.tag) ? " コストが0になった場合、ドローや気力獲得が発生する場合があります。" : "") +
        (k[x.tag] || E[x.tag] ? ' ' + detailLink(x.tag, '効果の詳細') : '') + '</li>').join("") + '</ul>' : "";
    const sources = [...new Set([...p.used.map(x => x.tag), ...p.triggers].filter(id => !!k[id] || !!E[id]))];
    const links = sources.length ? '<h3>影響しているカード・遺物</h3><div class="inspectLinks">' + sources.map(id => detailLink(id, pt(id) + 'の詳細')).join('') + '</div>' : '';
    const targets = enemies.map((enemy) => {
        const v = forecast(run, ref, enemy);
        const sim = inspectRelics(run, ref, enemy, v);
        const sources = v.effects.length ? '<ul>' + v.effects.map(x => '<li><b>' + J(x.name) + '</b>　' + J(x.detail) + namedEffectDetail(x.name) + '</li>').join("") + '</ul>' : '<p>現在、該当する威力・回数の追加補正はありません。</p>';
        const relics = sim.relics.length ? '<ul>' + sim.relics.map(id => '<li><b>' + J(E[id].name) + '</b>　' + J(relicSummary(id)) + ' ' + detailLink(id, '遺物の詳細') + '</li>').join("") + '</ul>' : '<p>この条件で発動する遺物はありません。</p>';
        const changes = sim.changes.length ? '<ul>' + sim.changes.map(x => '<li>' + J(x) + '</li>').join("") + '</ul>' : '<p>上記以外の追加変化はありません。</p>';
        const attack = data.kind === "attack" ? '<p><b>攻撃威力 ' + v.total + '</b>　各段 ' + v.hits.join(" ＋ ") + '</p><p>防壁の影響前の値です。敵を倒した後の攻撃は発生しません。' + (data.id === 'C116' ? '各段の対象はランダムに選ばれます。' : '') + J(forecastText(run, ref, enemy)) + '</p><h4>威力・攻撃回数の内訳</h4>' + sources : "";
        return '<section class="inspectTarget"><h3>対象　' + J(enemyName(enemy)) + '</h3>' + attack + '<h4>この使用で発動する遺物</h4>' + relics + '<h4>使用後の変化</h4>' + changes + '</section>';
    }).join("");
    const limited = isInfiniteRun(run) && (c.played >= infiniteSettings.maxCardsPerTurn || p.total > infiniteSettings.maxBattleValue || !Number.isSafeInteger(p.total) || c.block > infiniteSettings.maxBattleValue || run.damage > Number.MAX_SAFE_INTEGER - infiniteSettings.maxBattleValue);
    openPanel(data.name, '<div class="identity">' + cardArt(data) + '<div>' + Et[data.kind] + ' ・ ' + es[ref.upgradeLevel] + '　＃' + uid + '<p>基礎性能　' + base + '<br>恒常コスト ' + (data.xCost ? 'X' : p.permanent) + '　実コスト ' + p.cost + '　' + (p.cost > c.energy || (p.xCost && !c.energy) ? "気力不足" : "") + '</p></div></div>' +
        '<p>' + J(cardEffect(data)) + '</p>' + special + (p.condition ? conditionDetail(p.condition) + (p.condition.secondary ? conditionDetail(p.condition.secondary) : '') : '') + '<h3>コストへの影響</h3><ul>' + cost + '</ul>' + waiting + links +
        '<p>今の手札・敵・遺物の状態で使った場合の予測です。' + (p.cost > c.energy ? "気力が足りると仮定しています。" : "") + (limited ? "安全上の上限に達しているため現在は使用できません。下記は使用できる場合の予測です。" : "") + '対象が複数いる場合は敵ごとに表示します。戦闘終了後の報酬や回復は含みません。</p>' +
        targets + l("close", "手札に戻る", "full"));
}
function handleHand(uid) {
    const run = te ?? g.run, c = run?.combat;
    if (!c?.hand.includes(uid) || resolving)
        return;
    if (!g.settings.quick || _ === uid) {
        _ = _ === uid ? -1 : uid;
        renderGame();
        return;
    }
    const card = ownedCard(run, uid), living = c.enemies.filter((x) => x.hp > 0), selected = living.find((x) => x.id === D);
    if (!living.length)
        return;
    if (previewCard(run, card, living[0]).cost > c.energy || (cardStats(card).xCost && !c.energy)) {
        toastMessage("気力が足りません");
        return;
    }
    if (cardRequiresTarget(card) && living.length > 1 && (g.settings.askTarget || !selected)) {
        _ = uid;
        renderGame();
        return;
    }
    if (!selected)
        D = living[0].id;
    playFromHand(uid);
}
function handleTarget(id) {
    const run = te ?? g.run, c = run?.combat;
    if (!c?.enemies.some((x) => x.hp && x.id === id))
        return;
    if (g.settings.quick && _ !== -1 && c.hand.includes(_)) {
        const old = D;
        D = id;
        playFromHand(_, old);
    }
    else if (D === id)
        enemyDetails(run, id);
    else {
        D = id;
        renderGame();
    }
}
function swordLight(done = false) {
    if (!g.settings.speed || matchMedia("(prefers-reduced-motion: reduce)").matches)
        return;
    const flare = document.createElement("div");
    flare.className = "swordFlash" + (done ? " completed" : "");
    flare.innerHTML = `<span>${Bt}</span>`;
    flare.onanimationend = () => flare.remove();
    Ut.append(flare);
}
function installControls() {
    let press = null, blocked = null, lastTap = null;
    const cardAt = (el) => el?.closest?.('#hand [data-a^="select:"]');
    function cancel() {
        if (press) {
            clearTimeout(press.timer);
            blocked = press.card;
            press = null;
        }
    }
    document.addEventListener("pointerdown", (ev) => {
        if (press) {
            cancel();
            return;
        }
        blocked = null;
        const card = cardAt(ev.target);
        if (!card || !ev.isPrimary || ev.button !== 0 || se.open)
            return;
        const id = Number(card.dataset.a.split(":")[1]);
        press = {
            card,
            id,
            x: ev.clientX,
            y: ev.clientY,
            pointer: ev.pointerId,
            offset: X("hand").scrollLeft,
            top: window.scrollY,
            timer: setTimeout(() => {
                if (press?.card === card && card.isConnected) {
                    cancel();
                    inspectCard(id);
                }
            }, 470),
        };
    }, true);
    document.addEventListener("pointermove", (ev) => {
        if (press &&
            ev.pointerId === press.pointer &&
            Math.hypot(ev.clientX - press.x, ev.clientY - press.y) > 9)
            cancel();
    }, true);
    document.addEventListener("pointercancel", cancel, true);
    window.addEventListener("blur", cancel);
    document.addEventListener("pointerup", (ev) => {
        if (!press || press.pointer !== ev.pointerId)
            return;
        const { card, timer, x, y, offset, top } = press;
        if (!card.isConnected ||
            Math.hypot(ev.clientX - x, ev.clientY - y) > 9 ||
            Math.abs(X("hand").scrollLeft - offset) > 4 ||
            Math.abs(window.scrollY - top) > 4 ||
            !card.contains(document.elementFromPoint(ev.clientX, ev.clientY))) {
            cancel();
            return;
        }
        clearTimeout(timer);
        press = null;
    }, true);
    document.addEventListener("contextmenu", (ev) => {
        const card = cardAt(ev.target);
        if (!card)
            return;
        ev.preventDefault();
        if (ev.pointerType === "touch" && blocked)
            return;
        cancel();
        if (!se.open)
            inspectCard(+card.dataset.a.split(":")[1]);
    }, true);
    document.addEventListener("keydown", (ev) => {
        const card = cardAt(ev.target);
        if (card && (ev.key === "i" || ev.key === "I" || ev.key === "F2")) {
            ev.preventDefault();
            inspectCard(+card.dataset.a.split(":")[1]);
        }
    });
    document.addEventListener("click", (ev) => {
        const card = cardAt(ev.target);
        if (!card || !ev.detail)
            return;
        const now = performance.now();
        if (card === blocked ||
            press ||
            now < Vs ||
            (lastTap &&
                now - lastTap.time < 300 &&
                Math.hypot(lastTap.x - ev.clientX, lastTap.y - ev.clientY) < 14)) {
            ev.preventDefault();
            ev.stopImmediatePropagation();
            return;
        }
        lastTap = { x: ev.clientX, y: ev.clientY, time: now };
    }, true);
}
function X(id) {
    return document.getElementById(id);
}
var Ut = X("app"), se = X("panel"), Rt = X("import"), te = null, g = freshSave(), Ee = !0, nt = !1, Oe = !1, ze = !1, D = -1, _ = -1, ue = "", Nt = "", As = 0, me = null, qe = Date.now(), qs = "", Vs = 0;
function toastMessage(e) {
    clearTimeout(As);
    let t = X("toast");
    ((t.textContent = e), (t.className = "show"), (As = window.setTimeout(() => (t.className = ""), 2600)));
}
try {
    let e = localStorage.getItem(Ze) ?? localStorage.getItem(Gt);
    if (e)
        try {
            g = parseSaveJSON(e);
        }
        catch {
            ze = !0;
        }
}
catch {
    Oe = !0;
}
nt = g.settings.muted;
function updateClock() {
    let e = Date.now();
    if (!Ee && !te && g.run && ke(g.run) && !document.hidden) {
        let t = Math.floor((e - qe) / 1e3);
        ((g.run.seconds += t), (qe += t * 1e3));
    }
    else
        qe = e;
}
function persist() {
    if ((updateClock(), recordCollection(g), !ze))
        try {
            (localStorage.setItem(Ze, JSON.stringify(g)), (Oe = !1));
        }
        catch {
            (Oe || toastMessage("自動保存できません。設定から書き出してください"), (Oe = !0));
        }
}
function renderGame() {
    let e = te ?? g.run;
    setAudio(g.settings, nt);
    let t = Ee || !e ? "title" : e.stage;
    ((document.body.dataset.stage = t), (document.body.dataset.speed = String(g.settings.speed)));
    let n = X("hand"), s = n?.scrollLeft || 0;
    if (Ee || !e)
        Ut.innerHTML = titleView(g, nt);
    else {
        e.combat &&
            !e.combat.enemies.some((o) => o.id === D && o.hp) &&
            (D = e.combat.enemies.find((o) => o.hp).id);
        let r = e.combat
            ? battleView(e, D, _)
            : e.stage === "map"
                ? $s(e)
                : e.stage === "loot"
                    ? rewardView(e, ue)
                    : ke(e)
                        ? roomView(e)
                        : resultView(e);
        if (((Ut.innerHTML = statusBar(e) + r), X("hand"))) {
            X("hand").scrollLeft = s;
            let o = document.querySelector(".hint");
            o.hidden = X("hand").scrollWidth <= X("hand").clientWidth;
        }
    }
    qs !== t && (window.scrollTo(0, 0), (qs = t));
}
function syncView() {
    (closePanel(), persist(), renderGame());
}
function closePanel() {
    me = null;
    (se.open && se.close(), (Nt = ""));
}
function openPanel(e, t, n = "", s = !1) {
    ((Nt = n),
        (se.className = s ? "large" : ""),
        (se.innerHTML = `<div class="modalHead"><h2>${e}</h2>${Ue("close", "x", "閉じる")}</div><div class="modalBody">${t}</div>`),
        se.open || se.showModal(),
        (se.scrollTop = 0));
}
var Je = (e) => '<div class="row">' + e + "</div>";
function confirmPanel(e, t, n, s) {
    openPanel(e, "<p>" + t + "</p>" + Je(l("close", "やめる") + l(n, s, "primary")));
}
function newRunDialog() {
    let e = ke(g.run);
    openPanel("新しく始める", `<form id="start">
 <label>探索者の名前 <small>任意</small><input id="name" placeholder="空欄でランダム" maxlength="16" autocomplete="off"></label>
 <label>攻略モード<select id="adventureMode"><option value="short">短縮攻略（20階）</option><option value="normal">通常攻略（40階・第5・6地域は仮）</option></select></label><p>同じSEEDの再現にはゲーム版・攻略モード・難易度を揃えてください。</p>
 <label>難易度<select id="difficulty"><option value="calm">凪　やさしい</option><option value="normal" selected>潮流　標準</option><option value="night">深淵　難しい</option></select></label>
 <fieldset class="firstWaveChoice"><legend>パック選択</legend><p>オリジナル単独、または戦術パックから２種以上を選択してください。オリジナルと戦術パックは同時に選べません。共通・地域・固有カードはそれぞれの入手条件で登場します。</p>
 ${Object.entries(firstWavePacks).map(([id, name]) => '<label><input type="checkbox" name="firstWavePack" value="' + id + '" ' + (id === 'original' ? 'checked' : '') + '>' + name + ' <small>所属カード ' + Object.values(firstWaveClassification).filter(c => c.packs.includes(id)).length + '種</small></label>').join("")}
 ${l("packsAll", "戦術パックを全選択", "link")}${l("packsNone", "戦術パックを全解除", "link")}<p id="packError" role="alert"></p></fieldset>
 <details><summary>シード指定</summary><label><input id="seed" inputmode="numeric" pattern="[0-9]{1,10}" placeholder="空欄でランダム"></label></details>
 ${e ? '<p class="warning">現在の冒険（' + g.run.floor + "階）を上書きします。記録と図鑑は残ります。</p>" : ""}
 ${ze ? '<p class="warning">読み込めない自動保存を上書きします。</p>' : ""}
 <button class="primary full" type="submit">${m("compass")}深淵へ潜る</button></form>`, "new");
}
function lesson(e) {
    let [t, n, s] = Os[e];
    openPanel(t, `<div class="lesson">${re(s)}<p>${n}</p></div>${Je(l("skipGuide", "スキップ") + `<span>${e + 1} / 3</span>` + l(e === 2 ? "skipGuide" : "teach:" + (e + 1), e === 2 ? "探索する" : "次へ", "primary"))}`, "tutorial");
}
function storeBackup() {
    try {
        let e = localStorage.getItem(Ze) ?? localStorage.getItem(Gt);
        e && localStorage.setItem(Ze + ".backup", e);
    }
    catch {
        g.run && downloadJSON();
    }
}
function readBackup() {
    if (memoryBackup)
        return memoryBackup;
    try {
        return localStorage.getItem(Ze + ".backup");
    }
    catch {
        return null;
    }
}
function optionsPanel() {
    let e = g.settings;
    openPanel("設定", `<label>音楽 <output id="musicNum">${e.music}</output><input id="music" type="range" value="${e.music}"></label>
 <label>効果音 <output id="sfxNum">${e.sfx}</output><input id="sfx" type="range" value="${e.sfx}"></label>
 <label>演出速度<select id="speed">${["スキップ", "通常", "高速"].map((t, n) => `<option value="${n}" ${e.speed === n ? "selected" : ""}>${t}</option>`).join("")}</select></label>
 <label><input type="checkbox" id="tutorial" ${e.tutorial ? "checked" : ""}> 新規開始時に遊び方を表示</label>
 ${controlSettings(e)}
 ${l("checkUpdate", "最新版を確認・更新", "full")}
 ${l("save", m("down") + "セーブ管理", "full")}
 <div class="footnote">Abyssal Crown　Ver. 2.8.0-dev.1 試作 ／ 更新ID 8271a26d</div>`, "settings");
}
let checkingUpdate = false;
async function checkForUpdate() {
    if (checkingUpdate)
        return;
    if (te) {
        toastMessage("模擬戦を終えてから更新してください");
        return;
    }
    if (!/^https?:$/.test(location.protocol)) {
        toastMessage("更新確認は公開サイトから利用できます");
        return;
    }
    checkingUpdate = true;
    openPanel("最新版の確認", '<p id="updateStatus" role="status">最新版を確認しています…</p>', "updating");
    const controller = new AbortController(), timer = window.setTimeout(() => controller.abort(), 12000);
    try {
        const url = new URL("./version.json", location.href);
        url.searchParams.set("check", String(Date.now()));
        const res = await fetch(url.toString(), { cache: "no-store", signal: controller.signal });
        if (!res.ok)
            throw Error("network");
        const info = await res.json();
        if (typeof info.buildId !== "string" || !/^[a-f0-9]{64}$/.test(info.buildId))
            throw Error("invalid");
        if (Nt !== "updating")
            return;
        if (info.buildId === "8271a26dbcfa856ebb816fdf51ce748475530bd9f3a4230ca0c4adbbc718621d") {
            if (Nt === "updating")
                X("updateStatus").textContent = "現在のバージョンは最新版です。";
            return;
        }
        if (ze) {
            if (Nt === "updating")
                X("updateStatus").textContent = "セーブを読み込めないため更新を中止しました。セーブ管理を確認してください。";
            return;
        }
        persist();
        if (Oe) {
            if (Nt === "updating")
                X("updateStatus").textContent = "セーブできなかったため更新を中止しました。セーブ管理から書き出してください。";
            return;
        }
        if (Nt === "updating")
            X("updateStatus").textContent = "セーブを保存して最新版を読み込んでいます…";
        const next = new URL(location.href);
        next.searchParams.set("ac_update", String(Date.now()));
        location.replace(next.toString());
    }
    catch {
        if (Nt === "updating")
            X("updateStatus").textContent = "最新版を確認できませんでした。通信を確認して、もう一度お試しください。";
    }
    finally {
        clearTimeout(timer);
        checkingUpdate = false;
    }
}
function runMenu(e) {
    openPanel("冒険の記録", `<b>${J(e.name)}　／　${Ne[e.difficulty]}</b>
 <p>第${e.floor}階　${kt(e.seconds)}　／　SEED ${e.seed}</p>
 <div class="menuList">${l("deck", m("deck") + "デッキ") + l("relics", m("gem") + "遺物") + l("book", m("book") + "図鑑") + l("help", m("help") + "遊び方") + l("stock", m("gem") + "素材庫") + l("history", m("feather") + "足跡") + l("settings", m("gear") + "設定") + l("save", m("down") + "セーブ管理")}</div>
 ${l("home", "タイトルへ戻る", "full")}<p>${Oe ? "自動保存できません。設定から書き出してください。" : "進行は自動保存されます。"}</p>`);
}
function logPanel(e) {
    let t = e.combat;
    openPanel("戦闘ログ", `<p>累計攻撃 ${t.attacksAll}枚　軽減 ${t.saved}　防壁 ${t.blocked}<br>一時効果　${t.buffs.map((n) => (k[n.tag] || E[n.tag]).name + " −" + n.amount).join("、") || "なし"}</p>
 ${t.log.map((n) => '<div class="log">' + J(n) + "</div>").join("")}`);
}
function enemyDetails(e, t) {
    let n = e.combat.enemies.find((o) => o.id === t), s = $[n.spec], r = (n.phase === 2 ? s.rage : s.moves).map(describeIntent).join(" → ");
    openPanel(playerText(s.name), `<b>予告　${intentPreview(n, e.stage !== "battle")}</b>
 <p>HP ${n.hp} / ${n.max}　防壁 ${n.block}　力＋${n.str}</p>
 <h3>行動パターン（基本値）</h3><p>${r}</p>
 <p>${s.rage ? "HP半分で第二形態。" : ""}${s.shell ? "開幕に防壁" + s.shell + "。" : ""}${e.stage === "battle" ? "封印で攻撃以外の効果が消える。" : "封印で攻撃以外の効果は半減（端数切上げ）。"}予告は難易度と状態変化を反映。</p>`);
}
function ringPanel(e) {
    let t = e.combat;
    openPanel("王剣の三環式", `<p>1ターンに1回切替可能。現在は「${tt[t.stance]}」。切替残り${+!t.switched}回。使用済み${t.played}枚。呼応${t.echo ? "使用済み" : echoAvailable(e) ? "可能" : "は対象なし"}。</p><p>${g.settings.autoRing ? "自動切替は3枚目の呼応式を使う直前のみ。主刃への復帰と呼応は手動。" : "手動切替中。設定で自動にできます。"}</p>
 <p>主刃は威力77。破壁は防壁破壊時の変換率75%。風迅は王剣の後の攻撃に＋10、次に＋5。</p>
 <p>2枚使ってから主刃を破壁へ切替えると、3枚目の王剣に主刃の威力も残る。呼応は山札か捨て札の王剣を手札に加える（戦闘ごとに1回）。</p>
 ${Je(["main", "break", "wind"].map((n) => l("mode:" + n, tt[n], n === t.stance ? "active" : "", t.switched || n === t.stance)).join(""))}
 ${l("echo", "呼応で王剣を引く", "full", t.echo || ![...t.pile, ...t.discard].some((n) => ownedCard(e, n).id === "C004"))}`);
}
function downloadJSON() {
    persist();
    let e = document.createElement("a");
    ((e.href = URL.createObjectURL(new Blob([JSON.stringify(g)], { type: "application/json" }))),
        (e.download = "AbyssalCrown-save.json"),
        e.click(),
        setTimeout(() => URL.revokeObjectURL(e.href), 1e4));
}
installControls();
se.addEventListener("cancel", (event) => {
    event.preventDefault();
    if (detailFrames.length)
        returnFromDetail();
    else
        closePanel();
});
Rt.onchange = async () => {
    const file = Rt.files?.[0];
    Rt.value = "";
    if (!file)
        return;
    try {
        if (file.size > 3000000)
            throw Error();
        const raw = await file.text();
        if (se.open && Nt === "save")
            checkSave(raw);
    }
    catch {
        checkSave("");
    }
};
se.addEventListener("input", (e) => {
    let t = e.target, n = t.id;
    if (Nt === "new" && t.name === "firstWavePack") {
        if (t.checked)
            document.querySelectorAll('input[name="firstWavePack"]').forEach(x => { if (t.value === "original" ? x.value !== "original" : x.value === "original")
                x.checked = false; });
        X("packError").textContent = "";
        return;
    }
    if (Nt === "catalog") {
        filterInput(t);
        return;
    }
    if (combatOptions.includes(n)) {
        g.settings[n] = t.value === "1";
        if (!g.settings.undo)
            forgetAction();
        _ = -1;
        persist();
        renderGame();
        return;
    }
    if (Nt === "vault" && ["vaultFilter", "vaultSort", "vaultSearch", "vaultFavoritesOnly"].includes(n)) {
        if (n === "vaultFilter")
            vaultFilter = t.value;
        else if (n === "vaultSort")
            vaultSort = t.value;
        else if (n === "vaultSearch")
            vaultSearch = t.value;
        else
            vaultFavoritesOnly = t.checked;
        const position = t.selectionStart;
        vaultPanel();
        if (n === "vaultSearch") {
            const search = document.getElementById(n);
            search.focus();
            search.setSelectionRange(position, position);
        }
        return;
    }
    if (n === "music" || n === "sfx")
        ((g.settings[n] = Number(t.value)), (X(n + "Num").textContent = t.value));
    else if (n === "speed")
        ((g.settings.speed = Number(t.value)), (document.body.dataset.speed = t.value));
    else if (n === "tutorial")
        g.settings.tutorial = t.checked;
    else
        return;
    persist();
});
se.addEventListener("submit", (e) => {
    if ((e.preventDefault(), Nt !== "new"))
        return;
    let selectedPacks;
    selectedPacks = Array.from(document.querySelectorAll('input[name="firstWavePack"]:checked')).map(x => x.value);
    if (!validNewPackSelection(selectedPacks)) {
        X("packError").textContent = "オリジナル単独、または戦術パックを２パック以上選択してください。";
        return;
    }
    let t = Number(X("seed").value) || crypto.getRandomValues(new Uint32Array(1))[0];
    (forgetAction(),
        (g.run || ze) && storeBackup(),
        startRun(g, X("name").value, t, X("difficulty").value, X("adventureMode").value, selectedPacks),
        (_ = D = -1),
        (ue = ""),
        (Ee = !1),
        (ze = !1),
        (qe = Date.now()),
        syncView(),
        playEffect("loot"),
        g.settings.tutorial && lesson(0));
});
function playFromHand(e, prior = D) {
    if (e !== undefined &&
        (!(te ?? g.run)?.combat?.hand.includes(e) ||
            !(te ?? g.run).combat.enemies.some((x) => x.id === D && x.hp)))
        return;
    let t = te ?? g.run, n = t.combat, s = t.hp, r = e && cardStats(ownedCard(t, e)).kind === "attack", o = e ? cardStats(ownedCard(t, e)) : null, a = D, i = e
        ? previewCard(t, ownedCard(t, e), n.enemies.find((c) => c.id === D)).hits.length
        : 0;
    if (!commitAction(e === undefined ? { kind: "end" } : { kind: "card", uid: e, target: D }, prior)) {
        if (activeInfinite && t.notice)
            toastMessage(t.notice);
        return;
    }
    if (te) {
        if (!t.hp || n.enemies.every((c) => !c.hp)) {
            if (activeInfinite)
                infiniteBattleComplete(t);
            else
                trialFinish(t, n);
            return;
        }
    }
    if (((_ = -1), (Vs = performance.now() + 125), syncView(), o?.id === "C004" && swordLight(), !t.combat)) {
        ((ue = ""), playEffect(t.hp ? "loot" : "hit"));
        return;
    }
    if (e) {
        if ((playEffect(r ? "hit" : "guard"), g.settings.speed && r && D === a)) {
            let c = document.querySelector(".target .portrait");
            if (c) {
                let f = document.createElement("div");
                if (((f.className = "float"), (f.textContent = "−" + n.damage), c.append(f), i > 1)) {
                    let u = document.createElement("span");
                    ((u.className = "combo"), (u.textContent = i + " ヒット"), c.append(u));
                }
                for (let u = 0; u < Math.min(4, i); u++) {
                    let d = document.createElement("div");
                    ((d.className = "slash"), d.style.setProperty("--i", String(u)), c.append(d));
                }
            }
        }
        r && a !== D && toastMessage(o.name + "　HP −" + n.damage);
    }
    else
        (playEffect(s > t.hp ? "hit" : "guard"),
            toastMessage("第" + n.turn + "ターン　" + (s > t.hp ? "HP −" + (s - t.hp) : "無傷")),
            (X("hand").scrollLeft = 0));
}
document.addEventListener("click", (e) => {
    let t = e.target.closest("button[data-a]");
    if (!t || t.disabled || !t.isConnected || (se.open && !se.contains(t)))
        return;
    let [n, s, r] = t.dataset.a.split(":"), o = te ?? g.run, a = Number(s);
    if (!(["play", "end", "select", "turn"].includes(n) && performance.now() < Vs))
        switch ((["play", "turn", "mute"].includes(n) || playEffect(), n)) {
            case "resultText": {
                if (!o)
                    break;
                const info = ["深淵の王冠 " + (o.stage === "win" ? "踏破" : "敗北"), activeInfinite ? "無限深淵 " + g.infinite.depth + "階" : modeName(o) + " " + o.floor + "階", Ne[o.difficulty], "選択パック " + packNames(o.packs), "SEED " + o.seed, "戦闘 " + o.battles + "回　使用 " + o.played + "枚　ダメージ " + o.damage, "カード " + o.deck.map(c => cardStats(c).name).join("、"), "遺物 " + (o.relics.map(id => E[id].name).join("、") || "なし"), "デッキコード", deckCode(runDeck(o, activeInfinite ? "endless" : o.stage === "win" ? "clear" : "unknown"))].join("\n");
                openPanel("結果テキスト", '<p>全文をコピーして共有できます。</p><textarea id="deckCodeOut" readonly rows="10" aria-label="結果テキスト">' + J(info) + '</textarea>' + l("vaultCopy", "全文コピー", "primary full") + '<p id="vaultCopyNote"></p>', "resultText");
                break;
            }
            case "infiniteAsk":
                if (!g.vault[a])
                    break;
                if (g.infinite)
                    confirmPanel("無限深淵を始める", "進行中の無限深淵を上書きします。通常の冒険と保管庫の原本は残ります。", "infiniteStart:" + a, "始める");
                else
                    beginInfinite(a);
                break;
            case "infiniteStart":
                beginInfinite(a);
                break;
            case "infiniteContinue":
                resumeInfinite();
                break;
            case "infiniteHome":
                leaveInfinite();
                break;
            case "infiniteSave":
                if (g.infinite && addVault(runDeck(g.infinite.run, "endless"), g.infinite.sourceName.slice(0, 30) + "（無限深淵）", "infinite"))
                    toastMessage("現在のデッキを保存しました");
                else
                    toastMessage("保管庫の空きやデッキ内容を確認してください");
                break;
            case "sandboxNew":
                sandboxReset();
                sandboxPanel();
                break;
            case "sandboxEdit":
                sandboxEdit(a);
                break;
            case "sandbox":
                sandboxPanel();
                break;
            case "sandboxAdd": {
                sandboxRemember();
                const id = document.getElementById("sandboxCard").value;
                const level = Number(document.getElementById("sandboxStage").value);
                const forge = document.getElementById("sandboxForge").value;
                if (!(g.seen.includes(id) || sandboxExtraCards.includes(id)) || !qt(id) || !O(0, 2)(level) || (forge && (!V[forge] || V[forge].card !== id || V[forge].level > level)) || sandboxCards.length >= 100 || (id === "C004" && sandboxCards.some(c => c.id === "C004")))
                    toastMessage("カードと特殊強化の組み合わせを確認してください");
                else {
                    sandboxCards.push({ id, upgradeLevel: level, forgeId: forge, perm: 0 });
                    sandboxPanel();
                }
                break;
            }
            case "sandboxRemove":
                sandboxRemember();
                if (sandboxCards[a]) {
                    sandboxCards.splice(a, 1);
                    sandboxPanel();
                }
                break;
            case "sandboxRelic":
                sandboxRemember();
                if ((g.seen.includes(s) || sandboxExtraRelics.includes(s)) && Vt(s)) {
                    sandboxRelics = sandboxRelics.includes(s) ? sandboxRelics.filter(x => x !== s) : [...sandboxRelics, s];
                    sandboxPanel();
                }
                break;
            case "sandboxSave": {
                const hp = Number(document.getElementById("sandboxHp").value);
                const name = document.getElementById("sandboxName").value;
                if (addVault(sandboxData(hp), name, "sandbox")) {
                    sandboxReset();
                    vaultPanel();
                    toastMessage("自由構築デッキを保存しました");
                }
                else
                    toastMessage("5枚以上・攻撃カード・HP・名前を確認してください");
                break;
            }
            case "trialSetup":
                trialSetup(a);
                break;
            case "trialStart": {
                const entry = g.vault[a];
                const number = (id) => Number(document.getElementById(id).value);
                if (!entry || !startTrial({ data: entry.data, enemy: number("trialEnemy"), elite: document.getElementById("trialElite").checked, hp: number("trialHp"), block: number("trialBlock"), seed: number("trialSeed") }))
                    toastMessage("敵のHP・防壁・SEEDを確認してください");
                break;
            }
            case "trialAgain":
                if (lastTrial)
                    startTrial(lastTrial);
                break;
            case "vault":
                vaultPanel();
                break;
            case "vaultOpen":
                vaultDetail(a);
                break;
            case "vaultCode":
                vaultCodePanel(a);
                break;
            case "vaultCopy":
                copyDeckCode();
                break;
            case "vaultImport":
                importDeckPanel();
                break;
            case "vaultCheck":
                previewDeckImport(document.getElementById("deckCodeIn").value);
                break;
            case "vaultAccept":
                if (pendingDeck && addVault(pendingDeck, document.getElementById("vaultName").value, "shared")) {
                    pendingDeck = null;
                    vaultPanel();
                    toastMessage("共有デッキを保存しました");
                }
                else
                    toastMessage("名前か保管数を確認してください");
                break;
            case "vaultSaveWin":
                if (g.run?.stage === "win")
                    openPanel("完成デッキを保存", '<p>現在の完成デッキのコピーを保管します。</p><label>名前<input id="vaultName" maxlength="40" value="' + J(g.run.name) + 'のデッキ"></label>' + l("vaultSaveNow", "保存", "primary full"), "vaultSave");
                break;
            case "vaultSaveNow":
                if (g.run?.stage === "win" && addVault(runDeck(g.run, "clear"), document.getElementById("vaultName").value, "self")) {
                    vaultPanel();
                    toastMessage("完成デッキを保存しました");
                }
                else
                    toastMessage("名前か保管数を確認してください");
                break;
            case "vaultDuplicate":
                if (g.vault[a] && addVault(g.vault[a].data, (g.vault[a].name + "（複製）").slice(0, 40), g.vault[a].origin)) {
                    vaultPanel();
                    toastMessage("デッキを複製しました");
                }
                else
                    toastMessage("保管庫の空きを確認してください");
                break;
            case "vaultFavorite":
                if (g.vault[a]) {
                    g.vault[a].favorite = !g.vault[a].favorite;
                    persist();
                    vaultDetail(a);
                }
                break;
            case "vaultRename": {
                const name = document.getElementById("vaultName").value.trim();
                if (g.vault[a] && name && name.length <= 40) {
                    g.vault[a].name = name;
                    persist();
                    vaultDetail(a);
                }
                else
                    toastMessage("名前を入力してください");
                break;
            }
            case "vaultDeleteAsk":
                if (g.vault[a])
                    confirmPanel("デッキを削除", J(g.vault[a].name) + "を保管庫から削除します。", "vaultDelete:" + a, "削除する");
                break;
            case "vaultDelete":
                if (g.vault[a]) {
                    g.vault.splice(a, 1);
                    persist();
                    vaultPanel();
                }
                break;
            case "undo":
                requestUndo();
                break;
            case "confirmUndo":
                undoAction(X("skipWarning").checked);
                break;
            case "save":
                savePanel();
                break;
            case "generate":
                generateCode();
                break;
            case "checkCode":
                checkSave(X("codeIn").value);
                break;
            case "saveText":
                downloadCode();
                break;
            case "copyCode":
                copyCode();
                break;
            case "detail":
                openDetail(s);
                break;
            case "contextDetail":
                openContextDetail(s);
                break;
            case "contextOwned": {
                const card = o && ownedCard(o, a);
                if (card) {
                    rememberDetailFrame();
                    showCard(card.id, formKey(card), card);
                }
                break;
            }
            case "contextVaultCard": {
                const card = g.vault[a]?.data.cards[Number(r)];
                if (card) {
                    const ref = { ...makeCard(card.id, Number(r) + 1, card.upgradeLevel, card.forgeId, "保管デッキ"), perm: card.perm };
                    rememberDetailFrame();
                    showCard(ref.id, formKey(ref), ref);
                }
                break;
            }
            case "contextPreviewCard": {
                const card = pendingDeck?.cards[a];
                if (card) {
                    const ref = { ...makeCard(card.id, a + 1, card.upgradeLevel, card.forgeId, "読み込み予定"), perm: card.perm };
                    rememberDetailFrame();
                    showCard(ref.id, formKey(ref), ref);
                }
                break;
            }
            case "detailBack":
                returnFromDetail();
                break;
            case "recipe":
                if (detailFrames.length)
                    rememberDetailFrame();
                showCard(V[s].card);
                jumpTo("recipe-" + s);
                break;
            case "material":
                if (detailFrames.length)
                    rememberDetailFrame();
                showMaterial(s);
                break;
            case "step":
                jumpTo("recipe-" + s);
                break;
            case "backIndex":
                renderCatalog(currentTab, true);
                break;
            case "reverse":
            case "kinds":
            case "resetFilters":
                changeFilters(n, s);
                break;
            case "cancelAim":
                _ = -1;
                renderGame();
                break;
            case "close":
                if (detailFrames.length)
                    returnFromDetail();
                else
                    closePanel();
                break;
            case "owned":
                if (Nt === "catalog") {
                    filters.deck.offset = se.scrollTop;
                    filters.deck.open = X("conditions").open;
                }
                showCard(ownedCard(o, a).id, formKey(ownedCard(o, a)), ownedCard(o, a));
                break;
            case "stock":
                filters.ore = newFilter();
                renderCatalog("ore");
                break;
            case "restore":
                checkSave(readBackup() || "");
                break;
            case "synthesis":
                openPanel("素材合成", recipesView(o));
                break;
            case "craft": {
                let i = ownedCard(o, a), c = nextRecipe(i);
                if (!c)
                    break;
                openPanel("合成の確認", comparePair(i, { ...i, forgeId: c.id }) +
                    recipeCost(c, o) +
                    "<p>所持金 " +
                    o.gold +
                    " G　王冠片 " +
                    o.crowns +
                    " 個</p>" +
                    Je(l("synthesis", "戻る") +
                        l("fuse:" + a + ":" + c.id, canCraft(o, i, c) ? "合成する" : "条件不足", "primary", !canCraft(o, i, c))));
                break;
            }
            case "fuse":
                craftCard(o, a, r) &&
                    (syncView(),
                        playEffect("loot"),
                        ownedCard(o, a).id === "C004" && swordLight(r === "resonance"),
                        toastMessage((r === "resonance" ? "三環式、完成　" : "") + o.notice));
                break;
            case "trade":
                openPanel("素材交換", tradeView(o, s));
                break;
            case "convert":
                confirmPanel("交換する", j[s] + "を2個消費して" + j[r] + "を1個入手。", "tradeNow:" + s + ":" + r, "交換する");
                break;
            case "tradeNow":
                exchangeOre(o, s, r) && (syncView(), toastMessage(j[r] + "を入手"));
                break;
            case "refine":
                confirmPanel("精錬された王冠片", "1個を消費し、この鍛冶場での強化回数を1回補充します。", "refineNow", "使用する");
                break;
            case "refineNow":
                refillForge(o) && syncView();
                break;
            case "tomb":
                confirmPanel("王の剣を抜く", "最大HP " + o.max + " から " + (o.max - 8) + " に減少。王剣と炉王剣冠を入手します。", "choose:0", "剣を抜く");
                break;
            case "conclude":
                finishAfterglow(g) && (syncView(), playEffect("loot"));
                break;
            case "new":
                newRunDialog();
                break;
            case "packsAll":
            case "packsNone":
                if (Nt === "new")
                    document.querySelectorAll('input[name="firstWavePack"]').forEach(x => { if (x.value !== "original")
                        x.checked = n === "packsAll";
                    else if (n === "packsAll")
                        x.checked = false; });
                break;
            case "downloads":
                openPanel("ゲーム本体", location.protocol !== "file:" ? '<a class="getfile" href="AbyssalCrown.html" download>ゲーム本体（HTML）</a><a class="getfile" href="AbyssalCrown-Play.zip" download>ゲーム本体（ZIP）</a>' : '<p>このHTMLはそのままオフラインで遊べます。</p>');
                break;
            case "teach":
                lesson(a);
                break;
            case "skipGuide":
                ((g.settings.tutorial = !1), syncView());
                break;
            case "continue":
                ke(o) && ((Ee = !1), (qe = Date.now()), renderGame());
                break;
            case "home":
                (forgetAction(), persist(), (Ee = !0), (_ = D = -1), (ue = ""), syncView());
                break;
            case "mute":
                ((nt = !nt),
                    (g.settings.muted = nt),
                    persist(),
                    setAudio(g.settings, nt),
                    playEffect(),
                    renderGame());
                break;
            case "settings":
                optionsPanel();
                break;
            case "checkUpdate":
                void checkForUpdate();
                break;
            case "export":
                downloadJSON();
                break;
            case "import":
                Rt.click();
                break;
            case "load":
                acceptSave();
                break;
            case "help":
                openPanel("遊び方", Es);
                break;
            case "book":
                renderCatalog((s || "card"));
                break;
            case "info":
                showCard(s);
                break;
            case "records":
                openPanel("冒険の記録", `<h3>挑戦 ${g.runs} 回　踏破 ${g.wins} 回</h3><h3>自己記録（攻略モード・難易度別）</h3>${g.bests.map(b => `<details><summary>${modeName(b)}　${Ne[b.difficulty]}</summary><p>${metricsText({ ...b, complete: true, totalTurns: 0, turnDamage: 0, turnHits: 0, turnEnergy: 0, turnRelics: 0 }).replace("　総ターン 0", "")}<br>最短踏破 ${b.minClearTurns === null ? "記録なし" : b.minClearTurns + "ターン"}</p></details>`).join("") || "<p>まだ記録はありません。</p>"}<h3>最近の冒険</h3>${g.records.map((i) => `<details><summary>${i.win ? "踏破" : "敗北"}　${J(i.name)}　${i.floor}階 ・ ${modeName(i)} ・ ${Ne[i.difficulty]}</summary><p>${J(i.date)}　${kt(i.seconds)}　SEED ${i.seed}<br>選択パック ${J(packNames(i.packs))}</p><p>戦闘 ${i.battles}　撃破 ${i.kills}　総ダメージ ${i.damage}　使用 ${i.played}枚</p><p>${i.metrics ? metricsText(i.metrics) : "旧記録のため詳細なし"}</p><h4>カード</h4>${i.deck.map(recordedCard).join("")}<h4>遺物</h4>${i.relics.map(recordedRelic).join("")}</details>`).join("") || "<p>冒険の結末がここに刻まれます。</p>"}`);
                break;
            case "practice": {
                o.stage === "win" &&
                    (forgetAction(),
                        (lastTrial = null),
                        (te = structuredClone(o)),
                        (te.trialHits = 0),
                        (te.mode = "short"),
                        (te.floor = 20),
                        (te.stage = "boss"),
                        (te.hp = te.max),
                        openBattle(te),
                        (_ = D = -1),
                        syncView(),
                        toastMessage("模擬戦　報酬・記録なし"));
                break;
            }
            case "leaveTrial":
                (forgetAction(), (te = null), (_ = D = -1), syncView());
                break;
            case "menu":
                activeInfinite ? openPanel("無限深淵", l("infiniteHome", "中断してタイトルへ", "full") + l("save", "セーブ管理", "full")) : te
                    ? openPanel("模擬戦", l("leaveTrial", "模擬戦を終了", "full") + l("help", "遊び方", "full"))
                    : runMenu(o);
                break;
            case "history":
                openPanel("足跡", o.history.map((i) => "<p>" + J(i) + "</p>").join("") || "<p>まだ探索を始めていません。</p>");
                break;
            case "relics":
                openPanel("所持遺物　" + o.relics.length, relicRows(o.relics, o));
                break;
            case "deck":
                renderCatalog("deck");
                break;
            case "zone": {
                let i = s, c = o.combat[i].map((f) => ownedCard(o, f));
                (i === "pile" && c.sort((f, u) => f.uid - u.uid),
                    openPanel({ pile: "山札（順不同）", out: "除外札", discard: "捨て札" }[i], cardRows(c)));
                break;
            }
            case "gear":
                ringPanel(o);
                break;
            case "mode":
                commitAction({ kind: "mode", stance: s }) && syncView();
                break;
            case "echo":
                commitAction({ kind: "echo" }) && (syncView(), toastMessage("王剣が呼応した"));
                break;
            case "route":
                openPanel("右端の候補を変更", Object.keys(Y)
                    .filter((i) => i !== "boss" && !o.choices.includes(i))
                    .map((i) => l("routeTo:" + i, Y[i][0], "full"))
                    .join(""));
                break;
            case "routeTo":
                changeRoute(o, s) && syncView();
                break;
            case "roll":
                reroll(o) && ((ue = ""), syncView());
                break;
            case "enter":
                forgetAction();
                enterRoom(o, s) && ((_ = D = -1), syncView());
                break;
            case "target":
                handleTarget(a);
                break;
            case "log":
                logPanel(o);
                break;
            case "inspectHand":
                inspectCard(a);
                break;
            case "select":
                handleHand(a);
                break;
            case "play":
                !g.settings.quick && _ !== -1 && playFromHand(_);
                break;
            case "end": {
                let i = o.combat, c = i.enemies.find((f) => f.hp);
                i.hand.some((f) => { const p = previewCard(o, ownedCard(o, f), c); return p.cost <= i.energy && !(p.xCost && !i.energy); })
                    ? confirmPanel("ターンを終了", "まだ使用できるカードがあります。手札を捨てて敵の行動に進みます。", "turn", "終了する")
                    : playFromHand();
                break;
            }
            case "turn":
                playFromHand();
                break;
            case "eliteFixed":
                if (o && claimEliteFixed(o, s === "take")) {
                    recordCollection(g);
                    syncView();
                    playEffect("loot");
                }
                break;
            case "takeRelic":
                if (o && claimEliteRelic(o, s)) {
                    recordCollection(g);
                    syncView();
                    playEffect("loot");
                }
                break;
            case "pick":
                ((ue = s), renderGame());
                break;
            case "claim":
                claimReward(o, ue) ? ((ue = ""), syncView(), playEffect("loot")) : activeInfinite && toastMessage(o.notice || "デッキが上限です。カードを見送れます。");
                break;
            case "skip":
                confirmPanel("カードを見送る", "このカード報酬を受け取らずに進みます。", "pass", "見送る");
                break;
            case "pass":
                claimReward(o, "skip") ? ((ue = ""), syncView()) : activeInfinite && toastMessage(o.notice || "これ以上進めません");
                break;
            case "choose":
                finishRoom(o, a) ? (syncView(), a >= 0 && playEffect("loot")) : activeInfinite && toastMessage(o.notice || "デッキの上限に達しています");
                break;
            case "purchase":
                confirmPanel("購入の確認", (k[s]?.name || E[s]?.name || (j[s] ? j[s] + "×" + shopMaterialQuantity(o) : "HPを25回復")) + "　" + ee(s, o) + " G", "buy:" + s, "購入");
                break;
            case "buy":
                purchaseItem(o, s) && (syncView(), playEffect("loot"), toastMessage("購入しました"));
                break;
            case "smith":
                openPanel(s === "up" ? "強化するカード" : "削除するカード", cardRows(o.deck, s));
                break;
            case "up":
            case "remove": {
                let i = ownedCard(o, a), c = cardStats(i);
                confirmPanel(n === "up" ? "強化の確認" : "削除の確認", n === "up"
                    ? comparePair(i, nextUpgrade(i)) +
                        (o.stage === "shop" ? "費用 " + ee("up") + " G" : "強化回数を1回消費")
                    : c.name + "をデッキから削除します。", "apply:" + a + ":" + n, n === "up" ? "強化する" : "削除する");
                break;
            }
            case "apply":
                smithCard(o, a, r === "remove")
                    ? (syncView(),
                        playEffect("loot"),
                        toastMessage(r === "remove" ? "カードを削除しました" : "強化しました"))
                    : openPanel("変更できません", "<p>攻撃カードを1枚以上、デッキを5枚以上残してください。</p>");
                break;
        }
});
document.addEventListener("visibilitychange", () => {
    (document.hidden && persist(), (qe = Date.now()));
});
window.addEventListener("pagehide", persist);
setInterval(() => {
    !document.hidden && !Ee && ke(g.run) && persist();
}, 15e3);
X("sky").innerHTML = Array.from({ length: 29 }, (e, t) => `<i style="left:${(t * 37) % 100}%;bottom:${(t * 71) % 103}%;animation-delay:-${t % 19}s;animation-duration:${11 + (t % 11)}s"></i>`).join("");
Ut.addEventListener("wheel", (e) => {
    let t = X("hand");
    if (t &&
        t.contains(e.target) &&
        t.scrollWidth > t.clientWidth &&
        Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        let n = t.scrollLeft;
        ((t.scrollLeft += e.deltaY), n !== t.scrollLeft && e.preventDefault());
    }
}, { passive: !1 });
renderGame();
(ze || Oe) &&
    openPanel("自動保存のお知らせ", "<p>" +
        (Oe
            ? "自動保存が使えません。設定からセーブデータを書き出してください。"
            : "自動保存を読み込めませんでした。設定からバックアップを読み込むか、新しく始めてください。") +
        "</p>");

})();