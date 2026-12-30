/* Le Cerf Blanc : la soie qui couvre le mur, et le passage d'une page à l'autre.
   La soie est calculée par la carte graphique. Le logo et les personnages sont des dessins vectoriels, nets à toutes les tailles. */
(() => {
'use strict';
const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)];
const r = $('.scene'), html = document.documentElement, toile = $('.soie'), logo = $('.logo');
const SCENES = {
  accueil: { page: '', titre: 'Le Cerf Blanc : jeux pour téléphone' },
  enigmate: { page: 'enigmate/', titre: 'Enigmate : un jeu du Cerf Blanc', lettre: 'e' },
};
const ORDRE = Object.keys(SCENES), RACINE = new URL(r.dataset.racine, location.href).href, LOCAL = location.protocol === 'file:';
const PERSOS = ORDRE.map((k) => SCENES[k].lettre ? $('.p-' + SCENES[k].lettre) : null), PUPILLES = PERSOS.map((p) => p && p.querySelector('.pupille'));
/* l'adresse change sans recharger la page : on fige d'abord tous les liens */
$$('a[href],link[href]').forEach((a) => { if (!a.getAttribute('href').startsWith('mailto:')) a.href = a.href; });
const reduit = matchMedia('(prefers-reduced-motion: reduce)'); let calme = reduit.matches;

