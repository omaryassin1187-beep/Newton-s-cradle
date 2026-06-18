import * as THREE from 'three';
import { PHYS } from './config.js';
import { state } from './state.js';
import { controls, composer, accentLight } from './core.js';
import { integrate, resolveCollisions } from './physics.js';
import { updateSparks } from './effects.js';
import { updateStats } from './stats.js';

const clock = new THREE.Clock();
const SUBSTEPS = 12;

export function startAnimation() {
  function animate() {
    requestAnimationFrame(animate);
    let realDt = Math.min(clock.getDelta(), 0.05);
    if (PHYS.slowmo) realDt *= 0.18;

    if (!PHYS.paused && state.isReleased) {
      const dt = realDt / SUBSTEPS;
      for (let s = 0; s < SUBSTEPS; s++) {
        state.balls.forEach(b => integrate(b, dt));
        resolveCollisions();
        state.simTime += dt;
      }
    }

    state.balls.forEach(b => b.updatePosition());
    updateSparks(realDt);
    updateStats();

    const t = clock.getElapsedTime();
    accentLight.position.x = Math.sin(t * 0.25) * 0.45;
    accentLight.position.z = Math.cos(t * 0.25) * 0.45 + 0.15;

    controls.update();
    composer.render();
  }
  animate();
}
