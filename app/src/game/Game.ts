import * as THREE from 'three';
import { InputController } from '../core/InputController';
import { Loop } from '../core/Loop';
import { createRenderer } from '../core/Renderer';
import { Pickup } from '../entities/Pickup';
import { Player, type ArenaBounds, type PlayerTuning } from '../entities/Player';
import { MaterialLibrary } from '../assets/MaterialLibrary';
import { makeCheckerTexture } from '../assets/ProceduralTextures';
import { build_mine, PROP_FACTORY, type PropKind, type SnackleKind, disposeModel } from '../assets/modelFactories';
import { AudioSystem } from '../systems/AudioSystem';
import { CameraRig } from '../systems/CameraRig';
import { CollisionSystem } from '../systems/CollisionSystem';
import { Hud } from '../systems/Hud';
import { LightingRig } from '../systems/LightingRig';
import { RenderPipeline } from '../systems/RenderPipeline';

const ARENA: ArenaBounds = { halfWidth: 12, halfDepth: 8 };
const TUNING: PlayerTuning = { speed: 7.2, dashMultiplier: 1.7, acceleration: 16 };
const MAX_DPR = 1.5;

export class Game {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(50, 1, 0.1, 600);
  private readonly materials = new MaterialLibrary();
  private readonly input: InputController;
  private readonly player = new Player(this.materials);
  private readonly pickups: Pickup[] = [];
  private readonly collision = new CollisionSystem();
  private readonly audio = new AudioSystem();
  private readonly hud = new Hud();
  private readonly cameraRig = new CameraRig(this.camera, new THREE.Vector3(0, 8.5, 10));
  private readonly lighting: LightingRig;
  private readonly pipeline: RenderPipeline;
  private readonly loop = new Loop(
    (delta, elapsed) => this.update(delta, elapsed),
    () => this.render(),
  );
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly models: THREE.Group[] = [];

  private frame = 0;
  private score = 0;
  private elapsed = 0;
  private complete = false;
  private lastW = 0;
  private lastH = 0;
  private fps = 0;
  private lastClock = 0;
  private quality = 0; // 0 high, 1 medium (no bloom), 2 low (no shadows, dpr 1)
  private qualityTimer = 0;
  private dprCap = MAX_DPR;
  private gpu = '';
  private readonly debugEl: HTMLDivElement;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = createRenderer(canvas);
    this.renderer.toneMappingExposure = 0.85;
    this.gpu = this.readGpu();
    this.debugEl = document.createElement('div');
    this.debugEl.style.cssText =
      'position:fixed;top:8px;right:8px;z-index:99999;font:12px/1.4 monospace;color:#7CFC00;' +
      'background:rgba(0,0,0,.7);padding:6px 9px;border-radius:6px;white-space:pre;pointer-events:none;max-width:60vw;';
    this.debugEl.textContent = 'starting…';
    document.body.appendChild(this.debugEl);
    this.lighting = new LightingRig(this.scene, this.renderer);
    this.lighting.setShadowArea(18);
    this.pipeline = new RenderPipeline(this.renderer, this.scene, this.camera, {
      bloom: true,
      smaa: false,
      bloomStrength: 0.32,
      bloomRadius: 0.4,
      bloomThreshold: 1.0,
    });

    const stick = this.getElement('#touch-stick');
    const knob = this.getElement('#touch-knob');
    const dashButton = this.getElement('#dash-button');
    this.input = new InputController(stick, knob, dashButton);

