import * as THREE from 'three';
import type { MaterialLibrary } from '../../MaterialLibrary';

/**
 * build_turbo — Turbo power-up.
 *
 * An upright rounded coin/disc standing on a small stand, with a bold
 * extruded lightning-bolt symbol embossed on the front face and a pair of
 * swept-back energy fins. The leaning disc + raked fins read as SPEED.
 *
 * Conventions: +Y up, FORWARD = -Z, origin on the ground at y=0, ~0.8m tall.
 */
export function build_turbo(m: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = 'turbo';

  // -------------------------------------------------------------------------
  // Shared palette
  // -------------------------------------------------------------------------
  const shellMat = m.candy('#1b2b4a'); // deep glossy navy coin body
  const rimMat = m.metal('#9fb4d8', 0.3); // brushed bezel ring
  const innerMat = m.candy('#24407a'); // recessed inner face (lighter)
  const boltMat = m.emissive('#ffe14a', 2.9); // hero lightning glow
  const finGlowMat = m.emissive('#4fd6ff', 2.4); // cool speed accent on fins
  const finPlateMat = m.metal('#16243f', 0.35); // dark fin plate
  const standMat = m.metal('#283a5c', 0.45); // support stand
  const boltCap = m.candy('#fff2ad'); // pale highlight chip on the bolt
  const contactMat = m.groundContact('#0a1120');

  // The whole disc assembly leans back slightly so the face tips toward the
  // camera — a static "ready to launch" rake.
  const disc = new THREE.Group();
  disc.name = 'discAssembly';
  disc.position.y = 0.46;
  disc.rotation.x = -0.16;
  group.add(disc);

  // -------------------------------------------------------------------------
  // Coin body — beveled lathe profile gives a rounded pillowed disc rather
  // than a flat cylinder. Profile is the half cross-section (x = radius from
  // axis, y = thickness offset) revolved about the local Y axis; we then lay
  // the disc flat onto the vertical plane.
  // -------------------------------------------------------------------------
  const R = 0.36; // coin radius
  const half = 0.075; // half-thickness at center
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, half * 0.92),
    new THREE.Vector2(0.12, half * 0.98),
    new THREE.Vector2(0.24, half),
    new THREE.Vector2(R - 0.05, half * 0.86),
    new THREE.Vector2(R - 0.012, half * 0.45),
    new THREE.Vector2(R, 0.0), // rounded edge
    new THREE.Vector2(R - 0.012, -half * 0.45),
    new THREE.Vector2(R - 0.05, -half * 0.86),
    new THREE.Vector2(0.24, -half),
    new THREE.Vector2(0.12, -half * 0.98),
    new THREE.Vector2(0.0, -half * 0.92),
  ];
  const bodyGeo = new THREE.LatheGeometry(profile, 24);
  const body = new THREE.Mesh(bodyGeo, shellMat);
  body.name = 'coinBody';
  // Lathe axis is +Y; rotate so the disc faces forward (-Z), flat side to camera.
  body.rotation.x = Math.PI / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  disc.add(body);

  // -------------------------------------------------------------------------
  // Bezel ring — a metallic torus hugging the rim for a coin-edge read.
  // -------------------------------------------------------------------------
  const bezelGeo = new THREE.TorusGeometry(R - 0.018, 0.03, 12, 40);
  const bezel = new THREE.Mesh(bezelGeo, rimMat);
  bezel.name = 'bezelRing';
  bezel.castShadow = true;
  disc.add(bezel);

  // Edge speed-notches around the rim — small chrome chips suggesting a
  // ratcheting turbo wheel. Instanced for cheap repetition.
  const notchGeo = new THREE.BoxGeometry(0.022, 0.05, 0.05);
  const notchMat = m.chrome();
  const notchCount = 18;
  const notches = new THREE.InstancedMesh(notchGeo, notchMat, notchCount);
  notches.name = 'rimNotches';
  notches.castShadow = true;
  const tmp = new THREE.Object3D();
  for (let i = 0; i < notchCount; i++) {
    const a = (i / notchCount) * Math.PI * 2;
    tmp.position.set(Math.cos(a) * (R - 0.01), Math.sin(a) * (R - 0.01), 0);
    tmp.rotation.set(0, 0, a);
    tmp.updateMatrix();
    notches.setMatrixAt(i, tmp.matrix);
  }
  notches.instanceMatrix.needsUpdate = true;
  disc.add(notches);

  // -------------------------------------------------------------------------
  // Recessed front face — a slightly raised inner disc (front = -Z) that the
  // bolt sits on, giving the front a layered medallion look.
  // -------------------------------------------------------------------------
  const innerGeo = new THREE.CylinderGeometry(R - 0.06, R - 0.06, 0.02, 32);
  const inner = new THREE.Mesh(innerGeo, innerMat);
  inner.name = 'innerFace';
  inner.rotation.x = Math.PI / 2;
  inner.position.z = -half + 0.005;
  inner.castShadow = true;
  disc.add(inner);

  // Thin emissive accent ring inset on the front face for a charged read.
  const accentGeo = new THREE.TorusGeometry(R - 0.085, 0.008, 8, 40);
  const accent = new THREE.Mesh(accentGeo, finGlowMat);
  accent.name = 'frontAccentRing';
  accent.position.z = -half - 0.004;
  disc.add(accent);

  // -------------------------------------------------------------------------
  // Lightning-bolt symbol — authored Shape, extruded with a bevel, mounted
  // proud of the front face. The jagged asymmetric zig-zag is the speed read.
  // -------------------------------------------------------------------------
  const bolt = new THREE.Shape();
  bolt.moveTo(0.07, 0.2);
  bolt.lineTo(-0.085, 0.02);
  bolt.lineTo(-0.01, 0.02);
  bolt.lineTo(-0.06, -0.2);
  bolt.lineTo(0.095, 0.03);
  bolt.lineTo(0.02, 0.03);
  bolt.lineTo(0.08, 0.2);
  bolt.closePath();

  const boltGeo = new THREE.ExtrudeGeometry(bolt, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 2,
    steps: 1,
  });
  // Extrude grows along +Z; we want the bolt to face the camera (-Z), so flip.
  boltGeo.rotateY(Math.PI);
  boltGeo.center();
  const boltMesh = new THREE.Mesh(boltGeo, boltMat);
  boltMesh.name = 'lightningBolt';
  boltMesh.position.set(0, 0, -half - 0.05);
  boltMesh.castShadow = true;
  disc.add(boltMesh);

  // Pale highlight chip sitting on the upper limb of the bolt for layered pop.
  const chip = new THREE.Shape();
  chip.moveTo(0.05, 0.16);
  chip.lineTo(-0.04, 0.04);
  chip.lineTo(0.0, 0.04);
  chip.lineTo(0.045, 0.16);
  chip.closePath();
  const chipGeo = new THREE.ExtrudeGeometry(chip, {
    depth: 0.015,
    bevelEnabled: false,
    steps: 1,
  });
  chipGeo.rotateY(Math.PI);
  chipGeo.center();
  const chipMesh = new THREE.Mesh(chipGeo, boltCap);
  chipMesh.name = 'boltHighlight';
  chipMesh.position.set(0.01, 0.03, -half - 0.085);
  disc.add(chipMesh);

  // -------------------------------------------------------------------------
  // Energy fins — two swept-back winglets flanking the disc. An extruded
  // tapered plate with a glowing leading edge. Mirrored left/right but raked
  // for an asymmetric "in motion" feel.
  // -------------------------------------------------------------------------
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(0.26, 0.06);
  finShape.lineTo(0.34, 0.0);
  finShape.lineTo(0.3, -0.07);
  finShape.lineTo(0.04, -0.11);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
    steps: 1,
  });
  finGeo.center();

  // Slim glowing leading-edge strip that rides the front of each fin.
  const finEdgeGeo = new THREE.BoxGeometry(0.3, 0.018, 0.012);

  const makeFin = (side: 1 | -1): THREE.Group => {
    const fin = new THREE.Group();
    fin.name = side > 0 ? 'finRight' : 'finLeft';

    const plate = new THREE.Mesh(finGeo, finPlateMat);
    plate.name = 'finPlate';
    plate.castShadow = true;
    fin.add(plate);

    const edge = new THREE.Mesh(finEdgeGeo, finGlowMat);
    edge.name = 'finEdge';
    edge.position.set(0.0, 0.045, 0.02);
    edge.rotation.z = side > 0 ? 0.12 : -0.12;
    fin.add(edge);

    // Position out to the side of the disc, swept back (+Z) and raked up.
    fin.position.set(side * (R + 0.02), 0.04, 0.06);
    fin.rotation.y = side > 0 ? -0.5 : 0.5; // toe back
    fin.rotation.z = side > 0 ? -0.28 : 0.28; // rake up
    fin.scale.setScalar(0.92);
    return fin;
  };

  disc.add(makeFin(1));
  disc.add(makeFin(-1));

  // Small upper crest fin on top of the disc for vertical silhouette interest.
  const crest = new THREE.Mesh(finGeo, finPlateMat);
  crest.name = 'crestFin';
  crest.scale.set(0.6, 0.6, 0.6);
  crest.position.set(0.02, R + 0.02, 0.04);
  crest.rotation.set(0.2, Math.PI / 2, 0.15);
  crest.castShadow = true;
  disc.add(crest);
  const crestEdge = new THREE.Mesh(finEdgeGeo, finGlowMat);
  crestEdge.name = 'crestEdge';
  crestEdge.scale.set(0.55, 1, 1);
  crestEdge.position.set(0.02, R + 0.05, 0.06);
  crestEdge.rotation.set(0, Math.PI / 2, 0.15);
  disc.add(crestEdge);

  // -------------------------------------------------------------------------
  // Support stand — a forked bracket cradling the disc and meeting the ground.
  // -------------------------------------------------------------------------
  const stand = new THREE.Group();
  stand.name = 'stand';
  group.add(stand);

  // Central post (slightly raked back to match the disc lean).
  const postGeo = new THREE.CylinderGeometry(0.045, 0.07, 0.34, 14);
  const post = new THREE.Mesh(postGeo, standMat);
  post.name = 'standPost';
  post.position.set(0, 0.18, 0.04);
  post.rotation.x = 0.16;
  post.castShadow = true;
  stand.add(post);

  // Two angled cradle arms reaching from the post up to the disc edge.
  const armGeo = new THREE.CylinderGeometry(0.022, 0.03, 0.26, 10);
  const armOffsets: ReadonlyArray<1 | -1> = [1, -1];
  for (const s of armOffsets) {
    const arm = new THREE.Mesh(armGeo, standMat);
    arm.name = s > 0 ? 'cradleArmRight' : 'cradleArmLeft';
    arm.position.set(s * 0.12, 0.34, 0.03);
    arm.rotation.z = s * 0.55;
    arm.rotation.x = 0.12;
    arm.castShadow = true;
    stand.add(arm);
  }

  // Glowing energy collar where the post meets the disc.
  const collarGeo = new THREE.TorusGeometry(0.06, 0.016, 8, 20);
  const collar = new THREE.Mesh(collarGeo, finGlowMat);
  collar.name = 'energyCollar';
  collar.position.set(0, 0.36, 0.02);
  collar.rotation.x = Math.PI / 2 + 0.16;
  stand.add(collar);

  // -------------------------------------------------------------------------
  // Base plate + ground contact shadow disc.
  // -------------------------------------------------------------------------
  const baseGeo = new THREE.CylinderGeometry(0.17, 0.2, 0.06, 20);
  const base = new THREE.Mesh(baseGeo, standMat);
  base.name = 'basePlate';
  base.position.y = 0.03;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Thin emissive ground ring on the base — the power-up "active" tell.
  const baseRingGeo = new THREE.TorusGeometry(0.16, 0.012, 8, 28);
  const baseRing = new THREE.Mesh(baseRingGeo, boltMat);
  baseRing.name = 'baseGlowRing';
  baseRing.position.y = 0.062;
  baseRing.rotation.x = Math.PI / 2;
  group.add(baseRing);

  const contactGeo = new THREE.CircleGeometry(0.24, 24);
  const contact = new THREE.Mesh(contactGeo, contactMat);
  contact.name = 'groundContact';
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.002;
  contact.receiveShadow = true;
  group.add(contact);

  return group;
}
