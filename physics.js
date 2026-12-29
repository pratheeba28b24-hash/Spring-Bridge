/**
 * Spring Bridge - Physics Module
 * Provides basic spring-mass node/beam structures and simulation step.
 */
(function (global) {
  "use strict";

  const Physics = {
    gravity: 9.81 * 60, // pixels/s^2
    damping: 0.99,
    airDrag: 0.992,
    defaultRestitution: 0.22,

    /**
     * Calculates spring launch velocity using Hooke's law (F = -k * x)
     * combined with incoming velocity restitution.
     */
    calculateSpringLaunch(stiffnessK, compressionPx, mass = 1, incomingVy = 0) {
      const springForce = stiffnessK * Math.max(0, compressionPx);
      // Convert energy/force into an upward launch speed, preserving a portion of impact speed
      const baseSpeed = Math.sqrt((2 * springForce) / Math.max(0.1, mass)) * 3.1;
      const reboundBonus = Math.min(220, Math.max(0, incomingVy) * 0.35);
      return -(baseSpeed + reboundBonus);
    },

    /**
     * Applies horizontal acceleration, air drag/friction, and gravity to a dynamic body.
     */
    applyBodyForces(body, dt, inputDir = 0, options = {}) {
      const accel = options.accel ?? (body.grounded ? 1800 : 1050);
      const friction = options.friction ?? (body.grounded ? 1450 : 160);
      const maxSpeed = options.maxSpeed ?? 250;

      if (inputDir !== 0) {
        body.vx += inputDir * accel * dt;
        body.vx = Math.max(-maxSpeed, Math.min(maxSpeed, body.vx));
      } else {
        const decel = friction * dt;
        if (Math.abs(body.vx) <= decel) body.vx = 0;
        else body.vx -= Math.sign(body.vx) * decel;
      }

      if (!body.grounded) {
        body.vx *= this.airDrag;
      }

      // Vertical acceleration due to gravity
      body.vy += this.gravity * dt;
    },

    /**
     * Keeps a rectangular body strictly inside the arena boundaries.
     */
    clampToArena(body, bounds) {
      if (body.x < 0) {
        body.x = 0;
        body.vx = Math.abs(body.vx) * 0.2;
      } else if (body.x + body.width > bounds.width) {
        body.x = bounds.width - body.width;
        body.vx = -Math.abs(body.vx) * 0.2;
      }

      if (body.y < 0) {
        body.y = 0;
        if (body.vy < 0) body.vy = -body.vy * 0.35;
      }
    },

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
