import * as THREE from 'three';
import type { MaterialLibrary } from '../../MaterialLibrary';

/**
 * build_star — a rare, valuable golden five-point star reward (~0.85m tall).
 *
 * Layered silhouette:
 *  - hero beveled candy star body (faces forward, -Z)
 *  - a slightly larger emissive star behind it for bloom/glow
 *  - a recessed inner star panel for depth + a chrome center gem boss
 *  - chrome tip studs on each point + a small contact base so it reads as a trophy
 *
 * Origin sits on y=0, model extends upward. FORWARD faces -Z.
 */
export function build_star(m: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = 'star';

  // ---- Build a true 5-point star Shape (centered on its own origin) --------
  const makeStarShape = (outer: number, inner: number): THREE.Shape => {
    const shape = new THREE.Shape();
    const points = 5;
    const step = Math.PI / points; // half a point per step
    // Start at the top point (rotate so a point faces up).
    const startAngle = -Math.PI / 2;
    for (let i = 0; i < points * 2; i++) {
      const radius = i % 2 === 0 ? outer : inner;
      const a = startAngle + i * step;
      const x = Math.cos(a) * radius;
      const y = Math.sin(a) * radius;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    return shape;
  };

  // Geometry scale: outer radius ~0.34m -> ~0.68m wide star, raised on a base.
  const outerR = 0.34;
  const innerR = 0.145;

  // ---- Hero candy star body (extruded with a small bevel) -----------------
  const bodyShape = makeStarShape(outerR, innerR);
  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 3,
    curveSegments: 4,
  });
  bodyGeo.center();
  const body = new THREE.Mesh(bodyGeo, m.candy('#ffd24a'));
  body.name = 'starBody';
  body.castShadow = true;

  // ---- Recessed inner star panel (darker gold, slightly inset on the face) -
  const panelShape = makeStarShape(outerR * 0.66, innerR * 0.66);
  const panelGeo = new THREE.ExtrudeGeometry(panelShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 4,
  });
  panelGeo.center();
  const panel = new THREE.Mesh(panelGeo, m.candy('#e6a92e'));
  panel.name = 'starInset';
  panel.castShadow = true;
  // Pull the panel toward the viewer (-Z) so it reads as raised trim on the face.
  panel.position.z = -0.105;

  // ---- Center gem boss (chrome ring + emissive jewel) ----------------------
  const bossRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.075, 0.022, 12, 24),
    m.chrome(),
  );
  bossRing.name = 'gemBezel';
  bossRing.castShadow = true;
  bossRing.position.z = -0.13;

  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.06, 0),
    m.emissive('#fff3b0', 3.4),
  );
  gem.name = 'centerGem';
  gem.position.z = -0.145;
  gem.scale.set(1, 1, 0.6);
  gem.castShadow = true;

  // ---- Chrome studs on each of the five point tips -------------------------
  const studGroup = new THREE.Group();
  studGroup.name = 'tipStuds';
  const studGeo = new THREE.SphereGeometry(0.028, 14, 12);
  const studMat = m.chrome();
  const startAngle = -Math.PI / 2;
  const studRadius = outerR * 0.86;
  for (let i = 0; i < 5; i++) {
    const a = startAngle + i * ((Math.PI * 2) / 5);
    const stud = new THREE.Mesh(studGeo, studMat);
    stud.castShadow = true;
    stud.position.set(Math.cos(a) * studRadius, Math.sin(a) * studRadius, -0.11);
    studGroup.add(stud);
  }

  // ---- The whole star "plate" (body + trim + gem + studs) ------------------
  // Group them so we can tilt the plate slightly and lift it onto the base.
  const plate = new THREE.Group();
  plate.name = 'starPlate';
  plate.add(body, panel, bossRing, gem, studGroup);

  // ---- Emissive glow star (slightly larger, sits just behind the plate) ----
  const glowShape = makeStarShape(outerR * 1.16, innerR * 1.16);
  const glowGeo = new THREE.ExtrudeGeometry(glowShape, {
    depth: 0.05,
    bevelEnabled: false,
    curveSegments: 4,
  });
  glowGeo.center();
  const glow = new THREE.Mesh(glowGeo, m.emissive('#ffdd55', 2.8));
  glow.name = 'starGlow';
  // Sit behind the plate (+Z is "back" since forward is -Z).
  glow.position.z = 0.07;

  // Combine plate + glow into the floating star head and lift it up.
  const head = new THREE.Group();
  head.name = 'starHead';
  head.add(glow, plate);
  // Raise so the lowest point of the star clears the base; total height ~0.85m.
  head.position.y = 0.49;
  // A touch of asymmetry: tip the star back very slightly so the face catches light.
  head.rotation.x = -0.06;
  head.rotation.z = 0.04;

  // ---- Pedestal: a small faceted stand so the trophy sits on y=0 -----------
  const standProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.12, 0.0),
    new THREE.Vector2(0.125, 0.018),
    new THREE.Vector2(0.095, 0.022),
    new THREE.Vector2(0.075, 0.06),
    new THREE.Vector2(0.05, 0.11),
    new THREE.Vector2(0.038, 0.15),
    new THREE.Vector2(0.03, 0.2),
  ];
  const standGeo = new THREE.LatheGeometry(standProfile, 20);
  const stand = new THREE.Mesh(standGeo, m.metal('#caa23a', 0.3));
  stand.name = 'pedestal';
  stand.castShadow = true;

  // Thin emissive collar where the stem meets the star, for a valuable accent.
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.045, 0.012, 10, 20),
    m.emissive('#ffe79a', 2.4),
  );
  collar.name = 'stemCollar';
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.235;

  // ---- Dark contact disc under the base ------------------------------------
  const contact = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.135, 0.012, 24),
    m.groundContact('#2a2113'),
  );
  contact.name = 'contactDisc';
  contact.position.y = 0.006;
  contact.receiveShadow = true;

  group.add(contact, stand, collar, head);

  return group;
}
