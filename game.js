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
  const hudStatus = document.getElementById("hud-status");
  const btnMenu = document.getElementById("btn-menu");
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
  };

  // Precomputed clouds for consistent smooth motion
  const clouds = [
    { x: 110, y: 78, scale: 1.0, speed: 12 },
    { x: 390, y: 58, scale: 0.85, speed: 8 },
    { x: 670, y: 92, scale: 1.15, speed: 15 },
    { x: 880, y: 64, scale: 0.72, speed: 10 },
  ];

  function configureCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(LOGICAL_WIDTH * dpr);
    canvas.height = Math.round(LOGICAL_HEIGHT * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function loadLevel(index) {
    state.levelIndex = index;
    state.level = window.SpringBridgeLevels.getLevel(index);
    state.simulating = false;
    state.nodes = state.level.anchors.map((a) =>
      window.SpringBridgePhysics.createNode(a.x, a.y, true)
    );
    state.springs = [];

    hudLevel.textContent = String(state.level.id);
    btnToggleSim.textContent = "Simulate";
    hudStatus.textContent = `Level ${state.level.id}: ${state.level.name} — ready.`;
  }

  function update(dt) {
    state.elapsed += dt;

    // Drift clouds gently across the sky
    for (const c of clouds) {
      c.x += c.speed * dt;
      if (c.x - 90 * c.scale > LOGICAL_WIDTH) {
        c.x = -90 * c.scale;
      }
    }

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

    // Crisp outline for clear collision edge readability
    ctx.strokeStyle = "rgba(15, 23, 42, 0.45)";
    ctx.lineWidth = 2;
    ctx.strokeRect(p.x, p.y, p.width, p.height);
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

  function render() {
    renderBackground();
    if (state.showGrid) renderGrid();
    renderLevel();
  }

  function closeAllModals() {
    modalInstructions.classList.add("hidden");
    modalLevels.classList.add("hidden");
    modalSettings.classList.add("hidden");
  }

  function openModal(modal) {
    closeAllModals();
    modal.classList.remove("hidden");
  }

  function showLanding() {
    state.simulating = false;
    btnToggleSim.textContent = "Simulate";
    closeAllModals();
    landingScreen.classList.remove("hidden", "fade-out");
    hudStatus.textContent = "Ready — press Play to start building.";
  }

  function startGame(index = state.levelIndex) {
    closeAllModals();
    loadLevel(index);
    landingScreen.classList.add("fade-out");
    setTimeout(() => {
      landingScreen.classList.add("hidden");
    }, 350);
  }

  function populateLevelGrid() {
    levelGrid.innerHTML = "";
    window.SpringBridgeLevels.all.forEach((lvl, idx) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "level-card";
      card.innerHTML = `<span class="lvl-num">Level ${lvl.id}</span><span class="lvl-name">${lvl.name}</span>`;
      card.addEventListener("click", () => startGame(idx));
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
  btnMenu.addEventListener("click", showLanding);
  btnReset.addEventListener("click", () => loadLevel(state.levelIndex));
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

  // Settings listeners
  settingGrid.addEventListener("change", () => {
    state.showGrid = settingGrid.checked;
  });
  settingSound.addEventListener("change", () => {
    state.soundEnabled = settingSound.checked;
  });
  settingGravity.addEventListener("change", () => {
    const scale = parseFloat(settingGravity.value) || 1;
    window.SpringBridgePhysics.gravity = 9.81 * 60 * scale;
  });

  window.addEventListener("resize", configureCanvas);

  configureCanvas();
  loadLevel(0);
  hudStatus.textContent = "Ready — press Play to start building.";
  requestAnimationFrame(gameLoop);
})();
