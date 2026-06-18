import * as THREE from 'three';
import { PHYS } from './config.js';
import { scene, PIVOTY, spacing, frameDepth } from './core.js';

function makeArrow(color) {
  const g = new THREE.Group();
  const shaftGeo = new THREE.CylinderGeometry(0.0015, 0.0015, 1, 8);
  const headGeo = new THREE.ConeGeometry(0.004, 0.012, 12);
  const mat = new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const shaft = new THREE.Mesh(shaftGeo, mat);
  const head = new THREE.Mesh(headGeo, mat);
  shaft.position.y = 0.5;
  head.position.y = 1.0;
  g.add(shaft, head);
  g.visible = false;
  return { group: g, mat, setLength(len) {
    shaft.scale.y = Math.max(0.001, len);
    shaft.position.y = len / 2;
    head.position.y = len + 0.006;
  } };
}

const ballMatBase = new THREE.MeshPhysicalMaterial({
  color: 0xdde2ea,
  roughness: 0.08,
  metalness: 1.0,
  clearcoat: 0.7,
  clearcoatRoughness: 0.04,
  envMapIntensity: 1.5,
});

export class Ball {
  constructor(index) {
    this.index = index;
    this.theta = 0;
    this.omega = 0;
    this.alpha = 0;
    this.m = PHYS.m;
    this.L = PHYS.L;
    this.r = PHYS.r;
    this.massScale = 1.0;
    this.lengthScale = 1.0;
    this.pivotX = (index - (PHYS.nballs - 1) / 2) * spacing;
    this.pivotY = PIVOTY;
    this.pivotZ = 0;
    this.tension = 0;
    this.waveActive = 0;

    this.material = ballMatBase.clone();
    const geo = new THREE.SphereGeometry(this.r, 64, 64);
    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    scene.add(this.mesh);

    const waveGeo = new THREE.SphereGeometry(this.r * 1.04, 32, 32);
    this.waveMat = new THREE.MeshBasicMaterial({
      color: 0xffaa44,
      transparent: true,
      opacity: 0,
      side: THREE.BackSide,
      toneMapped: false,
    });
    this.waveMesh = new THREE.Mesh(waveGeo, this.waveMat);
    scene.add(this.waveMesh);

    const stringMat = new THREE.LineBasicMaterial({
      color: 0xc8d2e0, transparent: true, opacity: 0.75
    });
    this.stringGeo1 = new THREE.BufferGeometry();
    this.stringGeo2 = new THREE.BufferGeometry();
    this.string1 = new THREE.Line(this.stringGeo1, stringMat);
    this.string2 = new THREE.Line(this.stringGeo2, stringMat);
    scene.add(this.string1, this.string2);

    this.trailPositions = [];
    this.trailGeo = new THREE.BufferGeometry();
    this.trailMat = new THREE.LineBasicMaterial({
      color: 0x6cb9ff, transparent: true, opacity: 0.45, toneMapped: false,
    });
    this.trail = new THREE.Line(this.trailGeo, this.trailMat);
    this.trail.visible = false;
    scene.add(this.trail);

    this.weightArrow = makeArrow(0xff5577);
    this.tensionArrow = makeArrow(0x55ddff);
    this.tangArrow = makeArrow(0xffdd55);
    scene.add(this.weightArrow.group);
    scene.add(this.tensionArrow.group);
    scene.add(this.tangArrow.group);

    this.collisionGlow = 0;
  }

  setMassScale(s) {
    this.massScale = s;
    this.m = PHYS.m * s;
    const newR = PHYS.r * Math.cbrt(s);
    this.r = newR;
    this.mesh.geometry.dispose();
    this.mesh.geometry = new THREE.SphereGeometry(newR, 64, 64);
    this.waveMesh.geometry.dispose();
    this.waveMesh.geometry = new THREE.SphereGeometry(newR * 1.04, 32, 32);
    if (s > 1) this.material.color.setHex(0xc8b890);
    else if (s < 1) this.material.color.setHex(0xa0c8e0);
    else this.material.color.setHex(0xdde2ea);
  }

