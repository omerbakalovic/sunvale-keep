(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  const WAVE_COUNTDOWN = 15;
  const EARLY_BONUS_MAX = 30;
  const CAMPAIGN_SAVE_KEY = "sunvale-campaign-v1";
  const STARTER_TECH_STARS = 2;
  const HERO_SUPPORT_UNLOCK_LEVEL = 3;
  const HERO_XP_RADIUS = 180;
  const HERO_LEVELS = [
    { xp: 0, maxHp: 240, damage: 22, armor: .15, novaDamage: 105 },
    { xp: 100, maxHp: 264, damage: 24, armor: .17, novaDamage: 112 },
    { xp: 300, maxHp: 288, damage: 26, armor: .19, novaDamage: 119 },
    { xp: 600, maxHp: 312, damage: 28, armor: .21, novaDamage: 126 },
    { xp: 1000, maxHp: 336, damage: 30, armor: .23, novaDamage: 133 },
    { xp: 1550, maxHp: 360, damage: 32, armor: .25, novaDamage: 140 }
  ];
  const WALK_PX_PER_FRAME = {
    hero: 10,
    soldier: 9,
    enemy: { sprout: 7, raider: 8, brute: 11, wisp: 8, harpy: 9, boss: 15 }
  };
  const ENEMY_LANE_PATTERNS = {
    1: [0],
    2: [-7, 7],
    3: [-10, 0, 10],
    4: [-8, 8, -8, 8],
    5: [-10, 0, 10, -8, 8],
    6: [-10, 0, 10, -10, 0, 10]
  };
  const ENEMY_ROW_BREAKS = {
    4: [2],
    5: [3],
    6: [3]
  };
  const ENEMY_FORMATIONS = {
    sprout: { sizes: [5, 6, 4], laneScale: 1.22, sameRowGap: .05, intraGap: .24, groupGap: 2 },
    raider: { sizes: [4, 5], laneScale: 1.18, sameRowGap: .05, intraGap: .23, groupGap: 1.85 },
    brute: { sizes: [3, 2], laneScale: 1.18, sameRowGap: .035, intraGap: .3, groupGap: 1.65 },
    wisp: { sizes: [5, 4, 6], laneScale: 1.18, sameRowGap: .045, intraGap: .17, groupGap: 1.8 },
    harpy: { sizes: [4, 5], laneScale: 1.3, sameRowGap: .05, intraGap: .2, groupGap: 1.7 },
    boss: { sizes: [1], laneScale: 0, sameRowGap: 0, intraGap: 0, groupGap: 1.4 }
  };
  const SPACED_SINGLE_FILE = {
    sizes: [1], laneScale: 0, sameRowGap: 0, intraGap: 0, groupGap: 1.15
  };
  const $ = (id) => document.getElementById(id);

  const ui = {
    lives: $("livesText"), coins: $("coinsText"), wave: $("waveText"),
    towerPanel: $("towerPanel"), towerChoices: $("towerChoices"), towerActions: $("towerActions"),
    panelEyebrow: $("panelEyebrow"), panelTitle: $("panelTitle"), panelDescription: $("panelDescription"),
    closePanel: $("closePanel"), startWave: $("startWaveBtn"), wavePreview: $("wavePreview"),
    earlyBonus: $("earlyBonus"), nextWaveInfo: $("nextWaveInfo"), waveCountdown: $("waveCountdown"),
    waveInfoLabel: $("waveInfoLabel"), waveButtonLabel: $("waveButtonLabel"),
    waveProgress: $("waveProgress"), waveProgressFill: $("waveProgressFill"), battleSubtitle: $("battleSubtitle"),
    heroCard: $("heroCard"), heroButton: $("heroButton"), heroLevel: $("heroLevel"),
    heroHealth: $("heroHealth"), heroXp: $("heroXp"), heroStatus: $("heroStatus"), heroHint: $("heroHint"),
    heroSkill: $("heroSkillButton"), heroSkillText: $("heroSkillText"),
    heroSupport: $("heroSupportButton"), heroSupportText: $("heroSupportText"), heroBanner: $("heroCommandBanner"),
    militia: $("militiaButton"), militiaCooldown: $("militiaCooldown"), militiaBanner: $("militiaCommandBanner"),
    startScreen: $("startScreen"), play: $("playBtn"), endScreen: $("endScreen"), restart: $("restartBtn"),
    campaignButton: $("campaignBtn"), endTech: $("endTechBtn"), nextLevel: $("nextLevelBtn"),
    campaignKicker: $("campaignKicker"), campaignTitle: $("campaignTitle"), campaignIntro: $("campaignIntro"),
    levelSelect: $("levelSelect"), openTechFromCampaign: $("openTechFromCampaign"),
    endEmblem: $("endEmblem"), endKicker: $("endKicker"), endTitle: $("endTitle"), endMessage: $("endMessage"),
    resultStars: $("resultStars"), resultKills: $("resultKills"), resultTime: $("resultTime"),
    pause: $("pauseBtn"), pauseScreen: $("pauseScreen"), speed: $("speedBtn"), sound: $("soundBtn"),
    resume: $("resumeBtn"), pauseRestart: $("pauseRestartBtn"), pauseCampaign: $("pauseCampaignBtn"),
    techButton: $("techBtn"), techBadge: $("techBadge"), techTree: $("techTree"), closeTech: $("closeTech"),
    techStars: $("techStars"), techBranches: $("techBranches"), resetTech: $("resetTech"), techHint: $("techHint"),
    toast: $("toast"), tooltip: $("tooltip"), bestScore: $("bestScore"),
    codexButton: $("codexBtn"), codex: $("enemyCodex"), codexGrid: $("codexGrid"), closeCodex: $("closeCodex"),
    enemyInspector: $("enemyInspector"), enemyInspectorContent: $("enemyInspectorContent"), closeEnemyInspector: $("closeEnemyInspector"),
    bossBar: $("bossBar"), bossFill: $("bossFill"), bossHp: $("bossHpText")
  };

  const towerTypes = {
    archer: {
      name: "Streličarski toranj", icon: "➹", sprite: "assets/tower-archer.png", cost: 85, color: "#4c9144", roof: "#276a3d",
      damage: 15, rate: .48, range: 170, projectileSpeed: 420, damageType: "physical",
      description: "Brze fizičke strijele pogađaju zemlju i zrak; slabije protiv teškog oklopa."
    },
    bomb: {
      name: "Bombni toranj", icon: "●", sprite: "assets/tower-bomb.png", cost: 135, color: "#a96d45", roof: "#6d4651",
      damage: 45, rate: 1.65, range: 155, projectileSpeed: 270, splash: 80, damageType: "explosive",
      description: "Eksplozivna šteta pogađa zemaljske skupine, ali ne može dosegnuti leteće mete."
    },
    mage: {
      name: "Magijski toranj", icon: "✧", sprite: "assets/tower-mage.png", cost: 120, color: "#536bb2", roof: "#294b86",
      damage: 38, rate: 1.15, range: 165, projectileSpeed: 390, magic: true, damageType: "magic",
      description: "Magijska šteta probija oklopljene, eterične i leteće neprijatelje."
    },
    barracks: {
      name: "Vojarna", icon: "⚔", sprite: "assets/tower-barracks.png", cost: 110, color: "#a8503d", roof: "#79382f",
      damage: 9, rate: .78, range: 105, soldiers: 2, soldierHp: 95, damageType: "melee",
      description: "Melee pješaci zaustavljaju zemaljske neprijatelje, ali ne mogu blokirati leteće."
    }
  };

  const towerSprites = {};
  Object.entries(towerTypes).forEach(([key, tower]) => {
    const image = new Image(); image.src = tower.sprite; towerSprites[key] = image;
  });
  const heroSprite = new Image();
  heroSprite.src = "assets/luma-sprites-v4-walk.png";
  const infantrySprite = new Image();
  infantrySprite.src = "assets/infantry-sprites-v4-walk.png";
  const enemySpritePaths = {
    sprout: "assets/enemy-sprout-sprites-v3-walk.png",
    raider: "assets/enemy-raider-sprites-v3-walk.png",
    brute: "assets/enemy-brute-sprites-v3-walk.png",
    wisp: "assets/enemy-wisp-sprites-v2-walk.png",
    harpy: "assets/enemy-harpy-sprites-v1.png",
    boss: "assets/enemy-boss-sprites-v2-walk.png"
  };
  const enemySprites = Object.fromEntries(Object.entries(enemySpritePaths)
    .map(([key, src]) => [key, Object.assign(new Image(), { src })]));

  const damageTypes = {
    melee: { name: "Melee", icon: "⚔" },
    physical: { name: "Strijele", icon: "➹" },
    explosive: { name: "Eksplozija", icon: "●" },
    magic: { name: "Magija", icon: "✦" }
  };
  const sourceDamageTypes = {
    soldier: "melee", militia: "melee", archer: "physical",
    bomb: "explosive", mage: "magic", hero: "magic", heroSkill: "magic"
  };

  const enemyTypes = {
    sprout: {
      name: "Trnčić", role: "Laka rojna jedinica", armor: "Bez oklopa",
      hp: 67, speed: 52, reward: 4, xp: 4, damage: 1, meleeDamage: 8, attackRate: 1,
      radius: 13, color: "#79a840", accent: "#d3da63",
      resistances: { melee: 0, physical: 0, explosive: -.15, magic: 0 },
      tip: "Bombe čiste velike grupe Trnčića vrlo brzo."
    },
    raider: {
      name: "Korjenjak", role: "Brzi lovac s korom", armor: "Laki oklop",
      hp: 121, speed: 69, reward: 6, xp: 7, damage: 1, meleeDamage: 11, attackRate: .82,
      radius: 15, color: "#8a563e", accent: "#e1a54f",
      resistances: { melee: .15, physical: .2, explosive: 0, magic: -.1 },
      tip: "Magija probija njegovu ojačanu koru."
    },
    brute: {
      name: "Mahovnik", role: "Oklopljeni tenk", armor: "Teški oklop",
      hp: 380, speed: 33, reward: 13, xp: 18, damage: 2, meleeDamage: 20, attackRate: 1.1,
      radius: 21, color: "#4e7150", accent: "#86a95b",
      resistances: { melee: .5, physical: .42, explosive: .25, magic: -.2 },
      tip: "Pješadija ga zadržava, ali magijski toranj ga najbrže ruši."
    },
    wisp: {
      name: "Sumrak", role: "Eterični brzi napadač", armor: "Eterično tijelo",
      hp: 106, speed: 102, reward: 7, xp: 9, damage: 1, meleeDamage: 13, attackRate: .6,
      radius: 12, color: "#805bb2", accent: "#e2a6ff",
      resistances: { melee: .25, physical: .35, explosive: .1, magic: -.25 },
      tip: "Strijele ga teško pogađaju; magija prekida njegovu eteričnu formu."
    },
    harpy: {
      name: "Harpija", role: "Leteći jurišnik", armor: "Leteća · nezaustavljiva",
      hp: 145, speed: 88, reward: 9, xp: 12, damage: 1, meleeDamage: 0, attackRate: 0,
      radius: 16, color: "#9b5b31", accent: "#f3c36d", flying: true, flightHeight: 34,
      resistances: { melee: 1, physical: 0, explosive: 1, magic: -.1 },
      tip: "Ne napada jedinice: samo leti prema izlazu. Zaustavi je strijelama, magijom ili Luminim moćima."
    },
    boss: {
      name: "Čuvar trnja", role: "Drevni oklopljeni boss", armor: "Drevni oklop",
      hp: 3220, speed: 25, reward: 150, xp: 120, damage: 8, meleeDamage: 34, attackRate: .68,
      radius: 34, color: "#3b5742", accent: "#e4544e", boss: true,
      resistances: { melee: .55, physical: .45, explosive: .35, magic: .05 },
      tip: "Gotovo sav oklop odbija melee i strijele; fokusiraj magijske kule."
    }
  };

  const TECH_NODES = [
    { id: "towerDamage", branch: "tower", tier: 1, cost: 1, requires: null, icon: "➹", name: "Ojačani projektili", effect: "+10% štete napadačkih tornjeva" },
    { id: "towerRange", branch: "tower", tier: 2, cost: 1, requires: "towerDamage", icon: "◎", name: "Dalekozori", effect: "+12 dometa napadačkih tornjeva" },
    { id: "towerSpeed", branch: "tower", tier: 3, cost: 2, requires: "towerRange", icon: "⚙", name: "Iskusne posade", effect: "8% brži napadi tornjeva" },
    { id: "unitHp", branch: "unit", tier: 1, cost: 1, requires: null, icon: "◆", name: "Kovani oklop", effect: "+15% HP pješadije i milicije" },
    { id: "unitDamage", branch: "unit", tier: 2, cost: 1, requires: "unitHp", icon: "⚔", name: "Borbena obuka", effect: "+12% melee štete jedinica" },
    { id: "unitVeterans", branch: "unit", tier: 3, cost: 2, requires: "unitDamage", icon: "⚑", name: "Sunčani stijeg", effect: "Brži napad, povratak i duži Zavjet" }
  ];

  const points = pairs => pairs.map(([x, y]) => ({ x, y }));
  const emberRoad = points([
    [560,350],[617,363],[672,370],[729,366],[777,350],[852,310],[898,289],
    [943,278],[982,277],[1020,287],[1056,302],[1115,334],[1155,344],[1205,349],[1310,347]
  ]);

  const frost = {
    id: "frost", number: 3, name: "Ledeni zavoj", subtitle: "Zimska zasjeda",
    description: "Led usporava kopnene mete za 40%. Pokrij plave zavoje bombama, a strijelce sačuvaj za harpije.",
    map: "assets/frost-map.png", heroSpawn: { x: 700, y: 318 },
    lives: 20, coins: 360, enemyScalePerWave: .065,
    entrances: [{ x: 42, y: 300, label: "LEDENI KLANAC" }],
    exit: { x: 1238, y: 395, label: "BRANI PREVOJ" },
    paths: [points([
      [-30,299],[80,301],[129,308],[165,323],[193,346],[212,373],[237,442],
      [258,472],[288,497],[322,512],[366,519],[413,511],[450,494],[486,461],
      [513,416],[550,337],[586,281],[626,239],[673,211],[714,192],[756,182],
      [799,183],[841,194],[877,216],[900,240],[914,271],[932,314],[951,344],
      [988,374],[1033,396],[1079,408],[1126,412],[1175,406],[1248,391],[1310,386]
    ])],
    iceSections: [[8, 12], [19, 23]],
    slots: points([
      [159,260],[164,390],[286,425],[386,465],[499,526],[495,331],[641,297],
      [660,161],[784,235],[853,142],[873,306],[1002,319],[1078,459],[1140,360]
    ]).map(slot => ({ ...slot, routeId: 0 })),
    waves: [
      [["sprout",16],["wisp",5]],
      [["raider",10],["sprout",16],["wisp",6]],
      [["brute",4],["wisp",10],["harpy",3,0,"single"]],
      [["sprout",24],["brute",5],["raider",12]],
      [["harpy",6],["wisp",14],["raider",16]],
      [["brute",9],["sprout",18],["wisp",12]],
      [["raider",16],["harpy",10],["wisp",18]],
      [["brute",12],["raider",16],["wisp",18]],
      [["wisp",20],["harpy",14],["brute",12]],
      [["brute",10],["boss",1],["wisp",22],["harpy",14],["raider",16]]
    ]
  };

  const ember = {
    id: "ember", number: 4, name: "Ždrijelo vatre", subtitle: "Opsada na dva fronta",
    description: "Napadi se smjenjuju između dva prilaza. Prati brojke na ulazima i spremi se za dva Čuvara u završnom valu.",
    map: "assets/ember-map.png", heroSpawn: { x: 636, y: 428 },
    lives: 20, coins: 405, enemyScalePerWave: .06,
    entrances: [{ x: 42, y: 219, label: "SJEVER" }, { x: 42, y: 514, label: "JUG" }],
    exit: { x: 1238, y: 348, label: "BRANI VRATA" },
    paths: [
      [...points([[-30,220],[132,215],[253,208],[340,210],[392,218],[438,234],[474,254],[501,280],[531,318]]), ...emberRoad],
      [...points([[-30,514],[169,511],[309,507],[366,497],[411,481],[455,458],[490,428],[522,389]]), ...emberRoad]
    ],
    slots: [
      ...points([[168,260],[327,163],[405,271],[525,244]]).map(slot => ({ ...slot, routeId: 0 })),
      ...points([[175,464],[329,453],[428,525],[548,438]]).map(slot => ({ ...slot, routeId: 1 })),
      ...points([[486,347],[635,316],[726,414],[791,281],[914,337],[1004,232],[1081,369],[1123,282]])
        .map(slot => ({ ...slot, routeId: 0 }))
    ],
    waves: [
      [["sprout",16,0],["raider",6,1],["harpy",2,1,"single"]],
      [["brute",3,1],["sprout",18,1],["wisp",8,0]],
      [["raider",14,0],["harpy",6,1,"single"],["sprout",14,0]],
      [["wisp",12,1],["brute",5,0],["harpy",6,0],["raider",10,1]],
      [["brute",7,1],["sprout",20,0],["harpy",8,1]],
      [["harpy",10,0],["wisp",16,1],["raider",20,0]],
      [["brute",10,"split"],["wisp",16,0],["harpy",10,1]],
      [["sprout",22,1],["brute",12,0],["wisp",18,1],["harpy",10,0]],
      [["harpy",16,"split"],["brute",12,1],["raider",18,0],["wisp",14,1]],
      [["brute",12,"split"],["boss",1,0],["boss",1,1],["harpy",16,"split"],["wisp",20,"split"]]
    ]
  };

  const LEVELS = [
    {
      id: "sunvale",
      number: 1,
      name: "Sunvale Keep",
      subtitle: "Obrana doline",
      description: "Jedan vijugavi prilaz vodi prema Sunčanoj jezgri. Idealno mjesto da usavršiš raspored kula i Lumine komande.",
      map: "assets/sunvale-map.png",
      heroSpawn: { x: 510, y: 387 },
      lives: 20,
      coins: 260,
      entrances: [{ x: 42, y: 302, label: "NEPRIJATELJI" }],
      exit: { x: 1238, y: 306, label: "BRANI IZLAZ" },
      paths: [[
        { x: -30, y: 301 }, { x: 116, y: 310 }, { x: 245, y: 345 },
        { x: 350, y: 325 }, { x: 417, y: 236 }, { x: 420, y: 163 },
        { x: 520, y: 151 }, { x: 607, y: 184 }, { x: 620, y: 304 },
        { x: 628, y: 423 }, { x: 694, y: 493 }, { x: 835, y: 523 },
        { x: 974, y: 518 }, { x: 1087, y: 459 }, { x: 1137, y: 356 },
        { x: 1212, y: 316 }, { x: 1310, y: 306 }
      ]],
      // Plac elipse dodiruju bankinu; nijedan plac ne stoji odvojen u travi.
      slots: [
        { x: 256, y: 397, routeId: 0 }, { x: 343, y: 234, routeId: 0 },
        { x: 481, y: 235, routeId: 0 }, { x: 679, y: 256, routeId: 0 },
        { x: 563, y: 404, routeId: 0 }, { x: 739, y: 448, routeId: 0 },
        { x: 1070, y: 531, routeId: 0 }, { x: 1067, y: 358, routeId: 0 }
      ],
      waves: [
        [["sprout", 14]], [["sprout", 20], ["raider", 4]],
        [["sprout", 16], ["raider", 12]], [["raider", 18], ["wisp", 8]],
        [["sprout", 20], ["brute", 6], ["raider", 10]],
        [["wisp", 20], ["raider", 16], ["brute", 4]],
        [["brute", 14], ["sprout", 24]],
        [["raider", 24], ["wisp", 20], ["brute", 8]],
        [["brute", 18], ["wisp", 24], ["raider", 16]],
        [["sprout", 16], ["raider", 12], ["brute", 10], ["wisp", 16], ["boss", 2]]
      ]
    },
    {
      id: "twinroad",
      number: 2,
      name: "Prijevoj Dvije Ceste",
      subtitle: "Dvostruki front",
      description: "Dvije neprijateljske kolone ulaze iz različitih pravaca i spajaju se kod starog raskršća. Harpije prelijeću blokade pješadije.",
      map: "assets/twinroad-pass-map-v1.png",
      heroSpawn: { x: 760, y: 515 },
      lives: 20,
      coins: 340,
      enemyScalePerWave: .06,
      entrances: [
        { x: 42, y: 184, label: "SJEVERNI PRILAZ" },
        { x: 420, y: 650, label: "JUŽNI PRILAZ" }
      ],
      exit: { x: 1238, y: 352, label: "BRANI PRIJELAZ" },
      paths: [
        [
          { x: -30, y: 184 }, { x: 100, y: 180 }, { x: 250, y: 196 },
          { x: 390, y: 238 }, { x: 520, y: 300 }, { x: 620, y: 342 },
          { x: 680, y: 360 }, { x: 805, y: 342 }, { x: 960, y: 345 },
          { x: 1110, y: 352 }, { x: 1310, y: 352 }
        ],
        [
          { x: 398, y: 750 }, { x: 410, y: 640 }, { x: 440, y: 565 },
          { x: 485, y: 495 }, { x: 560, y: 430 }, { x: 680, y: 360 },
          { x: 805, y: 342 }, { x: 960, y: 345 }, { x: 1110, y: 352 },
          { x: 1310, y: 352 }
        ]
      ],
      // Raspored prati ručno označene taktičke pozicije na mapi drugog nivoa.
      slots: [
        { x: 128, y: 130, routeId: 0 }, { x: 431, y: 289, routeId: 0 },
        { x: 432, y: 187, routeId: 0 }, { x: 556, y: 247, routeId: 0 },
        { x: 354, y: 612, routeId: 1 }, { x: 402, y: 511, routeId: 1 },
        { x: 526, y: 441, routeId: 1 },
        // Zaokruženi bomber kill-zone, pomjeren prema vrhu račvanja.
        { x: 625, y: 364, routeId: 0 },
        { x: 673, y: 279, routeId: 0 }, { x: 743, y: 405, routeId: 1 },
        { x: 879, y: 335, routeId: 0 }, { x: 1015, y: 401, routeId: 1 },
        { x: 1150, y: 299, routeId: 0 }
      ],
      waves: [
        [["sprout", 12, "split"], ["harpy", 2, "split", "single"]],
        [["sprout", 16, "split"], ["raider", 6, "split"], ["harpy", 4, "split", "single"]],
        [["raider", 12, "split"], ["sprout", 10, "split"], ["harpy", 6, "split", "single"]],
        [["brute", 4, "split"], ["sprout", 16, "split"], ["harpy", 8, "split"]],
        [["wisp", 10, "split"], ["raider", 14, "split"], ["harpy", 8, "split"]],
        [["brute", 8, "split"], ["sprout", 16, "split"], ["harpy", 10, "split"]],
        [["raider", 18, "split"], ["wisp", 12, "split"], ["harpy", 12, "split"]],
        [["brute", 10, "split"], ["wisp", 14, "split"], ["harpy", 14, "split"]],
        [["brute", 12, "split"], ["raider", 18, "split"], ["harpy", 16, "split"]],
        [["harpy", 18, "split"], ["brute", 12, "split"], ["wisp", 14, "split"], ["boss", 1, 0], ["boss", 1, 1]]
      ]
    },
    frost, ember
  ];

  const levelMaps = LEVELS.map(level => Object.assign(new Image(), { src: level.map }));
  let progress = loadCampaignProgress();
  let activeLevelIndex = Math.max(0, Math.min(LEVELS.length - 1, progress.selectedLevel || 0));
  let activeLevel = LEVELS[activeLevelIndex];
  let waves = activeLevel.waves;
  let paths = activeLevel.paths;
  let slots = [];
  let mapImage = levelMaps[activeLevelIndex];
  let pathSegments = [];
  let pathLengths = [];

  function buildPath() {
    pathSegments = paths.map(points => {
      let length = 0;
      const segments = [];
      for (let i = 0; i < points.length - 1; i++) {
        const a = points[i], b = points[i + 1];
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        segments.push({ a, b, len, start: length });
        length += len;
      }
      return segments;
    });
    pathLengths = pathSegments.map(segments =>
      segments.reduce((total, segment) => total + segment.len, 0)
    );
  }

  function pointOnPath(distance, routeId = 0) {
    const safeRoute = Math.max(0, Math.min(pathSegments.length - 1, routeId));
    const segments = pathSegments[safeRoute];
    const pathLength = pathLengths[safeRoute];
    const d = Math.max(0, Math.min(pathLength, distance));
    let seg = segments[segments.length - 1];
    for (const candidate of segments) {
      if (d <= candidate.start + candidate.len) { seg = candidate; break; }
    }
    const t = Math.max(0, Math.min(1, (d - seg.start) / seg.len));
    return {
      x: seg.a.x + (seg.b.x - seg.a.x) * t,
      y: seg.a.y + (seg.b.y - seg.a.y) * t,
      angle: Math.atan2(seg.b.y - seg.a.y, seg.b.x - seg.a.x)
    };
  }

  function nearestPointOnPath(point, preferredRoute = null) {
    const routeIds = preferredRoute === null
      ? pathSegments.map((_, index) => index)
      : [Math.max(0, Math.min(pathSegments.length - 1, preferredRoute))];
    const firstPoint = paths[routeIds[0]][0];
    let best = { x: firstPoint.x, y: firstPoint.y, angle: 0, distance: 0, gap: Infinity, routeId: routeIds[0] };
    for (const routeId of routeIds) {
      for (const seg of pathSegments[routeId]) {
        const dx = seg.b.x - seg.a.x, dy = seg.b.y - seg.a.y;
        const t = Math.max(0, Math.min(1, ((point.x - seg.a.x) * dx + (point.y - seg.a.y) * dy) / (seg.len * seg.len)));
        const x = seg.a.x + dx * t, y = seg.a.y + dy * t;
        const gap = Math.hypot(point.x - x, point.y - y);
        if (gap < best.gap) best = { x, y, angle: Math.atan2(dy, dx), distance: seg.start + seg.len * t, gap, routeId };
      }
    }
    return best;
  }

  let state;
  let audioContext = null;
  let soundEnabled = true;
  let toastTimer = null;
  let hoveredSlot = null;
  let hoveredHero = false;
  let hoveredEnemy = null;
  let codexPausedGame = false;
  let techPausedGame = false;
  let pointer = { x: 0, y: 0 };
  let lastTime = performance.now();

  function normalizeCampaignProgress(value = {}) {
    const knownTech = new Set(TECH_NODES.map(node => node.id));
    const tech = Array.isArray(value.tech)
      ? [...new Set(value.tech.filter(id => knownTech.has(id)))]
      : [];
    const bestStars = {};
    LEVELS.forEach(level => {
      const stars = Number(value.bestStars?.[level.id] || 0);
      bestStars[level.id] = Math.max(0, Math.min(3, Math.floor(stars)));
    });
    return {
      version: 1,
      selectedLevel: Math.max(0, Math.min(LEVELS.length - 1, Number(value.selectedLevel) || 0)),
      bestStars,
      tech
    };
  }

  function loadCampaignProgress() {
    try {
      return normalizeCampaignProgress(JSON.parse(localStorage.getItem(CAMPAIGN_SAVE_KEY) || "{}"));
    } catch {
      return normalizeCampaignProgress();
    }
  }

  function saveCampaignProgress() {
    try {
      localStorage.setItem(CAMPAIGN_SAVE_KEY, JSON.stringify(progress));
    } catch {
      // The campaign remains playable when storage is unavailable.
    }
  }

  function hasTech(id) {
    return progress.tech.includes(id);
  }

  function spentTechStars() {
    return TECH_NODES
      .filter(node => hasTech(node.id))
      .reduce((sum, node) => sum + node.cost, 0);
  }

  function earnedTechStars() {
    return STARTER_TECH_STARS
      + Object.values(progress.bestStars).reduce((sum, stars) => sum + stars, 0);
  }

  function availableTechStars() {
    return Math.max(0, earnedTechStars() - spentTechStars());
  }

  function configureLevel(index) {
    activeLevelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
    activeLevel = LEVELS[activeLevelIndex];
    progress.selectedLevel = activeLevelIndex;
    waves = activeLevel.waves;
    paths = activeLevel.paths;
    slots = activeLevel.slots.map((slot, id) => ({ ...slot, id, tower: null }));
    mapImage = levelMaps[activeLevelIndex];
    ui.battleSubtitle.textContent = activeLevel.subtitle;
    buildPath();
    saveCampaignProgress();
  }

  function resetState() {
    slots.forEach(s => s.tower = null);
    const heroSpawn = activeLevel.heroSpawn;
    state = {
      started: false, paused: false, ended: false, speed: 1,
      levelId: activeLevel.id,
      lives: activeLevel.lives, coins: activeLevel.coins, waveIndex: 0, waveActive: false,
      preparing: true, intermission: WAVE_COUNTDOWN, spawnQueue: [], spawnClock: 0,
      routeCounts: countByRoute(0),
      enemies: [], soldiers: [], projectiles: [], particles: [], floaters: [],
      selectedSlot: null, selectedTower: null, inspectedEnemy: null, kills: 0, elapsed: 0,
      flash: 0, airWarningShown: false,
      militiaMode: false, militiaCooldown: 0, militiaMax: 22,
      hero: {
        isHero: true, x: heroSpawn.x, y: heroSpawn.y, tx: heroSpawn.x, ty: heroSpawn.y,
        hp: HERO_LEVELS[0].maxHp, maxHp: HERO_LEVELS[0].maxHp, radius: 17,
        level: 1, xp: 0, cooldown: 0, selected: false, angle: 0,
        skillCooldown: 0, skillMax: 12, supportCooldown: 0, supportMax: 24,
        commandLife: 0, focusTargetId: null, blockTargetId: null,
        dead: false, respawnTimer: 0, respawnMax: 12, invulnerable: 0,
        disengageGrace: 0, combatTimer: 0, repositioning: false, hitFlash: 0,
        walkCycle: 0, footstepClock: 0, attackAnim: 0, castAnim: 0, moving: false
      }
    };
    updateHud();
    closePanel();
    ui.bossBar.classList.add("hidden");
    ui.endScreen.classList.add("hidden");
    ui.pauseScreen.classList.add("hidden");
    ui.codex.classList.add("hidden");
    ui.techTree?.classList.add("hidden");
    ui.enemyInspector.classList.add("hidden");
    ui.speed.textContent = "1×";
    ui.pause.textContent = "Ⅱ";
    ui.pause.setAttribute("aria-label", "Pauziraj igru");
    ui.tooltip.classList.add("hidden");
    hoveredEnemy = null; codexPausedGame = false; techPausedGame = false;
  }

  function getWaveQueue(index) {
    const queue = [];
    waves[index].forEach(([type, count, routeSpec = 0, formationMode = "default"], typeGroupIndex) => {
      const formation = formationMode === "single"
        ? SPACED_SINGLE_FILE
        : ENEMY_FORMATIONS[type];
      let remaining = count;
      let clusterIndex = 0;
      while (remaining > 0) {
        const clusterSize = Math.min(remaining, formation.sizes[clusterIndex % formation.sizes.length]);
        const routeId = routeSpec === "split"
          ? clusterIndex % paths.length
          : Math.max(0, Math.min(paths.length - 1, Number(routeSpec) || 0));
        const lanePattern = ENEMY_LANE_PATTERNS[clusterSize];
        const mirror = clusterIndex % 2 === 0 ? 1 : -1;
        const centerShift = formation.laneScale ? ((clusterIndex % 3) - 1) * 2 : 0;
        for (let memberIndex = 0; memberIndex < clusterSize; memberIndex++) {
          const laneBase = lanePattern[memberIndex] || 0;
          const endsRow = (ENEMY_ROW_BREAKS[clusterSize] || []).includes(memberIndex + 1);
          queue.push({
            type,
            clusterId: `${index}-${typeGroupIndex}-${clusterIndex}`,
            routeId,
            memberIndex,
            clusterSize,
            laneOffset: laneBase * formation.laneScale * mirror + centerShift,
            gap: memberIndex === clusterSize - 1
              ? (remaining > clusterSize ? formation.groupGap : .1)
              : endsRow ? formation.intraGap : formation.sameRowGap
          });
        }
        remaining -= clusterSize;
        clusterIndex++;
      }
      if (typeGroupIndex < waves[index].length - 1) queue.push({ wait: .75 });
    });
    return queue;
  }

  function countByRoute(index) {
    const counts = paths.map(() => 0);
    for (const spawn of getWaveQueue(index)) {
      if (spawn.type) counts[spawn.routeId]++;
    }
    return counts;
  }

  function waveLabel(index) {
    if (index >= waves.length) return "Završeno";
    return waves[index].map(([type, count]) => `${count} × ${enemyTypes[type].name}`).join("  •  ");
  }

  function startWave() {
    if (!state.started || state.paused || state.waveActive || state.ended || state.waveIndex >= waves.length) return;
    ensureAudio();
    const bonus = state.preparing ? 0 : Math.max(0, Math.round(EARLY_BONUS_MAX * state.intermission / WAVE_COUNTDOWN));
    if (bonus) {
      state.coins += bonus;
      addFloater(W - 175, 92, `+${bonus} rano!`, "#ffd44f", 1.2);
      showToast(`Hrabar početak: +${bonus} zlata`);
    }
    state.preparing = false;
    state.waveActive = true;
    state.spawnQueue = getWaveQueue(state.waveIndex);
    state.spawnClock = .2;
    state.intermission = 0;
    playSound("wave");
    updateHud();
  }

  function spawnEnemy(spawn) {
    const type = spawn.type;
    const base = enemyTypes[type];
    const scale = 1 + state.waveIndex * (activeLevel.enemyScalePerWave ?? .08);
    const routeId = Math.max(0, Math.min(paths.length - 1, spawn.routeId || 0));
    const pos = pointOnPath(0, routeId);
    const flightHeight = base.flightHeight || 0;
    const enemy = {
      id: Math.random(), type, routeId, x: pos.x, y: pos.y - flightHeight,
      groundX: pos.x, groundY: pos.y, angle: pos.angle,
      distance: 0, hp: Math.round(base.hp * scale), maxHp: Math.round(base.hp * scale),
      speed: base.speed, reward: base.reward, damage: base.damage, radius: base.radius,
      clusterId: spawn.clusterId, memberIndex: spawn.memberIndex,
      clusterSize: spawn.clusterSize, laneOffset: spawn.laneOffset || 0,
      hitFlash: 0, dead: false, walkCycle: ((spawn.memberIndex || 0) * 1.35 + Math.random() * .35) % 4,
      moving: true, attackAnim: 0, attackCooldown: 0, blocker: null, pathAngle: pos.angle,
      progress: 0
    };
    state.enemies.push(enemy);
    if (type === "harpy" && !state.airWarningShown) {
      state.airWarningShown = true;
      showToast("Harpije prelijeću blokade — gađaju ih Luma, strijelci i magija!");
    }
    if (base.boss) {
      ui.bossBar.classList.remove("hidden");
      playSound("boss");
      showToast("Čuvar trnja ulazi u dolinu!");
    }
  }

  function isFlying(enemy) {
    return Boolean(enemy && enemyTypes[enemy.type]?.flying);
  }

  function sourceCanHitEnemy(source, enemy) {
    return !isFlying(enemy) || source === "archer" || source === "mage"
      || source === "hero" || source === "heroSkill";
  }

  function towerCanTargetEnemy(towerType, enemy) {
    if (towerType === "barracks") return false;
    return sourceCanHitEnemy(towerType, enemy);
  }

  function enemyThreat(enemy) {
    return Math.max(0, Math.min(1, enemy.progress ?? enemy.distance / (pathLengths[enemy.routeId] || 1)));
  }

  function update(dt) {
    if (!state.started || state.paused || state.ended) return;
    if (!state.preparing) state.elapsed += dt;
    state.flash = Math.max(0, state.flash - dt * 3);

    if (state.waveActive) {
      state.spawnClock -= dt;
      if (state.spawnClock <= 0 && state.spawnQueue.length) {
        const next = state.spawnQueue.shift();
        if (next.wait) state.spawnClock = next.wait;
        else { spawnEnemy(next); state.spawnClock = next.gap; }
      }
    } else if (!state.preparing && state.waveIndex < waves.length) {
      state.intermission -= dt;
      if (state.intermission <= 0) startWave();
    }

    state.militiaCooldown = Math.max(0, state.militiaCooldown - dt);

    updateSoldiers(dt);
    updateEnemies(dt);
    updateTowers(dt);
    updateHero(dt);
    updateProjectiles(dt);
    updateParticles(dt);

    if (state.waveActive && state.spawnQueue.length === 0 && state.enemies.length === 0) completeWave();
    updateHud();
  }

  function releaseHeroBlock() {
    const hero = state.hero;
    state.enemies.forEach(enemy => {
      if (enemy.blocker === hero) enemy.blocker = null;
    });
    hero.blockTargetId = null;
  }

  function heroCanBlockEnemy(hero, enemy) {
    return !hero.dead
      && !isFlying(enemy)
      && !hero.repositioning
      && hero.disengageGrace <= 0
      && distance(hero, enemy) <= enemy.radius + hero.radius + 4;
  }

  function updateEnemies(dt) {
    const hero = state.hero;
    let heroBlock = state.enemies.find(enemy =>
      !enemy.dead && enemy.blocker === hero && heroCanBlockEnemy(hero, enemy)
    ) || null;
    hero.blockTargetId = heroBlock?.id || null;

    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      if (e.dead) { state.enemies.splice(i, 1); continue; }
      const oldX = e.x, oldY = e.y;
      e.hitFlash = Math.max(0, e.hitFlash - dt * 5);
      e.attackAnim = Math.max(0, (e.attackAnim || 0) - dt * 3.4);
      const soldierBlocker = state.soldiers.find(s =>
        !isFlying(e) && !s.dead && s.target === e && distance(s, e) <= e.radius + 13
      );
      let blocker = e.blocker;
      const validSoldierBlocker = blocker && blocker !== hero
        && !isFlying(e) && !blocker.dead && blocker.target === e && distance(blocker, e) <= e.radius + 15;
      if (isFlying(e)) {
        if (blocker === hero && heroBlock === e) heroBlock = null;
        blocker = null;
      } else if (soldierBlocker) {
        if (blocker === hero && heroBlock === e) heroBlock = null;
        blocker = soldierBlocker;
      } else if (blocker === hero && !heroCanBlockEnemy(hero, e)) {
        if (heroBlock === e) heroBlock = null;
        blocker = null;
      } else if (blocker && blocker !== hero && !validSoldierBlocker) {
        blocker = null;
      }
      if (!blocker && !heroBlock && heroCanBlockEnemy(hero, e)) {
        blocker = hero;
        heroBlock = e;
      }
      e.blocker = blocker;

      if (blocker) {
        e.moving = false;
        e.attackCooldown -= dt;
        if (e.attackCooldown <= 0) {
          const enemyStats = enemyTypes[e.type];
          e.attackAnim = 1;
          e.attackCooldown = enemyStats.attackRate;
          if (blocker === hero) {
            damageHero(enemyStats.meleeDamage, e);
          } else {
            blocker.hp -= enemyStats.meleeDamage;
            blocker.hitFlash = 1;
            if (blocker.hp <= 0) killSoldier(blocker);
          }
        }
      } else {
        e.moving = true;
        const onIce = !isFlying(e) && activeLevel.iceSections?.some(([start, end]) =>
          e.distance >= pathSegments[e.routeId][start].start && e.distance < pathSegments[e.routeId][end].start);
        e.distance += e.speed * dt * (onIce ? .6 : 1);
      }
      const pathLength = pathLengths[e.routeId];
      const pos = pointOnPath(e.distance, e.routeId);
      const entranceBlend = Math.min(1, e.distance / 58);
      const exitBlend = Math.min(1, Math.max(0, pathLength - e.distance) / 92);
      const laneBlend = Math.max(0, Math.min(entranceBlend, exitBlend));
      const easedLaneBlend = laneBlend * laneBlend * (3 - 2 * laneBlend);
      const laneOffset = e.laneOffset * easedLaneBlend;
      e.groundX = pos.x + Math.cos(pos.angle + Math.PI / 2) * laneOffset;
      e.groundY = pos.y + Math.sin(pos.angle + Math.PI / 2) * laneOffset;
      e.x = e.groundX;
      e.y = e.groundY - (enemyTypes[e.type].flightHeight || 0);
      e.progress = Math.max(0, Math.min(1, e.distance / pathLength));
      e.pathAngle = pos.angle;
      e.angle = blocker ? Math.atan2(blocker.y - e.y, blocker.x - e.x) : pos.angle;
      if (e.moving) {
        advanceWalkCycle(e, Math.hypot(e.x - oldX, e.y - oldY), WALK_PX_PER_FRAME.enemy[e.type]);
      } else {
        e.walkCycle = 0;
      }
      if (e.distance >= pathLength - 5) {
        e.dead = true;
        if (e.blocker === hero) {
          hero.blockTargetId = null;
        }
        e.blocker = null;
        if (hero.focusTargetId === e.id) {
          hero.focusTargetId = null;
          if (hero.repositioning) {
            hero.tx = hero.x;
            hero.ty = hero.y;
            hero.repositioning = false;
          }
        }
        state.lives = Math.max(0, state.lives - e.damage);
        burst(e.x, e.y, "#ef5b4e", 14, 1.2);
        addFloater(Math.min(W - 30, e.x), e.y - 12, `-${e.damage} ♥`, "#ff6f64", 1);
        playSound("leak");
        if (enemyTypes[e.type].boss) {
          const anotherBoss = state.enemies.some(candidate => candidate !== e && !candidate.dead && enemyTypes[candidate.type].boss);
          ui.bossBar.classList.toggle("hidden", !anotherBoss);
        }
        state.enemies.splice(i, 1);
        if (state.lives <= 0) endGame(false);
      }
    }
    hero.blockTargetId = !hero.dead && heroBlock && !heroBlock.dead && heroBlock.blocker === hero
      ? heroBlock.id : null;
  }

  function updateTowers(dt) {
    for (const slot of slots) {
      const tower = slot.tower;
      if (!tower) continue;
      tower.cooldown -= dt;
      tower.anim = Math.max(0, tower.anim - dt * 4);
      const stats = towerStats(tower);
      if (tower.type === "barracks") {
        tower.respawnClock = Math.max(0, (tower.respawnClock || 0) - dt);
        const unitGroup = state.soldiers.filter(s => !s.dead && s.homeId === slot.id);
        if (unitGroup.length < stats.soldiers && tower.respawnClock <= 0) {
          const used = new Set(unitGroup.map(s => s.index));
          const soldierIndex = Array.from({length:stats.soldiers},(_,i)=>i).find(i=>!used.has(i)) ?? 0;
          spawnSoldier(slot, tower, soldierIndex, stats);
          const veteranRespawn = hasTech("unitVeterans") ? .8 : 1;
          tower.respawnClock = (unitGroup.length === 0 ? .45 : 2.2) * veteranRespawn;
        }
        continue;
      }
      const airPriority = tower.targetPriority === "air" && (tower.type === "archer" || tower.type === "mage");
      let target = !airPriority && tower.cooldown > 0 && tower.target && !tower.target.dead
        && towerCanTargetEnemy(tower.type, tower.target)
        && distance(slot, tower.target) <= stats.range ? tower.target : null;
      if (!target) {
        target = state.enemies
          .filter(e => !e.dead && towerCanTargetEnemy(tower.type, e) && distance(slot, e) <= stats.range)
          .sort((a, b) => (airPriority ? Number(isFlying(b)) - Number(isFlying(a)) : 0)
            || enemyThreat(b) - enemyThreat(a))[0];
      }
      tower.target = target;
      if (target) tower.angle = Math.atan2(target.y - slot.y, target.x - slot.x);
      if (target && tower.cooldown <= 0) {
        fireTower(slot, tower, target, stats);
        tower.cooldown = stats.rate;
        tower.anim = 1;
      }
    }
  }

  function towerStats(tower) {
    const base = towerTypes[tower.type];
    const level = tower.level;
    const attackTower = tower.type !== "barracks";
    const damageMultiplier = attackTower
      ? (hasTech("towerDamage") ? 1.1 : 1)
      : (hasTech("unitDamage") ? 1.12 : 1);
    const hpMultiplier = !attackTower && hasTech("unitHp") ? 1.15 : 1;
    const rateMultiplier = attackTower
      ? (hasTech("towerSpeed") ? .92 : 1)
      : (hasTech("unitVeterans") ? .9 : 1);
    return {
      damage: Math.round(base.damage * (1 + (level - 1) * .48) * damageMultiplier),
      rate: base.rate * (1 - (level - 1) * .11) * rateMultiplier,
      range: base.range + (level - 1) * 15 + (attackTower && hasTech("towerRange") ? 12 : 0),
      splash: base.splash ? base.splash + (level - 1) * 8 : 0,
      soldiers: base.soldiers ? Math.min(3, base.soldiers + level - 1) : 0,
      soldierHp: base.soldierHp ? Math.round(base.soldierHp * (1 + (level - 1) * .45) * hpMultiplier) : 0
    };
  }

  function fireTower(slot, tower, target, stats) {
    const base = towerTypes[tower.type];
    const projectile = {
      x: slot.x, y: slot.y - 35, target, type: tower.type, damage: stats.damage,
      speed: base.projectileSpeed, splash: stats.splash,
      dead: false, trail: []
    };
    if (tower.type === "bomb") {
      const travelDistance = Math.hypot(target.x - projectile.x, target.y - projectile.y);
      Object.assign(projectile, {
        startX: projectile.x, startY: projectile.y, startGroundY: slot.y,
        impactX: target.x, impactY: target.y, elapsed: 0,
        duration: Math.max(.52, Math.min(.88, travelDistance / base.projectileSpeed * 1.25)),
        arcHeight: Math.min(115, 58 + travelDistance * .28),
        groundX: slot.x, groundY: slot.y, arcLift: 0, rotation: 0
      });
    }
    state.projectiles.push(projectile);
    playSound(tower.type);
  }

  function formationLane(index, count) {
    const lanes = count === 2 ? [-9, 9] : [-10, 0, 10];
    return lanes[index] ?? 0;
  }

  function barracksRally(slot, index, count) {
    const road = nearestPointOnPath(slot, slot.routeId);
    const ahead = 26 + index * 34;
    const point = pointOnPath(
      Math.min(pathLengths[road.routeId] - 25, road.distance + ahead),
      road.routeId
    );
    const lane = formationLane(index, count);
    return {
      x: point.x + Math.cos(point.angle + Math.PI / 2) * lane,
      y: point.y + Math.sin(point.angle + Math.PI / 2) * lane,
      angle: point.angle
    };
  }

  function engagementPoint(soldier, enemy) {
    const attackers = state.soldiers
      .filter(other => !other.dead && other.target === enemy)
      .sort((a,b) => a.id - b.id);
    const place = Math.max(0, attackers.indexOf(soldier));
    const lanes = [0, -14, 14, -7, 7, -21, 21];
    const lane = lanes[place % lanes.length];
    const rank = Math.floor(place / lanes.length);
    const enemyAngle = enemy.pathAngle ?? enemy.angle;
    const front = enemy.radius + 9 + rank * 15;
    return {
      x: enemy.x + Math.cos(enemyAngle) * front + Math.cos(enemyAngle + Math.PI / 2) * lane,
      y: enemy.y + Math.sin(enemyAngle) * front + Math.sin(enemyAngle + Math.PI / 2) * lane
    };
  }

  function clampToZone(point, center, radius) {
    const dx = point.x - center.x, dy = point.y - center.y;
    const gap = Math.hypot(dx,dy);
    if (gap <= radius || gap === 0) return point;
    return {x:center.x + dx/gap*radius, y:center.y + dy/gap*radius, angle:point.angle};
  }

  function chooseSoldierTarget(soldier, zoneCenter, zoneRadius) {
    return state.enemies
      .filter(enemy => !enemy.dead && !isFlying(enemy) && distance(enemy, zoneCenter) <= zoneRadius)
      .sort((a,b) => {
        const claimedA = state.soldiers.filter(other => other !== soldier && !other.dead && other.target === a).length;
        const claimedB = state.soldiers.filter(other => other !== soldier && !other.dead && other.target === b).length;
        const scoreA = enemyThreat(a) * 1000 - claimedA * 90 - distance(soldier,a) * .2 + (a.blocker === state.hero ? 110 : 0);
        const scoreB = enemyThreat(b) * 1000 - claimedB * 90 - distance(soldier,b) * .2 + (b.blocker === state.hero ? 110 : 0);
        return scoreB - scoreA;
      })[0] || null;
  }

  function spawnSoldier(slot, tower, index, stats) {
    const rally = barracksRally(slot, index, stats.soldiers);
    state.soldiers.push({
      id: Math.random(), homeId: slot.id, index, x: slot.x, y: slot.y,
      rx:rally.x, ry:rally.y, hp: stats.soldierHp, maxHp: stats.soldierHp,
      damage: stats.damage, rate: stats.rate, cooldown: Math.random() * .4,
      target: null, dead: false, hitFlash: 0, angle: rally.angle,
      walkCycle: index * 1.4, footstepClock: Math.random()*.25,
      groupSize:stats.soldiers, buffTimer: 0
    });
    burst(slot.x, slot.y, "#e6d7b1", 5, .45);
  }

  function releaseSoldierBlock(soldier) {
    state.enemies.forEach(enemy => {
      if (enemy.blocker === soldier) enemy.blocker = null;
    });
  }

  function updateSoldiers(dt) {
    for (let i = state.soldiers.length - 1; i >= 0; i--) {
      const s = state.soldiers[i];
      let zoneCenter = {x:s.rx,y:s.ry};
      let zoneRadius = 120;
      if (s.dead) {
        releaseSoldierBlock(s);
        state.soldiers.splice(i, 1); continue;
      }
      if (s.militia) {
        s.expire -= dt;
        if (s.expire <= 0) {
          s.dead = true;
          releaseSoldierBlock(s);
          burst(s.x, s.y, "#d6c39b", 6, .45); state.soldiers.splice(i, 1); continue;
        }
      } else {
        const slot = slots.find(home => home.id === s.homeId);
        if (!slot?.tower || slot.tower.type !== "barracks") {
          s.dead = true;
          releaseSoldierBlock(s);
          state.soldiers.splice(i, 1); continue;
        }
        const stats = towerStats(slot.tower);
        zoneCenter = slot;
        zoneRadius = stats.range;
        s.damage = stats.damage; s.rate = stats.rate;
        s.groupSize = stats.soldiers;
        const rally = clampToZone(barracksRally(slot, s.index, stats.soldiers), slot, stats.range - 5);
        s.rx = rally.x; s.ry = rally.y;
        if (s.maxHp !== stats.soldierHp) {
          const ratio = s.hp / s.maxHp; s.maxHp = stats.soldierHp; s.hp = Math.max(1, Math.round(s.maxHp * ratio));
        }
      }
      s.hitFlash = Math.max(0, s.hitFlash - dt * 5);
      s.buffTimer = Math.max(0, (s.buffTimer || 0) - dt);
      s.cooldown -= dt;
      if (!s.target || s.target.dead || isFlying(s.target) || distance(s.target, zoneCenter) > zoneRadius) {
        s.target = chooseSoldierTarget(s, zoneCenter, zoneRadius);
      }
      const desired = s.target ? engagementPoint(s, s.target) : {x:s.rx,y:s.ry};
      const destination = s.militia ? desired : clampToZone(desired, zoneCenter, zoneRadius - 5);
      const dx = destination.x - s.x, dy = destination.y - s.y;
      const gap = Math.hypot(dx,dy); const arrivalEpsilon = .5;
      if (gap > arrivalEpsilon) {
        const step = Math.min(gap, 72 * dt);
        s.x += dx/gap*step; s.y += dy/gap*step; s.angle = Math.atan2(dy,dx);
        if (gap - step <= arrivalEpsilon) {
          s.x = destination.x; s.y = destination.y;
          s.moving = false; s.walkCycle = 0;
        } else {
          s.moving = true; advanceWalkCycle(s, step, WALK_PX_PER_FRAME.soldier);
          s.footstepClock = (s.footstepClock||0) - dt;
          if(s.footstepClock<=0){
            state.particles.push({x:s.x,y:s.y,vx:-8+Math.random()*16,vy:-5-Math.random()*8,life:.28,maxLife:.28,color:"#d7bd82",size:1.2+Math.random()*1.3});
            s.footstepClock=.28;
          }
        }
      } else {
        s.x = destination.x; s.y = destination.y; s.moving = false;
        s.walkCycle = 0;
        if (s.target) s.angle = Math.atan2(s.target.y-s.y,s.target.x-s.x);
        if (s.target && s.cooldown <= 0) {
          const blessed = s.buffTimer > 0;
          damageEnemy(s.target, s.damage * (blessed ? 1.2 : 1), s.militia ? "militia" : "soldier");
          s.cooldown = s.rate * (blessed ? .85 : 1); s.hitAnim = 1;
          playSound("soldier");
        }
      }
      s.hitAnim = Math.max(0, (s.hitAnim || 0) - dt * 3.6);
    }
  }

  function killSoldier(soldier) {
    if (soldier.dead) return;
    soldier.dead = true;
    releaseSoldierBlock(soldier);
    burst(soldier.x, soldier.y, "#c9bea1", 9, .7);
    addFloater(soldier.x, soldier.y - 20, "Pao!", "#f0d6b4", .7);
    const home = slots.find(slot => slot.id === soldier.homeId);
    const respawnDelay = 4.5 * (hasTech("unitVeterans") ? .8 : 1);
    if (home?.tower) home.tower.respawnClock = Math.max(home.tower.respawnClock || 0, respawnDelay);
  }

  function setMilitiaMode(active) {
    if (!state.started || state.ended || state.militiaCooldown > 0) active = false;
    state.militiaMode = active;
    if (active) {
      setHeroSelected(false);
      closePanel();
      showToast("Klikni bilo gdje na mapi za raspoređivanje milicije");
    }
    updateHud();
  }

  function spawnMilitia(point) {
    if (!state.militiaMode || state.militiaCooldown > 0) return;
    const x = Math.max(35, Math.min(W - 35, point.x));
    const y = Math.max(75, Math.min(H - 40, point.y));
    const positions = [{x:-18,y:7},{x:0,y:-7},{x:18,y:7}];
    const militiaHp = Math.round(72 * (hasTech("unitHp") ? 1.15 : 1));
    const militiaDamage = Math.round(8 * (hasTech("unitDamage") ? 1.12 : 1));
    const militiaRate = .82 * (hasTech("unitVeterans") ? .9 : 1);
    const militiaDuration = 18 + (hasTech("unitVeterans") ? 4 : 0);
    positions.forEach((offset,index) => state.soldiers.push({
      id: Math.random(), homeId: null, index, militia: true,
      x, y, rx:x+offset.x, ry:y+offset.y,
      hp:militiaHp, maxHp:militiaHp, damage:militiaDamage, rate:militiaRate, cooldown:index*.12,
      target:null, dead:false, hitFlash:0, angle:0, walkCycle:Math.random()*Math.PI*2,
      footstepClock:index*.07, groupSize:positions.length, expire:militiaDuration, buffTimer:0
    }));
    state.militiaMode = false;
    state.militiaCooldown = state.militiaMax;
    burst(x,y,"#fff0b0",22,1.1);
    addFloater(x,y-35,"Milicija!","#fff0a5",1.1);
    playSound("reinforce");
    updateHud();
  }

  function heroStats(hero = state.hero) {
    return HERO_LEVELS[Math.max(0, Math.min(HERO_LEVELS.length - 1, hero.level - 1))];
  }

  function downHero() {
    const hero = state.hero;
    if (hero.dead) return;
    hero.dead = true;
    hero.hp = 0;
    hero.respawnTimer = hero.respawnMax;
    hero.tx = hero.x;
    hero.ty = hero.y;
    hero.moving = false;
    hero.repositioning = false;
    hero.focusTargetId = null;
    hero.attackAnim = 0;
    hero.castAnim = 0;
    hero.walkCycle = 0;
    releaseHeroBlock();
    setHeroSelected(false);
    burst(hero.x, hero.y - 12, "#ffd76a", 24, 1.4);
    burst(hero.x, hero.y, "#6b4637", 12, .9);
    addFloater(hero.x, hero.y - 45, "Luma je pala!", "#ffd5b0", 1.2);
    playSound("down");
    updateHud();
  }

  function respawnHero() {
    const hero = state.hero;
    const stats = heroStats(hero);
    const heroSpawn = activeLevel.heroSpawn;
    hero.dead = false;
    hero.respawnTimer = 0;
    hero.hp = stats.maxHp;
    hero.maxHp = stats.maxHp;
    hero.x = heroSpawn.x;
    hero.y = heroSpawn.y;
    hero.tx = heroSpawn.x;
    hero.ty = heroSpawn.y;
    hero.invulnerable = 1.5;
    hero.disengageGrace = 0;
    hero.combatTimer = 0;
    hero.cooldown = 0;
    hero.moving = false;
    hero.repositioning = false;
    hero.blockTargetId = null;
    hero.focusTargetId = null;
    hero.walkCycle = 0;
    burst(hero.x, hero.y - 8, "#fff09a", 32, 1.6);
    state.particles.push({
      x: hero.x, y: hero.y, vx: 0, vy: 0,
      life: .75, maxLife: .75, color: "#ffe67b", size: 70, ring: true
    });
    addFloater(hero.x, hero.y - 48, "Luma se vratila!", "#fff1a3", 1.2);
    playSound("complete");
  }

  function damageHero(amount) {
    const hero = state.hero;
    if (hero.dead || hero.invulnerable > 0) return 0;
    const dealt = Math.max(1, Math.round(amount * (1 - heroStats(hero).armor)));
    hero.hp = Math.max(0, hero.hp - dealt);
    hero.hitFlash = 1;
    hero.combatTimer = 4;
    addFloater(hero.x, hero.y - 44, `-${dealt}`, "#ffb59f", .72);
    if (hero.hp <= 0) downHero();
    return dealt;
  }

  function grantHeroXp(amount) {
    const hero = state.hero;
    if (amount <= 0 || hero.level >= HERO_LEVELS.length) return;
    hero.xp += amount;
    let leveledUp = false;
    while (hero.level < HERO_LEVELS.length && hero.xp >= HERO_LEVELS[hero.level].xp) {
      const previousMaxHp = hero.maxHp;
      hero.level++;
      const stats = heroStats(hero);
      hero.maxHp = stats.maxHp;
      if (!hero.dead) hero.hp = Math.min(hero.maxHp, hero.hp + hero.maxHp - previousMaxHp);
      leveledUp = true;
    }
    if (leveledUp) {
      if (!hero.dead) {
        burst(hero.x, hero.y - 10, "#fff09a", 28, 1.5);
        state.particles.push({
          x: hero.x, y: hero.y, vx: 0, vy: 0,
          life: .7, maxLife: .7, color: "#ffe477", size: 62, ring: true
        });
        addFloater(hero.x, hero.y - 52, `Razina ${hero.level}!`, "#fff2a0", 1.25);
      }
      showToast(`Luma je dostigla razinu ${hero.level}`);
      playSound("complete");
    }
  }

  function updateHero(dt) {
    const h = state.hero;
    h.skillCooldown = Math.max(0, h.skillCooldown - dt);
    h.supportCooldown = Math.max(0, h.supportCooldown - dt);
    h.commandLife = Math.max(0, h.commandLife - dt);
    h.attackAnim = Math.max(0, (h.attackAnim || 0) - dt * 2.8);
    h.castAnim = Math.max(0, (h.castAnim || 0) - dt * 1.45);
    h.hitFlash = Math.max(0, (h.hitFlash || 0) - dt * 5);
    h.invulnerable = Math.max(0, h.invulnerable - dt);
    h.disengageGrace = Math.max(0, h.disengageGrace - dt);
    h.combatTimer = Math.max(0, h.combatTimer - dt);

    if (h.dead) {
      h.respawnTimer = Math.max(0, h.respawnTimer - dt);
      h.moving = false;
      h.walkCycle = 0;
      if (h.respawnTimer <= 0) respawnHero();
      return;
    }

    const stats = heroStats(h);
    if (h.combatTimer <= 0 && h.hp < h.maxHp) {
      h.hp = Math.min(h.maxHp, h.hp + h.maxHp * .03 * dt);
    }

    let focusTarget = state.enemies.find(enemy => !enemy.dead && enemy.id === h.focusTargetId) || null;
    if (!focusTarget) h.focusTargetId = null;
    const blockingTarget = state.enemies.find(enemy =>
      !enemy.dead && enemy.id === h.blockTargetId && enemy.blocker === h
    ) || null;

    if (focusTarget && !blockingTarget) {
      const focusDistance = distance(h, focusTarget);
      if (focusDistance > 112) {
        const stopDistance = 94;
        const dx = focusTarget.x - h.x;
        const dy = focusTarget.y - h.y;
        h.tx = Math.max(35, Math.min(W - 35, focusTarget.x - dx / focusDistance * stopDistance));
        h.ty = Math.max(75, Math.min(H - 45, focusTarget.y - dy / focusDistance * stopDistance));
        h.repositioning = true;
      } else if (h.repositioning) {
        h.tx = h.x;
        h.ty = h.y;
        h.repositioning = false;
      }
    }

    const dx = h.tx - h.x;
    const dy = h.ty - h.y;
    const dist = Math.hypot(dx, dy);
    const movementLocked = h.castAnim > 0;
    if (!movementLocked && dist > .5) {
      const move = Math.min(dist, 118 * dt);
      h.x += dx / dist * move;
      h.y += dy / dist * move;
      h.angle = Math.atan2(dy, dx);
      if (dist - move <= .5) {
        h.x = h.tx;
        h.y = h.ty;
        h.moving = false;
        h.repositioning = false;
        h.walkCycle = 0;
      } else {
        h.moving = true;
        advanceWalkCycle(h, move, WALK_PX_PER_FRAME.hero);
        h.footstepClock -= dt;
        if (h.footstepClock <= 0) {
          state.particles.push({
            x: h.x, y: h.y, vx: -7 + Math.random() * 14, vy: -5 - Math.random() * 7,
            life: .3, maxLife: .3, color: "#e1c98d", size: 1.5 + Math.random() * 1.5
          });
          h.footstepClock = .26;
        }
      }
    } else {
      h.moving = false;
      h.walkCycle = 0;
      if (!movementLocked && dist <= .5) {
        h.x = h.tx;
        h.y = h.ty;
        h.repositioning = false;
      }
    }

    h.cooldown -= dt;
    focusTarget = state.enemies.find(enemy => !enemy.dead && enemy.id === h.focusTargetId) || null;
    const target = blockingTarget
      || (focusTarget && distance(h, focusTarget) < 132 ? focusTarget : null)
      || state.enemies
        .filter(enemy => !enemy.dead && distance(h, enemy) < 132)
        .sort((a, b) => enemyThreat(b) - enemyThreat(a))[0];
    if (target && h.cooldown <= 0 && !h.moving && h.castAnim <= 0) {
      h.angle = Math.atan2(target.y - h.y, target.x - h.x);
      state.projectiles.push({
        x: h.x, y: h.y - 18, target, type: "hero",
        damage: stats.damage, speed: 520, dead: false, trail: []
      });
      h.cooldown = .68;
      h.attackAnim = 1;
      h.combatTimer = 4;
      playSound("hero");
    }
  }

  function updateProjectiles(dt) {
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const p = state.projectiles[i];
      if (p.dead) { state.projectiles.splice(i, 1); continue; }
      if (p.type === "bomb") {
        if (p.target && !p.target.dead) {
          p.impactX = p.target.x;
          p.impactY = p.target.y;
        }
        const oldX = p.x, oldY = p.y;
        p.elapsed = Math.min(p.duration, p.elapsed + dt);
        const t = p.elapsed / p.duration;
        p.groundX = p.startX + (p.impactX - p.startX) * t;
        p.groundY = p.startGroundY + (p.impactY - p.startGroundY) * t;
        p.arcLift = 4 * p.arcHeight * t * (1 - t);
        p.x = p.startX + (p.impactX - p.startX) * t;
        p.y = p.startY + (p.impactY - p.startY) * t - p.arcLift;
        p.rotation = Math.atan2(p.y - oldY, p.x - oldX);
        p.trail.push({ x: oldX, y: oldY });
        if (p.trail.length > 7) p.trail.shift();
        if (t >= 1) {
          impactProjectile(p);
          state.projectiles.splice(i, 1);
        }
        continue;
      }
      if (!p.target || p.target.dead) { state.projectiles.splice(i, 1); continue; }
      const dx = p.target.x - p.x, dy = p.target.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (p.type === "mage" || p.type === "hero") {
        p.trail.push({ x: p.x, y: p.y, life: .25 });
        if (p.trail.length > 7) p.trail.shift();
      }
      if (dist <= p.speed * dt + p.target.radius) {
        impactProjectile(p);
        state.projectiles.splice(i, 1);
      } else {
        p.x += dx / dist * p.speed * dt;
        p.y += dy / dist * p.speed * dt;
      }
    }
  }

  function impactProjectile(p) {
    const isBomb = p.type === "bomb";
    if (!isBomb && (!p.target || p.target.dead)) return;
    const impactX = isBomb ? p.impactX : p.target.x;
    const impactY = isBomb ? p.impactY : p.target.y;
    if (p.splash) {
      state.enemies.filter(e =>
        !e.dead && sourceCanHitEnemy(p.type, e)
        && Math.hypot(e.x - impactX, e.y - impactY) <= p.splash
      )
        .forEach(e => damageEnemy(e, p.damage, p.type));
      burst(impactX, impactY, "#f2a34b", 28, 2);
      burst(impactX, impactY, "#5b4b42", 12, 1.25);
      state.particles.push({
        x: impactX, y: impactY, vx: 0, vy: 0,
        life: .42, maxLife: .42, color: "#ffd27b",
        size: p.splash * 1.05, ring: true
      });
      state.particles.push({
        x: impactX, y: impactY, vx: 0, vy: 0,
        life: .3, maxLife: .3, color: "#fff1b0",
        size: p.splash * .62, ring: true
      });
      state.flash = Math.max(state.flash, .1);
    } else {
      damageEnemy(p.target, p.damage, p.type);
    }
    if (p.type === "mage") burst(impactX, impactY, "#a78bea", 8, .9);
    if (p.type === "hero") burst(impactX, impactY, "#ffcf55", 4, .6);
  }

  function damageTypeForSource(source) {
    return sourceDamageTypes[source] || "physical";
  }

  function damageEnemy(enemy, amount, source) {
    if (enemy.dead || !sourceCanHitEnemy(source, enemy)) return 0;
    const damageType = damageTypeForSource(source);
    const resistance = enemyTypes[enemy.type].resistances[damageType] || 0;
    const dealt = Math.max(1, Math.round(amount * (1 - resistance)));
    enemy.hp -= dealt;
    enemy.hitFlash = 1;
    if (source === "hero" || source === "heroSkill") state.hero.combatTimer = 4;
    if (Math.random() < .32 || amount >= 40) {
      const marker = resistance >= .25 ? "↓" : resistance < 0 ? "!" : "";
      const color = damageType === "magic" ? "#d9c4ff" : damageType === "explosive" ? "#ffd49a" : "#fff2bc";
      addFloater(enemy.x, enemy.y - enemy.radius, `-${dealt}${marker}`, color, .7);
    }
    if (enemy.hp <= 0) killEnemy(enemy, source);
    return dealt;
  }

  function killEnemy(enemy, source) {
    if (enemy.dead) return;
    enemy.dead = true;
    if (enemy.blocker === state.hero) state.hero.blockTargetId = null;
    enemy.blocker = null;
    if (state.hero.focusTargetId === enemy.id) {
      state.hero.focusTargetId = null;
      if (state.hero.repositioning) {
        state.hero.tx = state.hero.x;
        state.hero.ty = state.hero.y;
        state.hero.repositioning = false;
      }
    }
    const heroEarnedKill = source === "hero" || source === "heroSkill";
    const heroSupportedKill = !state.hero.dead && distance(state.hero, enemy) <= HERO_XP_RADIUS;
    if (heroEarnedKill || heroSupportedKill) grantHeroXp(enemyTypes[enemy.type].xp);
    state.coins += enemy.reward;
    state.kills++;
    burst(enemy.x, enemy.y, enemyTypes[enemy.type].accent, enemyTypes[enemy.type].boss ? 28 : 10, enemyTypes[enemy.type].boss ? 2 : 1);
    addFloater(enemy.x, enemy.y - 15, `+${enemy.reward}`, "#ffd34e", .9);
    if (enemyTypes[enemy.type].boss) {
      const anotherBoss = state.enemies.some(candidate => candidate !== enemy && !candidate.dead && enemyTypes[candidate.type].boss);
      ui.bossBar.classList.toggle("hidden", anotherBoss === false);
      state.flash = 1;
    }
    playSound(enemyTypes[enemy.type].boss ? "bossDown" : "down");
  }

  function completeWave() {
    state.waveActive = false;
    state.waveIndex++;
    if (state.waveIndex >= waves.length) {
      const battle = state;
      setTimeout(() => { if (state === battle) endGame(true); }, 450);
      return;
    }
    const reward = 45 + state.waveIndex * 5;
    state.coins += reward;
    state.intermission = WAVE_COUNTDOWN;
    state.routeCounts = countByRoute(state.waveIndex);
    addFloater(W / 2, 105, `Val očišćen  +${reward}`, "#fff4ac", 1.5);
    playSound("complete");
    updateHud();
  }

  function endGame(victory) {
    if (state.ended) return;
    state.ended = true;
    state.paused = false;
    closePanel();
    const lifeRatio = state.lives / activeLevel.lives;
    const stars = victory ? (lifeRatio >= .8 ? 3 : lifeRatio >= .4 ? 2 : 1) : 0;
    const previousStars = progress.bestStars[activeLevel.id] || 0;
    const newStars = victory ? Math.max(0, stars - previousStars) : 0;
    if (victory && stars > previousStars) {
      progress.bestStars[activeLevel.id] = stars;
      saveCampaignProgress();
    }
    ui.endEmblem.textContent = victory ? "★" : "✕";
    ui.endKicker.textContent = victory ? `ODBRANJENO • ${activeLevel.name.toUpperCase()}` : "JEZGRA JE PALA";
    const hasNext = victory && activeLevelIndex + 1 < LEVELS.length;
    ui.nextLevel.classList.toggle("hidden", !hasNext);
    ui.restart.className = hasNext ? "secondary-button" : "primary-button";
    ui.endTitle.textContent = victory ? "Pobjeda!" : "Pokušaj ponovno";
    ui.endMessage.textContent = victory
      ? `Preostalo je ${state.lives} života.${newStars ? ` Osvojio si ${newStars === 1 ? "1 novu zvijezdu" : `${newStars} nove zvijezde`} za tehnološko stablo.` : " Najbolji rezultat na ovoj mapi ostaje sačuvan."}`
      : "Neprijatelji su probili obranu. Drugačiji raspored kula mogao bi preokrenuti bitku.";
    ui.resultStars.textContent = stars;
    ui.resultKills.textContent = state.kills;
    ui.resultTime.textContent = formatTime(state.elapsed);
    ui.endScreen.classList.remove("hidden");
    const score = Math.max(0, state.kills * 100 + state.lives * 250 + stars * 1000);
    const best = Number(localStorage.getItem("sunvale-best") || 0);
    if (score > best) localStorage.setItem("sunvale-best", String(score));
    renderCampaign();
    updateHud();
    updateBest();
    playSound(victory ? "victory" : "defeat");
  }

  function addFloater(x, y, text, color, life = 1) {
    state.floaters.push({ x, y, text, color, life, maxLife: life });
  }

  function burst(x, y, color, count = 8, power = 1) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = (25 + Math.random() * 65) * power;
      state.particles.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 18, life: .45 + Math.random() * .45, maxLife: .9, color, size: 2 + Math.random() * 4 * power });
    }
  }

  function updateParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      if (!p.ring) {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 75 * dt; p.vx *= .97;
      }
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floaters.length - 1; i >= 0; i--) {
      const f = state.floaters[i]; f.life -= dt; f.y -= 24 * dt;
      if (f.life <= 0) state.floaters.splice(i, 1);
    }
  }

  function resistanceClass(value) {
    if (value >= .4) return "strong";
    if (value > 0) return "resist";
    if (value < 0) return "weak";
    return "neutral";
  }

  function resistanceValue(value) {
    const percent = Math.round(Math.abs(value) * 100);
    if (value > 0) return `-${percent}%`;
    if (value < 0) return `+${percent}%`;
    return "0%";
  }

  function resistanceMarkup(definition) {
    return Object.entries(damageTypes).map(([key, damageType]) => {
      const value = definition.resistances[key] || 0;
      return `<span class="resistance-badge ${resistanceClass(value)}"><span>${damageType.icon} ${damageType.name}</span><b>${resistanceValue(value)}</b></span>`;
    }).join("");
  }

  function enemyPortraitMarkup(type) {
    return `<div class="enemy-portrait" style="--enemy-sprite:url('${enemySpritePaths[type]}')" aria-hidden="true"></div>`;
  }

  function enemyStatsMarkup(type, enemy = null) {
    const definition = enemyTypes[type];
    const hp = enemy ? `${Math.max(0, Math.ceil(enemy.hp))}/${enemy.maxHp}` : definition.hp;
    const attackLabel = definition.flying ? "NAPAD" : "MELEE DMG";
    const attackValue = definition.flying ? "NEMA" : definition.meleeDamage;
    return `
      <div class="enemy-stat-grid">
        <span>HP<b${enemy ? " data-current-enemy-hp" : ""}>${hp}</b></span>
        <span>BRZINA<b>${definition.speed}</b></span>
        <span>${attackLabel}<b>${attackValue}</b></span>
        <span>${definition.flying ? "BLOKADA" : "NAPAD"}<b>${definition.flying ? "NE" : `${definition.attackRate.toFixed(2)}s`}</b></span>
        <span>PROLAZ<b>-${definition.damage} ♥</b></span>
        <span>NAGRADA<b>${definition.reward}</b></span>
      </div>`;
  }

  function enemyProfileMarkup(type, enemy = null) {
    const definition = enemyTypes[type];
    return `
      <div class="enemy-profile-head">
        ${enemyPortraitMarkup(type)}
        <div><h3>${definition.name}</h3><p>${definition.role}<br><b>${definition.armor}</b></p></div>
      </div>
      ${enemyStatsMarkup(type, enemy)}
      <p class="resistance-title">PRIMLJENA ŠTETA PO VRSTI</p>
      <div class="resistance-grid">${resistanceMarkup(definition)}</div>
      <p class="enemy-profile-tip">${definition.tip}</p>`;
  }

  function renderCodex() {
    ui.codexGrid.innerHTML = Object.entries(enemyTypes).map(([type, definition]) => `
      <article class="codex-entry">
        ${enemyPortraitMarkup(type)}
        <h3>${definition.name}</h3>
        <p class="enemy-role">${definition.role}<br><b>${definition.armor}</b></p>
        ${enemyStatsMarkup(type)}
        <div class="resistance-grid">${resistanceMarkup(definition)}</div>
        <p class="enemy-profile-tip">${definition.tip}</p>
      </article>`).join("");
  }

  function openCodex() {
    if (!ui.techTree.classList.contains("hidden")) closeTechTree();
    renderCodex(); closePanel(); closeEnemyInspector(); setHeroSelected(false); setMilitiaMode(false);
    codexPausedGame = state.started && !state.ended && !state.paused;
    if (codexPausedGame) state.paused = true;
    ui.tooltip.classList.add("hidden");
    ui.codex.classList.remove("hidden");
  }

  function closeCodex() {
    if (ui.codex.classList.contains("hidden")) return;
    ui.codex.classList.add("hidden");
    if (codexPausedGame) {
      state.paused = false;
      lastTime = performance.now();
    }
    codexPausedGame = false;
  }

  function levelTitleMarkup(name) {
    const words = name.split(" ");
    const accent = words.pop();
    return `${words.join(" ")} <span>${accent}</span>`;
  }

  function renderCampaign() {
    ui.campaignKicker.textContent = `NIVO ${activeLevel.number} • ${activeLevel.subtitle.toUpperCase()}`;
    ui.campaignTitle.innerHTML = levelTitleMarkup(activeLevel.name);
    ui.campaignIntro.textContent = activeLevel.description;
    ui.play.innerHTML = `IGRAJ NIVO ${activeLevel.number} <span>→</span>`;
    ui.levelSelect.innerHTML = LEVELS.map((level, index) => {
      const best = progress.bestStars[level.id] || 0;
      const stars = `${"★".repeat(best)}${"☆".repeat(3 - best)}`;
      const selected = index === activeLevelIndex;
      return `
        <button class="level-card ${selected ? "selected" : ""}" data-level="${index}" aria-pressed="${selected}">
          <span class="level-card-art" style="background-image:url('${level.map}')">
            <b class="level-number">${level.number}</b>
          </span>
          <span class="level-card-copy">
            <h3>${level.name}</h3>
            <span class="level-card-meta">
              <span>${level.paths.length} ${level.paths.length === 1 ? "pravac" : "pravca"}</span>
              <span>${level.waves.length} valova</span>
              <span class="level-stars" aria-label="${best} od 3 zvjezdice">${stars}</span>
            </span>
          </span>
        </button>`;
    }).join("");
    ui.levelSelect.querySelectorAll("[data-level]").forEach(button => {
      button.addEventListener("click", () => selectLevel(Number(button.dataset.level)));
    });
  }

  function selectLevel(index) {
    if (state?.started && !state.ended) return;
    configureLevel(index);
    resetState();
    renderCampaign();
    updateHud();
    playSound("click");
  }

  function showCampaign() {
    configureLevel(activeLevelIndex);
    resetState();
    ui.endScreen.classList.add("hidden");
    ui.startScreen.classList.remove("hidden");
    renderCampaign();
    updateHud();
  }

  function renderTechTree() {
    const freeStars = availableTechStars();
    const readOnly = state?.started && !state.ended;
    ui.techStars.textContent = freeStars;
    const branchDefinitions = [
      { id: "tower", icon: "♜", kicker: "GLOBALNE NADOGRADNJE", name: "Kule" },
      { id: "unit", icon: "⚔", kicker: "VOJARNA I MILICIJA", name: "Jedinice" }
    ];
    ui.techBranches.innerHTML = branchDefinitions.map(branch => {
      const nodes = TECH_NODES.filter(node => node.branch === branch.id).map(node => {
        const purchased = hasTech(node.id);
        const requirementMet = !node.requires || hasTech(node.requires);
        const affordable = freeStars >= node.cost;
        const available = !readOnly && !purchased && requirementMet && affordable;
        const classes = [
          "tech-node",
          purchased ? "purchased" : available ? "available" : "locked",
          readOnly ? "read-only" : ""
        ].filter(Boolean).join(" ");
        const status = purchased ? "✓" : `★ ${node.cost}`;
        return `
          <button class="${classes}" data-tech="${node.id}" ${available ? "" : "disabled"}>
            <span class="tech-node-icon">${node.icon}</span>
            <span class="tech-node-copy"><strong>${node.name}</strong><small>${node.effect}</small></span>
            <span class="tech-node-cost">${status}</span>
          </button>`;
      }).join("");
      return `
        <section class="tech-branch">
          <div class="tech-branch-header">
            <span class="tech-branch-icon">${branch.icon}</span>
            <div><small>${branch.kicker}</small><h3>${branch.name}</h3></div>
          </div>
          ${nodes}
        </section>`;
    }).join("");
    ui.techBranches.querySelectorAll("[data-tech]").forEach(button => {
      button.addEventListener("click", () => purchaseTech(button.dataset.tech));
    });
    ui.resetTech.disabled = readOnly || progress.tech.length === 0;
    ui.techHint.textContent = readOnly
      ? "Tokom bitke stablo je samo za pregled. Nadogradnje kupuješ između nivoa."
      : `Početni fond: ${STARTER_TECH_STARS} ★ • Najbolji rezultati na mapama trajno dodaju zvijezde.`;
  }

  function purchaseTech(id) {
    if (state?.started && !state.ended) return;
    const node = TECH_NODES.find(candidate => candidate.id === id);
    if (!node || hasTech(id) || (node.requires && !hasTech(node.requires))
      || availableTechStars() < node.cost) return;
    progress.tech.push(id);
    saveCampaignProgress();
    renderTechTree();
    updateHud();
    playSound("upgrade");
  }

  function resetTechTree() {
    if ((state?.started && !state.ended) || progress.tech.length === 0) return;
    progress.tech = [];
    saveCampaignProgress();
    renderTechTree();
    updateHud();
    playSound("sell");
  }

  function openTechTree() {
    if (!ui.codex.classList.contains("hidden")) closeCodex();
    closePanel();
    closeEnemyInspector();
    setHeroSelected(false);
    setMilitiaMode(false);
    techPausedGame = Boolean(state?.started && !state.ended && !state.paused);
    if (techPausedGame) state.paused = true;
    ui.pauseScreen.classList.add("hidden");
    renderTechTree();
    ui.techTree.classList.remove("hidden");
  }

  function closeTechTree() {
    if (ui.techTree.classList.contains("hidden")) return;
    ui.techTree.classList.add("hidden");
    if (techPausedGame && state && !state.ended) {
      state.paused = false;
      lastTime = performance.now();
    } else if (state?.started && !state.ended && state.paused) {
      ui.pauseScreen.classList.remove("hidden");
    }
    techPausedGame = false;
  }

  function showEnemyInspector(enemy) {
    state.inspectedEnemy = enemy;
    closePanel(); setHeroSelected(false); setMilitiaMode(false);
    hoveredEnemy = null; ui.tooltip.classList.add("hidden");
    ui.enemyInspectorContent.innerHTML = enemyProfileMarkup(enemy.type, enemy);
    ui.enemyInspector.classList.remove("hidden");
  }

  function closeEnemyInspector() {
    state.inspectedEnemy = null;
    ui.enemyInspector.classList.add("hidden");
  }

  function enemyAtPoint(point, hitPadding = 12, minHitRadius = 27) {
    return state.enemies
      .filter(enemy => !enemy.dead && distance(enemy, point) <= Math.max(minHitRadius, enemy.radius + hitPadding))
      .sort((a, b) => distance(a, point) - distance(b, point))[0] || null;
  }

  function enemyTooltipMarkup(enemy) {
    const definition = enemyTypes[enemy.type];
    const resistances = Object.entries(definition.resistances);
    const strongest = resistances.slice().sort((a,b) => b[1] - a[1])[0];
    const weakest = resistances.slice().sort((a,b) => a[1] - b[1])[0];
    const strongText = strongest[1] > 0
      ? `${damageTypes[strongest[0]].name} ${resistanceValue(strongest[1])}` : "nema zaštite";
    const weakText = weakest[1] < 0
      ? `${damageTypes[weakest[0]].name} ${resistanceValue(weakest[1])} štete` : "nema izraženu slabost";
    return `<span class="tooltip-title"><b>${definition.name}</b><span>${Math.ceil(enemy.hp)}/${enemy.maxHp} HP</span></span>
      ${definition.flying
        ? `<b>LETEĆI · NE MOŽE SE BLOKIRATI</b> · Brzina: ${definition.speed}`
        : `Melee napad: <b>${definition.meleeDamage}</b> svakih ${definition.attackRate.toFixed(2)}s · Brzina: ${definition.speed}`}<br>
      <span class="tooltip-armor">${definition.armor}</span>
      <span class="tooltip-resist">Najbolje podnosi: <b>${strongText}</b><br>Slabost: <b>${weakText}</b><br>Klikni za sve statistike.</span>`;
  }

  function updateHud() {
    ui.lives.textContent = state.lives;
    ui.coins.textContent = state.coins;
    const freeTechStars = availableTechStars();
    ui.techBadge.textContent = freeTechStars;
    ui.techBadge.classList.toggle("hidden", freeTechStars <= 0);
    ui.techButton.title = freeTechStars
      ? `Tehnološko stablo • ${freeTechStars} slobodnih zvijezda`
      : "Tehnološko stablo";
    ui.wave.textContent = `${Math.min(state.waveIndex + 1, waves.length)} / ${waves.length}`;
    const queued = state.spawnQueue.filter(entry => entry.type).length;
    const alive = state.enemies.filter(enemy => !enemy.dead).length;
    const total = (waves[state.waveIndex] || []).reduce((sum, [, count]) => sum + count, 0);
    const cleared = total ? Math.round((total - queued - alive) / total * 100) : 100;
    ui.waveInfoLabel.textContent = state.preparing ? "PRIPREMA ODBRANE" : state.waveActive ? "TRENUTNI VAL" : "SLJEDEĆI VAL";
    ui.wavePreview.textContent = state.waveActive
      ? `${alive} na mapi · ${queued} dolazi · ${alive + queued} preostalo`
      : waveLabel(state.waveIndex);
    ui.waveProgress.classList.toggle("hidden", !state.waveActive);
    ui.waveProgress.setAttribute("aria-valuenow", String(Math.max(0, Math.min(100, cleared))));
    ui.waveProgressFill.style.width = `${Math.max(0, Math.min(100, cleared))}%`;
    const bonus = state.preparing ? 0 : Math.max(0, Math.round(EARLY_BONUS_MAX * state.intermission / WAVE_COUNTDOWN));
    const secondsLeft = Math.max(0, Math.ceil(state.intermission));
    ui.waveCountdown.textContent = state.preparing ? "SPREMNI?" : state.waveActive ? "BORBA" : `00:${String(secondsLeft).padStart(2,"0")}`;
    ui.waveButtonLabel.textContent = state.preparing ? "POKRENI PRVI VAL" : state.waveActive ? `${alive + queued} PREOSTALO` : "POKRENI RANIJE";
    ui.earlyBonus.textContent = state.preparing ? "izgradi odbranu pa kreni" : state.waveActive ? "val je u toku" : bonus ? `+${bonus} zlata` : "kreće automatski";
    ui.startWave.disabled = state.paused || state.waveActive || state.waveIndex >= waves.length || !state.started || state.ended;
    ui.startWave.classList.toggle("hidden", state.waveIndex >= waves.length);
    ui.nextWaveInfo.classList.toggle("hidden", state.waveIndex >= waves.length);
    const hero = state.hero;
    const healthRatio = Math.max(0, Math.min(1, hero.hp / hero.maxHp));
    const currentLevelXp = HERO_LEVELS[hero.level - 1].xp;
    const nextLevel = HERO_LEVELS[hero.level];
    const xpRatio = nextLevel
      ? Math.max(0, Math.min(1, (hero.xp - currentLevelXp) / (nextLevel.xp - currentLevelXp)))
      : 1;
    ui.heroHealth.style.width = `${healthRatio * 100}%`;
    ui.heroXp.style.width = `${xpRatio * 100}%`;
    ui.heroLevel.textContent = hero.level;
    ui.heroStatus.textContent = hero.dead
      ? `Povratak za ${Math.max(1, Math.ceil(hero.respawnTimer))}s`
      : nextLevel ? `${hero.xp} / ${nextLevel.xp} XP` : "MAX RAZINA";
    ui.heroCard.classList.toggle("dead", hero.dead);
    ui.heroButton.disabled = hero.dead || !state.started || state.ended;
    const touchControls = window.matchMedia?.("(pointer: coarse)").matches;
    ui.heroHint.innerHTML = hero.dead
      ? "Luma je pala<br><b>uskoro se vraća</b>"
      : hero.selected
        ? touchControls
          ? "Dodirni metu: napad<br><b>Dodirni tlo: pomak</b>"
          : "Klikni metu: napad<br><b>Klikni tlo: brani</b>"
        : touchControls
          ? "Dodirni Lumu<br><b>pa dodirni mapu</b>"
          : "Klik na Lumu<br><b>Desni klik: pomak</b>";
    const skillTime = Math.ceil(hero.skillCooldown);
    ui.heroSkill.disabled = hero.dead || hero.skillCooldown > 0 || !state.started || state.ended;
    ui.heroSkillText.textContent = skillTime > 0 ? skillTime : "Q";
    ui.heroSkill.classList.toggle("ready", state.started && !state.ended && !hero.dead && skillTime === 0);
    const supportUnlocked = hero.level >= HERO_SUPPORT_UNLOCK_LEVEL;
    const supportTime = Math.ceil(hero.supportCooldown);
    ui.heroSupport.disabled = hero.dead || !supportUnlocked || hero.supportCooldown > 0 || !state.started || state.ended;
    ui.heroSupportText.textContent = !supportUnlocked ? `L${HERO_SUPPORT_UNLOCK_LEVEL}` : supportTime > 0 ? supportTime : "E";
    ui.heroSupport.title = supportUnlocked
      ? "Sunčani zavjet: liječi i kratko pojačava obližnju pješadiju"
      : `Otključava se na razini ${HERO_SUPPORT_UNLOCK_LEVEL}`;
    ui.heroSupport.classList.toggle("ready", state.started && !state.ended && !hero.dead && supportUnlocked && supportTime === 0);
    ui.heroBanner.classList.toggle("hidden", !hero.selected || hero.dead || !state.started || state.ended);
    const militiaTime = Math.ceil(state.militiaCooldown);
    ui.militia.disabled = militiaTime > 0 || !state.started || state.ended;
    ui.militiaCooldown.textContent = militiaTime > 0 ? militiaTime : "R";
    ui.militia.classList.toggle("active", state.militiaMode);
    ui.militiaBanner.classList.toggle("hidden", !state.militiaMode || !state.started || state.ended);
    if (state.inspectedEnemy && !ui.enemyInspector.classList.contains("hidden")) {
      const hpNode = ui.enemyInspectorContent.querySelector("[data-current-enemy-hp]");
      if (hpNode) hpNode.textContent = state.inspectedEnemy.dead
        ? "Poražen" : `${Math.max(0, Math.ceil(state.inspectedEnemy.hp))}/${state.inspectedEnemy.maxHp}`;
    }
    const boss = state.enemies.find(e => enemyTypes[e.type].boss && !e.dead);
    if (boss) {
      const ratio = Math.max(0, boss.hp / boss.maxHp);
      ui.bossFill.style.width = `${ratio * 100}%`;
      ui.bossHp.textContent = `${Math.ceil(ratio * 100)}%`;
    }
    if (state.selectedSlot) refreshPanelAffordability();
  }

  function openSlot(slot) {
    closeEnemyInspector();
    setHeroSelected(false);
    ui.towerPanel.classList.toggle("panel-left", slot.x > W / 2);
    state.selectedSlot = slot;
    state.selectedTower = slot.tower;
    if (slot.tower) showTowerPanel(slot);
    else showBuildPanel(slot);
  }

  function showBuildPanel(slot) {
    ui.panelEyebrow.textContent = `MJESTO ${slot.id + 1}`;
    ui.panelTitle.textContent = "Odaberi kulu";
    ui.panelDescription.textContent = "Svaka kula ima posebnu ulogu. Nadogradi je do treće razine.";
    ui.towerActions.classList.add("hidden");
    ui.towerChoices.classList.remove("hidden");
    ui.towerChoices.innerHTML = Object.entries(towerTypes).map(([key, tower]) => `
      <button class="tower-choice" data-tower="${key}" ${state.coins < tower.cost ? "disabled" : ""} title="${tower.description}">
        <span class="tower-icon" style="background:${tower.color}22"><img src="${tower.sprite}" alt=""></span>
        <strong>${tower.name}</strong><small>● ${tower.cost}</small>
      </button>`).join("");
    ui.towerChoices.querySelectorAll("button").forEach(btn => btn.addEventListener("click", () => buildTower(slot, btn.dataset.tower)));
    ui.towerPanel.classList.remove("hidden");
  }

  function showTowerPanel(slot) {
    const tower = slot.tower;
    const base = towerTypes[tower.type];
    const stats = towerStats(tower);
    const upgradeCost = tower.level < 3 ? Math.round(base.cost * (.72 + tower.level * .34)) : 0;
    ui.panelEyebrow.textContent = `RAZINA ${tower.level}`;
    ui.panelTitle.textContent = base.name;
    ui.panelDescription.textContent = base.description;
    ui.towerChoices.classList.add("hidden");
    ui.towerActions.classList.remove("hidden");
    const statMarkup = tower.type === "barracks"
      ? `<span>VOJNICI<b>${stats.soldiers}</b></span><span>ŽIVOT<b>${stats.soldierHp}</b></span><span>ŠTETA<b>${stats.damage}</b></span>`
      : `<span>ŠTETA<b>${stats.damage}</b></span><span>DOMET<b>${stats.range}</b></span><span>BRZINA<b>${(1 / stats.rate).toFixed(1)}</b></span>`;
    ui.towerActions.innerHTML = `
      <div class="tower-stats">${statMarkup}</div>
      ${tower.type === "archer" || tower.type === "mage" ? `
        <div class="target-priority" role="group" aria-label="Prioritet mete">
          <small>PRIORITET METE</small>
          <button data-priority="first" aria-pressed="${tower.targetPriority !== "air"}">Najbliži izlazu</button>
          <button data-priority="air" aria-pressed="${tower.targetPriority === "air"}">Zrak</button>
          <p>Prioritet Zrak prvo cilja harpije; bez njih napada kopnene mete.</p>
        </div>` : ""}
      <button class="action-button upgrade" ${tower.level >= 3 || state.coins < upgradeCost ? "disabled" : ""}>
        <span>${tower.level >= 3 ? "Najviša razina" : `Nadogradi na ${tower.level + 1}`}</span><b>${tower.level >= 3 ? "★" : `● ${upgradeCost}`}</b>
      </button>
      <button class="action-button sell"><span>Prodaj kulu</span><b>● ${sellValue(tower)}</b></button>`;
    const upgrade = ui.towerActions.querySelector(".upgrade");
    if (tower.level < 3) upgrade.addEventListener("click", () => upgradeTower(slot, upgradeCost));
    ui.towerActions.querySelector(".sell").addEventListener("click", () => sellTower(slot));
    ui.towerActions.querySelectorAll("[data-priority]").forEach(button => button.addEventListener("click", () => {
      tower.targetPriority = button.dataset.priority;
      tower.target = null;
      ui.towerActions.querySelectorAll("[data-priority]").forEach(choice =>
        choice.setAttribute("aria-pressed", String(choice.dataset.priority === tower.targetPriority)));
      playSound("click");
    }));
    ui.towerPanel.classList.remove("hidden");
  }

  function refreshPanelAffordability() {
    if (ui.towerPanel.classList.contains("hidden") || !state.selectedSlot) return;
    if (!state.selectedSlot.tower) {
      ui.towerChoices.querySelectorAll("button").forEach(btn => { btn.disabled = state.coins < towerTypes[btn.dataset.tower].cost; });
      return;
    }
    const tower = state.selectedSlot.tower;
    const upgrade = ui.towerActions.querySelector(".upgrade");
    if (!upgrade) return;
    const base = towerTypes[tower.type];
    const upgradeCost = tower.level < 3 ? Math.round(base.cost * (.72 + tower.level * .34)) : 0;
    upgrade.disabled = tower.level >= 3 || state.coins < upgradeCost;
  }

  function buildTower(slot, type) {
    const base = towerTypes[type];
    if (slot.tower || state.coins < base.cost) return;
    state.coins -= base.cost;
    slot.tower = { type, level: 1, cooldown: .2, angle: -Math.PI / 2, anim: 1, invested: base.cost, target: null, targetPriority: "first", respawnClock: 0 };
    state.selectedTower = slot.tower;
    burst(slot.x, slot.y - 10, "#fff0a0", 16, 1.1);
    playSound("build");
    showTowerPanel(slot);
    updateHud();
  }

  function upgradeTower(slot, cost) {
    if (!slot.tower || slot.tower.level >= 3 || state.coins < cost) return;
    state.coins -= cost;
    slot.tower.level++;
    slot.tower.invested += cost;
    burst(slot.x, slot.y - 22, "#ffd44e", 20, 1.25);
    addFloater(slot.x, slot.y - 48, `Razina ${slot.tower.level}!`, "#fff4a8", 1.1);
    playSound("upgrade");
    showTowerPanel(slot);
    updateHud();
  }

  function sellValue(tower) { return Math.round(tower.invested * .65); }

  function sellTower(slot) {
    if (!slot.tower) return;
    const value = sellValue(slot.tower);
    state.coins += value;
    burst(slot.x, slot.y, "#d8cba4", 12, .9);
    state.soldiers = state.soldiers.filter(s => s.homeId !== slot.id);
    slot.tower = null;
    playSound("sell");
    showBuildPanel(slot);
    updateHud();
  }

  function closePanel() {
    state && (state.selectedSlot = null);
    state && (state.selectedTower = null);
    ui.towerPanel.classList.add("hidden");
  }

  function draw() {
    ctx.save();
    if (mapImage.complete && mapImage.naturalWidth) ctx.drawImage(mapImage, 0, 0, W, H);
    else { ctx.fillStyle = "#78bd49"; ctx.fillRect(0, 0, W, H); drawFallbackPath(); }
    drawAtmosphere();
    if (activeLevel.iceSections) drawIce();
    drawRouteMarkers();
    slots.forEach(drawSlot);
    drawHeroCommand(state.hero);
    [
      { kind: "hero", entity: state.hero },
      ...state.enemies.filter(entity => !entity.dead).map(entity => ({ kind: "enemy", entity })),
      ...state.soldiers.filter(entity => !entity.dead).map(entity => ({ kind: "soldier", entity }))
    ].sort((a,b) =>
      (a.kind === "enemy" ? a.entity.groundY ?? a.entity.y : a.entity.y)
      - (b.kind === "enemy" ? b.entity.groundY ?? b.entity.y : b.entity.y)
    ).forEach(actor => {
      if (actor.kind === "hero") drawHero(actor.entity);
      else if (actor.kind === "enemy") drawEnemy(actor.entity);
      else drawSoldier(actor.entity);
    });
    state.projectiles.forEach(drawProjectile);
    drawParticles();
    if (state.flash > 0) { ctx.fillStyle = `rgba(255,245,176,${state.flash * .25})`; ctx.fillRect(0,0,W,H); }
    ctx.restore();
  }

  function drawFallbackPath() {
    ctx.strokeStyle = "#e5be70"; ctx.lineWidth = 75; ctx.lineCap = "round"; ctx.lineJoin = "round";
    paths.forEach(points => {
      ctx.beginPath();
      points.forEach((point, index) => index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y));
      ctx.stroke();
    });
  }

  function drawAtmosphere() {
    const g = ctx.createLinearGradient(0,0,0,H);
    g.addColorStop(0,"rgba(255,228,130,.08)"); g.addColorStop(.65,"rgba(255,255,255,0)"); g.addColorStop(1,"rgba(17,68,38,.12)");
    ctx.fillStyle = g; ctx.fillRect(0,0,W,H);
  }

  function drawIce() {
    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    for (const [first, last] of activeLevel.iceSections) {
      const road = paths[0];
      ctx.beginPath();
      ctx.moveTo(road[first].x, road[first].y);
      for (let i = first + 1; i <= last; i++) ctx.lineTo(road[i].x, road[i].y);
      ctx.strokeStyle = "#ddfaff85"; ctx.lineWidth = 44; ctx.stroke();
      const glaze = ctx.createLinearGradient(road[first].x, 0, road[last].x, 0);
      for (const [at,color] of [[0,"#77dffc40"],[.28,"#38aaceaa"],[.52,"#93e4ffce"],[.72,"#329ed8b8"],[1,"#a4efff40"]]) {
        glaze.addColorStop(at, color);
      }
      ctx.strokeStyle = glaze; ctx.lineWidth = 42; ctx.stroke();
      for (let i = first; i <= last; i++) {
        ctx.save();
        ctx.translate(road[i].x, road[i].y);
        ctx.rotate(Math.atan2(road[i+1].y-road[i].y, road[i+1].x-road[i].x));
        ctx.strokeStyle = "#f4ffffac"; ctx.lineWidth = 1;
        ctx.beginPath();
        for (let j = 0; j < 11; j++) {
          const x = Math.sin(i*37+j*3)*18, y = Math.cos(i*21+j*5)*17;
          ctx.moveTo(x,y); ctx.lineTo(x+3+j%7,y-1);
        }
        ctx.stroke();
        if (i !== (first + last) / 2) { ctx.restore(); continue; }
        ctx.rotate(i * .83);
        ctx.strokeStyle = "#f4ffff"; ctx.lineWidth = 1.7;
        for (let arm = 0; arm < 6; arm++) {
          ctx.rotate(Math.PI / 3);
          ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,12);
          ctx.moveTo(-4,7); ctx.lineTo(0,4); ctx.lineTo(4,7); ctx.stroke();
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawRouteMarkers() {
    const pulse = 1 + Math.sin(performance.now()/180) * .07;
    activeLevel.entrances.forEach((entrance, routeId) => {
      const first = paths[routeId][0];
      const second = paths[routeId][1];
      const routeAngle = Math.atan2(second.y - first.y, second.x - first.x);
      const labelWidth = Math.max(112, entrance.label.length * 7 + 18);
      const edgeOffsetX = entrance.x < labelWidth / 2 + 8
        ? labelWidth / 2 + 8 - entrance.x
        : entrance.y > H - 100 ? 72 : 0;
      const edgeOffsetY = entrance.y > H - 100 ? -58 : -50;
      ctx.save();ctx.translate(entrance.x,entrance.y);
      ctx.fillStyle="rgba(114,28,29,.24)";ctx.beginPath();ctx.arc(0,0,30*pulse,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#c9483f";ctx.strokeStyle="#ffe0a1";ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,20,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.save();ctx.rotate(routeAngle);ctx.fillStyle="#fff2c2";ctx.beginPath();ctx.moveTo(-7,-10);ctx.lineTo(9,0);ctx.lineTo(-7,10);ctx.closePath();ctx.fill();ctx.restore();
      ctx.fillStyle="rgba(70,27,27,.92)";roundRect(edgeOffsetX-labelWidth/2,edgeOffsetY,labelWidth,25,5);ctx.fill();
      ctx.fillStyle="#ffe2ae";ctx.font="900 10px Nunito";ctx.textAlign="center";ctx.fillText(entrance.label,edgeOffsetX,edgeOffsetY+17);
      if (!state.waveActive && state.waveIndex < waves.length && paths.length > 1) {
        ctx.fillStyle = "#471b19"; ctx.beginPath(); ctx.arc(26,6,18,0,Math.PI*2); ctx.fill();
        ctx.fillStyle = "#ffe18b"; ctx.font = "900 21px Nunito"; ctx.fillText(state.routeCounts[routeId],26,13);
      }
      ctx.restore();
    });

    // Defended exit gate
    const exit = activeLevel.exit;
    ctx.save();ctx.translate(exit.x,exit.y);
    ctx.fillStyle="rgba(28,74,45,.24)";ctx.beginPath();ctx.arc(0,0,35*pulse,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#b8a078";ctx.strokeStyle="#5f503c";ctx.lineWidth=2;roundRect(-28,-35,14,66,4);ctx.fill();ctx.stroke();roundRect(14,-35,14,66,4);ctx.fill();ctx.stroke();
    ctx.fillStyle="#82643d";ctx.beginPath();ctx.moveTo(-30,-35);ctx.lineTo(0,-53);ctx.lineTo(30,-35);ctx.lineTo(25,-28);ctx.lineTo(0,-42);ctx.lineTo(-25,-28);ctx.closePath();ctx.fill();
    ctx.fillStyle="#3e7548";ctx.strokeStyle="#ffe49b";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-25);ctx.lineTo(13,-18);ctx.lineTo(10,1);ctx.quadraticCurveTo(0,15,-10,1);ctx.lineTo(-13,-18);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="rgba(27,58,38,.94)";roundRect(-82,-76,124,25,5);ctx.fill();
    ctx.fillStyle="#fff0b5";ctx.font="900 10px Nunito";ctx.textAlign="center";ctx.fillText(exit.label,-20,-59);ctx.restore();
  }

  function drawSlot(slot) {
    if (slot.tower) {
      if (state.selectedSlot === slot || hoveredSlot === slot) {
        const stats = towerStats(slot.tower);
        ctx.fillStyle = "rgba(255,240,150,.10)"; ctx.strokeStyle = "rgba(255,247,190,.65)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(slot.x, slot.y, stats.range, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      drawTower(slot, slot.tower);
      return;
    }
    const hovered = hoveredSlot === slot || state.selectedSlot === slot;
    const pulse = 1 + Math.sin(performance.now() / 420 + slot.id) * .05;
    ctx.save(); ctx.translate(slot.x, slot.y); ctx.scale(pulse,pulse);
    ctx.fillStyle = hovered ? "rgba(255,240,150,.58)" : "rgba(245,231,171,.38)";
    ctx.strokeStyle = hovered ? "#fff1a0" : "rgba(88,100,55,.62)"; ctx.lineWidth = hovered ? 4 : 3;
    ctx.setLineDash(hovered ? [] : [6,5]);
    ctx.beginPath(); ctx.ellipse(0, 5, 31, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.setLineDash([]); ctx.fillStyle = hovered ? "#72511b" : "rgba(61,80,44,.72)"; ctx.font = "900 22px Nunito"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("+", 0, 3);
    ctx.restore();
  }

  function drawTower(slot, tower) {
    const base = towerTypes[tower.type];
    const image = towerSprites[tower.type];
    const size = tower.type === "barracks" ? 112 : tower.type === "mage" ? 108 : 104;
    ctx.save(); ctx.translate(slot.x, slot.y);
    drawGroundShadow(2, 6, tower.type === "barracks" ? 39 : 29, 10, .3);
    if (image?.complete && image.naturalWidth) {
      ctx.drawImage(image, -size/2, -size*.84, size, size);
    } else {
      ctx.fillStyle=base.color;roundRect(-25,-52,50,66,6);ctx.fill();
      ctx.fillStyle="#fff";ctx.font="900 24px Nunito";ctx.textAlign="center";ctx.fillText(base.icon,0,-15);
    }
    for (let i=0;i<tower.level;i++) {
      ctx.fillStyle="#ffe36a";ctx.strokeStyle="#6f4b24";ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(-8+i*8,13,3.2,0,Math.PI*2);ctx.fill();ctx.stroke();
    }
    ctx.restore();
  }

  function drawSpriteFrame(image, row, frame, x, y, width, height) {
    const cellWidth = image.naturalWidth / 4;
    const cellHeight = image.naturalHeight / 4;
    ctx.drawImage(image, frame * cellWidth, row * cellHeight, cellWidth, cellHeight, x, y, width, height);
  }

  function progressFrame(progress) {
    return Math.max(0, Math.min(3, Math.floor(Math.max(0, Math.min(.999, progress)) * 4)));
  }

  function walkFrame(cycle) {
    return Math.floor(Math.max(0, cycle)) % 4;
  }

  function advanceWalkCycle(entity, pixelsMoved, pixelsPerFrame) {
    if (pixelsMoved > .01) entity.walkCycle = (entity.walkCycle || 0) + pixelsMoved / pixelsPerFrame;
  }

  function drawGroundShadow(x, y, radiusX, radiusY, opacity = .3) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, radiusY / radiusX);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radiusX);
    gradient.addColorStop(0, `rgba(18,35,25,${opacity})`);
    gradient.addColorStop(.62, `rgba(18,35,25,${opacity * .72})`);
    gradient.addColorStop(1, "rgba(18,35,25,0)");
    ctx.fillStyle = gradient;
    ctx.beginPath(); ctx.arc(0, 0, radiusX, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawSoldier(s) {
    const size = 65.1;
    const moving = Boolean(s.moving);
    const row = moving ? 1 : s.hitFlash > 0 ? 3 : s.hitAnim > 0 ? 2 : 0;
    const frame = row === 3 ? progressFrame(1 - s.hitFlash)
      : row === 2 ? progressFrame(1 - s.hitAnim)
      : row === 1 ? walkFrame(s.walkCycle || 0)
      : 0;
    const flip = Math.cos(s.angle) < 0;
    ctx.save();ctx.translate(s.x,s.y);
    if(s.militia){ctx.fillStyle="rgba(255,216,90,.13)";ctx.strokeStyle="rgba(255,221,105,.75)";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,17,8,0,0,Math.PI*2);ctx.fill();ctx.stroke();}
    if(s.buffTimer>0){ctx.fillStyle="rgba(211,255,123,.11)";ctx.strokeStyle="rgba(220,255,139,.78)";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,-1,19,9,0,0,Math.PI*2);ctx.fill();ctx.stroke();}
    drawGroundShadow(1, -1, 14, 5, .34);
    ctx.scale(flip ? -1 : 1,1);
    if (infantrySprite.complete && infantrySprite.naturalWidth) {
      if(s.hitFlash>0){ctx.shadowColor="#fff4d1";ctx.shadowBlur=9;}
      drawSpriteFrame(infantrySprite,row,frame,-size/2,-size*.78125,size,size);ctx.shadowBlur=0;
    } else {
      ctx.fillStyle="#a94c3d";ctx.fillRect(-7,-22,14,23);ctx.fillStyle="#aaa";ctx.beginPath();ctx.arc(0,-25,7,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
    if (s.hp < s.maxHp) drawHealthBar(s.x,s.y-size*.72,s.hp/s.maxHp,24);
  }

  function drawEnemy(e) {
    const def = enemyTypes[e.type];
    const sprite = enemySprites[e.type];
    const flying = isFlying(e);
    const heroFocus = state.hero.focusTargetId === e.id;
    if (hoveredEnemy === e || state.inspectedEnemy === e || heroFocus) {
      ctx.save(); ctx.strokeStyle = heroFocus ? "#ffd85e" : hoveredEnemy === e ? "#fff0a3" : "#d9b9ff"; ctx.lineWidth = 3;
      ctx.setLineDash([5,4]); ctx.beginPath(); ctx.ellipse(e.x, e.y + 3, e.radius + 9, e.radius * .62 + 6, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    if (sprite?.complete && sprite.naturalWidth) {
      const row = e.moving ? 1 : e.attackAnim > 0 ? 2 : e.hitFlash > 0 ? 3 : 0;
      const frame = row === 2 ? progressFrame(1 - e.attackAnim)
        : row === 3 ? progressFrame(1 - e.hitFlash)
        : row === 1 ? walkFrame(e.walkCycle || 0)
        : 0;
      const size = e.type === "sprout" ? 59
        : e.type === "raider" ? 76
        : e.type === "brute" ? 105
        : e.type === "wisp" ? 70
        : e.type === "harpy" ? 88
        : 140;
      const flip = Math.cos(e.angle) < 0;
      if (flying) {
        ctx.save();ctx.translate(e.groundX,e.groundY);
        drawGroundShadow(1, -1, e.radius * 1.08, Math.max(4, e.radius * .34), .23);
        ctx.restore();
      }
      ctx.save();ctx.translate(e.x,e.y);
      if (!flying) drawGroundShadow(1, -1, e.radius * .95, Math.max(4, e.radius * .34), .32);
      ctx.scale(flip ? -1 : 1,1);
      if(e.hitFlash>0){ctx.shadowColor="#fff7d9";ctx.shadowBlur=10;}
      drawSpriteFrame(sprite,row,frame,-size/2,-size*.78125,size,size);ctx.shadowBlur=0;ctx.restore();
      if (e.hp < e.maxHp) drawHealthBar(e.x,e.y-size*.72,e.hp/e.maxHp,e.radius*2.2);
      return;
    }
    ctx.save(); ctx.translate(e.x, e.y);
    drawGroundShadow(1, 0, e.radius * .85, Math.max(4, e.radius * .32), .32);
    if (e.type === "wisp") {
      ctx.globalAlpha = .8; ctx.fillStyle = def.accent; ctx.beginPath(); ctx.arc(0,-7,e.radius,0,Math.PI*2); ctx.fill();
      ctx.fillStyle = def.color; ctx.beginPath(); ctx.moveTo(-e.radius,-3);ctx.quadraticCurveTo(-8,18,0,9);ctx.quadraticCurveTo(8,18,e.radius,-3);ctx.fill();
    } else {
      ctx.fillStyle = e.hitFlash > 0 ? "#fff7d9" : def.color; ctx.beginPath(); ctx.arc(0,-5,e.radius,0,Math.PI*2); ctx.fill();
      if (e.type === "brute") {
        ctx.fillStyle=def.accent;ctx.beginPath();ctx.arc(-11,-20,9,0,Math.PI*2);ctx.arc(8,-22,10,0,Math.PI*2);ctx.fill();
      } else if (e.type === "boss") {
        ctx.strokeStyle=def.accent;ctx.lineWidth=7;for(let i=0;i<5;i++){const a=-2.7+i*.7;ctx.beginPath();ctx.moveTo(Math.cos(a)*24,Math.sin(a)*24-5);ctx.lineTo(Math.cos(a)*42,Math.sin(a)*42-5);ctx.stroke();}
      }
    }
    ctx.fillStyle="#fff7bf";ctx.beginPath();ctx.arc(-e.radius*.32,-7,2.4,0,Math.PI*2);ctx.arc(e.radius*.32,-7,2.4,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#25332b";ctx.beginPath();ctx.arc(-e.radius*.32+.7,-6.5,1.1,0,Math.PI*2);ctx.arc(e.radius*.32+.7,-6.5,1.1,0,Math.PI*2);ctx.fill();
    ctx.restore();
    if (e.hp < e.maxHp) drawHealthBar(e.x, e.y - e.radius - 14, e.hp/e.maxHp, e.radius*1.8);
  }

  function drawHeroCommand(h) {
    if (h.dead) return;
    if (!h.selected && h.commandLife <= 0) return;
    const pulse = 1 + Math.sin(performance.now() / 115) * .12;
    ctx.save(); ctx.translate(h.tx, h.ty);
    ctx.strokeStyle = `rgba(255,220,91,${h.commandLife > 0 ? .9 : .42})`;
    ctx.fillStyle = "rgba(61,103,62,.18)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 5, 20 * pulse, 11 * pulse, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.rotate(Math.PI / 4); ctx.fillStyle = "#ffdc5e"; ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
    if (distance(h, { x: h.tx, y: h.ty }) > 24) {
      ctx.save(); ctx.strokeStyle = "rgba(255,231,137,.5)"; ctx.lineWidth = 2; ctx.setLineDash([5, 7]);
      ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(h.tx, h.ty); ctx.stroke(); ctx.restore();
    }
  }

  function drawHero(h) {
    const size = 79.1;
    if (h.dead) {
      const pulse = 1 + Math.sin(performance.now() / 210) * .08;
      ctx.save();
      ctx.translate(h.x, h.y);
      drawGroundShadow(1, 0, 18, 6, .22);
      ctx.strokeStyle = "rgba(255,220,105,.72)";
      ctx.fillStyle = "rgba(76,65,43,.28)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 23 * pulse, 12 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff0a0";
      ctx.font = "900 15px Nunito";
      ctx.textAlign = "center";
      ctx.fillText(Math.max(1, Math.ceil(h.respawnTimer)), 0, -14);
      ctx.restore();
      return;
    }
    const moving = Boolean(h.moving);
    const row = moving ? 1 : h.castAnim > 0 ? 3 : h.attackAnim > 0 ? 2 : 0;
    const frame = row === 3 ? progressFrame(1 - h.castAnim / 1.2)
      : row === 2 ? progressFrame(1 - h.attackAnim)
      : row === 1 ? walkFrame(h.walkCycle || 0)
      : 0;
    const dir = Math.cos(h.angle) >= 0 ? 1 : -1;
    ctx.save(); ctx.translate(h.x, h.y);
    if (h.selected) {
      ctx.fillStyle = "rgba(255,214,76,.16)"; ctx.strokeStyle = "#ffe16a"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 0, 27 + Math.sin(performance.now()/180)*2, 14, 0, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    }
    if (h.invulnerable > 0) {
      ctx.strokeStyle = `rgba(255,242,151,${.35 + h.invulnerable * .25})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, -2, 24, 13, 0, 0, Math.PI * 2); ctx.stroke();
    }
    drawGroundShadow(2, -1, 18, 7, .36);
    ctx.scale(dir,1);
    if(h.hitFlash>0){ctx.shadowColor="#fff3cf";ctx.shadowBlur=12;}
    if (heroSprite.complete && heroSprite.naturalWidth) drawSpriteFrame(heroSprite,row,frame,-size/2,-size*.78125,size,size);
    else {ctx.fillStyle="#315b3c";ctx.fillRect(-11,-32,22,34);ctx.fillStyle="#f0c397";ctx.beginPath();ctx.arc(0,-39,9,0,Math.PI*2);ctx.fill();}
    ctx.shadowBlur=0;
    ctx.restore();
    if (h.hp < h.maxHp) drawHealthBar(h.x,h.y-size*.72,h.hp/h.maxHp,34);
  }

  function drawHealthBar(x,y,ratio,width) {
    ctx.fillStyle="rgba(30,37,29,.75)";roundRect(x-width/2,y,width,5,3);ctx.fill();
    ctx.fillStyle=ratio>.5?"#72d254":ratio>.25?"#ffc445":"#ef5c4f";roundRect(x-width/2+1,y+1,Math.max(0,(width-2)*ratio),3,2);ctx.fill();
  }

  function drawProjectile(p) {
    if (p.trail) {
      const trailColor = p.type === "mage" ? "#bb9dff" : p.type === "bomb" ? "#c9783e" : "#ffd75c";
      p.trail.forEach((t,i)=>{ctx.globalAlpha=(i+1)/p.trail.length*.32;ctx.fillStyle=trailColor;ctx.beginPath();ctx.arc(t.x,t.y,2+i*.25,0,Math.PI*2);ctx.fill();});ctx.globalAlpha=1;
    }
    if (p.type === "archer") { ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(p.target.y-p.y,p.target.x-p.x));ctx.strokeStyle="#5d3c29";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-8,0);ctx.lineTo(7,0);ctx.stroke();ctx.restore(); }
    else if (p.type === "bomb") {
      const height = Math.min(1, p.arcLift / p.arcHeight);
      ctx.save();
      ctx.fillStyle = `rgba(20,24,20,${.24 - height * .13})`;
      ctx.beginPath(); ctx.ellipse(p.groundX, p.groundY, 9 - height * 3, 4 - height, 0, 0, Math.PI * 2); ctx.fill();
      ctx.translate(p.x,p.y); ctx.rotate(p.rotation);
      ctx.fillStyle="#343236";ctx.beginPath();ctx.arc(0,0,8,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle="#d99a3f";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(3,-5);ctx.lineTo(8,-9);ctx.stroke();
      ctx.restore();
    }
    else { ctx.fillStyle=p.type==="mage"?"#bda1ff":"#ffdd5e";ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=10;ctx.beginPath();ctx.arc(p.x,p.y,p.type==="hero"?4:6,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0; }
  }

  function drawParticles() {
    state.particles.forEach(p=>{
      ctx.globalAlpha=Math.max(0,p.life/p.maxLife);ctx.fillStyle=p.color;ctx.strokeStyle=p.color;ctx.beginPath();
      if (p.ring) { const progress=1-p.life/p.maxLife;ctx.lineWidth=5*(1-progress)+1;ctx.arc(p.x,p.y,p.size*progress,0,Math.PI*2);ctx.stroke(); }
      else { ctx.arc(p.x,p.y,p.size,0,Math.PI*2);ctx.fill(); }
    });
    ctx.globalAlpha=1;
    state.floaters.forEach(f=>{ctx.globalAlpha=Math.min(1,f.life/.25);ctx.fillStyle=f.color;ctx.strokeStyle="rgba(38,53,38,.55)";ctx.lineWidth=3;ctx.font="900 15px Baloo 2";ctx.textAlign="center";ctx.strokeText(f.text,f.x,f.y);ctx.fillText(f.text,f.x,f.y);});
    ctx.globalAlpha=1;
  }

  function roundRect(x,y,w,h,r) {
    if (w <= 0 || h <= 0) return;
    const rr=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+rr,y);ctx.arcTo(x+w,y,x+w,y+h,rr);ctx.arcTo(x+w,y+h,x,y+h,rr);ctx.arcTo(x,y+h,x,y,rr);ctx.arcTo(x,y,x+w,y,rr);ctx.closePath();
  }

  function distance(a,b) { return Math.hypot(a.x-b.x,a.y-b.y); }
  function formatTime(seconds) { const m=Math.floor(seconds/60),s=Math.floor(seconds%60);return `${m}:${String(s).padStart(2,"0")}`; }

  function canvasPoint(event) {
    const rect=canvas.getBoundingClientRect();return {x:(event.clientX-rect.left)*W/rect.width,y:(event.clientY-rect.top)*H/rect.height};
  }

  function handlePointerDown(event) {
    if (!state.started || state.paused || state.ended) return;
    event.preventDefault();
    ensureAudio();
    const p=canvasPoint(event);
    const touchInput = event.pointerType === "touch" || event.pointerType === "pen";
    const touchRadius = touchInput
      ? Math.max(44, 24 * W / canvas.getBoundingClientRect().width)
      : 0;
    if (state.militiaMode && event.button !== 2) { spawnMilitia(p); return; }
    if (event.button === 2) { commandHero(p); return; }
    // Build pads keep their click area when a crowd passes over them.
    // Explicit hero commands still take precedence over tower selection.
    const slot = slots.filter(s => distance(s,p) < (touchInput ? touchRadius : 36))
      .sort((a,b) => distance(a,p) - distance(b,p))[0];
    if (slot && !state.hero.selected) { openSlot(slot); playSound("click"); return; }
    const enemy = enemyAtPoint(p, touchInput ? 28 : 12, touchInput ? touchRadius : 27);
    if (enemy) {
      if (state.hero.selected && !state.hero.dead) commandHeroAttack(enemy);
      else { showEnemyInspector(enemy); playSound("click"); }
      return;
    }
    if (!state.hero.dead && distance(state.hero,p) < (touchInput ? touchRadius : 31)) {
      setHeroSelected(!state.hero.selected); closePanel(); playSound("click"); return;
    }
    if (slot) {openSlot(slot);playSound("click");return;}
    if (state.hero.selected) { commandHero(p); return; }
    closePanel();
  }

  function handlePointerMove(event) {
    const p=canvasPoint(event); pointer=p;
    hoveredEnemy=enemyAtPoint(p); hoveredSlot=slots.find(s=>distance(s,p)<36)||null;
    hoveredHero=!state.hero.dead&&distance(state.hero,p)<31;
    canvas.style.cursor=hoveredEnemy||hoveredSlot||hoveredHero?"pointer":state.hero.selected?"crosshair":"default";
    if (hoveredEnemy) {
      ui.tooltip.innerHTML=enemyTooltipMarkup(hoveredEnemy);
      ui.tooltip.style.left=`${Math.min(window.innerWidth-292,event.clientX+12)}px`;
      ui.tooltip.style.top=`${Math.min(window.innerHeight-150,event.clientY+12)}px`;
      ui.tooltip.classList.remove("hidden");
    } else if (hoveredSlot&&hoveredSlot.tower) {
      const base=towerTypes[hoveredSlot.tower.type],stats=towerStats(hoveredSlot.tower);
      ui.tooltip.innerHTML=`<b>${base.name} • R${hoveredSlot.tower.level}</b><br>Šteta ${stats.damage} · Domet ${stats.range}`;
      ui.tooltip.style.left=`${event.clientX+12}px`;ui.tooltip.style.top=`${event.clientY+12}px`;ui.tooltip.classList.remove("hidden");
    } else if (hoveredHero) {
      const stats = heroStats(state.hero);
      ui.tooltip.innerHTML=`<b>Luma • Razina ${state.hero.level}</b><br>
        ${Math.ceil(state.hero.hp)}/${state.hero.maxHp} HP · ${Math.round(stats.armor * 100)}% oklopa · ${stats.damage} magijske štete<br>
        Klik: odaberi · Desni klik: pomak · Q: Nova · E: Zavjet`;
      ui.tooltip.style.left=`${event.clientX+12}px`;ui.tooltip.style.top=`${event.clientY+12}px`;ui.tooltip.classList.remove("hidden");
    } else ui.tooltip.classList.add("hidden");
  }

  function setHeroSelected(selected) {
    if (state.hero.dead) selected = false;
    state.hero.selected = selected;
    if (selected) state.militiaMode = false;
    ui.heroButton.classList.toggle("selected", selected);
    updateHud();
  }

  function commandHero(point) {
    if (!state.started || state.paused || state.ended || state.hero.dead) return;
    setHeroSelected(true);
    closePanel();
    const targetX = Math.max(35, Math.min(W - 35, point.x));
    const targetY = Math.max(75, Math.min(H - 45, point.y));
    const moveDistance = Math.hypot(targetX - state.hero.x, targetY - state.hero.y);
    state.hero.focusTargetId = null;
    if (moveDistance > 4) {
      releaseHeroBlock();
      state.hero.disengageGrace = .12;
      state.hero.repositioning = true;
    } else {
      state.hero.disengageGrace = 0;
      state.hero.repositioning = false;
    }
    state.hero.tx = targetX;
    state.hero.ty = targetY;
    state.hero.commandLife = 1.1;
    addFloater(state.hero.tx, state.hero.ty - 12, "Na putu!", "#fff0a1", .65);
    playSound("move");
  }

  function commandHeroAttack(enemy) {
    const hero = state.hero;
    if (!state.started || state.paused || state.ended || hero.dead || enemy.dead) return;
    setHeroSelected(true);
    closePanel();
    hero.focusTargetId = enemy.id;
    const needsMove = distance(hero, enemy) > 112;
    if (needsMove) {
      releaseHeroBlock();
      hero.disengageGrace = .12;
      hero.repositioning = true;
    } else {
      hero.disengageGrace = 0;
      hero.repositioning = false;
      hero.tx = hero.x;
      hero.ty = hero.y;
    }
    hero.commandLife = 1.1;
    addFloater(enemy.x, enemy.y - enemy.radius - 12, "Napadni!", "#fff0a1", .65);
    playSound("move");
  }

  function castHeroSkill() {
    const h = state.hero;
    if (!state.started || state.paused || state.ended || h.dead || h.skillCooldown > 0) return;
    h.skillCooldown = h.skillMax;
    h.castAnim = 1.2;
    h.combatTimer = 4;
    setHeroSelected(true);
    const radius = 132;
    const targets = state.enemies.filter(e => !e.dead && distance(h,e) <= radius);
    const novaDamage = heroStats(h).novaDamage;
    targets.forEach(e => damageEnemy(e, novaDamage, "heroSkill"));
    burst(h.x, h.y - 8, "#ffd451", 38, 1.8);
    state.particles.push({x:h.x,y:h.y-10,vx:0,vy:0,life:.7,maxLife:.7,color:"#fff0a5",size:radius*.72,ring:true});
    addFloater(h.x, h.y - 48, targets.length ? `Sunčeva nova • ${targets.length}` : "Sunčeva nova", "#fff3a1", 1.2);
    state.flash = Math.max(state.flash, .42);
    playSound("ability"); updateHud();
  }

  function castHeroSupport() {
    const h = state.hero;
    if (!state.started || state.paused || state.ended || h.dead
      || h.level < HERO_SUPPORT_UNLOCK_LEVEL || h.supportCooldown > 0) return;
    const radius = 150;
    const allies = state.soldiers.filter(soldier =>
      !soldier.dead && distance(h, soldier) <= radius
    );
    if (!allies.length) {
      showToast("Nema pješadije u dometu Sunčanog zavjeta");
      return;
    }
    const healBase = 45 + (h.level - HERO_SUPPORT_UNLOCK_LEVEL) * 5;
    const blessingDuration = hasTech("unitVeterans") ? 8 : 6;
    allies.forEach(soldier => {
      const heal = Math.min(healBase, soldier.maxHp * .4);
      soldier.hp = Math.min(soldier.maxHp, soldier.hp + heal);
      soldier.buffTimer = Math.max(soldier.buffTimer || 0, blessingDuration);
      burst(soldier.x, soldier.y - 8, "#dfff8b", 8, .7);
    });
    h.supportCooldown = h.supportMax;
    h.castAnim = 1.2;
    setHeroSelected(true);
    burst(h.x, h.y - 8, "#dfff8b", 28, 1.4);
    state.particles.push({
      x: h.x, y: h.y, vx: 0, vy: 0,
      life: .65, maxLife: .65, color: "#dfff8b", size: radius * .72, ring: true
    });
    addFloater(h.x, h.y - 48, `Sunčani zavjet • ${allies.length}`, "#efffa7", 1.2);
    playSound("ability");
    updateHud();
  }

  function togglePause(force) {
    if (!state.started || state.ended) return;
    if (!ui.codex.classList.contains("hidden") || !ui.techTree.classList.contains("hidden")) return;
    state.paused=typeof force==="boolean"?force:!state.paused;
    ui.pauseScreen.classList.toggle("hidden",!state.paused);ui.pause.textContent=state.paused?"▶":"Ⅱ";
    ui.pause.setAttribute("aria-label", state.paused ? "Nastavi igru" : "Pauziraj igru");
    ui.tooltip.classList.add("hidden");
    if (state.paused) ui.resume.focus();
    updateHud();
    if (!state.paused) { lastTime=performance.now(); ui.pause.focus(); }
  }

  function showToast(message) {
    ui.toast.textContent=message;ui.toast.classList.remove("hidden");clearTimeout(toastTimer);toastTimer=setTimeout(()=>ui.toast.classList.add("hidden"),2100);
  }

  function updateBest() {
    const best=Number(localStorage.getItem("sunvale-best")||0);ui.bestScore.textContent=best?`Najbolje: ${best.toLocaleString("hr-HR")}`:"Najbolje: —";
  }

  function ensureAudio() {
    if (!audioContext) audioContext=new (window.AudioContext||window.webkitAudioContext)();
    if (audioContext.state==="suspended") audioContext.resume();
  }

  function tone(freq,duration=.08,type="sine",volume=.04,delay=0) {
    if (!soundEnabled||!audioContext)return;const o=audioContext.createOscillator(),g=audioContext.createGain();o.type=type;o.frequency.setValueAtTime(freq,audioContext.currentTime+delay);g.gain.setValueAtTime(volume,audioContext.currentTime+delay);g.gain.exponentialRampToValueAtTime(.001,audioContext.currentTime+delay+duration);o.connect(g);g.connect(audioContext.destination);o.start(audioContext.currentTime+delay);o.stop(audioContext.currentTime+delay+duration);
  }

  function playSound(name) {
    if (!soundEnabled)return;
    const sounds={
      click:()=>tone(300,.04,"sine",.025),build:()=>{tone(240,.09,"triangle",.05);tone(480,.12,"sine",.04,.06);},upgrade:()=>{tone(420,.08,"sine",.05);tone(620,.1,"sine",.05,.07);tone(840,.14,"sine",.04,.14);},sell:()=>tone(210,.13,"triangle",.04),
      archer:()=>tone(520,.035,"square",.018),bomb:()=>tone(85,.12,"triangle",.05),mage:()=>{tone(510,.07,"sine",.025);tone(760,.09,"sine",.02,.03);},soldier:()=>tone(185,.045,"triangle",.016),reinforce:()=>{tone(260,.1,"triangle",.05);tone(390,.12,"triangle",.045,.08);tone(520,.14,"triangle",.04,.16);},hero:()=>tone(660,.045,"triangle",.02),
      down:()=>tone(150,.06,"triangle",.022),leak:()=>{tone(115,.16,"sawtooth",.04);tone(80,.18,"sawtooth",.03,.08);},wave:()=>{tone(330,.11,"triangle",.05);tone(494,.14,"triangle",.045,.1);},complete:()=>{tone(520,.12,"sine",.045);tone(660,.12,"sine",.04,.1);tone(780,.16,"sine",.035,.2);},move:()=>tone(460,.05,"sine",.02),ability:()=>{tone(330,.18,"sine",.05);tone(660,.22,"triangle",.06,.04);tone(990,.3,"sine",.04,.1);},boss:()=>{tone(90,.35,"sawtooth",.055);tone(67,.45,"sawtooth",.04,.25);},bossDown:()=>{tone(220,.2,"triangle",.06);tone(440,.25,"sine",.05,.12);},victory:()=>{[523,659,784,1046].forEach((f,i)=>tone(f,.28,"sine",.05,i*.13));},defeat:()=>{[260,195,130].forEach((f,i)=>tone(f,.3,"triangle",.05,i*.18));}
    };(sounds[name]||(()=>{}))();
  }

  function beginGame() {
    ensureAudio();state.started=true;ui.startScreen.classList.add("hidden");ui.startWave.disabled=false;showToast("Izgradi kule, postavi Lumu, pa pokreni prvi val.");playSound("complete");updateHud();
  }

  function restartGame() {resetState();state.started=true;ui.startScreen.classList.add("hidden");ui.endScreen.classList.add("hidden");showToast(`${activeLevel.name}: nova obrana počinje!`);lastTime=performance.now();updateHud();}

  function handleKeyDown(event) {
    if (event.repeat) return;
    if (event.key === "Escape") {
      if (!ui.techTree.classList.contains("hidden")) closeTechTree();
      else if (!ui.codex.classList.contains("hidden")) closeCodex();
      else if (state.paused) togglePause(false);
      else if (state.selectedSlot || state.hero.selected || state.militiaMode || state.inspectedEnemy) {
        closeEnemyInspector(); closePanel(); setHeroSelected(false); setMilitiaMode(false);
      } else togglePause(true);
      return;
    }
    if (!ui.codex.classList.contains("hidden") || !ui.techTree.classList.contains("hidden")) return;
    if (event.code === "Space") { event.preventDefault(); togglePause(); return; }
    if (state.paused) {
      if (event.key === "Tab") {
        const buttons = [ui.resume, ui.pauseRestart, ui.pauseCampaign];
        const index = buttons.indexOf(document.activeElement);
        event.preventDefault();
        buttons[(index + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
      }
      return;
    }
    const key = event.key.toLowerCase();
    if (key === "w") startWave();
    if (key === "q") castHeroSkill();
    if (key === "e") castHeroSupport();
    if (key === "r") setMilitiaMode(!state.militiaMode);
    if (["1", "2", "3"].includes(key)) { state.speed = Number(key); ui.speed.textContent = `${key}×`; }
  }

  function bindEvents() {
    canvas.addEventListener("pointerdown",handlePointerDown);canvas.addEventListener("contextmenu",event=>event.preventDefault());canvas.addEventListener("pointermove",handlePointerMove);canvas.addEventListener("pointerleave",()=>{hoveredSlot=null;hoveredHero=false;hoveredEnemy=null;ui.tooltip.classList.add("hidden");});
    ui.play.addEventListener("click",beginGame);ui.restart.addEventListener("click",restartGame);ui.campaignButton.addEventListener("click",showCampaign);ui.closePanel.addEventListener("click",closePanel);ui.startWave.addEventListener("click",startWave);
    ui.techButton.addEventListener("click",openTechTree);ui.openTechFromCampaign.addEventListener("click",openTechTree);ui.endTech.addEventListener("click",openTechTree);ui.closeTech.addEventListener("click",closeTechTree);ui.resetTech.addEventListener("click",resetTechTree);
    ui.techTree.addEventListener("click",event=>{if(event.target===ui.techTree)closeTechTree();});
    ui.codexButton.addEventListener("click",openCodex);ui.closeCodex.addEventListener("click",closeCodex);ui.closeEnemyInspector.addEventListener("click",closeEnemyInspector);
    ui.codex.addEventListener("click",event=>{if(event.target===ui.codex)closeCodex();});
    ui.heroButton.addEventListener("click",()=>{if(!state.started||state.ended||state.hero.dead)return;setHeroSelected(!state.hero.selected);closePanel();playSound("click");});
    ui.heroSkill.addEventListener("click",castHeroSkill);
    ui.heroSupport.addEventListener("click",castHeroSupport);
    ui.militia.addEventListener("click",()=>setMilitiaMode(!state.militiaMode));
    ui.pause.addEventListener("click",()=>togglePause());
    ui.resume.addEventListener("click",()=>togglePause(false));
    ui.nextLevel.addEventListener("click", () => {
      if (!state.ended || state.lives <= 0 || activeLevelIndex + 1 >= LEVELS.length) return;
      selectLevel(activeLevelIndex + 1);
      beginGame();
    });
    ui.pauseRestart.addEventListener("click",restartGame);
    ui.pauseCampaign.addEventListener("click",showCampaign);
    ui.speed.addEventListener("click",()=>{state.speed=state.speed===1?2:state.speed===2?3:1;ui.speed.textContent=`${state.speed}×`;showToast(`Brzina ${state.speed}×`);});
    ui.sound.addEventListener("click",()=>{soundEnabled=!soundEnabled;ui.sound.textContent=soundEnabled?"♪":"×";ui.sound.style.opacity=soundEnabled?"1":".55";if(soundEnabled){ensureAudio();playSound("click");}});
    window.addEventListener("keydown",handleKeyDown);
    document.addEventListener("visibilitychange",()=>{if(document.hidden&&state.started&&!state.ended)togglePause(true);});
  }

  function loop(now) {
    const raw=Math.min(.04,(now-lastTime)/1000);lastTime=now;update(raw*state.speed);draw();requestAnimationFrame(loop);
  }

  configureLevel(activeLevelIndex);resetState();bindEvents();renderCampaign();updateBest();requestAnimationFrame(loop);
})();