    this.createScene();
    this.hud.setTarget(this.pickups.length);
    this.cameraRig.snapTo(this.player.group.position);
    this.resize();
    this.publishDiagnostics();
  }

  start(): void {
    this.loop.start();
  }

  dispose(): void {
    this.loop.stop();
    this.input.dispose();
    this.audio.dispose();
    for (const pickup of this.pickups) pickup.dispose();
    for (const geo of this.geometries) geo.dispose();
    for (const model of this.models) disposeModel(model);
    this.player.dispose();
    this.lighting.dispose();
    this.pipeline.dispose();
    this.materials.dispose();
    this.renderer.dispose();
    this.debugEl.remove();
    window.__THREE_GAME_DIAGNOSTICS__ = undefined;
  }

  private update(delta: number, elapsed: number): void {
    this.frame += 1;
    if (!this.complete) this.elapsed += delta;

    // real (unclamped) frame time -> rolling FPS
    const realDt = elapsed - this.lastClock;
    this.lastClock = elapsed;
    if (realDt > 0) this.fps = this.fps === 0 ? 1 / realDt : this.fps * 0.9 + (1 / realDt) * 0.1;
    this.adaptQuality(realDt);

    this.resize();

    this.player.update(delta, elapsed, this.input, TUNING, ARENA);
    for (const pickup of this.pickups) pickup.update(delta, elapsed);

    const collected = this.collision.collectPickups(this.player.group.position, this.pickups, this.player.radius);
    for (const pickup of collected) {
      this.score += 1;
      this.audio.pickup(pickup.index);
      this.hud.flashPickup();
    }
    if (this.score >= this.pickups.length) this.complete = true;

    const p = this.player.group.position;
    this.lighting.follow(p.x, p.z);
    this.cameraRig.update(delta, p, 0.16);
    this.hud.update(this.score, this.pickups.length, this.elapsed, this.complete);

    if (this.frame % 10 === 0) {
      const qNames = ['HIGH', 'MED', 'LOW'];
      this.debugEl.textContent = `FPS ${Math.round(this.fps)}   quality ${qNames[this.quality]}   dpr ${this.dprCap}\nGPU: ${this.gpu}`;
    }

    this.publishDiagnostics();
  }

  private render(): void {
    this.pipeline.render();
  }

  /** Drop visual quality automatically if FPS stays low (unknown-hardware safety). */
  private adaptQuality(realDt: number): void {
    if (location.search.includes('hq')) return; // force-high override (verification / power users)
    if (this.quality >= 2 || this.lastClock < 2) return; // 2s warm-up, floor at 'low'
    this.qualityTimer += realDt;
    if (this.qualityTimer < 1.2) return;
    this.qualityTimer = 0;
    if (this.fps >= 45) return;

    // Big shortfall -> jump straight to low; otherwise step down one level.
    const target = this.fps < 22 ? 2 : this.quality + 1;
    for (let q = this.quality + 1; q <= target; q += 1) this.applyQualityStep(q);
    this.quality = target;
  }

  private readGpu(): string {
    try {
      const gl = this.renderer.getContext();
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      if (ext) return String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
    } catch {
      // ignore
    }
    return 'unknown (debug_renderer_info blocked)';
  }

  private applyQualityStep(level: number): void {
    if (level === 1) {
      this.pipeline.setBloomEnabled(false);
    } else if (level === 2) {
      this.renderer.shadowMap.enabled = false;
      this.dprCap = 1.0;
      this.lastW = 0; // force a resize at the new DPR
    }
  }

  // -- scene construction ---------------------------------------------------

  private createScene(): void {
    this.scene.add(this.lighting.group);
    this.scene.add(this.buildArena());
    this.scene.add(this.player.group);
    this.buildScenery();
    this.buildHazards();
    this.createPickups();
  }

  private buildArena(): THREE.Group {
    const arena = new THREE.Group();

    const floorTex = makeCheckerTexture('#ffd6ea', '#ff93c2', 12, 512);
    floorTex.repeat.set(6, 4);
    const floorGeo = new THREE.PlaneGeometry(ARENA.halfWidth * 2 + 4, ARENA.halfDepth * 2 + 4);
    this.geometries.push(floorGeo);
    const floor = new THREE.Mesh(
      floorGeo,
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.62, metalness: 0.0, envMapIntensity: 0.5 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    arena.add(floor);

    // candy-cane boundary rails
    const railMat = this.materials.candy('#ff5566');
    const longGeo = new THREE.BoxGeometry(ARENA.halfWidth * 2 + 4, 0.7, 0.5);
    const shortGeo = new THREE.BoxGeometry(0.5, 0.7, ARENA.halfDepth * 2 + 4);
    this.geometries.push(longGeo, shortGeo);
    const rails: Array<[THREE.BufferGeometry, number, number]> = [
      [longGeo, 0, -ARENA.halfDepth - 2],
      [longGeo, 0, ARENA.halfDepth + 2],
      [shortGeo, -ARENA.halfWidth - 2, 0],
      [shortGeo, ARENA.halfWidth + 2, 0],
    ];
    for (const [geo, x, z] of rails) {
      const rail = new THREE.Mesh(geo, railMat);
      rail.position.set(x, 0.35, z);
      rail.castShadow = true;
      rail.receiveShadow = true;
      arena.add(rail);
    }

    // corner gumdrop posts
    const postGeo = new THREE.SphereGeometry(0.7, 20, 16);
    this.geometries.push(postGeo);
    const cornerColors = ['#ffd24a', '#46d0ff', '#b06bff', '#5ef08a'];
    const corners = [
      [-ARENA.halfWidth - 2, -ARENA.halfDepth - 2],
      [ARENA.halfWidth + 2, -ARENA.halfDepth - 2],
      [-ARENA.halfWidth - 2, ARENA.halfDepth + 2],
      [ARENA.halfWidth + 2, ARENA.halfDepth + 2],
    ];
    corners.forEach(([x, z], i) => {
      const post = new THREE.Mesh(postGeo, this.materials.candy(cornerColors[i]));
      post.position.set(x, 0.7, z);
      post.scale.y = 1.2;
      post.castShadow = true;
      arena.add(post);
    });

    return arena;
  }

  /** Authored candy world props ringing the arena for depth and scale. */
  private buildScenery(): void {
    const ring: Array<[number, number, PropKind, number]> = [
      [-24, -16, 'lollipop', 0.5],
      [-2, -26, 'icecream', -0.2],
      [22, -18, 'candycane', 2.4],
      [-32, 0, 'giantdonut', 1.2],
      [32, 2, 'lollipop', -0.8],
      [-22, 18, 'gumdrop', 0],
      [2, 26, 'lollipop', 0.3],
      [24, 20, 'icecream', -1.4],
      [-12, -22, 'gumdrop', 0],
      [14, -24, 'gumdrop', 0],
    ];
    ring.forEach(([x, z, kind, rot]) => {
      const prop = PROP_FACTORY[kind](this.materials);
      prop.position.set(x, 0, z);
      prop.rotation.y = rot;
      // distant decor: skip shadow casting (outside the play-area shadow frustum)
      prop.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) mesh.castShadow = false;
      });
      this.scene.add(prop);
      this.models.push(prop);
    });
  }

  /** Spiky 'Wobble' mine hazards (static placement for now; wired to gameplay next). */
  private buildHazards(): void {
    const spots: Array<[number, number]> = [
      [-6, 1.5],
      [7.5, -1],
      [1, 6],
    ];
    spots.forEach(([x, z]) => {
      const mine = build_mine(this.materials);
      mine.position.set(x, 0, z);
      this.scene.add(mine);
      this.models.push(mine);
    });
  }

  private createPickups(): void {
    const layout: Array<[number, number, SnackleKind]> = [
      [-8, -4, 'donut'],
      [-3, -5.5, 'gem'],
      [3, -4.8, 'cupcake'],
      [8, -3, 'gem'],
      [0, -7, 'star'],
      [-9, 3.5, 'cupcake'],
      [-2, 5, 'donut'],
      [5, 4.2, 'gem'],
      [9.5, 1.5, 'donut'],
    ];
    layout.forEach(([x, z, kind], index) => {
      const pickup = new Pickup(index, new THREE.Vector3(x, 0, z), this.materials, kind);
      this.pickups.push(pickup);
      this.scene.add(pickup.group);
    });
  }

  // -- plumbing -------------------------------------------------------------

  private resize(): void {
    const width = Math.max(1, Math.floor(this.canvas.clientWidth));
    const height = Math.max(1, Math.floor(this.canvas.clientHeight));
    if (width === this.lastW && height === this.lastH) return;
    this.lastW = width;
    this.lastH = height;
    const dpr = Math.min(window.devicePixelRatio || 1, this.dprCap);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.pipeline.setSize(width, height, dpr);
  }

  private publishDiagnostics(): void {
    const info = this.renderer.info;
    window.__THREE_GAME_DIAGNOSTICS__ = {
      frame: this.frame,
      fps: Math.round(this.fps),
      quality: this.quality,
      gpu: this.gpu,
      elapsed: this.elapsed,
      score: this.score,
      targetScore: this.pickups.length,
      complete: this.complete,
      player: {
        position: {
          x: this.player.group.position.x,
          y: this.player.group.position.y,
          z: this.player.group.position.z,
        },
        speed: this.player.velocity.length(),
      },
      renderer: {
        calls: info.render.calls,
        triangles: info.render.triangles,
        geometries: info.memory.geometries,
        textures: info.memory.textures,
      },
      canvas: {
        clientWidth: this.canvas.clientWidth,
        clientHeight: this.canvas.clientHeight,
        width: this.canvas.width,
        height: this.canvas.height,
        dpr: Math.min(window.devicePixelRatio || 1, this.dprCap),
      },
    };
  }

  private getElement(selector: string): HTMLElement {
    const element = document.querySelector<HTMLElement>(selector);
    if (!element) throw new Error(`Missing element: ${selector}`);
    return element;
  }
}
