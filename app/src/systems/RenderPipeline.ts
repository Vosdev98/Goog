import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export interface PipelineOptions {
  bloom?: boolean;
  smaa?: boolean;
  bloomStrength?: number;
  bloomRadius?: number;
  bloomThreshold?: number;
}

/**
 * Post-processing chain: render -> bloom (emissives only) -> SMAA -> output(tonemap+sRGB).
 * Tone mapping lives on the renderer (ACES) and is applied by OutputPass.
 */
export class RenderPipeline {
  readonly composer: EffectComposer;
  private readonly renderPass: RenderPass;
  private readonly bloom?: UnrealBloomPass;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    opts: PipelineOptions = {},
  ) {
    const useBloom = opts.bloom ?? true;
    const useSmaa = opts.smaa ?? true;

    this.composer = new EffectComposer(renderer);
    this.renderPass = new RenderPass(scene, camera);
    this.composer.addPass(this.renderPass);

    if (useBloom) {
      this.bloom = new UnrealBloomPass(
        new THREE.Vector2(1, 1),
        opts.bloomStrength ?? 0.55,
        opts.bloomRadius ?? 0.5,
        opts.bloomThreshold ?? 0.82,
      );
      this.composer.addPass(this.bloom);
    }

    if (useSmaa) {
      this.composer.addPass(new SMAAPass());
    }

    this.composer.addPass(new OutputPass());
  }

  setCamera(camera: THREE.Camera): void {
    this.renderPass.camera = camera;
  }

  setScene(scene: THREE.Scene): void {
    this.renderPass.scene = scene;
  }

  setBloom(strength: number, radius: number, threshold: number): void {
    if (!this.bloom) return;
    this.bloom.strength = strength;
    this.bloom.radius = radius;
    this.bloom.threshold = threshold;
  }

  setBloomEnabled(enabled: boolean): void {
    if (this.bloom) this.bloom.enabled = enabled;
  }

  setSize(width: number, height: number, dpr: number): void {
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(width, height);
    // bloom must match composer resolution — half-res floods the screen with haze
    this.bloom?.setSize(width, height);
  }

  render(): void {
    this.composer.render();
  }

  dispose(): void {
    this.composer.dispose();
  }
}
