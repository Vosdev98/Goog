import * as THREE from 'three';
import type { MaterialLibrary } from '../../MaterialLibrary';

/**
 * build_cupcake — a premium stylized cupcake.
 *
 * Layout (origin at ground contact, +Y up, forward = -Z):
 *   y 0.00 .. 0.34  fluted paper wrapper (truncated cone with ribbed lathe + vertical pleats)
 *   y 0.30 .. 0.36  cake crown peeking above the wrapper rim
 *   y 0.34 .. 0.86  piped frosting swirl (lathe spiral + stacked shrinking rounded discs)
 *   y 0.80 .. 0.95  glossy cherry with stem, leaf, sparkle
 *
 * Total height ~0.95m. Lowest point sits on y = 0.
 */
export function build_cupcake(m: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = 'cupcake';

  // Shared palette ----------------------------------------------------------
  const wrapperMat = m.plastic('#f2a6c0');
  const wrapperDeep = m.plastic('#e07ba2');
  const wrapperRim = m.candy('#ffd7e6');
  const cakeMat = m.matte('#caa46a', 0.78);
  const frostMat = m.candy('#fff0f6');
  const frostMint = m.candy('#d9f7ec');
  const cherryMat = m.candy('#e23b3b');
  const stemMat = m.matte('#5a3a22', 0.6);
  const leafMat = m.matte('#3da35d', 0.55);
  const sprinkleA = m.candy('#7ad1ff');
  const sprinkleB = m.candy('#ffe066');
  const sprinkleC = m.candy('#ff7bbd');
  const sparkleMat = m.emissive('#fff6c0', 3.0);

  // ===========================================================================
  // 1. WRAPPER — fluted paper cup
  // ===========================================================================
  const wrapper = new THREE.Group();
  wrapper.name = 'wrapper';

  // Ribbed lathe profile: small in/out wobble down the side gives the corrugated
  // paper read in silhouette before any vertical pleats are added.
  const baseR = 0.30; // top rim radius
  const botR = 0.205; // bottom radius
  const wrapH = 0.34;
  const profile: THREE.Vector2[] = [];
  const ribCount = 11;
  for (let i = 0; i <= ribCount; i++) {
    const t = i / ribCount;
    const y = t * wrapH;
    const r = botR + (baseR - botR) * Math.pow(t, 0.92);
    // alternate slight bulge for corrugation
    const wobble = (i % 2 === 0 ? 0 : 0.012) * (0.4 + t);
    profile.push(new THREE.Vector2(r + wobble, y));
  }
  // close the bottom toward the axis so the cup has a base disc
  profile.unshift(new THREE.Vector2(botR - 0.02, 0.006));
  profile.unshift(new THREE.Vector2(0.0, 0.0));

  const wrapperGeo = new THREE.LatheGeometry(profile, 24);
  const wrapperMesh = new THREE.Mesh(wrapperGeo, wrapperMat);
  wrapperMesh.name = 'wrapperBody';
  wrapperMesh.castShadow = true;
  wrapper.add(wrapperMesh);

  // Vertical pleats: thin tapered fins standing proud of the cup wall, the
  // classic fluted-cup detail. Built once and instanced around the ring.
  const pleatShape = new THREE.Shape();
  pleatShape.moveTo(-0.012, 0);
  pleatShape.lineTo(0.012, 0);
  pleatShape.lineTo(0.006, wrapH);
  pleatShape.lineTo(-0.006, wrapH);
  pleatShape.lineTo(-0.012, 0);
  const pleatGeo = new THREE.ExtrudeGeometry(pleatShape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
    steps: 1,
  });
  pleatGeo.translate(0, 0, -0.01);

  const pleats = 18;
  for (let i = 0; i < pleats; i++) {
    const a = (i / pleats) * Math.PI * 2;
    const pleat = new THREE.Mesh(pleatGeo, i % 3 === 0 ? wrapperDeep : wrapperMat);
    pleat.name = `pleat_${i}`;
    pleat.castShadow = true;
    // radius interpolated to follow the cone taper at mid-height
    const midR = botR + (baseR - botR) * 0.62 + 0.006;
    pleat.position.set(Math.sin(a) * midR, 0, Math.cos(a) * midR);
    pleat.rotation.y = a;
    // lean fins outward to match the cup flare
    pleat.rotation.x = -0.08;
    wrapper.add(pleat);
  }

  // Rim band — glossy lip at the top of the cup.
  const rimGeo = new THREE.TorusGeometry(baseR + 0.004, 0.018, 12, 28);
  const rim = new THREE.Mesh(rimGeo, wrapperRim);
  rim.name = 'wrapperRim';
  rim.castShadow = true;
  rim.position.y = wrapH;
  rim.rotation.x = Math.PI / 2;
  wrapper.add(rim);

  group.add(wrapper);

  // ===========================================================================
  // 2. CAKE CROWN — the baked dome rising just above the rim
  // ===========================================================================
  const crownGeo = new THREE.SphereGeometry(0.30, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const crown = new THREE.Mesh(crownGeo, cakeMat);
  crown.name = 'cakeCrown';
  crown.castShadow = true;
  crown.scale.set(1, 0.42, 1);
  crown.position.y = wrapH - 0.045;
  group.add(crown);

  // ===========================================================================
  // 3. FROSTING — a piped swirl: lathe spiral core + stacked rounded discs
  // ===========================================================================
  const frosting = new THREE.Group();
  frosting.name = 'frosting';
  const frostBaseY = wrapH - 0.01;
  frosting.position.y = frostBaseY;

  // 3a. Continuous lathe "soft-serve" cone: radius shrinks with a gentle scallop
  // so the lathe surface reads as piped cream rather than a plain cone.
  const frostTop = 0.52; // height of the swirl column above frostBaseY
  const swirlProfile: THREE.Vector2[] = [];
  const segs = 22;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const y = t * frostTop;
    // shrinking radius, tapering to a fine tip
    const baseRadius = 0.265 * Math.pow(1 - t, 0.62);
    // scallop ripple for the piped ridges
    const ripple = 0.018 * Math.sin(t * Math.PI * 7) * (1 - t);
    swirlProfile.push(new THREE.Vector2(Math.max(0.004, baseRadius + ripple), y));
  }
  swirlProfile.push(new THREE.Vector2(0.0, frostTop + 0.012));
  const swirlGeo = new THREE.LatheGeometry(swirlProfile, 24);
  const swirlMesh = new THREE.Mesh(swirlGeo, frostMat);
  swirlMesh.name = 'frostingSwirl';
  swirlMesh.castShadow = true;
  frosting.add(swirlMesh);

  // 3b. Stacked shrinking rounded discs spiralling up — the hand-piped read.
  // Each disc is a slightly flattened sphere, offset to one side to suggest the
  // rotating nozzle path, alternating pastel accent on a few rings.
  const discCount = 7;
  for (let i = 0; i < discCount; i++) {
    const t = i / (discCount - 1);
    const y = 0.03 + t * (frostTop - 0.06);
    const r = 0.255 * Math.pow(1 - t, 0.7) + 0.05;
    const ang = t * Math.PI * 4.2; // spiral
    const off = (1 - t) * 0.035;
    const discGeo = new THREE.SphereGeometry(r, 20, 14);
    const disc = new THREE.Mesh(discGeo, i === 3 ? frostMint : frostMat);
    disc.name = `frostRing_${i}`;
    disc.castShadow = true;
    disc.scale.set(1, 0.5, 1);
    disc.position.set(Math.cos(ang) * off, y, Math.sin(ang) * off);
    frosting.add(disc);
  }

  // 3c. Sprinkles — short capsule confetti scattered over the swirl surface.
  const sprinkleMats = [sprinkleA, sprinkleB, sprinkleC];
  const sprinkleGeo = new THREE.CapsuleGeometry(0.0085, 0.03, 3, 6);
  const sprinkleCount = 16;
  for (let i = 0; i < sprinkleCount; i++) {
    const t = i / sprinkleCount;
    const heightT = 0.12 + (i % 5) * 0.16; // climb the swirl
    const hc = Math.min(0.92, heightT);
    const y = hc * frostTop;
    const surfaceR = 0.255 * Math.pow(1 - hc, 0.62) + 0.02;
    const a = t * Math.PI * 2 * 3.3;
    const s = new THREE.Mesh(sprinkleGeo, sprinkleMats[i % 3]);
    s.name = `sprinkle_${i}`;
    s.castShadow = true;
    s.position.set(Math.cos(a) * surfaceR, y, Math.sin(a) * surfaceR);
    s.rotation.set(Math.PI / 2 + Math.sin(a) * 0.6, a, Math.cos(a * 1.7) * 0.9);
    frosting.add(s);
  }

  group.add(frosting);

  // ===========================================================================
  // 4. CHERRY — glossy fruit, stem, leaf, sparkle (the finishing touch)
  // ===========================================================================
  const cherryTopY = frostBaseY + frostTop;
  const cherry = new THREE.Group();
  cherry.name = 'cherry';
  cherry.position.set(0, cherryTopY - 0.02, 0);

  const cherryGeo = new THREE.SphereGeometry(0.072, 20, 16);
  const cherryBall = new THREE.Mesh(cherryGeo, cherryMat);
  cherryBall.name = 'cherryBall';
  cherryBall.castShadow = true;
  cherryBall.scale.set(1, 0.92, 1);
  cherryBall.position.y = 0.06;
  cherry.add(cherryBall);

  // Tiny dimple highlight cap (deeper red) where the stem meets the fruit.
  const dimpleGeo = new THREE.SphereGeometry(0.02, 12, 8);
  const dimple = new THREE.Mesh(dimpleGeo, m.candy('#b32626'));
  dimple.name = 'cherryDimple';
  dimple.scale.set(1, 0.5, 1);
  dimple.position.y = 0.118;
  cherry.add(dimple);

  // Stem — a curved tube.
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.118, 0),
    new THREE.Vector3(0.012, 0.165, 0.006),
    new THREE.Vector3(0.006, 0.205, -0.01),
    new THREE.Vector3(-0.018, 0.235, 0.004),
  ]);
  const stemGeo = new THREE.TubeGeometry(stemCurve, 16, 0.0075, 8, false);
  const stem = new THREE.Mesh(stemGeo, stemMat);
  stem.name = 'cherryStem';
  stem.castShadow = true;
  cherry.add(stem);

  // Leaf — a small extruded teardrop near the stem top.
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(0.03, 0.02, 0.05, 0.05, 0.0, 0.085);
  leafShape.bezierCurveTo(-0.05, 0.05, -0.03, 0.02, 0, 0);
  const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.004,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 1,
    steps: 1,
  });
  const leaf = new THREE.Mesh(leafGeo, leafMat);
  leaf.name = 'cherryLeaf';
  leaf.castShadow = true;
  leaf.position.set(-0.012, 0.205, 0.004);
  leaf.rotation.set(-0.6, 0.4, 0.9);
  leaf.scale.set(0.8, 0.8, 1);
  cherry.add(leaf);

  group.add(cherry);

  // ===========================================================================
  // 5. SPARKLE — tiny authored glow that trips bloom, floating off the cherry.
  // ===========================================================================
  const sparkleGeo = new THREE.OctahedronGeometry(0.022, 0);
  const sparkle = new THREE.Mesh(sparkleGeo, sparkleMat);
  sparkle.name = 'sparkle';
  sparkle.position.set(0.085, cherryTopY + 0.06, 0.05);
  sparkle.rotation.set(0.4, 0.8, 0.2);
  group.add(sparkle);

  // A second, fainter micro-sparkle on the frosting shoulder for a little life.
  const sparkle2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.013, 0), m.emissive('#bfeaff', 2.4));
  sparkle2.name = 'sparkleMini';
  sparkle2.position.set(-0.14, frostBaseY + frostTop * 0.55, 0.12);
  sparkle2.rotation.set(0.9, 0.3, 0.5);
  group.add(sparkle2);

  return group;
}
