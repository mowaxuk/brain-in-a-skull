import * as T from './three.module.min.js';
import { OrbitControls } from './OrbitControls.js';
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const fail = m => { $('#err').hidden = false; $('#err').textContent = m; };
const DAY = 864e5, dayOf = d => Math.round(Date.parse(d + 'T00:00Z') / DAY);
const nice = (d, o = { month: 'long', year: 'numeric' }) => new Date(d * DAY).toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' });

const data = await fetch('data.json').then(r => r.json()).catch(() => null);
if (!data) { fail("The brain map couldn't load. Try refreshing the page."); throw 0; }
const { docs, topics } = data, N = docs.length, d0 = dayOf(data.first), d1 = dayOf(data.last);
docs.forEach(x => x.day = dayOf(x.d));
const V = a => new T.Vector3(...a), col = topics.map(t => new T.Color(t.c));

let gl; try { gl = new T.WebGLRenderer({ canvas: $('#gl'), antialias: true, alpha: false }); }
catch { fail("This browser can't draw 3D. Try Chrome on a computer."); throw 0; }
gl.setPixelRatio(Math.min(devicePixelRatio, 2));
const ADD = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, depthTest: false };  
const scene = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, .05, 30), brain = new T.Group(); scene.add(brain);
{ const c = document.createElement('canvas'); c.width = 1024; c.height = 640; const g = c.getContext('2d'), f = g.createRadialGradient(512, 270, 0, 512, 270, 640); f.addColorStop(0, '#0c1330'); f.addColorStop(.5, '#060916'); f.addColorStop(1, '#04060d'); g.fillStyle = f; g.fillRect(0, 0, 1024, 640); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; scene.background = t; }
const ctl = new OrbitControls(cam, gl.domElement); Object.assign(ctl, { enableDamping: true, dampingFactor: .07, minDistance: .5, maxDistance: 10, autoRotate: !calm, autoRotateSpeed: .55, enablePan: true, screenSpacePanning: true, zoomToCursor: true });

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const SKULLFADE = { value: 1 }, DIM = { value: 1 };
const grab = async n => { const b = await fetch(n + '.bin').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }), v = new DataView(b), n0 = v.getUint32(0, true), n1 = v.getUint32(4, true), q = new Int16Array(b, 8, n0 * 3), P = new Float32Array(n0 * 3); for (let i = 0; i < P.length; i++) P[i] = q[i] / 10000;
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('h', new T.BufferAttribute(new Uint8Array(b, 8 + n0 * 6, n0), 1, true)); g.setIndex(new T.BufferAttribute(new Uint32Array(b, 8 + n0 * 8, n1), 1)); g.computeVertexNormals(); return g; };
const [bg, kg] = await Promise.all([grab('brain'), grab('skull')]).catch(() => { fail("The brain couldn't load. Try refreshing the page."); throw 0; });
{ const P = bg.attributes.position, H = bg.attributes.h, C = new Float32Array(P.count * 3), stem = new T.Color('#c9b8b0');
  for (let i = 0; i < P.count; i++) { let c = [0, 0, 0], n = 0; if (H.getX(i) > .995) c = stem.toArray(); else { topics.forEach((t, g) => { const v = (P.getX(i) - t.p[0]) ** 2 + (P.getY(i) - t.p[1]) ** 2 + (P.getZ(i) - t.p[2]) ** 2 - t.w, w = Math.exp(-v * 26); n += w; c[0] += col[g].r * w; c[1] += col[g].g * w; c[2] += col[g].b * w; }); c = c.map(x => x / n); } C.set(c, i * 3); }
  bg.setAttribute('color', new T.BufferAttribute(C, 3)); }
