/* CappyVoiceLab 1.0.0 – wspólne ucho i głos aplikacji Kapi. MIT, © 2026 CappySoft.pl
   Jeden plik, bez zależności, działa offline. Dźwięk jest mierzony w pamięci komputera: nic nie jest wysyłane ani zapisywane.
   Najprościej:  const ear = await CappyVoice.start();  ear.on('hit', e => console.log(e.kind)); */
(function (g) {
  'use strict';
  const KV = g.CappyVoice = { version: '1.0.0' }, kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), teraz = () => (g.performance || Date).now();
  const med = KV.median = a => { const b = [...a].sort((x, y) => x - y), k = b.length >> 1; return !b.length ? null : b.length % 2 ? b[k] : (b[k - 1] + b[k]) / 2; };
  const nuta = KV.toSemitone = hz => 69 + 12 * Math.log2(hz / 440), hz = KV.toHz = n => 440 * Math.pow(2, (n - 69) / 12);

  /* ---------- wysokość dźwięku (YIN) ---------- */
  const MIN = 85, MAX = 1150; let X = null, D = null;
  /* końcówka bufora → { hz, confidence 0–1, rms } */
  KV.pitchFrame = (buf, sr) => {
    const k = Math.max(1, Math.round(sr / 16000)), s = sr / k, maxT = Math.ceil(s / MIN), minT = Math.floor(s / MAX), W = 512, n = W + maxT + 2, start = buf.length - n * k;
    if (start < 0) return { hz: 0, confidence: 0, rms: 0 }; if (!X || X.length !== n) X = new Float32Array(n); if (!D || D.length !== maxT + 2) D = new Float32Array(maxT + 2);
    const x = X, d = D; let sr0 = 0, e = 0; for (let i = 0; i < n; i++) { let v = 0; for (let j = 0; j < k; j++) v += buf[start + i * k + j]; x[i] = v / k; sr0 += x[i]; } sr0 /= n; for (let i = 0; i < n; i++) { x[i] -= sr0; e += x[i] * x[i]; }
    const rms = Math.sqrt(e / n); if (rms < 1e-4) return { hz: 0, confidence: 0, rms };
    let sum = 0; d[0] = 1; for (let t = 1; t <= maxT + 1; t++) { let q = 0; for (let i = 0; i < W; i++) { const r = x[i] - x[i + t]; q += r * r; } sum += q; d[t] = sum ? q * t / sum : 1; }
    let best = -1, naj = minT; for (let t = minT; t <= maxT; t++) if (d[t] < d[naj]) naj = t;
    const prog = Math.max(.12, d[naj] + .08); for (let t = Math.max(2, minT); t <= maxT; t++) if (d[t] < prog && d[t] <= d[t + 1]) { best = t; break; }
    if (best < 0) best = naj; const a = d[best - 1], b = d[best], c = d[best + 1], m = a + c - 2 * b, p = m > 0 ? (a - c) / (2 * m) : 0;
    return { hz: s / (best + kl(p, -1, 1)), confidence: kl(1 - b), rms };
  };
  /* chwiejny głos → spokojna linia; semitone: null = cisza, szept albo hałas */
  KV.PitchLine = class {
    constructor(o = {}) { this.o = { confidence: .55, gap: .16, ...o }; this.reset(); }
    reset() { this.h = []; this.y = null; this.ost = -9; this.okt = 0; }
    push(r, t, prog) {
      const o = this.o; let n = r.hz && r.rms > prog && r.confidence > o.confidence ? nuta(r.hz) : null; const h = this.h;
      if (n !== null) {
        if (h.length >= 3 && t - this.ost < .1) { const m = med(h); if (Math.abs(Math.abs(n - m) - 12) < 1.2) { if (++this.okt < 6) n += n > m ? -12 : 12; } else this.okt = 0; } /* chwilowa pomyłka o oktawę */
        if (t - this.ost > o.gap) { h.length = 0; this.y = null; } h.push(n); if (h.length > 5) h.shift(); this.ost = t; if (h.length < 3) return null;
        const m = med(h); return this.y = this.y === null || Math.abs(m - this.y) > 1.6 ? m : this.y + (m - this.y) * .45;
      }
      return t - this.ost < o.gap && this.y !== null && r.rms > prog * .7 ? this.y : null; /* krótka przerwa jest wybaczana */
    }
  };

  /* ---------- uderzenia: klaśnięcie, tupnięcie, pstryk ---------- */
  /* cechy: ile niskich i wysokich tonów względem średnich oraz jak długo trwa ogon */
  KV.HITS = { clap: [-2.6, -.3, .16], stomp: [1, -4, .3], snap: [-3.6, 1.7, .06] };
  const WAGI = [.5, .6, 1.2], odl = KV.hitDistance = (a, b) => Math.sqrt(a.reduce((s, v, i) => s + ((v - b[i]) * WAGI[i]) ** 2, 0));
  KV.HitDetector = class {
    constructor(sr, o = {}) { this.sr = sr; this.o = { merge: .18, templates: null, kinds: null, sensitivity: 1, ...o }; this.hop = Math.round(sr * .01); this.a1 = 1 - Math.exp(-2 * Math.PI * 180 / sr); this.a2 = 1 - Math.exp(-2 * Math.PI * 2600 / sr); this.z = [0, 0, 0, 0]; this.e = [0, 0, 0, 0]; this.i = 0; this.tlo = .004; this.pop = 0; this.zb = null; this.wolne = -9; this.szum = .002; this.prob = new Float32Array(Math.round(sr * .13)); this.pp = 0; }
    /* próbki i czas (s) pierwszej z nich; zwraca listę uderzeń */
    push(x, t) {
      const w = [], z = this.z, e = this.e, { a1, a2 } = this;
      for (let j = 0; j < x.length; j++) {
        const v = x[j]; z[0] += a1 * (v - z[0]); z[1] += a1 * (z[0] - z[1]); z[2] += a2 * (v - z[2]); z[3] += a2 * (z[2] - z[3]); const lo = z[1], hi = v - z[3], mi = v - lo - hi; e[0] += lo * lo; e[1] += mi * mi; e[2] += hi * hi; e[3] += v * v;
        if (this.zb && this.pp < this.prob.length) this.prob[this.pp++] = v;
        if (++this.i >= this.hop) { const q = this.okno(e.map(q => q / this.hop), t + (j + 1) / this.sr); if (q) w.push(q); e.fill(0); this.i = 0; }
      } return w;
    }
    okno(e, t) {
      const r = Math.sqrt(e[3]), zb = this.zb; let w = null;
      if (zb) { zb.r.push(r); for (let i = 0; i < 3; i++) zb.s[i] += e[i]; if (zb.r.length >= 12) { w = this.ocen(zb); this.zb = null; } }
      else if (t > this.wolne && r > Math.max(this.szum * 4, .012) / this.o.sensitivity && r > this.tlo * 2.4 && r > this.pop * 1.35) { this.zb = { t: t - .01, r: [r], s: e.slice(0, 3), tlo: this.tlo }; this.pp = 0; }
      this.pop = r; this.tlo += (r - this.tlo) * (r > this.tlo ? .06 : .12); return w;
    }
    ocen(b) {
      const mx = Math.max(...b.r), og = b.r.slice(-3).reduce((a, v) => a + v, 0) / 3 / mx, m = b.s[1] + 1e-12, f = [kl(Math.log(b.s[0] / m + 1e-6), -6, 6), kl(Math.log(b.s[2] / m + 1e-6), -6, 6), og];
      if (og > (f[0] > 0 ? .95 : .72)) return null; /* trwa dalej: to nie uderzenie, tylko głos albo szum */
      if (og > .22 && KV.pitchFrame(this.prob.subarray(0, this.pp), this.sr).confidence > .72 && f[0] < .2) return null; /* śpiew albo mowa */
      const T = this.o.templates || KV.HITS, K = (this.o.kinds || ['clap', 'stomp']).filter(k => T[k]), o = K.map(k => ({ k, d: odl(f, T[k]) })).sort((x, y) => x.d - y.d); if (!o.length || o[0].d > 3.2) return null;
      this.wolne = b.t + this.o.merge; return { kind: o[0].k, confidence: o[1] ? kl((o[1].d - o[0].d) / (o[1].d + o[0].d + 1e-6)) : 1, strength: kl(mx / .5), t: b.t, features: f };
    }
  };

  /* ---------- głośność i cisza względem szumu sali ---------- */
  KV.Level = class {
    constructor(o = {}) { this.o = { noise: null, sensitivity: 1, ...o }; this.szum = this.o.noise || .004; this.y = 0; }
    get floor() { return Math.max(.0008, this.szum); } get gate() { return Math.max(.004, this.floor * 2.2) / this.o.sensitivity; }
    /* rms → 0–1: 0 to szum sali, 1 to krzyk (około 40 dB wyżej) */
    push(rms, dt, mowa) { if (!this.o.noise) { if (rms < this.szum) this.szum += (rms - this.szum) * Math.min(1, dt * 8); else if (!mowa) this.szum += (Math.min(rms, .03) - this.szum) * Math.min(1, dt * .12); } const db = 20 * Math.log10(Math.max(rms, 1e-6) * this.o.sensitivity / this.floor), c = kl((db - 6) / 34); this.y += (c - this.y) * Math.min(1, dt * (c > this.y ? 14 : 5)); return this.y; }
  };
  /* próg z cierpliwością: krótki huk się nie liczy */
  KV.LoudGate = class {
    constructor(o = {}) { this.o = { limit: .62, hold: 1.5, calm: 2.5, ...o }; this.loud = false; this.t = 0; }
    push(level, dt) { const nad = level > this.o.limit; if (nad === this.loud) { this.t = Math.max(0, this.t - dt * 2); return null; } this.t += dt; if (this.t < (nad ? this.o.hold : this.o.calm)) return null; this.t = 0; this.loud = nad; return nad ? 'tooLoud' : 'calm'; }
  };

  /* ---------- melodia ---------- */
  KV.notes = (frames, o = {}) => { const { step = .9, min = .08, gap = .13 } = o, w = []; let a = null, obok = []; const zam = () => { if (a && a.b - a.a >= min) w.push({ semitone: med(a.n), ms: Math.round((a.b - a.a) * 1000), t: a.a }); };
    for (const f of frames) { if (f.semitone == null) continue; if (!a || f.t - a.b > gap) { zam(); a = { a: f.t, b: f.t, n: [f.semitone] }; obok = []; continue; } if (Math.abs(f.semitone - med(a.n.slice(-25))) > step) { obok.push(f); if (obok.length >= 4) { zam(); a = { a: obok[0].t, b: f.t, n: obok.map(q => q.semitone) }; obok = []; } } else { a.n.push(f.semitone); a.b = f.t; obok = []; } } zam(); return w; };
  KV.contour = (n, tol = .8) => { const s = n.map(q => typeof q === 'number' ? q : q.semitone); return s.slice(1).map((v, i) => v - s[i] > tol ? 'up' : v - s[i] < -tol ? 'down' : 'same'); };
  /* podobieństwo dwóch konturów, 0–1; dodatkowy albo zgubiony krok kosztuje tylko trochę */
  KV.compareContour = (a, b) => { if (!a.length && !b.length) return 1; let p = b.map((_, i) => i + 1); p.unshift(0); a.forEach((x, i) => { const q = [i + 1]; b.forEach((y, j) => q.push(Math.min(p[j + 1] + 1, q[j] + 1, p[j] + (x === y ? 0 : x === 'same' || y === 'same' ? .6 : 1)))); p = q; }); return kl(1 - p[b.length] / Math.max(a.length, b.length)); };

  /* ---------- tempo klaskania i mówca ---------- */
  KV.Tempo = class {
    constructor() { this.reset(); } reset() { this.h = []; this.bpm = null; this.steady = 0; }
    push(t) { const h = this.h; if (h.length && t - h[h.length - 1] > 2.2) h.length = 0; h.push(t); if (h.length > 9) h.shift(); if (h.length < 4) { this.bpm = null; return null; } const d = h.slice(1).map((v, i) => v - h[i]), m = med(d); this.bpm = 60 / m; this.steady = kl(1 - med(d.map(v => Math.abs(v - m))) / m * 4); return this.bpm; }
  };
  KV.Speaker = class {
    constructor(o = {}) { this.o = { limit: .12, pause: .7, ...o }; this.t = this.mowi = this.cisza = this.naj = this.suma = 0; this.pauzy = 0; this.byl = false; }
    push(level, dt) { this.t += dt; if (level > this.o.limit) { if (this.byl && this.cisza >= this.o.pause) { this.pauzy++; this.naj = Math.max(this.naj, this.cisza); } this.cisza = 0; this.byl = true; this.mowi += dt; this.suma += level * dt; } else if (this.byl) this.cisza += dt; }
    get result() { return { seconds: this.t, speaking: this.mowi, pauses: this.pauzy, longestPause: this.naj, level: this.mowi ? this.suma / this.mowi : 0 }; }
  };

  /* ---------- profil sali: same liczby, bez nagrań i bez danych dzieci ---------- */
  const KLUCZ = 'kapivoice.rooms', num = (x, a, b) => typeof x === 'number' && isFinite(x) && x >= a && x <= b, z3 = x => Math.round(x * 1000) / 1000, naz = s => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 40);
  const profil = p => { if (!p || typeof p !== 'object') return null; const r = { name: naz(p.name) || 'Sala', noiseFloor: num(p.noiseFloor, 0, .5) ? p.noiseFloor : null, hitTemplates: {}, voiceRange: null, loud: num(p.loud, .1, 1) ? p.loud : .62, sensitivity: num(p.sensitivity, .3, 4) ? p.sensitivity : 1, createdAt: typeof p.createdAt === 'string' && /^\d{4}-\d\d-\d\d/.test(p.createdAt) ? p.createdAt.slice(0, 10) : new Date().toISOString().slice(0, 10) }, t = p.hitTemplates || {}, v = p.voiceRange;
    for (const k of ['clap', 'stomp', 'snap']) if (Array.isArray(t[k]) && t[k].length === 3 && t[k].every(q => num(q, -6, 6))) r.hitTemplates[k] = t[k].map(z3); if (v && num(v.low, 30, 100) && num(v.high, 30, 100) && v.high > v.low) r.voiceRange = { low: z3(v.low), high: z3(v.high) }; return r; };
  const suma = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 1679616; return h.toString(36).padStart(4, '0'); };
  const czytaj = () => { try { const q = JSON.parse(g.localStorage.getItem(KLUCZ) || '{}'), r = (Array.isArray(q.rooms) ? q.rooms : []).slice(0, 30).map(profil).filter(Boolean); return { active: typeof q.active === 'string' ? q.active : '', rooms: r }; } catch (e) { return { active: '', rooms: [] }; } }, pisz = q => { try { g.localStorage.setItem(KLUCZ, JSON.stringify(q)); return true; } catch (e) { return false; } };
  KV.rooms = {
    list: () => czytaj().rooms, get: n => { const q = czytaj(); return q.rooms.find(r => r.name === (n || q.active)) || (n ? null : q.rooms[0] || null); },
    save: p => { const q = czytaj(), r = profil(p), i = q.rooms.findIndex(x => x.name === r.name); if (i < 0) q.rooms.push(r); else q.rooms[i] = r; q.active = r.name; pisz(q); return r; },
    use: n => { const q = czytaj(); if (!q.rooms.some(r => r.name === n)) return false; q.active = n; return pisz(q); },
    rename: (a, b) => { const q = czytaj(), r = q.rooms.find(x => x.name === a); b = naz(b); if (!r || !b || q.rooms.some(x => x.name === b)) return false; r.name = b; if (q.active === a) q.active = b; return pisz(q); },
    remove: n => { const q = czytaj(); q.rooms = q.rooms.filter(r => r.name !== n); if (q.active === n) q.active = q.rooms[0] ? q.rooms[0].name : ''; pisz(q); },
    /* krótki kod do przepisania albo wklejenia na innym komputerze */
    toCode: p => { const r = profil(p), t = r.hitTemplates, s = JSON.stringify([r.name, r.noiseFloor && +r.noiseFloor.toPrecision(3), t.clap || 0, t.stomp || 0, t.snap || 0, r.voiceRange ? [r.voiceRange.low, r.voiceRange.high] : 0, z3(r.loud), z3(r.sensitivity), r.createdAt]), b = btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return 'KV1.' + b + '.' + suma(b); },
    fromCode: k => { try { const [a, b, c] = String(k).replace(/\s+/g, '').split('.'); if (a !== 'KV1' || suma(b) !== c) return null; const q = JSON.parse(decodeURIComponent(escape(atob(b.replace(/-/g, '+').replace(/_/g, '/'))))); return profil({ name: q[0], noiseFloor: q[1], hitTemplates: { clap: q[2], stomp: q[3], snap: q[4] }, voiceRange: q[5] ? { low: q[5][0], high: q[5][1] } : null, loud: q[6], sensitivity: q[7], createdAt: q[8] }); } catch (e) { return null; } }
  };
  KV.similarHits = p => { const t = (p && p.hitTemplates) || {}; return !!(t.clap && t.stomp && odl(t.clap, t.stomp) < .9); };

  /* ---------- ucho: mikrofon i zdarzenia ---------- */
  const zajety = () => teraz() < KV.busyUntil; KV.busyUntil = 0; KV.busy = ms => { KV.busyUntil = Math.max(KV.busyUntil, teraz() + ms); }; /* aplikacja sama gra: ucho nie słucha własnych dźwięków */
  let ac = null; KV.context = () => { const A = g.AudioContext || g.webkitAudioContext; if (!ac && A) ac = new A(); if (ac && ac.state === 'suspended') ac.resume().catch(() => { }); return ac; };
  class Ear {
    constructor(o) { this.o = o; this.f = {}; this.active = false; this.level = 0; this.semitone = null; this.offs = []; this.setProfile(o.room); }
    setProfile(p) { this.profile = p = p || null; const s = (p ? p.sensitivity : 1) * (this.o.sensitivity || 1); this.lev = new KV.Level({ noise: p && p.noiseFloor, sensitivity: s }); this.line = new KV.PitchLine(this.o.pitch); this.loudGate = new KV.LoudGate({ limit: p ? p.loud : .62, ...this.o.loud }); const t = p ? p.hitTemplates : {}, wl = Object.keys(t); this.hitO = { templates: { ...KV.HITS, ...t }, kinds: this.o.kinds || ['clap', 'stomp', ...(wl.includes('snap') ? ['snap'] : [])], sensitivity: s, ...this.o.hits }; if (this.hit) { this.hit.o = { merge: .18, ...this.hitO }; } this.glos = false; }
    on(t, f) { (this.f[t] = this.f[t] || []).push(f); return () => { this.f[t] = this.f[t].filter(x => x !== f); }; }
    /* tryb awaryjny wysyła te same zdarzenia co mikrofon */
    fire(t, e) { (this.f[t] || []).slice().forEach(f => f(e)); }
    fallbackKeys(m) { const f = e => { if (e.repeat || !m[e.key] || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName)) return; const v = m[e.key]; /^(clap|stomp|snap)$/.test(v) ? this.fire('hit', { kind: v, confidence: 1, strength: .6, t: teraz() / 1000, manual: true }) : this.fire(v, { manual: true, t: teraz() / 1000 }); }; g.addEventListener('keydown', f); const off = () => g.removeEventListener('keydown', f); this.offs.push(off); return off; }
    /* głos „palcem”: poziom i wysokość bez mikrofonu; voice(null) puszcza */
    voice(q) { this.reczny = q; if (!this.active) this.wyslij(q ? { t: teraz() / 1000, hz: q.semitone == null ? null : hz(q.semitone), semitone: q.semitone == null ? null : q.semitone, confidence: 1, level: q.level || 0 } : { t: teraz() / 1000, hz: null, semitone: null, confidence: 0, level: 0 }, .02); }
    async open(stream) {
      const c = KV.context(); if (!c) throw new Error('brak'); if (!stream) { if (!g.navigator || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('brak'); stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); }
      this.stream = stream; this.src = c.createMediaStreamSource(stream); this.an = c.createAnalyser(); this.an.fftSize = 8192; this.an.smoothingTimeConstant = .6; this.src.connect(this.an); this.buf = new Float32Array(8192); this.hit = new KV.HitDetector(c.sampleRate, this.hitO); this.ost = c.currentTime; this.active = true;
      stream.getTracks().forEach(q => { q.onended = () => { if (this.active) { this.stop(); this.fire('lost', {}); } }; }); this.zeg = setInterval(() => this.krok(), 20); return this;
    }
    krok() {
      const c = ac, t = c.currentTime, dt = t - this.ost; if (dt < .012 || !this.active) return; this.ost = t; this.an.getFloatTimeDomainData(this.buf); const n = Math.min(this.buf.length, Math.round(dt * c.sampleRate)), now = this.buf.subarray(this.buf.length - n), d = Math.min(dt, .2);
      const r = KV.pitchFrame(this.buf, c.sampleRate); let s = 0; for (let i = 0; i < n; i++) s += now[i] * now[i]; this.rms = Math.sqrt(s / n); if (this.pomiar) this.pomiar.push(this.rms);
      const h = this.hit.push(now, t - n / c.sampleRate); this.hit.szum = this.lev.floor;
      if (zajety() && this.o.ignoreOwn !== false) { this.line.reset(); this.level += (0 - this.level) * .2; return; }
      const lv = this.lev.push(this.rms, d, r.confidence > .5), y = this.line.push(r, t, this.lev.gate); this.wyslij({ t, hz: y == null ? null : hz(y), semitone: y, confidence: r.confidence, level: lv }, d); h.forEach(e => this.fire('hit', e));
    }
    wyslij(p, dt) { this.level = p.level; this.semitone = p.semitone; this.fire('pitch', p); this.fire('level', { level: p.level, t: p.t, dt }); const gl = p.level > (this.glos ? .06 : .12); if (gl !== this.glos) { this.glos = gl; this.fire(gl ? 'soundStart' : 'soundEnd', { t: p.t }); } const q = this.loudGate.push(p.level, dt); if (q) this.fire(q, { level: p.level, t: p.t }); }
    /* melodia z kilku sekund: tylko liczby, bez dźwięku */
    listen({ ms = 4000 } = {}) { return new Promise(res => { const fr = [], off = this.on('pitch', p => fr.push(p)); setTimeout(() => { off(); const notes = KV.notes(fr); res({ frames: fr, notes, contour: KV.contour(notes) }); }, ms); }); }
    /* kalibracja */
    async measureNoise(ms = 3000) { this.pomiar = []; await new Promise(r => setTimeout(r, ms)); const p = this.pomiar.sort((a, b) => a - b); this.pomiar = null; return p.length < 5 ? null : p[Math.floor(p.length * .6)]; }
    learnHits(kind, { count = 4, ms = 12000, onhit } = {}) { return new Promise(res => { const st = this.hit.o, c = []; this.hit.o = { ...st, templates: KV.HITS, kinds: ['clap', 'stomp', 'snap'] }; const kon = () => { off(); clearTimeout(z); if (this.hit) this.hit.o = st; res(c.length < 2 ? null : [0, 1, 2].map(i => z3(med(c.map(f => f[i]))))); }, off = this.on('hit', e => { if (!e.features) return; c.push(e.features); if (onhit) onhit(c.length); if (c.length >= count) kon(); }), z = setTimeout(kon, ms); }); }
    learnRange(ms = 6000) { return new Promise(res => { const n = [], off = this.on('pitch', p => { if (p.semitone != null) n.push(p.semitone); }); setTimeout(() => { off(); n.sort((a, b) => a - b); if (n.length < 25) return res(null); const low = n[Math.floor(n.length * .08)], high = n[Math.floor(n.length * .92)]; res({ low: z3(low), high: z3(Math.max(high, low + 3)) }); }, ms); }); }
    /* fala i widmo dla lekcji fizyki */
    wave() { return this.buf || null; } spectrum() { if (!this.an) return null; this.wid = this.wid || new Float32Array(this.an.frequencyBinCount); this.an.getFloatFrequencyData(this.wid); return { db: this.wid, step: ac.sampleRate / this.an.fftSize }; }
    /* papuga: kilka sekund w pamięci, oddane jako bufor; po odtworzeniu nic nie zostaje */
    async record(ms = 4000) { if (!this.stream || !g.MediaRecorder) return null; const r = new MediaRecorder(this.stream), k = []; r.ondataavailable = e => k.push(e.data); this.rec = r; r.start(); await new Promise(q => { const z = setTimeout(q, ms); this.endRecord = () => { clearTimeout(z); q(); }; }); if (r.state === 'inactive') return null; await new Promise(q => { r.onstop = q; r.stop(); }); this.rec = null; try { const b = await KV.context().decodeAudioData(await new Blob(k, { type: r.mimeType }).arrayBuffer()); return b; } catch (e) { return null; } finally { k.length = 0; } }
    stop() { this.active = false; clearInterval(this.zeg); if (this.rec && this.rec.state !== 'inactive') { this.rec.ondataavailable = null; this.rec.stop(); } if (this.endRecord) this.endRecord(); if (this.stream) this.stream.getTracks().forEach(q => q.stop()); if (this.src) this.src.disconnect(); this.stream = this.src = this.an = null; this.offs.forEach(f => f()); this.offs = []; this.level = 0; this.semitone = null; }
  }
  KV.Ear = Ear;
  /* start({ profile: 'Sala 12', microphone: false → tylko przyciski i klawisze }) */
  KV.start = async (o = {}) => { const e = new Ear({ ...o, room: typeof o.profile === 'object' ? o.profile : KV.rooms.get(o.profile) }); return o.microphone === false ? e : e.open(o.stream); };

  /* ---------- głos: dźwięki ---------- */
  const S = KV.synth = { volume: .7 }; let wyj = null, pog = null, zywe = new Set();
  const out = () => { const c = KV.context(); if (!c) return null; if (!wyj) { wyj = c.createGain(); wyj.connect(c.destination); S.analyser = c.createAnalyser(); S.analyser.fftSize = 1024; wyj.connect(S.analyser); } wyj.gain.value = S.volume; return c; }, pam = o => { zywe.add(o); o.onended = () => zywe.delete(o); };
  const poglos = c => { if (!pog) { const n = c.sampleRate * 1.8 | 0, b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); } pog = c.createConvolver(); pog.buffer = b; pog.connect(wyj); } return pog; };
  S.stop = () => { zywe.forEach(o => { try { o.stop(); } catch (e) { /* już skończył */ } }); zywe.clear(); };
  S.note = (n, { at = 0, ms = 400, gain = .25, type = 'triangle', to = null, quiet = false } = {}) => { const c = out(); if (!c) return; const t = c.currentTime + at, d = ms / 1000, o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.setValueAtTime(hz(n), t); if (to != null) o.frequency.exponentialRampToValueAtTime(hz(to), t + d); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(gain, t + .012); a.gain.exponentialRampToValueAtTime(.0008, t + d + .12); o.connect(a); a.connect(wyj); o.start(t); o.stop(t + d + .15); pam(o); if (!quiet) KV.busy((at + d) * 1000 + 180); };
  const szelest = (f, q, d, gl, at = 0, typ = 'bandpass') => { const c = out(); if (!c) return; const n = c.sampleRate * d | 0, b = c.createBuffer(1, n, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 5); const s = c.createBufferSource(), F = c.createBiquadFilter(), a = c.createGain(); s.buffer = b; F.type = typ; F.frequency.value = f; F.Q.value = q; a.gain.value = gl; s.connect(F); F.connect(a); a.connect(wyj); s.start(c.currentTime + at); pam(s); KV.busy(at * 1000 + d * 1000 + 60); };
  S.melody = (l, ms = 400) => { l.forEach((n, i) => S.note(n, { at: i * ms / 1000, ms: ms * .9 })); return l.length * ms; };
  const EF = { success: () => [72, 76, 79, 84].forEach((n, i) => S.note(n, { at: i * .1, ms: 260, gain: .18 })), again: () => [67, 64].forEach((n, i) => S.note(n, { at: i * .18, ms: 240, gain: .16 })), tooLoud: () => [60, 57].forEach((n, i) => S.note(n, { at: i * .22, ms: 300, gain: .14, type: 'sine' })), tick: () => S.note(84, { ms: 40, gain: .12 }), pop: () => S.note(70, { ms: 90, to: 84, gain: .2, type: 'sine' }), clap: () => { szelest(1500, .7, .12, .9); szelest(1300, .7, .1, .6, .015); }, stomp: () => { S.note(38, { ms: 130, to: 28, gain: .8, type: 'sine' }); szelest(220, .8, .08, .6); }, snap: () => szelest(3400, 2.5, .05, 1.2), cymbal: () => szelest(6500, .5, .5, .4, 0, 'highpass'), triangle: () => [96, 103].forEach(n => S.note(n, { ms: 600, gain: .08, type: 'sine' })) };
  S.effects = Object.keys(EF); S.play = n => { if (EF[n]) EF[n](); };

  /* głos kapibary: nagranie z pamięci odtworzone inaczej */
  KV.VOICES = { capy: 'kapibara|capybara', mouse: 'maluch|tiny one', bear: 'olbrzym|giant', cave: 'jaskinia|cave', robot: 'robot|robot', back: 'od tyłu|backwards' };
  KV.playAs = (b, v = 'capy') => { const c = out(); if (!c || !b) return Promise.resolve(0); const src = b.getChannelData(0); let mx = .02, a0 = 0, a1 = src.length - 1; for (let i = 0; i < src.length; i++) mx = Math.max(mx, Math.abs(src[i])); while (a0 < a1 && Math.abs(src[a0]) < mx * .08) a0++; while (a1 > a0 && Math.abs(src[a1]) < mx * .05) a1--; a0 = Math.max(0, a0 - c.sampleRate * .06 | 0); a1 = Math.min(src.length, a1 + c.sampleRate * .1 | 0); const q = c.createBuffer(1, Math.max(1, a1 - a0), b.sampleRate), x = q.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = v === 'back' ? src[a1 - 1 - i] : src[a0 + i];
    const s = c.createBufferSource(), a = c.createGain(), tem = { capy: 1.25, mouse: 1.65, bear: .68 }[v] || 1; s.buffer = q; s.playbackRate.value = tem; a.gain.value = Math.min(5, .7 / mx); s.connect(a); a.connect(wyj); if (v === 'cave') a.connect(poglos(c)); if (v === 'robot') { const m = c.createGain(), o = c.createOscillator(); a.disconnect(); a.gain.value *= 1.5; o.frequency.value = 55; m.gain.value = 0; o.connect(m.gain); a.connect(m); m.connect(wyj); o.start(); s.addEventListener('ended', () => o.stop()); } const d = q.duration / tem; KV.busy(d * 1000 + 400); s.start(); zywe.add(s); return new Promise(r => { s.addEventListener('ended', () => { zywe.delete(s); r(d); }); }); };

  /* ---------- głos: czytanie (tylko głosy zapisane w komputerze) ---------- */
  const sp = g.speechSynthesis, GL = 'kapivoice.speech', ocena = v => { const n = v.name; return (/natural|neural|premium|enhanced|ulepszon/i.test(n) ? 40 : 0) + (/zofia|zosia|paulina|agnieszka|ewa|maja|jenny|aria|ava|samantha|libby|sonia|zira|hazel|susan|karen|moira/i.test(n) ? 20 : 0) - (/adam|marek|krzysztof|jacek|jan\b|david|mark|george|guy|ryan|daniel|fred|albert|zarvox|bells|bad news|whisper|trinoids|cellos|bubbles|boing|jester|organ|superstar|wobble/i.test(n) ? 30 : 0); };
  const P = KV.speech = { speaking: false, RATES: [.65, .85, 1.1],
    voices: j => sp ? sp.getVoices().filter(v => v.localService && v.lang.toLowerCase().startsWith(j)).map((v, i) => ({ v, i, o: ocena(v) })).sort((a, b) => b.o - a.o || a.i - b.i).map(q => q.v) : [], shortName: v => v.name.replace(/^(Microsoft|Google|Apple)\s+/i, '').replace(/\s*(Desktop|Online|\(.*?\)).*$/i, '').replace(/\s+-\s.*$/, '').trim() || v.name,
    /* wybór głosu i prędkości jest wspólny dla aplikacji Kapi z tej samej strony */
    settings: () => { try { const q = JSON.parse(g.localStorage.getItem(GL) || '{}'); return { rate: num(q.rate, .4, 2) ? q.rate : .85, pl: typeof q.pl === 'string' ? q.pl : '', en: typeof q.en === 'string' ? q.en : '' }; } catch (e) { return { rate: .85, pl: '', en: '' }; } }, set: o => { try { g.localStorage.setItem(GL, JSON.stringify({ ...P.settings(), ...o })); } catch (e) { /* tryb prywatny */ } },
    sentences: t => { const w = [], re = /[^.!?…]+[.!?…]*\s*/g; let m; while ((m = re.exec(t))) if (/[\p{L}\p{N}]/u.test(m[0])) w.push({ text: m[0].trimEnd(), at: m.index }); return w; }, stop: () => { nr++; P.speaking = false; clearTimeout(straz); if (sp) sp.cancel(); } };
  let nr = 0, straz = 0;
  /* say(tekst, { lang, rate, voice, onword(od, ile), onsentence(od, ile) }) → true, gdy przeczytano; false, gdy brak głosu albo przerwano */
  KV.say = (t, o = {}) => new Promise(res => { P.stop(); const j = (o.lang || 'pl').slice(0, 2).toLowerCase(), u0 = P.settings(), G = P.voices(j), v = G.find(x => x.name === (o.voice || u0[j])) || G[0]; if (!v || !t) return res(false); const z = P.sentences(t), ja = nr; let i = 0; P.speaking = true;
    const dalej = () => { if (ja !== nr) return res(false); if (i >= z.length) { P.speaking = false; return res(true); } const q = z[i++], u = P.u = new SpeechSynthesisUtterance(q.text); let byl = false; u.voice = v; u.lang = v.lang; u.rate = o.rate || u0.rate; u.pitch = o.pitch || 1; u.volume = kl((o.volume == null ? S.volume + .2 : o.volume)); KV.busy(60000); u.onstart = () => { if (ja === nr && o.onsentence) o.onsentence(q.at, q.text.length); }; u.onboundary = e => { if (ja === nr && o.onword && e.name !== 'sentence') { const m = /^[\p{L}\p{N}'’-]+/u.exec(q.text.slice(e.charIndex)); if (m) o.onword(q.at + e.charIndex, m[0].length); } }; const po = () => { if (byl) return; byl = true; clearTimeout(straz); KV.busyUntil = teraz() + 350; setTimeout(dalej, i < z.length ? 180 : 0); }; u.onend = u.onerror = po; straz = setTimeout(po, 4000 + q.text.length * 260); sp.speak(u); }; setTimeout(dalej, 60); });
  if (sp) sp.getVoices();
  if (typeof module !== 'undefined' && module.exports) module.exports = KV;
})(typeof window !== 'undefined' ? window : globalThis);
