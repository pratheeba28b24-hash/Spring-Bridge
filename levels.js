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
      name: "Twin Pillars",
      width: 960,
      height: 540,
      waterLevel: 472,
      timeLimit: 55,
      springLimit: 5,
      leftPlatform: { x: 0, y: 320, width: 160, height: 220 },
      rightPlatform: { x: 800, y: 350, width: 160, height: 190 },
      platforms: [
        { x: 0, y: 320, width: 160, height: 220 },
        { x: 455, y: 390, width: 50, height: 150 },
        { x: 800, y: 350, width: 160, height: 190 },
      ],
      obstacles: [
        { x: 464, y: 358, width: 32, height: 32, type: "crate" },
        { x: 830, y: 332, width: 42, height: 18, type: "spikes" },
      ],
      anchors: [
        { x: 160, y: 320 },
        { x: 480, y: 390 },
        { x: 800, y: 350 },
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
