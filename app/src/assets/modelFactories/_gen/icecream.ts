import * as THREE from 'three';
import type { MaterialLibrary } from '../../MaterialLibrary';

/**
 * build_icecream — a giant waffle-cone world prop (~3.2m tall).
 *
 * Layered silhouette, point-down. Origin at ground (cone tip on y=0); the
 * topmost point (cherry stem tip) lands at ~3.2m. Forward = -Z.
 *   - waffle cone (lathe body + flared rim + embossed crisscross lattice + dark rim band)
 *   - three stacked rounded scoops in pastel candy colors, each with a melty drip skirt
 *   - rainbow sprinkles scattered over the scoops
 *   - glossy cherry with a curved stem on top
 *   - a soft contact shadow disc on the ground
 */
export function build_icecream(m: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = 'icecream';

  // ---------------------------------------------------------------------------
  // Layout constants (meters). Origin at ground; build upward.
  // The whole vertical budget is sized so the stem tip tops out near ~3.2m.
  // ---------------------------------------------------------------------------
  const coneTopY = 1.0; // where the cone mouth opens and the first scoop sits
  const coneTopR = 0.5; // radius of the cone mouth
  const tipY = 0.0; // pointed tip rests on the ground

  // ===========================================================================
  // 1) WAFFLE CONE BODY — lathe so we can flare a rim lip near the mouth.
  // ===========================================================================
  const conePts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, tipY + 0.0),
    new THREE.Vector2(0.04, tipY + 0.04),
    new THREE.Vector2(0.13, tipY + 0.29),
    new THREE.Vector2(0.24, tipY + 0.58),
    new THREE.Vector2(0.35, tipY + 0.85),
    new THREE.Vector2(0.44, tipY + 1.03),
    new THREE.Vector2(coneTopR, coneTopY - 0.03),
    new THREE.Vector2(coneTopR + 0.045, coneTopY), // slight rim flare
  ];
  const coneGeo = new THREE.LatheGeometry(conePts, 24);
  const cone = new THREE.Mesh(coneGeo, m.matte('#d9a45a', 0.7));
  cone.name = 'waffleCone';
  cone.castShadow = true;
  cone.receiveShadow = true;
  group.add(cone);

  // Dark rim band at the cone mouth for a baked, crisp edge.
  const rimGeo = new THREE.TorusGeometry(coneTopR + 0.012, 0.045, 12, 28);
  const rim = new THREE.Mesh(rimGeo, m.matte('#a9762f', 0.6));
  rim.name = 'coneRim';
  rim.position.y = coneTopY - 0.01;
  rim.rotation.x = Math.PI / 2;
  rim.castShadow = true;
  group.add(rim);

  // ---------------------------------------------------------------------------
  // Embossed waffle lattice — thin instanced bars crisscrossing the cone.
  // Two diagonal families wrap the cone surface as slightly raised ridges.
  // ---------------------------------------------------------------------------
  const barGeo = new THREE.BoxGeometry(0.022, 1.0, 0.045);
  const waffleMat = m.matte('#c08c3f', 0.55);
  const ridges = 14;
  const coneSlope = Math.atan2(coneTopR, coneTopY - tipY); // half-angle of cone
  const surfMidR = coneTopR * 0.55; // representative radius for placement

  const makeLattice = (dir: 1 | -1, name: string): THREE.InstancedMesh => {
    const inst = new THREE.InstancedMesh(barGeo, waffleMat, ridges);
    inst.name = name;
    inst.castShadow = true;
    const dummy = new THREE.Object3D();
    const barLen = ((coneTopY - tipY) / Math.cos(coneSlope)) * 0.92;
    for (let i = 0; i < ridges; i++) {
      const ang = (i / ridges) * Math.PI * 2;
      dummy.position.set(
        Math.cos(ang) * surfMidR,
        (coneTopY - tipY) * 0.5 + tipY,
        Math.sin(ang) * surfMidR,
      );
      dummy.scale.set(1, barLen, 1);
      // Orient bar: tilt along the cone slope, twist diagonally, face outward.
      dummy.rotation.set(0, 0, 0);
      dummy.rotateY(-ang + Math.PI / 2);
      dummy.rotateX(dir * 0.5); // diagonal twist
      dummy.rotateZ(dir * coneSlope * 0.6);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    return inst;
  };
  group.add(makeLattice(1, 'waffleLatticeA'));
  group.add(makeLattice(-1, 'waffleLatticeB'));

  // ===========================================================================
  // 2) SCOOPS — rounded spheres with a melty drip skirt (lathe) under each.
  //    Stacked with slight horizontal offset for hand-scooped asymmetry.
  // ===========================================================================
  type Scoop = { color: string; y: number; r: number; ox: number; oz: number };
  const scoops: Scoop[] = [
    { color: '#ffd1e8', y: coneTopY + 0.36, r: 0.56, ox: 0.02, oz: 0.0 }, // strawberry
    { color: '#cde6c5', y: coneTopY + 0.92, r: 0.49, ox: -0.05, oz: 0.04 }, // pistachio
    { color: '#bfe0ff', y: coneTopY + 1.38, r: 0.41, ox: 0.04, oz: -0.03 }, // blueberry cream
  ];

  // Drip skirt profile (lathe): a soft frilly overhang that melts over the rim.
  const skirtPts = (r: number): THREE.Vector2[] => [
    new THREE.Vector2(r * 0.98, 0.0),
    new THREE.Vector2(r * 1.05, -0.08),
    new THREE.Vector2(r * 0.95, -0.16),
    new THREE.Vector2(r * 0.78, -0.24),
    new THREE.Vector2(r * 0.55, -0.28),
    new THREE.Vector2(r * 0.3, -0.26),
  ];

  scoops.forEach((s, idx) => {
    const scoopGroup = new THREE.Group();
    scoopGroup.name = `scoop${idx}`;
    scoopGroup.position.set(s.ox, s.y, s.oz);

    const ballGeo = new THREE.SphereGeometry(s.r, 22, 18);
    const ball = new THREE.Mesh(ballGeo, m.candy(s.color));
    ball.name = `scoopBall${idx}`;
    ball.scale.y = 0.92; // slightly squashed
    ball.castShadow = true;
    ball.receiveShadow = true;
    scoopGroup.add(ball);

    const skirtGeo = new THREE.LatheGeometry(skirtPts(s.r), 20);
    const skirt = new THREE.Mesh(skirtGeo, m.candy(s.color));
    skirt.name = `scoopSkirt${idx}`;
    skirt.position.y = -s.r * 0.42;
    skirt.castShadow = true;
    scoopGroup.add(skirt);

    // Glossy highlight cap (slightly lighter blob) for a creamy sheen accent.
    const capGeo = new THREE.SphereGeometry(s.r * 0.34, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const cap = new THREE.Mesh(capGeo, m.candy(idx === 0 ? '#ffe3f1' : idx === 1 ? '#defadb' : '#dceeff'));
    cap.name = `scoopGloss${idx}`;
    cap.position.set(-s.r * 0.18, s.r * 0.6, s.r * 0.18);
    cap.castShadow = true;
    scoopGroup.add(cap);

    group.add(scoopGroup);
  });

  // ===========================================================================
  // 3) DRIPS — a few blobs running down from the bottom scoop onto the cone.
  // ===========================================================================
  const dripColor = '#ffd1e8';
  const dripSpots: Array<[number, number, number, number]> = [
    [0.46, coneTopY + 0.14, 0.1, 0.1], // x, y, z, r
    [-0.4, coneTopY + 0.04, -0.16, 0.09],
    [0.08, coneTopY + 0.0, 0.46, 0.08],
  ];
  dripSpots.forEach((d, i) => {
    const [dx, dy, dz, dr] = d;
    const dripGeo = new THREE.SphereGeometry(dr, 12, 10);
    const drip = new THREE.Mesh(dripGeo, m.candy(dripColor));
    drip.name = `drip${i}`;
    drip.scale.y = 1.6;
    drip.position.set(dx, dy, dz);
    drip.castShadow = true;
    group.add(drip);
  });

  // ===========================================================================
  // 4) SPRINKLES — rainbow instanced cylinders scattered over the scoops.
  // ===========================================================================
  const sprinkleColors = ['#ff5d5d', '#ffd33d', '#5dd3ff', '#7dff9b', '#c88bff', '#ff9ad1'];
  const sprinkleGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.12, 6);
  const sprinklesPerColor = 9;
  const tmp = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  sprinkleColors.forEach((col, ci) => {
    const inst = new THREE.InstancedMesh(sprinkleGeo, m.candy(col), sprinklesPerColor);
    inst.name = `sprinkles${ci}`;
    inst.castShadow = true;
    for (let i = 0; i < sprinklesPerColor; i++) {
      // Distribute across the scoop stack using a deterministic spiral.
      const t = (ci * sprinklesPerColor + i) / (sprinkleColors.length * sprinklesPerColor);
      const target = scoops[i % scoops.length];
      const theta = t * Math.PI * 2 * 5.3 + ci * 1.7;
      const phi = 0.35 + (i / sprinklesPerColor) * 1.0; // upper hemisphere bias
      const r = target.r * 1.0;
      const nx = Math.sin(phi) * Math.cos(theta);
      const ny = Math.cos(phi);
      const nz = Math.sin(phi) * Math.sin(theta);
      tmp.position.set(
        target.ox + nx * r,
        target.y + ny * (r * 0.92),
        target.oz + nz * r,
      );
      // Lay each sprinkle flat against the scoop surface (perpendicular to normal).
      const normal = new THREE.Vector3(nx, ny, nz).normalize();
      tmp.quaternion.setFromUnitVectors(up, normal);
      tmp.rotateY(theta * 3.1); // random-ish in-plane spin
      tmp.scale.set(1, 1, 1);
      tmp.updateMatrix();
      inst.setMatrixAt(i, tmp.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  });

  // ===========================================================================
  // 5) CHERRY — glossy candy sphere with a curved tube stem on top.
  // ===========================================================================
  const topScoop = scoops[scoops.length - 1];
  const cherryY = topScoop.y + topScoop.r * 0.92 + 0.14;
  const cherryX = topScoop.ox + 0.04;
  const cherryZ = topScoop.oz + 0.0;

  const cherryGeo = new THREE.SphereGeometry(0.17, 18, 16);
  const cherry = new THREE.Mesh(cherryGeo, m.candy('#e23b3b'));
  cherry.name = 'cherry';
  cherry.position.set(cherryX, cherryY, cherryZ);
  cherry.scale.y = 0.94;
  cherry.castShadow = true;
  group.add(cherry);

  // Small dimple/highlight where the stem meets the cherry.
  const dimpleGeo = new THREE.SphereGeometry(0.045, 10, 8);
  const dimple = new THREE.Mesh(dimpleGeo, m.candy('#a82626'));
  dimple.name = 'cherryDimple';
  dimple.position.set(cherryX, cherryY + 0.145, cherryZ);
  group.add(dimple);

  // Curved stem via TubeGeometry (CatmullRomCurve3).
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(cherryX, cherryY + 0.14, cherryZ),
    new THREE.Vector3(cherryX + 0.05, cherryY + 0.24, cherryZ - 0.03),
    new THREE.Vector3(cherryX + 0.02, cherryY + 0.33, cherryZ + 0.04),
    new THREE.Vector3(cherryX - 0.06, cherryY + 0.4, cherryZ + 0.02),
  ]);
  const stemGeo = new THREE.TubeGeometry(stemCurve, 16, 0.02, 8, false);
  const stem = new THREE.Mesh(stemGeo, m.matte('#5a8a3c', 0.6));
  stem.name = 'cherryStem';
  stem.castShadow = true;
  group.add(stem);

  // ===========================================================================
  // 6) GROUND CONTACT — soft dark disc under the cone tip.
  // ===========================================================================
  const contactGeo = new THREE.CircleGeometry(0.5, 24);
  const contact = new THREE.Mesh(contactGeo, m.groundContact('#3a2a14'));
  contact.name = 'contactShadow';
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.002;
  contact.receiveShadow = true;
  group.add(contact);

  return group;
}