/* ---------- la soie ---------- */
const FRAG = `precision highp float;
uniform vec2 R; uniform float t, tel, ta, pl, apl, lo, dl; uniform vec3 m; uniform vec4 o, P; uniform sampler2D L;
float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float b2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }
/* la hauteur du tissu : de grands plis souples, puis des plis serrés quand on le rassemble ; M suit le tissu, z suit l'écran */
float soie(vec2 M, vec2 z) {
  vec2 v = M - (tel > .5 ? vec2(-.25, -.18) : vec2(-.22, -.30)); float ra = length(v), an = atan(v.y, v.x);
  float wa = 1.5 * b2(vec2(an * 5., ra * 1.1 - t * .05)) + .5 * sin(ra * 2.2 + an * 6. - t * .14), x0 = an * 21. + wa * 1.7;
  float g = sin(x0) + .46 * sin(x0 * 1.73 + 1.9 + ra * 1.1) + .20 * sin(x0 * 3.3 + ra * 2.7 + t * .1); g -= .15 * g * g;
  float h = g * .0165 * smoothstep(.05, 1.1, ra) * (.35 + .95 * b2(vec2(an * 4. + 3., ra * .9 + t * .03))) * (1. - pl * .8);
  if (pl > .001) { float x = M.x * 17. + 2.2 * sin(M.y * 1.7 + M.x * 4. + t * .16) + 1.6 * b2(vec2(M.x * 6., M.y * 1.3)); h += (sin(x) + .42 * sin(x * 1.63 + 1.3 + M.y * 2.1) + .16 * sin(x * 3.1 + M.y)) * .0105 * pl * (.45 + 1.1 * b2(vec2(M.x * 4., M.y * 1.1 + 4.))); }
  float rm = length(z - m.xy); h += .010 * m.z * sin(rm * 15. - t * 2.2) * exp(-rm * rm * 9.);
  if (o.w > .0) { float ro = length(z - o.xy) - o.z * .62; h += .020 * o.w * sin(ro * 34.) * exp(-ro * ro * 60.) * exp(-o.z * 1.5); }
  return h;
}
void main() {
  vec2 q = vec2(gl_FragCoord.x, R.y - gl_FragCoord.y), z = q / R.y; bool T = tel > .5; float A = R.x / R.y, a = T ? z.y : z.x, b = T ? z.x : z.y, La = T ? 1. : A;
  float on = .020 * sin(b * 5.2 + t * .5) + .012 * sin(b * 11. - t * .7 + 1.) + .030 * sin(b * 2.3 + 2.) + .035 * (1. - pl), dx = ta * La + on * apl - a;
  /* à côté du tissu : son ombre sur le mur */
  if (dx < -.004) { float s = smoothstep(-.115, .0, dx) * .165 * apl; gl_FragColor = vec4(vec3(.02, .16, .42) * s, s); return; }
  float f = max(ta, .05), e = .0035; vec2 M = T ? vec2(a / f, b) : vec2(a / La / f * 1.6, b), eM = vec2(e / (T ? f : La * f / 1.6), e);
  float h0 = soie(M, z), hx = soie(M + vec2(eM.x, 0.), z + (T ? vec2(0., e) : vec2(e, 0.))), hy = soie(M + vec2(0., e), z + (T ? vec2(e, 0.) : vec2(0., e)));
  vec2 g = vec2(hx - h0, hy - h0) / e; g.x += .55 * smoothstep(.030, .0, dx) * apl; if (T) g = g.yx;
  vec3 n = normalize(vec3(-g, .62)), K = normalize(vec3(-.52, -.60, .72)), D = normalize(K + vec3(0., 0., 1.)); float k = dot(n, K), br = max(dot(n, D), 0.);
  vec3 s = mix(vec3(.775, .820, .890), vec3(1.), smoothstep(.08, .90, k)) + .10 * pow(br, 22.); s *= .985 + .7 * h0; s = mix(s, vec3(.985, .99, 1.), .12); s *= 1. - .10 * smoothstep(.0045, .0015, abs(dx - .011)) * apl;
  /* pendant le passage, le logo est imprimé sur la soie : il part avec elle */
  if (lo > .001) { vec2 l = T ? vec2(q.x, q.y / f * 1.12) : vec2(q.x / f * 1.12, q.y); l += g * R.y * .0035 * dl; l = (l - P.xy) / P.zw; if (l.x > 0. && l.x < 1. && l.y > 0. && l.y < 1.) { vec4 I = texture2D(L, l); vec3 c = I.rgb / max(I.a, .02); s = mix(s, mix(c, mix(c + .02 + pow(br, 14.) * .05, c * (.82 + .34 * k), smoothstep(.12, .30, c.r - c.b)), dl), I.a * lo); } }
  float u = smoothstep(-.0015, .0015, dx), so = .165 * apl; s = min(s, vec3(1.)) + (h2(q + fract(t) * 13.) - .5) / 255. * 1.4;
  gl_FragColor = vec4(mix(vec3(.02, .16, .42) * so, s, u), mix(so, 1., u));
}`;
let gl = null, U = {}, L = 0, H = 0, T = false, D = 1, qualite = 1, imLogo = null, image = null;
function sh(y, s) { const x = gl.createShader(y); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x) || 'programme refusé'); return x; }
function ouvre() {
  gl = toile.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }); if (!gl) throw new Error('pas de 3D');
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('programme refusé'); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const i = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 2, gl.FLOAT, false, 0, 0);
  U = {}; for (const k of ['R', 't', 'tel', 'ta', 'pl', 'apl', 'lo', 'dl', 'm', 'o', 'P', 'L']) U[k] = gl.getUniformLocation(p, k);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [x, y] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, x, y);
  imLogo = null;
}
function mesure() { L = r.offsetWidth; H = r.offsetHeight; T = L <= H; const d = Math.min(1.5, window.devicePixelRatio || 1) * qualite, w = Math.round(L * d), h = Math.round(H * d); D = h / H; if (toile.width !== w || toile.height !== h) { toile.width = w; toile.height = h; } if (gl) gl.viewport(0, 0, w, h); }
/* le logo, en image, pour le temps du passage */
function encre() {
  const b = logo.getBoundingClientRect(), a = r.getBoundingClientRect(), w = Math.min(2048, Math.round(b.width * Math.min(2, window.devicePixelRatio || 1))); if (!w || !image) return null;
  if (!imLogo || imLogo.w !== w) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w; c.height = Math.round(w * 773 / 1010); g.drawImage(image, 0, 0, c.width, c.height); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); imLogo = { w }; }
  return [(b.left - a.left) * D, (b.top - a.top) * D, b.width * D, b.height * D];
}