const VS = `varying vec3 n,e;varying float y;`, flesh = new T.Mesh(bg, new T.ShaderMaterial({ uniforms: { a: DIM }, vertexShader: VS + `attribute vec3 color;attribute float h;varying vec3 c;varying float f;void main(){c=color;f=h;y=position.y;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}`,
  fragmentShader: VS + `uniform float a;varying vec3 c;varying float f;void main(){vec3 N=normalize(n),E=normalize(e);float k=max(0.,dot(N,normalize(vec3(-.45,.75,.6)))),r=pow(1.-max(0.,dot(N,E)),2.6),s=pow(max(0.,dot(N,normalize(normalize(vec3(-.3,.7,.5))+E))),38.);float g=mix(.10,1.,smoothstep(.05,.85,f));vec3 base=mix(c,vec3(dot(c,vec3(.33))),.12);vec3 o=base*g*(.10+.62*k)+c*r*.5*g+vec3(.9,.95,1.)*s*.22*g;float q=smoothstep(-2.2,-1.45,y);if(q<.01)discard;gl_FragColor=vec4(o*a*q+vec3(.006,.008,.02),1.);}` }));
brain.add(flesh);
const kvs = VS + `void main(){y=position.y;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}`, skull = new T.Group(); brain.add(skull);
{ const pre = new T.Mesh(kg, new T.ShaderMaterial({ vertexShader: kvs, fragmentShader: 'void main(){gl_FragColor=vec4(0.);}', colorWrite: false })); pre.renderOrder = 8; pre.onBeforeRender = () => gl.clearDepth();  
  const bone = new T.Mesh(kg, new T.ShaderMaterial({ ...ADD, depthFunc: T.LessEqualDepth, uniforms: { a: SKULLFADE }, depthTest: true, vertexShader: kvs, fragmentShader: VS + `uniform float a;void main(){vec3 N=normalize(n),E=normalize(e);float q=abs(dot(N,E)),r=pow(1.-q,2.1),k=max(0.,dot(N,normalize(vec3(-.5,.6,.5))));vec3 c=mix(vec3(.45,.68,1.),vec3(.93,.97,1.),r);gl_FragColor=vec4(c*(r*.80+k*k*.075+.012)*a*smoothstep(-2.3,-1.5,y),1.);}` })); bone.renderOrder = 9; pre.material.transparent = true; skull.add(pre, bone); }
const FAR = `float far(float z){float o=(modelViewMatrix*vec4(0.,.1,0.,1.)).z;return mix(.10,1.,smoothstep(-.35,.45,z-o));}`;

const P = new Float32Array(N * 3), C = new Float32Array(N * 3), S = new Float32Array(N), A = new Float32Array(N), DY = new Float32Array(N), PH = new Float32Array(N);
docs.forEach((x, i) => { P.set(x.p, i * 3); C.set(col[x.g].toArray(), i * 3); S[i] = .0105 + Math.min(.015, Math.log10(Math.max(x.w, 50) / 50) * .0055); A[i] = 1; DY[i] = x.day; PH[i] = rnd() * 6.28; });
const ng = new T.BufferGeometry(); for (const [k, a, n] of [['position', P, 3], ['color', C, 3], ['size', S, 1], ['lit', A, 1], ['day', DY, 1], ['ph', PH, 1]]) ng.setAttribute(k, new T.BufferAttribute(a, n));
const nm = new T.ShaderMaterial({ ...ADD, uniforms: { px: { value: 1 }, now: { value: d1 + 1 }, t: { value: 0 } },
  vertexShader: FAR + `attribute vec3 color;attribute float size,lit,day,ph;varying vec3 c;varying float o;uniform float px,now,t;void main(){vec4 m=modelViewMatrix*vec4(position,1.);float age=now-day;float born=age<0.?0.:1.;float fl=age<9.?1.-age/9.:0.;fl*=step(0.,age);float tw=.86+.14*sin(t*1.4+ph);o=born*lit*tw*(lit>1.5?1.:far(m.z));c=mix(color,vec3(1.),fl*.4+max(0.,lit-1.6)*.3);gl_PointSize=px*size*(1.+fl*1.3+max(0.,lit-1.)*.75)*2.7/-m.z;gl_Position=projectionMatrix*m;if(born<.5)gl_Position=vec4(9.);}`,
  fragmentShader: `varying vec3 c;varying float o;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float core=smoothstep(.34,.14,d),halo=pow(1.-d,2.6);gl_FragColor=vec4((c*halo*.5+mix(c,vec3(1.),.38)*core)*o,1.);}` });
