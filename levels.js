/**
 * Spring Bridge - Levels Module
 * Holds level definitions for anchors, platforms, and goals.
 */
(function (global) {
  "use strict";

  const LEVELS = [
    {
      id: 1,
      name: "Simple Gap",
      width: 960,
      height: 540,
      leftPlatform: { x: 0, y: 340, width: 220, height: 200 },
      rightPlatform: { x: 740, y: 340, width: 220, height: 200 },
      anchors: [
        { x: 220, y: 340 },
        { x: 740, y: 340 },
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
