import * as THREE from 'three';
import type { MaterialLibrary } from '../../MaterialLibrary';

/**
 * build_shield — a protective bubble power-up (~0.9m tall).
 *
 * Layered read (dark-shape first):
 *  - A small metallic emitter pedestal on the ground (origin at y=0).
 *  - A translucent glass force-bubble (m.glass) floating above it.
 *  - A glowing emissive core suspended inside the bubble (m.emissive).
 *  - A thin metallic equator ring (m.metal) wrapping the bubble's waist,
 *    studded with segment bolts, plus two thin meridian arcs implying a cage.
 *  - Faint emissive shield panels + orbiting energy nodes for "active field".
 *
 * Conventions: +Y up, FORWARD = -Z, sits on y=0 and rises to ~0.9m.
 */
export function build_shield(m: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = 'shield';

  // --- Shared geometry handles (reused, never disposed here) -----------------
  const BUBBLE_CY = 0.55; // vertical center of the bubble
  const BUBBLE_R = 0.3; // bubble radius

  // ---------------------------------------------------------------------------
  // 1. Ground contact + emitter pedestal
  // ---------------------------------------------------------------------------
  const contact = new THREE.Mesh(
    new THREE.CircleGeometry(0.26, 24),
    m.groundContact('#10131a'),
  );
  contact.name = 'shieldContact';
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.001;
  contact.receiveShadow = true;
  group.add(contact);

  // Emitter base — a beveled lathe disc so it isn't a plain cylinder.
  const baseProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.205, 0.02),
    new THREE.Vector2(0.2, 0.055),
    new THREE.Vector2(0.165, 0.075),
    new THREE.Vector2(0.155, 0.105),
    new THREE.Vector2(0.12, 0.12),
    new THREE.Vector2(0.085, 0.135),
    new THREE.Vector2(0.0, 0.14),
  ];
  const base = new THREE.Mesh(
    new THREE.LatheGeometry(baseProfile, 24),
    m.metal('#5c6470', 0.4),
  );
  base.name = 'shieldEmitterBase';
  base.castShadow = true;
  group.add(base);

  // Brushed-chrome collar cap with a recessed glow vent on top.
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.135, 0.05, 20),
    m.chrome(),
  );
  collar.name = 'shieldCollar';
  collar.position.y = 0.155;
  collar.castShadow = true;
  group.add(collar);

  const vent = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.085, 0.02, 20),
    m.emissive('#56d0ff', 1.6),
  );
  vent.name = 'shieldEmitterVent';
  vent.position.y = 0.182;
  group.add(vent);

  // Three emitter prongs reaching up toward the bubble (functional detail).
  const prongGeo = new THREE.CapsuleGeometry(0.018, 0.16, 4, 8);
  const prongMat = m.metal('#cfd6e0', 0.3);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const prong = new THREE.Mesh(prongGeo, prongMat);
    prong.name = `shieldProng_${i}`;
    const rad = 0.115;
    prong.position.set(Math.cos(a) * rad, 0.27, Math.sin(a) * rad);
    // tilt inward toward the bubble center
    prong.rotation.z = -Math.cos(a) * 0.42;
    prong.rotation.x = Math.sin(a) * 0.42;
    prong.castShadow = true;
    group.add(prong);

    // Glowing emitter tip at each prong.
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.026, 12, 10),
      m.emissive('#9fe6ff', 2.0),
    );
    tip.name = `shieldProngTip_${i}`;
    tip.position.set(Math.cos(a) * 0.085, 0.345, Math.sin(a) * 0.085);
    group.add(tip);
  }

  // ---------------------------------------------------------------------------
  // 2. Emissive core (inside the bubble) — multi-part so it reads as energy.
  // ---------------------------------------------------------------------------
  const coreGroup = new THREE.Group();
  coreGroup.name = 'shieldCore';
  coreGroup.position.y = BUBBLE_CY;
  group.add(coreGroup);

  // Bright spherical heart.
  const coreHeart = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.085, 1),
    m.emissive('#56d0ff', 2.4),
  );
  coreHeart.name = 'shieldCoreHeart';
  coreGroup.add(coreHeart);

  // Faceted energy shell around the heart (octahedron) — slightly dimmer.
  const coreShell = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.13, 0),
    m.emissive('#9fe6ff', 1.5),
  );
  coreShell.name = 'shieldCoreShell';
  coreShell.rotation.y = Math.PI / 4;
  coreGroup.add(coreShell);

  // Three thin emissive energy rings crossing the core (gyroscope look).
  const ringGeo = new THREE.TorusGeometry(0.155, 0.008, 8, 36);
  const ringMat = m.emissive('#56d0ff', 1.8);
  const ringRots: Array<[number, number, number]> = [
    [Math.PI / 2, 0, 0],
    [0, 0, Math.PI / 2.2],
    [Math.PI / 3, Math.PI / 4, 0],
  ];
  for (let i = 0; i < ringRots.length; i++) {
    const r = new THREE.Mesh(ringGeo, ringMat);
    r.name = `shieldCoreRing_${i}`;
    r.rotation.set(ringRots[i][0], ringRots[i][1], ringRots[i][2]);
    coreGroup.add(r);
  }

  // ---------------------------------------------------------------------------
  // 3. The translucent glass bubble (the hero protective shell).
  // ---------------------------------------------------------------------------
  const bubble = new THREE.Mesh(
    new THREE.SphereGeometry(BUBBLE_R, 32, 24),
    m.glass('#9fe6ff'),
  );
  bubble.name = 'shieldBubble';
  bubble.position.y = BUBBLE_CY;
  bubble.castShadow = true;
  group.add(bubble);

  // Faint inner energy panels: a few hex-ish shield plates riding the surface
  // to imply a force field, without making the whole thing opaque.
  const panelShape = new THREE.Shape();
  const ph = 0.05;
  panelShape.moveTo(0, ph);
  panelShape.lineTo(ph * 0.87, ph * 0.5);
  panelShape.lineTo(ph * 0.87, -ph * 0.5);
  panelShape.lineTo(0, -ph);
  panelShape.lineTo(-ph * 0.87, -ph * 0.5);
  panelShape.lineTo(-ph * 0.87, ph * 0.5);
  panelShape.closePath();
  const panelGeo = new THREE.ShapeGeometry(panelShape);
  const panelMat = m.emissive('#9fe6ff', 0.9);
  const panelDirs: Array<[number, number]> = [
    [0.6, 0.0],
    [-0.5, 0.9],
    [0.4, -1.1],
    [-1.0, -0.5],
    [1.2, 0.7],
    [0.1, 2.0],
  ];
  for (let i = 0; i < panelDirs.length; i++) {
    const theta = panelDirs[i][0]; // azimuth
    const phi = panelDirs[i][1] + Math.PI / 2; // polar
    const px = Math.sin(phi) * Math.cos(theta);
    const py = Math.cos(phi);
    const pz = Math.sin(phi) * Math.sin(theta);
    const panel = new THREE.Mesh(panelGeo, panelMat);
    panel.name = `shieldPanel_${i}`;
    const surf = BUBBLE_R * 0.985;
    panel.position.set(px * surf, BUBBLE_CY + py * surf, pz * surf);
    panel.lookAt(
      px * (surf + 1),
      BUBBLE_CY + py * (surf + 1),
      pz * (surf + 1),
    );
    group.add(panel);
  }

  // ---------------------------------------------------------------------------
  // 4. Metallic equator ring (the requested thin metal ring at the waist).
  // ---------------------------------------------------------------------------
  const equator = new THREE.Mesh(
    new THREE.TorusGeometry(BUBBLE_R * 0.99, 0.022, 12, 48),
    m.metal('#cfd6e0', 0.28),
  );
  equator.name = 'shieldEquatorRing';
  equator.position.y = BUBBLE_CY;
  equator.rotation.x = Math.PI / 2;
  equator.castShadow = true;
  group.add(equator);

  // Inner darker liner to give the ring a beveled, channeled read.
  const equatorLiner = new THREE.Mesh(
    new THREE.TorusGeometry(BUBBLE_R * 0.99, 0.01, 8, 48),
    m.metal('#3b414c', 0.5),
  );
  equatorLiner.name = 'shieldEquatorLiner';
  equatorLiner.position.y = BUBBLE_CY;
  equatorLiner.rotation.x = Math.PI / 2;
  group.add(equatorLiner);

  // Segment bolts/nodes around the equator — instanced micro-detail.
  const boltGeo = new THREE.SphereGeometry(0.018, 10, 8);
  const boltMat = m.chrome();
  const accentGeo = new THREE.SphereGeometry(0.012, 8, 6);
  const accentMat = m.emissive('#56d0ff', 2.0);
  const boltCount = 8;
  for (let i = 0; i < boltCount; i++) {
    const a = (i / boltCount) * Math.PI * 2;
    const bx = Math.cos(a) * BUBBLE_R * 0.99;
    const bz = Math.sin(a) * BUBBLE_R * 0.99;
    const bolt = new THREE.Mesh(boltGeo, boltMat);
    bolt.name = `shieldBolt_${i}`;
    bolt.position.set(bx, BUBBLE_CY, bz);
    bolt.castShadow = true;
    group.add(bolt);

    // Every other bolt carries a small glow accent.
    if (i % 2 === 0) {
      const accent = new THREE.Mesh(accentGeo, accentMat);
      accent.name = `shieldBoltGlow_${i}`;
      accent.position.set(bx * 1.06, BUBBLE_CY, bz * 1.06);
      group.add(accent);
    }
  }

  // ---------------------------------------------------------------------------
  // 5. Two thin meridian arcs (front-back & side) implying a containment cage.
  // ---------------------------------------------------------------------------
  const meridianGeo = new THREE.TorusGeometry(BUBBLE_R * 0.99, 0.011, 8, 48);
  const meridianMat = m.metal('#aab2bf', 0.32);
  const meridianA = new THREE.Mesh(meridianGeo, meridianMat);
  meridianA.name = 'shieldMeridianA';
  meridianA.position.y = BUBBLE_CY;
  meridianA.castShadow = true;
  group.add(meridianA);

  const meridianB = new THREE.Mesh(meridianGeo, meridianMat);
  meridianB.name = 'shieldMeridianB';
  meridianB.position.y = BUBBLE_CY;
  meridianB.rotation.y = Math.PI / 2;
  meridianB.castShadow = true;
  group.add(meridianB);

  // Small chrome polar cap where the meridians converge at the top.
  const polarCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.03, 12, 10),
    m.chrome(),
  );
  polarCap.name = 'shieldPolarCap';
  polarCap.position.y = BUBBLE_CY + BUBBLE_R * 0.99;
  polarCap.castShadow = true;
  group.add(polarCap);

  const polarGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.016, 10, 8),
    m.emissive('#9fe6ff', 2.2),
  );
  polarGlow.name = 'shieldPolarGlow';
  polarGlow.position.y = BUBBLE_CY + BUBBLE_R * 0.99 + 0.022;
  group.add(polarGlow);

  // ---------------------------------------------------------------------------
  // 6. Orbiting energy nodes — small glow chips on an outer orbit (idle VFX).
  // ---------------------------------------------------------------------------
  const orbit = new THREE.Group();
  orbit.name = 'shieldOrbit';
  orbit.position.y = BUBBLE_CY;
  orbit.rotation.x = 0.32;
  group.add(orbit);

  const chipGeo = new THREE.OctahedronGeometry(0.022, 0);
  const chipMat = m.emissive('#56d0ff', 2.2);
  const orbitR = BUBBLE_R + 0.08;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const chip = new THREE.Mesh(chipGeo, chipMat);
    chip.name = `shieldOrbitChip_${i}`;
    chip.position.set(Math.cos(a) * orbitR, 0, Math.sin(a) * orbitR);
    orbit.add(chip);
  }

  return group;
}
