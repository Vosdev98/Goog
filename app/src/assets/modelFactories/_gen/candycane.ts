import * as THREE from 'three';
import type { MaterialLibrary } from '../../MaterialLibrary';

/**
 * Giant J-shaped candy cane world prop (~4m tall).
 *
 * The cane centerline is a single CatmullRomCurve3: a straight shaft rising
 * from y~0 up to the shoulder, then a smooth hook curving over the top.
 * A white candy core tube is built along that curve, and a red barber-pole
 * spiral is wound exactly around the core surface using the curve's Frenet
 * frames so the stripe tracks the bend of the hook. Sugar-glaze sheen,
 * a wrapped ribbon bow, glaze drips, sparkle sprinkles and a snowy contact
 * base round out the silhouette.
 */
export function build_candycane(m: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = 'candycane';

  // ------------------------------------------------------------------
  // Tunables
  // ------------------------------------------------------------------
  const caneRadius = 0.34;          // tube cross-section radius
  const shaftBottomY = 0.06;        // sit just above ground (base sleeve covers gap)
  const shoulderY = 3.05;           // where the straight shaft ends and the hook begins
  const hookRadius = 0.78;          // radius of the J hook arc
  const tubularSegments = 220;      // along the curve
  const radialSegments = 20;        // around the tube

  // ------------------------------------------------------------------
  // 1. Build the J centerline.
  //    Straight run up the +Y axis, then a hook that arcs forward (-Z) and
  //    curves back down. Kept in the X=0 plane, hooking toward -Z (FORWARD).
  // ------------------------------------------------------------------
  const pts: THREE.Vector3[] = [];
  // Straight shaft (slight, deliberate lean for character)
  const leanX = 0.05;
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const y = THREE.MathUtils.lerp(shaftBottomY + caneRadius, shoulderY, t);
    pts.push(new THREE.Vector3(leanX * t, y, 0));
  }
  // Hook: half-circle arc in the Y-Z plane, sweeping from the shoulder over
  // the top and down the far side. Center of the arc sits above the shoulder.
  const hookCenter = new THREE.Vector3(leanX, shoulderY, -hookRadius);
  const hookTurns = 18;
  for (let i = 1; i <= hookTurns; i++) {
    const a = (i / hookTurns) * Math.PI * 1.08; // a touch past 180deg for a tucked tip
    const z = hookCenter.z + Math.cos(a) * hookRadius;
    const y = hookCenter.y + Math.sin(a) * hookRadius;
    pts.push(new THREE.Vector3(hookCenter.x, y, z));
  }

  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);

  // ------------------------------------------------------------------
  // 2. White candy core tube along the curve.
  // ------------------------------------------------------------------
  const coreGeo = new THREE.TubeGeometry(curve, tubularSegments, caneRadius, radialSegments, false);
  const core = new THREE.Mesh(coreGeo, m.candy('#ffffff'));
  core.name = 'caneCore';
  core.castShadow = true;
  core.receiveShadow = true;
  group.add(core);

  // ------------------------------------------------------------------
  // 3. Red barber-pole spiral wound around the core surface.
  //    Sample the curve, build a Frenet frame at each step, and offset the
  //    spiral centerline onto the tube surface at a rotating angle. Then
  //    run a thin red tube along that helical path so it reads as a true
  //    spiral stripe rather than stacked rings.
  // ------------------------------------------------------------------
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const stripeStandoff = caneRadius * 0.9;   // ride proud of the surface so the stripe shows
  const stripeRadius = caneRadius * 0.42;    // chunky stripe
  const twists = 13;                         // number of times the stripe wraps the cane
  const buildHelix = (phase: number): THREE.Vector3[] => {
    const helix: THREE.Vector3[] = [];
    for (let i = 0; i <= tubularSegments; i++) {
      const u = i / tubularSegments;
      const center = curve.getPointAt(u);
      const normal = frames.normals[Math.min(i, tubularSegments - 1)];
      const binormal = frames.binormals[Math.min(i, tubularSegments - 1)];
      const angle = u * Math.PI * 2 * twists + phase;
      const off = new THREE.Vector3()
        .addScaledVector(normal, Math.cos(angle) * stripeStandoff)
        .addScaledVector(binormal, Math.sin(angle) * stripeStandoff);
      helix.push(center.clone().add(off));
    }
    return helix;
  };

  // Two interleaved red strands for a fuller stripe wrap (180deg apart).
  const redMat = m.candy('#ff3344');
  for (let s = 0; s < 2; s++) {
    const helixCurve = new THREE.CatmullRomCurve3(buildHelix(s * Math.PI), false, 'catmullrom', 0.5);
    const stripeGeo = new THREE.TubeGeometry(helixCurve, tubularSegments, stripeRadius, 12, false);
    const stripe = new THREE.Mesh(stripeGeo, redMat);
    stripe.name = s === 0 ? 'redStripeA' : 'redStripeB';
    stripe.castShadow = true;
    group.add(stripe);
  }

  // Thin clear sugar-glaze sheen sleeve over the whole cane (subtle gloss bump).
  const glazeGeo = new THREE.TubeGeometry(curve, tubularSegments, caneRadius * 1.04, radialSegments, false);
  const glaze = new THREE.Mesh(glazeGeo, m.glass('#fff3f6'));
  glaze.name = 'sugarGlaze';
  group.add(glaze);

  // ------------------------------------------------------------------
  // 4. End caps — rounded candy domes at both tips.
  // ------------------------------------------------------------------
  const capGeo = new THREE.SphereGeometry(caneRadius, radialSegments, 14);
  const bottomTip = curve.getPointAt(0);
  const bottomCap = new THREE.Mesh(capGeo, m.candy('#ffffff'));
  bottomCap.name = 'bottomCap';
  bottomCap.position.copy(bottomTip);
  bottomCap.castShadow = true;
  group.add(bottomCap);

  const topTip = curve.getPointAt(1);
  const topCap = new THREE.Mesh(capGeo, m.candy('#ff3344'));
  topCap.name = 'topCap';
  topCap.position.copy(topTip);
  topCap.scale.setScalar(1.02);
  topCap.castShadow = true;
  group.add(topCap);

  // ------------------------------------------------------------------
  // 5. Wrapped ribbon bow near the shoulder (asymmetry + accent).
  // ------------------------------------------------------------------
  const bow = new THREE.Group();
  bow.name = 'ribbonBow';
  const bowY = shoulderY - 0.55;
  bow.position.set(leanX, bowY, 0);

  const ribbonMat = m.candy('#2fb85a');
  const knotMat = m.candy('#1f7d3e');

  // Knot wrap ring around the cane.
  const knotGeo = new THREE.TorusGeometry(caneRadius * 1.12, caneRadius * 0.28, 12, 24);
  const knot = new THREE.Mesh(knotGeo, knotMat);
  knot.name = 'bowKnot';
  knot.rotation.x = Math.PI / 2;
  knot.castShadow = true;
  bow.add(knot);

  // Two loops of the bow built from a flat extruded ribbon shape, mirrored.
  const loopShape = new THREE.Shape();
  loopShape.moveTo(0, 0);
  loopShape.bezierCurveTo(0.18, 0.42, 0.78, 0.5, 0.86, 0.04);
  loopShape.bezierCurveTo(0.92, -0.4, 0.34, -0.42, 0, 0);
  const loopGeo = new THREE.ExtrudeGeometry(loopShape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  for (let i = 0; i < 2; i++) {
    const loop = new THREE.Mesh(loopGeo, ribbonMat);
    loop.name = i === 0 ? 'bowLoopRight' : 'bowLoopLeft';
    const dir = i === 0 ? 1 : -1;
    loop.scale.set(dir * 0.9, 0.9, 1);
    loop.position.set(dir * caneRadius * 0.9, 0.04, 0.02);
    loop.rotation.z = dir * -0.15;
    loop.castShadow = true;
    bow.add(loop);
  }

  // Two dangling ribbon tails (extruded curved strips).
  const tailShape = new THREE.Shape();
  tailShape.moveTo(-0.07, 0);
  tailShape.lineTo(0.07, 0);
  tailShape.lineTo(0.13, -0.62);
  tailShape.lineTo(0.0, -0.74);
  tailShape.lineTo(-0.13, -0.62);
  tailShape.lineTo(-0.07, 0);
  const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 1,
  });
  for (let i = 0; i < 2; i++) {
    const tail = new THREE.Mesh(tailGeo, ribbonMat);
    tail.name = i === 0 ? 'bowTailRight' : 'bowTailLeft';
    const dir = i === 0 ? 1 : -1;
    tail.position.set(dir * 0.12, -caneRadius * 0.6, 0.05);
    tail.rotation.z = dir * 0.32;
    tail.castShadow = true;
    bow.add(tail);
  }
  group.add(bow);

  // ------------------------------------------------------------------
  // 6. Glaze drips running down the lower shaft (lathe teardrops).
  // ------------------------------------------------------------------
  const dripProfile: THREE.Vector2[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const y = t * 0.5;                                  // 0 (tip) -> 0.5 (top, attached)
    const r = Math.sin(t * Math.PI * 0.78) * 0.12 + 0.015;
    dripProfile.push(new THREE.Vector2(r, y));
  }
  const dripGeo = new THREE.LatheGeometry(dripProfile, 12);
  const glazeWhite = m.candy('#fff0f4');
  const dripPlacements: Array<[number, number, number]> = [
    [0.22, 0.95, 0.7],
    [-0.18, 1.6, 0.55],
    [0.26, 2.35, 0.85],
    [-0.12, 0.55, 0.45],
  ];
  for (let i = 0; i < dripPlacements.length; i++) {
    const [angle, y, scale] = dripPlacements[i];
    const drip = new THREE.Mesh(dripGeo, glazeWhite);
    drip.name = `glazeDrip${i}`;
    const rad = caneRadius * 0.96;
    drip.position.set(leanX + Math.sin(angle) * rad, y, Math.cos(angle) * rad - 0);
    drip.rotation.x = Math.PI;                          // teardrop points down
    drip.scale.setScalar(scale);
    drip.castShadow = true;
    group.add(drip);
  }

  // ------------------------------------------------------------------
  // 7. Sugar sparkle sprinkles (tiny emissive + candy dots, instanced).
  // ------------------------------------------------------------------
  const sprinkleGeo = new THREE.IcosahedronGeometry(0.045, 0);
  const sprinkleColors = ['#ffffff', '#ffe27a', '#7ad0ff'];
  const sprinkleCounts = [22, 14, 14];
  for (let c = 0; c < sprinkleColors.length; c++) {
    const mat = c === 0 ? m.emissive('#fff6cf', 1.6) : m.candy(sprinkleColors[c]);
    const inst = new THREE.InstancedMesh(sprinkleGeo, mat, sprinkleCounts[c]);
    inst.name = `sprinkles${c}`;
    inst.castShadow = true;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < sprinkleCounts[c]; i++) {
      const u = ((i * 2.399963 + c * 0.7) % 1);          // golden-angle-ish spread along curve
      const center = curve.getPointAt(u);
      const idx = Math.min(Math.floor(u * tubularSegments), tubularSegments - 1);
      const normal = frames.normals[idx];
      const binormal = frames.binormals[idx];
      const angle = i * 1.61803 + c * 2.1;
      const off = new THREE.Vector3()
        .addScaledVector(normal, Math.cos(angle) * caneRadius * 1.02)
        .addScaledVector(binormal, Math.sin(angle) * caneRadius * 1.02);
      dummy.position.copy(center).add(off);
      dummy.rotation.set(angle, angle * 0.5, angle * 0.3);
      const s = 0.7 + ((i * 13) % 7) / 10;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  }

  // ------------------------------------------------------------------
  // 8. Snowy contact base — sleeve + soft mound so the cane plants in snow.
  // ------------------------------------------------------------------
  const snowProfile: THREE.Vector2[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const y = t * 0.34;
    const r = (1 - Math.pow(t, 1.7)) * 0.78 + caneRadius * 0.9;
    snowProfile.push(new THREE.Vector2(r, y));
  }
  const snowGeo = new THREE.LatheGeometry(snowProfile, 28);
  const snow = new THREE.Mesh(snowGeo, m.matte('#eef4ff', 0.95));
  snow.name = 'snowBase';
  snow.position.set(0, 0, 0);
  snow.castShadow = true;
  snow.receiveShadow = true;
  group.add(snow);

  // Dark contact disc beneath for grounding.
  const contactGeo = new THREE.CircleGeometry(1.05, 28);
  const contact = new THREE.Mesh(contactGeo, m.groundContact('#1b2330'));
  contact.name = 'collisionContact';
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.012;
  contact.receiveShadow = true;
  group.add(contact);

  return group;
}
