/* Wspólna kapibara CappySoft: głowa, ciało i łapki. Ten sam rysunek co w CappyHop. */
(function (g) { const KH = g.KH = g.KH || {}, kl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)); KH.mat = { kl, ea: t => { t = kl(t); return t * t * (3 - 2 * t); }, mi: (a, b, t) => a + (b - a) * t, md: (a, n) => ((a % n) + n) % n }; KH.baza = () => ({ x: 0, y: 0, k: 0, skul: 0, lean: 0, puff: 0, dlon: 0, nad: [0, 0], r: [[-84, -30], [84, -30]], n: [0, 0], m: 'smile' }); })(typeof window !== 'undefined' ? window : globalThis);
/* CappyHop – kapibara na dwóch łapach: jeden szkielet dla wszystkich scen. Punkt (x, y) to środek między stopami. */
(function (g) {
  const KH = g.KH = g.KH || {}, { kl } = KH.mat, INK = KH.INK = '#1b1230', T = Math.PI * 2;
  const R = KH.R = {
    ell: (c, x, y, a, b, f, s = 5, k = INK) => { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, T); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.lineWidth = s; c.strokeStyle = k; c.stroke(); } },
    p: (c, d, f, s = 5, k = INK) => { const q = R.c[d] || (R.c[d] = new Path2D(d)); if (f) { c.fillStyle = f; c.fill(q); } if (s) { c.lineWidth = s; c.strokeStyle = k; c.stroke(q); } }, c: {},
    rr: (c, x, y, w, h, r, f, s = 5, k = INK) => { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.lineWidth = s; c.strokeStyle = k; c.stroke(); } },
    lin: (c, pts, w, k = INK) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.lineWidth = w; c.strokeStyle = k; c.stroke(); },
    at: (c, x, y, s, rot, f) => { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(s, Math.abs(s)); f(); c.restore(); },
    los: n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }
  };
  const FUTRO = [['#c98a52', '#956648', '#e8c49c'], ['#dba168', '#a8713f', '#f3d9b5'], ['#b07646', '#7f5233', '#dcb48a'], ['#e0b183', '#b0814f', '#f7e3c6']];
  /* łapa z łokciem: dwie kości, które przy sięganiu trochę się wydłużają; łokieć zawsze na zewnątrz i w dół */
  const lapa = (c, s, h, z, F, dl = 0, nad = 0) => {
    let dx = h[0] - s[0], dy = h[1] - s[1], d = Math.hypot(dx, dy) || 1; const max = 200; if (d > max) { h = [s[0] + dx * max / d, s[1] + dy * max / d]; dx = h[0] - s[0]; dy = h[1] - s[1]; d = max; }
    const ko = Math.max(68, d / 2 + 3), q = Math.sqrt(Math.max(0, ko * ko - d * d / 4)), px = 25 - 8 * dl, py = 24 + 5 * dl, nx = -dy / d, ny = dx / d, st = Math.min(1, Math.max(-1, (nx * z + ny * .9) * 2.4)), e = [s[0] + dx / 2 + nx * q * st, s[1] + dy / 2 + ny * q * st]; /* łokieć przechodzi na drugą stronę płynnie */
    const rys = (gr, k) => { c.beginPath(); c.moveTo(s[0], s[1]); c.quadraticCurveTo(e[0], e[1], h[0], h[1]); c.lineWidth = gr; c.strokeStyle = k; c.stroke(); };
    rys(46, INK); R.ell(c, h[0], h[1], px, py, F[1], 5); rys(36, F[0]); R.ell(c, h[0], h[1], px, py, F[1], 5);
    if (dl > .5) { R.lin(c, [[h[0] - z * 1, h[1] - py + 9], [h[0] - z * 1, h[1] - py + 17]], 4); return h; } /* dłoń bokiem: klaśnięcie */
    const a = Math.atan2(h[1] - e[1], h[0] - e[0]) + nad; [-.55, 0, .55].forEach(o => R.lin(c, [[h[0] + Math.cos(a + o) * 11, h[1] + Math.sin(a + o) * 11], [h[0] + Math.cos(a + o) * 20, h[1] + Math.sin(a + o) * 20]], 4)); return h;
  };
  const oko = (c, x, y, m) => {
    if (m === 'happy') { c.beginPath(); c.arc(x, y + 5, 11, Math.PI * 1.08, Math.PI * 1.92); c.lineWidth = 6.5; c.strokeStyle = INK; c.stroke(); }
    else if (m === 'sleep') { c.beginPath(); c.arc(x, y - 4, 11, Math.PI * .1, Math.PI * .9); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); }
    else if (m === 'effort') { const z = x < 0 ? 1 : -1; R.lin(c, [[x - 9 * z, y - 8], [x + 8 * z, y], [x - 9 * z, y + 8]], 6); }
    else { R.ell(c, x, y, m === 'wow' ? 13 : 11, m === 'wow' ? 15 : 13.5, INK, 0); R.ell(c, x + 3.5, y - 5, 4.2, 4.8, '#fff', 0); }
  };
  /* te nakrycia mają otwory i same rysują uszy, więc głowa jest wtedy bez uszu */
  const OTW = KH.OTWORY = /^(slomka|wianek|daszek|zimowa|czarodziej)$/;
  const glowa = KH.glowa = (c, m, F, pas = '#17a79b', czapka = '') => { /* środek głowy w (0, 0) */
    if (!OTW.test(czapka)) [-1, 1].forEach(z => R.at(c, z * 60, -58, z, 0, () => { R.p(c, 'M-14 12C-18-8-6-22 8-21S26-4 16 16z', F[1]); R.p(c, 'M-4 6C-7-6 0-13 7-12S14-2 9 9z', F[2], 0); }));
    R.p(c, 'M-86 6C-90-38-66-66-34-69C-12-71 12-71 34-69C66-66 90-38 86 6C86 44 66 66 38 69C14 72-14 72-38 69C-66 66-86 44-86 6z', F[0]);
    R.p(c, 'M-56 22C-56 0-34-8 0-8S56 0 56 22L58 40C58 58 40 66 0 66S-58 58-58 40z', F[2], 0);
    [-1, 1].forEach(z => { R.ell(c, z * 72, 22, 10, 8, 'rgba(255,110,130,.55)', 0); R.at(c, z * 13, 7, z, 0, () => R.p(c, 'M-6-5C2-9 11-5 10 1C6 6-3 5-6-5z', INK, 0)); oko(c, z * 47, -15, m); });
    /* sportowa opaska, a na niej pomarańcza */
    if (pas === 'tecza') { pas = c.createLinearGradient(-80, 0, 80, 0); ['#ff5a61', '#ff9a2e', '#ffd84a', '#58c05a', '#3f93f0', '#9a62e0'].forEach((k, i) => { pas.addColorStop(i / 6, k); pas.addColorStop((i + 1) / 6, k); }); }
    if (pas) { R.p(c, 'M-73-46C-46-62 46-62 73-46L80-25C48-43-48-43-80-25z', pas, 5); R.p(c, 'M-74-35C-46-52 46-52 74-35', null, 4, 'rgba(255,255,255,.75)'); }
    /* ząbki wystają spod wargi, więc przy uśmiechu rysujemy je przed linią pyszczka */
    const zeby = y => { R.rr(c, -10, y, 20, 13, 3, '#fff', 3); R.lin(c, [[0, y + 1], [0, y + 12]], 2.5); }; if (m === 'smile' || m === 'sleep') zeby(32);
    if (m === 'happy' || m === 'wow') { R.p(c, 'M-29 26C-14 31 14 31 29 26C28 50 13 58 0 58S-28 50-29 26z', '#7c2740', 4.5); R.p(c, 'M-17 48C-8 41 8 41 17 48C10 56-10 56-17 48z', '#ff8b96', 0); zeby(30); } else R.p(c, m === 'effort' ? 'M-24 34C-12 26 12 26 24 34' : 'M-30 25C-18 38-4 36 0 27C4 36 18 38 30 25', null, 5);
  };
  /* nakrycia głowy – każdy może ubrać swoją kapibarę */
  KH.stroj = { futro: 0, czapka: 'mandarynka' }; KH.FUTRO = FUTRO; KH.CZAPKI = { mandarynka: 'pomarańcza|orange', lisc: 'listek|leaf', korona: 'korona|crown', urodziny: 'czapeczka|party hat', kokarda: 'kokarda|bow', slomka: 'kapelusz|straw hat', nic: 'nic|nothing' };
  /* otwory w nakryciu głowy, a w nich uszy: ucho widać tylko nad przednim brzegiem otworu (x, y – środek otworu, a × b – jego wielkość) */
  KH.uszy = (c, F, x, y, a, b, kol) => [-1, 1].forEach(z => { if (kol) R.ell(c, z * x, y, a, b, kol, 4); c.save(); c.beginPath(); c.rect(z * x - 45, y - 70, 90, 70); c.ellipse(z * x, y, a - 2, b - 2, 0, 0, Math.PI * 2); c.clip(); c.translate(z * (x - 4), y - 6); c.scale(z * .92, .92); R.p(c, 'M-14 12C-18-8-6-22 8-21S26-4 16 16z', F[1]); R.p(c, 'M-4 6C-7-6 0-13 7-12S14-2 9 9z', F[2], 0); c.restore(); });
  const czapka = KH.czapka = (c, n, F = FUTRO[KH.stroj.futro]) => { if (!n || n === 'nic') return; c.save(); c.translate(0, -63);
    if (n === 'mandarynka') { R.ell(c, 0, -20, 26, 24, '#ff9a2e'); R.p(c, 'M-15-28C-11-35-4-37 2-37', null, 5, '#ffd38a'); R.p(c, 'M0-42C4-56 18-58 25-52C20-42 9-39 0-42z', '#4fb04c', 4); }
    else if (n === 'lisc') R.p(c, 'M-4 2C-46-6-52-44-22-62C-6-52 2-44 6-30C14-46 30-54 48-50C54-22 32 2-4 2zM-4 0L-18-40M0-2L34-34', '#58b84f');
    else if (n === 'korona') { R.p(c, 'M-40 2L-48-46L-22-24L0-58L22-24L48-46L40 2C14 8-14 8-40 2z', '#ffcf3a'); [-24, 0, 24].forEach((x, i) => R.ell(c, x, -8, 5, 5, ['#ff5a61', '#35c4b5', '#ff5a61'][i], 3)); }
    else if (n === 'urodziny') { R.p(c, 'M-32 4L0-82L32 4C10 10-10 10-32 4z', '#ff7fb0'); R.p(c, 'M-22-22L18-34M-28-4L26-14', null, 7, '#fff3b0'); R.p(c, 'M-32 4L0-82L32 4C10 10-10 10-32 4z', null); R.ell(c, 0, -84, 13, 13, '#ffcf3a', 4); }
    else if (n === 'kokarda') { R.p(c, 'M0-14C-26-48-56-42-52-14C-50 12-24 10 0-14z', '#ff5a7d'); R.p(c, 'M0-14C26-48 56-42 52-14C50 12 24 10 0-14z', '#ff5a7d'); R.ell(c, 0, -14, 13, 14, '#ff9db3', 4.5); }
    else if (n === 'slomka') { R.ell(c, 0, 2, 108, 19, '#f3cf6b');
      KH.uszy(c, F, 74, 1, 22, 9, '#8a6424'); R.p(c, 'M-50 0C-50-60 50-60 50 0C20 8-20 8-50 0z', '#f9df8f'); R.p(c, 'M-50-12C-20-4 20-4 50-12L50 1C20 9-20 9-50 1z', '#ff6b57', 4); }
    else if (KH.czapki2 && KH.czapki2[n]) KH.czapki2[n](c, F);
    c.restore(); };
  KH.biodra = (P, sit) => (sit ? -66 : -70 + 44 * P.k) - P.y;
  KH.kapi = (c, x, y, s, P, o = {}) => {
    const swiat = c.getTransform ? c.getTransform() : null;
    const F = FUTRO[o.futro == null ? KH.stroj.futro : o.futro], sq = 1 - .2 * P.skul, sit = o.sit; c.save(); c.translate(x + P.x * s * (sit ? .5 : 1), y); c.scale(s, s); c.lineJoin = c.lineCap = 'round';
    const by = KH.biodra(P, sit), L = [];
    if (o.cien !== false) R.ell(c, 0, 4, 96 - P.y * .5, 13, 'rgba(20,10,40,.22)', 0);
    if (sit && o.pien !== false) { R.p(c, 'M-108-22L-100 6M108-22L100 6', null, 26); R.p(c, 'M-108-22L-101 2M108-22L101 2', null, 15, '#7d5231'); R.rr(c, -142, -62, 284, 46, 22, '#a87547'); R.p(c, 'M-104-46H-92M90-34H112M-122-30H-98', null, 4); R.ell(c, 128, -39, 14, 22, '#e3bd85', 4.5); R.ell(c, 128, -39, 5, 9, null, 3); }
    /* uniesiona noga wychodzi przed brzuszek */
    const nogi = przod => [-1, 1].forEach((z, i) => { const up = P.n[i], pr = !sit && up > 12; if (przod != null && pr !== przod) return; const hy = by + (sit ? 4 : pr ? 22 - 20 * kl((up - 12) / 40) : 0), hx = z * (sit ? 44 : 36), fx = z * (sit ? 52 : 42), fy = -13 - up - (P.y > 0 ? P.y : 0), kx = z * (sit ? 66 : 46 + up * .34), ky = sit ? -76 : (by + fy) / 2 - up * .1; [[48, INK], [38, F[1]]].forEach(([w, k]) => { c.beginPath(); c.moveTo(hx, hy); c.quadraticCurveTo(kx, ky, fx, fy - 1); c.lineWidth = w; c.lineCap = pr ? 'round' : 'butt'; c.strokeStyle = k; c.stroke(); c.lineCap = 'round'; }); R.at(c, fx, fy, z, up * .006, () => { R.p(c, 'M-26 2C-26-15-10-19 6-18C26-17 38-7 37 5C36 14 26 15 8 15C-14 15-26 14-26 2z', F[1]); R.lin(c, [[14, 13], [16, 4]], 4); R.lin(c, [[26, 12], [27, 3]], 4); }); });
    if (!sit) nogi(false);
    c.save(); c.translate(0, by); c.rotate(P.lean * Math.PI / 180);
    const w = 1 + .07 * P.puff; c.save(); c.scale(w, sq);
    R.p(c, 'M-80-24C-84-78-74-146-44-156C-20-164 20-164 44-156C74-146 84-78 80-24C78 10 50 26 0 26S-78 10-80-24z', F[0]); R.ell(c, 0, -46, 53, 58, F[2], 0); c.restore();
    { c.save(); c.rotate(-P.lean * Math.PI / 180); c.translate(0, -by); nogi(sit ? null : true); c.restore(); }
    c.save(); c.translate(P.lean * .8, -204 + 66 * P.skul + (P.m === 'effort' ? 3 : 0)); c.rotate(P.lean * .9 * Math.PI / 180); { const moj = o.futro == null && !o.goly && KH.pas; if (moj) KH.naszyi(c, KH.stroj); glowa(c, P.m, F, moj ? KH.pas() : undefined, o.goly ? '' : o.czapka || KH.stroj.czapka); if (moj) KH.doloz(c, KH.stroj); } if (!o.goly) czapka(c, o.czapka || KH.stroj.czapka, F); c.restore();
    if (o.srodek) { c.save(); if (swiat) c.setTransform(swiat); o.srodek(); c.restore(); } /* rzecz trzymana: przed ciałem, za łapkami */
    [-1, 1].forEach((z, i) => L.push(lapa(c, [z * 62, -122 * sq], P.r[i], z, F, P.dlon, P.nad[i])));
    c.restore(); c.restore(); const a = P.lean * Math.PI / 180, pt = h => [x + s * (h[0] * Math.cos(a) - h[1] * Math.sin(a)), y + s * (by + h[0] * Math.sin(a) + h[1] * Math.cos(a))]; return L.map(pt);
  };
  /* maluch: sama głowa i brzuszek, do siedzenia na drążku */
  KH.maluch = (c, x, y, s, m, f = 1) => R.at(c, x, y, s, 0, () => { c.lineJoin = c.lineCap = 'round'; const F = FUTRO[f % 4]; R.p(c, 'M-58 0C-66-60-40-92 0-92S66-60 58 0z', F[0]); R.ell(c, 0, -26, 34, 28, F[2], 0); [-1, 1].forEach(z => R.ell(c, z * 40, 2, 24, 14, F[1], 5)); c.save(); c.translate(0, -126); glowa(c, m, F); czapka(c, 'mandarynka'); c.restore(); });
})(typeof window !== 'undefined' ? window : globalThis);
