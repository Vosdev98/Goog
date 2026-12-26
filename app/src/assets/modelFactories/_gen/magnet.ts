import * as THREE from 'three';
import type { MaterialLibrary } from '../../MaterialLibrary';

/**
 * build_magnet — a classic horseshoe U-magnet power-up.
 *
 * Layered silhouette (no primitive + glow):
 *  - A glossy candy U-body extruded from an authored cross-section. The U opens
 *    UPWARD (poles point at +Y); the rounded bend seats low and the two arms
 *    rise to the pole tips.
 *  - A recessed darker painted band following the inner valley reads as a
 *    two-tone factory paint job and gives the inner curve a panel line.
 *  - Polished metal pole caps on each arm top, each with a recessed face and a
 *    bright chrome seam ring where the metal meets the candy.
 *  - Embossed polarity marks on the FORWARD (-Z) face: a "+" on the north pole,
 *    a "-" on the south pole.
 *  - A dark ground-contact pad so the form seats on y=0.
 *
 * Origin sits on the ground (lowest point ~y=0); the model tops out ~0.82m.
 * Forward faces -Z.
 */
export function build_magnet(m: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = 'magnet';

  // -- Tunable footprint -----------------------------------------------------
  const gap = 0.165; // half-distance between the two inner arm faces
  const arm = 0.165; // thickness of each arm (X)
  const outerX = gap + arm; // outer edge of an arm in X (0.33)
  const bodyDepth = 0.30; // extrusion depth (Z)
  const baseY = 0.02; // sit on a thin contact pad
  const topY = 0.70; // top of the candy arms (metal caps straddle above)
  const poleR = arm * 0.5; // rounded radius of each pole top

  // -- 1. The U body as an ExtrudeGeometry -----------------------------------
  // Cross-section authored in the XY plane, traced clockwise. Every arc's start
  // point coincides with the prior pen position so no implicit lines appear and
  // the contour stays simple (non-self-intersecting). The outer bend is a
  // half-circle of radius outerX centered at (0, outerX) so its base touches y=0.
  const shape = new THREE.Shape();
  // Up the right outer edge.
  shape.moveTo(outerX, outerX);
  shape.lineTo(outerX, topY);
  // Round the top of the right pole (outer -> inner).
  shape.absarc(gap + poleR, topY, poleR, 0, Math.PI, false);
  // Down the right inner edge to the inner bend.
  shape.lineTo(gap, outerX);
  // Concave inner bend (right -> left).
  shape.absarc(0, outerX, gap, 0, Math.PI, false);
  // Up the left inner edge.
  shape.lineTo(-gap, topY);
  // Round the top of the left pole (inner -> outer).
  shape.absarc(-(gap + poleR), topY, poleR, 0, Math.PI, false);
  // Down the left outer edge to the bend.
  shape.lineTo(-outerX, outerX);
  // Convex outer bend (left -> right) closing the contour.
  shape.absarc(0, outerX, outerX, Math.PI, 0, true);

  const extrudeSettings: THREE.ExtrudeGeometryOptions = {
    depth: bodyDepth,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 3,
    curveSegments: 20,
    steps: 1,
  };
  const bodyGeo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  // Center the extrusion depth on Z; lift so the bevel skirt seats at the pad.
  bodyGeo.translate(0, baseY, -bodyDepth / 2);

  const body = new THREE.Mesh(bodyGeo, m.candy('#e23b3b'));
  body.name = 'magnetBody';
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // -- 2. Recessed inner paint band ------------------------------------------
  // A closed U-band hugging the inner valley, extruded shallower and inset on Z
  // so it reads as a recessed darker paint stripe with a panel-line edge.
  const bandTop = topY - 0.06;
  const rOut = gap - 0.012; // outer wall of the band
  const rIn = gap - 0.05; // inner wall of the band
  const bandShape = new THREE.Shape();
  bandShape.moveTo(rOut, bandTop);
  bandShape.lineTo(rOut, outerX);
  bandShape.absarc(0, outerX, rOut, 0, Math.PI, false); // concave outer wall
  bandShape.lineTo(-rOut, bandTop);
  bandShape.lineTo(-rIn, bandTop);
  bandShape.lineTo(-rIn, outerX);
  bandShape.absarc(0, outerX, rIn, Math.PI, 0, true); // concave inner wall (back)
  bandShape.lineTo(rIn, bandTop);
  bandShape.lineTo(rOut, bandTop); // close

  const bandDepth = bodyDepth * 0.6;
  const bandGeo = new THREE.ExtrudeGeometry(bandShape, {
    depth: bandDepth,
    bevelEnabled: false,
    curveSegments: 18,
    steps: 1,
  });
  bandGeo.translate(0, baseY, -bandDepth / 2);
  const band = new THREE.Mesh(bandGeo, m.matte('#8e1d1d', 0.55));
  band.name = 'magnetInnerBand';
  band.castShadow = false;
  group.add(band);

  // -- 3. Pole tips: polished metal caps over each arm top --------------------
  const poleMetal = m.metal('#dfe3ea', 0.26);
  const capHeight = 0.1;
  const capCenterY = baseY + topY + capHeight * 0.5 - 0.02; // straddles the candy top
  const armCenterX = gap + poleR; // centerline of each arm

  const makePoleTip = (signX: number): THREE.Group => {
    const tip = new THREE.Group();
    tip.name = signX > 0 ? 'poleTipRight' : 'poleTipLeft';
    const cx = signX * armCenterX;

    // Main metal block of the pole cap.
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(arm + 0.016, capHeight, bodyDepth + 0.016),
      poleMetal,
    );
    block.name = signX > 0 ? 'poleBlockRight' : 'poleBlockLeft';
    block.castShadow = true;
    block.position.set(cx, capCenterY, 0);
    tip.add(block);

    // Recessed darker face inset into the top of the cap (pole-face read).
    const face = new THREE.Mesh(
      new THREE.BoxGeometry(arm - 0.03, 0.018, bodyDepth - 0.03),
      m.matte('#aeb4be', 0.5),
    );
    face.castShadow = false;
    face.position.set(cx, capCenterY + capHeight * 0.5 - 0.006, 0);
    tip.add(face);

    // Bright chrome seam ring where the metal cap meets the candy arm.
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(arm * 0.5 + 0.01, 0.012, 10, 24),
      m.chrome(),
    );
    ring.rotation.x = Math.PI / 2; // lay flat, axis along Y
    ring.scale.set(1.0, (bodyDepth + 0.02) / (arm + 0.02), 1.0);
    ring.position.set(cx, capCenterY - capHeight * 0.5 + 0.012, 0);
    ring.castShadow = false;
    tip.add(ring);

    return tip;
  };

  group.add(makePoleTip(1));
  group.add(makePoleTip(-1));

  // -- 4. Polarity marks on the FORWARD (-Z) face ----------------------------
  // Small emissive bars embossed on each pole cap, facing forward (-Z): a "+"
  // on the right (north) pole and a "-" on the left (south) pole.
  const markZ = -(bodyDepth / 2 + 0.006); // forward face is -Z
  const markY = capCenterY + 0.012;

  const plusMat = m.emissive('#ffffff', 1.0);
  const plusH = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.016, 0.01), plusMat);
  plusH.name = 'poleMarkNorthH';
  plusH.position.set(armCenterX, markY, markZ);
  group.add(plusH);
  const plusV = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.07, 0.01), plusMat);
  plusV.name = 'poleMarkNorthV';
  plusV.position.set(armCenterX, markY, markZ);
  group.add(plusV);

  const minus = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, 0.016, 0.01),
    m.emissive('#9fd8ff', 1.0),
  );
  minus.name = 'poleMarkSouth';
  minus.position.set(-armCenterX, markY, markZ);
  group.add(minus);

  // -- 5. Side accent ribs ----------------------------------------------------
  // A pair of slim chrome ribs running up each outer arm flank to break the
  // candy expanse and add a layered, manufactured read.
  const ribGeo = new THREE.BoxGeometry(0.014, topY * 0.62, 0.016);
  const ribMat = m.chrome();
  const ribLift = baseY + outerX + topY * 0.5 * 0.62;
  for (const signX of [1, -1]) {
    for (const signZ of [1, -1]) {
      const rib = new THREE.Mesh(ribGeo, ribMat);
      rib.name = 'armRib';
      rib.castShadow = true;
      rib.position.set(
        signX * (outerX + 0.006),
        ribLift,
        signZ * (bodyDepth * 0.28),
      );
      group.add(rib);
    }
  }

  // -- 6. Dark ground contact pad --------------------------------------------
  const padGeo = new THREE.CylinderGeometry(outerX * 1.18, outerX * 1.3, baseY * 2, 24);
  const pad = new THREE.Mesh(padGeo, m.groundContact('#2a0d0d'));
  pad.name = 'contactPad';
  pad.position.set(0, baseY, 0);
  pad.scale.set(1.0, 1.0, (bodyDepth + 0.12) / (outerX * 2.36));
  pad.receiveShadow = true;
  group.add(pad);

  return group;
}
