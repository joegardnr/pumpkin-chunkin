// Core constants, round configs, and entity factories for Pumpkin Chunkin
const Chunkin = (() => {
  const W = 450;
  const H = 800;
  const LAUNCH_Y = 695;
  const CREEK_Y = 92;
  const WOODS_TOP_Y = 105;
  const WOODS_BOTTOM_Y = 255;
  const PUMPKINS_PER_ROUND = 10;

  const SCORE = {
    RAMP: 100,
    TREE: 150,
    TRASHCAN: 250,
    CREEK: 300,
    AIR_COMBO: 50,
    ROTTEN: -50,
    YARD_TREE_BREAK: -50,
    DEER: -100,
    TURKEY: -100,
    FLASH: -150,
    SCHOONER: 1000,
    GATOR: 500,
    COMMODORE: 2000,
    CARDINALS: 2500,
    MARSHMALLOW: 25,
    JUMBO_MARSHMALLOW: 50,
    GOLDEN_MARSHMALLOW: 100
  };

  const ROUNDS = [
    {
      index: 0,
      name: "Crisp Morning",
      rottenChance: 0.1,
      wobbleMult: 0.85,
      wildlifeInterval: [7.5, 13.0],
      flashRogueChance: 0.035,
      ramp: { x: 158, y: 360, angle: -0.04 },
      trashcan: { x: 300, y: 305, angle: 0.06 },
      grassTop: "#6d8843",
      grassBottom: "#4f722e",
      stripeTint: "rgba(255, 240, 185, 0.08)",
      woodsBg: "#3d3421",
      ambientOverlay: "rgba(255, 248, 224, 0.06)",
      creekTop: "#357ca1",
      creekBottom: "#245c7d",
      treeSlots: [
        { x: 42, y: 142, r: 15, color: "#c84628" },
        { x: 92, y: 186, r: 15, color: "#e6a728" },
        { x: 136, y: 132, r: 15, color: "#b63222" },
        { x: 162, y: 214, r: 14, color: "#df8b24" },
        { x: 204, y: 160, r: 16, color: "#a94024" },
        { x: 238, y: 232, r: 14, color: "#d45d20" },
        { x: 274, y: 126, r: 15, color: "#e6a728" },
        { x: 308, y: 184, r: 16, color: "#c84628" },
        { x: 342, y: 226, r: 14, color: "#df8b24" },
        { x: 364, y: 140, r: 15, color: "#b63222" },
        { x: 406, y: 192, r: 15, color: "#a94024" },
        { x: 118, y: 240, r: 14, color: "#9c2f20" }
      ]
    },
    {
      index: 1,
      name: "Breezy Afternoon",
      rottenChance: 0.1,
      wobbleMult: 1.0,
      wildlifeInterval: [6.0, 11.0],
      flashRogueChance: 0.055,
      ramp: { x: 294, y: 350, angle: 0.05 },
      trashcan: { x: 145, y: 296, angle: -0.08 },
      grassTop: "#75823d",
      grassBottom: "#536c2b",
      stripeTint: "rgba(255, 232, 160, 0.09)",
      woodsBg: "#3a2e1d",
      ambientOverlay: "rgba(255, 228, 175, 0.07)",
      creekTop: "#2f7496",
      creekBottom: "#205370",
      treeSlots: [
        { x: 40, y: 182, r: 15, color: "#d97a22" },
        { x: 82, y: 132, r: 15, color: "#b52d24" },
        { x: 122, y: 214, r: 15, color: "#e5ab2a" },
        { x: 164, y: 148, r: 15, color: "#c94326" },
        { x: 198, y: 236, r: 14, color: "#9c2f20" },
        { x: 224, y: 124, r: 16, color: "#d68d24" },
        { x: 256, y: 188, r: 15, color: "#bf5820" },
        { x: 292, y: 140, r: 15, color: "#b52d24" },
        { x: 320, y: 224, r: 15, color: "#e5ab2a" },
        { x: 358, y: 162, r: 16, color: "#d97a22" },
        { x: 394, y: 210, r: 14, color: "#c94326" },
        { x: 412, y: 134, r: 14, color: "#d68d24" },
        { x: 64, y: 238, r: 14, color: "#8f2c22" }
      ]
    },
    {
      index: 2,
      name: "Golden Hour",
      rottenChance: 0.1,
      wobbleMult: 1.15,
      wildlifeInterval: [5.2, 9.5],
      flashRogueChance: 0.075,
      ramp: { x: 222, y: 344, angle: 0.02 },
      trashcan: { x: 334, y: 288, angle: -0.1 },
      grassTop: "#837b36",
      grassBottom: "#5f6829",
      stripeTint: "rgba(255, 200, 110, 0.11)",
      woodsBg: "#3e2b18",
      ambientOverlay: "rgba(255, 185, 95, 0.11)",
      creekTop: "#3d6f8a",
      creekBottom: "#284c66",
      treeSlots: [
        { x: 44, y: 140, r: 16, color: "#c23220" },
        { x: 78, y: 214, r: 15, color: "#e6a026" },
        { x: 118, y: 156, r: 15, color: "#c76822" },
        { x: 154, y: 236, r: 15, color: "#a83322" },
        { x: 178, y: 122, r: 15, color: "#d15622" },
        { x: 216, y: 184, r: 16, color: "#e6a026" },
        { x: 256, y: 132, r: 15, color: "#b82e24" },
        { x: 278, y: 220, r: 15, color: "#df8420" },
        { x: 318, y: 154, r: 15, color: "#c23220" },
        { x: 348, y: 234, r: 14, color: "#a83322" },
        { x: 382, y: 128, r: 15, color: "#d15622" },
        { x: 406, y: 192, r: 16, color: "#b82e24" },
        { x: 138, y: 190, r: 14, color: "#df8420" }
      ]
    },
    {
      index: 3,
      name: "Thanksgiving Sunset",
      rottenChance: 0.1,
      wobbleMult: 1.25,
      wildlifeInterval: [4.5, 8.2],
      flashRogueChance: 0.095,
      ramp: { x: 140, y: 336, angle: -0.06 },
      trashcan: { x: 228, y: 286, angle: 0.09 },
      grassTop: "#7f6a34",
      grassBottom: "#595729",
      stripeTint: "rgba(255, 165, 95, 0.11)",
      woodsBg: "#332216",
      ambientOverlay: "rgba(235, 128, 72, 0.13)",
      creekTop: "#495d7a",
      creekBottom: "#2b3b54",
      treeSlots: [
        { x: 38, y: 164, r: 15, color: "#9e2b20" },
        { x: 74, y: 124, r: 15, color: "#d97a20" },
        { x: 102, y: 212, r: 15, color: "#bf3822" },
        { x: 138, y: 146, r: 15, color: "#e09c24" },
        { x: 168, y: 238, r: 14, color: "#aa3020" },
        { x: 198, y: 174, r: 16, color: "#cf5920" },
        { x: 232, y: 122, r: 15, color: "#e6a428" },
        { x: 266, y: 204, r: 15, color: "#8f2c22" },
        { x: 298, y: 138, r: 16, color: "#bf3822" },
        { x: 326, y: 232, r: 15, color: "#d97a20" },
        { x: 356, y: 166, r: 15, color: "#aa3020" },
        { x: 386, y: 124, r: 15, color: "#cf5920" },
        { x: 412, y: 206, r: 15, color: "#e09c24" },
        { x: 54, y: 234, r: 14, color: "#8f2c22" }
      ]
    }
  ];

  const PUMPKIN_COLORS = [
    { name: "Orange", main: "#f2741f", shade: "#b8440e", hi: "#ffa654", weight: 32 },
    { name: "Burnt Orange", main: "#d6511c", shade: "#912a0c", hi: "#f0854b", weight: 20 },
    { name: "Golden", main: "#f4a236", shade: "#bd6a10", hi: "#ffcf76", weight: 16 },
    { name: "Peach", main: "#efb37a", shade: "#bc7438", hi: "#ffdab2", weight: 12 },
    { name: "White Ghost", main: "#f3efe4", shade: "#bfb8a5", hi: "#ffffff", weight: 20 }
  ];

  const PUMPKIN_SIZES = [
    { id: "small", label: "Small", r: 14, mass: 0.85, speedMult: 1.12, wobbleMult: 0.9, weight: 22 },
    { id: "medium", label: "Medium", r: 18, mass: 1.0, speedMult: 1.0, wobbleMult: 1.0, weight: 38 },
    { id: "large", label: "Large", r: 22, mass: 1.2, speedMult: 0.93, wobbleMult: 1.12, weight: 26 },
    { id: "jumbo", label: "Jumbo", r: 26, mass: 1.4, speedMult: 0.86, wobbleMult: 1.22, weight: 14 }
  ];

  const PUMPKIN_SHAPES = [
    { id: "round", label: "Round", rx: 1.06, ry: 0.96, wobbleMult: 0.85, veerMult: 0.9, weight: 40 },
    { id: "flat", label: "Flat", rx: 1.24, ry: 0.82, wobbleMult: 1.35, veerMult: 1.1, weight: 36 },
    { id: "tall", label: "Tall", rx: 0.92, ry: 1.12, wobbleMult: 1.05, veerMult: 1.3, weight: 24 }
  ];

  function pickWeighted(list) {
    const total = list.reduce((sum, item) => sum + item.weight, 0);
    let r = Math.random() * total;
    for (const item of list) {
      r -= item.weight;
      if (r <= 0) return item;
    }
    return list[0];
  }

  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function getPerspectiveScale(y) {
    // y=700 -> 1.0, y=80 -> 0.44
    const t = clamp((y - 80) / (700 - 80), 0, 1.08);
    return 0.44 + t * 0.56;
  }

  function createPumpkin(roundIndex, rottenCountThisRound, isFirstEver = false) {
    const round = ROUNDS[clamp(roundIndex, 0, ROUNDS.length - 1)];
    const color = pickWeighted(PUMPKIN_COLORS);
    const size = pickWeighted(PUMPKIN_SIZES);
    const shape = pickWeighted(PUMPKIN_SHAPES);

    const canBeRotten = !isFirstEver && rottenCountThisRound < 2;
    const isRotten = canBeRotten && Math.random() < round.rottenChance;

    // 4-tier curve odds calibrated to field width W=450 over ~1.77s roll:
    // 10% exactly straight, 60% slight (~20% of field), 20% more (~35%), 10% heavy (~50%)
    const curveRoll = Math.random();
    const veerSign = Math.random() < 0.5 ? -1 : 1;
    let veer = 0;
    let wobbleAmp = 0;
    if (curveRoll < 0.10) {
      veer = 0;
      wobbleAmp = 0;
    } else if (curveRoll < 0.70) {
      veer = veerSign * randRange(51, 64) * size.speedMult;
      wobbleAmp = randRange(12, 24) * shape.wobbleMult * round.wobbleMult;
    } else if (curveRoll < 0.90) {
      veer = veerSign * randRange(92, 110) * size.speedMult;
      wobbleAmp = randRange(16, 32) * shape.wobbleMult * round.wobbleMult;
    } else {
      veer = veerSign * randRange(132, 156) * size.speedMult;
      wobbleAmp = randRange(18, 36) * shape.wobbleMult * round.wobbleMult;
    }
    const wobbleFreq = randRange(2.6, 5.0);

    return {
      id: Math.random().toString(36).slice(2, 9),
      x: W / 2,
      y: LAUNCH_Y,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      radius: size.r,
      sizeLabel: size.label,
      sizeId: size.id,
      shapeId: shape.id,
      shapeLabel: shape.label,
      rxFactor: shape.rx,
      ryFactor: shape.ry,
      colorName: color.name,
      colorMain: color.main,
      colorShade: color.shade,
      colorHi: color.hi,
      mass: size.mass,
      speedMult: size.speedMult,
      veer,
      wobbleAmp,
      wobbleFreq,
      wobblePhase: randRange(0, Math.PI * 2),
      age: 0,
      rot: randRange(-0.2, 0.2),
      rotSpeed: 0,
      rollDist: 0,
      isRotten,
      hasBroken: false,
      rottenBreakY: randRange(365, 555),
      state: "ready", // ready | rolling | inTrashcan | exploded | inCreek | rotted | done
      hitRamp: false,
      hitTrashcan: false,
      hitFlash: false,
      hitYardTree: false,
      hitAnimals: new Set(),
      driftVx: 0,
      doneTimer: 0,
      bounced: false
    };
  }

  function createField(roundIndex) {
    const round = ROUNDS[clamp(roundIndex, 0, ROUNDS.length - 1)];

    const ramp = {
      x: round.ramp.x,
      y: round.ramp.y,
      width: 68,
      height: 50,
      angle: round.ramp.angle,
      boostAnim: 0
    };

    const trashcan = {
      x: round.trashcan.x,
      y: round.trashcan.y,
      width: 54,
      height: 58,
      angle: round.trashcan.angle,
      rattleTimer: 0,
      flashNeedsReset: false,
      targetX: round.trashcan.x,
      hitCount: 0,
      lidOffsetX: 38,
      lidOffsetY: -6
    };

    const trees = round.treeSlots.map((slot, idx) => ({
      id: idx,
      x: slot.x + randRange(-8, 8),
      y: slot.y + randRange(-6, 6),
      trunkRadius: slot.r,
      canopyRadius: slot.r * randRange(2.45, 2.9),
      color: slot.color,
      shadeColor: idx % 2 === 0 ? "rgba(38, 16, 8, 0.25)" : "rgba(55, 24, 10, 0.22)",
      shakeTimer: 0,
      hitCount: 0
    }));

    // Lone narrow yard tree just past the launch crest (~25% from the right edge)
    trees.push({
      id: trees.length,
      x: Math.round(W * 0.75), // 338 (25% from right edge of W=450)
      y: 590,                  // just past LAUNCH_Y (695)
      trunkRadius: 8,          // narrower than regular trees (14-16) even with foreground perspective scale
      canopyRadius: 19,        // narrower, compact canopy (~39px wide vs ~51px woodline canopies)
      color: "#d46e22",
      shadeColor: "rgba(32, 42, 14, 0.24)",
      shakeTimer: 0,
      hitCount: 0,
      isYardTree: true
    });

    const flash = {
      x: 412,
      y: 332,
      homeX: 412,
      homeY: 332,
      targetX: 412,
      targetY: 332,
      state: "idle_sideline", // idle_sideline | walking_to_target | adjusting | returning | dodging | bonked
      stateTimer: 0,
      invulnTimer: 0,
      speech: "",
      speechTimer: 0,
      walkPhase: 0,
      facing: -1,
      job: null, // "trashcan" | "ramp" | "rogue"
      hopZ: 0,
      hopVz: 0,
      dodgeOriginX: 412,
      nextRogueTimer: randRange(9, 16)
    };

    // Decorative creek rocks
    const rocks = [];
    for (let i = 0; i < 10; i++) {
      rocks.push({
        x: 24 + i * 44 + randRange(-14, 14),
        y: randRange(36, 94),
        rx: randRange(7, 15),
        ry: randRange(4, 9),
        tone: Math.random() < 0.5 ? "#6e736b" : "#565d58"
      });
    }

    // Scattered fallen leaves on hill and woodline
    const groundLeaves = [];
    const leafColors = ["#c94022", "#e28d22", "#a8331e", "#d9a92a", "#8a4b21"];
    for (let i = 0; i < 42; i++) {
      const inWoods = i < 26;
      groundLeaves.push({
        x: randRange(12, W - 12),
        y: inWoods ? randRange(108, 258) : randRange(260, 740),
        rot: randRange(0, Math.PI * 2),
        size: inWoods ? randRange(4, 7) : randRange(4, 6),
        color: leafColors[Math.floor(Math.random() * leafColors.length)]
      });
    }

    return {
      round,
      ramp,
      trashcan,
      trees,
      flash,
      rocks,
      groundLeaves,
      wildlife: [],
      nextWildlifeTimer: randRange(round.wildlifeInterval[0], round.wildlifeInterval[1])
    };
  }

  function spawnWildlife(type, yOverride = null) {
    const fromLeft = Math.random() < 0.5;
    const isDeer = type === "deer";
    const y = yOverride !== null ? yOverride : randRange(258, 430);
    const speed = isDeer ? randRange(82, 118) : randRange(52, 78);

    return {
      id: Math.random().toString(36).slice(2, 9),
      type,
      x: fromLeft ? -32 : W + 32,
      y,
      dir: fromLeft ? 1 : -1,
      speed,
      radius: isDeer ? 21 : 17,
      phase: randRange(0, Math.PI * 2),
      telegraphTimer: 0.75,
      spooked: false,
      hitByPumpkin: false,
      hopZ: 0
    };
  }

  function createEasterEggTracker() {
    // Randomly assign Sooners, Gators, and Commodore to Rounds 2, 3, and 4 (0-indexed: 1, 2, 3)
    const lateRounds = [1, 2, 3];
    for (let i = lateRounds.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = lateRounds[i];
      lateRounds[i] = lateRounds[j];
      lateRounds[j] = tmp;
    }
    return {
      cardinalRound: 0,
      cardinalTargetHit: 3,
      schoonerRound: lateRounds[0],
      gatorRound: lateRounds[1],
      commodoreRound: lateRounds[2],
      schoonerSpawned: false,
      schoonerHit: false,
      commodoreSpawned: false,
      commodoreHit: false,
      gatorTriggered: false,
      cardinalsTriggered: false
    };
  }

  function createCardinalFlock(x, y) {
    const birds = [];
    const count = 10;
    for (let i = 0; i < count; i++) {
      const spread = (i / (count - 1)) * 2 - 1; // -1..1
      const vx = spread * randRange(40, 95) + randRange(-20, 20);
      const vy = randRange(135, 225); // Fly downward toward launch crest first
      birds.push({
        x: x + randRange(-14, 14),
        y: y - 22 + randRange(-8, 10),
        vx,
        vy,
        scatterDelay: randRange(0.48, 0.95),
        scatterAx: (spread >= 0 ? 1 : -1) * randRange(180, 300),
        scatterAy: randRange(-115, 45),
        wingPhase: randRange(0, Math.PI * 2),
        wingSpeed: randRange(14, 20),
        size: randRange(0.95, 1.3),
        age: 0,
        featherTimer: randRange(0.08, 0.22)
      });
    }
    return birds;
  }

  function createSoonerSchooner() {
    const fromLeft = Math.random() < 0.5;
    return {
      x: fromLeft ? -75 : W + 75,
      y: 455,
      dir: fromLeft ? 1 : -1,
      speed: 86,
      telegraphTimer: 0.85,
      phase: 0,
      wheelAngle: 0,
      hit: false,
      wobbleTimer: 0,
      dustTimer: 0
    };
  }

  function createCommodoreBoat() {
    const fromLeft = Math.random() < 0.5;
    return {
      x: fromLeft ? -70 : W + 70,
      y: 54,
      dir: fromLeft ? 1 : -1,
      speed: 54,
      phase: 0,
      hit: false,
      rockTimer: 0,
      wakeTimer: 0
    };
  }

  function createGatorEvent(x = W / 2) {
    const startX = clamp(x, 80, W - 80);
    return {
      x: startX,
      y: CREEK_Y - 12,
      dir: startX < W / 2 ? 1 : -1,
      speed: 50,
      state: "open", // "open" | "chomping"
      surfaceTimer: 0,
      chompTimer: 0,
      chompDuration: 1.85,
      phase: 0,
      wakeTimer: 0,
      pumpkinColorMain: "#f2741f",
      pumpkinColorShade: "#b8440e"
    };
  }

  function createEmptyRoundStats() {
    return {
      points: 0,
      rampHits: 0,
      trashcanHits: 0,
      treeHits: 0,
      yardTreeBreaks: 0,
      creekHits: 0,
      airCombos: 0,
      rottenSplits: 0,
      deerHits: 0,
      turkeyHits: 0,
      flashHits: 0,
      flashDodges: 0,
      schoonerHits: 0,
      gatorHits: 0,
      commodoreHits: 0,
      cardinalHits: 0
    };
  }

  function createBonusState() {
    return {
      timeLeft: 25,
      duration: 25,
      mimzy: {
        x: W / 2,
        y: 138,
        dir: 1,
        speed: 118,
        tossAnim: 0,
        nextTossTimer: 0.55,
        targetX: W / 2
      },
      mug: {
        x: W / 2,
        y: 678,
        width: 96,
        height: 76,
        tilt: 0,
        prevX: W / 2,
        bounce: 0
      },
      marshmallows: [],
      caughtVisuals: [],
      steam: [],
      combo: 0,
      bestCombo: 0,
      caughtCount: 0,
      regularCount: 0,
      jumboCount: 0,
      goldenCount: 0,
      bonusScore: 0,
      popups: [],
      particles: [],
      ended: false
    };
  }

  function getFamilyRank(totalScore) {
    if (totalScore >= 9500) return "🏆 Supreme Pumpkin Legend";
    if (totalScore >= 7200) return "🌟 Flash & Mimzy's MVP";
    if (totalScore >= 5200) return "🗑️ Trashcan Sharpshooter";
    if (totalScore >= 3600) return "💧 Creek Chunker";
    if (totalScore >= 2200) return "🍂 Hilltop Roller";
    return "🎃 Pumpkin Rookie";
  }

  return {
    W,
    H,
    LAUNCH_Y,
    CREEK_Y,
    WOODS_TOP_Y,
    WOODS_BOTTOM_Y,
    PUMPKINS_PER_ROUND,
    SCORE,
    ROUNDS,
    clamp,
    randRange,
    getPerspectiveScale,
    createPumpkin,
    createField,
    spawnWildlife,
    createEasterEggTracker,
    createSoonerSchooner,
    createCommodoreBoat,
    createGatorEvent,
    createCardinalFlock,
    createEmptyRoundStats,
    createBonusState,
    getFamilyRank
  };
})();