/* ---------- où en est-on ---------- */
let A = ORDRE.indexOf(r.dataset.scene), B = A, q = 1, file = -1, tps = 3, vit = 0, vif = 0, raf = 0, avant = 0, lent = 16, nb = 0, repos = 0, premiere = true;
const mo = { x: 0, y: 0, f: 0, la: false, vx: 0, vy: 0 }, onde = { x: 0, y: 0, a: 9 }, PASSE = 2.6, TOUT = 1.12;
const e5 = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); };
/* jusqu'où va le tissu : tout l'écran sur l'accueil, rassemblé derrière le texte pour un jeu, hors du mur à l'arrivée */
const bord = (k) => k < 0 ? -0.1 : k === 0 ? TOUT : T ? (H * 0.032 + 262) / H : 0.445;
function dessine() {
  const fini = q >= 1, a = bord(A), b = bord(B); let ta, x = 0; // x : le personnage visible
  if (fini) { ta = b; x = B; } else if (A > 0 && B > 0) { ta = q < 0.5 ? a + (TOUT - a) * e5(q / 0.48) : TOUT + (b - TOUT) * e5((q - 0.52) / 0.48); x = q < 0.5 ? A : B; } else { ta = a + (b - a) * e5(q); x = Math.max(A, B); }
  PERSOS.forEach((p, i) => { if (p) p.classList.toggle('la', i === x); });
  const pl = Math.max(0, Math.min(1, (TOUT - ta) / (TOUT - bord(1)))), lo = fini ? (B === 0 && repos > 0 ? 1 : 0) : A === 0 ? 1 - e5((q - 0.20) / 0.45) : B === 0 ? e5((q - 0.55) / 0.45) : 0;
  const dl = fini ? 0 : A === 0 ? e5(q / 0.25) : 1 - e5((q - 0.7) / 0.3), P = lo > 0 ? encre() : null;
  gl.uniform2f(U.R, toile.width, toile.height); gl.uniform1f(U.t, tps); gl.uniform1f(U.tel, T ? 1 : 0); gl.uniform1f(U.ta, ta); gl.uniform1f(U.pl, pl); gl.uniform1f(U.apl, Math.min(1, pl * 6)); gl.uniform1f(U.lo, P ? lo : 0); gl.uniform1f(U.dl, dl);
  gl.uniform3f(U.m, mo.x / H, mo.y / H, mo.f); gl.uniform4f(U.o, onde.x / H, onde.y / H, onde.a, onde.a < 3 ? 1 : 0); if (P) gl.uniform4f(U.P, P[0], P[1], P[2], P[3]);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
function eveil(ms) { vif = Math.max(vif, performance.now() + ms); if (!raf && gl) { avant = performance.now(); raf = requestAnimationFrame(tour); } }
function tour(t) {
  raf = 0; if (!gl) return; const br = t - avant, dt = Math.min(0.034, Math.max(0.004, br / 1000)); avant = t;
  const actif = t < vif || q < 1; vit += ((actif && !calme ? 1 : 0) - vit) * Math.min(1, dt * (actif ? 4 : 1.2)); tps += dt * vit;
  if (q < 1) { q = calme ? 1 : Math.min(1, q + dt / (file >= 0 ? PASSE * 0.55 : PASSE)); if (q >= 1) arrive(); }
  if (repos > 0) repos -= dt; onde.a += dt;
  mo.f += ((mo.la && !calme ? 1 : 0) - mo.f) * Math.min(1, dt * 4); if (mo.f < 0.03) { mo.x = mo.vx; mo.y = mo.vy; } const w = Math.min(1, dt * 5); mo.x += (mo.vx - mo.x) * w; mo.y += (mo.vy - mo.y) * w;
  dessine();
  if (premiere) { premiere = false; r.dataset.gl = '1'; html.classList.remove('arrive'); }
  /* téléphone ou ordinateur lent : la soie est calculée moins finement, cela ne se voit pas sur du tissu */
  if (br > 0 && br < 250) { lent = lent * 0.92 + br * 0.08; if (++nb > 24 && lent > 26 && qualite > 0.4) { qualite *= 0.8; nb = 0; mesure(); } }
  if (!calme && (t < vif || q < 1 || vit > 0.01 || repos > 0)) raf = requestAnimationFrame(tour);
}
function arrive() { A = B; if (B === 0) repos = 0.45; delete r.dataset.mouv; if (file >= 0) { const f = file; file = -1; if (f !== B) part(f); } }
function part(k) { A = B; B = k; if (calme) { A = B; q = 1; return; } q = 0; if (A <= 0 || B === 0) r.dataset.mouv = '1'; }

/* ---------- changer de page ---------- */
function montre(nom, adresse) {
  r.dataset.scene = nom; const s = SCENES[nom]; document.title = s.titre;
  $$('.jeux a').forEach((o) => { if (o.dataset.va === nom) o.setAttribute('aria-current', 'page'); else o.removeAttribute('aria-current'); });
  if (adresse && !LOCAL) history.pushState({ nom }, '', RACINE + s.page);
}
function aller(nom, clavier, adresse = true) {
  if (nom === r.dataset.scene) return; const k = ORDRE.indexOf(nom); montre(nom, adresse);
  if (gl) { if (q < 1) file = k; else part(k); eveil(9000); }
  /* au clavier, on suit le changement de page */
  if (clavier) { const c = k ? $(`.monde.d-${SCENES[nom].lettre} :is(h1,h2)`) : $('.jeux a'); setTimeout(() => c && c.focus({ preventScroll: true }), 60); }
}

/* ---------- la souris, le doigt, le clavier ---------- */
const point = (e) => { const R = r.getBoundingClientRect(); return [e.clientX - R.left, e.clientY - R.top]; };
const YEUX = ORDRE.map((k) => SCENES[k].oeil); // centre de l'oeil, cadre du dessin, course de la pupille
function regard(x, y) { const k = q >= 1 ? B : 0, p = PUPILLES[k]; if (!p || calme) return; const [ox, oy, w, h, x0, y0, cx, haut, bas, biais] = YEUX[k], b = PERSOS[k].getBoundingClientRect(), R = r.getBoundingClientRect(), a = x - (b.left - R.left + (ox - x0) / w * b.width), c = y - (b.top - R.top + (oy - y0) / h * b.height), l = Math.hypot(a, c) || 1, f = Math.min(1, l / (b.width * 0.35)), X = a / l * f, Y = c / l * f; p.style.transform = biais ? `translate(${(X * cx - (X > 0 ? X * 12 : 0) - 32).toFixed(1)}px,${Math.max(haut, Y * bas).toFixed(1)}px)` : `translate(${(X * cx + 10).toFixed(1)}px,${(Math.max(-1, Y) * bas - 8).toFixed(1)}px)`; }
r.addEventListener('pointermove', (e) => { const [x, y] = point(e); mo.vx = x; mo.vy = y; mo.la = e.pointerType !== 'touch'; regard(x, y); eveil(5000); });
r.addEventListener('pointerleave', () => { mo.la = false; eveil(1500); });
r.addEventListener('pointerdown', (e) => { if (e.target.closest('a')) return; const [x, y] = point(e), p = e.target.closest('.perso'); regard(x, y); if (p) { p.classList.remove('saute'); void p.offsetWidth; p.classList.add('saute'); return; } onde.x = x; onde.y = y; onde.a = 0; eveil(5000); });
$$('.perso').forEach((p) => p.addEventListener('animationend', () => p.classList.remove('saute')));
$$('[data-va]').forEach((a) => a.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); aller(a.dataset.va, e.detail === 0); }));
const suivant = (s, c) => { const i = ORDRE.indexOf(r.dataset.scene) + s; if (i >= 0 && i < ORDRE.length) aller(ORDRE[i], c); };
/* la molette : un geste, un changement */
let somme = 0, dernier = 0, fait = false, verrou = 0;
r.addEventListener('wheel', (e) => { if (e.ctrlKey || r.offsetHeight > innerHeight + 2) return; const t = performance.now(); if (t - dernier > 170) { somme = 0; fait = false; } dernier = t; somme += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (!fait && Math.abs(somme) > 30 && t > verrou) { fait = true; verrou = t + 1100; suivant(somme > 0 ? 1 : -1); } }, { passive: true });
let d0 = null;
r.addEventListener('touchstart', (e) => { d0 = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
r.addEventListener('touchend', (e) => { if (!d0) return; const p = e.changedTouches[0], x = p.clientX - d0[0], y = p.clientY - d0[1]; d0 = null; if (Math.max(Math.abs(x), Math.abs(y)) > 60) suivant((Math.abs(x) > Math.abs(y) ? x : y) < 0 ? 1 : -1); }, { passive: true });
addEventListener('keydown', (e) => { if (e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === 'ArrowRight' || e.key === 'ArrowDown') suivant(1); else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') suivant(-1); else if (e.key === 'Escape') aller('accueil'); });
addEventListener('popstate', () => { const p = location.href.slice(RACINE.length).replace(/index\.html.*|[?#].*/, ''), nom = ORDRE.find((k) => SCENES[k].page === p); if (nom) aller(nom, false, false); });

/* ---------- c'est parti ---------- */
function plat() { gl = null; delete r.dataset.gl; delete r.dataset.mouv; html.classList.remove('arrive'); A = B = ORDRE.indexOf(r.dataset.scene); q = 1; file = -1; PERSOS.forEach((p) => p && p.classList.remove('la')); }
function demarre() { try { ouvre(); } catch (e) { plat(); return; } if (q >= 1) A = B = ORDRE.indexOf(r.dataset.scene); mesure(); mo.x = mo.vx = L / 2; mo.y = mo.vy = H / 2; premiere = true; eveil(12000); }
toile.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; plat(); });
toile.addEventListener('webglcontextrestored', demarre);
reduit.addEventListener('change', () => { calme = reduit.matches; eveil(3000); });
new ResizeObserver(() => { if (!gl || (r.offsetWidth === L && r.offsetHeight === H)) return; mesure(); dessine(); eveil(300); }).observe(r);
const im = new Image(); im.onload = () => { image = im; imLogo = null; debut(); }; im.onerror = () => debut(); let parti = false;
function debut() { if (parti) return; parti = true; if (html.classList.contains('arrive') && A === 0 && !calme) { A = -1; q = 0; r.dataset.mouv = '1'; } demarre(); }
im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(logo.querySelector('svg')).replace('<svg ', '<svg width="1010" height="773" ')); setTimeout(debut, 1500);
})();
