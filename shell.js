/* Port 443: menu, starting, pausing and ending a game.
   The picture behind the menu is the real opening scene of the game you point at. */
'use strict';
{
const $ = i => document.getElementById(i), U = K.U, P = K.P, A = K.A, body = document.body, N = K.games.length;
const P0 = { ...P, rayC: P.rayC.clone(), fadeC: P.fadeC.clone(), lift: P.lift.clone(), gain: P.gain.clone() };
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, coarse = matchMedia('(pointer:coarse)').matches;
const mem = { get: k => { try { return +localStorage.getItem('p443.' + k) || 0; } catch (e) { return 0; } }, set: (k, v) => { try { localStorage.setItem('p443.' + k, v); } catch (e) {} } };
let state = 'boot', cur = 0, res = null, want = -1, shown = -1, job = 0, timer = 0; const shelf = {}; K.still = still; K.coarse = coarse;
const wait = ms => new Promise(r => setTimeout(r, ms)), show = id => ['menu', 'brief', 'pause', 'end'].forEach(i => { $(i).hidden = i !== id; });
let fadeId = 0; const fade = async (to, ms = 380) => { const id = ++fadeId; if (still) { P.fade = to; return; } const a = P.fade, t0 = performance.now(); for (;;) { const t = Math.min(1, (performance.now() - t0) / ms); if (id !== fadeId) return; P.fade = a + (to - a) * t * t * (3 - 2 * t); if (t >= 1) return; await wait(14); } };
const reset = () => { for (const k in P0) if (P0[k] && P0[k].copy) P[k].copy(P0[k]); else if (k !== 'fade') P[k] = P0[k]; K.slow = 1; K.shake = 0; K.tm.length = 0; U.uBf.value.set(0, 0, 0, 0); U.uFlash.value = U.uWet.value = U.uNight.value = 0; K.street.value.x = 0; K.key = {}; K.hit = {}; K.stick.x = K.stick.y = 0; K.quietText(); };
const num = v => Math.round(v).toLocaleString('en-US'), side = v => { const p = innerWidth < innerHeight || innerWidth < 700; K.offT.x = v && !p ? -.17 : 0; K.offT.y = v && p ? .19 : 0; };
// Build the scene of game i, or take it from the shelf. The old picture stays until the new one is ready.
// Asking twice for the same game gives the same promise. A scene that was played is thrown away
let load = null;
const put = i => { if (load && load.i === i) return load.p; const my = ++job, l = load = { i, p: null }; l.p = build(i, my).finally(() => { if (load === l) load = null; }); return l.p; };
const build = async (i, my) => {
  const stop = () => my !== job, old = K.g, oi = shown, used = old && old.used, ps = $('poster').className === 'on'; want = i; body.classList.add('busy'); await wait(ps && old ? 380 : 30); if (stop()) return false; let g = shelf[i];
  if (!g) { if (ps) K.cover = 1; const t0 = performance.now(); g = K.games[i].make(); const t1 = performance.now(); U.uBf.value.set(0, 0, 0, 0); U.uFlash.value = U.uWet.value = K.street.value.x = 0; if (old && old.enter) old.enter(); const n = await K.warm(g.scene, g.camera); K.took = `${Math.round(t1 - t0)} + ${Math.round(performance.now() - t1)} ms (${n})`; if (stop()) { if (coarse) K.free(g.scene); else shelf[i] = g; return false; } }
  if (!ps) { if (old) await fade(1, 200); else P.fade = 1; } if (stop()) { shelf[i] = g; return false; } delete shelf[i]; A.quiet(); reset(); if (g.enter) g.enter(); K.hud(''); K.g = g; shown = i; K.skip = 50; K.cover = 0; K.size(); K.step(.016); K.draw(); if (old && old !== g) { if (used || coarse || oi === i) K.free(old.scene); else shelf[oi] = old; }
  body.classList.remove('busy'); if (A.ctx) { A.play(K.games[i].music); A.heat = .5; } await wait(30); if (ps) { fadeId++; P.fade = 0; await wait(60); poster(-1); } else fade(0, old ? 450 : 1100); return !stop();
};
const poster = i => { const e = $('poster'); if (i < 0) { e.className = ''; return; } if (shown === i || innerWidth < innerHeight) return; e.style.backgroundImage = `url(posters/${K.games[i].id}.jpg)`; e.className = 'on'; };
K.pickGame = (i, soft, now) => {
  cur = (i + N) % N; const G = K.games[cur], b = mem.get(G.id); [...$('list').children].forEach((e, j) => e.setAttribute('aria-current', j === cur)); $('iline').textContent = G.line; $('play').textContent = 'Play ' + G.name; $('ibest').textContent = b ? `Best: ${num(b)} ${G.unit}` : ''; if (!soft) A.s.tap(); clearTimeout(timer); if (shown !== cur || !K.g || K.g.used) { poster(cur); timer = setTimeout(() => { if (state === 'menu') put(cur); }, now ? 0 : 240); } else { job++; load = null; K.cover = 0; body.classList.remove('busy'); poster(-1); }
};
K.menu = async () => { state = 'menu'; K.playing = false; K.hold = 0; if (A.ctx) A.ctx.resume(); body.className = ''; $('c').style.cursor = ''; $('touch').hidden = $('bpause').hidden = true; show('menu'); side(1); K.pickGame(cur, 1, 1); };
const brief = () => { const G = K.games[cur]; $('bname').textContent = G.name; $('btext').textContent = G.brief; $('bkeys').innerHTML = ''; for (const [k, t] of (coarse && G.tkeys) || G.keys) { const d = document.createElement('div'), a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = t; d.append(a, b); $('bkeys').append(d); } state = 'brief'; show('brief'); side(1); $('bstart').focus({ preventScroll: true }); };
K.open = async (i, again) => {
  if (state === 'load') return; clearTimeout(timer); cur = (i + N) % N; A.init(); A.s.woosh(.6); K.hold = 0; if (A.ctx) A.ctx.resume(); K.playing = false; body.className = ''; $('touch').hidden = $('bpause').hidden = true; $('c').style.cursor = '';
  if (shown === cur && K.g && !K.g.used && !load) { A.play(K.games[cur].music); A.heat = .5; if (again) { state = 'brief'; K.begin(); } else brief(); return; }
  state = 'load'; show(''); K.quietText(); $('load').firstChild.textContent = K.games[cur].name; $('load').className = 'on'; const ok = await put(cur); $('load').className = ''; poster(-1); if (!ok) { state = 'menu'; K.menu(); return; } if (again) { state = 'brief'; K.begin(); } else brief();
};
K.begin = () => { if (state !== 'brief' || !K.g) return; const G = K.games[cur]; state = 'play'; side(0); show(''); K.hud(K.g.hud || ''); body.className = 'play' + (K.g.sayTop ? ' saytop' : ''); K.key = {}; K.hit = {}; K.playing = true; K.g.used = 1; A.init(); A.heat = 2; touchUI(G); $('bpause').hidden = false; if (document.activeElement) document.activeElement.blur(); K.g.begin(); };
K.pause = v => { if (v && state === 'play') { state = 'pause'; K.playing = false; K.hold = 1; K.key = {}; show('pause'); if (A.ctx) A.ctx.suspend(); $('presume').focus(); } else if (!v && state === 'pause') { state = 'play'; K.playing = true; K.hold = 0; show(''); if (A.ctx) A.ctx.resume(); } };
K.finish = r => {
  if (state !== 'play') return; const G = K.games[cur]; res = r; state = 'end'; K.playing = false; body.className = ''; $('touch').hidden = $('bpause').hidden = true; $('c').style.cursor = ''; K.quietText(); side(1); A.heat = 1; const b = mem.get(G.id), top = r.score > b; if (top) mem.set(G.id, Math.round(r.score));
  $('ehead').textContent = r.head; $('eline').textContent = r.line + (top && b ? ' New best.' : ''); $('eless').textContent = G.lesson; $('erows').innerHTML = ''; $('erows').className = r.list ? 'list' : ''; for (const [k, v] of r.rows) { const d = document.createElement('div'), x = document.createElement('dt'), y = document.createElement('dd'); x.textContent = k; y.textContent = typeof v === 'number' ? num(v) : v; d.append(x, y); $('erows').append(d); }
  $('enext').textContent = 'Next: ' + K.games[(cur + 1) % N].name; $('ecopy').textContent = 'Copy result'; show('end'); $('end').scrollTop = 0; $('eagain').focus({ preventScroll: true });
};

/* touch: a stick on the left, buttons on the right */
const touchUI = G => { if (!coarse) return; const t = G.touch || {}; $('touch').hidden = false; body.classList.add('touch'); $('stick').hidden = !t.stick; $('btns').innerHTML = ''; for (const k of ['a', 'b', 'c', 'd']) if (t[k]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t[k]; b.addEventListener('pointerdown', e => { e.preventDefault(); K.key[k] = 1; K.hit[k] = 1; try { b.setPointerCapture(e.pointerId); } catch (x) {} }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { K.key[k] = 0; }); $('btns').append(b); } };
{ const s = $('stick'), i = s.firstChild; let id = null; const mv = e => { const r = s.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } K.stick.x = Math.abs(x) < .1 ? 0 : x; K.stick.y = Math.abs(y) < .16 ? 0 : -y; i.style.transform = `translate(${x * R * .6}px,${y * R * .6}px)`; }; s.addEventListener('pointerdown', e => { id = e.pointerId; try { s.setPointerCapture(id); } catch (x) {} mv(e); }); s.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); }); const up = () => { id = null; K.stick.x = K.stick.y = 0; i.style.transform = ''; }; s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up); }

