/**
 * Spring Bridge - Physics Module
 * Provides basic spring-mass node/beam structures and simulation step.
 */
(function (global) {
  "use strict";

  const Physics = {
    gravity: 9.81 * 60, // pixels/s^2
    damping: 0.99,

    createNode(x, y, pinned = false) {
      return {
        x,
        y,
        oldX: x,
        oldY: y,
        pinned,
      };
    },

    createSpring(nodeA, nodeB, stiffness = 0.8) {
      const dx = nodeB.x - nodeA.x;
      const dy = nodeB.y - nodeA.y;
      return {
        a: nodeA,
        b: nodeB,
        restLength: Math.hypot(dx, dy),
        stiffness,
      };
    },

    step(nodes, springs, dt, iterations = 4) {
      const dtSq = dt * dt;

      // Verlet integration
      for (const node of nodes) {
        if (node.pinned) continue;
        const vx = (node.x - node.oldX) * this.damping;
        const vy = (node.y - node.oldY) * this.damping;
        node.oldX = node.x;
        node.oldY = node.y;
        node.x += vx;
        node.y += vy + this.gravity * dtSq;
      }

      // Spring constraint relaxation
      for (let i = 0; i < iterations; i++) {
        for (const spring of springs) {
          const dx = spring.b.x - spring.a.x;
          const dy = spring.b.y - spring.a.y;
          const dist = Math.hypot(dx, dy) || 0.0001;
          const diff = ((dist - spring.restLength) / dist) * spring.stiffness;

          const offsetX = dx * diff * 0.5;
          const offsetY = dy * diff * 0.5;

          if (!spring.a.pinned) {
            spring.a.x += offsetX;
            spring.a.y += offsetY;
          }
          if (!spring.b.pinned) {
            spring.b.x -= offsetX;
            spring.b.y -= offsetY;
          }
        }
      }
    },
  };

  global.SpringBridgePhysics = Physics;
})(window);
