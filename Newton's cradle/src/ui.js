import { PHYS } from './config.js';
import { state } from './state.js';
import { releaseBalls, resetSimulation, applyScenario } from './physics.js';
import { bloom, renderer } from './core.js';

const $ = id => document.getElementById(id);

function bindSlider(id, valId, fmt, cb) {
  const s = $(id), v = $(valId);
  s.addEventListener('input', () => {
    const x = parseFloat(s.value);
    v.textContent = fmt(x);
    cb(x);
  });
}

export function setupUI() {
  bindSlider('angle', 'angleVal', v => v + '°', v => PHYS.liftAngle = v * Math.PI / 180);
  bindSlider('restitution', 'restitutionVal', v => v.toFixed(2), v => PHYS.e = v);
  bindSlider('mass', 'massVal', v => v.toFixed(2), v => { PHYS.m = v; state.balls.forEach(b => b.setMassScale(b.massScale)); });
  bindSlider('length', 'lengthVal', v => v.toFixed(2), v => { PHYS.L = v; state.balls.forEach(b => { b.L = v * b.lengthScale; b.updatePosition(); }); });
  bindSlider('gravity', 'gravityVal', v => v.toFixed(2), v => PHYS.g = v);
  bindSlider('drag', 'dragVal', v => v.toFixed(2), v => PHYS.dragCoef = v);
  bindSlider('stringK', 'stringKVal', v => v == 0 ? '∞' : v.toFixed(0), v => PHYS.stringK = v);

  document.querySelectorAll('.ball-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.ball-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      PHYS.liftCount = parseInt(btn.dataset.n);
      $('liftCountVal').textContent = PHYS.liftCount;
    });
  });

  $('scenario').addEventListener('change', e => {
    PHYS.scenario = e.target.value;
    $('scenarioVal').textContent = e.target.options[e.target.selectedIndex].text.split('—')[0].trim();
    resetSimulation();
    applyScenario(PHYS.scenario);
  });

  $('showTrails').addEventListener('change', e => PHYS.showTrails = e.target.checked);
  $('showForces').addEventListener('change', e => PHYS.showForces = e.target.checked);
  $('showWave').addEventListener('change', e => PHYS.showWave = e.target.checked);
  $('showSparks').addEventListener('change', e => PHYS.showSparks = e.target.checked);
  $('cinematic').addEventListener('change', e => {
    PHYS.cinematic = e.target.checked;
    bloom.strength = e.target.checked ? 0.55 : 0;
    renderer.toneMappingExposure = e.target.checked ? 1.15 : 1.0;
  });

  $('releaseBtn').addEventListener('click', releaseBalls);
  $('resetBtn').addEventListener('click', () => { resetSimulation(); applyScenario(PHYS.scenario); });
  $('pauseBtn').addEventListener('click', e => {
    PHYS.paused = !PHYS.paused;
    e.target.textContent = PHYS.paused ? '▶ متابعة' : '⏸ إيقاف مؤقت';
  });
  $('slowmoBtn').addEventListener('click', e => {
    PHYS.slowmo = !PHYS.slowmo;
    e.target.textContent = PHYS.slowmo ? '🚀 سرعة طبيعية' : '🐢 حركة بطيئة';
  });

  window.addEventListener('keydown', e => {
    if (e.code === 'Space') { e.preventDefault(); releaseBalls(); }
  });
}
