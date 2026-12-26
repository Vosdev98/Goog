import * as THREE from 'three';
import type { MaterialLibrary } from '../../MaterialLibrary';

/**
 * Giant lollipop world prop (~4.2m tall).
 *
 * A thin white plastic stick planted at the origin rises to a large round
 * swirl-candy head that faces the camera (-Z). The spiral is approximated by
 * a stack of concentric annular arc bands in two alternating candy colors,
 * laid over a gently domed candy disc so the head reads as solid hard candy.
 * A twisted cellophane wrapper knot crowns the top for a "just unwrapped"
 * silhouette. Built as a tall, readable background landmark.
 */
export function build_lollipop(m: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = 'lollipop';

  // Palette ----------------------------------------------------------------
  const stickColor = '#fdf3ea';
  const swirlA = '#ff4d8d'; // hot strawberry
  const swirlB = '#fff4f8'; // creamy white
  const swirlC = '#ffd23f'; // sunshine accent
  const trimColor = '#ff6fa6';
  const wrapColor = '#cfeeff';

  // Layout constants -------------------------------------------------------
  const stickTop = 2.45; // where the stick meets the head
  const headCenterY = 3.28; // head pivot height
  const headRadius = 0.92; // outer candy radius
  const headDepth = 0.34; // half-thickness of the candy puck
  const headFaceZ = -1; // candy face points toward -Z (camera/forward)

  // -----------------------------------------------------------------------
  // 1. Ground contact pad — a small dark disc the stick presses into.
  // -----------------------------------------------------------------------
  const padGeo = new THREE.CylinderGeometry(0.26, 0.34, 0.12, 20);
  const pad = new THREE.Mesh(padGeo, m.groundContact('#2a2230'));
  pad.position.y = 0.06;
  pad.name = 'groundPad';
  pad.castShadow = true;
  group.add(pad);

  // -----------------------------------------------------------------------
  // 2. Stick — a thin white plastic rod, lathed so it tapers and rounds at
  //    the very top where it disappears into the candy.
  // -----------------------------------------------------------------------
  const stickProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.08),
    new THREE.Vector2(0.085, 0.1),
    new THREE.Vector2(0.092, 0.6),
    new THREE.Vector2(0.088, 1.6),
    new THREE.Vector2(0.082, stickTop - 0.18),
    new THREE.Vector2(0.078, stickTop + 0.05),
    new THREE.Vector2(0.05, stickTop + 0.16),
    new THREE.Vector2(0.0, stickTop + 0.18),
  ];
  const stickGeo = new THREE.LatheGeometry(stickProfile, 18);
  const stick = new THREE.Mesh(stickGeo, m.plastic(stickColor));
  stick.name = 'stick';
  stick.castShadow = true;
  group.add(stick);

  // Subtle pearl band where the wrapper used to be twisted onto the stick.
  const collarGeo = new THREE.TorusGeometry(0.1, 0.028, 10, 20);
  const collar = new THREE.Mesh(collarGeo, m.candy(trimColor));
  collar.rotation.x = Math.PI / 2;
  collar.position.y = stickTop - 0.32;
  collar.name = 'stickCollar';
  collar.castShadow = true;
  group.add(collar);

  // -----------------------------------------------------------------------
  // 3. Candy head assembly. Everything below lives under `head` so the whole
  //    disc could be tilted to face the camera as one unit.
  // -----------------------------------------------------------------------
  const head = new THREE.Group();
  head.name = 'candyHead';
  head.position.y = headCenterY;
  // Tip the puck back a touch so the swirl face angles up toward the viewer.
  head.rotation.x = -0.12;
  group.add(head);

  // 3a. Domed candy body — a lathe puck giving the head real thickness and a
  //     rounded rim, so it is never a flat coin.
  const puckProfile: THREE.Vector2[] = [];
  const puckSteps = 14;
  for (let i = 0; i <= puckSteps; i++) {
    const t = i / puckSteps; // 0 = center, 1 = rim
    const r = headRadius * Math.sin((t * Math.PI) / 2);
    const z = headDepth * Math.cos((t * Math.PI) / 2);
    puckProfile.push(new THREE.Vector2(r, z));
  }
  const puckGeo = new THREE.LatheGeometry(puckProfile, 24);
  // Orient lathe (built around +Y) so its axis runs along Z (the face normal).
  const backPuck = new THREE.Mesh(puckGeo, m.candy(swirlB));
  backPuck.rotation.x = -Math.PI / 2 * headFaceZ; // face toward -Z
  backPuck.position.z = 0;
  backPuck.name = 'candyBackDome';
  backPuck.castShadow = true;
  head.add(backPuck);

  // Mirror dome for the back side so the puck is solid from behind too.
  const backPuck2 = new THREE.Mesh(puckGeo, m.candy(swirlA));
  backPuck2.rotation.x = (Math.PI / 2) * headFaceZ;
  backPuck2.name = 'candyFrontDomeBase';
  backPuck2.castShadow = true;
  head.add(backPuck2);

  // 3b. The spiral. Build alternating annular arc bands that spiral outward.
  //     Each band is an ExtrudeGeometry of a thin annular-sector Shape; by
  //     stepping the start angle and radius per band we approximate a swirl.
  const faceZ = headFaceZ * (headDepth + 0.005); // sit just on the front face
  const bands = 5; // concentric rings of swirl
  const armsPerBand = 2; // two color arms => classic two-tone swirl
  const swirlGroup = new THREE.Group();
  swirlGroup.name = 'swirl';
  head.add(swirlGroup);

  const makeBandShape = (
    rInner: number,
    rOuter: number,
    a0: number,
    a1: number,
  ): THREE.Shape => {
    const s = new THREE.Shape();
    s.absarc(0, 0, rOuter, a0, a1, false);
    s.absarc(0, 0, rInner, a1, a0, true);
    s.closePath();
    return s;
  };

  const swirlExtrude = { depth: 0.05, bevelEnabled: false, curveSegments: 16 };
  const colorFor = (arm: number): string => (arm % 2 === 0 ? swirlA : swirlB);

  for (let b = 0; b < bands; b++) {
    const rInner = 0.06 + (b / bands) * (headRadius - 0.12);
    const rOuter = 0.06 + ((b + 1) / bands) * (headRadius - 0.12);
    // Spiral offset: each ring is rotated a little to fake continuous rotation.
    const spin = b * 0.55;
    for (let a = 0; a < armsPerBand; a++) {
      // Slightly overlap the arc ends so there are no seams between arms.
      const a0 = spin + (a / armsPerBand) * Math.PI * 2 - 0.04;
      const a1 = spin + ((a + 1) / armsPerBand) * Math.PI * 2 + 0.04;
      const shape = makeBandShape(rInner, rOuter, a0, a1);
      const geo = new THREE.ExtrudeGeometry(shape, swirlExtrude);
      const mesh = new THREE.Mesh(geo, m.candy(colorFor(a + b)));
      // Extrude grows along +Z; flip so the band faces the camera and sits
      // proud of the dome face.
      mesh.position.z = headFaceZ < 0 ? faceZ - swirlExtrude.depth : faceZ;
      mesh.rotation.y = headFaceZ < 0 ? Math.PI : 0;
      mesh.name = `swirlBand_${b}_${a}`;
      mesh.castShadow = true;
      swirlGroup.add(mesh);
    }
  }

  // 3c. Center pip — a glossy yellow dot that anchors the spiral's eye.
  const pipGeo = new THREE.SphereGeometry(0.12, 16, 12);
  const pip = new THREE.Mesh(pipGeo, m.candy(swirlC));
  pip.scale.set(1, 1, 0.6);
  pip.position.z = headFaceZ * (headDepth + 0.04);
  pip.name = 'swirlCenter';
  pip.castShadow = true;
  head.add(pip);

  // 3d. A few outward swirl spokes in the accent color for extra movement,
  //     thin extruded sectors crossing several bands.
  const spokeShape = makeBandShape(0.14, headRadius - 0.1, -0.05, 0.05);
  const spokeGeo = new THREE.ExtrudeGeometry(spokeShape, {
    depth: 0.055,
    bevelEnabled: false,
    curveSegments: 8,
  });
  const spokeCount = 6;
  for (let i = 0; i < spokeCount; i++) {
    const spoke = new THREE.Mesh(spokeGeo, m.candy(swirlC));
    spoke.rotation.z = (i / spokeCount) * Math.PI * 2 + 0.2;
    spoke.position.z = headFaceZ * (headDepth + 0.01);
    spoke.rotation.y = headFaceZ < 0 ? Math.PI : 0;
    spoke.name = `swirlSpoke_${i}`;
    spoke.castShadow = true;
    head.add(spoke);
  }

  // 3e. Glossy rim trim — a torus hugging the candy edge to crisp the
  //     silhouette and read as a wrapped, beveled rim.
  const rimGeo = new THREE.TorusGeometry(headRadius - 0.02, 0.06, 12, 40);
  const rim = new THREE.Mesh(rimGeo, m.candy(trimColor));
  rim.name = 'candyRim';
  rim.castShadow = true;
  head.add(rim);

  // 3f. Tiny gloss highlight — an authored emissive crescent for a premium
  //     "specular catch" that trips bloom from a distance.
  const highlightShape = new THREE.Shape();
  highlightShape.absarc(0, 0, 0.34, Math.PI * 0.15, Math.PI * 0.55, false);
  highlightShape.absarc(0, 0, 0.24, Math.PI * 0.55, Math.PI * 0.15, true);
  highlightShape.closePath();
  const highlightGeo = new THREE.ExtrudeGeometry(highlightShape, {
    depth: 0.02,
    bevelEnabled: false,
    curveSegments: 12,
  });
  const highlight = new THREE.Mesh(highlightGeo, m.emissive('#fff6fb', 1.2));
  highlight.position.set(-0.28, 0.28, headFaceZ * (headDepth + 0.07));
  highlight.rotation.y = headFaceZ < 0 ? Math.PI : 0;
  highlight.name = 'candyHighlight';
  head.add(highlight);

  // -----------------------------------------------------------------------
  // 4. Cellophane wrapper knot — a twisted clear bundle crowning the top,
  //    selling the "freshly unwrapped giant lolly" silhouette.
  // -----------------------------------------------------------------------
  const knotRoot = new THREE.Group();
  knotRoot.name = 'wrapperKnot';
  knotRoot.position.set(0, headCenterY + headRadius + 0.02, 0);
  group.add(knotRoot);

  // Pinch ring where the wrapper gathers.
  const pinchGeo = new THREE.CylinderGeometry(0.07, 0.13, 0.16, 14);
  const pinch = new THREE.Mesh(pinchGeo, m.glass(wrapColor));
  pinch.name = 'wrapperPinch';
  pinch.castShadow = true;
  knotRoot.add(pinch);

  // Two flared cellophane fins flowing off the pinch via tube curves.
  const finCount = 3;
  for (let i = 0; i < finCount; i++) {
    const baseAngle = (i / finCount) * Math.PI * 2;
    const sway = (i % 2 === 0 ? 1 : -1) * 0.35;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.04, 0),
      new THREE.Vector3(Math.cos(baseAngle) * 0.16, 0.22, Math.sin(baseAngle) * 0.16),
      new THREE.Vector3(Math.cos(baseAngle) * 0.34 + sway * 0.1, 0.4, Math.sin(baseAngle) * 0.34),
      new THREE.Vector3(Math.cos(baseAngle) * 0.46 + sway, 0.52, Math.sin(baseAngle) * 0.46),
    ]);
    const tubeGeo = new THREE.TubeGeometry(curve, 14, 0.075, 8, false);
    const fin = new THREE.Mesh(tubeGeo, m.glass(wrapColor));
    fin.name = `wrapperFin_${i}`;
    fin.castShadow = true;
    knotRoot.add(fin);
  }

  return group;
}
