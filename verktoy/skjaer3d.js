// Ekte 3D-dreiebenk for skjæredatasimulatoren (three.js, ligger i verktoy/three/).
// Siden tegner fortsatt spon, «sett fra enden» og tekst i 2D oppå. Feiler WebGL, brukes den gamle 2D-tegningen.
import * as THREE from './three/three.module.js';

const cv = document.getElementById('cv');
let renderer;
try {
  const gl = document.createElement('canvas');
  gl.setAttribute('aria-hidden', 'true');
  renderer = new THREE.WebGLRenderer({canvas: gl, antialias: true, alpha: false});
} catch (e) { renderer = null; }

if (renderer) {
  // lerretene oppå hverandre: 3D under, 2D (spon og tekst) over
  const box = document.createElement('div');
  box.style.cssText = 'position:relative;display:block';
  cv.parentNode.insertBefore(box, cv); box.appendChild(renderer.domElement); box.appendChild(cv);
  Object.assign(renderer.domElement.style, {position:'absolute', left:'0', top:'0', width:'100%', height:'100%', display:'none'});
  cv.style.position = 'relative';
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 2, 0.1, 100);

  // Enkelt «verksted» som speiles i blankt metall
  const pm = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene(); env.background = new THREE.Color(0x8a9096);
  const lamp = (w, h, x, y, z, ry, rx, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color(k, k, k), side: THREE.DoubleSide})); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, 0); env.add(m); };
  lamp(30, 6, 0, 12, 0, 0, Math.PI/2, 6);      // taklys
  lamp(14, 10, 0, 3, 14, 0, 0, 2.2);          // lys forfra
  lamp(10, 10, -14, 2, 0, Math.PI/2, 0, 1.2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({color: 0x3a3f44})); floor.rotation.x = -Math.PI/2; floor.position.y = -6; env.add(floor);
  scene.environment = pm.fromScene(env, 0.04).texture;

  scene.add(new THREE.HemisphereLight(0xffffff, 0x50565c, 0.8));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(-3, 12, 7); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, {left:-10, right:10, top:8, bottom:-8, near:1, far:40});
  sun.shadow.bias = -0.0004; sun.shadow.radius = 4;
  scene.add(sun);

  // Maskinbenk (vange) under emnet
  const steelDark = new THREE.MeshStandardMaterial({color: 0x4a5157, metalness: .6, roughness: .45});
  const bed = new THREE.Mesh(new THREE.BoxGeometry(17, 0.8, 5.5), new THREE.MeshStandardMaterial({color: 0x5b6369, metalness: .3, roughness: .6}));
  bed.position.set(0, -2.9, 0.6); bed.receiveShadow = true; scene.add(bed);
  for (const z of [-1.4, 2.6]) { const w = new THREE.Mesh(new THREE.BoxGeometry(16, 0.25, 0.7), steelDark); w.position.set(0, -2.4, z); w.receiveShadow = w.castShadow = true; scene.add(w); }

  // Tekstur med svake striper rundt emnet, så rotasjonen synes
  const tc = document.createElement('canvas'); tc.width = 512; tc.height = 8;
  const tx = tc.getContext('2d'); tx.fillStyle = '#fff'; tx.fillRect(0, 0, 512, 8);
  for (let i = 0; i < 6; i++) { tx.fillStyle = 'rgba(0,0,0,.18)'; tx.fillRect(i*512/6, 0, 10, 8); tx.fillStyle = 'rgba(0,0,0,.07)'; tx.fillRect(i*512/6 + 40, 0, 4, 8); }
  const stripe = new THREE.CanvasTexture(tc); stripe.colorSpace = THREE.SRGBColorSpace;

  // Spindel: chuck + emne, roterer om x-aksen. Positiv rotasjon: fremsiden (mot operatøren, +z) går NED mot skjæret.
  const spin = new THREE.Group(); scene.add(spin);
  const X0 = -4.6, XE = 4.6;
  const chuckMat = new THREE.MeshStandardMaterial({color: 0x585f66, metalness: .75, roughness: .35});
  const chuck = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 1.3, 64), chuckMat);
  chuck.rotation.z = Math.PI/2; chuck.position.x = X0 - 0.95; chuck.castShadow = true; spin.add(chuck);
  const jaws = [];
  for (let k = 0; k < 3; k++) {
    const j = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.9, 0.55), new THREE.MeshStandardMaterial({color: 0x6f777e, metalness: .7, roughness: .35}));
    j.castShadow = true; jaws.push(j); spin.add(j);
  }
  const wpMat = new THREE.MeshStandardMaterial({color: 0x9aa3aa, metalness: .9, roughness: .28, map: stripe});
  const faceMat = new THREE.MeshStandardMaterial({color: 0x9aa3aa, metalness: .9, roughness: .4});
  const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 96, 1, true);
  const discGeo = new THREE.CylinderGeometry(1, 1, 0.001, 96);
  const mk = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.rotation.z = Math.PI/2; m.castShadow = true; m.receiveShadow = true; spin.add(m); return m; };
  const uncut = mk(cylGeo, wpMat), cut = mk(cylGeo, wpMat), shoulder = mk(discGeo, faceMat), endFace = mk(discGeo, faceMat);

  // Dreiestål: DNMG-skjær i PDJNR-holder, samme mål som 2D-tegningen (nesen i origo, skjærsiden opp)
  const tool = new THREE.Group(); scene.add(tool);
  const rad = d => d*Math.PI/180;
  const L = 0.8, u = L/36;
  const N = [0, 0], A = [L*Math.cos(rad(87)), L*Math.sin(rad(87))], B = [L*Math.cos(rad(32)), L*Math.sin(rad(32))];
  const C = [A[0]+B[0], A[1]+B[1]], P = [N, B, C, A], M = [C[0]/2, C[1]/2];
  const shape = (pts, holes) => { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); s.closePath(); (holes || []).forEach(h => s.holes.push(h)); return s; };
  const toward = (pts, k) => pts.map(p => [M[0] + (p[0]-M[0])*k, M[1] + (p[1]-M[1])*k]);
  // Shape-y blir verdens z (mot operatøren) og tykkelsen går nedover
  const flat = (s, depth, mat, y) => { const g = new THREE.ExtrudeGeometry(s, {depth, bevelEnabled: true, bevelThickness: depth*0.08, bevelSize: Math.min(depth*0.08, 0.02), bevelSegments: 2}); const m = new THREE.Mesh(g, mat); m.rotation.x = Math.PI/2; m.position.y = y; m.castShadow = true; m.receiveShadow = true; tool.add(m); return m; };
  const sc = p => [p[0]*u, p[1]*u];
  const holderPts = [B, sc([81, 50]), sc([81, 240]), sc([16, 240]), sc([16, 93]), sc([6, 90]), [A[0]-u, A[1]+2*u]];
  const holderMat = new THREE.MeshStandardMaterial({color: 0x30363b, metalness: .55, roughness: .4});
  flat(shape(holderPts), 0.55, holderMat, -0.07);
  flat(shape(toward(P, 1.06)), 0.04, new THREE.MeshStandardMaterial({color: 0x8b9298, metalness: .6, roughness: .4}), -0.06); // underlagsplate
  const gold = new THREE.MeshStandardMaterial({color: 0xd6b24a, metalness: .85, roughness: .32});
  const hole = new THREE.Path(); hole.absarc(M[0], M[1], 5*u, 0, Math.PI*2, true);
  flat(shape(P, [hole]), 0.1, gold, 0.03);                                                       // skjæret
  flat(shape(toward(P, .78)), 0.012, new THREE.MeshStandardMaterial({color: 0x8f7225, metalness: .8, roughness: .45}), 0.045); // sponbryter-spor
  const plat = new THREE.Path(); plat.absarc(M[0], M[1], 6.6*u, 0, Math.PI*2, true);
  flat(shape(toward(P, .55), [plat]), 0.012, gold, 0.057);                                      // platå
  const screw = new THREE.Mesh(new THREE.CylinderGeometry(4.6*u, 4.6*u, 0.12, 24), new THREE.MeshStandardMaterial({color: 0x1d2125, metalness: .7, roughness: .4}));
  screw.position.set(M[0], 0.0, M[1]); tool.add(screw);
  // stålholder (verktøyblokk) og planslede under skaftet
  const post = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 1.5), new THREE.MeshStandardMaterial({color: 0x6a7278, metalness: .5, roughness: .45}));
  post.position.set(48*u, -0.62 - 0.45, 175*u); post.castShadow = post.receiveShadow = true; tool.add(post);
  const slide = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.3, 3.2), new THREE.MeshStandardMaterial({color: 0x585f65, metalness: .45, roughness: .5}));
  slide.position.set(48*u, -1.67, 175*u); slide.castShadow = slide.receiveShadow = true; tool.add(slide);
  const lock = new THREE.Mesh(new THREE.CylinderGeometry(7*u, 7*u, 0.1, 24), screw.material); lock.position.set(15*u, -0.02, 64*u); tool.add(lock);
  const glow = new THREE.PointLight ? null : null;

  let lastBench = '';
  window.Sim3D = {
    ok: true,
    hide() { if (renderer.domElement.style.display !== 'none') { renderer.domElement.style.display = 'none'; cv.style.background = ''; } },
    // p: {W, H, WL, D, ap, prog, phase, col, bench}
    lathe(p) {
      const el = renderer.domElement;
      if (el.style.display !== 'block') { el.style.display = 'block'; cv.style.background = 'transparent'; }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(p.W*dpr), h = Math.round(p.H*dpr);
      if (el.width !== w || el.height !== h) renderer.setSize(p.W, p.H, false), renderer.setPixelRatio(dpr);
      if (p.bench !== lastBench) { scene.background = new THREE.Color(p.bench); renderer.setClearColor(new THREE.Color(p.bench)); lastBench = p.bench; }
      const r = 0.42 + (p.D - 5)/195*1.25;
      const rc = r - Math.min(Math.max(p.ap/(p.D/2)*r, 0.04), r*0.6);
      const xt = XE - 0.25 - p.prog*(XE - X0 - 0.9);
      wpMat.color.set(p.col); faceMat.color.set(p.col);
      uncut.scale.set(r, xt - X0, r); uncut.position.x = (X0 + xt)/2;
      cut.scale.set(rc, XE - xt, rc); cut.position.x = (xt + XE)/2;
      shoulder.scale.set(r, 1, r); shoulder.position.x = xt;
      endFace.scale.set(rc, 1, rc); endFace.position.x = XE;
      jaws.forEach((j, k) => { const a = k*2*Math.PI/3; j.position.set(X0 - 0.1, Math.cos(a)*(r + 0.42), Math.sin(a)*(r + 0.42)); j.rotation.x = -a; });
      spin.rotation.x = p.phase;
      tool.position.set(xt, 0, rc);
      // kamera: skrått ovenfra og forfra, emnet til venstre i bildet
      cam.aspect = p.WL/p.H; cam.updateProjectionMatrix();
      cam.position.set(1.0, 11.5, 14.5); cam.lookAt(0.0, -0.9, 1.0);
      renderer.setScissorTest(false); renderer.setViewport(0, 0, p.W, p.H); renderer.clear();
      renderer.setViewport(0, 0, p.WL, p.H);
      renderer.render(scene, cam);
      const v = new THREE.Vector3(xt, 0, rc).project(cam);
      return {tipX: (v.x + 1)/2*p.WL, tipY: (1 - v.y)/2*p.H};
    }
  };
}
