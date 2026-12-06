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

  // Bare en svak skygge under (ingen benk): bildet viser chuck, dreiestål og emne
  const steelDark = new THREE.MeshStandardMaterial({color: 0x4a5157, metalness: .6, roughness: .45});
  const shadowFloor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({opacity: .18}));
  shadowFloor.rotation.x = -Math.PI/2; shadowFloor.position.y = -2.6; shadowFloor.receiveShadow = true; scene.add(shadowFloor);

  // Tekstur med svake striper rundt emnet, så rotasjonen synes
  const tc = document.createElement('canvas'); tc.width = 512; tc.height = 8;
  const tx = tc.getContext('2d'); tx.fillStyle = '#fff'; tx.fillRect(0, 0, 512, 8);
  for (let i = 0; i < 6; i++) { tx.fillStyle = 'rgba(0,0,0,.18)'; tx.fillRect(i*512/6, 0, 10, 8); tx.fillStyle = 'rgba(0,0,0,.07)'; tx.fillRect(i*512/6 + 40, 0, 4, 8); }
  const stripe = new THREE.CanvasTexture(tc); stripe.colorSpace = THREE.SRGBColorSpace;

  // Spindel: chuck + emne, roterer om x-aksen. Positiv rotasjon: fremsiden (mot operatøren, +z) går NED mot skjæret.
  const spin = new THREE.Group(); scene.add(spin);
  const X0 = -4.6, XE = 4.6;
  const chuckMat = new THREE.MeshStandardMaterial({color: 0x585f66, metalness: .75, roughness: .35});
  // Trebakkechuck: kropp + frontplate, og tre trinnbakker som går inn til emnet og griper rundt det
  const FACE = X0 - 0.35;                                   // chuckens frontflate
  const chuck = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 1.3, 64), chuckMat);
  chuck.rotation.z = Math.PI/2; chuck.position.x = FACE - 0.65; chuck.castShadow = true; spin.add(chuck);
  const front = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.1, 0.06, 64), new THREE.MeshStandardMaterial({color: 0x6b737a, metalness: .7, roughness: .3}));
  front.rotation.z = Math.PI/2; front.position.x = FACE - 0.03; spin.add(front);
  const jawMat = new THREE.MeshStandardMaterial({color: 0x7b838a, metalness: .75, roughness: .3});
  const slotMat = new THREE.MeshStandardMaterial({color: 0x2a2f33, metalness: .4, roughness: .6});
  const jaws = [];
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group();
    const outer = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1, 0.62), jawMat);   // ytre, høyt trinn
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1, 0.62), jawMat);   // indre trinn som griper emnet
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1, 0.7), slotMat);    // spor i frontplata
    [outer, inner].forEach(m => { m.castShadow = m.receiveShadow = true; g.add(m); });
    g.add(slot); g.userData = {outer, inner, slot}; jaws.push(g); spin.add(g);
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
  const lock = new THREE.Mesh(new THREE.CylinderGeometry(7*u, 7*u, 0.1, 24), screw.material); lock.position.set(15*u, -0.02, 64*u); tool.add(lock);
  const glow = new THREE.PointLight ? null : null;


  // ---------- Felles for boring og fresing ----------
  const envTex = scene.environment;
  function lightScene(){
    const sc = new THREE.Scene(); sc.environment = envTex;
    sc.add(new THREE.HemisphereLight(0xffffff, 0x50565c, 0.8));
    const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(-3, 12, 10); d.castShadow = true;
    d.shadow.mapSize.set(2048, 2048); Object.assign(d.shadow.camera, {left:-8, right:8, top:8, bottom:-8, near:1, far:40}); d.shadow.bias = -0.0004;
    sc.add(d);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({opacity: .18})); f.rotation.x = -Math.PI/2; f.position.y = -2.2; f.receiveShadow = true; sc.add(f);
    return sc;
  }
  // skrulinjer (sponspor) på bor og fres
  function fluteTex(dark){
    const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.fillStyle = dark;
    for (let k = -1; k < 3; k++) { g.beginPath(); g.moveTo(k*128, 256); g.lineTo(k*128 + 70, 256); g.lineTo(k*128 + 70 + 256, 0); g.lineTo(k*128 + 256, 0); g.closePath(); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  // skravur for snittflaten
  const hc = document.createElement('canvas'); hc.width = hc.height = 64; { const g = hc.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0,0,64,64); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; for (let k = -64; k < 128; k += 16) { g.beginPath(); g.moveTo(k, 64); g.lineTo(k + 64, 0); g.stroke(); } }
  const hatch = new THREE.CanvasTexture(hc); hatch.wrapS = hatch.wrapT = THREE.RepeatWrapping; hatch.repeat.set(2, 2); hatch.colorSpace = THREE.SRGBColorSpace;
  const camB = new THREE.PerspectiveCamera(30, 2, 0.1, 100), camM = new THREE.PerspectiveCamera(30, 2, 0.1, 100);
  const view = (sc, cm, W, H) => {
    renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H);
    cm.aspect = W/H; cm.updateProjectionMatrix(); renderer.render(sc, cm);
  };
  // smale skjermer (mobil): kameraet trekkes lenger unna så hele maskinen er med
  const place = (cm, pos, look, aspect) => { const k = Math.max(1, 1.5/aspect); cm.position.set(look[0] + (pos[0]-look[0])*k, look[1] + (pos[1]-look[1])*k, look[2] + (pos[2]-look[2])*k); cm.lookAt(look[0], look[1], look[2]); };
  const proj = (cm, x, y, z, W, H) => { const v = new THREE.Vector3(x, y, z).project(cm); return [(v.x + 1)/2*W, (1 - v.y)/2*H]; };

  // Ekte skjærende verktøy: tverrsnitt med sponspor som vris rundt aksen. Høyrespiral (som vanlige bor og freser): sett forfra stiger sporene mot høyre, og når verktøyet roterer med klokka sett ovenfra, vandrer sporene oppover (sponet føres opp). y = 0 er spissen/enden.
  // o: {R, web, flutes, flute (vinkelbredde), cutLen, shankLen, pitch, tip (høyde på spissen, 0 = flat ende)}
  function fluted(o){
    const N = 96, pos = [], idx = [];
    const prof = th => {                                    // radius i vinkel th
      let r = o.R;
      for (let k = 0; k < o.flutes; k++) {
        let d = Math.abs(((th - k*2*Math.PI/o.flutes) % (2*Math.PI) + 3*Math.PI) % (2*Math.PI) - Math.PI);
        if (d < o.flute) { const q = d/o.flute; r = Math.min(r, o.web + (o.R - o.web)*Math.pow(q, 1.6)); }
      }
      return r;
    };
    const ring = (y, sc, twist, plain) => { const base = pos.length/3; for (let i = 0; i < N; i++) { const th = i/N*2*Math.PI, r = (plain ? o.R : prof(th))*sc, a = th + twist; pos.push(Math.cos(a)*r, y, Math.sin(a)*r); } return base; };
    const rings = [];
    const tipSteps = o.tip > 0 ? 10 : 0, steps = 70;
    if (o.tip > 0) for (let j = 0; j <= tipSteps; j++) { const y = o.tip*j/tipSteps; rings.push(ring(y, Math.max(0.02, j/tipSteps), -y/o.pitch*2*Math.PI)); }
    for (let j = o.tip > 0 ? 1 : 0; j <= steps; j++) { const y = o.tip + (o.cutLen - o.tip)*j/steps; rings.push(ring(y, 1, -y/o.pitch*2*Math.PI)); }
    rings.push(ring(o.cutLen + 0.08, 1, 0, true));          // overgang til skaftet
    rings.push(ring(o.cutLen + o.shankLen, 1, 0, true));
    for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < N; i++) {
      const a = rings[k] + i, b = rings[k] + (i + 1)%N, c = rings[k+1] + i, d = rings[k+1] + (i + 1)%N;
      idx.push(a, c, b, b, c, d);
    }
    // lokk i begge ender
    const cap = (r0, y, flip) => { const ci = pos.length/3; pos.push(0, y, 0); for (let i = 0; i < N; i++) { const a = r0 + i, b = r0 + (i + 1)%N; flip ? idx.push(ci, a, b) : idx.push(ci, b, a); } };
    cap(rings[0], 0, true); cap(rings[rings.length - 1], o.cutLen + o.shankLen, false);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  const toolMat = hm => new THREE.MeshStandardMaterial({color: hm ? 0x9aa1a7 : 0xdfe3e6, metalness: .9, roughness: hm ? .32 : .22});

  // ---------- Boring: emne skåret gjennom hullet, bor i borekjoks ----------
  const sB = lightScene();
  const blkSide = new THREE.MeshStandardMaterial({color: 0x9aa3aa, metalness: .85, roughness: .35});
  const blkCut = new THREE.MeshStandardMaterial({color: 0x9aa3aa, metalness: .4, roughness: .6, map: hatch});
  let blk = null, blkKey = '';
  const holeMat = new THREE.MeshStandardMaterial({color: 0x6d757c, metalness: .8, roughness: .45, side: THREE.BackSide});
  const holeWall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 48, 1, true, Math.PI/2, Math.PI), holeMat); sB.add(holeWall);
  const drill = new THREE.Group(); sB.add(drill);
  const drillMats = {false: toolMat(false), true: toolMat(true)};
  let dMesh = null, dKey = '';
  const kMat = new THREE.MeshStandardMaterial({color: 0x5d656b, metalness: .75, roughness: .3});
  const kBody = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.1, 48), kMat), kCone = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.3, 0.45, 48), kMat);
  kBody.castShadow = kCone.castShadow = true; sB.add(kBody); sB.add(kCone);
  const blkParts = [];
  function block(d, rp, cone){
    const key = [d.toFixed(3), rp.toFixed(3), cone.toFixed(3)].join();
    if (key === blkKey) return; blkKey = key;
    blkParts.forEach(m => { sB.remove(m); m.geometry.dispose(); }); blkParts.length = 0;
    const W = 3, B = -1.8, Z = 2.6, wall = Math.max(0, d - cone);
    const add = (g, mat, setup) => { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; setup && setup(m); sB.add(m); blkParts.push(m); };
    // snittflaten foran (z = 0) med hullprofilen: sylinder + spiss
    const f = new THREE.Shape(); f.moveTo(-W, B); f.lineTo(W, B); f.lineTo(W, 0);
    if (d > 0.001) { f.lineTo(rp, 0); f.lineTo(rp, -wall); f.lineTo(0, -d); f.lineTo(-rp, -wall); f.lineTo(-rp, 0); }
    f.lineTo(-W, 0); f.closePath();
    const fg = new THREE.ShapeGeometry(f), uv = fg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i)/1.5, uv.getY(i)/1.5);
    add(fg, blkCut, m => m.position.z = 0.003);
    // klossen under hullveggen
    add(new THREE.BoxGeometry(2*W, -wall - B, Z), blkSide, m => m.position.set(0, (B - wall)/2, -Z/2));
    // øverste lag med halvt hull (sett ovenfra: halvsirkel bak snittet)
    if (wall > 0.001) {
      const t = new THREE.Shape(); t.moveTo(-W, -Z); t.lineTo(W, -Z); t.lineTo(W, 0); t.lineTo(rp, 0); t.absarc(0, 0, rp, 0, Math.PI, true); t.lineTo(-W, 0); t.closePath();
      add(new THREE.ExtrudeGeometry(t, {depth: wall, bevelEnabled: false, curveSegments: 32}), blkSide, m => { m.rotation.x = Math.PI/2; m.position.y = 0; });
    }
  }

  // ---------- Fresing: emne med frest spor, fres i spindel ----------
  const sM = lightScene();
  const mMat = new THREE.MeshStandardMaterial({color: 0x9aa3aa, metalness: .85, roughness: .32});
  const parts = [0,1,2,3].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(1,1,1), mMat); m.castShadow = m.receiveShadow = true; sM.add(m); return m; });
  const cutter = new THREE.Group(); sM.add(cutter);
  const millMats = {false: toolMat(false), true: toolMat(true)};
  let endMill = new THREE.Mesh(new THREE.BufferGeometry(), millMats.true), eKey = ''; cutter.add(endMill);
  const faceBody = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.8, 1, 64), new THREE.MeshStandardMaterial({color: 0x3b4247, metalness: .6, roughness: .4})); faceBody.castShadow = true; cutter.add(faceBody);
  const inserts = [];
  for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.22), gold); m.castShadow = true; inserts.push(m); cutter.add(m); }
  const arbor = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 48), new THREE.MeshStandardMaterial({color: 0xa7aeb4, metalness: .55, roughness: .3})); arbor.castShadow = true; sM.add(arbor);

  let lastBench = '';
  window.Sim3D = {
    ok: true,
    hide() { if (renderer.domElement.style.display !== 'none') { renderer.domElement.style.display = 'none'; cv.style.background = ''; } },
    show(bench) {
      const el = renderer.domElement;
      if (el.style.display !== 'block') { el.style.display = 'block'; cv.style.background = 'transparent'; }
      if (bench !== lastBench) { const c = new THREE.Color(bench); scene.background = sB.background = sM.background = c; renderer.setClearColor(c); lastBench = bench; }
    },
    size(W, H) {
      const el = renderer.domElement, dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (el.width !== Math.round(W*dpr) || el.height !== Math.round(H*dpr)) { renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); }
    },
    // p: {W, H, D, tip (grader), hm, prog, phase, col, bench}
    drill(p) {
      this.show(p.bench); this.size(p.W, p.H);
      const rp = 0.14 + p.D/30*0.5, cone = rp/Math.tan(p.tip/2*Math.PI/180);
      const maxD = 1.5, depth = p.prog*maxD;               // dybden spissen har nådd under oversiden
      blkSide.color.set(p.col); blkCut.color.set(p.col);
      block(depth, rp, cone);
      holeWall.visible = depth > cone*0.2;
      const wallH = Math.max(0.001, depth - cone); holeWall.scale.set(rp*0.999, wallH, rp*0.999); holeWall.position.set(0, -wallH/2, 0);
      const tipY = -depth, top = 2.9, bodyLen = top - (tipY + cone);
      const key = [rp.toFixed(3), cone.toFixed(3), p.hm].join();
      if (key !== dKey) {                                   // spiralbor: 2 sponspor, ca. 30° spiralvinkel
        dKey = key; if (dMesh) { drill.remove(dMesh); dMesh.geometry.dispose(); }
        dMesh = new THREE.Mesh(fluted({R: rp, web: rp*0.22, flutes: 2, flute: 1.15, cutLen: 3.4, shankLen: 2, pitch: Math.PI*2*rp/Math.tan(30*Math.PI/180), tip: cone}), drillMats[!!p.hm]);
        dMesh.castShadow = true; drill.add(dMesh);
      }
      dMesh.position.y = tipY;
      drill.rotation.y = -p.phase;                         // med klokka sett ovenfra
      kBody.position.y = top + 0.55; kCone.position.y = top - 0.2;
      place(camB, [2.6, 4.6, 9.5], [0.2, 0.2, 0], p.W/p.H);
      view(sB, camB, p.W, p.H);
      const [tx, ty] = proj(camB, 0, 0, 0, p.W, p.H), [ex, ey] = proj(camB, rp, 0, 0, p.W, p.H), [ax, ay] = proj(camB, 0, top - 0.6, 0, p.W, p.H), [bx] = proj(camB, rp, top - 0.6, 0, p.W, p.H);
      return {tipX: tx, tipY: ty, rpx: Math.abs(ex - tx), arrowX: ax, arrowY: ay, arrowR: Math.abs(bx - ax)};
    },
    // p: {W, H, D, plan, z, ap, ae, prog, phase, col, bench, hm}
    mill(p) {
      this.show(p.bench); this.size(p.W, p.H);
      const rp = p.plan ? 0.75 + (p.D - 40)/85*0.75 : 0.18 + p.D/25*0.55, ppm = rp/(p.D/2);
      const ap = Math.min(Math.max(p.ap*ppm, 0.05), 0.9), ae = Math.min(Math.max(p.ae*ppm, 0.05), 2*rp);
      const L = 3.6, Wd = 1.8, Hh = 1.4;                   // emnet: x ±L, z ±Wd, y fra -Hh til 0
      const cx = L + rp - p.prog*(2*L + 2*rp);              // mates fra høyre mot venstre: motfresing (fresen roterer med klokka)
      const xc = Math.min(Math.max(cx, -L), L);            // så langt sporet er frest
      const z0 = Wd - ae;                                   // sporet ligger mot forkanten (operatøren)
      const box = (m, x0, x1, y0, y1, za, zb) => { const w = Math.max(x1 - x0, 1e-3); m.visible = x1 - x0 > 1e-3; m.scale.set(w, y1 - y0, zb - za); m.position.set((x0 + x1)/2, (y0 + y1)/2, (za + zb)/2); };
      mMat.color.set(p.col);
      box(parts[0], -L, L, -Hh, -ap, -Wd, Wd);              // under sporet
      box(parts[1], -L, L, -ap, 0, -Wd, z0);                // ved siden av sporet
      box(parts[2], -L, xc, -ap, 0, z0, Wd);                // ikke frest ennå
      parts[3].visible = false;
      if (!p.plan) {
        const key = [rp.toFixed(3), p.z, p.hm].join();
        if (key !== eKey) {                                 // endefres: z sponspor, ca. 30° spiralvinkel, flat ende
          eKey = key; cutter.remove(endMill); endMill.geometry.dispose();
          endMill = new THREE.Mesh(fluted({R: rp, web: rp*0.55, flutes: p.z, flute: Math.min(1.1, 2.6/p.z), cutLen: 1.9, shankLen: 1.0, pitch: Math.PI*2*rp/Math.tan(30*Math.PI/180), tip: 0}), millMats[!!p.hm]);
          endMill.castShadow = true; cutter.add(endMill);
        }
      }
      endMill.visible = !p.plan; faceBody.visible = p.plan; inserts.forEach((m, k) => m.visible = p.plan && k < p.z);
      const zc = z0 + rp - (p.plan ? 0 : 0);                // fresens senter
      const zC = p.plan ? Wd - ae + rp : Wd - ae + rp;
      if (p.plan) {
        faceBody.scale.set(rp, 0.6, rp); faceBody.position.y = 0.3;
        inserts.forEach((m, k) => { const a = k*2*Math.PI/p.z; m.position.set(Math.cos(a)*(rp - 0.1), 0.06, Math.sin(a)*(rp - 0.1)); m.rotation.y = -a; });
      } else {
        endMill.position.y = -ap;
      }
      cutter.position.set(cx, 0, zC); cutter.rotation.y = -p.phase;
      const aTop = p.plan ? 0.6 : 2.9 - ap; arbor.scale.set(p.plan ? rp*0.45 : rp*1.35, p.plan ? 1.4 : 0.9, p.plan ? rp*0.45 : rp*1.35); arbor.position.set(cx, aTop + (p.plan ? 0.7 : 0.45), zC);
      place(camM, [2.2, 7.5, 10], [0, -0.6, 0.4], p.W/p.H);
      view(sM, camM, p.W, p.H);
      const [x, y] = proj(camM, cx, 0, zC, p.W, p.H), [x2] = proj(camM, cx + rp, 0, zC, p.W, p.H);
      return {cx: x, cy: y, rp: Math.abs(x2 - x), inWork: cx + rp > -L && cx - rp < L};
    },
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
      uncut.scale.set(r, xt - FACE, r); uncut.position.x = (FACE + xt)/2;
      cut.scale.set(rc, XE - xt, rc); cut.position.x = (xt + XE)/2;
      shoulder.scale.set(r, 1, r); shoulder.position.x = xt;
      endFace.scale.set(rc, 1, rc); endFace.position.x = XE;
      jaws.forEach((g, k) => {
        const a = k*2*Math.PI/3 + Math.PI/6, {outer, inner, slot} = g.userData;
        g.rotation.x = a;                                   // gruppens y-akse peker radielt ut
        const ri = r, rm = r + 0.35, ro = 1.95;               // indre trinn fra emnet, ytre trinn videre ut
        inner.scale.y = rm - ri; inner.position.set(FACE + 0.425, (ri + rm)/2, 0);
        outer.scale.y = ro - rm; outer.position.set(FACE + 0.275, (rm + ro)/2, 0);
        slot.scale.y = 2.0 - ri; slot.position.set(FACE + 0.005, (ri + 2.0)/2, 0);
      });
      spin.rotation.x = p.phase;
      tool.position.set(xt, 0, rc);
      // kamera: skrått ovenfra og forfra, emnet til venstre i bildet
      cam.aspect = p.WL/p.H; cam.updateProjectionMatrix();
      place(cam, [1.0, 11.5, 14.5], [0.0, -0.9, 1.0], p.WL/p.H);
      renderer.setScissorTest(false); renderer.setViewport(0, 0, p.W, p.H); renderer.clear();
      renderer.setViewport(0, 0, p.WL, p.H);
      renderer.render(scene, cam);
      const v = new THREE.Vector3(xt, 0, rc).project(cam);
      return {tipX: (v.x + 1)/2*p.WL, tipY: (1 - v.y)/2*p.H};
    }
  };
}
