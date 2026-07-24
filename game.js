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
    heroCard: $("heroCard"), heroButton: $("heroButton"), heroLevel: $("heroLevel"),
    heroHealth: $("heroHealth"), heroXp: $("heroXp"), heroStatus: $("heroStatus"), heroHint: $("heroHint"),
    heroSkill: $("heroSkillButton"), heroSkillText: $("heroSkillText"),
    heroSupport: $("heroSupportButton"), heroSupportText: $("heroSupportText"), heroBanner: $("heroCommandBanner"),
    militia: $("militiaButton"), militiaCooldown: $("militiaCooldown"), militiaBanner: $("militiaCommandBanner"),
    startScreen: $("startScreen"), play: $("playBtn"), endScreen: $("endScreen"), restart: $("restartBtn"),
    campaignButton: $("campaignBtn"), endTech: $("endTechBtn"),
    campaignKicker: $("campaignKicker"), campaignTitle: $("campaignTitle"), campaignIntro: $("campaignIntro"),
    levelSelect: $("levelSelect"), openTechFromCampaign: $("openTechFromCampaign"),
    endEmblem: $("endEmblem"), endKicker: $("endKicker"), endTitle: $("endTitle"), endMessage: $("endMessage"),
    resultStars: $("resultStars"), resultKills: $("resultKills"), resultTime: $("resultTime"),
    pause: $("pauseBtn"), pauseScreen: $("pauseScreen"), speed: $("speedBtn"), sound: $("soundBtn"),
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
    }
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
      intermission: WAVE_COUNTDOWN, spawnQueue: [], spawnClock: 0,
   …17500 tokens truncated… ctx.fillStyle=def.accent;ctx.beginPath();ctx.arc(-11,-20,9,0,Math.PI*2);ctx.arc(8,-22,10,0,Math.PI*2);ctx.fill();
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
    const enemy = enemyAtPoint(p, touchInput ? 28 : 12, touchInput ? touchRadius : 27);
    if (enemy) {
      if (state.hero.selected && !state.hero.dead) commandHeroAttack(enemy);
      else { showEnemyInspector(enemy); playSound("click"); }
      return;
    }
    if (!state.hero.dead && distance(state.hero,p) < (touchInput ? touchRadius : 31)) {
      setHeroSelected(!state.hero.selected); closePanel(); playSound("click"); return;
    }
    const slot=slots.find(s=>distance(s,p)<(touchInput ? touchRadius : 36));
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
    state.paused=typeof force==="boolean"?force:!state.paused;
    ui.pauseScreen.classList.toggle("hidden",!state.paused);ui.pause.textContent=state.paused?"▶":"Ⅱ";
    if (!state.paused) lastTime=performance.now();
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
    ensureAudio();state.started=true;ui.startScreen.classList.add("hidden");ui.startWave.disabled=false;showToast(`${activeLevel.name}: prvi val kreće za ${WAVE_COUNTDOWN} sekundi`);playSound("complete");updateHud();
  }

  function restartGame() {resetState();state.started=true;ui.startScreen.classList.add("hidden");ui.endScreen.classList.add("hidden");showToast(`${activeLevel.name}: nova obrana počinje!`);lastTime=performance.now();updateHud();}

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
    ui.pause.addEventListener("click",()=>togglePause());ui.pauseScreen.addEventListener("click",()=>togglePause(false));
    ui.speed.addEventListener("click",()=>{state.speed=state.speed===1?2:state.speed===2?3:1;ui.speed.textContent=`${state.speed}×`;showToast(`Brzina ${state.speed}×`);});
    ui.sound.addEventListener("click",()=>{soundEnabled=!soundEnabled;ui.sound.textContent=soundEnabled?"♪":"×";ui.sound.style.opacity=soundEnabled?"1":".55";if(soundEnabled){ensureAudio();playSound("click");}});
    window.addEventListener("keydown",event=>{if(event.key==="Escape"){if(!ui.techTree.classList.contains("hidden"))closeTechTree();else if(!ui.codex.classList.contains("hidden"))closeCodex();else{closeEnemyInspector();closePanel();setHeroSelected(false);setMilitiaMode(false);}return;}if(!ui.codex.classList.contains("hidden")||!ui.techTree.classList.contains("hidden"))return;if(event.code==="Space"){event.preventDefault();togglePause();}if(event.key.toLowerCase()==="w")startWave();if(event.key.toLowerCase()==="q")castHeroSkill();if(event.key.toLowerCase()==="e")castHeroSupport();if(event.key.toLowerCase()==="r")setMilitiaMode(!state.militiaMode);if(event.key==="1"){state.speed=1;ui.speed.textContent="1×";}if(event.key==="2"){state.speed=2;ui.speed.textContent="2×";}if(event.key==="3"){state.speed=3;ui.speed.textContent="3×";}});
    document.addEventListener("visibilitychange",()=>{if(document.hidden&&state.started&&!state.ended)togglePause(true);});
  }

  function loop(now) {
    const raw=Math.min(.04,(now-lastTime)/1000);lastTime=now;update(raw*state.speed);draw();requestAnimationFrame(loop);
  }

  configureLevel(activeLevelIndex);resetState();bindEvents();renderCampaign();updateBest();requestAnimationFrame(loop);
})();
