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
  const btnReset = document.getElementById("btn-reset");
  const btnToggleSim = document.getElementById("btn-toggle-sim");

  const state = {
    levelIndex: 0,
    simulating: false,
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
    renderGrid();
    renderLevel();
  }

  function gameLoop(timestamp) {
    if (!state.lastTime) state.lastTime = timestamp;
    const dt = Math.min((timestamp - state.lastTime) / 1000, 0.033);
    state.lastTime = timestamp;

    update(dt);
    render();
    requestAnimationFrame(gameLoop);
  }

  btnReset.addEventListener("click", () => loadLevel(state.levelIndex));
  btnToggleSim.addEventListener("click", () => {
    state.simulating = !state.simulating;
    btnToggleSim.textContent = state.simulating ? "Pause" : "Simulate";
    hudStatus.textContent = state.simulating
      ? "Simulation running..."
      : "Simulation paused.";
  });

  window.addEventListener("resize", configureCanvas);

  configureCanvas();
  loadLevel(0);
  requestAnimationFrame(gameLoop);
})();
