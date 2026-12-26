import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeSkyTexture } from '../assets/ProceduralTextures';

export type Mood = 'arcade' | 'combat';

interface MoodConfig {
  sky: [THREE.ColorRepresentation, THREE.ColorRepresentation, THREE.ColorRepresentation];
  fog: THREE.ColorRepresentation;
  fogNear: number;
  fogFar: number;
  hemiSky: THREE.ColorRepresentation;
  hemiGround: THREE.ColorRepresentation;
  hemiIntensity: number;
  keyColor: THREE.ColorRepresentation;
  keyIntensity: number;
  keyPos: [number, number, number];
  fillColor: THREE.ColorRepresentation;
  fillIntensity: number;
  rimColor: THREE.ColorRepresentation;
  rimIntensity: number;
}

const MOODS: Record<Mood, MoodConfig> = {
  arcade: {
    sky: ['#2f93e0', '#7cc3f2', '#cfeafa'],
    fog: '#bfe2f4',
    fogNear: 26,
    fogFar: 90,
    hemiSky: '#aed6f5',
    hemiGround: '#3e2f49',
    hemiIntensity: 0.5,
    keyColor: '#fff1cf',
    keyIntensity: 2.0,
    keyPos: [14, 22, 12],
    fillColor: '#acc8f0',
    fillIntensity: 0.3,
    rimColor: '#ffd2ec',
    rimIntensity: 0.7,
  },
  combat: {
    sky: ['#4f87c9', '#a9cbe8', '#ecdcab'],
    fog: '#e3cf9e',
    fogNear: 34,
    fogFar: 160,
    hemiSky: '#cfe0f2',
    hemiGround: '#7a5a32',
    hemiIntensity: 0.7,
    keyColor: '#ffe7b0',
    keyIntensity: 3.1,
    keyPos: [40, 55, 20],
    fillColor: '#d8c9a0',
    fillIntensity: 0.5,
    rimColor: '#fff0cf',
    rimIntensity: 0.8,
  },
};

export class LightingRig {
  readonly group = new THREE.Group();
  private readonly hemi: THREE.HemisphereLight;
  private readonly key: THREE.DirectionalLight;
  private readonly fill: THREE.DirectionalLight;
  private readonly rim: THREE.DirectionalLight;
  private sky: THREE.Mesh;
  private skyMat: THREE.MeshBasicMaterial;

  constructor(
    private readonly scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
  ) {
    // Image-based lighting for believable PBR reflections (no HDR file needed).
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;

    this.hemi = new THREE.HemisphereLight('#ffffff', '#444444', 0.85);
    this.group.add(this.hemi);

    this.key = new THREE.DirectionalLight('#ffffff', 2.8);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(1024, 1024);
    this.key.shadow.bias = -0.0004;
    this.key.shadow.normalBias = 0.02;
    this.key.shadow.camera.near = 1;
    this.key.shadow.camera.far = 120;
    this.group.add(this.key);
    this.group.add(this.key.target);

    this.fill = new THREE.DirectionalLight('#bcd6ff', 0.55);
    this.fill.position.set(-12, 10, -8);
    this.group.add(this.fill);

    this.rim = new THREE.DirectionalLight('#ffd9f0', 0.9);
    this.rim.position.set(-6, 8, -16);
    this.group.add(this.rim);

    this.scene.add(this.group);

    // Sky dome
    this.skyMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false, fog: false });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), this.skyMat);
    this.scene.add(this.sky);

    this.setShadowArea(16);
    this.setMood('arcade');
  }

  /** Fit the key-light shadow frustum to a play radius (centered at origin). */
  setShadowArea(radius: number): void {
    const cam = this.key.shadow.camera;
    cam.left = -radius;
    cam.right = radius;
    cam.top = radius;
    cam.bottom = -radius;
    cam.updateProjectionMatrix();
  }

  setMood(mood: Mood): void {
    const c = MOODS[mood];
    this.hemi.color.set(c.hemiSky);
    this.hemi.groundColor.set(c.hemiGround);
    this.hemi.intensity = c.hemiIntensity;

    this.key.color.set(c.keyColor);
    this.key.intensity = c.keyIntensity;
    this.key.position.set(...c.keyPos);
    this.key.target.position.set(0, 0, 0);

    this.fill.color.set(c.fillColor);
    this.fill.intensity = c.fillIntensity;

    this.rim.color.set(c.rimColor);
    this.rim.intensity = c.rimIntensity;

    const skyTex = makeSkyTexture(c.sky[0], c.sky[1], c.sky[2]);
    this.skyMat.map?.dispose();
    this.skyMat.map = skyTex;
    this.skyMat.needsUpdate = true;

    this.scene.fog = new THREE.Fog(new THREE.Color(c.fog), c.fogNear, c.fogFar);
    this.scene.background = new THREE.Color(c.sky[1]);
  }

  /** Follow a moving target so shadows stay crisp around the player. */
  follow(x: number, z: number): void {
    this.key.position.set(x + 14, 24, z + 12);
    this.key.target.position.set(x, 0, z);
  }

  dispose(): void {
    this.skyMat.map?.dispose();
    this.skyMat.dispose();
    this.sky.geometry.dispose();
  }
}
