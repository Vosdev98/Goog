import * as THREE from 'three';
import type { MaterialLibrary } from '../../MaterialLibrary';

/**
 * Giant gumdrop world prop (~2.2 m tall).
 *
 * Authored silhouette built from a lathed dome profile (half-sphere base
 * tapering into a rounded top), a faceted sugar-crystal coat of instanced
 * octahedra, a brighter inner candy core that reads through the translucent
 * shell, an authored window highlight, and a dark contact ring at the base.
 */
export function build_gumdrop(m: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = 'gumdrop';

  const candyColor = '#b06bff';
  const totalHeight = 2.2;
  const baseRadius = 1.05;

  // ---------------------------------------------------------------------------
  // 1. Main dome shell — lathe profile from ground contact up to a rounded tip.
  //    Profile traces a wide foot, swells to the belly, then tapers into the
  //    classic gumdrop nipple. Kept at modest segment counts so the silhouette
  //    reads slightly faceted, like pressed sugar candy.
  // ---------------------------------------------------------------------------
  const profile: THREE.Vector2[] = [];
  const profileSteps = 22;
  for (let i = 0; i <= profileSteps; i++) {
    const t = i / profileSteps; // 0 at base, 1 at top
    // Radius: full at the foot, swelling slightly above the base, then easing
    // to zero with a rounded shoulder near the top (gumdrop taper).
    const swell = Math.sin(Math.min(t * 1.15, 1) * Math.PI);
    const taper = Math.pow(Math.cos(t * Math.PI * 0.5), 0.78);
    const radius = baseRadius * (0.86 + 0.14 * swell) * taper;
    const y = totalHeight * t;
    profile.push(new THREE.Vector2(Math.max(radius, 0.0001), y));
  }
  // Cap the very top with a rounded point and close the bottom rim inward.
  profile[profile.length - 1] = new THREE.Vector2(0.0001, totalHeight);
  profile.unshift(new THREE.Vector2(baseRadius * 0.92, 0.0));
  profile.unshift(new THREE.Vector2(baseRadius * 0.72, -0.001));

  const shellGeo = new THREE.LatheGeometry(profile, 18);
  shellGeo.computeVertexNormals();
  const shell = new THREE.Mesh(shellGeo, m.candy(candyColor));
  shell.name = 'gumdropShell';
  shell.castShadow = true;
  shell.receiveShadow = true;
  group.add(shell);

  // ---------------------------------------------------------------------------
  // 2. Inner candy core — a smaller, brighter dome nested inside so the
  //    translucent-looking shell shows depth and an inner glow.
  // ---------------------------------------------------------------------------
  const coreGeo = new THREE.SphereGeometry(baseRadius * 0.62, 20, 16);
  const core = new THREE.Mesh(coreGeo, m.candy('#d8a8ff'));
  core.name = 'gumdropCore';
  core.scale.set(1.0, 1.15, 1.0);
  core.position.y = totalHeight * 0.46;
  core.castShadow = false;
  group.add(core);

  // Faint emissive heart so it catches a little bloom from inside.
  const heartGeo = new THREE.SphereGeometry(baseRadius * 0.26, 14, 12);
  const heart = new THREE.Mesh(heartGeo, m.emissive('#e9c6ff', 0.9));
  heart.name = 'gumdropHeart';
  heart.position.y = totalHeight * 0.46;
  heart.castShadow = false;
  group.add(heart);

  // ---------------------------------------------------------------------------
  // 3. Sugar-crystal coat — instanced faceted octahedra clinging to the shell
  //    surface, denser near the base, sparse near the tip, to imply a frosted
  //    sugar coating. Uses the shell profile to place each crystal on-surface.
  // ---------------------------------------------------------------------------
  const crystalGeo = new THREE.OctahedronGeometry(0.052, 0);
  const sugarMat = m.candy('#f3e6ff');
  const crystalCount = 320;
  const crystals = new THREE.InstancedMesh(crystalGeo, sugarMat, crystalCount);
  crystals.name = 'gumdropSugar';
  crystals.castShadow = true;

  const dummy = new THREE.Object3D();
  const profilePoint = (t: number): { r: number; y: number } => {
    const swell = Math.sin(Math.min(t * 1.15, 1) * Math.PI);
    const taper = Math.pow(Math.cos(t * Math.PI * 0.5), 0.78);
    const r = baseRadius * (0.86 + 0.14 * swell) * taper;
    return { r: Math.max(r, 0.02), y: totalHeight * t };
  };

  for (let i = 0; i < crystalCount; i++) {
    // Bias t toward the lower body where sugar collects (sqrt pushes density low).
    const t = Math.pow(Math.random(), 1.6) * 0.97 + 0.005;
    const theta = Math.random() * Math.PI * 2;
    const p = profilePoint(t);
    const jitterR = 1.0 + (Math.random() - 0.5) * 0.04;
    const x = Math.cos(theta) * p.r * jitterR;
    const z = Math.sin(theta) * p.r * jitterR;
    const y = p.y + (Math.random() - 0.5) * 0.03;
    dummy.position.set(x, y, z);
    // Orient outward-ish and randomize spin so facets glint differently.
    dummy.rotation.set(
      Math.random() * Math.PI,
      Math.random() * Math.PI,
      Math.random() * Math.PI,
    );
    const s = 0.55 + Math.random() * 0.95;
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    crystals.setMatrixAt(i, dummy.matrix);
  }
  crystals.instanceMatrix.needsUpdate = true;
  group.add(crystals);

  // ---------------------------------------------------------------------------
  // 4. Authored gloss highlight — a soft elongated window on the front-left
  //    shoulder to sell the hard-candy wet sheen (faces -Z forward).
  // ---------------------------------------------------------------------------
  const highlightShape = new THREE.Shape();
  highlightShape.absarc(0, 0, 0.16, 0, Math.PI * 2, false);
  const highlightGeo = new THREE.ShapeGeometry(highlightShape, 12);
  const highlight = new THREE.Mesh(highlightGeo, m.emissive('#ffffff', 0.7));
  highlight.name = 'gumdropHighlight';
  highlight.scale.set(0.7, 1.7, 1);
  highlight.position.set(-0.34, totalHeight * 0.62, -baseRadius * 0.74);
  highlight.rotation.set(0.18, -0.5, 0.35);
  highlight.castShadow = false;
  group.add(highlight);

  // ---------------------------------------------------------------------------
  // 5. Base trim ring — a slightly darker candy bead where the dome meets the
  //    ground, breaking the silhouette and grounding the prop.
  // ---------------------------------------------------------------------------
  const trimGeo = new THREE.TorusGeometry(baseRadius * 0.9, 0.075, 12, 28);
  const trim = new THREE.Mesh(trimGeo, m.candy('#8a44e0'));
  trim.name = 'gumdropTrim';
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 0.06;
  trim.castShadow = true;
  trim.receiveShadow = true;
  group.add(trim);

  // ---------------------------------------------------------------------------
  // 6. Ground contact disc — dark shadow patch so the prop reads as seated.
  // ---------------------------------------------------------------------------
  const contactGeo = new THREE.CircleGeometry(baseRadius * 1.02, 28);
  const contact = new THREE.Mesh(contactGeo, m.groundContact('#3a1f55'));
  contact.name = 'gumdropContact';
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.002;
  contact.receiveShadow = true;
  group.add(contact);

  return group;
}
