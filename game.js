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
    level: null,
    nodes: [],
    springs: [],
  };

  function configureCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = LOGICAL_WIDTH * dpr;
    canvas.height = LOGICAL_HEIGHT * dpr;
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
    if (!state.simulating) return;
    window.SpringBridgePhysics.step(state.nodes, state.springs, dt);
  }

  function renderBackground() {
    const grad = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
    grad.addColorStop(0, "#16213e");
    grad.addColorStop(1, "#0f172a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  }

  function renderGrid() {
    ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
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

  function renderLevel() {
    const { leftPlatform, rightPlatform } = state.level;
    ctx.fillStyle = "#334155";
    ctx.fillRect(leftPlatform.x, leftPlatform.y, leftPlatform.width, leftPlatform.height);
    ctx.fillRect(rightPlatform.x, rightPlatform.y, rightPlatform.width, rightPlatform.height);

    ctx.fillStyle = "#475569";
    ctx.fillRect(leftPlatform.x, leftPlatform.y, leftPlatform.width, 8);
    ctx.fillRect(rightPlatform.x, rightPlatform.y, rightPlatform.width, 8);

    // Draw springs
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 3;
    for (const spring of state.springs) {
      ctx.beginPath();
      ctx.moveTo(spring.a.x, spring.a.y);
      ctx.lineTo(spring.b.x, spring.b.y);
      ctx.stroke();
    }

    // Draw nodes
    for (const node of state.nodes) {
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.pinned ? 7 : 5, 0, Math.PI * 2);
      ctx.fillStyle = node.pinned ? "#f59e0b" : "#e2e8f0";
      ctx.fill();
      ctx.lineWidth = 2;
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
