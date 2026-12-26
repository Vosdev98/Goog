import * as THREE from 'three';
import type { MaterialLibrary } from '../../MaterialLibrary';

/**
 * build_mine — "Wobble", a menacing spiky sea-mine HAZARD (~1.05m tall).
 *
 * Reads as DANGER at a glance: a dark chrome sphere body bristling with
 * conical spikes, a single large glowing-red googly eye on the front (-Z)
 * ringed by a hot red emissive band, plus riveted plate seams and a heavy
 * contact shadow. Distinct from the round, friendly candy rewards.
 *
 * Conventions: +Y up, FORWARD = -Z, origin on the ground (y=0), lowest
 * point ~y=0, total height ~1.05m.
 */
export function build_mine(m: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = 'mine';

  // --- Layout constants -----------------------------------------------------
  const bodyRadius = 0.4;
  const centerY = 0.52; // body centre height so the lowest spike clears y~0

  // Shared materials (cached in the library — never disposed here).
  const shellMat = m.metal('#2b3340', 0.28);
  const spikeMat = m.metal('#3a4350', 0.34);
  const trimMat = m.metal('#1c222c', 0.5);
  const boltMat = m.chrome();

  // --- Core body group ------------------------------------------------------
  const core = new THREE.Group();
  core.name = 'mineCore';
  core.position.y = centerY;
  group.add(core);

  // Dark chrome sphere body, very slightly squashed so it sits like a buoy.
  const bodyGeo = new THREE.SphereGeometry(bodyRadius, 24, 20);
  const body = new THREE.Mesh(bodyGeo, shellMat);
  body.name = 'mineBody';
  body.scale.set(1.0, 0.94, 1.0);
  body.castShadow = true;
  body.receiveShadow = true;
  core.add(body);

  // Two riveted plate seams (equator + a higher latitude) for hull plating.
  const seamRingGeo = new THREE.TorusGeometry(bodyRadius * 0.99, 0.022, 10, 40);
  const equator = new THREE.Mesh(seamRingGeo, trimMat);
  equator.name = 'mineSeamEquator';
  equator.rotation.x = Math.PI / 2;
  equator.scale.set(1, 1, 0.6);
  equator.castShadow = true;
  core.add(equator);

  const upperSeamGeo = new THREE.TorusGeometry(bodyRadius * 0.74, 0.018, 10, 36);
  const upperSeam = new THREE.Mesh(upperSeamGeo, trimMat);
  upperSeam.name = 'mineSeamUpper';
  upperSeam.rotation.x = Math.PI / 2;
  upperSeam.position.y = bodyRadius * 0.5;
  upperSeam.scale.set(1, 1, 0.6);
  core.add(upperSeam);

  // --- Spike kit (shared geometries, instanced-by-hand placement) -----------
  // One conical spike geometry reused ~12 times, each with a flared collar
  // base so the silhouette bristles instead of reading as smooth pins.
  const spikeLen = 0.34;
  const spikeGeo = new THREE.ConeGeometry(0.07, spikeLen, 14, 1, false);
  spikeGeo.translate(0, spikeLen * 0.5, 0); // base at local origin, tip up +Y
  const collarGeo = new THREE.CylinderGeometry(0.105, 0.13, 0.07, 14, 1, false);
  collarGeo.translate(0, 0.035, 0);
  const tipGeo = new THREE.SphereGeometry(0.018, 8, 6); // tiny dull tip glint

  const up = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3();
  const quat = new THREE.Quaternion();

  // Spike directions: a ring of 8 around the "waist" plus a few off-axis ones
  // for asymmetry (none pointing straight at the eye lane on -Z front face).
  const dirs: THREE.Vector3[] = [];
  const ringCount = 8;
  for (let i = 0; i < ringCount; i++) {
    const a = (i / ringCount) * Math.PI * 2 + 0.18;
    const lift = Math.sin(i * 1.7) * 0.22; // wobble the ring vertically
    dirs.push(new THREE.Vector3(Math.cos(a), lift, Math.sin(a)).normalize());
  }
  // Top spike + two upper-diagonal spikes for a crown read.
  dirs.push(new THREE.Vector3(0.0, 1.0, 0.0).normalize());
  dirs.push(new THREE.Vector3(0.55, 0.85, 0.4).normalize());
  dirs.push(new THREE.Vector3(-0.5, 0.8, -0.45).normalize());

  const spikeRoot = new THREE.Group();
  spikeRoot.name = 'mineSpikes';
  core.add(spikeRoot);

  for (let i = 0; i < dirs.length; i++) {
    dir.copy(dirs[i]).normalize();
    quat.setFromUnitVectors(up, dir);

    const seat = bodyRadius * 0.92;

    const collar = new THREE.Mesh(collarGeo, spikeMat);
    collar.quaternion.copy(quat);
    collar.position.copy(dir).multiplyScalar(seat);
    collar.castShadow = true;
    spikeRoot.add(collar);

    const spike = new THREE.Mesh(spikeGeo, spikeMat);
    spike.name = `mineSpike${i}`;
    spike.quaternion.copy(quat);
    spike.position.copy(dir).multiplyScalar(seat + 0.05);
    spike.castShadow = true;
    spikeRoot.add(spike);

    const tip = new THREE.Mesh(tipGeo, boltMat);
    tip.position.copy(dir).multiplyScalar(seat + 0.05 + spikeLen);
    spikeRoot.add(tip);
  }

  // Rivet bolts scattered on the front hemisphere for industrial menace.
  const boltGeo = new THREE.SphereGeometry(0.022, 8, 6);
  const boltAngles: Array<[number, number]> = [
    [0.9, -0.5], [0.9, 0.5], [-0.9, -0.45], [-0.9, 0.5], [0.0, -1.0], [0.0, 1.0],
  ];
  for (let i = 0; i < boltAngles.length; i++) {
    const [yaw, pitch] = boltAngles[i];
    const bd = new THREE.Vector3(
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      -Math.cos(yaw) * Math.cos(pitch), // bias toward -Z front
    ).normalize();
    const bolt = new THREE.Mesh(boltGeo, boltMat);
    bolt.position.copy(bd).multiplyScalar(bodyRadius * 0.97);
    core.add(bolt);
  }

  // --- Front eye assembly (faces -Z) ----------------------------------------
  const eye = new THREE.Group();
  eye.name = 'mineEye';
  const eyeZ = -(bodyRadius * 0.86);
  eye.position.set(0, 0.06, eyeZ);
  core.add(eye);

  // Recessed dark socket plate so the eye sits in a housing, not on the skin.
  const socketGeo = new THREE.CylinderGeometry(0.19, 0.215, 0.05, 24);
  const socket = new THREE.Mesh(socketGeo, trimMat);
  socket.name = 'mineEyeSocket';
  socket.rotation.x = Math.PI / 2;
  socket.position.z = 0.01;
  socket.castShadow = true;
  eye.add(socket);

  // Hot red emissive warning band ringing the eye — primary danger signal.
  const bandGeo = new THREE.TorusGeometry(0.175, 0.03, 12, 40);
  const band = new THREE.Mesh(bandGeo, m.emissive('#ff2a2a', 2.6));
  band.name = 'mineWarningBand';
  band.position.z = -0.02;
  eye.add(band);

  // Glossy white eyeball, slightly proud of the socket.
  const eyeballGeo = new THREE.SphereGeometry(0.16, 20, 16);
  const eyeball = new THREE.Mesh(eyeballGeo, m.eyeWhite());
  eyeball.name = 'mineEyeWhite';
  eyeball.position.z = -0.04;
  eyeball.scale.set(1, 1, 0.82);
  eyeball.castShadow = true;
  eye.add(eyeball);

  // Bloodshot iris ring sitting proud of the eyeball front pole, oriented to
  // face the -Z viewer (RingGeometry's front normal is +Z, so spin it 180°
  // about Y so the lit face points down-front toward the camera). A flat
  // CircleGeometry here would be back-face culled and buried in the opaque
  // eyeball; a forward-facing ring reads as a sickly red halo around the pupil.
  const irisGeo = new THREE.RingGeometry(0.052, 0.105, 28);
  const iris = new THREE.Mesh(irisGeo, m.emissive('#ff3a2a', 1.7));
  iris.name = 'mineIris';
  iris.position.set(0.02, -0.018, -0.205);
  iris.rotation.y = Math.PI; // flip front face toward -Z (the viewer)
  eye.add(iris);

  // Deep glossy pupil, googly-offset (down-left) for a wild, unstable look.
  const pupilGeo = new THREE.SphereGeometry(0.066, 16, 12);
  const pupil = new THREE.Mesh(pupilGeo, m.pupil());
  pupil.name = 'minePupil';
  pupil.position.set(0.025, -0.022, -0.205);
  pupil.scale.set(1, 1, 0.7);
  eye.add(pupil);

  // Tiny specular catch-light so the eye looks wet and alive.
  const glintGeo = new THREE.SphereGeometry(0.018, 10, 8);
  const glint = new THREE.Mesh(glintGeo, m.emissive('#ffffff', 2.2));
  glint.position.set(-0.02, 0.02, -0.225);
  eye.add(glint);

  // --- Mooring cable / tether (curved tube from underside toward the floor) -
  // Sells the sea-mine read and breaks the perfectly round candy silhouette.
  const cablePts = [
    new THREE.Vector3(0.0, centerY - bodyRadius * 0.9, 0.06),
    new THREE.Vector3(0.06, centerY - bodyRadius * 1.4, 0.12),
    new THREE.Vector3(0.02, 0.16, 0.14),
    new THREE.Vector3(-0.04, 0.02, 0.1),
  ];
  const cableCurve = new THREE.CatmullRomCurve3(cablePts);
  const cableGeo = new THREE.TubeGeometry(cableCurve, 18, 0.028, 8, false);
  const cable = new THREE.Mesh(cableGeo, trimMat);
  cable.name = 'mineCable';
  cable.castShadow = true;
  group.add(cable);

  // Small anchor lug where the cable meets the floor.
  const lugGeo = new THREE.CylinderGeometry(0.07, 0.09, 0.05, 12);
  const lug = new THREE.Mesh(lugGeo, spikeMat);
  lug.name = 'mineAnchor';
  lug.position.set(-0.04, 0.025, 0.1);
  lug.castShadow = true;
  group.add(lug);

  // --- Ground contact shadow disc -------------------------------------------
  const contactGeo = new THREE.CircleGeometry(0.46, 28);
  const contact = new THREE.Mesh(contactGeo, m.groundContact('#0b0e13'));
  contact.name = 'mineContact';
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.004;
  contact.receiveShadow = true;
  group.add(contact);

  return group;
}
