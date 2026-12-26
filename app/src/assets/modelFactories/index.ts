import type * as THREE from 'three';
import type { MaterialLibrary } from '../MaterialLibrary';

import { build_goog } from './_gen/goog';
import { build_donut } from './_gen/donut';
import { build_cupcake } from './_gen/cupcake';
import { build_star } from './_gen/star';
import { build_gem } from './_gen/gem';
import { build_mine } from './_gen/mine';
import { build_turbo } from './_gen/turbo';
import { build_shield } from './_gen/shield';
import { build_magnet } from './_gen/magnet';
import { build_lollipop } from './_gen/lollipop';
import { build_gumdrop } from './_gen/gumdrop';
import { build_candycane } from './_gen/candycane';
import { build_giantdonut } from './_gen/giantdonut';
import { build_icecream } from './_gen/icecream';

export {
  build_goog,
  build_donut,
  build_cupcake,
  build_star,
  build_gem,
  build_mine,
  build_turbo,
  build_shield,
  build_magnet,
  build_lollipop,
  build_gumdrop,
  build_candycane,
  build_giantdonut,
  build_icecream,
};

export type ModelBuilder = (m: MaterialLibrary) => THREE.Group;

export type SnackleKind = 'donut' | 'cupcake' | 'gem' | 'star';
export const SNACKLE_FACTORY: Record<SnackleKind, ModelBuilder> = {
  donut: build_donut,
  cupcake: build_cupcake,
  gem: build_gem,
  star: build_star,
};

export type PowerupKind = 'turbo' | 'shield' | 'magnet';
export const POWERUP_FACTORY: Record<PowerupKind, ModelBuilder> = {
  turbo: build_turbo,
  shield: build_shield,
  magnet: build_magnet,
};

export type PropKind = 'lollipop' | 'gumdrop' | 'candycane' | 'giantdonut' | 'icecream';
export const PROP_FACTORY: Record<PropKind, ModelBuilder> = {
  lollipop: build_lollipop,
  gumdrop: build_gumdrop,
  candycane: build_candycane,
  giantdonut: build_giantdonut,
  icecream: build_icecream,
};

/** Dispose every geometry under a factory-built group (materials are shared). */
export function disposeModel(group: THREE.Object3D): void {
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry) mesh.geometry.dispose();
  });
}
