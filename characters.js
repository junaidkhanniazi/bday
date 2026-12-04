// characters.js
// Do stylized insaan, poore ke poore code se bane hue - koi model file nahi, koi download nahi.
//
// Rig ka usool: har jor (joint) apne parent ka bacha hai, aur har limb ka pivot
// uske UPAR wale sire par hota hai. Isliye limb ko ghumao to wo apne jor se ghoomta hai,
// beech se nahi. Yehi wajah hai ke chalna aur ghutna tekna dono ek hi rig se ho jate hain.

import * as THREE from 'three';

const mat = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0, flatShading: true, ...opts });

// Ek limb: group ka pivot upar, mesh neeche latka hua.
function limb(len, rTop, rBot, material, seg = 7) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, seg), material);
  m.position.y = -len / 2;
  m.castShadow = true;
  g.add(m);
  g.userData.len = len;
  return g;
}

function ball(r, material, detail = 1) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, detail), material);
  m.castShadow = true;
  return m;
}

/**
 * @param {object} p palette: skin, hair, top, bottom, shoe
 * @param {boolean} female  dress + lambe baal
 */
export function makeCharacter(p, female = false) {
  const M = {
    skin: mat(p.skin, { roughness: 0.65 }),
    hair: mat(p.hair, { roughness: 0.95 }),
    top: mat(p.top),
    bottom: mat(p.bottom),
    shoe: mat(p.shoe ?? 0x2b2320),
  };

  const root = new THREE.Group();          // zameen par, paon ke neeche
  const hips = new THREE.Group();          // sara jism yahan se latakta hai
  hips.position.y = 0.90;
  root.add(hips);

  // ---- torso ----
  const torso = new THREE.Group();
  hips.add(torso);
  {
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.16, 0.52, 8), M.top);
    chest.position.y = 0.26; chest.castShadow = true;
    torso.add(chest);
    // kandhon ka halka sa ubhaar - warna gardan seedhi lakri lagti hai
    const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.34, 3, 8), M.top);
    shoulders.rotation.z = Math.PI / 2;
    shoulders.position.y = 0.47; shoulders.castShadow = true;
    torso.add(shoulders);
  }

  // ---- gardan + sar ----
  const neck = new THREE.Group();
  neck.position.y = 0.56;
  torso.add(neck);
  {
    const n = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.10, 6), M.skin);
    n.position.y = 0.05; n.castShadow = true;
    neck.add(n);
  }
  const head = new THREE.Group();
  head.position.y = 0.11;
  neck.add(head);
  {
    const skull = ball(0.155, M.skin, 1);
    skull.scale.set(0.94, 1.08, 0.96);
    skull.position.y = 0.14;
    head.add(skull);

    // baal - larki ke lambe, larke ke chhote
    if (female) {
      const cap = ball(0.168, M.hair, 1);
      cap.scale.set(1, 0.92, 1); cap.position.y = 0.17;
      head.add(cap);
      const fall = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.30, 3, 8), M.hair);
      fall.position.set(0, 0.02, -0.03); fall.scale.z = 0.72; fall.castShadow = true;
      head.add(fall);
    } else {
      const cap = ball(0.162, M.hair, 1);
      cap.scale.set(1, 0.66, 1); cap.position.y = 0.215;
      head.add(cap);
    }
  }

  // ---- baazu ----
  function arm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(0.205 * side, 0.44, 0);
    torso.add(shoulder);
    const upper = limb(0.30, 0.062, 0.052, M.top);
    shoulder.add(upper);
    const elbow = new THREE.Group();
    elbow.position.y = -0.30;
    upper.add(elbow);
    const fore = limb(0.28, 0.05, 0.042, M.skin);
    elbow.add(fore);
    const hand = ball(0.055, M.skin, 0);
    hand.position.y = -0.28;
    fore.add(hand);
    return { shoulder, upper, elbow, fore, hand };
  }
  const armL = arm(1), armR = arm(-1);

  // ---- taangein ----
  function leg(side) {
    const hip = new THREE.Group();
    hip.position.set(0.105 * side, 0, 0);
    hips.add(hip);
    const thigh = limb(0.44, 0.085, 0.072, M.bottom);
    hip.add(thigh);
    const knee = new THREE.Group();
    knee.position.y = -0.44;
    thigh.add(knee);
    const shin = limb(0.42, 0.068, 0.055, M.bottom);
    knee.add(shin);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.22), M.shoe);
    foot.position.set(0, -0.44, 0.05); foot.castShadow = true;
    shin.add(foot);
    return { hip, thigh, knee, shin, foot };
  }
  const legL = leg(1), legR = leg(-1);

  // ---- larki ka libaas (taangon ke upar, isliye aakhir mein) ----
  if (female) {
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.46, 10, 1, true), M.top);
    skirt.position.y = 0.03;
    skirt.castShadow = true;
    skirt.material = M.top.clone();
    skirt.material.side = THREE.DoubleSide;
    hips.add(skirt);
  }

  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });

  return { root, hips, torso, neck, head, armL, armR, legL, legR, female };
}