const neurons = new T.Points(ng, nm); neurons.frustumCulled = false; brain.add(neurons);

const links = []; docs.forEach((x, i) => x.r.forEach(j => { if (i < j || !docs[j].r.includes(i)) links.push([i, j]); }));
const mid = (a, b) => V(docs[a].p).add(V(docs[b].p)).multiplyScalar(.5).multiplyScalar(.80);
const bez = (a, m, b, t) => { const s = 1 - t; return [0, 1, 2].map(k => s * s * a[k] + 2 * s * t * m.getComponent(k) + t * t * b[k]); };
links.forEach(l => l.push(mid(l[0], l[1]))); const SEG = 7;
const lp = [], lc = [], ld = []; for (const [a, b, m] of links) for (let k = 0; k < SEG; k++) for (const q of [k, k + 1]) { lp.push(...bez(docs[a].p, m, docs[b].p, q / SEG)); const c = col[docs[a].g].clone().lerp(col[docs[b].g], q / SEG); lc.push(c.r, c.g, c.b); ld.push(Math.max(docs[a].day, docs[b].day)); }
const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); lg.setAttribute('color', new T.Float32BufferAttribute(lc, 3)); lg.setAttribute('day', new T.Float32BufferAttribute(ld, 1));
const lm = new T.ShaderMaterial({ ...ADD, uniforms: { now: nm.uniforms.now, a: { value: .12 } }, vertexShader: FAR + `attribute vec3 color;attribute float day;varying vec3 c;uniform float now;void main(){vec4 m=modelViewMatrix*vec4(position,1.);c=color*step(day,now)*far(m.z);gl_Position=projectionMatrix*m;}`, fragmentShader: `varying vec3 c;uniform float a;void main(){gl_FragColor=vec4(c*a,1.);}` });
brain.add(new T.LineSegments(lg, lm));
const SP = calm ? 0 : 170, sp = Array.from({ length: SP }, () => ({ l: links[rnd() * links.length | 0], t: rnd(), v: .25 + rnd() * .5 })), sg = new T.BufferGeometry();
sg.setAttribute('position', new T.BufferAttribute(new Float32Array(SP * 3), 3)); sg.setAttribute('color', new T.BufferAttribute(new Float32Array(SP * 3), 3));
const sm = new T.PointsMaterial({ size: .013, vertexColors: true, ...ADD }); const sparks = new T.Points(sg, sm); sparks.frustumCulled = false; brain.add(sparks);
const hot = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ vertexColors: true, ...ADD, opacity: .95 })); hot.frustumCulled = false; brain.add(hot);
const glow = new T.Points(hot.geometry, new T.PointsMaterial({ size: .012, vertexColors: true, ...ADD, opacity: .8 })); glow.frustumCulled = false; brain.add(glow);  

let topic = null, pick = null, found = null, now = d1 + 1;
const vis = i => docs[i].day <= now;
function light() {
  const near = pick != null ? new Set(docs[pick].r) : null;
  for (let i = 0; i < N; i++) { let v = 1;
    if (found) v = found.has(i) ? 2 : .07; else if (topic != null) v = docs[i].g === topic ? 1.4 : docs[i].a.includes(topic) ? .5 : .06;
    if (pick != null) v = i === pick ? 2.6 : near.has(i) ? 1.9 : Math.min(v, found || topic != null ? v : .3); A[i] = v; }
  ng.attributes.lit.needsUpdate = true; const busy = pick != null || found || topic != null;
  lm.uniforms.a.value = busy ? .03 : .12; DIM.value = busy ? .5 : 1; sm.opacity = busy ? .3 : 1;
  const p = [], c = []; if (pick != null) for (const j of docs[pick].r) { const m = mid(pick, j); for (let k = 0; k < 70; k++) for (const q of [k, k + 1]) { p.push(...bez(docs[pick].p, m, docs[j].p, q / 70)); c.push(...col[docs[j].g].toArray()); } }
  hot.geometry.dispose(); hot.geometry = new T.BufferGeometry(); hot.geometry.setAttribute('position', new T.Float32BufferAttribute(p, 3)); hot.geometry.setAttribute('color', new T.Float32BufferAttribute(c, 3)); glow.geometry = hot.geometry;
  $('#topics').classList.toggle('some', topic != null); document.querySelectorAll('#topics button').forEach((b, g) => { b.classList.toggle('on', g === topic); b.setAttribute('aria-pressed', g === topic); }); }
