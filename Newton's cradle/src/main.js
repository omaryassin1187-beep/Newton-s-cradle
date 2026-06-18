import { PHYS } from './config.js';
import { state } from './state.js';
import { Ball } from './Ball.js';
import { setupUI } from './ui.js';
import { applyScenario, releaseBalls } from './physics.js';
import { startAnimation } from './animation.js';

for (let i = 0; i < PHYS.nballs; i++) {
  state.balls.push(new Ball(i));
}

setupUI();

applyScenario('standard');
setTimeout(() => releaseBalls(), 900);
startAnimation();