/* buttons and keys */
K.games.forEach((G, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = G.name; b.addEventListener('click', () => { A.init(); if (cur === i && shown === i && matchMedia('(hover:hover)').matches) K.open(i); else K.pickGame(i, 0, 1); }); b.addEventListener('focus', () => { if (cur !== i) K.pickGame(i, 1); }); $('list').append(b); });
$('play').onclick = () => K.open(cur); $('bstart').onclick = K.begin; $('presume').onclick = () => K.pause(0); $('prestart').onclick = () => K.open(cur, 1); $('eagain').onclick = () => K.open(cur, 1); $('enext').onclick = () => K.open(cur + 1); $('bpause').onclick = () => K.pause(1);
document.querySelectorAll('[data-menu]').forEach(b => { b.onclick = K.menu; });
let muted = false; try { muted = localStorage.getItem('p443.mute') === '1'; } catch (e) {} const snd = () => { A.mute(muted); $('bsound').textContent = muted ? 'Sound off' : 'Sound on'; $('bsound').setAttribute('aria-pressed', !muted); }; $('bsound').onclick = () => { muted = !muted; try { localStorage.setItem('p443.mute', muted ? '1' : '0'); } catch (e) {} snd(); };
$('ecopy').onclick = async () => { const G = K.games[cur], t = `Port 443, ${G.name}: ${num(res.score)} ${G.unit}. ${res.head}.\nWhat it teaches: ${G.lesson}`; let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (e) { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch (x) {} a.remove(); } $('ecopy').textContent = ok ? 'Copied' : 'Could not copy'; };
addEventListener('keydown', e => { if (e.repeat) return; if (e.code === 'Escape' || e.code === 'KeyP') { if (state === 'play') K.pause(1); else if (state === 'pause') K.pause(0); else if (state === 'brief' || state === 'end') K.menu(); } else if (e.code === 'KeyM') $('bsound').click(); else if (e.code === 'KeyF') { const f = $('fps'); f.hidden = !f.hidden; f.textContent = 'measuring'; } else if (state === 'menu' && (e.code === 'ArrowDown' || e.code === 'ArrowUp')) { e.preventDefault(); K.pickGame(cur + (e.code === 'ArrowDown' ? 1 : -1)); $('list').children[cur].focus({ preventScroll: true }); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') K.pause(1); });
// nobody there for a minute: the menu stands still and saves the battery
let seen = 0; const awake = () => { seen = performance.now(); K.idle = 0; }; for (const n of ['pointermove', 'pointerdown', 'keydown', 'focus', 'resize']) addEventListener(n, awake, { passive: true }); setInterval(() => { if (state !== 'play' && state !== 'load' && !load && performance.now() - seen > 60000) K.idle = 1; }, 5000);
addEventListener('resize', () => side(state !== 'play' && state !== 'pause'));

/* go */
(async () => {
  let ok = true; try { K.init($('c')); ok = K.r.capabilities.isWebGL2; } catch (e) { ok = false; } if (!ok) { show(''); $('nogl').hidden = false; return; }
  K.bindPointer($('c')); snd(); if (coarse) { K.q.samples = 2; K.q.mirror = .33; K.q.scale = .8; K.size(); }
  try { await Promise.race([Promise.all([document.fonts.load('800 60px Anybody'), document.fonts.load('700 60px Saira')]), wait(1800)]); } catch (e) {}
  side(1); K.off.x = K.offT.x; K.off.y = K.offT.y; state = 'menu'; show('menu'); if (location.hash.includes('still')) { K.ready = 1; return; } K.go(); K.pickGame(0, 1, 1); K.ready = 1; for (const G of K.games) mem.get(G.id);
})();
}
