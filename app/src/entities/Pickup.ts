import * as THREE from 'three';
import type { MaterialLibrary } from '../assets/MaterialLibrary';
import { SNACKLE_FACTORY, type SnackleKind, disposeModel } from '../assets/modelFactories';

/** A collectible snackle (donut / cupcake / gem / golden star). */
export class Pickup {
  readonly group = new THREE.Group();
  readonly radius = 0.78;
  readonly value: number;
  active = true;

  private readonly model: THREE.Group;
  private readonly spin: number;

  constructor(
    readonly index: number,
    position: THREE.Vector3,
    materials: MaterialLibrary,
    readonly kind: SnackleKind = 'gem',
  ) {
    this.model = SNACKLE_FACTORY[kind](materials);
    this.group.add(this.model);
    this.group.position.copy(position);
    this.value = kind === 'star' ? 5 : 1;
    this.spin = kind === 'star' ? 2.0 : 1.3;
  }

  update(delta: number, elapsed: number): void {
    if (!this.active) return;
    this.model.rotation.y += delta * this.spin;
    this.model.position.y = Math.abs(Math.sin(elapsed * 2.4 + this.index)) * 0.12;
  }

  collect(): void {
    this.active = false;
    this.group.visible = false;
  }

  dispose(): void {
    disposeModel(this.model);
  }
}
