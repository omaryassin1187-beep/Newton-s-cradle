import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { PHYS } from './config.js';

const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x03060c);
scene.fog = new THREE.FogExp2(0x03060c, 0.45);

const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.01, 100);
camera.position.set(0.55, 0.12, 0.95);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.outputColorSpace = THREE.SRGBColorSpace;
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 0.35;
controls.maxDistance = 2.5;
controls.target.set(0, -0.15, 0);

const pmrem = new THREE.PMREMGenerator(renderer);
pmrem.compileEquirectangularShader();

function buildEnvScene() {
  const s = new THREE.Scene();
  const skyGeo = new THREE.SphereGeometry(10, 32, 32);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      top: { value: new THREE.Color(0x1a2840) },
      bottom: { value: new THREE.Color(0x05080f) },
    },
    vertexShader: `varying vec3 vPos; void main(){vPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: `varying vec3 vPos; uniform vec3 top; uniform vec3 bottom;
      void main(){
        float t = clamp(vPos.y/10.0*0.5+0.5,0.0,1.0);
        gl_FragColor = vec4(mix(bottom, top, pow(t,1.5)),1.0);
      }`
  });
  s.add(new THREE.Mesh(skyGeo, skyMat));
  const addCard = (x, y, z, c, i, sx = 2, sy = 2) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(sx, sy),
      new THREE.MeshBasicMaterial({ color: c, toneMapped: false })
    );
    m.position.set(x, y, z); m.lookAt(0, 0, 0);
    m.material.color.multiplyScalar(i);
    s.add(m);
  };
  addCard(3, 2.5, 2, 0xffffff, 18, 3, 2);
  addCard(-3, 1.8, 1.5, 0x88bbff, 8, 2.5, 2);
  addCard(0, 3, -3, 0xffd4a0, 6, 4, 1.5);
  addCard(2, -1, -2, 0x5588cc, 3, 2, 2);
  return s;
}
const envMap = pmrem.fromScene(buildEnvScene(), 0.02).texture;
scene.environment = envMap;

scene.add(new THREE.AmbientLight(0x404858, 0.25));

const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.0);
keyLight.position.set(0.6, 1.1, 0.45);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 0.1;
keyLight.shadow.camera.far = 3;
keyLight.shadow.camera.left = -0.6;
keyLight.shadow.camera.right = 0.6;
keyLight.shadow.camera.top = 0.6;
keyLight.shadow.camera.bottom = -0.6;
keyLight.shadow.bias = -0.0002;
keyLight.shadow.radius = 4;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0x6cb9ff, 0.6);
fillLight.position.set(-0.7, 0.35, -0.4);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0xffaa66, 0.7);
rimLight.position.set(0, 0.4, -1);
scene.add(rimLight);

const accentLight = new THREE.PointLight(0x6cb9ff, 0.8, 1.2, 2);
accentLight.position.set(0, 0.05, 0.35);
scene.add(accentLight);

const floorMat = new THREE.MeshStandardMaterial({
  color: 0x0a1424,
  roughness: 0.35,
  metalness: 0.45,
  envMapIntensity: 0.8,
});
const floor = new THREE.Mesh(new THREE.CircleGeometry(2.5, 96), floorMat);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.42;
floor.receiveShadow = true;
scene.add(floor);

for (let i = 1; i <= 4; i++) {
  const r = i * 0.25;
  const ringGeo = new THREE.RingGeometry(r - 0.001, r + 0.001, 128);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x6cb9ff,
    transparent: true,
    opacity: 0.08 - i * 0.012,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -0.418;
  scene.add(ring);
}

const frameGroup = new THREE.Group();
scene.add(frameGroup);

const spacing = PHYS.r * 2.02;
const frameWidth = (PHYS.nballs - 1) * spacing + 0.14;
const frameHeight = PHYS.L + 0.06;
const frameDepth = 0.22;

const metalMat = new THREE.MeshPhysicalMaterial({
  color: 0xb8c0cc,
  roughness: 0.22,
  metalness: 0.95,
  clearcoat: 0.4,
  clearcoatRoughness: 0.15,
  envMapIntensity: 1.2,
});

const baseMat = new THREE.MeshPhysicalMaterial({
  color: 0x1a2030,
  roughness: 0.5,
  metalness: 0.7,
  clearcoat: 0.3,
  envMapIntensity: 0.9,
});

function makePillar(x, z) {
  const geo = new THREE.CylinderGeometry(0.009, 0.011, frameHeight, 24);
  const m = new THREE.Mesh(geo, metalMat);
  m.position.set(x, frameHeight / 2 - 0.42, z);
  m.castShadow = true; m.receiveShadow = true;
  frameGroup.add(m);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.018, 32), baseMat);
  base.position.set(x, -0.411, z);
  base.castShadow = true; base.receiveShadow = true;
  frameGroup.add(base);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.030, 0.0015, 8, 32), metalMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(x, -0.402, z);
  frameGroup.add(rim);
}
makePillar(frameWidth / 2, frameDepth / 2);
makePillar(-frameWidth / 2, frameDepth / 2);
makePillar(frameWidth / 2, -frameDepth / 2);
makePillar(-frameWidth / 2, -frameDepth / 2);

function makeBeam(z) {
  const geo = new THREE.CylinderGeometry(0.009, 0.009, frameWidth, 24);
  const m = new THREE.Mesh(geo, metalMat);
  m.rotation.z = Math.PI / 2;
  m.position.set(0, frameHeight - 0.42, z);
  m.castShadow = true; m.receiveShadow = true;
  frameGroup.add(m);
}
makeBeam(frameDepth / 2);
makeBeam(-frameDepth / 2);

function makeCrossbar(x) {
  const geo = new THREE.CylinderGeometry(0.007, 0.007, frameDepth, 16);
  const m = new THREE.Mesh(geo, metalMat);
  m.rotation.x = Math.PI / 2;
  m.position.set(x, frameHeight - 0.42, 0);
  m.castShadow = true;
  frameGroup.add(m);
}
makeCrossbar(frameWidth / 2);
makeCrossbar(-frameWidth / 2);

const PIVOTY = frameHeight - 0.42;

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.55, 0.6, 0.85);
composer.addPass(bloom);
const smaa = new SMAAPass(innerWidth * renderer.getPixelRatio(), innerHeight * renderer.getPixelRatio());
composer.addPass(smaa);
composer.addPass(new OutputPass());

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
});

export { scene, camera, renderer, controls, composer, bloom, accentLight, PIVOTY, spacing, frameDepth };
