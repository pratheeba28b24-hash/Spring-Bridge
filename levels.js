/**
 * Spring Bridge - Levels Module
 * Holds level definitions for anchors, platforms, and goals.
 */
(function (global) {
  "use strict";

  const LEVELS = [
    {
      id: 1,
      name: "Meadow Crossing",
      width: 960,
      height: 540,
      waterLevel: 468,
      timeLimit: 60,
      springLimit: null, // unlimited for tutorial practice
      leftPlatform: { x: 0, y: 350, width: 320, height: 190 },
      rightPlatform: { x: 520, y: 350, width: 440, height: 190 },
      platforms: [
        { x: 0, y: 350, width: 320, height: 190 },
        { x: 520, y: 350, width: 440, height: 190, isDestination: true },
      ],
      obstacles: [],
      anchors: [
        { x: 320, y: 350 },
        { x: 520, y: 350 },
      ],
    },
    {
      id: 2,
      name: "Wide Canyon",
      width: 960,
      height: 540,
      waterLevel: 486,
      timeLimit: 45,
      springLimit: 4,
      leftPlatform: { x: 0, y: 340, width: 170, height: 200 },
      rightPlatform: { x: 790, y: 320, width: 170, height: 220, isDestination: true },
      platforms: [
        { x: 0, y: 340, width: 170, height: 200 },
        { x: 430, y: 375, width: 100, height: 165 },
        { x: 790, y: 320, width: 170, height: 220, isDestination: true },
      ],
      obstacles: [
        { x: 459, y: 357, width: 42, height: 18, type: "spikes" },
        { x: 260, y: 265, width: 34, height: 34, type: "mover", axis: "y", range: 70, speed: 2.2, phase: 0 },
        { x: 640, y: 245, width: 38, height: 38, type: "mover", axis: "x", range: 60, speed: 1.9, phase: 1.4 },
        { x: 825, y: 302, width: 36, height: 18, type: "spikes" },
      ],
      anchors: [
        { x: 170, y: 340 },
        { x: 480, y: 375 },
        { x: 790, y: 320 },
      ],
    },
    {
      id: 3,
      name: "Sky Islands",
      width: 960,
      height: 540,
      waterLevel: 492,
      timeLimit: 60,
      springLimit: 5,
      leftPlatform: { x: 0, y: 360, width: 130, height: 180 },
      rightPlatform: { x: 830, y: 260, width: 130, height: 280, isDestination: true },
      platforms: [
        { x: 0, y: 360, width: 130, height: 180 },
        { x: 245, y: 300, width: 78, height: 26, floating: true, moving: { axis: "y", range: 48, speed: 1.6, phase: 0 } },
        { x: 430, y: 245, width: 72, height: 26, floating: true },
        { x: 585, y: 315, width: 84, height: 26, floating: true, moving: { axis: "x", range: 52, speed: 1.5, phase: 1.1 } },
        { x: 830, y: 260, width: 130, height: 280, isDestination: true },
      ],
      obstacles: [
        { x: 448, y: 227, width: 36, height: 18, type: "spikes" },
      ],
      anchors: [
        { x: 130, y: 360 },
        { x: 466, y: 245 },
        { x: 830, y: 260 },
      ],
    },
    {
      id: 4,
      name: "Clockwork Gauntlet",
      width: 960,
      height: 540,
      waterLevel: 496,
      timeLimit: 70,
      springLimit: 6,
      leftPlatform: { x: 0, y: 370, width: 120, height: 170 },
      rightPlatform: { x: 840, y: 250, width: 120, height: 290, isDestination: true },
      platforms: [
        { x: 0, y: 370, width: 120, height: 170 },
        { x: 185, y: 340, width: 135, height: 24, floating: true },
        // Narrow passage ceiling & floor deck
        { x: 370, y: 185, width: 150, height: 24, floating: true },
        { x: 370, y: 315, width: 160, height: 24, floating: true },
        // Upper stepping island
        { x: 585, y: 285, width: 95, height: 24, floating: true, moving: { axis: "y", range: 45, speed: 1.8, phase: 0.6 } },
        // Final elevated destination
        { x: 840, y: 250, width: 120, height: 290, isDestination: true },
      ],
      obstacles: [
        // Timed dangerous floor sections (spikes that toggle on/off)
        { x: 225, y: 322, width: 42, height: 18, type: "spikes", cycle: 3.0, phase: 0 },
        { x: 430, y: 297, width: 38, height: 18, type: "spikes", cycle: 2.8, phase: 1.4 },
        // Rotating obstacle (spinner)
        { x: 342, y: 245, width: 20, height: 20, type: "spinner", radius: 46, speed: 2.3, angle: 0 },
        // Moving barrier gate
        { x: 745, y: 230, width: 22, height: 86, type: "mover", axis: "y", range: 65, speed: 2.1, phase: 1.2 },
      ],
      checkpoints: [
        { x: 498, y: 315 },
      ],
      anchors: [
        { x: 120, y: 370 },
        { x: 450, y: 315 },
        { x: 840, y: 250 },
      ],
    },
    {
      id: 5,
      name: "Sky Citadel",
      width: 960,
      height: 540,
      waterLevel: 502,
      timeLimit: 85,
      springLimit: 7,
      leftPlatform: { x: 0, y: 380, width: 105, height: 160 },
      rightPlatform: { x: 850, y: 215, width: 110, height: 325, isDestination: true },
      platforms: [
        { x: 0, y: 380, width: 105, height: 160 },
        { x: 205, y: 325, width: 70, height: 22, floating: true, moving: { axis: "y", range: 52, speed: 2.0, phase: 0 } },
        { x: 370, y: 270, width: 88, height: 22, floating: true },
        { x: 545, y: 335, width: 74, height: 22, floating: true, moving: { axis: "x", range: 48, speed: 1.9, phase: 0.9 } },
        { x: 700, y: 255, width: 68, height: 22, floating: true },
        { x: 850, y: 215, width: 110, height: 325, isDestination: true },
      ],
      obstacles: [
        // Rotating spinner over first major gap
        { x: 322, y: 250, width: 20, height: 20, type: "spinner", radius: 44, speed: 2.6, angle: 0.4 },
        // Timed spikes on the middle deck
        { x: 392, y: 252, width: 38, height: 18, type: "spikes", cycle: 2.6, phase: 0 },
        // Orbital moving hazard between middle & right
        { x: 500, y: 225, width: 30, height: 30, type: "mover", axis: "xy", range: 42, speed: 2.3, phase: 0.5 },
        // Vertical moving barrier guarding the final destination
        { x: 795, y: 215, width: 20, height: 74, type: "mover", axis: "y", range: 60, speed: 2.4, phase: 1.8 },
      ],
      checkpoints: [
        { x: 438, y: 270 },
      ],
      gravityZones: [
        { x: 115, y: 40, width: 205, height: 460, scale: 0.55, label: "▲ LOW G" },
        { x: 525, y: 40, width: 170, height: 460, scale: 1.35, label: "▼ HIGH G" },
      ],
      anchors: [
        { x: 105, y: 380 },
        { x: 414, y: 270 },
        { x: 850, y: 215 },
      ],
    },
  ];

  function getLevel(index) {
    return LEVELS[index] || LEVELS[0];
  }

  global.SpringBridgeLevels = {
    all: LEVELS,
    getLevel,
  };
})(window);
