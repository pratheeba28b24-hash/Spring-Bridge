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
      leftPlatform: { x: 0, y: 340, width: 220, height: 200 },
      rightPlatform: { x: 740, y: 340, width: 220, height: 200 },
      platforms: [
        { x: 0, y: 340, width: 220, height: 200 },
        { x: 740, y: 340, width: 220, height: 200 },
      ],
      obstacles: [
        { x: 775, y: 304, width: 32, height: 36, type: "crate" },
      ],
      anchors: [
        { x: 220, y: 340 },
        { x: 740, y: 340 },
      ],
    },
    {
      id: 2,
      name: "Wide Canyon",
      width: 960,
      height: 540,
      waterLevel: 482,
      leftPlatform: { x: 0, y: 330, width: 170, height: 210 },
      rightPlatform: { x: 790, y: 330, width: 170, height: 210 },
      platforms: [
        { x: 0, y: 330, width: 170, height: 210 },
        { x: 790, y: 330, width: 170, height: 210 },
      ],
      obstacles: [
        { x: 820, y: 312, width: 42, height: 18, type: "spikes" },
      ],
      anchors: [
        { x: 170, y: 330 },
        { x: 790, y: 330 },
      ],
    },
    {
      id: 3,
      name: "Twin Pillars",
      width: 960,
      height: 540,
      waterLevel: 472,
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
