import * as THREE from 'three';
import { makeNoiseTexture } from './ProceduralTextures';

// ---------------------------------------------------------------------------
// Shared PBR material roles. Cached so repeated meshes share materials.
// This is the visual "contract" that every model factory builds against.
// ---------------------------------------------------------------------------

export class MaterialLibrary {
  private readonly cache = new Map<string, THREE.Material>();
  /** Subtle linear grain reused as roughness/detail modulation. */
  readonly grain: THREE.Texture;

  constructor() {
    this.grain = makeNoiseTexture({ size: 256, period: 6, octaves: 4, contrast: 0.3, brightness: 0.12 });
    this.grain.repeat.set(3, 3);
  }

  private memo<T extends THREE.Material>(key: string, make: () => T): T {
    const hit = this.cache.get(key);
    if (hit) return hit as T;
    const mat = make();
    this.cache.set(key, mat);
    return mat;
  }

  /** Hard glossy candy / painted shell. */
  candy(color: THREE.ColorRepresentation): THREE.MeshStandardMaterial {
    return this.memo(`candy:${String(color)}`, () =>
      new THREE.MeshStandardMaterial({ color, roughness: 0.18, metalness: 0.0, envMapIntensity: 1.1 }),
    );
  }

  /** Soft matte (frosting, fabric, clay). */
  matte(color: THREE.ColorRepresentation, roughness = 0.85): THREE.MeshStandardMaterial {
    return this.memo(`matte:${String(color)}:${roughness}`, () =>
      new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.0, envMapIntensity: 0.6 }),
    );
  }

  /** Plastic toy shell. */
  plastic(color: THREE.ColorRepresentation): THREE.MeshStandardMaterial {
    return this.memo(`plastic:${String(color)}`, () =>
      new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.05, envMapIntensity: 0.9 }),
    );
  }

  /** Painted/brushed metal. */
  metal(color: THREE.ColorRepresentation, roughness = 0.35): THREE.MeshStandardMaterial {
    return this.memo(`metal:${String(color)}:${roughness}`, () =>
      new THREE.MeshStandardMaterial({ color, roughness, metalness: 1.0, envMapIntensity: 1.2 }),
    );
  }

  /** Polished chrome. */
  chrome(): THREE.MeshStandardMaterial {
    return this.metal('#d6dde8', 0.12);
  }

  /**
   * Glossy "gummy" jelly look — cheap (no transmission). A soft inner glow
   * (emissive tint below bloom threshold) fakes translucency at real-time cost.
   */
  gummy(color: THREE.ColorRepresentation): THREE.MeshStandardMaterial {
    return this.memo(`gummy:${String(color)}`, () =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.3,
        metalness: 0.0,
        emissive: new THREE.Color(color).multiplyScalar(0.18),
        emissiveIntensity: 1.0,
        envMapIntensity: 1.25,
      }),
    );
  }

  /** Cheap fake glass / shield bubble (transparent, no transmission pass). */
  glass(color: THREE.ColorRepresentation = '#bfe9ff'): THREE.MeshStandardMaterial {
    return this.memo(`glass:${String(color)}`, () =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.12,
        metalness: 0.0,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        envMapIntensity: 1.5,
      }),
    );
  }

  /** Authored glow core — emissive scaled to trip bloom. */
  emissive(color: THREE.ColorRepresentation, intensity = 2.2): THREE.MeshStandardMaterial {
    return this.memo(`emissive:${String(color)}:${intensity}`, () =>
      new THREE.MeshStandardMaterial({
        color: '#101014',
        emissive: new THREE.Color(color),
        emissiveIntensity: intensity,
        roughness: 0.5,
        metalness: 0.0,
      }),
    );
  }

  /** Glossy eye white. */
  eyeWhite(): THREE.MeshStandardMaterial {
    return this.memo('eyeWhite', () =>
      new THREE.MeshStandardMaterial({ color: '#fbfcff', roughness: 0.08, metalness: 0.0, envMapIntensity: 1.4 }),
    );
  }

  /** Deep glossy pupil. */
  pupil(): THREE.MeshStandardMaterial {
    return this.memo('pupil', () =>
      new THREE.MeshStandardMaterial({ color: '#0b0d12', roughness: 0.12, metalness: 0.1, envMapIntensity: 1.2 }),
    );
  }

  /** Dark contact / shadow-receiving ground material. */
  groundContact(color: THREE.ColorRepresentation): THREE.MeshStandardMaterial {
    return this.memo(`ground:${String(color)}`, () =>
      new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0.0, envMapIntensity: 0.4 }),
    );
  }

  dispose(): void {
    for (const mat of this.cache.values()) mat.dispose();
    this.cache.clear();
    this.grain.dispose();
  }
}
