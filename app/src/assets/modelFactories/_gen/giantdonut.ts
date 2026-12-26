import * as THREE from 'three';
import type { MaterialLibrary } from '../../MaterialLibrary';

/**
 * build_giantdonut — a ~3m-tall decorative background donut landmark.
 *
 * An upright torus (FORWARD = -Z, ring face toward the camera) seated on y=0.
 * Layered silhouette: matte dough torus, a darker baked seam, a glossy candy
 * frosting cap with hanging lathe drips, scattered capsule sprinkles, a sugar
 * sheen band, plus a squashed ground-rest nub and a soft contact-shadow disc
 * so the giant ring reads as resting on the floor.
 *
 * The whole assembly is built around a local center, then measured and seated
 * so its lowest solid point lands at y~0 and the crown tops out near ~3m.
 */
export function build_giantdonut(m: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = 'giantDonut';

  // --- Proportions ---------------------------------------------------------
  // Sized so that, after seating, the top of the ring sits at ~3m.
  const ringRadius = 0.9; // center-of-tube radius
  const tubeRadius = 0.4; // dough thickness
  const k = tubeRadius / 0.6; // detail scale factor (drips/sprinkles track tube)
  const centerY = ringRadius + tubeRadius; // provisional lift before final seat

  // Ring assembly (everything that should be seated together).
  const ring = new THREE.Group();
  ring.name = 'donutRing';
  ring.position.y = centerY;
  ring.rotation.x = -0.08; // lean back a hair so the frosting catches light
  ring.rotation.z = 0.05;
  group.add(ring);

  // --- Dough torus ---------------------------------------------------------
  const doughGeo = new THREE.TorusGeometry(ringRadius, tubeRadius, 20, 40);
  const dough = new THREE.Mesh(doughGeo, m.matte('#e8b07a', 0.78));
  dough.name = 'dough';
  dough.castShadow = true;
  dough.receiveShadow = true;
  ring.add(dough);

  // Slightly darker baked underside ring, nudged back to read as a shaded seam.
  const underGeo = new THREE.TorusGeometry(ringRadius, tubeRadius * 0.97, 16, 36);
  const under = new THREE.Mesh(underGeo, m.matte('#c98a52', 0.9));
  under.name = 'doughShade';
  under.position.z = -0.06;
  under.castShadow = true;
  ring.add(under);

  // --- Frosting cap --------------------------------------------------------
  // A second torus, flattened on the front face and pushed forward (+Z) so it
  // caps the dough like poured icing.
  const frostColor = '#46d0ff';
  const frostMat = m.candy(frostColor);
  const frostGeo = new THREE.TorusGeometry(ringRadius, tubeRadius * 0.82, 18, 40);
  const frosting = new THREE.Mesh(frostGeo, frostMat);
  frosting.name = 'frosting';
  frosting.position.z = 0.16 * k;
  frosting.scale.set(1.02, 1.02, 0.82);
  frosting.castShadow = true;
  ring.add(frosting);

  // Glaze sheen band: a thin brighter torus skimming the frosting crown.
  const sheenGeo = new THREE.TorusGeometry(ringRadius, tubeRadius * 0.5, 14, 36);
  const sheen = new THREE.Mesh(sheenGeo, m.candy('#bff0ff'));
  sheen.name = 'frostingSheen';
  sheen.position.z = 0.42 * k;
  sheen.scale.set(1.0, 1.0, 0.5);
  ring.add(sheen);

  // --- Frosting drips ------------------------------------------------------
  // Lathe teardrops hanging off the lower outer rim of the frosting.
  const dripProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.0 * k, 0.0 * k),
    new THREE.Vector2(0.1 * k, 0.02 * k),
    new THREE.Vector2(0.16 * k, 0.16 * k),
    new THREE.Vector2(0.13 * k, 0.4 * k),
    new THREE.Vector2(0.07 * k, 0.66 * k),
    new THREE.Vector2(0.0 * k, 0.78 * k),
  ];
  const dripGeo = new THREE.LatheGeometry(dripProfile, 14);
  const dripCount = 9;
  const dripOuter = ringRadius + tubeRadius * 0.74;
  for (let i = 0; i < dripCount; i++) {
    // Spread drips across the lower arc of the ring (front face, hanging down).
    const t = i / (dripCount - 1);
    const ang = Math.PI + 0.55 + t * (Math.PI - 1.1); // lower arc of the ring
    const len = 0.5 + ((i * 7) % 5) * 0.16; // varied drip length
    const drip = new THREE.Mesh(dripGeo, frostMat);
    drip.name = `frostingDrip${i}`;
    drip.position.set(Math.cos(ang) * dripOuter, Math.sin(ang) * dripOuter, 0.18 * k);
    drip.rotation.x = Math.PI; // point the teardrop tip downward/outward
    drip.scale.set(1.0, len, 1.0);
    drip.castShadow = true;
    ring.add(drip);
  }

  // --- Sprinkles -----------------------------------------------------------
  // Big capsule sprinkles laid flat onto the frosting crown, scattered around
  // the front face. Reuse one geometry; vary color/position/rotation.
  const sprinkleGeo = new THREE.CapsuleGeometry(0.075 * k, 0.34 * k, 4, 8);
  const sprinkleColors = ['#ff5d9e', '#ffd24a', '#b06bff', '#5ef08a', '#ff7a3d', '#ffffff'];
  const sprinkleMats = sprinkleColors.map((c) => m.candy(c));
  const sprinkleCount = 22;
  const crownRadius = ringRadius; // sprinkles sit on the tube crown
  for (let i = 0; i < sprinkleCount; i++) {
    // Distribute around the ring (offset so they dot the whole crown).
    const ang = (i / sprinkleCount) * Math.PI * 2 + (i % 3) * 0.21;
    // Offset across the tube cross-section so they dot the whole crown.
    const radialJitter = ((i * 13) % 7) / 7 - 0.5; // -0.5..0.5
    const r = crownRadius + radialJitter * tubeRadius * 0.7;
    const px = Math.cos(ang) * r;
    const py = Math.sin(ang) * r;
    // Push out to the frosting surface (front of the ring).
    const pz = (0.42 + (((i * 5) % 4) / 4) * 0.12) * k;
    const s = new THREE.Mesh(sprinkleGeo, sprinkleMats[i % sprinkleMats.length]);
    s.name = `sprinkle${i}`;
    s.position.set(px, py, pz);
    // Lay flat-ish on the surface, with playful in-plane spin.
    s.rotation.z = ang + (i % 5) * 0.9;
    s.rotation.x = Math.PI / 2 + radialJitter * 0.5;
    const scl = 0.85 + ((i * 3) % 5) * 0.12;
    s.scale.setScalar(scl);
    s.castShadow = true;
    ring.add(s);
  }

  // A few oversized hero sprinkles for landmark punch.
  const heroSprinkleGeo = new THREE.CapsuleGeometry(0.12 * k, 0.5 * k, 4, 8);
  const heroPositions: Array<[number, string]> = [
    [0.4, '#ff5d9e'],
    [2.2, '#ffd24a'],
    [4.0, '#b06bff'],
    [5.3, '#5ef08a'],
  ];
  for (let i = 0; i < heroPositions.length; i++) {
    const [ang, col] = heroPositions[i];
    const px = Math.cos(ang) * crownRadius;
    const py = Math.sin(ang) * crownRadius;
    const s = new THREE.Mesh(heroSprinkleGeo, m.candy(col));
    s.name = `heroSprinkle${i}`;
    s.position.set(px, py, 0.5 * k);
    s.rotation.z = ang + 0.6;
    s.rotation.x = Math.PI / 2;
    s.castShadow = true;
    ring.add(s);
  }

  // --- Ground contact nub --------------------------------------------------
  // Small squashed wedge where the giant ring kisses the floor.
  const restGeo = new THREE.SphereGeometry(0.55 * k, 16, 12);
  const rest = new THREE.Mesh(restGeo, m.matte('#c98a52', 0.95));
  rest.name = 'groundRest';
  rest.position.set(0.05, 0.28 * k, 0.0);
  rest.scale.set(1.25, 0.5, 1.1);
  rest.castShadow = true;
  rest.receiveShadow = true;
  group.add(rest);

  // --- Seat to ground ------------------------------------------------------
  // Measure the assembled solids and shift the whole group so the lowest point
  // rests at y~0 (origin at ground), top ends up near ~3m.
  group.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(group);
  group.position.y -= bounds.min.y;

  // --- Contact shadow ------------------------------------------------------
  // Soft contact disc, parented to the group AFTER seating so it stays pinned
  // to the floor regardless of the seat offset.
  const contactGeo = new THREE.CircleGeometry(ringRadius + tubeRadius + 0.45, 28);
  const contact = new THREE.Mesh(contactGeo, m.groundContact('#1a1208'));
  contact.name = 'contactShadow';
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.01 - group.position.y; // local y so world y ~= 0.01
  contact.scale.set(1.0, 0.7, 1.0);
  contact.receiveShadow = true;
  group.add(contact);

  return group;
}
