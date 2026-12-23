// Main game loop, physics, input, and UI controller for Pumpkin Chunkin
(() => {
  const {
    W,
    H,
    LAUNCH_Y,
    CREEK_Y,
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
  } = Chunkin;

  const HIGH_SCORE_KEY = "pumpkinChunkin_highScore";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  // UI elements
  const hudBar = document.getElementById("hudBar");
  const hudRound = document.getElementById("hudRound");
  const hudCounter = document.getElementById("hudCounter");
  const hudScore = document.getElementById("hudScore");
  const btnMute = document.getElementById("btnMute");
  const btnHelp = document.getElementById("btnHelp");

  const bottomBar = document.getElementById("bottomBar");
  const aimHint = document.getElementById("aimHint");
  const pumpkinPreview = document.getElementById("pumpkinPreview");
  const previewSwatch = document.getElementById("previewSwatch");
  const previewText = document.getElementById("previewText");

  const startOverlay = document.getElementById("startOverlay");
  const titleHighScore = document.getElementById("titleHighScore");
  const btnStart = document.getElementById("btnStart");

  const helpOverlay = document.getElementById("helpOverlay");
  const btnResume = document.getElementById("btnResume");

  const roundSummaryOverlay = document.getElementById("roundSummaryOverlay");
  const roundSummaryKicker = document.getElementById("roundSummaryKicker");
  const roundSummaryTitle = document.getElementById("roundSummaryTitle");
  const roundSummaryScore = document.getElementById("roundSummaryScore");
  const roundBreakdown = document.getElementById("roundBreakdown");
  const btnNextRound = document.getElementById("btnNextRound");

  const bonusIntroOverlay = document.getElementById("bonusIntroOverlay");
  const btnStartBonus = document.getElementById("btnStartBonus");

  const gameOverOverlay = document.getElementById("gameOverOverlay");
  const newRecordBanner = document.getElementById("newRecordBanner");
  const finalTotalScore = document.getElementById("finalTotalScore");
  const finalRank = document.getElementById("finalRank");
  const finalBreakdown = document.getElementById("finalBreakdown");
  const btnPlayAgain = document.getElementById("btnPlayAgain");

  // Game state
  let mode = "TITLE"; // TITLE | PLAYING | ROUND_SUMMARY | BONUS_INTRO | BONUS_PLAYING | GAME_OVER
  let helpOpen = false;
  let roundIndex = 0;
  let totalScore = 0;
  let highScore = loadHighScore();
  let roundScores = [];
  let roundStats = createEmptyRoundStats();
  let field = createField(0);
  let pumpkins = [];
  let activePumpkin = null;
  let pumpkinsRemaining = PUMPKINS_PER_ROUND;
  let rottenCountThisRound = 0;
  let reloadTimer = 0;
  let roundFinishTimer = -1;
  let roundElapsed = 0;
  let modalReadyTime = 0;
  let hasThrownOnce = false;
  let firstEverPumpkin = true;
  let easterEggs = createEasterEggTracker();
  let schooner = null;
  let commodore = null;
  let gator = null;
  let cardinals = [];

  let particles = [];
  let ripples = [];
  let popups = [];
  let fallingLeaves = createAmbientLeaves();
  let shakeMag = 0;
  let shakeX = 0;
  let shakeY = 0;

  let bonus = null;
  let globalTime = 0;
  let lastFrameTime = 0;

  // Input / sliding state
  const slide = {
    isSliding: false,
    pointerId: null
  };
  let bonusPointerActive = false;
  let bonusTargetX = W / 2;
  const keys = new Set();

  function loadHighScore() {
    try {
      const raw = localStorage.getItem(HIGH_SCORE_KEY);
      const val = parseInt(raw, 10);
      return Number.isFinite(val) && val > 0 ? val : 0;
    } catch {
      return 0;
    }
  }

  function saveHighScore(val) {
    try {
      localStorage.setItem(HIGH_SCORE_KEY, String(val));
    } catch {
      // ignore storage errors
    }
  }

  function createAmbientLeaves() {
    const colors = ["#d95324", "#e89c24", "#b53322", "#f2b738"];
    const arr = [];
    for (let i = 0; i < 14; i++) {
      arr.push({
        x: randRange(0, W),
        y: randRange(0, H),
        vx: randRange(8, 22),
        vy: randRange(18, 38),
        rot: randRange(0, Math.PI * 2),
        phase: randRange(0, Math.PI * 2),
        size: randRange(5, 8.5),
        alpha: randRange(0.42, 0.72),
        color: colors[i % colors.length]
      });
    }
    return arr;
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function clientToLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return { x: W / 2, y: H / 2 };
    return {
      x: ((clientX - rect.left) / rect.width) * W,
      y: ((clientY - rect.top) / rect.height) * H
    };
  }

  function setOverlay(activeEl) {
    const list = [startOverlay, helpOverlay, roundSummaryOverlay, bonusIntroOverlay, gameOverOverlay];
    for (const el of list) {
      const isActive = el === activeEl;
      el.classList.toggle("active", isActive);
      el.inert = !isActive;
      el.setAttribute("aria-hidden", isActive ? "false" : "true");
    }
    if (document.activeElement && typeof document.activeElement.blur === "function") {
      document.activeElement.blur();
    }
    if (activeEl !== null) {
      modalReadyTime = globalTime + 0.35;
    }
  }

  function updateTitleHighScore() {
    if (highScore > 0) {
      titleHighScore.textContent = `🏆 High Score: ${highScore}`;
      titleHighScore.classList.remove("hidden");
    } else {
      titleHighScore.classList.add("hidden");
    }
  }

  function updateHud() {
    if (mode === "PLAYING" || mode === "ROUND_SUMMARY") {
      hudBar.classList.remove("hidden");
      hudRound.className = "hud-pill hud-pill--round";
      hudRound.textContent = `Round ${roundIndex + 1}/4`;
      hudCounter.textContent = `🎃 ${pumpkinsRemaining}`;
      hudScore.textContent = `${totalScore} pts`;
    } else if (mode === "BONUS_PLAYING") {
      hudBar.classList.remove("hidden");
      hudRound.className = "hud-pill hud-pill--bonus";
      hudRound.textContent = "BONUS";
      const secs = Math.max(0, Math.ceil(bonus ? bonus.timeLeft : 0));
      hudCounter.textContent = `⏱ ${secs}s`;
      hudScore.textContent = `${totalScore} pts`;
    } else {
      hudBar.classList.add("hidden");
    }

    if (mode === "PLAYING") {
      bottomBar.classList.remove("hidden");
      pumpkinPreview.style.display = activePumpkin ? "inline-flex" : "none";
      if (activePumpkin) {
        previewSwatch.style.background = activePumpkin.colorMain;
        previewText.textContent = `${activePumpkin.sizeLabel} ${activePumpkin.shapeLabel} ${activePumpkin.colorName}`;
      }
      aimHint.textContent = "Slide left or right, then release to roll!";
      aimHint.classList.toggle("fade-out", hasThrownOnce);
    } else if (mode === "BONUS_PLAYING") {
      bottomBar.classList.remove("hidden");
      pumpkinPreview.style.display = "none";
      aimHint.textContent = "Slide your mug to catch marshmallows!";
      aimHint.classList.remove("fade-out");
    } else {
      bottomBar.classList.add("hidden");
    }
  }

  function addScore(delta) {
    const prev = totalScore;
    totalScore = Math.max(0, totalScore + delta);
    const applied = totalScore - prev;
    roundStats.points = Math.max(0, roundStats.points + applied);
    updateHud();
    return applied;
  }

  function addPopup(targetList, x, y, text, color = "#ffe58a", size = 19) {
    targetList.push({
      x: clamp(x, 54, W - 54),
      y: clamp(y, 44, H - 54),
      vy: -48,
      text,
      color,
      size,
      alpha: 1.0,
      life: 1.25,
      maxLife: 1.25
    });
  }

  function addShake(amount) {
    shakeMag = Math.max(shakeMag, amount);
  }

  function spawnNextPumpkin() {
    if (pumpkinsRemaining <= 0) {
      activePumpkin = null;
      updateHud();
      return;
    }
    const p = createPumpkin(roundIndex, rottenCountThisRound, firstEverPumpkin);
    firstEverPumpkin = false;
    if (p.isRotten) rottenCountThisRound++;
    p.x = activePumpkin ? clamp(activePumpkin.x, 52, W - 52) : W / 2;
    p.y = LAUNCH_Y;
    activePumpkin = p;
    updateHud();
  }

  function startNewGame() {
    SoundFX.unlock();
    SoundFX.stopSongs();
    SoundFX.stopCozyMusic(0.25);
    roundIndex = 0;
    totalScore = 0;
    roundScores = [];
    hasThrownOnce = false;
    firstEverPumpkin = true;
    easterEggs = createEasterEggTracker();
    schooner = null;
    commodore = null;
    gator = null;
    cardinals = [];
    startRound(0);
  }

  function startRound(idx) {
    SoundFX.stopSongs();
    SoundFX.stopCozyMusic(0.25);
    roundIndex = idx;
    field = createField(idx);
    pumpkins = [];
    particles = [];
    ripples = [];
    popups = [];
    activePumpkin = null;
    schooner = null;
    commodore = null;
    gator = null;
    cardinals = [];
    roundElapsed = 0;
    pumpkinsRemaining = PUMPKINS_PER_ROUND;
    rottenCountThisRound = 0;
    roundStats = createEmptyRoundStats();
    reloadTimer = 0;
    roundFinishTimer = -1;
    slide.isSliding = false;
    slide.pointerId = null;
    mode = "PLAYING";
    helpOpen = false;
    setOverlay(null);
    spawnNextPumpkin();
    updateHud();
    addPopup(popups, W / 2, 470, `Round ${idx + 1}: ${field.round.name}!`, "#fff3bd", 22);
  }

  function finishRound() {
    mode = "ROUND_SUMMARY";
    slide.isSliding = false;
    slide.pointerId = null;
    roundScores[roundIndex] = roundStats.points;
    SoundFX.playRoundEnd();

    roundSummaryKicker.textContent = `Round ${roundIndex + 1} of 4 Complete`;
    roundSummaryTitle.textContent = field.round.name;
    roundSummaryScore.textContent = `+${roundStats.points} pts`;

    const rows = [
      { label: "↗ Ramp Jumps", val: `${roundStats.rampHits}`, cls: "pos" },
      { label: "🗑️ Trashcan Shots", val: `${roundStats.trashcanHits}`, cls: "pos" },
      { label: "💥 Tree Smashes", val: `${roundStats.treeHits}`, cls: "pos" },
      { label: "💧 Creek Splashes", val: `${roundStats.creekHits}`, cls: "pos" }
    ];
    if (roundStats.airCombos > 0) {
      rows.push({ label: "✨ Air Combos (+50)", val: `${roundStats.airCombos}`, cls: "pos" });
    }
    if (roundStats.rottenSplits > 0) {
      rows.push({ label: "🪰 Rotten Splits", val: `-${roundStats.rottenSplits * 50}`, cls: "neg" });
    }
    if (roundStats.yardTreeBreaks > 0) {
      rows.push({ label: "🌳 Yard Tree Breaks", val: `-${roundStats.yardTreeBreaks * 50}`, cls: "neg" });
    }
    if (roundStats.deerHits + roundStats.turkeyHits > 0) {
      rows.push({
        label: "🦌🦃 Wildlife Hits",
        val: `-${(roundStats.deerHits + roundStats.turkeyHits) * 100}`,
        cls: "neg"
      });
    }
    if (roundStats.flashHits > 0) {
      rows.push({ label: "👓 Hit Flash", val: `-${roundStats.flashHits * 150}`, cls: "neg" });
    }
    if (roundStats.schoonerHits > 0) {
      rows.push({ label: "🐎 Sooner Schooner", val: `+${roundStats.schoonerHits * SCORE.SCHOONER}`, cls: "pos" });
    }
    if (roundStats.gatorHits > 0) {
      rows.push({ label: "🐊 Gator Chomp", val: `+${roundStats.gatorHits * SCORE.GATOR}`, cls: "pos" });
    }
    if (roundStats.commodoreHits > 0) {
      rows.push({ label: "⛵ Vandy Commodore", val: `+${roundStats.commodoreHits * SCORE.COMMODORE}`, cls: "pos" });
    }
    if (roundStats.cardinalHits > 0) {
      rows.push({ label: "🐦 U of L Cardinals", val: `+${roundStats.cardinalHits * SCORE.CARDINALS}`, cls: "pos" });
    }
    rows.push({ label: "Running Total", val: `${totalScore} pts`, total: true });

    renderBreakdown(roundBreakdown, rows);
    btnNextRound.textContent = roundIndex < 3 ? `Start Round ${roundIndex + 2}` : "Head Inside for Hot Chocolate!";
    setOverlay(roundSummaryOverlay);
    updateHud();
  }

  function renderBreakdown(container, rows) {
    container.innerHTML = "";
    for (const r of rows) {
      const div = document.createElement("div");
      div.className = r.total ? "breakdown-row breakdown-row--total" : "breakdown-row";
      const lbl = document.createElement("span");
      lbl.textContent = r.label;
      const val = document.createElement("span");
      val.className = "breakdown-val";
      if (r.cls === "pos") val.classList.add("breakdown-val--pos");
      if (r.cls === "neg") val.classList.add("breakdown-val--neg");
      val.textContent = r.val;
      div.appendChild(lbl);
      div.appendChild(val);
      container.appendChild(div);
    }
  }

  function startBonusIntro() {
    SoundFX.unlock();
    SoundFX.stopSongs();
    SoundFX.startCozyMusic();
    mode = "BONUS_INTRO";
    bonus = createBonusState();
    setOverlay(bonusIntroOverlay);
    updateHud();
  }

  function startBonusPlay() {
    SoundFX.unlock();
    SoundFX.startCozyMusic();
    mode = "BONUS_PLAYING";
    bonus = createBonusState();
    bonusTargetX = bonus.mug.x;
    setOverlay(null);
    updateHud();
    addPopup(bonus.popups, W / 2, 340, "Catch Mimzy's Marshmallows!", "#fff4c2", 20);
  }

  function finishGame() {
    mode = "GAME_OVER";
    SoundFX.stopCozyMusic(0.45);
    SoundFX.playVictory();
    const isNewRecord = totalScore > highScore;
    if (isNewRecord) {
      highScore = totalScore;
      saveHighScore(highScore);
    }
    updateTitleHighScore();

    newRecordBanner.classList.toggle("hidden", !isNewRecord);
    finalTotalScore.textContent = `${totalScore} pts`;
    finalRank.textContent = getFamilyRank(totalScore);

    const rows = [];
    for (let i = 0; i < 4; i++) {
      rows.push({
        label: `Round ${i + 1}: ${ROUNDS[i].name}`,
        val: `${roundScores[i] || 0} pts`
      });
    }
    rows.push({
      label: `☕ Mimzy's Cocoa (${bonus.caughtCount} puffs)`,
      val: `+${bonus.bonusScore} pts`,
      cls: "pos"
    });
    rows.push({ label: "Grand Total", val: `${totalScore} pts`, total: true });
    renderBreakdown(finalBreakdown, rows);

    setOverlay(gameOverOverlay);
    updateHud();
  }

  // ==================== PARTICLE HELPERS ====================
  function spawnBurst(list, x, y, z, count, colors, speedRange, sizeRange, shape = "circle", gravity = 320) {
    for (let i = 0; i < count; i++) {
      const angle = randRange(0, Math.PI * 2);
      const speed = randRange(speedRange[0], speedRange[1]);
      list.push({
        x,
        y,
        z: z || 0,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        vz: randRange(90, 230),
        gravity,
        size: randRange(sizeRange[0], sizeRange[1]),
        color: colors[i % colors.length],
        shape,
        rot: randRange(0, Math.PI * 2),
        rotSpeed: randRange(-10, 10),
        alpha: 1,
        life: randRange(0.45, 0.9),
        maxLife: 0.9
      });
    }
  }

  function spawnPumpkinExplosion(p) {
    const colors = [p.colorMain, p.colorShade, p.colorHi, "#f5d79b"];
    spawnBurst(particles, p.x, p.y, p.z * 0.5, 16, colors, [70, 210], [4.5, 9], "chunk", 420);
    spawnBurst(particles, p.x, p.y, p.z * 0.5, 10, ["#fff2cc", "#f2dc9b"], [55, 175], [3, 4.5], "seed", 360);
  }

  function spawnRottenSplit(p) {
    const colors = ["#7a612c", "#594823", p.colorShade, "#8f7c3b"];
    spawnBurst(particles, p.x, p.y, 4, 14, colors, [55, 155], [5, 9.5], "chunk", 360);
    spawnBurst(particles, p.x, p.y, 2, 10, ["#6d5e26", "#4f431c"], [30, 95], [4, 7], "circle", 240);
  }

  function spawnCreekSplash(p) {
    ripples.push({ x: p.x, y: Math.min(p.y, CREEK_Y + 2), radius: 10, alpha: 0.95 });
    ripples.push({ x: p.x, y: Math.min(p.y, CREEK_Y + 2), radius: 22, alpha: 0.65 });
    spawnBurst(particles, p.x, p.y, 4, 18, ["#e8f9ff", "#9fe0f5", "#5cb6d6"], [50, 150], [3.5, 7], "circle", 400);
  }

  function spawnTrashcanSparkle(x, y) {
    spawnBurst(particles, x, y, 10, 12, ["#ffe57a", "#fff6cc", "#ffbe3b"], [60, 155], [4, 6.5], "star", 260);
  }

  // ==================== LAUNCHING ====================
  function launchActivePumpkin() {
    if (!activePumpkin || activePumpkin.state !== "ready") return;
    const p = activePumpkin;
    const speed = 262 * p.speedMult;
    p.vx = 0;
    p.vy = -speed;
    p.state = "rolling";
    p.rotSpeed = randRange(-3.6, 3.6);

    pumpkins.push(p);
    activePumpkin = null;
    pumpkinsRemaining = Math.max(0, pumpkinsRemaining - 1);
    reloadTimer = 0.62;
    hasThrownOnce = true;

    SoundFX.playRoll();
    spawnBurst(particles, p.x, p.y + 8, 2, 5, ["#708f46", "#5a7535"], [20, 60], [2.5, 4.5], "circle", 180);

    // Rarely Flash wanders out right as a kid is rolling!
    if (
      field.flash.state === "idle_sideline" &&
      pumpkinsRemaining > 0 &&
      Math.random() < field.round.flashRogueChance
    ) {
      triggerFlashJob("rogue");
    }

    updateHud();
  }

  function triggerFlashJob(job) {
    const f = field.flash;
    if (f.state !== "idle_sideline" && job !== "trashcan") return;
    f.job = job;
    if (job === "trashcan") {
      f.targetX = field.trashcan.x + 26;
      f.targetY = field.trashcan.y + 22;
      f.speech = "Nice shot!";
      f.speechTimer = 1.6;
    } else if (job === "ramp") {
      f.targetX = field.ramp.x + 36;
      f.targetY = field.ramp.y + 18;
      f.speech = "Checking the ramp!";
      f.speechTimer = 1.5;
    } else {
      // Rogue stroll across the bottom of the hill
      f.targetX = randRange(110, 340);
      f.targetY = randRange(295, 385);
      f.speech = "Hold on!";
      f.speechTimer = 1.5;
    }
    f.state = "walking_to_target";
    f.stateTimer = 0;
  }

  // ==================== UPDATE: HILL SCENE ====================
  function updateHill(dt) {
    // Keyboard slide movement on ready pumpkin
    if (activePumpkin && activePumpkin.state === "ready") {
      const moveSpeed = 240;
      if (keys.has("ArrowLeft") || keys.has("KeyA")) {
        activePumpkin.x = clamp(activePumpkin.x - moveSpeed * dt, 52, W - 52);
      }
      if (keys.has("ArrowRight") || keys.has("KeyD")) {
        activePumpkin.x = clamp(activePumpkin.x + moveSpeed * dt, 52, W - 52);
      }
    }

    // Reload next pumpkin
    if (!activePumpkin && pumpkinsRemaining > 0) {
      reloadTimer -= dt;
      if (reloadTimer <= 0) {
        spawnNextPumpkin();
      }
    }

    // Ambient falling leaves
    for (const leaf of fallingLeaves) {
      leaf.x += (leaf.vx + Math.sin(globalTime * 1.4 + leaf.phase) * 18) * dt;
      leaf.y += leaf.vy * dt;
      leaf.rot += dt * 0.9;
      if (leaf.y > H + 20) {
        leaf.y = -15;
        leaf.x = randRange(-20, W - 40);
      }
      if (leaf.x > W + 25) {
        leaf.x = -20;
      }
    }

    // Ramp/trashcan/tree animations
    if (field.ramp.boostAnim > 0) field.ramp.boostAnim = Math.max(0, field.ramp.boostAnim - dt * 3.5);
    if (field.trashcan.rattleTimer > 0) field.trashcan.rattleTimer = Math.max(0, field.trashcan.rattleTimer - dt * 1.6);
    for (const tr of field.trees) {
      if (tr.shakeTimer > 0) tr.shakeTimer = Math.max(0, tr.shakeTimer - dt * 2.2);
    }

    // Track elapsed round time for Easter egg timing
    roundElapsed += dt;

    // Easter Egg: OU Sooner Schooner (assigned to one of Rounds 2-4)
    if (
      roundIndex === easterEggs.schoonerRound &&
      !easterEggs.schoonerSpawned &&
      !schooner &&
      pumpkinsRemaining >= 2 &&
      (roundElapsed >= 4.0 || pumpkinsRemaining <= 7)
    ) {
      easterEggs.schoonerSpawned = true;
      schooner = createSoonerSchooner();
      SoundFX.playBoomerSooner();
    }

    // Easter Egg: Vanderbilt Commodore Boat (assigned to one of Rounds 2-4)
    if (
      roundIndex === easterEggs.commodoreRound &&
      !easterEggs.commodoreSpawned &&
      !commodore &&
      pumpkinsRemaining >= 2 &&
      (roundElapsed >= 3.5 || pumpkinsRemaining <= 7)
    ) {
      easterEggs.commodoreSpawned = true;
      commodore = createCommodoreBoat();
      SoundFX.playVandyFightSong();
    }

    // Easter Egg: Florida Gator surfaces in the creek with mouth open (assigned to one of Rounds 2-4)
    if (
      roundIndex === easterEggs.gatorRound &&
      !easterEggs.gatorTriggered &&
      !gator &&
      pumpkinsRemaining >= 1
    ) {
      const incoming = pumpkins.find((p) => p.state === "rolling" && p.y <= 215);
      if (incoming || roundElapsed >= 3.2 || pumpkinsRemaining <= 7) {
        easterEggs.gatorTriggered = true;
        const spawnX = incoming ? incoming.x - (incoming.x < W / 2 ? 26 : -26) : W / 2;
        gator = createGatorEvent(spawnX);
      }
    }

    // Update Sooner Schooner
    if (schooner) {
      if (schooner.telegraphTimer > 0) {
        schooner.telegraphTimer -= dt;
      } else {
        schooner.x += schooner.dir * schooner.speed * dt;
        schooner.phase += dt;
        schooner.wheelAngle += schooner.dir * dt * 8.5;
        if (schooner.wobbleTimer > 0) schooner.wobbleTimer = Math.max(0, schooner.wobbleTimer - dt * 1.4);
        schooner.dustTimer -= dt;
        if (schooner.dustTimer <= 0) {
          schooner.dustTimer = 0.14;
          spawnBurst(particles, schooner.x - schooner.dir * 32, schooner.y + 4, 2, 2, ["#d8cfa8", "#a89d72"], [10, 32], [2.5, 4.5], "circle", 80);
        }
        if ((schooner.dir === 1 && schooner.x > W + 95) || (schooner.dir === -1 && schooner.x < -95)) {
          schooner = null;
        }
      }
    }

    // Update Commodore Boat
    if (commodore) {
      commodore.x += commodore.dir * commodore.speed * dt;
      commodore.phase += dt;
      if (commodore.rockTimer > 0) commodore.rockTimer = Math.max(0, commodore.rockTimer - dt * 1.2);
      commodore.wakeTimer -= dt;
      if (commodore.wakeTimer <= 0) {
        commodore.wakeTimer = 0.35;
        ripples.push({ x: commodore.x - commodore.dir * 26, y: commodore.y + 10, radius: 6, alpha: 0.6 });
      }
      if ((commodore.dir === 1 && commodore.x > W + 90) || (commodore.dir === -1 && commodore.x < -90)) {
        commodore = null;
      }
    }

    // Update Florida Gator (open-mouthed patrol / glide toward incoming pumpkin, then chomp)
    if (gator) {
      gator.phase += dt;
      gator.surfaceTimer = Math.min(1, gator.surfaceTimer + dt);
      if (gator.state === "open") {
        // Find closest rolling pumpkin in the upper woods
        let targetPumpkin = null;
        let bestY = Infinity;
        for (const p of pumpkins) {
          if (p.state === "rolling" && p.y <= 220 && p.y < bestY) {
            bestY = p.y;
            targetPumpkin = p;
          }
        }
        if (targetPumpkin) {
          const desiredX = clamp(targetPumpkin.x - gator.dir * 26, 75, W - 75);
          const dx = desiredX - gator.x;
          if (Math.abs(targetPumpkin.x - gator.x) > 48) {
            gator.dir = targetPumpkin.x >= gator.x ? 1 : -1;
          }
          const maxStep = 165 * dt;
          if (Math.abs(dx) <= maxStep) gator.x = desiredX;
          else gator.x += Math.sign(dx) * maxStep;
        } else {
          gator.x += gator.dir * gator.speed * dt;
          if (gator.x < 95) {
            gator.x = 95;
            gator.dir = 1;
          } else if (gator.x > W - 95) {
            gator.x = W - 95;
            gator.dir = -1;
          }
        }
        gator.wakeTimer -= dt;
        if (gator.wakeTimer <= 0) {
          gator.wakeTimer = 0.42;
          ripples.push({ x: gator.x - gator.dir * 38, y: gator.y + 8, radius: 7, alpha: 0.5 });
        }
      } else if (gator.state === "chomping") {
        gator.chompTimer += dt;
        if (gator.chompTimer >= gator.chompDuration) {
          gator = null;
        }
      }
    }

    // Update Louisville Cardinal flock (swoop down toward launch crest, then scatter outward)
    for (let i = cardinals.length - 1; i >= 0; i--) {
      const bird = cardinals[i];
      bird.age += dt;
      bird.wingPhase += bird.wingSpeed * dt;
      if (bird.age >= bird.scatterDelay) {
        bird.vx = clamp(bird.vx + bird.scatterAx * dt, -310, 310);
        bird.vy = clamp(bird.vy + bird.scatterAy * dt, -220, 290);
      }
      bird.x += bird.vx * dt;
      bird.y += bird.vy * dt;
      bird.featherTimer -= dt;
      if (bird.featherTimer <= 0) {
        bird.featherTimer = randRange(0.12, 0.28);
        particles.push({
          x: bird.x,
          y: bird.y,
          z: 0,
          vx: randRange(-25, 25),
          vy: randRange(12, 34),
          vz: 0,
          gravity: 12,
          size: randRange(2.5, 4.2),
          color: Math.random() < 0.8 ? "#d41317" : "#181414",
          shape: "seed",
          rot: randRange(0, Math.PI * 2),
          rotSpeed: randRange(-6, 6),
          alpha: 0.9,
          life: 0.55,
          maxLife: 0.55
        });
      }
      if (bird.x < -55 || bird.x > W + 55 || bird.y < -65 || bird.y > H + 65 || bird.age > 6.5) {
        cardinals.splice(i, 1);
      }
    }

    // Update Flash
    updateFlash(dt);

    // Update Wildlife
    updateWildlife(dt);

    // Update rolling pumpkins
    for (const p of pumpkins) {
      updatePumpkin(p, dt);
    }

    // Clean up old finished pumpkins only after particles clear
    for (let i = pumpkins.length - 1; i >= 0; i--) {
      const p = pumpkins[i];
      if (p.state === "exploded" || p.state === "inTrashcan" || p.state === "rotted" || p.state === "done") {
        pumpkins.splice(i, 1);
      }
    }

    // Ripples
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.radius += 42 * dt;
      r.alpha -= 0.72 * dt;
      if (r.alpha <= 0) ripples.splice(i, 1);
    }

    // Particles
    updateParticles(particles, dt);

    // Popups
    updatePopups(popups, dt);

    // Screen shake decay
    if (shakeMag > 0.2) {
      shakeX = randRange(-shakeMag, shakeMag);
      shakeY = randRange(-shakeMag, shakeMag);
      shakeMag *= Math.pow(0.001, dt);
    } else {
      shakeMag = 0;
      shakeX = 0;
      shakeY = 0;
    }

    // Check round end (wait while gator is chomping or cardinal flock is flying)
    if (pumpkinsRemaining === 0 && !activePumpkin && pumpkins.length === 0 && (!gator || gator.state === "open") && cardinals.length === 0) {
      if (roundFinishTimer < 0) {
        roundFinishTimer = 0.95;
      } else {
        roundFinishTimer -= dt;
        if (roundFinishTimer <= 0) {
          finishRound();
        }
      }
    }
  }

  function updatePumpkin(p, dt) {
    p.age += dt;

    if (p.state === "inCreek") {
      p.x += p.driftVx * dt;
      p.y += Math.sin(p.age * 5) * 8 * dt;
      p.rot += 0.8 * dt;
      p.doneTimer -= dt;
      if (p.doneTimer <= 0 || p.x > W + 40 || p.x < -40) {
        p.state = "done";
      }
      return;
    }

    if (p.state !== "rolling") return;

    // Safety timeout so a rolling pumpkin can never stall round advancement
    if (p.age > 10) {
      p.state = "done";
      return;
    }

    // Hill gravity accelerates downhill (-y) at 75% of original speed
    p.vy = Math.max(-390, p.vy - 94 * dt);

    // Natural veer & sinusoidal wobble only when touching the hill
    if (p.z <= 0.1) {
      const wobbleForce = Math.sin(p.age * p.wobbleFreq + p.wobblePhase) * p.wobbleAmp;
      p.vx += (p.veer + wobbleForce) * dt;
      p.vx = clamp(p.vx, -320, 320);
    }

    const prevY = p.y;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += (p.rotSpeed + p.vx * 0.02) * dt;

    // Airborne jump physics
    if (p.z > 0 || p.vz !== 0) {
      p.z += p.vz * dt;
      p.vz -= 560 * dt;
      if (p.z <= 0) {
        p.z = 0;
        if (!p.bounced && Math.abs(p.vz) > 112) {
          p.bounced = true;
          p.vz = Math.abs(p.vz) * 0.34;
        } else {
          p.vz = 0;
        }
      }
    }

    const s = getPerspectiveScale(p.y);
    const pHitR = p.radius * s * 0.92;

    // 1. Rotten split event
    if (p.isRotten && !p.hasBroken && p.y <= p.rottenBreakY && p.z < 10) {
      p.hasBroken = true;
      p.state = "rotted";
      roundStats.rottenSplits++;
      addScore(SCORE.ROTTEN);
      SoundFX.playRottenSplit();
      spawnRottenSplit(p);
      addPopup(popups, p.x, p.y - 16, "ROTTEN! -50", "#ff9b85", 19);
      addShake(3.5);
      return;
    }

    // 2. Ramp jump check
    if (!p.hitRamp && p.z < 12) {
      const rm = field.ramp;
      const rs = getPerspectiveScale(rm.y);
      const rw = rm.width * rs * 0.56;
      const rh = rm.height * rs * 0.52;
      if (Math.abs(p.x - rm.x) <= rw + pHitR * 0.45 && Math.abs(p.y - rm.y) <= rh + pHitR * 0.35) {
        p.hitRamp = true;
        rm.boostAnim = 1.0;
        const spd = Math.hypot(p.vx, p.vy);
        p.vz = 255 + spd * 0.2;
        p.vy *= 1.15;
        roundStats.rampHits++;
        addScore(SCORE.RAMP);
        SoundFX.playRamp();
        spawnBurst(particles, p.x, p.y, 6, 8, ["#ffe58a", "#ffd066"], [40, 110], [3, 5], "star", 200);
        addPopup(popups, rm.x, rm.y - 26, "RAMP JUMP! +100", "#ffe57a", 18);
      }
    }

    // 3. Trashcan check (mouth facing uphill +y)
    const tc = field.trashcan;
    const tcs = getPerspectiveScale(tc.y);
    const tcHalfW = tc.width * tcs * 0.56;
    const mouthY = tc.y + tc.height * tcs * 0.34;
    if (p.z < 30 && prevY >= mouthY - 8 && p.y <= mouthY + 14) {
      if (Math.abs(p.x - tc.x) <= tcHalfW * 0.88 + pHitR * 0.25) {
        // Scored right inside the trashcan!
        p.state = "inTrashcan";
        p.hitTrashcan = true;
        tc.rattleTimer = 1.0;
        tc.hitCount++;
        tc.flashNeedsReset = true;
        roundStats.trashcanHits++;
        let pts = SCORE.TRASHCAN;
        let label = "TRASHCAN! +250";
        if (p.hitRamp) {
          pts += SCORE.AIR_COMBO;
          roundStats.airCombos++;
          label = "AIR TRASHCAN! +300";
        }
        addScore(pts);
        SoundFX.playTrashcan();
        spawnTrashcanSparkle(tc.x, mouthY);
        addPopup(popups, tc.x, tc.y - 36, label, "#fff07c", 20);
        addShake(5);
        triggerFlashJob("trashcan");
        return;
      } else if (Math.abs(p.x - tc.x) <= tcHalfW * 1.25 + pHitR * 0.5 && Math.abs(p.y - tc.y) < tc.height * tcs * 0.5) {
        // Rim deflection
        const side = p.x < tc.x ? -1 : 1;
        p.vx = side * Math.max(108, Math.abs(p.vx) + 75);
        p.vy *= 0.86;
        tc.rattleTimer = 0.45;
        SoundFX.playTrashcanRim();
        spawnBurst(particles, p.x, p.y, 6, 4, ["#e6eef5", "#ffe596"], [45, 90], [2.5, 4], "star", 240);
      }
    }

    // 3b. OU Sooner Schooner Easter Egg collision (+1000!)
    if (schooner && !schooner.hit && schooner.telegraphTimer <= 0 && p.z < 38) {
      const ss = getPerspectiveScale(schooner.y);
      if (Math.abs(p.x - schooner.x) <= 46 * ss + pHitR && Math.abs(p.y - schooner.y) <= 22 * ss + pHitR) {
        schooner.hit = true;
        schooner.wobbleTimer = 1.0;
        schooner.speed *= 1.9;
        easterEggs.schoonerHit = true;
        roundStats.schoonerHits++;
        p.state = "exploded";
        addScore(SCORE.SCHOONER);
        SoundFX.playEasterEggHit();
        spawnBurst(particles, schooner.x, schooner.y - 16, 12, 22, ["#841617", "#fdf9d8", p.colorMain, "#ffd966"], [70, 210], [4.5, 8.5], "star", 340);
        addPopup(popups, schooner.x, schooner.y - 38, "BOOMER SOONER! +1000", "#ffd966", 21);
        addShake(7);
        return;
      }
    }

    // 4. Flash collision (airborne pumpkins jump safely over him!)
    const fl = field.flash;
    if (p.z < 24 && !p.hitFlash && fl.invulnTimer <= 0 && fl.state !== "idle_sideline") {
      const fs = getPerspectiveScale(fl.y);
      const dist = Math.hypot(p.x - fl.x, p.y - fl.y);
      if (dist < 22 * fs + pHitR) {
        // Check edge dodge chance
        if (dist > 14 * fs + pHitR * 0.45 && Math.random() < 0.42 && fl.state !== "dodging") {
          fl.state = "dodging";
          fl.stateTimer = 0.55;
          fl.hopVz = 155;
          fl.dodgeOriginX = fl.x;
          fl.facing = p.x < fl.x ? 1 : -1;
          fl.x = clamp(fl.x + fl.facing * 26, 48, W - 48);
          fl.speech = "WHOA!";
          fl.speechTimer = 1.2;
          fl.invulnTimer = 0.85;
          roundStats.flashDodges++;
          SoundFX.playFlashDodge();
          addPopup(popups, fl.x, fl.y - 44, "CLOSE ONE!", "#d4f7ff", 16);
        } else {
          // Bonked Flash!
          p.hitFlash = true;
          p.vx *= -0.45;
          p.vy *= 0.5;
          fl.state = "bonked";
          fl.stateTimer = 0.9;
          fl.hopVz = 185;
          fl.invulnTimer = 1.8;
          fl.speech = "Watch it!";
          fl.speechTimer = 1.8;
          roundStats.flashHits++;
          addScore(SCORE.FLASH);
          SoundFX.playFlashHit();
          spawnBurst(particles, fl.x, fl.y - 14, 10, 8, ["#fff1a8", "#ff9e7d"], [55, 130], [3.5, 6], "star", 260);
          addPopup(popups, fl.x, fl.y - 52, "HIT FLASH! -150", "#ff7f70", 20);
          addShake(6.5);
        }
      }
    }

    // 5. Wildlife (Deer & Turkey) collision
    if (p.z < 24) {
      for (const animal of field.wildlife) {
        if (animal.hitByPumpkin || p.hitAnimals.has(animal.id)) continue;
        const as = getPerspectiveScale(animal.y);
        const dist = Math.hypot(p.x - animal.x, p.y - animal.y);
        if (dist < animal.radius * as + pHitR * 0.85) {
          p.hitAnimals.add(animal.id);
          animal.hitByPumpkin = true;
          animal.spooked = true;
          animal.speed *= 2.4;
          animal.hopZ = 10;
          if (animal.type === "deer") {
            roundStats.deerHits++;
            SoundFX.playDeer();
            addPopup(popups, animal.x, animal.y - 32, "OH DEER! -100", "#ff9482", 19);
          } else {
            roundStats.turkeyHits++;
            SoundFX.playTurkey();
            addPopup(popups, animal.x, animal.y - 30, "GOBBLE! -100", "#ff9482", 19);
          }
          addScore(animal.type === "deer" ? SCORE.DEER : SCORE.TURKEY);
          spawnBurst(particles, animal.x, animal.y - 8, 8, 7, ["#fff2cc", "#f29d79"], [50, 120], [3, 5], "circle", 240);
          addShake(4.5);
        }
      }
    }

    // 6. Tree trunk collision check
    if (p.z < 55) {
      for (const tr of field.trees) {
        if (tr.isYardTree && p.hitYardTree) continue;
        const ts = getPerspectiveScale(tr.y);
        const dist = Math.hypot(p.x - tr.x, p.y - tr.y);
        if (dist < tr.trunkRadius * ts + pHitR * 0.72) {
          tr.shakeTimer = 1.0;
          tr.hitCount++;

          // Stand-alone yard tree: never counts as a tree hit or triggers cardinals
          if (tr.isYardTree) {
            p.hitYardTree = true;
            if (Math.random() < 0.75) {
              // 75%: Bounce off and veer offline (still able to reach the bottom sometimes)
              const offset = p.x - tr.x;
              const side = Math.abs(offset) > 1.5 ? Math.sign(offset) : (Math.random() < 0.5 ? -1 : 1);
              p.x = tr.x + side * Math.max(Math.abs(offset), tr.trunkRadius * ts + pHitR * 0.55);
              p.vx = side * randRange(110, 155);
              p.vy = -Math.max(175, Math.abs(p.vy) * randRange(0.82, 0.96));
              p.veer += side * randRange(45, 80);
              p.rotSpeed = side * randRange(5, 9);
              SoundFX.playYardTreeBounce();
              spawnBurst(particles, tr.x, tr.y - 24, 6, 8, ["#d46e22", "#e8a135", "#6b4125"], [45, 130], [3, 5.5], "circle", 240);
              addPopup(popups, tr.x, tr.y - 34, "BOUNCE!", "#ffe58a", 19);
              addShake(4.5);
              continue;
            }
            // 25%: Break with -50 pt penalty
            p.state = "exploded";
            roundStats.yardTreeBreaks++;
            spawnPumpkinExplosion(p);
            addScore(SCORE.YARD_TREE_BREAK);
            SoundFX.playTreeSmash();
            addPopup(popups, tr.x, tr.y - 34, "BROKE! -50", "#ff9b85", 19);
            addShake(5.5);
            return;
          }

          p.state = "exploded";
          roundStats.treeHits++;
          spawnPumpkinExplosion(p);

          if (
            roundIndex === easterEggs.cardinalRound &&
            !easterEggs.cardinalsTriggered &&
            roundStats.treeHits === easterEggs.cardinalTargetHit
          ) {
            easterEggs.cardinalsTriggered = true;
            roundStats.cardinalHits++;
            cardinals.push(...createCardinalFlock(tr.x, tr.y));
            const pts = SCORE.CARDINALS + (p.hitRamp ? SCORE.AIR_COMBO : 0);
            if (p.hitRamp) roundStats.airCombos++;
            const label = p.hitRamp ? "AIR CARDS! +2550" : "GO CARDS! +2500";
            addScore(pts);
            SoundFX.playCardinals();
            spawnBurst(particles, tr.x, tr.y - 28, 12, 24, ["#d41317", "#181414", "#ffffff", "#ffd966"], [70, 210], [4, 7.5], "star", 260);
            addPopup(popups, tr.x, tr.y - 38, label, "#ff5252", 22);
            addShake(8);
          } else {
            let pts = SCORE.TREE;
            let label = "TREE SMASH! +150";
            if (p.hitRamp) {
              pts += SCORE.AIR_COMBO;
              roundStats.airCombos++;
              label = "AIR SMASH! +200";
            }
            addScore(pts);
            SoundFX.playTreeSmash();
            addPopup(popups, tr.x, tr.y - 34, label, "#ffd966", 19);
            addShake(5.5);
          }
          return;
        }
      }
    }

    // 7. Creek zone: Commodore Boat (+2000 off ramp), Florida Gator (+500), or normal splash (+300)
    if (p.y <= CREEK_Y + 18) {
      // 7a. Vanderbilt Commodore Boat (requires ramp jump for +2000!)
      if (commodore && !commodore.hit && Math.abs(p.x - commodore.x) <= 48 && p.y <= CREEK_Y + 10) {
        if (p.hitRamp) {
          commodore.hit = true;
          commodore.rockTimer = 1.2;
          easterEggs.commodoreHit = true;
          roundStats.commodoreHits++;
          p.state = "done";
          addScore(SCORE.COMMODORE);
          SoundFX.playEasterEggHit();
          ripples.push({ x: commodore.x, y: commodore.y + 8, radius: 14, alpha: 0.95 });
          spawnBurst(particles, commodore.x, commodore.y, 10, 26, ["#cfb53b", "#1c1917", "#ffffff", "#ffe57a"], [80, 220], [4.5, 8.5], "star", 340);
          addPopup(popups, commodore.x, CREEK_Y + 18, "ANCHOR DOWN! +2000", "#ffe57a", 22);
          addShake(8);
          return;
        }
      }

      // 7b. Florida Gator open-mouth chomp!
      if (gator && gator.state === "open" && p.y <= CREEK_Y + 18) {
        const mouthX = gator.x + gator.dir * 26;
        if (Math.abs(p.x - mouthX) <= 46) {
          gator.state = "chomping";
          gator.chompTimer = 0;
          gator.pumpkinColorMain = p.colorMain;
          gator.pumpkinColorShade = p.colorShade;
          roundStats.gatorHits++;
          p.state = "done";
          const pts = SCORE.GATOR + (p.hitRamp ? SCORE.AIR_COMBO : 0);
          if (p.hitRamp) roundStats.airCombos++;
          const label = p.hitRamp ? "AIR GATORS! +550" : "GO GATORS! +500";
          addScore(pts);
          SoundFX.playFloridaFightSong();
          ripples.push({ x: mouthX, y: CREEK_Y + 4, radius: 14, alpha: 0.95 });
          spawnBurst(particles, mouthX, CREEK_Y - 2, 8, 22, ["#fa4616", "#0021a5", "#9fe0f5", "#ffffff"], [65, 190], [4, 7.5], "circle", 360);
          addPopup(popups, mouthX, CREEK_Y + 18, label, "#ff9e4a", 21);
          addShake(6);
          return;
        }
      }
    }

    // 7c. Creek splash check
    if (p.y <= CREEK_Y) {
      p.state = "inCreek";
      p.y = CREEK_Y - 12;
      p.z = 0;
      p.vz = 0;
      p.driftVx = 38 + Math.random() * 24;
      p.doneTimer = 1.5;
      roundStats.creekHits++;
      let pts = SCORE.CREEK;
      let label = "CREEK SPLASH! +300";
      if (p.hitRamp) {
        pts += SCORE.AIR_COMBO;
        roundStats.airCombos++;
        label = "AIR SPLASH! +350";
      }
      addScore(pts);
      SoundFX.playCreekSplash();
      spawnCreekSplash(p);
      addPopup(popups, p.x, CREEK_Y + 14, label, "#a6f0ff", 20);
      addShake(4);
      return;
    }

    // 8. Out of bounds sideways
    if (p.x < -36 || p.x > W + 36 || p.y > H + 40) {
      p.state = "done";
    }
  }

  function updateFlash(dt) {
    const f = field.flash;
    if (f.invulnTimer > 0) f.invulnTimer -= dt;
    if (f.speechTimer > 0) {
      f.speechTimer -= dt;
      if (f.speechTimer <= 0) f.speech = "";
    }
    if (f.hopZ > 0 || f.hopVz !== 0) {
      f.hopZ += f.hopVz * dt;
      f.hopVz -= 560 * dt;
      if (f.hopZ <= 0) {
        f.hopZ = 0;
        f.hopVz = 0;
      }
    }

    if (f.state === "idle_sideline") {
      f.nextRogueTimer -= dt;
      if (f.nextRogueTimer <= 0) {
        f.nextRogueTimer = randRange(12, 20);
        if (Math.random() < 0.45 + roundIndex * 0.08) {
          triggerFlashJob("rogue");
        }
      }
      return;
    }

    if (f.state === "walking_to_target") {
      const dx = f.targetX - f.x;
      const dy = f.targetY - f.y;
      const dist = Math.hypot(dx, dy);
      const speed = 112;
      f.walkPhase += dt;
      if (dist > 4) {
        f.x += (dx / dist) * speed * dt;
        f.y += (dy / dist) * speed * dt;
        f.facing = dx >= 0 ? 1 : -1;
      } else {
        f.state = "adjusting";
        f.stateTimer = f.job === "trashcan" ? 1.15 : 0.85;
        if (f.job === "trashcan" && field.trashcan.flashNeedsReset) {
          // Move trashcan to a fun new spot along the lower hill!
          const candidates = [110, 175, 225, 285, 340];
          let nextX = candidates[Math.floor(Math.random() * candidates.length)];
          if (Math.abs(nextX - field.trashcan.x) < 45) {
            nextX = field.trashcan.x > W / 2 ? 132 : 318;
          }
          field.trashcan.targetX = nextX;
          field.trashcan.angle = randRange(-0.1, 0.1);
          field.trashcan.flashNeedsReset = false;
          f.speech = "Moving it!";
          f.speechTimer = 1.4;
        }
      }
      return;
    }

    if (f.state === "adjusting") {
      f.stateTimer -= dt;
      if (f.job === "trashcan") {
        // Gently slide trashcan to new X while Flash adjusts it
        const tc = field.trashcan;
        tc.x += (tc.targetX - tc.x) * Math.min(1, dt * 4.5);
        f.x = tc.x + 26;
        f.y = tc.y + 22;
      }
      if (f.stateTimer <= 0) {
        f.state = "returning";
      }
      return;
    }

    if (f.state === "dodging" || f.state === "bonked") {
      f.stateTimer -= dt;
      if (f.stateTimer <= 0) {
        f.state = "returning";
      }
      return;
    }

    if (f.state === "returning") {
      const dx = f.homeX - f.x;
      const dy = f.homeY - f.y;
      const dist = Math.hypot(dx, dy);
      const speed = 128;
      f.walkPhase += dt;
      if (dist > 4) {
        f.x += (dx / dist) * speed * dt;
        f.y += (dy / dist) * speed * dt;
        f.facing = dx >= 0 ? 1 : -1;
      } else {
        f.x = f.homeX;
        f.y = f.homeY;
        f.facing = -1;
        f.state = "idle_sideline";
        f.job = null;
      }
    }
  }

  function updateWildlife(dt) {
    field.nextWildlifeTimer -= dt;
    if (field.nextWildlifeTimer <= 0 && field.wildlife.length < 1) {
      const [lo, hi] = field.round.wildlifeInterval;
      field.nextWildlifeTimer = randRange(lo, hi);
      const type = Math.random() < 0.5 ? "deer" : "turkey";
      field.wildlife.push(spawnWildlife(type));
    }

    for (let i = field.wildlife.length - 1; i >= 0; i--) {
      const a = field.wildlife[i];
      if (a.telegraphTimer > 0) {
        a.telegraphTimer -= dt;
        continue;
      }
      a.phase += dt * (a.spooked ? 1.8 : 1);
      a.x += a.dir * a.speed * dt;
      if (a.hopZ > 0) a.hopZ = Math.max(0, a.hopZ - 42 * dt);

      if ((a.dir === 1 && a.x > W + 52) || (a.dir === -1 && a.x < -52)) {
        field.wildlife.splice(i, 1);
      }
    }
  }

  function updateParticles(list, dt) {
    for (let i = list.length - 1; i >= 0; i--) {
      const pt = list[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.z !== undefined) {
        pt.z += (pt.vz || 0) * dt;
        pt.vz = (pt.vz || 0) - (pt.gravity || 320) * dt;
        if (pt.z < 0) {
          pt.z = 0;
          pt.vz = 0;
          pt.vx *= 0.65;
          pt.vy *= 0.65;
        }
      }
      pt.rot = (pt.rot || 0) + (pt.rotSpeed || 0) * dt;
      pt.life -= dt;
      pt.alpha = Math.max(0, pt.life / pt.maxLife);
      if (pt.life <= 0) list.splice(i, 1);
    }
  }

  function updatePopups(list, dt) {
    for (let i = list.length - 1; i >= 0; i--) {
      const pop = list[i];
      pop.y += pop.vy * dt;
      pop.vy *= Math.pow(0.25, dt);
      pop.life -= dt;
      pop.alpha = Math.min(1, (pop.life / pop.maxLife) * 1.6);
      if (pop.life <= 0) list.splice(i, 1);
    }
  }

  // ==================== UPDATE: BONUS ROUND ====================
  function updateBonus(dt) {
    if (!bonus || bonus.ended) return;

    bonus.timeLeft -= dt;
    if (bonus.timeLeft <= 0) {
      bonus.timeLeft = 0;
      bonus.ended = true;
      updateHud();
      finishGame();
      return;
    }

    const elapsed = bonus.duration - bonus.timeLeft;
    const progress = elapsed / bonus.duration;

    // Mimzy slides playfully across the kitchen counter
    const m = bonus.mimzy;
    m.speed = 112 + progress * 90;
    m.x += m.dir * m.speed * dt;
    if (m.x < 64) {
      m.x = 64;
      m.dir = 1;
    } else if (m.x > W - 64) {
      m.x = W - 64;
      m.dir = -1;
    } else if (Math.random() < dt * 0.45) {
      m.dir *= -1;
    }

    if (m.tossAnim > 0) {
      m.tossAnim = Math.max(0, m.tossAnim - dt * 3.8);
    }

    // Toss marshmallows at escalating fun rhythm
    m.nextTossTimer -= dt;
    if (m.nextTossTimer <= 0) {
      const interval = Math.max(0.38, 0.88 - progress * 0.44);
      m.nextTossTimer = interval * randRange(0.8, 1.18);
      m.tossAnim = 1.0;

      const roll = Math.random();
      let type = "regular";
      let radius = 11;
      let pts = SCORE.MARSHMALLOW;
      if (roll > 0.88) {
        type = "golden";
        radius = 13.5;
        pts = SCORE.GOLDEN_MARSHMALLOW;
      } else if (roll > 0.64) {
        type = "jumbo";
        radius = 15.5;
        pts = SCORE.JUMBO_MARSHMALLOW;
      }

      const targetMugX = randRange(58, W - 58);
      bonus.marshmallows.push({
        x: m.x + 28,
        y: m.y + 4,
        vx: (targetMugX - (m.x + 28)) * randRange(0.42, 0.72),
        vy: randRange(-65, -20),
        gravity: 270 + progress * 110,
        radius,
        type,
        pts,
        rot: randRange(0, Math.PI * 2),
        rotSpeed: randRange(-3.5, 3.5)
      });
    }

    // Keyboard movement for mug
    const mug = bonus.mug;
    const kbSpeed = 370;
    if (keys.has("ArrowLeft") || keys.has("KeyA")) {
      bonusTargetX = clamp(bonusTargetX - kbSpeed * dt, 58, W - 58);
    }
    if (keys.has("ArrowRight") || keys.has("KeyD")) {
      bonusTargetX = clamp(bonusTargetX + kbSpeed * dt, 58, W - 58);
    }

    mug.prevX = mug.x;
    mug.x += (bonusTargetX - mug.x) * Math.min(1, dt * 16);
    const mvx = (mug.x - mug.prevX) / Math.max(0.001, dt);
    mug.tilt = clamp(mvx * 0.00028, -0.14, 0.14);
    if (mug.bounce > 0) mug.bounce = Math.max(0, mug.bounce - dt * 5);

    // Rising mug steam
    if (Math.random() < dt * 7.5) {
      bonus.steam.push({
        x: mug.x + randRange(-26, 26),
        y: mug.y - mug.height * 0.42,
        vx: randRange(-12, 12),
        vy: randRange(-42, -24),
        r: randRange(5, 11),
        alpha: 0.42
      });
    }
    for (let i = bonus.steam.length - 1; i >= 0; i--) {
      const st = bonus.steam[i];
      st.x += st.vx * dt;
      st.y += st.vy * dt;
      st.r += 10 * dt;
      st.alpha -= 0.42 * dt;
      if (st.alpha <= 0) bonus.steam.splice(i, 1);
    }

    // Update falling marshmallows & check catch
    const rimY = mug.y - mug.height * 0.36;
    for (let i = bonus.marshmallows.length - 1; i >= 0; i--) {
      const puff = bonus.marshmallows[i];
      puff.vy += puff.gravity * dt;
      puff.x += puff.vx * dt;
      puff.y += puff.vy * dt;
      puff.rot += puff.rotSpeed * dt;

      // Gentle wall bounce so marshmallows stay on screen
      if (puff.x < 18) {
        puff.x = 18;
        puff.vx = Math.abs(puff.vx) * 0.7;
      } else if (puff.x > W - 18) {
        puff.x = W - 18;
        puff.vx = -Math.abs(puff.vx) * 0.7;
      }

      // Catch check in mug rim oval
      if (puff.vy > 0 && Math.abs(puff.y - rimY) < 18 && Math.abs(puff.x - mug.x) < mug.width * 0.48 + puff.radius * 0.45) {
        bonus.combo++;
        if (bonus.combo > bonus.bestCombo) bonus.bestCombo = bonus.combo;
        bonus.caughtCount++;
        if (puff.type === "golden") bonus.goldenCount++;
        else if (puff.type === "jumbo") bonus.jumboCount++;
        else bonus.regularCount++;

        const comboBonus = bonus.combo >= 3 ? Math.min(25, (bonus.combo - 2) * 5) : 0;
        const pts = puff.pts + comboBonus;
        bonus.bonusScore += pts;
        totalScore += pts;
        mug.bounce = 1.0;

        // Add floating visual puff inside mug (up to 16 visible)
        if (bonus.caughtVisuals.length < 16) {
          bonus.caughtVisuals.push({
            ox: randRange(-26, 26),
            oy: randRange(-4, 4),
            r: puff.type === "jumbo" ? 8.5 : 6.5,
            color: puff.type === "golden" ? "#ffd966" : "#fffaf2",
            phase: randRange(0, Math.PI * 2)
          });
        }

        SoundFX.playMarshmallow(bonus.combo);
        const splashCols = puff.type === "golden" ? ["#ffe57a", "#fff7d1"] : ["#ffffff", "#8f5532"];
        spawnBurst(bonus.particles, puff.x, rimY, 4, 7, splashCols, [45, 115], [3, 5.5], "circle", 280);
        addPopup(
          bonus.popups,
          puff.x,
          rimY - 22,
          `+${pts}${puff.type === "golden" ? " ⭐" : ""}`,
          puff.type === "golden" ? "#ffe36b" : "#fff8e8",
          puff.type === "golden" ? 21 : 17
        );

        bonus.marshmallows.splice(i, 1);
        updateHud();
        continue;
      }

      // Missed below tabletop
      if (puff.y > H + 30) {
        bonus.combo = 0;
        bonus.marshmallows.splice(i, 1);
      }
    }

    updateParticles(bonus.particles, dt);
    updatePopups(bonus.popups, dt);
    updateHud();
  }

  // ==================== INPUT HANDLERS ====================
  function onPointerDown(e) {
    SoundFX.unlock();
    if (helpOpen) return;
    const pt = clientToLogical(e.clientX, e.clientY);

    if (mode === "BONUS_PLAYING" && bonus) {
      bonusPointerActive = true;
      bonusTargetX = clamp(pt.x, 58, W - 58);
      if (canvas.setPointerCapture) {
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
      return;
    }

    if (mode !== "PLAYING" || !activePumpkin || activePumpkin.state !== "ready") return;
    if (slide.isSliding) return;

    // Slide left/right anywhere below the top HUD, then release to roll
    if (pt.y >= 72) {
      slide.isSliding = true;
      slide.pointerId = e.pointerId;
      activePumpkin.x = clamp(pt.x, 52, W - 52);
      if (canvas.setPointerCapture) {
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
    }
  }

  function onPointerMove(e) {
    if (helpOpen) return;
    const pt = clientToLogical(e.clientX, e.clientY);

    if (mode === "BONUS_PLAYING" && bonus) {
      if (bonusPointerActive || e.pointerType === "mouse") {
        bonusTargetX = clamp(pt.x, 58, W - 58);
      }
      return;
    }

    if (mode !== "PLAYING" || !slide.isSliding || e.pointerId !== slide.pointerId || !activePumpkin) return;

    activePumpkin.x = clamp(pt.x, 52, W - 52);
  }

  function onPointerUp(e) {
    if (mode === "BONUS_PLAYING") {
      bonusPointerActive = false;
      return;
    }

    if (!slide.isSliding || (e && e.pointerId !== undefined && e.pointerId !== slide.pointerId)) return;

    slide.isSliding = false;
    slide.pointerId = null;

    if (activePumpkin && activePumpkin.state === "ready") {
      launchActivePumpkin();
    }
  }

  function onPointerCancel(e) {
    if (mode === "BONUS_PLAYING") {
      bonusPointerActive = false;
      return;
    }
    if (!slide.isSliding || (e && e.pointerId !== undefined && e.pointerId !== slide.pointerId)) return;
    slide.isSliding = false;
    slide.pointerId = null;
  }

  function onKeyDown(e) {
    keys.add(e.code);
    if (e.code === "Space" || e.code === "Enter") {
      if (mode === "PLAYING" || mode === "BONUS_PLAYING") {
        e.preventDefault();
        if (mode === "PLAYING" && !helpOpen && activePumpkin && activePumpkin.state === "ready") {
          slide.isSliding = false;
          slide.pointerId = null;
          launchActivePumpkin();
        }
        return;
      }
      if (!helpOpen && globalTime >= modalReadyTime) {
        if (mode === "TITLE") {
          e.preventDefault();
          startNewGame();
        } else if (mode === "ROUND_SUMMARY") {
          e.preventDefault();
          if (roundIndex < 3) startRound(roundIndex + 1);
          else startBonusIntro();
        } else if (mode === "BONUS_INTRO") {
          e.preventDefault();
          startBonusPlay();
        } else if (mode === "GAME_OVER") {
          e.preventDefault();
          startNewGame();
        }
      }
      return;
    }
    if (e.code === "Escape" && helpOpen) {
      toggleHelp(false);
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function toggleHelp(show) {
    helpOpen = show;
    helpOverlay.classList.toggle("active", show);
    helpOverlay.inert = !show;
    helpOverlay.setAttribute("aria-hidden", show ? "false" : "true");
    if (!show && document.activeElement && typeof document.activeElement.blur === "function") {
      document.activeElement.blur();
    }
  }

  // ==================== MAIN LOOP ====================
  function frame(ts) {
    if (!lastFrameTime) lastFrameTime = ts;
    const dt = Math.min((ts - lastFrameTime) / 1000, 0.05);
    lastFrameTime = ts;
    globalTime += dt;

    if (!helpOpen) {
      if (mode === "PLAYING" || mode === "TITLE" || mode === "ROUND_SUMMARY") {
        if (mode === "PLAYING") {
          updateHill(dt);
        } else {
          // Gentle living backdrop on title / round summary
          for (const leaf of fallingLeaves) {
            leaf.x += (leaf.vx + Math.sin(globalTime * 1.4 + leaf.phase) * 14) * dt;
            leaf.y += leaf.vy * 0.75 * dt;
            leaf.rot += dt * 0.7;
            if (leaf.y > H + 20) {
              leaf.y = -15;
              leaf.x = randRange(-20, W - 40);
            }
            if (leaf.x > W + 25) leaf.x = -20;
          }
        }
      } else if (mode === "BONUS_PLAYING") {
        updateBonus(dt);
      }
    }

    // Render current scene
    ctx.clearRect(0, 0, W, H);
    if (mode === "BONUS_INTRO" || mode === "BONUS_PLAYING" || mode === "GAME_OVER") {
      if (!bonus) bonus = createBonusState();
      Renderer.drawBonusScene(ctx, bonus, globalTime);
    } else {
      Renderer.drawHillScene(
        ctx,
        {
          field,
          pumpkins,
          activePumpkin,
          isSliding: slide.isSliding,
          schooner,
          commodore,
          gator,
          cardinals,
          particles,
          ripples,
          popups,
          fallingLeaves,
          pumpkinsRemaining,
          shakeX,
          shakeY
        },
        globalTime
      );
    }

    requestAnimationFrame(frame);
  }

  // ==================== WIRE UP EVENTS ====================
  canvas.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerCancel);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("resize", resizeCanvas);

  btnStart.addEventListener("click", () => {
    if (mode !== "TITLE") return;
    startNewGame();
  });
  btnNextRound.addEventListener("click", () => {
    if (mode !== "ROUND_SUMMARY") return;
    if (roundIndex < 3) {
      startRound(roundIndex + 1);
    } else {
      startBonusIntro();
    }
  });
  btnStartBonus.addEventListener("click", () => {
    if (mode !== "BONUS_INTRO") return;
    startBonusPlay();
  });
  btnPlayAgain.addEventListener("click", () => {
    if (mode !== "GAME_OVER") return;
    startNewGame();
  });

  btnMute.addEventListener("click", () => {
    const isMuted = SoundFX.toggleMute();
    btnMute.textContent = isMuted ? "🔇" : "🔊";
  });
  btnHelp.addEventListener("click", () => toggleHelp(true));
  btnResume.addEventListener("click", () => toggleHelp(false));

  // Init
  resizeCanvas();
  setOverlay(startOverlay);
  updateTitleHighScore();
  updateHud();
  requestAnimationFrame(frame);
})();
