import { PHYS } from './config.js';
import { state } from './state.js';
import { emitSparks } from './effects.js';

function computeAlpha(ball) {
  const aGrav = -(PHYS.g / ball.L) * Math.sin(ball.theta);
  const v = ball.omega * ball.L;
  const A = Math.PI * ball.r * ball.r;
  const Fdrag = 0.5 * PHYS.dragCoef * A * v * v;
  const aDrag = -Math.sign(ball.omega) * (Fdrag / (ball.m * ball.L));
  const aPivot = -Math.sign(ball.omega) * PHYS.pivotFriction * PHYS.g / ball.L;
  let aStringDamp = 0;
  if (PHYS.stringK > 0) {
    aStringDamp = -ball.omega * (PHYS.stringK / (ball.m * 5000));
  }
  return aGrav + aDrag + aPivot + aStringDamp;
}

function integrate(ball, dt) {
  const a1 = computeAlpha(ball);
  ball.theta += ball.omega * dt + 0.5 * a1 * dt * dt;
  const a2 = computeAlpha(ball);
  ball.omega += 0.5 * (a1 + a2) * dt;
  ball.alpha = a2;
}

function resolveCollisions() {
  let any = true;
  let iter = 0;
  while (any && iter < 4) {
    any = false;
    for (let i = 0; i < state.balls.length - 1; i++) {
      const b1 = state.balls[i], b2 = state.balls[i + 1];
      const dx = b2.getX() - b1.getX();
      const minD = b1.r + b2.r;
      if (dx < minD) {
        const v1 = b1.getLinearV();
        const v2 = b2.getLinearV();
        const vrel = v2 - v1;
        if (vrel < 0) {
          const m1 = b1.m, m2 = b2.m, e = PHYS.e;
          const tot = m1 + m2;
          const v1n = ((m1 - e * m2) * v1 + (1 + e) * m2 * v2) / tot;
          const v2n = ((m2 - e * m1) * v2 + (1 + e) * m1 * v1) / tot;
          const c1 = Math.cos(b1.theta), c2 = Math.cos(b2.theta);
          if (Math.abs(c1) > 0.01) b1.omega = v1n / (b1.L * c1);
          if (Math.abs(c2) > 0.01) b2.omega = v2n / (b2.L * c2);

          const overlap = minD - dx;
          const sep = overlap * 0.5;
          if (Math.abs(c1) > 0.01) b1.theta -= (sep / b1.L) / c1;
          if (Math.abs(c2) > 0.01) b2.theta += (sep / b2.L) / c2;

          const impactE = 0.5 * (m1 * m2 / tot) * vrel * vrel;
          const inten = Math.min(1, impactE * 50);
          b1.collisionGlow = Math.max(b1.collisionGlow, 0.5 + inten * 0.4);
          b2.collisionGlow = Math.max(b2.collisionGlow, 0.5 + inten * 0.4);
          b1.waveActive = 1; b2.waveActive = 1;

          if (PHYS.showWave) {
            for (let k = i + 1; k < state.balls.length - 1; k++) {
              setTimeout(() => { if (state.balls[k]) state.balls[k].waveActive = 0.7; }, k * 4);
            }
          }

          const cx = (b1.getX() + b2.getX()) * 0.5;
          const cy = (b1.getY() + b2.getY()) * 0.5;
          emitSparks(cx, cy, 0, 12, inten + 0.4);

          state.collisionCount++;
          any = true;
        }
      }
    }
    iter++;
  }
}

function applyScenario(name) {
  state.balls.forEach(b => { b.setMassScale(1); b.setLengthScale(1); });
  switch (name) {
    case 'heavy_first':
      state.balls[0].setMassScale(2);
      break;
    case 'heavy_last':
      state.balls[state.balls.length - 1].setMassScale(2);
      break;
    case 'light_middle':
      state.balls[2].setMassScale(0.5);
      break;
    case 'uneven_strings':
      state.balls[0].setLengthScale(0.85);
      state.balls[1].setLengthScale(0.93);
      state.balls[2].setLengthScale(1.0);
      state.balls[3].setLengthScale(0.93);
      state.balls[4].setLengthScale(0.85);
      break;
    case 'both_sides':
      break;
  }
  state.balls.forEach(b => b.updatePosition());
}

function releaseBalls() {
  resetSimulation();
  applyScenario(PHYS.scenario);
  if (PHYS.scenario === 'both_sides') {
    const n = Math.min(PHYS.liftCount, Math.floor(state.balls.length / 2));
    for (let i = 0; i < n; i++) {
      state.balls[i].theta = -PHYS.liftAngle;
      state.balls[state.balls.length - 1 - i].theta = PHYS.liftAngle;
    }
  } else {
    for (let i = 0; i < PHYS.liftCount && i < state.balls.length; i++) {
      state.balls[i].theta = -PHYS.liftAngle;
    }
  }
  state.isReleased = true;
  state.initialEnergy = 0;
  state.balls.forEach(b => { state.initialEnergy += b.getKE() + b.getPE(); });
  state.energyHistory.length = 0;
  state.peakTension = 0;
}

function resetSimulation() {
  state.balls.forEach(b => {
    b.theta = 0; b.omega = 0; b.alpha = 0;
    b.trailPositions = []; b.collisionGlow = 0; b.waveActive = 0;
    b.updatePosition();
  });
  state.simTime = 0;
  state.collisionCount = 0;
  state.initialEnergy = 0;
  state.isReleased = false;
  state.energyHistory.length = 0;
  state.peakTension = 0;
}

export { computeAlpha, integrate, resolveCollisions, applyScenario, releaseBalls, resetSimulation };
