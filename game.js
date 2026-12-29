/**
 * Spring Bridge - Main Game Controller
 * Configures the HTML5 canvas, initializes the main container, and runs the loop.
 */
(function () {
  "use strict";

  const LOGICAL_WIDTH = 960;
  const LOGICAL_HEIGHT = 540;

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const hudLevel = document.getElementById("hud-level");
  const hudTime = document.getElementById("hud-time");
  const hudSprings = document.getElementById("hud-springs");
  const hudAttempts = document.getElementById("hud-attempts");
  const hudProgress = document.getElementById("hud-progress");
  const hudProgressBar = document.getElementById("hud-progress-bar");
  const hudStatus = document.getElementById("hud-status");
  const btnMenu = document.getElementById("btn-menu");
  const btnSound = document.getElementById("btn-sound");
  const btnPause = document.getElementById("btn-pause");
  const btnSpringMode = document.getElementById("btn-spring-mode");
  const springStrengthInput = document.getElementById("spring-strength");
  const springStrengthLabel = document.getElementById("spring-strength-label");
  const btnReset = document.getElementById("btn-reset");
  const btnToggleSim = document.getElementById("btn-toggle-sim");

  // Landing screen & modal elements
  const landingScreen = document.getElementById("landing-screen");
  const btnPlay = document.getElementById("btn-play");
  const btnInstructions = document.getElementById("btn-instructions");
  const btnLevels = document.getElementById("btn-levels");
  const btnSettings = document.getElementById("btn-settings");
  const modalInstructions = document.getElementById("modal-instructions");
  const modalLevels = document.getElementById("modal-levels");
  const modalSettings = document.getElementById("modal-settings");
  const modalPaused = document.getElementById("modal-paused");
  const modalWon = document.getElementById("modal-won");
  const modalLost = document.getElementById("modal-lost");
  const wonSummary = document.getElementById("won-summary");
  const btnResume = document.getElementById("btn-resume");
  const btnPauseRestart = document.getElementById("btn-pause-restart");
  const btnPauseMenu = document.getElementById("btn-pause-menu");
  const btnNextLevel = document.getElementById("btn-next-level");
  const btnWonReplay = document.getElementById("btn-won-replay");
  const btnWonMenu = document.getElementById("btn-won-menu");
  const btnLostRetry = document.getElementById("btn-lost-retry");
  const btnLostMenu = document.getElementById("btn-lost-menu");
  const tutorialBanner = document.getElementById("tutorial-banner");
  const tutorialStepEl = document.getElementById("tutorial-step");
  const tutorialTextEl = document.getElementById("tutorial-text");
  const tutorialDismiss = document.getElementById("tutorial-dismiss");
  const levelGrid = document.getElementById("level-grid");
  const settingGrid = document.getElementById("setting-grid");
  const settingSound = document.getElementById("setting-sound");
  const settingGravity = document.getElementById("setting-gravity");

  const state = {
    levelIndex: 0,
    simulating: false,
    showGrid: true,
    soundEnabled: true,
    lastTime: 0,
    elapsed: 0,
    level: null,
    nodes: [],
    springs: [],
    placeableSprings: [],
    springMode: false,
    springStrength: 2, // 1=Soft, 2=Med, 3=Strong, 4=Super
    springAngleDeg: 0, // -45 to +45 degrees
    selectedSpring: null,
    draggingSpring: null,
    hoverPos: null,
    gameState: "start", // start | playing | paused | won | lost
    playing: false,
    tutorialDismissed: false,
    tutorialAdjusted: false,
    timeRemaining: 60,
    attempts: 1,
    unlockedUpTo: 1,
    completedLevels: {},
    activeCheckpoint: null,
    bounceCombo: 0,
    comboTimer: 0,
    comboText: "",
    progressPct: 0,
    keys: {
      left: false,
      right: false,
      jump: false,
    },
    player: {
      x: 80,
      y: 280,
      vx: 0,
      vy: 0,
      width: 28,
      height: 40,
      facing: 1,
      grounded: false,
      animState: "standing", // standing | jumping | flying | landing
      landTimer: 0,
      scaleX: 1,
      scaleY: 1,
    },
    dust: [],
    confetti: [],
    shakeTime: 0,
    shakeIntensity: 0,
  };

  // Precomputed clouds for consistent smooth motion
  const clouds = [
    { x: 110, y: 78, scale: 1.0, speed: 12 },
    { x: 390, y: 58, scale: 0.85, speed: 8 },
    { x: 670, y: 92, scale: 1.15, speed: 15 },
    { x: 880, y: 64, scale: 0.72, speed: 10 },
  ];

  // Lightweight Web Audio API sound & music engine (works offline, no external files)
  let audioCtx = null;
  let musicTimer = null;
  let musicStep = 0;

  function ensureAudio() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  }

  function playTone(freqStart, freqEnd, duration, type = "sine", volume = 0.08) {
    if (!state.soundEnabled) return;
    ensureAudio();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  const SFX = {
    click: () => playTone(520, 680, 0.06, "triangle", 0.06),
    jump: () => playTone(240, 480, 0.12, "sine", 0.08),
    spring: () => playTone(180, 640, 0.22, "sawtooth", 0.06),
    land: () => playTone(150, 70, 0.09, "triangle", 0.08),
    hit: () => playTone(260, 90, 0.26, "square", 0.06),
    win: () => {
      playTone(523, 523, 0.14, "triangle", 0.08);
      setTimeout(() => playTone(659, 659, 0.14, "triangle", 0.08), 110);
      setTimeout(() => playTone(784, 1046, 0.28, "triangle", 0.09), 220);
    },
  };

  function updateSoundUI() {
    if (btnSound) btnSound.textContent = state.soundEnabled ? "🔊" : "🔇";
    if (settingSound) settingSound.checked = state.soundEnabled;
    if (state.soundEnabled && state.gameState === "playing") {
      startMusic();
    } else {
      stopMusic();
    }
  }

  function startMusic() {
    if (musicTimer || !state.soundEnabled) return;
    const melody = [261.6, 329.6, 392.0, 329.6, 293.7, 349.2, 440.0, 349.2];
    musicTimer = setInterval(() => {
      if (!state.soundEnabled || state.gameState !== "playing") return;
      const freq = melody[musicStep % melody.length];
      musicStep += 1;
      playTone(freq, freq, 0.18, "sine", 0.025);
    }, 340);
  }

  function stopMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  function configureCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(LOGICAL_WIDTH * dpr);
    canvas.height = Math.round(LOGICAL_HEIGHT * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function updateStatsHUD() {
    if (hudTime) {
      const secs = Math.max(0, Math.ceil(state.timeRemaining));
      hudTime.textContent = `${secs}s`;
      hudTime.classList.toggle("time-warning", secs <= 10 && state.gameState === "playing");
    }
    if (hudSprings) {
      const limit = state.level.springLimit;
      if (limit) {
        const left = Math.max(0, limit - state.placeableSprings.length);
        hudSprings.textContent = `${left}/${limit} left`;
        hudSprings.style.color = left === 0 ? "#fbbf24" : "#f8fafc";
      } else {
        hudSprings.textContent = `${state.placeableSprings.length} (∞)`;
        hudSprings.style.color = "#f8fafc";
      }
    }
    if (hudAttempts) {
      const maxAtt = state.level.id === 1 ? null : 5;
      if (maxAtt) {
        const rem = Math.max(0, maxAtt - (state.attempts - 1));
        hudAttempts.textContent = `${rem}/${maxAtt} left`;
        hudAttempts.style.color = rem <= 1 ? "#f87171" : "#f8fafc";
      } else {
        hudAttempts.textContent = `${state.attempts} (∞)`;
        hudAttempts.style.color = "#f8fafc";
      }
    }
    if (hudProgress && hudProgressBar) {
      const startX = (state.level.leftPlatform ? state.level.leftPlatform.x + 80 : 80);
      const goalX = (state.level.rightPlatform ? state.level.rightPlatform.x + 40 : LOGICAL_WIDTH - 80);
      const rawPct = ((state.player.x - startX) / Math.max(1, goalX - startX)) * 100;
      state.progressPct = Math.round(Math.max(0, Math.min(100, rawPct)));
      hudProgress.textContent = `${state.progressPct}%`;
      hudProgressBar.style.width = `${state.progressPct}%`;
    }
  }

  function resetPlayer(countAttempt = false) {
    if (countAttempt) {
      state.attempts += 1;
      if (state.level.id !== 1 && state.attempts > 5) {
        setGameState("lost");
        hudStatus.textContent = "Out of attempts! Try again.";
        return;
      }
    }
    const p = state.player;
    if (state.activeCheckpoint) {
      p.x = state.activeCheckpoint.x - p.width * 0.5;
      p.y = state.activeCheckpoint.y - p.height;
    } else {
      const startPlat = state.level.leftPlatform || { x: 0, y: 340, width: 200 };
      p.x = startPlat.x + Math.min(80, startPlat.width * 0.45);
      p.y = startPlat.y - p.height;
    }
    p.vx = 0;
    p.vy = 0;
    p.facing = 1;
    p.grounded = true;
    p.animState = "standing";
    p.landTimer = 0;
    p.scaleX = 1;
    p.scaleY = 1;
    state.dust = [];
  }

  const SPRING_PRESETS = {
    1: { label: "Soft", color: "#22c55e", cap: "#86efac", k: 520 },
    2: { label: "Med", color: "#06b6d4", cap: "#67e8f9", k: 820 },
    3: { label: "Strong", color: "#f59e0b", cap: "#fde047", k: 1220 },
    4: { label: "Super", color: "#ec4899", cap: "#f9a8d4", k: 1700 },
  };

  function getSpringPreset(level) {
    return SPRING_PRESETS[level] || SPRING_PRESETS[2];
  }

  function updateStrengthUI() {
    const preset = getSpringPreset(state.springStrength);
    springStrengthLabel.textContent = preset.label;
    springStrengthLabel.style.color = preset.color;
  }

  function createPlaceableSpring(x, y, strengthLevel, angleDeg = 0) {
    return {
      x,
      y, // bottom center base position
      width: 44,
      baseHeight: 28,
      strengthLevel,
      angleDeg,
      compression: 0, // 0 = rest, 1 = fully compressed, negative = stretched
      compVel: 0,
      cooldown: 0,
    };
  }

  function isSpringPositionValid(x, y, ignoreSpring = null) {
    const waterY = state.level.waterLevel || 468;
    // Prevent placing inside water or outside bounds
    if (x < 24 || x > LOGICAL_WIDTH - 24 || y < 36 || y > waterY - 2) {
      return false;
    }

    // Prevent placing inside a platform body (allow resting on its top surface)
    const platforms = state.level.platforms || [state.level.leftPlatform, state.level.rightPlatform];
    for (const plat of platforms) {
      const inX = x > plat.x + 2 && x < plat.x + plat.width - 2;
      const insideY = y > plat.y + 4 && y < plat.y + plat.height;
      if (inX && insideY) return false;
    }

    // Prevent placing overlapping solid obstacles
    const obstacles = state.level.obstacles || [];
    for (const obs of obstacles) {
      const inX = x + 18 > obs.x && x - 18 < obs.x + obs.width;
      const inY = y > obs.y + 2 && y - 24 < obs.y + obs.height;
      if (inX && inY) return false;
    }

    // Prevent overlapping other springs
    for (const other of state.placeableSprings) {
      if (other === ignoreSpring) continue;
      if (Math.hypot(x - other.x, y - other.y) < 38) return false;
    }

    return true;
  }

  function findSpringAt(x, y) {
    for (let i = state.placeableSprings.length - 1; i >= 0; i--) {
      const s = state.placeableSprings[i];
      if (
        x >= s.x - s.width * 0.65 &&
        x <= s.x + s.width * 0.65 &&
        y >= s.y - s.baseHeight - 12 &&
        y <= s.y + 10
      ) {
        return s;
      }
    }
    return null;
  }

  function getSnappedSpringPos(rawX, rawY) {
    const x = Math.max(24, Math.min(LOGICAL_WIDTH - 24, rawX));
    let y = Math.max(40, Math.min((state.level.waterLevel || 468) - 4, rawY));

    // Snap onto the top surface of a platform when hovering near it
    const platforms = state.level.platforms || [state.level.leftPlatform, state.level.rightPlatform];
    for (const plat of platforms) {
      if (x >= plat.x + 12 && x <= plat.x + plat.width - 12 && Math.abs(rawY - plat.y) < 38) {
        y = plat.y;
        break;
      }
    }
    return { x, y };
  }

  function getCanvasCoords(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = LOGICAL_WIDTH / rect.width;
    const scaleY = LOGICAL_HEIGHT / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  function updatePlaceableSprings(dt) {
    const p = state.player;
    const stiffness = 180;
    const damping = 12;

    for (const s of state.placeableSprings) {
      // Harmonic spring oscillation (compression & expansion animation)
      const force = -stiffness * s.compression - damping * s.compVel;
      s.compVel += force * dt;
      s.compression += s.compVel * dt;

      if (s.cooldown > 0) s.cooldown -= dt;

      // Player bounce collision with spring pad
      if (!state.playing || s.cooldown > 0) continue;

      const curHeight = s.baseHeight * Math.max(0.35, 1 - s.compression * 0.65);
      const padLeft = s.x - s.width * 0.5;
      const padRight = s.x + s.width * 0.5;
      const padTop = s.y - curHeight;
      const padBottom = s.y;

      const playerBottom = p.y + p.height;
      const hitX = p.x + p.width > padLeft && p.x < padRight;
      const hitY = playerBottom >= padTop && p.y <= padBottom && p.vy >= -40;

      if (hitX && hitY) {
        const preset = getSpringPreset(s.strengthLevel);
        const compressionPx = s.baseHeight * 0.72;
        const launchSpeed = Math.abs(
          window.SpringBridgePhysics.calculateSpringLaunch(
            preset.k,
            compressionPx,
            1,
            p.vy
          )
        );
        const rad = ((s.angleDeg || 0) * Math.PI) / 180;

        // Bounce combination bonus when chaining springs mid-air
        state.bounceCombo = Math.min(4, state.bounceCombo + 1);
        state.comboTimer = 1.4;
        const comboMult = 1 + (state.bounceCombo - 1) * 0.1;
        state.comboText =
          state.bounceCombo > 1 ? `Combo ×${state.bounceCombo}!` : "";

        p.y = padTop - p.height;
        p.vx += Math.sin(rad) * launchSpeed * comboMult * 0.65;
        p.vy = -Math.cos(rad) * launchSpeed * comboMult;
        p.grounded = false;
        p.animState = "jumping";
        p.scaleX = 0.78;
        p.scaleY = 1.28;

        // Trigger squash compression then springy expansion rebound
        s.compression = 0.95;
        s.compVel = -6.5;
        s.cooldown = 0.14;
        SFX.spring();
        spawnLandingDust(s.x, padTop);
      }
    }
  }

  function drawCoilSpring(x, y, width, height, preset, alpha = 1, angleDeg = 0, isInvalid = false) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate((angleDeg * Math.PI) / 180);

    // Base plate
    ctx.fillStyle = isInvalid ? "#7f1d1d" : "#334155";
    ctx.strokeStyle = isInvalid ? "#ef4444" : "#0f172a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-width * 0.5, -6, width, 6, 3);
    ctx.fill();
    ctx.stroke();

    // Coiled zigzag wire
    const coils = 4;
    const topY = -height + 7;
    const bottomY = -6;
    const stepY = (bottomY - topY) / coils;

    ctx.strokeStyle = isInvalid ? "#fca5a5" : "#e2e8f0";
    ctx.lineWidth = 3.5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-width * 0.28, bottomY);
    for (let i = 0; i < coils; i++) {
      const y1 = bottomY - (i + 0.5) * stepY;
      const y2 = bottomY - (i + 1) * stepY;
      ctx.lineTo(width * 0.28, y1);
      ctx.lineTo(-width * 0.28, y2);
    }
    ctx.stroke();

    // Colorful top bounce cap
    ctx.fillStyle = isInvalid ? "#ef4444" : preset.color;
    ctx.strokeStyle = isInvalid ? "#7f1d1d" : "#0f172a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-width * 0.55, -height, width * 1.1, 9, 4);
    ctx.fill();
    ctx.stroke();

    // Cap highlight
    ctx.fillStyle = isInvalid ? "#fecaca" : preset.cap;
    ctx.fillRect(-width * 0.42, -height + 2, width * 0.84, 2.5);

    ctx.restore();
  }

  function drawTrajectoryPreview(x, y, strengthLevel, angleDeg) {
    const preset = getSpringPreset(strengthLevel);
    const compressionPx = 28 * 0.72;
    const speed = Math.abs(
      window.SpringBridgePhysics.calculateSpringLaunch(preset.k, compressionPx, 1, 0)
    );
    const rad = (angleDeg * Math.PI) / 180;
    const vx = Math.sin(rad) * speed * 0.65;
    const vy = -Math.cos(rad) * speed;
    const g = window.SpringBridgePhysics.gravity;

    ctx.save();
    ctx.fillStyle = preset.cap;
    for (let i = 1; i <= 14; i++) {
      const t = i * 0.085;
      const px = x + vx * t;
      const py = y - 28 + vy * t + 0.5 * g * t * t;
      if (py > (state.level.waterLevel || 468) + 10) break;
      const alpha = Math.max(0.15, 0.85 - i * 0.05);
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(px, py, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function renderPlaceableSprings() {
    for (const s of state.placeableSprings) {
      const preset = getSpringPreset(s.strengthLevel);
      const curHeight = s.baseHeight * Math.max(0.35, 1 - s.compression * 0.65);
      drawCoilSpring(s.x, s.y, s.width, curHeight, preset, 1, s.angleDeg || 0, false);

      // Highlight selected spring and show its trajectory preview
      if (s === state.selectedSpring && state.springMode) {
        ctx.save();
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(s.x - s.width * 0.65, s.y - s.baseHeight - 8, s.width * 1.3, s.baseHeight + 12);
        ctx.restore();
        drawTrajectoryPreview(s.x, s.y, s.strengthLevel, s.angleDeg || 0);
      }
    }

    // Placement preview ghost with valid/invalid feedback & trajectory arc
    if (state.playing && state.springMode && state.hoverPos && !state.draggingSpring) {
      const snapped = getSnappedSpringPos(state.hoverPos.x, state.hoverPos.y);
      const valid = isSpringPositionValid(snapped.x, snapped.y);
      const preset = getSpringPreset(state.springStrength);
      drawCoilSpring(snapped.x, snapped.y, 44, 28, preset, valid ? 0.65 : 0.45, state.springAngleDeg, !valid);

      if (valid) {
        drawTrajectoryPreview(snapped.x, snapped.y, state.springStrength, state.springAngleDeg);
      }

      ctx.save();
      ctx.translate(snapped.x, snapped.y);
      if (valid) {
        ctx.rotate((state.springAngleDeg * Math.PI) / 180);
        ctx.strokeStyle = "#4ade80";
        ctx.globalAlpha = 0.8;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([4, 4]);
        const arrowH = 26 + state.springStrength * 14;
        ctx.beginPath();
        ctx.moveTo(0, -34);
        ctx.lineTo(0, -34 - arrowH);
        ctx.stroke();
      } else {
        // Red X mark for invalid placement
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-10, -24);
        ctx.lineTo(10, -4);
        ctx.moveTo(10, -24);
        ctx.lineTo(-10, -4);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function loadLevel(index, keepAttempts = false) {
    state.levelIndex = index;
    state.level = window.SpringBridgeLevels.getLevel(index);
    state.simulating = false;
    state.nodes = state.level.anchors.map((a) =>
      window.SpringBridgePhysics.createNode(a.x, a.y, true)
    );
    state.springs = [];
    state.placeableSprings = [];
    state.selectedSpring = null;
    state.draggingSpring = null;
    state.timeRemaining = state.level.timeLimit || 60;
    state.activeCheckpoint = null;
    if (!keepAttempts) state.attempts = 1;
    resetPlayer(false);

    hudLevel.textContent = String(state.level.id);
    btnToggleSim.textContent = "Simulate";
    updateStatsHUD();
    hudStatus.textContent = `Level ${state.level.id}: ${state.level.name} — Click '+ Spring' (B) to place springs.`;
  }

  function spawnLandingDust(x, y) {
    for (let i = 0; i < 6; i++) {
      state.dust.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y - 2,
        vx: (Math.random() - 0.5) * 90,
        vy: -20 - Math.random() * 45,
        life: 0.35 + Math.random() * 0.2,
        maxLife: 0.55,
        radius: 3 + Math.random() * 3,
      });
    }
  }

  function updatePlayer(dt) {
    const p = state.player;
    const jumpImpulse = -470;
    const physics = window.SpringBridgePhysics;

    // Check if the player is inside a changing gravity zone
    const baseGravity = physics.gravity;
    let activeGravScale = 1;
    const zones = state.level.gravityZones || [];
    const pcx = p.x + p.width * 0.5;
    const pcy = p.y + p.height * 0.5;
    for (const z of zones) {
      if (pcx >= z.x && pcx <= z.x + z.width && pcy >= z.y && pcy <= z.y + z.height) {
        activeGravScale = z.scale;
        break;
      }
    }

    // Horizontal & vertical acceleration + zone-scaled gravity via core physics engine
    const dir = (state.keys.right ? 1 : 0) - (state.keys.left ? 1 : 0);
    if (dir !== 0) p.facing = dir;
    physics.gravity = baseGravity * activeGravScale;
    physics.applyBodyForces(p, dt, dir);
    physics.gravity = baseGravity;

    // Jump input
    if (state.keys.jump && p.grounded) {
      p.vy = jumpImpulse;
      p.grounded = false;
      p.animState = "jumping";
      p.scaleX = 0.82;
      p.scaleY = 1.24;
      SFX.jump();
    }

    // Integrate position (track previous bottom to prevent tunneling)
    const prevGrounded = p.grounded;
    const prevBottom = p.y + p.height;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.grounded = false;

    // Prevent unwanted movement outside the arena
    physics.clampToArena(p, { width: LOGICAL_WIDTH, height: LOGICAL_HEIGHT });

    // Combine platforms and solid crate obstacles for solid collision resolution
    const platforms = state.level.platforms || [state.level.leftPlatform, state.level.rightPlatform];
    const obstacles = state.level.obstacles || [];
    const solids = platforms.concat(
      obstacles.filter((o) => o.type !== "spikes" && o.type !== "mover" && o.type !== "spinner")
    );

    // Solid AABB collision detection & resolution
    for (const solid of solids) {
      const overlapX = p.x < solid.x + solid.width && p.x + p.width > solid.x;
      const overlapY = p.y < solid.y + solid.height && p.y + p.height > solid.y;
      if (!overlapX || !overlapY) continue;

      const overlapTop = p.y + p.height - solid.y;
      const overlapBottom = solid.y + solid.height - p.y;
      const overlapLeft = p.x + p.width - solid.x;
      const overlapRight = solid.x + solid.width - p.x;
      const minOverlap = Math.min(overlapTop, overlapBottom, overlapLeft, overlapRight);

      // Swept top-landing guard prevents passing through thin platforms at high speed
      const landedFromAbove = prevBottom <= solid.y + 12 && p.vy >= 0;

      if (landedFromAbove || (minOverlap === overlapTop && p.vy >= 0)) {
        const impactVy = p.vy;
        p.y = solid.y - p.height;

        if (!prevGrounded && impactVy > 120) {
          p.landTimer = 0.16;
          p.scaleX = 1.28;
          p.scaleY = 0.74;
          SFX.land();
          spawnLandingDust(p.x + p.width * 0.5, solid.y);
          if (impactVy > 480) triggerScreenShake(4, 0.14);
        }

        // Safe landing detection (tighter threshold on Level 4+)
        const maxSafeVy = state.level.id >= 4 ? 780 : 920;
        if (!prevGrounded && impactVy > maxSafeVy) {
          resetPlayer(true);
          hudStatus.textContent = "Hard landing! Respawned at last checkpoint.";
          return;
        } else if (!prevGrounded && impactVy > 480) {
          p.vy = -impactVy * physics.defaultRestitution;
          p.grounded = false;
        } else {
          p.vy = 0;
          p.grounded = true;
        }
      } else if (minOverlap === overlapBottom && p.vy < 0) {
        p.y = solid.y + solid.height;
        p.vy = -p.vy * 0.2;
      } else if (minOverlap === overlapLeft) {
        p.x = solid.x - p.width;
        p.vx = 0;
      } else if (minOverlap === overlapRight) {
        p.x = solid.x + solid.width;
        p.vx = 0;
      }
    }

    // Hazard obstacle collisions (spikes, moving hazards & rotating spinners)
    for (const obs of obstacles) {
      if (obs.type === "spinner") {
        const ang = obs.angle || 0;
        const r = obs.radius || 44;
        const pcx = p.x + p.width * 0.5;
        const pcy = p.y + p.height * 0.5;
        // Sample points along the rotating bar
        let hit = false;
        for (let t = -1; t <= 1; t += 0.25) {
          const sx = obs.x + Math.cos(ang) * r * t;
          const sy = obs.y + Math.sin(ang) * r * t;
          if (Math.hypot(pcx - sx, pcy - sy) < 16) {
            hit = true;
            break;
          }
        }
        if (hit) {
          if (state.level.id !== 1) state.timeRemaining = Math.max(0, state.timeRemaining - 5);
          resetPlayer(true);
          hudStatus.textContent = "Hit a rotating obstacle! (-5s penalty) Respawned.";
          return;
        }
        continue;
      }
      if (obs.type !== "spikes" && obs.type !== "mover") continue;
      // Skip timed spikes while they are retracted (safe phase)
      if (obs.type === "spikes" && obs.active === false) continue;
      const hitX = p.x < obs.x + obs.width - 4 && p.x + p.width > obs.x + 4;
      const hitY = p.y < obs.y + obs.height - 2 && p.y + p.height > obs.y + 4;
      if (hitX && hitY) {
        // Collision penalty: deduct 5s on non-practice levels
        if (state.level.id !== 1) {
          state.timeRemaining = Math.max(0, state.timeRemaining - 5);
        }
        resetPlayer(true);
        hudStatus.textContent =
          obs.type === "mover"
            ? "Hit a moving hazard! (-5s penalty) Respawned."
            : "Hit spikes! (-5s penalty) Respawned.";
        return;
      }
    }

    // Respawn if fallen into the gap/water (penalize missed landings on non-practice levels)
    const waterY = state.level.waterLevel || 468;
    if (p.y > waterY + 20) {
      state.bounceCombo = 0;
      state.comboText = "";
      if (state.level.id !== 1) {
        state.timeRemaining = Math.max(0, state.timeRemaining - 5);
        hudStatus.textContent = "Missed landing! (-5s penalty) Respawned.";
      }
      resetPlayer(true);
    }

    // Reset bounce combo when safely grounded
    if (p.grounded && state.bounceCombo > 0) {
      state.bounceCombo = 0;
    }
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.comboText = "";
    }

    // Update animation state machine
    if (p.landTimer > 0) {
      p.landTimer -= dt;
      p.animState = "landing";
    } else if (!p.grounded) {
      p.animState = p.vy < -60 ? "jumping" : "flying";
    } else {
      p.animState = "standing";
    }

    // Smoothly return squash-and-stretch to neutral
    p.scaleX += (1 - p.scaleX) * Math.min(1, dt * 12);
    p.scaleY += (1 - p.scaleY) * Math.min(1, dt * 12);

    // Update dust particles
    for (let i = state.dust.length - 1; i >= 0; i--) {
      const d = state.dust[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.life -= dt;
      if (d.life <= 0) state.dust.splice(i, 1);
    }

    // Track position & velocity in HUD status bar
    if (state.playing) {
      hudStatus.textContent =
        `State: ${p.animState.toUpperCase()}  |  Pos: (${Math.round(p.x)}, ${Math.round(p.y)})  |  Vel: (${Math.round(p.vx)}, ${Math.round(p.vy)})  |  A/D or Arrows to move, Space to jump`;
    }
  }

  function updateTutorialBanner() {
    if (!tutorialBanner) return;
    if (state.gameState !== "playing" || state.level.id !== 1 || state.tutorialDismissed) {
      tutorialBanner.classList.add("hidden");
      return;
    }

    tutorialBanner.classList.remove("hidden");
    if (!state.springMode && state.placeableSprings.length === 0) {
      tutorialStepEl.textContent = "Step 1/4";
      tutorialTextEl.innerHTML =
        "Click <strong>+ Spring</strong> (or press <strong>B</strong>) to select a spring.";
    } else if (state.placeableSprings.length === 0) {
      tutorialStepEl.textContent = "Step 2/4";
      tutorialTextEl.innerHTML =
        "Click near the gap edge to place your spring on the platform.";
    } else if (!state.tutorialAdjusted) {
      tutorialStepEl.textContent = "Step 3/4";
      tutorialTextEl.innerHTML =
        "Adjust <strong>Strength (1–4)</strong> and press <strong>Q/E</strong> to angle it toward GOAL →.";
    } else {
      tutorialStepEl.textContent = "Step 4/4";
      tutorialTextEl.innerHTML =
        "Move with <strong>A/D</strong> or Arrows and land <strong>safely</strong> on the green GOAL platform!";
    }
  }

  function triggerScreenShake(intensity = 6, duration = 0.22) {
    state.shakeIntensity = Math.max(state.shakeIntensity, intensity);
    state.shakeTime = Math.max(state.shakeTime, duration);
  }

  function spawnConfetti() {
    const colors = ["#38bdf8", "#facc15", "#4ade80", "#f472b6", "#a78bfa", "#fb923c"];
    state.confetti = [];
    const cx = LOGICAL_WIDTH * 0.5;
    const cy = LOGICAL_HEIGHT * 0.42;
    for (let i = 0; i < 65; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 120 + Math.random() * 280;
      state.confetti.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 120,
        size: 5 + Math.random() * 5,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 10,
        life: 1.8 + Math.random() * 1.2,
      });
    }
  }

  function update(dt) {
    // Freeze all physics, timers, and animations while paused
    if (state.gameState === "paused") return;

    state.elapsed += dt;

    // Drift clouds gently across the sky
    for (const c of clouds) {
      c.x += c.speed * dt;
      if (c.x - 90 * c.scale > LOGICAL_WIDTH) {
        c.x = -90 * c.scale;
      }
    }

    // Update moving platforms and carry standing player if needed
    const plats = state.level.platforms || [];
    for (const plat of plats) {
      if (!plat.moving) continue;
      if (plat.baseX === undefined) plat.baseX = plat.x;
      if (plat.baseY === undefined) plat.baseY = plat.y;
      const prevX = plat.x;
      const prevY = plat.y;
      const m = plat.moving;
      const offset = Math.sin(state.elapsed * (m.speed || 1.5) + (m.phase || 0)) * (m.range || 50);
      if (m.axis === "x") plat.x = plat.baseX + offset;
      else plat.y = plat.baseY + offset;
      const dx = plat.x - prevX;
      const dy = plat.y - prevY;
      // Carry the player smoothly when standing on this moving platform
      const p = state.player;
      if (
        p.grounded &&
        p.x + p.width > prevX &&
        p.x < prevX + plat.width &&
        Math.abs(p.y + p.height - prevY) <= 6
      ) {
        p.x += dx;
        p.y += dy;
      }
    }

    // Update moving obstacles, timed spikes & rotating spinners
    const obstacles = state.level.obstacles || [];
    for (const obs of obstacles) {
      if (obs.type === "spikes" && obs.cycle) {
        const phase = ((state.elapsed + (obs.phase || 0)) % obs.cycle) / obs.cycle;
        obs.active = phase < 0.55; // active 55% of cycle, safe retracted 45%
        continue;
      }
      if (obs.type === "spinner") {
        obs.angle = (obs.angle || 0) + (obs.speed || 2) * dt;
        continue;
      }
      if (obs.type !== "mover") continue;
      if (obs.baseX === undefined) obs.baseX = obs.x;
      if (obs.baseY === undefined) obs.baseY = obs.y;
      const offset = Math.sin(state.elapsed * (obs.speed || 2) + (obs.phase || 0)) * (obs.range || 50);
      if (obs.axis === "x") {
        obs.x = obs.baseX + offset;
      } else if (obs.axis === "xy") {
        obs.x = obs.baseX + offset;
        obs.y = obs.baseY + Math.cos(state.elapsed * (obs.speed || 2) + (obs.phase || 0)) * (obs.range || 40) * 0.6;
      } else {
        obs.y = obs.baseY + offset;
      }
    }

    if (state.shakeTime > 0) {
      state.shakeTime = Math.max(0, state.shakeTime - dt);
      if (state.shakeTime === 0) state.shakeIntensity = 0;
    }

    // Update celebration confetti
    for (let i = state.confetti.length - 1; i >= 0; i--) {
      const cf = state.confetti[i];
      cf.vy += 320 * dt;
      cf.x += cf.vx * dt;
      cf.y += cf.vy * dt;
      cf.rot += cf.rotSpeed * dt;
      cf.life -= dt;
      if (cf.life <= 0) state.confetti.splice(i, 1);
    }

    if (state.gameState === "playing") {
      // Allow unlimited practice attempts on Level 1
      state.timeRemaining = Math.max(0, state.timeRemaining - dt);
      if (state.timeRemaining === 0) {
        if (state.level.id === 1) {
          state.timeRemaining = 60;
          resetPlayer(true);
          hudStatus.textContent = "Practice mode — timer reset. Keep trying!";
        } else {
          setGameState("lost");
          return;
        }
      }
      updatePlayer(dt);
      updateStatsHUD();
      updateTutorialBanner();

      // Level completion detection: require safe landing on the destination platform
      const checkpoints = state.level.checkpoints || [];
      for (const cp of checkpoints) {
        const p = state.player;
        if (Math.abs(p.x + p.width * 0.5 - cp.x) < 20 && Math.abs(p.y + p.height - cp.y) < 16) {
          if (state.activeCheckpoint !== cp) {
            state.activeCheckpoint = cp;
            hudStatus.textContent = "Checkpoint reached! Progress saved.";
          }
        }
      }

      const rightPlat = state.level.rightPlatform;
      if (rightPlat) {
        const p = state.player;
        const onRightPlat =
          p.grounded &&
          p.x + p.width > rightPlat.x + 8 &&
          p.x < rightPlat.x + rightPlat.width;
        if (onRightPlat) {
          setGameState("won");
        }
      }
    }

    updatePlaceableSprings(dt);

    if (!state.simulating) return;

    const env = {
      platforms: state.level.platforms || [state.level.leftPlatform, state.level.rightPlatform],
      bounds: { width: LOGICAL_WIDTH, height: LOGICAL_HEIGHT },
    };
    window.SpringBridgePhysics.step(state.nodes, state.springs, dt, 4, env);
  }

  function renderBackground() {
    // Vibrant sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
    sky.addColorStop(0, "#1d4ed8");
    sky.addColorStop(0.38, "#38bdf8");
    sky.addColorStop(0.75, "#bae6fd");
    sky.addColorStop(1, "#fef3c7");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Sun with soft glow
    const sunX = 770;
    const sunY = 92;
    const glow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 96);
    glow.addColorStop(0, "rgba(254, 240, 138, 0.95)");
    glow.addColorStop(0.4, "rgba(253, 224, 71, 0.35)");
    glow.addColorStop(1, "rgba(253, 224, 71, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 96, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
    ctx.fill();

    // Fluffy drifting clouds
    ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
    for (const c of clouds) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.scale, c.scale);
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.arc(22, -8, 26, 0, Math.PI * 2);
      ctx.arc(48, 0, 20, 0, Math.PI * 2);
      ctx.arc(-20, 4, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Distant mountain range
    ctx.fillStyle = "#64748b";
    ctx.beginPath();
    ctx.moveTo(0, LOGICAL_HEIGHT);
    ctx.lineTo(0, 320);
    ctx.lineTo(130, 235);
    ctx.lineTo(270, 305);
    ctx.lineTo(430, 210);
    ctx.lineTo(590, 295);
    ctx.lineTo(740, 225);
    ctx.lineTo(890, 290);
    ctx.lineTo(LOGICAL_WIDTH, 265);
    ctx.lineTo(LOGICAL_WIDTH, LOGICAL_HEIGHT);
    ctx.closePath();
    ctx.fill();

    // Snow caps
    ctx.fillStyle = "rgba(248, 250, 252, 0.85)";
    const peaks = [
      [130, 235, 98, 256, 162, 256],
      [430, 210, 392, 236, 468, 236],
      [740, 225, 706, 248, 774, 248],
    ];
    for (const [px, py, lx, ly, rx, ry] of peaks) {
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(lx, ly);
      ctx.lineTo(px, ly - 5);
      ctx.lineTo(rx, ry);
      ctx.closePath();
      ctx.fill();
    }

    // Rolling hills
    ctx.fillStyle = "#15803d";
    ctx.beginPath();
    ctx.moveTo(0, LOGICAL_HEIGHT);
    ctx.lineTo(0, 375);
    ctx.quadraticCurveTo(180, 320, 360, 385);
    ctx.quadraticCurveTo(540, 440, 720, 365);
    ctx.quadraticCurveTo(850, 320, LOGICAL_WIDTH, 375);
    ctx.lineTo(LOGICAL_WIDTH, LOGICAL_HEIGHT);
    ctx.closePath();
    ctx.fill();
  }

  function renderWater() {
    const waterY = state.level.waterLevel || 468;
    const waveGrad = ctx.createLinearGradient(0, waterY, 0, LOGICAL_HEIGHT);
    waveGrad.addColorStop(0, "rgba(14, 165, 233, 0.85)");
    waveGrad.addColorStop(1, "rgba(3, 105, 161, 0.96)");
    ctx.fillStyle = waveGrad;

    ctx.beginPath();
    ctx.moveTo(0, LOGICAL_HEIGHT);
    for (let x = 0; x <= LOGICAL_WIDTH; x += 24) {
      const y = waterY + Math.sin(x * 0.025 + state.elapsed * 2.2) * 4;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(LOGICAL_WIDTH, LOGICAL_HEIGHT);
    ctx.closePath();
    ctx.fill();

    // Subtle shimmer highlight on water crest
    ctx.strokeStyle = "rgba(224, 242, 254, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= LOGICAL_WIDTH; x += 24) {
      const y = waterY + Math.sin(x * 0.025 + state.elapsed * 2.2) * 4;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  function drawTree(x, groundY, scale = 1) {
    ctx.save();
    ctx.translate(x, groundY);
    ctx.scale(scale, scale);

    // Trunk
    ctx.fillStyle = "#78350f";
    ctx.fillRect(-5, -24, 10, 24);

    // Foliage layers
    ctx.fillStyle = "#166534";
    ctx.beginPath();
    ctx.moveTo(0, -68);
    ctx.lineTo(-22, -22);
    ctx.lineTo(22, -22);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#22c55e";
    ctx.beginPath();
    ctx.moveTo(0, -76);
    ctx.lineTo(-17, -40);
    ctx.lineTo(17, -40);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function renderGrid() {
    ctx.strokeStyle = "rgba(15, 23, 42, 0.12)";
    ctx.lineWidth = 1;
    const step = 40;
    ctx.beginPath();
    for (let x = step; x < LOGICAL_WIDTH; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, LOGICAL_HEIGHT);
    }
    for (let y = step; y < LOGICAL_HEIGHT; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(LOGICAL_WIDTH, y);
    }
    ctx.stroke();
  }

  function renderPlatform(p) {
    // Main rock/earth body
    const bodyGrad = ctx.createLinearGradient(0, p.y, 0, p.y + p.height);
    bodyGrad.addColorStop(0, "#78716c");
    bodyGrad.addColorStop(0.28, "#57534e");
    bodyGrad.addColorStop(1, "#292524");
    ctx.fillStyle = bodyGrad;
    ctx.fillRect(p.x, p.y, p.width, p.height);

    // Dirt band beneath grass
    ctx.fillStyle = "#92400e";
    ctx.fillRect(p.x, p.y + 10, p.width, 16);

    // Lush grass top surface
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(p.x, p.y, p.width, 12);
    ctx.fillStyle = "#4ade80";
    ctx.fillRect(p.x, p.y, p.width, 4);

    // Floating platform underside highlight & thruster trim
    if (p.floating) {
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(p.x + 8, p.y + p.height - 4, p.width - 16, 4);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x, p.y, p.width, p.height);
    }

    // Highlight destination platform with a glowing edge and GOAL label
    if (p.isDestination || p === state.level.rightPlatform) {
      const pulse = 0.55 + Math.sin(state.elapsed * 4) * 0.25;
      ctx.save();
      ctx.strokeStyle = `rgba(74, 222, 128, ${pulse})`;
      ctx.lineWidth = 4;
      ctx.strokeRect(p.x + 1, p.y + 1, p.width - 2, 12);

      // Subtle glowing aura above the destination surface
      const aura = ctx.createLinearGradient(0, p.y - 26, 0, p.y);
      aura.addColorStop(0, "rgba(74, 222, 128, 0)");
      aura.addColorStop(1, `rgba(74, 222, 128, ${pulse * 0.28})`);
      ctx.fillStyle = aura;
      ctx.fillRect(p.x, p.y - 26, p.width, 26);

      // Clear GOAL badge
      ctx.font = "bold 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#dcfce7";
      ctx.fillText("GOAL →", p.x + Math.min(72, p.width * 0.5), p.y - 72);
      ctx.restore();
    }
  }

  function renderLevel() {
    const platforms = state.level.platforms || [state.level.leftPlatform, state.level.rightPlatform];

    // Water in the gap behind platform edges
    renderWater();

    // Decorative trees on outer left & right platforms
    if (state.level.leftPlatform && state.level.leftPlatform.width >= 120) {
      drawTree(state.level.leftPlatform.x + 48, state.level.leftPlatform.y, 0.9);
      drawTree(state.level.leftPlatform.x + 92, state.level.leftPlatform.y, 0.72);
    }
    if (state.level.rightPlatform && state.level.rightPlatform.width >= 120) {
      drawTree(
        state.level.rightPlatform.x + state.level.rightPlatform.width - 52,
        state.level.rightPlatform.y,
        0.95
      );
      drawTree(
        state.level.rightPlatform.x + state.level.rightPlatform.width - 96,
        state.level.rightPlatform.y,
        0.68
      );
    }

    // Platforms & ground surfaces
    for (const p of platforms) {
      renderPlatform(p);
    }

    // Goal flag on the right platform
    if (state.level.rightPlatform) {
      const rp = state.level.rightPlatform;
      const fx = rp.x + Math.min(72, rp.width * 0.5);
      const fy = rp.y;
      ctx.save();
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx, fy - 62);
      ctx.stroke();

      const wave = Math.sin(state.elapsed * 5) * 4;
      ctx.fillStyle = "#22c55e";
      ctx.beginPath();
      ctx.moveTo(fx + 2, fy - 60);
      ctx.lineTo(fx + 32, fy - 50 + wave);
      ctx.lineTo(fx + 2, fy - 38);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Checkpoints
    const checkpoints = state.level.checkpoints || [];
    for (const cp of checkpoints) {
      const active = state.activeCheckpoint === cp;
      ctx.save();
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cp.x, cp.y);
      ctx.lineTo(cp.x, cp.y - 42);
      ctx.stroke();

      ctx.fillStyle = active ? "#facc15" : "#38bdf8";
      ctx.beginPath();
      ctx.moveTo(cp.x + 1, cp.y - 40);
      ctx.lineTo(cp.x + 22, cp.y - 32);
      ctx.lineTo(cp.x + 1, cp.y - 24);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Obstacles (solid crates, hazard spikes & moving hazards)
    const obstacles = state.level.obstacles || [];
    const warnPulse = 0.55 + Math.sin(state.elapsed * 7) * 0.45;
    for (const obs of obstacles) {
      if (obs.type === "spikes") {
        const isActive = obs.active !== false;
        const count = Math.max(2, Math.floor(obs.width / 12));
        const spikeW = obs.width / count;
        const h = isActive ? obs.height : 5;
        const topY = obs.y + (obs.height - h);
        ctx.fillStyle = isActive ? "#ef4444" : "#64748b";
        ctx.strokeStyle = isActive ? "#7f1d1d" : "#334155";
        ctx.lineWidth = 1.5;
        for (let i = 0; i < count; i++) {
          const sx = obs.x + i * spikeW;
          ctx.beginPath();
          ctx.moveTo(sx, obs.y + obs.height);
          ctx.lineTo(sx + spikeW * 0.5, topY);
          ctx.lineTo(sx + spikeW, obs.y + obs.height);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        if (isActive) {
          // Pulsing hazard warning indicator above spikes
          ctx.save();
          ctx.globalAlpha = warnPulse;
          ctx.fillStyle = "#fbbf24";
          ctx.font = "bold 13px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("⚠", obs.x + obs.width * 0.5, obs.y - 6);
          ctx.restore();
        }
      } else if (obs.type === "mover") {
        // Moving spiked hazard block
        ctx.save();
        ctx.fillStyle = "#dc2626";
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(obs.x, obs.y, obs.width, obs.height, 8);
        ctx.fill();
        ctx.stroke();

        // Inner hazard stripe / warning icon
        ctx.fillStyle = "#fef08a";
        ctx.font = "bold 15px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("⚠", obs.x + obs.width * 0.5, obs.y + obs.height * 0.5 + 1);
        ctx.restore();
      } else if (obs.type === "spinner") {
        const r = obs.radius || 44;
        ctx.save();
        ctx.translate(obs.x, obs.y);
        ctx.rotate(obs.angle || 0);
        // Rotating bar
        ctx.fillStyle = "#ef4444";
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-r, -6, r * 2, 12, 6);
        ctx.fill();
        ctx.stroke();
        // End caps
        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        ctx.arc(-r + 4, 0, 5, 0, Math.PI * 2);
        ctx.arc(r - 4, 0, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        // Center hub
        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = "#f8fafc";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(obs.x, obs.y, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = "#b45309";
        ctx.strokeStyle = "#451a03";
        ctx.lineWidth = 2;
        ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
        ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
        ctx.beginPath();
        ctx.moveTo(obs.x, obs.y);
        ctx.lineTo(obs.x + obs.width, obs.y + obs.height);
        ctx.moveTo(obs.x + obs.width, obs.y);
        ctx.lineTo(obs.x, obs.y + obs.height);
        ctx.stroke();
      }
    }

    // Draw springs
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    for (const spring of state.springs) {
      ctx.beginPath();
      ctx.moveTo(spring.a.x, spring.a.y);
      ctx.lineTo(spring.b.x, spring.b.y);
      ctx.stroke();
    }

    // Draw anchor / dynamic nodes
    for (const node of state.nodes) {
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.pinned ? 8 : 6, 0, Math.PI * 2);
      ctx.fillStyle = node.pinned ? "#f59e0b" : "#f8fafc";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#0f172a";
      ctx.stroke();
    }
  }

  function renderPlayer() {
    const p = state.player;
    const cx = p.x + p.width * 0.5;
    const bottomY = p.y + p.height;

    // Landing dust puffs
    for (const d of state.dust) {
      const alpha = Math.max(0, d.life / d.maxLife);
      ctx.fillStyle = `rgba(241, 245, 249, ${alpha * 0.8})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(cx, bottomY);

    // Subtle idle breathing for standing animation
    let breathY = 0;
    if (p.animState === "standing" && Math.abs(p.vx) < 10) {
      breathY = Math.sin(state.elapsed * 4.5) * 1.5;
    }

    // Dynamic tilt when flying
    const tilt =
      p.animState === "flying" || p.animState === "jumping"
        ? (p.vx / 240) * 0.16
        : 0;
    ctx.rotate(tilt);
    ctx.scale(p.facing * p.scaleX, p.scaleY);

    // Animated scarf/cape
    const wave =
      p.animState === "flying" || p.animState === "jumping"
        ? Math.sin(state.elapsed * 18) * 6
        : Math.sin(state.elapsed * 5) * 2;
    ctx.fillStyle = "#f43f5e";
    ctx.beginPath();
    ctx.moveTo(-4, -22 + breathY);
    ctx.quadraticCurveTo(-18, -20 + wave, -24, -10 + wave * 1.2);
    ctx.lineTo(-18, -4 + wave);
    ctx.quadraticCurveTo(-10, -14 + breathY, -4, -16 + breathY);
    ctx.closePath();
    ctx.fill();

    // Legs (animated by state)
    const walkSwing =
      p.grounded && Math.abs(p.vx) > 10 ? Math.sin(state.elapsed * 16) * 6 : 0;
    const legLift = p.animState === "jumping" || p.animState === "flying" ? 5 : 0;
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";

    ctx.beginPath();
    ctx.moveTo(-5, -12);
    ctx.lineTo(-6 - walkSwing, -2 - legLift);
    ctx.moveTo(5, -12);
    ctx.lineTo(6 + walkSwing, -2 - (legLift ? 2 : 0));
    ctx.stroke();

    // Torso (vibrant engineer jacket)
    ctx.fillStyle = "#2563eb";
    ctx.beginPath();
    ctx.roundRect(-10, -26 + breathY, 20, 17, 6);
    ctx.fill();
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Arms (raised during jump/fly)
    const armAngle =
      p.animState === "jumping"
        ? -2.2
        : p.animState === "flying"
          ? -1.4
          : Math.sin(state.elapsed * 4.5) * 0.12;
    ctx.save();
    ctx.translate(6, -21 + breathY);
    ctx.rotate(armAngle);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(9, 6);
    ctx.stroke();
    ctx.restore();

    // Head
    ctx.fillStyle = "#fde68a";
    ctx.beginPath();
    ctx.arc(0, -33 + breathY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Hardhat / helmet
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(0, -36 + breathY, 10.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(-12, -37 + breathY, 24, 3.5);

    // Eye (faces forward)
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(4, -32 + breathY, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function renderGravityZones() {
    const zones = state.level.gravityZones || [];
    for (const z of zones) {
      const isLow = z.scale < 1;
      ctx.save();
      ctx.fillStyle = isLow
        ? "rgba(34, 211, 238, 0.14)"
        : "rgba(244, 114, 182, 0.14)";
      ctx.strokeStyle = isLow
        ? "rgba(34, 211, 238, 0.45)"
        : "rgba(244, 114, 182, 0.45)";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.fillRect(z.x, z.y, z.width, z.height);
      ctx.strokeRect(z.x, z.y, z.width, z.height);
      ctx.setLineDash([]);

      ctx.font = "bold 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = isLow ? "#67e8f9" : "#f9a8d4";
      ctx.fillText(z.label, z.x + z.width * 0.5, z.y + 22);
      ctx.restore();
    }
  }

  function render() {
    ctx.save();
    if (state.shakeTime > 0 && state.shakeIntensity > 0) {
      const sx = (Math.random() - 0.5) * 2 * state.shakeIntensity;
      const sy = (Math.random() - 0.5) * 2 * state.shakeIntensity;
      ctx.translate(sx, sy);
    }

    renderBackground();
    renderGravityZones();
    if (state.showGrid) renderGrid();
    renderLevel();
    renderPlaceableSprings();
    renderPlayer();

    // Celebration confetti particles
    for (const cf of state.confetti) {
      ctx.save();
      ctx.translate(cf.x, cf.y);
      ctx.rotate(cf.rot);
      ctx.fillStyle = cf.color;
      ctx.globalAlpha = Math.min(1, cf.life);
      ctx.fillRect(-cf.size * 0.5, -cf.size * 0.3, cf.size, cf.size * 0.6);
      ctx.restore();
    }

    // Floating bounce combo callout above the player
    if (state.comboTimer > 0 && state.comboText) {
      ctx.save();
      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fde047";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3;
      const cx = state.player.x + state.player.width * 0.5;
      const cy = state.player.y - 16 - (1.4 - state.comboTimer) * 18;
      ctx.strokeText(state.comboText, cx, cy);
      ctx.fillText(state.comboText, cx, cy);
      ctx.restore();
    }
    ctx.restore();
  }

  function closeAllModals() {
    modalInstructions.classList.add("hidden");
    modalLevels.classList.add("hidden");
    modalSettings.classList.add("hidden");
    modalPaused.classList.add("hidden");
    modalWon.classList.add("hidden");
    modalLost.classList.add("hidden");
  }

  function setGameState(nextState) {
    state.gameState = nextState;
    state.playing = nextState === "playing";
    closeAllModals();

    if (nextState === "start") {
      state.simulating = false;
      btnToggleSim.textContent = "Simulate";
      landingScreen.classList.remove("hidden", "fade-out");
      hudStatus.textContent = "Ready — press Play to start building.";
    } else if (nextState === "paused") {
      modalPaused.classList.remove("hidden");
      hudStatus.textContent = "Game paused.";
    } else if (nextState === "won") {
      const secs = Math.max(0, Math.ceil(state.timeRemaining));
      const limit = state.level.springLimit || 6;
      const springsUsed = state.placeableSprings.length;
      const extraAttempts = Math.max(0, state.attempts - 1);

      const landingPoints = 250;
      const timeBonus = secs * 10;
      const springBonus = Math.max(0, limit - springsUsed) * 60;
      const attemptPenalty = extraAttempts * 50;
      const finalScore = Math.max(0, landingPoints + timeBonus + springBonus - attemptPenalty);

      let stars = 1;
      if (state.attempts <= 2 && secs >= 15) stars += 1;
      if (springsUsed <= limit && state.attempts === 1) stars += 1;
      const starText = "★".repeat(stars) + "☆".repeat(3 - stars);

      // Save session progression & unlock next level sequentially
      const prevBest = state.completedLevels[state.level.id];
      if (!prevBest || finalScore > prevBest.score) {
        state.completedLevels[state.level.id] = { stars, score: finalScore, time: secs };
      }
      if (state.level.id >= state.unlockedUpTo) {
        state.unlockedUpTo = Math.min(window.SpringBridgeLevels.all.length, state.level.id + 1);
      }

      const timeLimit = state.level.timeLimit || 60;
      const elapsedSec = Math.max(1, Math.round(timeLimit - secs));
      wonSummary.innerHTML =
        `<div style="font-size:1.3rem;color:#fde047;margin-bottom:6px;">${starText} — ${finalScore} pts</div>` +
        `<div style="font-size:0.82rem;color:#cbd5e1;line-height:1.6;">` +
        `Completed in <strong>${elapsedSec}s</strong> (${secs}s left)<br>` +
        `Landing: +${landingPoints} &nbsp;|&nbsp; Time Bonus: +${timeBonus}<br>` +
        `Springs (${springsUsed}/${limit}): +${springBonus} &nbsp;|&nbsp; Fails (${extraAttempts}): -${attemptPenalty}` +
        `</div>`;
      const titleWon = document.getElementById("title-won");
      const hasNext = state.levelIndex + 1 < window.SpringBridgeLevels.all.length;
      if (titleWon) {
        titleWon.textContent = hasNext
          ? "Level Complete!"
          : "🏆 You Beat Spring Bridge!";
      }
      btnNextLevel.classList.toggle("hidden", !hasNext);
      modalWon.classList.remove("hidden");
      spawnConfetti();
      SFX.win();
      hudStatus.textContent = hasNext
        ? `Level ${state.level.id} complete! ${starText} (Score: ${finalScore})`
        : `All 5 levels conquered! ${starText} (Final Score: ${finalScore})`;
    } else if (nextState === "lost") {
      modalLost.classList.remove("hidden");
      SFX.hit();
      stopMusic();
      const lostTitle = document.getElementById("title-lost");
      if (lostTitle) {
        lostTitle.textContent =
          state.timeRemaining <= 0 ? "Time's Up!" : "Out of Attempts!";
      }
      hudStatus.textContent = "Level failed — press Try Again to retry.";
    }
  }

  function openModal(modal) {
    closeAllModals();
    modal.classList.remove("hidden");
  }

  function showLanding() {
    setGameState("start");
  }

  function startGame(index = state.levelIndex) {
    closeAllModals();
    loadLevel(index);
    setGameState("playing");
    landingScreen.classList.add("fade-out");
    setTimeout(() => {
      landingScreen.classList.add("hidden");
    }, 350);
  }

  function populateLevelGrid() {
    levelGrid.innerHTML = "";
    window.SpringBridgeLevels.all.forEach((lvl, idx) => {
      const unlocked = lvl.id <= state.unlockedUpTo;
      const record = state.completedLevels[lvl.id];
      const card = document.createElement("button");
      card.type = "button";
      card.className = "level-card" + (!unlocked ? " locked" : record ? " completed" : "");
      card.disabled = !unlocked;

      const meta = !unlocked
        ? "🔒 Locked"
        : record
          ? `${"★".repeat(record.stars)}${"☆".repeat(3 - record.stars)} • ${record.score} pts`
          : "Play →";

      card.innerHTML =
        `<span class="lvl-num">Level ${lvl.id}</span>` +
        `<span class="lvl-name">${lvl.name}</span>` +
        `<span class="lvl-meta">${meta}</span>`;

      if (unlocked) {
        card.addEventListener("click", () => {
          SFX.click();
          startGame(idx);
        });
      }
      levelGrid.appendChild(card);
    });
  }

  function gameLoop(timestamp) {
    if (!state.lastTime) state.lastTime = timestamp;
    const dt = Math.min((timestamp - state.lastTime) / 1000, 0.033);
    state.lastTime = timestamp;

    update(dt);
    render();
    requestAnimationFrame(gameLoop);
  }

  // HUD controls
  if (btnSound) {
    btnSound.addEventListener("click", () => {
      state.soundEnabled = !state.soundEnabled;
      updateSoundUI();
      if (state.soundEnabled) SFX.click();
    });
  }
  btnMenu.addEventListener("click", () => {
    SFX.click();
    showLanding();
  });
  btnSpringMode.addEventListener("click", () => {
    state.springMode = !state.springMode;
    btnSpringMode.classList.toggle("active", state.springMode);
    canvas.style.cursor = state.springMode ? "crosshair" : "default";
    hudStatus.textContent = state.springMode
      ? "Spring Mode ON — Click to place a spring, right-click a spring to remove."
      : "Spring Mode OFF — A/D or Arrows to move, Space to jump.";
  });
  if (tutorialDismiss) {
    tutorialDismiss.addEventListener("click", () => {
      state.tutorialDismissed = true;
      tutorialBanner.classList.add("hidden");
    });
  }

  springStrengthInput.addEventListener("input", () => {
    state.springStrength = parseInt(springStrengthInput.value, 10) || 2;
    state.tutorialAdjusted = true;
    updateStrengthUI();
  });
  function confirmAndRestart() {
    SFX.click();
    if (state.gameState === "playing" || state.gameState === "paused") {
      const ok = window.confirm("Restart this level? Current progress will be lost.");
      if (!ok) return;
    }
    startGame(state.levelIndex);
  }

  if (btnPause) {
    btnPause.addEventListener("click", () => {
      if (state.gameState === "playing") {
        SFX.click();
        setGameState("paused");
      } else if (state.gameState === "paused") {
        SFX.click();
        setGameState("playing");
      }
    });
  }

  btnReset.addEventListener("click", confirmAndRestart);

  // Canvas spring placement, repositioning & removal
  canvas.addEventListener("mousedown", (e) => {
    if (!state.playing || !state.springMode || e.button !== 0) return;
    const raw = getCanvasCoords(e);
    const hit = findSpringAt(raw.x, raw.y);
    if (hit) {
      state.selectedSpring = hit;
      state.draggingSpring = hit;
      state.springAngleDeg = hit.angleDeg || 0;
    } else {
      const snapped = getSnappedSpringPos(raw.x, raw.y);
      const limit = state.level.springLimit;
      if (limit && state.placeableSprings.length >= limit) {
        hudStatus.textContent = `Spring limit reached (${limit}/${limit})! Right-click a spring to remove it.`;
        return;
      }
      if (isSpringPositionValid(snapped.x, snapped.y)) {
        const s = createPlaceableSpring(
          snapped.x,
          snapped.y,
          state.springStrength,
          state.springAngleDeg
        );
        state.placeableSprings.push(s);
        state.selectedSpring = s;
      } else {
        hudStatus.textContent = "Invalid spring position!";
      }
    }
  });
  canvas.addEventListener("mousemove", (e) => {
    state.hoverPos = getCanvasCoords(e);
    if (state.draggingSpring) {
      const snapped = getSnappedSpringPos(state.hoverPos.x, state.hoverPos.y);
      if (isSpringPositionValid(snapped.x, snapped.y, state.draggingSpring)) {
        state.draggingSpring.x = snapped.x;
        state.draggingSpring.y = snapped.y;
      }
    }
  });
  window.addEventListener("mouseup", () => {
    state.draggingSpring = null;
  });
  canvas.addEventListener("mouseleave", () => {
    state.hoverPos = null;
  });
  canvas.addEventListener("contextmenu", (e) => {
    if (!state.playing) return;
    e.preventDefault();
    const raw = getCanvasCoords(e);
    const hit = findSpringAt(raw.x, raw.y);
    if (hit) {
      const idx = state.placeableSprings.indexOf(hit);
      if (idx !== -1) state.placeableSprings.splice(idx, 1);
      if (state.selectedSpring === hit) state.selectedSpring = null;
    }
  });
  btnToggleSim.addEventListener("click", () => {
    state.simulating = !state.simulating;
    btnToggleSim.textContent = state.simulating ? "Pause" : "Simulate";
    hudStatus.textContent = state.simulating
      ? "Simulation running..."
      : "Simulation paused.";
  });

  // Landing menu controls
  btnPlay.addEventListener("click", () => startGame(state.levelIndex));
  btnInstructions.addEventListener("click", () => openModal(modalInstructions));
  btnLevels.addEventListener("click", () => {
    populateLevelGrid();
    openModal(modalLevels);
  });
  btnSettings.addEventListener("click", () => openModal(modalSettings));

  // Modal close buttons
  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", closeAllModals);
  });

  // Pause / Win / Loss overlay buttons
  btnResume.addEventListener("click", () => setGameState("playing"));
  btnPauseRestart.addEventListener("click", confirmAndRestart);
  btnPauseMenu.addEventListener("click", showLanding);
  btnNextLevel.addEventListener("click", () => {
    const nextIdx = (state.levelIndex + 1) % window.SpringBridgeLevels.all.length;
    startGame(nextIdx);
  });
  btnWonReplay.addEventListener("click", () => startGame(state.levelIndex));
  btnWonMenu.addEventListener("click", showLanding);
  btnLostRetry.addEventListener("click", () => startGame(state.levelIndex));
  btnLostMenu.addEventListener("click", showLanding);

  // Settings listeners
  settingGrid.addEventListener("change", () => {
    state.showGrid = settingGrid.checked;
  });
  settingSound.addEventListener("change", () => {
    state.soundEnabled = settingSound.checked;
    updateSoundUI();
  });
  settingGravity.addEventListener("change", () => {
    const scale = parseFloat(settingGravity.value) || 1;
    window.SpringBridgePhysics.gravity = 9.81 * 60 * scale;
  });

  // Keyboard movement controls
  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    if (e.code === "ArrowLeft" || e.code === "KeyA") state.keys.left = true;
    if (e.code === "ArrowRight" || e.code === "KeyD") state.keys.right = true;
    if (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "Space") state.keys.jump = true;
    if (e.code === "KeyR" && (state.gameState === "playing" || state.gameState === "paused")) {
      startGame(state.levelIndex);
    }
    if ((e.code === "KeyP" || e.code === "Escape") && (state.gameState === "playing" || state.gameState === "paused")) {
      setGameState(state.gameState === "playing" ? "paused" : "playing");
    }
    if (e.code === "KeyB" && state.playing) btnSpringMode.click();

    // Spring adjustment hotkeys (rotate Q/E, strength 1-4, delete)
    if (state.playing && state.springMode) {
      if (e.code === "KeyQ") {
        state.springAngleDeg = Math.max(-45, state.springAngleDeg - 15);
        state.tutorialAdjusted = true;
        if (state.selectedSpring) state.selectedSpring.angleDeg = state.springAngleDeg;
      } else if (e.code === "KeyE") {
        state.springAngleDeg = Math.min(45, state.springAngleDeg + 15);
        state.tutorialAdjusted = true;
        if (state.selectedSpring) state.selectedSpring.angleDeg = state.springAngleDeg;
      } else if (["Digit1", "Digit2", "Digit3", "Digit4"].includes(e.code)) {
        state.springStrength = parseInt(e.code.replace("Digit", ""), 10);
        state.tutorialAdjusted = true;
        springStrengthInput.value = String(state.springStrength);
        updateStrengthUI();
        if (state.selectedSpring) state.selectedSpring.strengthLevel = state.springStrength;
      } else if ((e.code === "Delete" || e.code === "Backspace") && state.selectedSpring) {
        const idx = state.placeableSprings.indexOf(state.selectedSpring);
        if (idx !== -1) state.placeableSprings.splice(idx, 1);
        state.selectedSpring = null;
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") state.keys.left = false;
    if (e.code === "ArrowRight" || e.code === "KeyD") state.keys.right = false;
    if (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "Space") state.keys.jump = false;
  });

  // Touch controls for mobile/tablet
  const touchLeft = document.getElementById("touch-left");
  const touchRight = document.getElementById("touch-right");
  const touchJump = document.getElementById("touch-jump");

  function bindTouchHold(el, keyName) {
    if (!el) return;
    const onDown = (e) => {
      e.preventDefault();
      state.keys[keyName] = true;
    };
    const onUp = (e) => {
      e.preventDefault();
      state.keys[keyName] = false;
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointerleave", onUp);
    el.addEventListener("pointercancel", onUp);
  }

  bindTouchHold(touchLeft, "left");
  bindTouchHold(touchRight, "right");
  bindTouchHold(touchJump, "jump");

  window.addEventListener("resize", configureCanvas);

  configureCanvas();
  updateStrengthUI();
  loadLevel(0);
  hudStatus.textContent = "Ready — press Play to start building.";
  requestAnimationFrame(gameLoop);

  // Smoothly fade out the loading screen once initialized
  const loadingScreen = document.getElementById("loading-screen");
  if (loadingScreen) {
    setTimeout(() => {
      loadingScreen.classList.add("fade-out");
      setTimeout(() => loadingScreen.classList.add("hidden"), 420);
    }, 850);
  }
})();