let fly = null; let bony = true; const HOME = new T.Vector3(2.75, .62, 4.1), MID = () => new T.Vector3(0, bony ? -.36 : 0, 0), homeLen = () => bony ? 5.9 : 3.5;
const homeDist = () => cam.aspect < 1 ? 1.55 : 1;
function go(target, dir, dist) { fly = { t: 0, a: cam.position.clone(), ta: ctl.target.clone(), tb: target, b: target.clone().addScaledVector(dir.clone().normalize(), dist) }; if (calm) fly.t = .999; }
const goHome = () => go(MID(), HOME, homeLen() * homeDist());
const goNode = i => { const p = V(docs[i].p); go(p.clone().multiplyScalar(.75), p.clone().add(new T.Vector3(p.x * .4, .12, p.z * .2)), 1.8 * homeDist()); };

function show(i) { topic = null; pick = i; light(); goNode(i); }
function pickTopic(g) { pick = null; topic = topic === g ? null : g; light(); if (topic == null) return goHome(); const p = V(topics[g].p); go(p.clone().multiplyScalar(.45), p.clone().add(new T.Vector3(0, .25, 0)), 3.15 * homeDist()); }
function shut() { pick = null; topic = null; light(); goHome(); }
addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });
$('#topics').innerHTML = topics.map(t => `<button><s style="background:${t.c};box-shadow:0 0 9px ${t.c}"></s><b>${t.n}</b><em>${t.q}</em></button>`).join(''); document.querySelectorAll('#topics button').forEach((b, g) => b.onclick = () => pickTopic(g));
const labels = topics.map((t, g) => { const b = document.createElement('button'); b.style.color = t.c; b.innerHTML = `${t.n}<i></i>`; b.tabIndex = -1; b.onclick = () => pickTopic(g); $('#labels').append(b); const c = new T.Vector3(); let n = 0; docs.forEach(x => { if (x.g === g) { c.add(V(x.p)); n++; } }); c.divideScalar(n || 1); const o = c.clone().sub(new T.Vector3(0, .05, 0)); if (o.length() < .25) o.set(0, .9, .1); return { b, i: b.lastChild, p: c.add(o.normalize().multiplyScalar(.5)), w: 0 }; });
const day = $('#day'); day.max = d1 + 1 - d0; day.value = day.max;
function setDay(v) { now = v; nm.uniforms.now.value = v; day.value = v - d0; let n = 0; const per = topics.map(() => 0); for (const x of docs) if (x.day <= v) { n++; per[x.g]++; } labels.forEach((l, g) => { l.i.textContent = per[g] || ''; l.none = !per[g]; }); $('#when').innerHTML = `${nice(Math.min(v, d1))}<small>${n.toLocaleString('en-GB')} memories</small>`; hist(); }
function hist() { const c = $('#hist'), r = devicePixelRatio, w = c.clientWidth, h = c.clientHeight; if (!w) return; if (c.width !== w * r | 0) { c.width = w * r; c.height = h * r; } const g = c.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); const span = d1 + 1 - d0, B = Math.max(40, w / 7 | 0), bins = Array.from({ length: B }, () => topics.map(() => 0)); for (const x of docs) bins[Math.min(B - 1, (x.day - d0) / span * B | 0)][x.g]++;
  const mx = Math.max(...bins.map(b => b.reduce((a, c) => a + c))); bins.forEach((b, i) => { let y = h - 14; g.globalAlpha = i / B * span + d0 <= now ? .95 : .2; b.forEach((n, k) => { if (!n) return; const hh = Math.sqrt(b.reduce((a, c) => a + c) / mx) * (h - 18) * n / b.reduce((a, c) => a + c); g.fillStyle = topics[k].c; g.fillRect(i * w / B + .5, y - hh, w / B - 1.5, hh); y -= hh; }); });
  g.globalAlpha = 1; g.fillStyle = '#95a0bf'; g.font = '11px system-ui'; let px = -99; const dt = new Date(d0 * DAY); dt.setUTCDate(1); for (dt.setUTCMonth(dt.getUTCMonth() + 1); dt / DAY < d1; dt.setUTCMonth(dt.getUTCMonth() + 1)) { const x = (dt / DAY - d0) / span * w; if (x - px > 58 && x < w - 40) { g.fillText(nice(dt / DAY, { month: 'short', year: '2-digit' }), x, h - 3); px = x; } } }