  setLengthScale(s) {
    this.lengthScale = s;
    this.L = PHYS.L * s;
  }

  updatePosition() {
    const x = this.pivotX + this.L * Math.sin(this.theta);
    const y = this.pivotY - this.L * Math.cos(this.theta);
    const z = 0;
    this.mesh.position.set(x, y, z);
    this.waveMesh.position.set(x, y, z);

    const p1 = new THREE.Vector3(this.pivotX, this.pivotY, frameDepth / 2);
    const p2 = new THREE.Vector3(this.pivotX, this.pivotY, -frameDepth / 2);
    const bp = new THREE.Vector3(x, y, z);
    this.stringGeo1.setFromPoints([p1, bp]);
    this.stringGeo2.setFromPoints([p2, bp]);

    if (this.waveActive > 0.005) {
      this.waveMat.opacity = this.waveActive * 0.55;
      const scl = 1 + (1 - this.waveActive) * 0.25;
      this.waveMesh.scale.setScalar(scl);
      this.waveActive *= 0.82;
    } else {
      this.waveMat.opacity = 0;
      this.waveMesh.scale.setScalar(1);
      this.waveActive = 0;
    }

    if (this.collisionGlow > 0.005) {
      this.material.emissive = new THREE.Color(0xffaa44);
      this.material.emissiveIntensity = this.collisionGlow * 0.8;
      this.collisionGlow *= 0.85;
    } else {
      this.material.emissiveIntensity = 0;
      this.collisionGlow = 0;
    }

    if (PHYS.showTrails) {
      this.trail.visible = true;
      this.trailPositions.push(new THREE.Vector3(x, y, z));
      if (this.trailPositions.length > 120) this.trailPositions.shift();
      this.trailGeo.setFromPoints(this.trailPositions);
    } else {
      this.trail.visible = false;
      if (this.trailPositions.length) this.trailPositions = [];
    }

    const v = this.omega * this.L;
    this.tension = this.m * PHYS.g * Math.cos(this.theta) + this.m * v * v / this.L;

    if (PHYS.showForces) {
      const wScale = this.m * PHYS.g * 0.15;
      this.weightArrow.group.visible = true;
      this.weightArrow.group.position.set(x, y, z);
      this.weightArrow.group.rotation.set(Math.PI, 0, 0);
      this.weightArrow.setLength(wScale);

      const dir = new THREE.Vector3(this.pivotX - x, this.pivotY - y, 0).normalize();
      const tScale = this.tension * 0.025;
      this.tensionArrow.group.visible = true;
      this.tensionArrow.group.position.set(x, y, z);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      this.tensionArrow.group.quaternion.copy(q);
      this.tensionArrow.setLength(tScale);

      const tang = new THREE.Vector3(Math.cos(this.theta), Math.sin(this.theta), 0)
        .multiplyScalar(Math.sign(-Math.sin(this.theta)));
      const aMag = PHYS.g * Math.abs(Math.sin(this.theta)) * this.m * 0.15;
      if (aMag > 0.001) {
        this.tangArrow.group.visible = true;
        this.tangArrow.group.position.set(x, y, z);
        const qt = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tang);
        this.tangArrow.group.quaternion.copy(qt);
        this.tangArrow.setLength(aMag);
      } else this.tangArrow.group.visible = false;
    } else {
      this.weightArrow.group.visible = false;
      this.tensionArrow.group.visible = false;
      this.tangArrow.group.visible = false;
    }
  }

  getX() { return this.pivotX + this.L * Math.sin(this.theta); }
  getY() { return this.pivotY - this.L * Math.cos(this.theta); }
  getLinearV() { return this.omega * this.L * Math.cos(this.theta); }
  getKE() { const v = this.omega * this.L; return 0.5 * this.m * v * v; }
  getPE() { return this.m * PHYS.g * this.L * (1 - Math.cos(this.theta)); }
}