/* =========================================================
   POSES
   Sab kuch ek hi jagah - taake koi pose kahin aur se chupke na badle.
   ========================================================= */
const lerp = THREE.MathUtils.lerp;

/**
 * @param {object} c   makeCharacter ka natija
 * @param {object} s   { walkPhase, walk, kneel, look, breathe }
 *   walk  0..1  chalne ki shiddat (0 = khara hua)
 *   kneel 0..1  ghutna tekne ka amal
 *   look  -1..1 sar ka upar/neeche jhukna
 */
export function pose(c, s) {
  const walkPhase = s.walkPhase ?? 0;
  const w = s.walk ?? 0;
  const k = s.kneel ?? 0;
  const look = s.look ?? 0;
  const br = s.breathe ?? 0;

  const sw = Math.sin(walkPhase);
  const cw = Math.cos(walkPhase * 2);

  // ---------- CHALNA ----------
  // taangein ulti chalti hain, baazu taangon ke ulat - warna banda robot lagta hai
  let thighL = sw * 0.62 * w;
  let thighR = -sw * 0.62 * w;
  let kneeL = Math.max(0, -sw) * 0.85 * w;
  let kneeR = Math.max(0, sw) * 0.85 * w;
  let armLx = -sw * 0.55 * w;
  let armRx = sw * 0.55 * w;
  let elbowL = 0.25 * w, elbowR = 0.25 * w;
  let hipY = 0.90 - Math.abs(cw) * 0.022 * w;
  let torsoX = 0.06 * w;
  let torsoY = sw * 0.07 * w;   // kandhe halke se ghoomte hain
  let rootY = 0;

  // ---------- GHUTNA TEKNA ----------
  // dayan ghutna zameen par, bayan aage - classic proposal pose
  if (k > 0) {
    thighR = lerp(thighR, -1.62, k);   // peechhe wali taang mur ke neeche
    kneeR = lerp(kneeR, 2.05, k);
    thighL = lerp(thighL, -1.40, k);   // saamne wali taang uthi hui
    kneeL = lerp(kneeL, 1.45, k);

    rootY = lerp(rootY, -0.42, k);     // sara jism neeche
    hipY = lerp(hipY, 0.90, k);
    torsoX = lerp(torsoX, -0.10, k);   // thora aage jhuka hua

    armLx = lerp(armLx, -0.85, k);     // dono hath aage, dena wale andaz mein
    armRx = lerp(armRx, -0.72, k);
    elbowL = lerp(elbowL, 0.95, k);
    elbowR = lerp(elbowR, 0.85, k);
    torsoY = lerp(torsoY, 0, k);
  }

  // ---------- laga do ----------
  c.root.position.y = rootY;
  c.hips.position.y = hipY;
  c.torso.rotation.x = torsoX + br * 0.012;
  c.torso.rotation.y = torsoY;

  c.legL.thigh.rotation.x = thighL;
  c.legR.thigh.rotation.x = thighR;
  c.legL.knee.rotation.x = kneeL;
  c.legR.knee.rotation.x = kneeR;

  c.armL.shoulder.rotation.x = armLx;
  c.armR.shoulder.rotation.x = armRx;
  c.armL.shoulder.rotation.z = -0.10 - k * 0.12;
  c.armR.shoulder.rotation.z = 0.10 + k * 0.12;
  c.armL.elbow.rotation.x = -elbowL;
  c.armR.elbow.rotation.x = -elbowR;

  c.neck.rotation.x = -look * 0.42;
  c.head.rotation.x = -look * 0.22;
}

/** Larki ka apna andaz: hath chehre ki taraf, sar halka sa jhuka hua. */
export function poseSurprise(c, amount, breathe) {
  const a = THREE.MathUtils.clamp(amount, 0, 1);
  c.armL.shoulder.rotation.x = lerp(-0.05, -1.15, a);
  c.armR.shoulder.rotation.x = lerp(-0.05, -1.02, a);
  c.armL.elbow.rotation.x = lerp(-0.18, -1.85, a);
  c.armR.elbow.rotation.x = lerp(-0.18, -1.70, a);
  c.armL.shoulder.rotation.z = lerp(-0.10, -0.30, a);
  c.armR.shoulder.rotation.z = lerp(0.10, 0.30, a);
  c.torso.rotation.x = -0.02 + breathe * 0.014;
  c.neck.rotation.x = lerp(0, 0.16, a);
  c.head.rotation.z = lerp(0, 0.10, a);
}