$('#bone').onclick = () => { bony = !bony; $('#bone').setAttribute('aria-pressed', bony); $('#bone').textContent = bony ? 'Hide the skull' : 'Show the skull'; if (pick == null && topic == null) goHome(); };
let playing = false; const setPlay = p => { playing = p; $('#play').textContent = p ? '❚❚' : '▶'; $('#play').setAttribute('aria-label', p ? 'Pause' : 'Play the timeline'); };
$('#play').onclick = () => { if (!playing && now >= d1) { if (pick != null || topic != null || found) shut(); setDay(d0); } setPlay(!playing); }; day.oninput = () => { setPlay(false); setDay(d0 + +day.value); };

const v3 = new T.Vector3(); let mx = -1, my = -1, hov = null, down = null, touched = 0;
function at(x, y, reach) { let b = null, m = 1e9; for (let i = 0; i < N; i++) { if (!vis(i) || A[i] < .2) continue; v3.fromArray(P, i * 3).applyMatrix4(brain.matrixWorld); const z = v3.distanceTo(cam.position); v3.project(cam); const dx = (v3.x + 1) / 2 * innerWidth - x, dy = (1 - v3.y) / 2 * innerHeight - y, d = Math.hypot(dx, dy); if (d < reach) { const s = d + z * 40; if (s < m) { m = s; b = i; } } } return b; }
const cv = gl.domElement; cv.onpointermove = e => { if (e.pointerType === 'mouse') { mx = e.clientX; my = e.clientY; } }; cv.onpointerleave = () => mx = -1; cv.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; touched = performance.now(); fly = null; });
cv.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) { const i = at(e.clientX, e.clientY, e.pointerType === 'mouse' ? 13 : 24); if (i != null) show(i); else if (pick != null || topic != null) shut(); } down = null; }); cv.addEventListener('wheel', () => { touched = performance.now(); fly = null; }, { passive: true });
function size() { gl.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); const px = innerHeight * gl.getPixelRatio() / Math.tan(cam.fov * Math.PI / 360) / 2; nm.uniforms.px.value = px * 1.15; hist(); }
addEventListener('resize', size); size(); ctl.target.copy(MID()); cam.position.copy(HOME).setLength(homeLen() * homeDist()).add(ctl.target); setDay(d1 + 1); light();
$('#sub').textContent = `${N.toLocaleString('en-GB')} memories, ${links.length.toLocaleString('en-GB')} connections`;

const LO = new T.Vector3(-1, -1.9, -1.2), HI = new T.Vector3(1, 1, 1.2), slip = new T.Vector3(), keys = new Set();
addEventListener('keydown', e => { if (e.key.startsWith('Arrow') && !/INPUT/.test(document.activeElement.tagName)) { e.preventDefault(); keys.add(e.key); } }); addEventListener('keyup', e => keys.delete(e.key)); addEventListener('blur', () => keys.clear());
function roam(dt) { if (keys.size) { touched = performance.now(); fly = null; const s = dt * .55 * cam.position.distanceTo(ctl.target), h = keys.has('ArrowRight') - keys.has('ArrowLeft'), v = keys.has('ArrowUp') - keys.has('ArrowDown'); slip.setFromMatrixColumn(cam.matrix, 0).multiplyScalar(h * s); const up = new T.Vector3().setFromMatrixColumn(cam.matrix, 1).multiplyScalar(v * s); slip.add(up); ctl.target.add(slip); cam.position.add(slip); }
  slip.copy(ctl.target).clamp(LO, HI).sub(ctl.target); ctl.target.add(slip); cam.position.add(slip); }
