import * as THREE from 'three';
import { PHYS } from './config.js';
import { scene } from './core.js';

const SPARK_MAX = 200;
const sparkGeo = new THREE.BufferGeometry();
const sparkPos = new Float32Array(SPARK_MAX * 3);
const sparkVel = new Float32Array(SPARK_MAX * 3);
const sparkLife = new Float32Array(SPARK_MAX);
sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
const sparkMat = new THREE.PointsMaterial({
  size: 0.006, color: 0xffcc66, transparent: true, opacity: 1,
  blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, sizeAttenuation: true,
});
const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
scene.add(sparkPoints);
let sparkHead = 0;

export function emitSparks(x, y, z, n = 18, intensity = 1) {
  if (!PHYS.showSparks) return;
  for (let i = 0; i < n; i++) {
    const k = sparkHead;
    sparkPos[k * 3] = x;
    sparkPos[k * 3 + 1] = y;
    sparkPos[k * 3 + 2] = z;
    const ang = Math.random() * Math.PI * 2;
    const ele = (Math.random() - 0.5) * Math.PI * 0.4;
    const sp = (0.15 + Math.random() * 0.3) * intensity;
    sparkVel[k * 3] = Math.cos(ang) * Math.cos(ele) * sp;
    sparkVel[k * 3 + 1] = Math.sin(ele) * sp + 0.05;
    sparkVel[k * 3 + 2] = Math.sin(ang) * Math.cos(ele) * sp;
    sparkLife[k] = 1.0;
    sparkHead = (sparkHead + 1) % SPARK_MAX;
  }
}

export function updateSparks(dt) {
  for (let i = 0; i < SPARK_MAX; i++) {
    if (sparkLife[i] <= 0) {
      sparkPos[i * 3 + 1] = -100;
      continue;
    }
    sparkVel[i * 3 + 1] -= 1.5 * dt;
    sparkPos[i * 3] += sparkVel[i * 3] * dt;
    sparkPos[i * 3 + 1] += sparkVel[i * 3 + 1] * dt;
    sparkPos[i * 3 + 2] += sparkVel[i * 3 + 2] * dt;
    sparkLife[i] -= dt * 2.5;
  }
  sparkGeo.attributes.position.needsUpdate = true;
}
