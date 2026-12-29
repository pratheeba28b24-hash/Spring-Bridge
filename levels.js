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
  ];

  function getLevel(index) {
    return LEVELS[index] || LEVELS[0];
  }

  global.SpringBridgeLevels = {
    all: LEVELS,
    getLevel,
  };
})(window);
