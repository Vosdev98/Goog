import * as THREE from 'three';
import type { MaterialLibrary } from '../../MaterialLibrary';

/**
 * build_gem — a faceted candy crystal pickup, ~0.95m tall.
 *
 * Layered silhouette:
 *  - A tall, asymmetric multi-faceted crystal (custom bipyramid BufferGeometry)
 *    in glossy candy cyan, with a slim secondary shard fused to one flank.
 *  - A bright inner emissive core suspended inside the hollow-reading body.
 *  - A thin bevelled metal collar with facet plates + bolts near the base.
 *  - A few orbiting micro-chips and a clear glass sheen cap for premium read.
 *  - Dark ground-contact disc so it seats on y=0.
 *
 * Origin sits on the ground (y=0) and the form extends upward.
 */

/**
 * Build a faceted crystal as a girdled bipyramid: a ring of `sides` vertices at
 * the widest band, a top apex and a bottom apex. Optionally a second wider band
 * gives the "table" look. Returns a non-indexed, flat-shaded BufferGeometry so
 * every facet catches light independently.
 */
function makeFacetedCrystal(
  sides: number,
  girdleY: number,
  girdleRadius: number,
  topY: number,
  bottomY: number,
  topApex: THREE.Vector3,
  twist: number,
  radiusJitter: number,
): THREE.BufferGeometry {
  // Build the girdle ring (with mild per-vertex jitter for hand-cut asymmetry).
  const ring: THREE.Vector3[] = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 + twist;
    const r = girdleRadius * (1 + (i % 2 === 0 ? radiusJitter : -radiusJitter * 0.6));
    ring.push(new THREE.Vector3(Math.cos(a) * r, girdleY, Math.sin(a) * r));
  }

  const top = topApex.clone();
  top.y = topY;
  const bottom = new THREE.Vector3(0, bottomY, 0);

  const positions: number[] = [];
  const pushTri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3): void => {
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  };

  for (let i = 0; i < sides; i++) {
    const cur = ring[i];
    const nxt = ring[(i + 1) % sides];
    // Crown facet (girdle -> top apex).
    pushTri(cur, nxt, top);
    // Pavilion facet (girdle -> bottom apex), wound the other way.
    pushTri(nxt, cur, bottom);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

export function build_gem(m: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = 'gem';

  // ----------------------------------------------------------------------
  // Main crystal body — tall, slightly leaning, candy cyan.
  // ----------------------------------------------------------------------
  const crystal = new THREE.Group();
  crystal.name = 'crystalBody';

  const bodyMat = m.candy('#46d0ff');

  // Hero faceted crystal: girdle band ~0.40m up, table apex near 0.92m,
  // pavilion tip just above the collar. Apex leans on +X for asymmetry.
  const heroGeo = makeFacetedCrystal(
    8,
    0.42,
    0.215,
    0.9,
    0.16,
    new THREE.Vector3(0.045, 0, 0.02),
    Math.PI / 8,
    0.085,
  );
  const hero = new THREE.Mesh(heroGeo, bodyMat);
  hero.name = 'crystalHero';
  hero.castShadow = true;
  crystal.add(hero);

  // Secondary slim shard fused to one flank for a layered silhouette.
  const shardGeo = makeFacetedCrystal(
    6,
    0.3,
    0.085,
    0.66,
    0.14,
    new THREE.Vector3(-0.02, 0, 0),
    0.4,
    0.05,
  );
  const shard = new THREE.Mesh(shardGeo, bodyMat);
  shard.name = 'crystalShard';
  shard.castShadow = true;
  shard.position.set(-0.2, 0.0, 0.07);
  shard.rotation.z = 0.22;
  shard.rotation.y = 0.5;
  crystal.add(shard);

  // A tiny third chip on the opposite side, lower — breaks symmetry further.
  const chipGeo = makeFacetedCrystal(
    5,
    0.18,
    0.06,
    0.4,
    0.12,
    new THREE.Vector3(0.01, 0, 0.01),
    0.9,
    0.04,
  );
  const chip = new THREE.Mesh(chipGeo, bodyMat);
  chip.name = 'crystalChip';
  chip.castShadow = true;
  chip.position.set(0.18, 0.0, -0.08);
  chip.rotation.z = -0.3;
  chip.rotation.y = -0.7;
  crystal.add(chip);

  // Faint overall lean for character.
  crystal.rotation.z = -0.035;
  group.add(crystal);

  // ----------------------------------------------------------------------
  // Inner emissive core — a small bright faceted form floating inside the
  // body, plus a soft glow point so bloom reads through the candy.
  // ----------------------------------------------------------------------
  const coreMat = m.emissive('#9ff0ff', 2.6);

  const coreGeo = new THREE.OctahedronGeometry(0.12, 0);
  const core = new THREE.Mesh(coreGeo, coreMat);
  core.name = 'innerCore';
  core.position.set(0.01, 0.46, 0.0);
  core.scale.set(1, 1.7, 1);
  crystal.add(core);

  // A thin emissive vertical filament threading the core for extra glow depth.
  const filamentGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.5, 8, 1);
  const filament = new THREE.Mesh(filamentGeo, coreMat);
  filament.name = 'coreFilament';
  filament.position.set(0.01, 0.46, 0.0);
  crystal.add(filament);

  // ----------------------------------------------------------------------
  // Glass sheen cap — a clear faceted shell over the top apex for a premium
  // wet-light highlight (used sparingly, hero detail only).
  // ----------------------------------------------------------------------
  const sheenMat = m.glass('#cdefff');
  const sheenGeo = new THREE.OctahedronGeometry(0.13, 0);
  const sheen = new THREE.Mesh(sheenGeo, sheenMat);
  sheen.name = 'sheenCap';
  sheen.position.set(0.04, 0.84, 0.02);
  sheen.scale.set(1, 1.4, 1);
  sheen.castShadow = true;
  crystal.add(sheen);

  // ----------------------------------------------------------------------
  // Metal collar near the base — bevelled ring + facet plates + bolts.
  // ----------------------------------------------------------------------
  const collar = new THREE.Group();
  collar.name = 'metalCollar';
  const collarMat = m.metal('#dfe3ea');

  // Bevelled ring profile via LatheGeometry (Vector2 cross-section).
  const collarProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.2, 0.0),
    new THREE.Vector2(0.245, 0.02),
    new THREE.Vector2(0.255, 0.055),
    new THREE.Vector2(0.245, 0.09),
    new THREE.Vector2(0.205, 0.11),
    new THREE.Vector2(0.2, 0.13),
  ];
  const ringGeo = new THREE.LatheGeometry(collarProfile, 24);
  const ring = new THREE.Mesh(ringGeo, collarMat);
  ring.name = 'collarRing';
  ring.position.y = 0.12;
  ring.castShadow = true;
  collar.add(ring);

  // Facet plates riveted around the collar (instanced-style reuse of one geo).
  const plateGeo = new THREE.BoxGeometry(0.07, 0.075, 0.022);
  const boltGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.02, 6);
  const boltMat = m.chrome();
  const plateCount = 6;
  for (let i = 0; i < plateCount; i++) {
    const a = (i / plateCount) * Math.PI * 2 + Math.PI / plateCount;
    const px = Math.cos(a) * 0.255;
    const pz = Math.sin(a) * 0.255;
    const plate = new THREE.Mesh(plateGeo, collarMat);
    plate.name = `collarPlate_${i}`;
    plate.position.set(px, 0.185, pz);
    plate.rotation.y = -a + Math.PI / 2;
    plate.castShadow = true;
    collar.add(plate);

    const bolt = new THREE.Mesh(boltGeo, boltMat);
    bolt.name = `collarBolt_${i}`;
    bolt.position.set(px * 1.02, 0.185, pz * 1.02);
    bolt.rotation.z = Math.PI / 2;
    bolt.rotation.y = -a;
    collar.add(bolt);
  }

  group.add(collar);

  // ----------------------------------------------------------------------
  // Orbiting micro-chips — small candy shards floating around the body,
  // each with a faint emissive flake, adding motion-readable sparkle.
  // ----------------------------------------------------------------------
  const flakeMat = m.candy('#7fe3ff');
  const flakeGeo = new THREE.TetrahedronGeometry(0.045, 0);
  const orbits = [
    { a: 0.4, r: 0.32, y: 0.55, s: 1.0, rot: 0.6 },
    { a: 2.3, r: 0.3, y: 0.7, s: 0.75, rot: 1.4 },
    { a: 4.4, r: 0.34, y: 0.38, s: 0.9, rot: -0.8 },
    { a: 5.6, r: 0.28, y: 0.78, s: 0.6, rot: 2.1 },
  ];
  for (let i = 0; i < orbits.length; i++) {
    const o = orbits[i];
    const flake = new THREE.Mesh(flakeGeo, flakeMat);
    flake.name = `orbitChip_${i}`;
    flake.position.set(Math.cos(o.a) * o.r, o.y, Math.sin(o.a) * o.r);
    flake.scale.setScalar(o.s);
    flake.rotation.set(o.rot, o.rot * 1.3, o.rot * 0.7);
    flake.castShadow = true;
    group.add(flake);
  }

  // ----------------------------------------------------------------------
  // Ground contact disc — seats the gem on y=0 and grounds its shadow.
  // ----------------------------------------------------------------------
  const baseMat = m.groundContact('#0c1822');
  const baseGeo = new THREE.CylinderGeometry(0.215, 0.235, 0.04, 24, 1);
  const base = new THREE.Mesh(baseGeo, baseMat);
  base.name = 'groundContact';
  base.position.y = 0.02;
  base.receiveShadow = true;
  base.castShadow = true;
  group.add(base);

  return group;
}