let off = 0; const clock = new T.Clock(); let f = 0;
gl.setAnimationLoop(() => { const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime; nm.uniforms.t.value = calm ? 0 : t;
  if (playing) { const v = now + dt * (d1 - d0) / 24; if (v >= d1 + 1) { setDay(d1 + 1); setPlay(false); } else setDay(v); }
  if (fly) { fly.t = Math.min(1, fly.t + dt / 1.5); const e = 1 - (1 - fly.t) ** 3; cam.position.lerpVectors(fly.a, fly.b, e); ctl.target.lerpVectors(fly.ta, fly.tb, e); if (fly.t >= 1) fly = null; }
  ctl.autoRotate = !calm && pick == null && !fly && performance.now() - touched > 5000 && cam.position.distanceTo(ctl.target) > homeLen() * homeDist() * .75; roam(dt); ctl.update(); const sk = !bony ? 0 : pick != null || topic != null || found ? .3 : 1; SKULLFADE.value += (sk - SKULLFADE.value) * Math.min(1, dt * 5); skull.visible = SKULLFADE.value > .01;
  const want = innerWidth > 1100 ? ($('#panel').hidden ? -.06 : .085) : 0; off += (want - off) * Math.min(1, dt * 4); cam.setViewOffset(innerWidth, innerHeight, off * innerWidth, innerHeight * (innerWidth < 820 ? ($('#panel').hidden ? -.05 : .27) : .035), innerWidth, innerHeight);
  const pa = sg.attributes.position, ca = sg.attributes.color; sp.forEach((s, i) => { s.t += dt * s.v; if (s.t > 1) { s.t = 0; s.l = links[Math.random() * links.length | 0]; } const [a, b, m] = s.l, on = vis(a) && vis(b) ? Math.sin(s.t * 3.14) : 0; pa.setXYZ(i, ...bez(docs[a].p, m, docs[b].p, s.t)); const c = col[docs[a].g]; ca.setXYZ(i, (c.r * .6 + .4) * on, (c.g * .6 + .4) * on, (c.b * .6 + .4) * on); }); pa.needsUpdate = ca.needsUpdate = true;
  const used = []; labels.map(l => { v3.copy(l.p); const z = v3.distanceTo(cam.position); v3.project(cam); return [l, (v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight, z]; }).sort((a, b) => a[3] - b[3]).forEach(([l, x, y, z]) => { l.w ||= l.b.offsetWidth; const far = z > cam.position.distanceTo(ctl.target) + .12, x0 = x - l.w / 2, hid = far || l.none || pick != null || (innerWidth > 820 && x0 < 282 && y < innerHeight - 100) || used.some(u => Math.abs(u[0] - x) < (u[2] + l.w) / 2 && Math.abs(u[1] - y) < 24); if (!hid) used.push([x, y, l.w]); l.b.style.transform = `translate(${x0}px,${y - 12}px)`; l.b.style.opacity = hid ? 0 : 1; l.b.style.pointerEvents = hid ? 'none' : ''; });
  if (f++ % 3 === 0) { hov = mx >= 0 && !down ? at(mx, my, 13) : null; cv.classList.toggle('hit', hov != null); const tip = $('#tip'); tip.hidden = hov == null; if (hov != null) { const x = docs[hov]; tip.innerHTML = `<b style="color:${topics[x.g].c}">${topics[x.g].n}</b><span>${nice(x.day)}</span>`; tip.style.transform = `translate(${Math.min(mx + 16, innerWidth - 310)}px,${Math.max(8, my - 62)}px)`; } }
  gl.render(scene, cam); });
