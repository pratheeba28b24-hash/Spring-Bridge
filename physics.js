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

    resolveCollisions(nodes, platforms, bounds, radius = 6) {
      const bounce = 0.25;
      const friction = 0.85;

      for (const node of nodes) {
        if (node.pinned) continue;

        // World boundary collisions
        if (node.x - radius < 0) {
          const vx = node.x - node.oldX;
          node.x = radius;
          node.oldX = node.x + vx * bounce;
        } else if (node.x + radius > bounds.width) {
          const vx = node.x - node.oldX;
          node.x = bounds.width - radius;
          node.oldX = node.x + vx * bounce;
        }

        if (node.y - radius < 0) {
          const vy = node.y - node.oldY;
          node.y = radius;
          node.oldY = node.y + vy * bounce;
        } else if (node.y + radius > bounds.height) {
          const vy = node.y - node.oldY;
          node.y = bounds.height - radius;
          node.oldY = node.y + vy * bounce;
        }

        // Platform AABB collisions
        for (const plat of platforms) {
          const closestX = Math.max(plat.x, Math.min(node.x, plat.x + plat.width));
          const closestY = Math.max(plat.y, Math.min(node.y, plat.y + plat.height));
          const dx = node.x - closestX;
          const dy = node.y - closestY;
          const distSq = dx * dx + dy * dy;

          if (distSq >= radius * radius) continue;

          const overlapLeft = node.x + radius - plat.x;
          const overlapRight = plat.x + plat.width - (node.x - radius);
          const overlapTop = node.y + radius - plat.y;
          const overlapBottom = plat.y + plat.height - (node.y - radius);
          const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);

          if (minOverlap === overlapTop) {
            const vx = node.x - node.oldX;
            const vy = node.y - node.oldY;
            node.y = plat.y - radius;
            node.oldY = node.y + vy * bounce;
            node.oldX = node.x - vx * friction;
          } else if (minOverlap === overlapBottom) {
            const vy = node.y - node.oldY;
            node.y = plat.y + plat.height + radius;
            node.oldY = node.y + vy * bounce;
          } else if (minOverlap === overlapLeft) {
            const vx = node.x - node.oldX;
            node.x = plat.x - radius;
            node.oldX = node.x + vx * bounce;
          } else {
            const vx = node.x - node.oldX;
            node.x = plat.x + plat.width + radius;
            node.oldX = node.x + vx * bounce;
          }
        }
      }
    },

    step(nodes, springs, dt, iterations = 4, environment = null) {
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

      // Spring constraint relaxation & collision resolution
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

        if (environment) {
          this.resolveCollisions(nodes, environment.platforms, environment.bounds);
        }
      }
    },
  };

  global.SpringBridgePhysics = Physics;
})(window);
