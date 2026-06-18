import { PHYS } from './config.js';
import { state } from './state.js';

const $ = id => document.getElementById(id);
const energyCanvas = $('energyCanvas');
const ectx = energyCanvas.getContext('2d');

function drawEnergyChart() {
  const w = energyCanvas.width, h = energyCanvas.height;
  ectx.clearRect(0, 0, w, h);
  ectx.strokeStyle = 'rgba(108,185,255,0.1)';
  ectx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ectx.beginPath();
    ectx.moveTo(0, h * i / 4); ectx.lineTo(w, h * i / 4); ectx.stroke();
  }
  if (state.energyHistory.length < 2 || state.initialEnergy === 0) return;
  const maxE = state.initialEnergy * 1.05;
  const plot = (key, color) => {
    ectx.strokeStyle = color;
    ectx.lineWidth = 1.5;
    ectx.beginPath();
    state.energyHistory.forEach((p, i) => {
      const x = (i / (state.MAX_HISTORY - 1)) * w;
      const y = h - (p[key] / maxE) * h;
      if (i === 0) ectx.moveTo(x, y); else ectx.lineTo(x, y);
    });
    ectx.stroke();
  };
  plot('ke', '#ff8855');
  plot('pe', '#55aaff');
  plot('total', '#ffdd55');
}

export function updateStats() {
  let p = 0, ke = 0, pe = 0, tMax = 0;
  state.balls.forEach(b => {
    p += b.m * b.getLinearV();
    ke += b.getKE();
    pe += b.getPE();
    if (b.tension > tMax) tMax = b.tension;
  });
  if (tMax > state.peakTension) state.peakTension = tMax;
  const E = ke + pe;
  const lost = state.initialEnergy > 0 ? (1 - E / state.initialEnergy) * 100 : 0;
  const period = 2 * Math.PI * Math.sqrt(PHYS.L / PHYS.g);

  $('momentum').textContent = p.toFixed(4) + ' kg·m/s';
  $('ke').textContent = ke.toFixed(4) + ' J';
  $('pe').textContent = pe.toFixed(4) + ' J';
  $('total').textContent = E.toFixed(4) + ' J';
  $('lost').textContent = lost.toFixed(1) + '%';
  $('tension').textContent = state.peakTension.toFixed(2) + ' N';
  $('collisions').textContent = state.collisionCount;
  $('time').textContent = state.simTime.toFixed(2) + ' s';
  $('period').textContent = period.toFixed(3) + ' s';

  if (state.isReleased && !PHYS.paused) {
    state.energyHistory.push({ ke, pe, total: E });
    if (state.energyHistory.length > state.MAX_HISTORY) state.energyHistory.shift();
  }
  drawEnergyChart();
}
