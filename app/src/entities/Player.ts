import * as THREE from 'three';
import type { InputController } from '../core/InputController';
import type { MaterialLibrary } from '../assets/MaterialLibrary';
import { build_goog, disposeModel } from '../assets/modelFactories';

export type PlayerTuning = {
  speed: number;
  dashMultiplier: number;
  acceleration: number;
};

export type ArenaBounds = {
  halfWidth: number;
  halfDepth: number;
};

/** Goog — authored gummy hero model + arcade movement, jelly bob & squash. */
export class Player {
  readonly group = new THREE.Group();
  readonly velocity = new THREE.Vector3();
  readonly radius = 0.62;

  private readonly move = new THREE.Vector2();
  private readonly targetVelocity = new THREE.Vector3();
  private readonly model: THREE.Group;
  private readonly body: THREE.Object3D | null;

  constructor(materials: MaterialLibrary) {
    this.model = build_goog(materials);
    this.group.add(this.model);
    this.group.rotation.y = Math.PI; // idle: face the camera
    this.body = this.model.getObjectByName('googBody') ?? null;
  }

  update(delta: number, elapsed: number, input: InputController, tuning: PlayerTuning, bounds: ArenaBounds): void {
    input.readMovement(this.move);
    const dash = input.isDashHeld() ? tuning.dashMultiplier : 1;
    this.targetVelocity.set(this.move.x, 0, this.move.y).multiplyScalar(tuning.speed * dash);

    const smoothing = 1 - Math.exp(-tuning.acceleration * delta);
    this.velocity.lerp(this.targetVelocity, smoothing);
    this.group.position.addScaledVector(this.velocity, delta);

    this.group.position.x = THREE.MathUtils.clamp(this.group.position.x, -bounds.halfWidth + 0.8, bounds.halfWidth - 0.8);
    this.group.position.z = THREE.MathUtils.clamp(this.group.position.z, -bounds.halfDepth + 0.8, bounds.halfDepth - 0.8);

    const speed = this.velocity.length();
    if (speed > 0.001) {
      this.group.rotation.y = Math.atan2(this.velocity.x, -this.velocity.z);
    }

    // jelly bob
    this.model.position.y = Math.abs(Math.sin(elapsed * 9)) * Math.min(speed / 40, 0.12);

    // squash & stretch on the body lathe
    if (this.body) {
      const s = 1 + Math.sin(elapsed * 9) * Math.min(speed / 55, 0.07);
      const inv = 1 / Math.sqrt(s);
      this.body.scale.set(1.04 * inv, 1.0 * s, 0.92 * inv);
    }
  }

  dispose(): void {
    disposeModel(this.model);
  }
}
