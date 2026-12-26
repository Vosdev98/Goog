import * as THREE from 'three';
import type { MaterialLibrary } from '../../MaterialLibrary';

/**
 * build_donut — a pink-frosted donut standing upright with the hole facing
 * forward (-Z). Layered silhouette:
 *   - dough torus base (matte, golden-brown)
 *   - a slightly larger flattened candy-frosting torus on the upper front face
 *     with an uneven dripping lower edge
 *   - ~12 small candy sprinkle capsules in assorted bright colors
 * Sits on y=0 and extends upward to ~0.78m total height.
 */
export function build_donut(m: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = 'donut';

  // --- Core dimensions -------------------------------------------------------
  // The torus lies in the XY plane so its hole opens along ±Z (faces forward).
  const majorR = 0.26; // ring radius (center of tube from donut center)
  const tubeR = 0.13; // dough tube radius
  const outerR = majorR + tubeR; // 0.39 -> ~0.78m tall once centered
  // Lift so the lowest point of the dough sits on y = 0.
  const centerY = outerR; // 0.39

  // ===========================================================================
  // 1) DOUGH BASE
  // ===========================================================================
  const doughMat = m.matte('#e8b07a', 0.78);
  const doughGeo = new THREE.TorusGeometry(majorR, tubeR, 18, 24);
  const dough = new THREE.Mesh(doughGeo, doughMat);
  dough.name = 'dough';
  dough.castShadow = true;
  // TorusGeometry already lies in XY plane (hole along Z) — no rotation needed.
  group.add(dough);

  // Toasted underside ring: a slightly darker, thinner inner-belly torus tucked
  // behind the dough to read as the baked underside and add tonal depth.
  const bellyMat = m.matte('#cf945e', 0.85);
  const bellyGeo = new THREE.TorusGeometry(majorR, tubeR * 0.97, 12, 24);
  const belly = new THREE.Mesh(bellyGeo, bellyMat);
  belly.name = 'doughBelly';
  belly.castShadow = true;
  belly.position.z = 0.018; // nudge toward the back (+Z), away from the camera
  group.add(belly);

  // ===========================================================================
  // 2) FROSTING — flattened candy torus on the upper FRONT (-Z) face
  // ===========================================================================
  // Slightly larger major radius so it overhangs the dough lip; flattened in Z
  // (squashed) and pulled to the front face so the glaze sits on top/front.
  const frostMat = m.candy('#ff7fb0');
  const frostGeo = new THREE.TorusGeometry(majorR + 0.012, tubeR * 0.92, 16, 24);
  const frosting = new THREE.Mesh(frostGeo, frostMat);
  frosting.name = 'frosting';
  frosting.castShadow = true;
  frosting.scale.set(1.06, 1.06, 0.62); // flatten along Z (front-back)
  frosting.position.z = -tubeR * 0.46; // ride the front face (-Z)
  group.add(frosting);

  // A thin brighter highlight band of frosting just proud of the surface to
  // give the glaze a wet, glossy crest along the very front.
  const crestMat = m.candy('#ff9cc4');
  const crestGeo = new THREE.TorusGeometry(majorR + 0.012, tubeR * 0.5, 12, 24);
  const crest = new THREE.Mesh(crestGeo, crestMat);
  crest.name = 'frostingCrest';
  crest.castShadow = true;
  crest.scale.set(1.05, 1.05, 0.5);
  crest.position.z = -tubeR * 0.78;
  group.add(crest);

  // --- Uneven drips along the lower edge of the frosting ---------------------
  // Each drip is a small teardrop lathe hanging off the outer lower rim,
  // pointing downward, with varied length/width for an uneven, hand-glazed read.
  const dripGroup = new THREE.Group();
  dripGroup.name = 'drips';
  // Build a teardrop profile once and reuse the geometry per drip via scaling.
  const dripProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.052, 0.012),
    new THREE.Vector2(0.07, 0.05),
    new THREE.Vector2(0.062, 0.11),
    new THREE.Vector2(0.04, 0.165),
    new THREE.Vector2(0.018, 0.2),
    new THREE.Vector2(0.0, 0.215),
  ];
  const dripGeo = new THREE.LatheGeometry(dripProfile, 12);

  // Place drips around the lower arc of the rim (angles below the horizon).
  const dripAngles = [-0.45, -0.95, -1.35, -1.75, -2.15, -2.65, -1.05, -2.0];
  const dripScales = [1.15, 0.8, 1.45, 0.95, 1.25, 0.7, 0.6, 1.0];
  for (let i = 0; i < dripAngles.length; i++) {
    const a = dripAngles[i] - Math.PI / 2; // measure from bottom downward sweep
    const s = dripScales[i];
    const drip = new THREE.Mesh(dripGeo, frostMat);
    drip.name = `drip_${i}`;
    drip.castShadow = true;
    // Position on the outer rim, on the front face plane of the frosting.
    const rimR = majorR + tubeR * 0.62;
    drip.position.set(
      Math.cos(a) * rimR,
      Math.sin(a) * rimR,
      -tubeR * 0.5,
    );
    // Lathe points up +Y; flip so the teardrop hangs downward, vary length.
    drip.rotation.z = Math.PI;
    drip.scale.set(0.85 + 0.25 * (i % 2), s, 0.7);
    dripGroup.add(drip);
  }
  group.add(dripGroup);

  // ===========================================================================
  // 3) SPRINKLES — ~12 tiny candy capsules in assorted bright colors
  // ===========================================================================
  const sprinkleGroup = new THREE.Group();
  sprinkleGroup.name = 'sprinkles';
  const sprinkleMats = [
    m.candy('#ffd23f'), // yellow
    m.candy('#37c4ff'), // cyan
    m.candy('#7bdc54'), // green
    m.candy('#ff5d4d'), // red-orange
    m.candy('#b06bff'), // purple
    m.candy('#ffffff'), // white
  ];
  // Shared tiny rounded-cylinder ("capsule") geometry: short cylinder body.
  const sprinkleGeo = new THREE.CylinderGeometry(0.0095, 0.0095, 0.052, 8, 1);

  // Scatter on the visible front frosting face. Each entry: ring-angle (where
  // on the torus ring), tube-angle (around the tube cross-section, biased to
  // the front -Z), and a tumble rotation for the capsule lay.
  const placements: Array<[number, number, number, number]> = [
    // [ringAngle, tubeAngle, spinZ, tiltX]
    [0.35, 1.7, 0.4, 0.2],
    [1.05, 2.0, 1.9, -0.3],
    [1.7, 1.5, 0.9, 0.5],
    [2.4, 1.9, 2.6, 0.1],
    [3.0, 1.6, 0.2, -0.4],
    [3.7, 2.1, 1.4, 0.3],
    [4.3, 1.55, 2.1, -0.2],
    [4.95, 1.95, 0.7, 0.4],
    [5.55, 1.65, 1.2, -0.5],
    [0.7, 2.2, 2.8, 0.0],
    [2.0, 2.25, 0.55, 0.6],
    [5.1, 2.2, 1.7, -0.1],
  ];

  const frostMajor = majorR + 0.012;
  const frostTube = tubeR * 0.92;
  for (let i = 0; i < placements.length; i++) {
    const [ringA, tubeA, spinZ, tiltX] = placements[i];
    const mat = sprinkleMats[i % sprinkleMats.length];
    const s = new THREE.Mesh(sprinkleGeo, mat);
    s.name = `sprinkle_${i}`;
    s.castShadow = true;

    // Surface point of the (flattened) frosting torus.
    const cx = Math.cos(ringA);
    const cy = Math.sin(ringA);
    const ringCenterX = cx * frostMajor * 1.06;
    const ringCenterY = cy * frostMajor * 1.06;
    // Offset out along the tube cross-section toward the front (-Z) face.
    const sx = ringCenterX + cx * Math.cos(tubeA) * frostTube * 1.02;
    const sy = ringCenterY + cy * Math.cos(tubeA) * frostTube * 1.02;
    const sz = -Math.sin(tubeA) * frostTube * 0.62 - 0.006;
    s.position.set(sx, sy, sz);

    // Lay the capsule roughly tangent to the surface with assorted tumble.
    s.rotation.set(Math.PI / 2 + tiltX, 0, spinZ + ringA);
    sprinkleGroup.add(s);
  }
  group.add(sprinkleGroup);

  // ===========================================================================
  // 4) GROUND CONTACT — soft dark patch where the donut meets the floor
  // ===========================================================================
  const contactMat = m.groundContact('#3a2418');
  const contactGeo = new THREE.CircleGeometry(tubeR * 1.25, 16);
  const contact = new THREE.Mesh(contactGeo, contactMat);
  contact.name = 'groundContact';
  contact.rotation.x = -Math.PI / 2;
  // The group's origin is the floor (y = 0); the contact patch sits just above
  // it. The solid meshes below are authored centered on the donut center, so
  // they get lifted by centerY — the contact must NOT be lifted with them.
  contact.position.set(0, 0.002, 0);
  contact.receiveShadow = true;
  group.add(contact);

  // Lift the centered meshes so the dough's lowest point rests on y = 0.
  dough.position.y = centerY;
  belly.position.y = centerY;
  frosting.position.y = centerY;
  crest.position.y = centerY;
  dripGroup.position.y = centerY;
  sprinkleGroup.position.y = centerY;

  return group;
}
