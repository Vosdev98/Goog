import * as THREE from 'three';
import type { MaterialLibrary } from '../../MaterialLibrary';

/**
 * Goog — the hero. A rounded translucent lime-green gummy blob, slightly
 * egg-shaped, resting on two rounded foot nubs. Signature feature: two
 * oversized white googly eyes with deep glossy pupils on short stubby stalks.
 * Wide friendly mouth, two tiny side arms, and a candy antenna with a glowing
 * tip.
 *
 * Conventions: +Y up, FORWARD = -Z, origin at ground contact (y=0), grows
 * upward to ~1.4m. The face (eyes, mouth, cheeks) and foot toes all point
 * down -Z so Goog looks in the travel direction.
 */
export function build_goog(m: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = 'goog';

  const gummyBody = m.gummy('#74da4d');
  const gummyDeep = m.gummy('#5cc23a');
  const eyeWhite = m.eyeWhite();
  const dark = m.pupil();
  const lid = m.matte('#52b034', 0.55);

  // -----------------------------------------------------------------------
  // BODY — egg-shaped translucent gummy blob built from a lathe profile so
  // it has an authored, slightly asymmetric silhouette rather than a sphere.
  // -----------------------------------------------------------------------
  const bodyBottom = 0.16; // sits just above the foot nubs
  const bodyTop = 1.18;
  const bodyProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, bodyBottom),
    new THREE.Vector2(0.34, bodyBottom + 0.02),
    new THREE.Vector2(0.5, bodyBottom + 0.14),
    new THREE.Vector2(0.58, 0.42),
    new THREE.Vector2(0.6, 0.6), // widest point low-ish -> bottom-heavy egg
    new THREE.Vector2(0.56, 0.8),
    new THREE.Vector2(0.46, 0.98),
    new THREE.Vector2(0.3, 1.1),
    new THREE.Vector2(0.14, bodyTop - 0.02),
    new THREE.Vector2(0.0, bodyTop),
  ];
  const bodyGeo = new THREE.LatheGeometry(bodyProfile, 24);
  const body = new THREE.Mesh(bodyGeo, gummyBody);
  body.name = 'googBody';
  // Slight squash + lean so it reads as a soft, lively blob.
  body.scale.set(1.04, 1.0, 0.92);
  body.rotation.z = 0.03;
  body.castShadow = true;
  group.add(body);

  // Inner core — a darker, slightly smaller gummy lump that glows through the
  // translucent shell, adding depth so the body isn't a flat single layer.
  const coreGeo = new THREE.SphereGeometry(0.4, 18, 16);
  const core = new THREE.Mesh(coreGeo, gummyDeep);
  core.name = 'googCore';
  core.position.set(0.0, 0.55, 0.02);
  core.scale.set(1.0, 1.05, 0.9);
  group.add(core);

  // A soft highlight cap on top — small translucent bump for a wobbly head.
  const capGeo = new THREE.SphereGeometry(0.2, 16, 14);
  const cap = new THREE.Mesh(capGeo, gummyBody);
  cap.name = 'googCap';
  cap.position.set(-0.02, 1.04, -0.04);
  cap.scale.set(1.1, 0.7, 1.0);
  cap.castShadow = true;
  group.add(cap);

  // -----------------------------------------------------------------------
  // FOOT NUBS — two small rounded gummy feet under the body. Toes point
  // forward (-Z).
  // -----------------------------------------------------------------------
  const footGeo = new THREE.SphereGeometry(0.22, 16, 14);
  const footPositions: Array<[number, number]> = [
    [-0.24, 0.12],
    [0.24, 0.12],
  ];
  footPositions.forEach(([x, z], i) => {
    const foot = new THREE.Mesh(footGeo, gummyBody);
    foot.name = i === 0 ? 'googFootL' : 'googFootR';
    foot.position.set(x, 0.13, -(z + 0.06)); // toe pushed forward (-Z)
    foot.scale.set(1.1, 0.7, 1.25); // flattened, toe forward
    foot.castShadow = true;
    group.add(foot);
  });

  // -----------------------------------------------------------------------
  // EYES — the signature feature. Two oversized googly eyes on short stubby
  // stalks at the upper front (-Z). Each eye = stalk + white sphere + dark
  // pupil + tiny spec highlight, with a thin matte lid arc for expression.
  // -----------------------------------------------------------------------
  const eyeStalkGeo = new THREE.CylinderGeometry(0.07, 0.1, 0.22, 14);
  const eyeWhiteGeo = new THREE.SphereGeometry(0.26, 24, 22);
  const pupilGeo = new THREE.SphereGeometry(0.13, 20, 18);
  const specGeo = new THREE.SphereGeometry(0.045, 10, 10);
  const lidGeo = new THREE.SphereGeometry(0.275, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.42);

  type EyeSpec = { x: number; rot: number; name: string };
  const eyeSpecs: EyeSpec[] = [
    { x: -0.27, rot: 0.16, name: 'L' },
    { x: 0.27, rot: -0.16, name: 'R' },
  ];

  for (const spec of eyeSpecs) {
    const eye = new THREE.Group();
    eye.name = `googEye${spec.name}`;
    eye.position.set(spec.x, 0.96, -0.42); // face front = -Z
    eye.rotation.z = spec.rot;

    // stubby stalk anchoring the eye to the body, angled forward+up
    const stalk = new THREE.Mesh(eyeStalkGeo, gummyBody);
    stalk.name = `googEyeStalk${spec.name}`;
    stalk.position.set(0, -0.14, 0.12); // root tucks back toward the body
    stalk.rotation.x = -0.85;
    stalk.castShadow = true;
    eye.add(stalk);

    // big glossy white
    const white = new THREE.Mesh(eyeWhiteGeo, eyeWhite);
    white.name = `googEyeWhite${spec.name}`;
    white.castShadow = true;
    eye.add(white);

    // upper lid arc — a thin matte cap giving an eager, friendly expression
    const eyeLid = new THREE.Mesh(lidGeo, lid);
    eyeLid.name = `googEyeLid${spec.name}`;
    eyeLid.rotation.x = 0.5;
    eyeLid.rotation.z = spec.rot * 1.5;
    eye.add(eyeLid);

    // deep glossy pupil pushed to the front (-Z), looking slightly inward+down
    const pupil = new THREE.Mesh(pupilGeo, dark);
    pupil.name = `googPupil${spec.name}`;
    pupil.position.set(spec.x > 0 ? -0.05 : 0.05, -0.03, -0.2);
    eye.add(pupil);

    // tiny catchlight spec for life
    const spec2 = new THREE.Mesh(specGeo, m.candy('#ffffff'));
    spec2.name = `googEyeSpec${spec.name}`;
    spec2.position.set((spec.x > 0 ? -0.05 : 0.05) + 0.05, 0.04, -0.29);
    eye.add(spec2);

    group.add(eye);
  }

  // -----------------------------------------------------------------------
  // MOUTH — wide friendly curved smile built from an extruded shape so it is
  // a real geometric arc, not a decal plane. Dark glossy (pupil material).
  // Sits on the front face (-Z).
  // -----------------------------------------------------------------------
  const mouthShape = new THREE.Shape();
  // a smile: outer curve down, inner curve back up to make a banana sliver
  mouthShape.moveTo(-0.26, 0.0);
  mouthShape.bezierCurveTo(-0.12, -0.2, 0.12, -0.2, 0.26, 0.0);
  mouthShape.bezierCurveTo(0.12, -0.1, -0.12, -0.1, -0.26, 0.0);
  const mouthGeo = new THREE.ExtrudeGeometry(mouthShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 12,
  });
  const mouth = new THREE.Mesh(mouthGeo, dark);
  mouth.name = 'googMouth';
  mouth.position.set(0.0, 0.58, -0.5); // front face, depth extrudes back into body
  mouth.rotation.x = 0.18; // tip the smile up toward the camera
  mouth.castShadow = true;
  group.add(mouth);

  // little rosy cheek dabs flanking the mouth for charm
  const cheekGeo = new THREE.SphereGeometry(0.07, 12, 10);
  const cheekMat = m.candy('#ff8fb0');
  ([-0.34, 0.34] as const).forEach((cx, i) => {
    const cheek = new THREE.Mesh(cheekGeo, cheekMat);
    cheek.name = i === 0 ? 'googCheekL' : 'googCheekR';
    cheek.position.set(cx, 0.62, -0.46); // front face (-Z)
    cheek.scale.set(1.2, 0.85, 0.6);
    group.add(cheek);
  });

  // -----------------------------------------------------------------------
  // ARMS — two tiny stubby side arms (tapered nubs) reaching outward, with
  // a small rounded hand tip each.
  // -----------------------------------------------------------------------
  const armGeo = new THREE.CylinderGeometry(0.06, 0.12, 0.34, 14);
  const handGeo = new THREE.SphereGeometry(0.1, 14, 12);
  const armSide: Array<[number, number]> = [
    [-1, -0.32],
    [1, 0.32],
  ];
  armSide.forEach(([dir, tilt], i) => {
    const arm = new THREE.Group();
    arm.name = i === 0 ? 'googArmL' : 'googArmR';
    arm.position.set(dir * 0.56, 0.56, -0.05); // slightly forward of center
    arm.rotation.z = dir * -0.7;
    arm.rotation.x = -0.2; // reach slightly forward (-Z)

    const limb = new THREE.Mesh(armGeo, gummyBody);
    limb.name = `${arm.name}Limb`;
    limb.castShadow = true;
    arm.add(limb);

    const hand = new THREE.Mesh(handGeo, gummyBody);
    hand.name = `${arm.name}Hand`;
    hand.position.set(0, 0.2, 0.0);
    hand.scale.set(1.1, 1.0, 1.1);
    hand.castShadow = true;
    arm.add(hand);

    arm.rotation.y = tilt;
    group.add(arm);
  });

  // -----------------------------------------------------------------------
  // ANTENNA — short candy stalk with an emissive glowing tip. Built as a
  // tube along a gentle curve that leans slightly forward (-Z) for an
  // authored, springy look.
  // -----------------------------------------------------------------------
  const antennaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.02, 1.16, -0.02),
    new THREE.Vector3(0.02, 1.28, -0.04),
    new THREE.Vector3(0.08, 1.36, -0.02),
    new THREE.Vector3(0.06, 1.42, 0.02),
  ]);
  const antennaGeo = new THREE.TubeGeometry(antennaCurve, 16, 0.025, 10, false);
  const antenna = new THREE.Mesh(antennaGeo, m.candy('#ffd23a'));
  antenna.name = 'googAntenna';
  antenna.castShadow = true;
  group.add(antenna);

  // glowing emissive bulb at the tip (trips bloom)
  const bulbGeo = new THREE.SphereGeometry(0.075, 16, 14);
  const bulb = new THREE.Mesh(bulbGeo, m.emissive('#ffe14a', 2.4));
  bulb.name = 'googAntennaTip';
  bulb.position.set(0.06, 1.45, 0.02);
  group.add(bulb);

  // a thin glassy halo around the bulb to catch light
  const haloGeo = new THREE.SphereGeometry(0.1, 14, 12);
  const halo = new THREE.Mesh(haloGeo, m.glass('#fff6c8'));
  halo.name = 'googAntennaHalo';
  halo.position.copy(bulb.position);
  group.add(halo);

  // -----------------------------------------------------------------------
  // GROUND CONTACT — a soft dark disc anchoring Goog to the floor.
  // -----------------------------------------------------------------------
  const contactGeo = new THREE.CircleGeometry(0.5, 24);
  const contact = new THREE.Mesh(contactGeo, m.groundContact('#1f3014'));
  contact.name = 'googContact';
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.002;
  contact.receiveShadow = true;
  group.add(contact);

  return group;
}
