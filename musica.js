// Música compuesta por la propia app: no usa canciones ni necesita conexión.
// "fuerte": electrónica de gimnasio para fuerza y cardio. "calma": ambiente para pilates.
const Musica = (() => {
  const FREC = 32000;
  const ESCALA = [0, 2, 3, 5, 7, 8, 10]; // menor natural
  const ACORDES = [[0, 5, 2, 6], [0, 3, 5, 6], [0, 6, 5, 6], [5, 6, 0, 0], [0, 2, 5, 3]];
  const GOLPES = [[0, 3, 6, 10, 13], [0, 3, 6, 9, 12, 14], [2, 6, 10, 14], [0, 4, 7, 10, 12]];
  const una = l => l[Math.floor(Math.random() * l.length)];
  const hz = midi => 440 * 2 ** ((midi - 69) / 12);
  const grado = (raiz, g) => raiz + 12 * Math.floor(g / 7) + ESCALA[((g % 7) + 7) % 7];

  function taller(compases, bpm) {
    const pulso = 60 / bpm, ctx = new OfflineAudioContext(2, Math.ceil(compases * 4 * pulso * FREC), FREC);
    const mezcla = ctx.createGain(); mezcla.connect(ctx.destination);
    const ruido = ctx.createBuffer(1, FREC, FREC), d = ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const filtro = (tipo, f, a) => { const n = ctx.createBiquadFilter(); n.type = tipo; n.frequency.value = f; n.connect(a); return n; };
    const nivel = (v, a) => { const n = ctx.createGain(); n.gain.value = v; n.connect(a); return n; };
    const nota = (tipo, f, t, dur, vol, a, desafino = 0, ataque = 0.005) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = tipo; o.frequency.value = f; o.detune.value = desafino;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + ataque); g.gain.linearRampToValueAtTime(0, t + dur);
      o.connect(g).connect(a); o.start(t); o.stop(t + dur);
    };
    const soplo = (t, dur, vol, a) => {
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = ruido; s.loop = true;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      s.connect(g).connect(a); s.start(t, Math.random() * 0.5); s.stop(t + dur);
    };
    return { ctx, pulso, mezcla, ruido, filtro, nivel, nota, soplo };
  }

  // Une los tramos, iguala el volumen y redondea los picos.
  function unir(tramos, segundos, fuerza) {
    const largo = Math.round(segundos * FREC), pista = new AudioBuffer({ numberOfChannels: 2, length: Math.floor(largo * tramos.length), sampleRate: FREC });
    for (let c = 0; c < 2; c++) {
      const d = pista.getChannelData(c);
      tramos.forEach((t, i) => d.set(t.getChannelData(c).subarray(0, largo), i * largo));
      let suma = 0;
      for (let i = 0; i < d.length; i++) suma += d[i] * d[i];
      const g = fuerza / Math.sqrt(suma / d.length || 1);
      for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * g);
    }
    return pista;
  }

  // Se compone de dos en dos compases: hacerlo de una vez es muchísimo más lento.
  async function fuerte() {
    const bpm = 122 + Math.floor(Math.random() * 11);
    const raiz = 45 + Math.floor(Math.random() * 7), prog = una(ACORDES), ritmo = una(GOLPES), bajoRodado = Math.random() < 0.5;
    const melodia = Array.from({ length: 16 }, () => Math.random() < 0.62 ? una([0, 2, 4, 7, 9, 11]) : null);
    const tramos = [];
    for (let i = 0; i < 32; i += 2) tramos.push(await tramo(i));
    return unir(tramos, 8 * 60 / bpm, 0.2);

    function tramo(desde) {
    const k = taller(2, bpm), { ctx, pulso, mezcla } = k, semi = pulso / 4;
    const bombeo = k.nivel(1, mezcla); // el bombo hace "respirar" al resto
    const bajo = k.filtro('lowpass', 420, k.nivel(0.5, bombeo)), sinte = k.filtro('lowpass', 900, k.nivel(0.16, bombeo));
    const lider = k.filtro('lowpass', 2600, k.nivel(0.1, bombeo));
    const platos = k.filtro('highpass', 8000, k.nivel(0.22, mezcla)), palmas = k.filtro('bandpass', 1700, k.nivel(0.7, mezcla));
    for (let c = desde; c < desde + 2; c++) {
      const t0 = (c - desde) * 4 * pulso, pausa = c >= 16 && c < 20, g = prog[Math.floor(c / 2) % 4];
      const hayBombo = !pausa, haySinte = c >= 4, hayLider = (c >= 8 && c < 16) || c >= 20;
      sinte.frequency.setValueAtTime(pausa ? 500 + (c - 16) * 700 : c < 8 ? 700 + c * 180 : 2400, t0);
      for (let p = 0; p < 4; p++) {
        const t = t0 + p * pulso;
        if (hayBombo && !(c % 16 === 15 && p === 3)) {
          const o = ctx.createOscillator(), v = ctx.createGain();
          o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.11);
          v.gain.setValueAtTime(0.95, t); v.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
          o.connect(v).connect(mezcla); o.start(t); o.stop(t + 0.33);
          bombeo.gain.setValueAtTime(0.3, t); bombeo.gain.linearRampToValueAtTime(1, t + pulso * 0.6);
        }
        if (hayBombo && p % 2) k.soplo(t, 0.16, 0.8, palmas);
        if (!pausa) k.soplo(t + pulso / 2, 0.11, 0.9, platos);
      }
      for (let s = 0; s < 16; s++) {
        const t = t0 + s * semi;
        if (!pausa && c >= 8) k.soplo(t, 0.035, s % 2 ? 0.25 : 0.4, platos);
        if (!pausa && (bajoRodado ? s % 4 : s % 4 === 2)) k.nota('sawtooth', hz(grado(raiz - 12, g)), t, semi * (bajoRodado ? 0.9 : 1.7), 0.8, bajo);
        if (haySinte && ritmo.includes(s)) for (const n of [0, 2, 4]) for (const des of [-9, 9]) k.nota('sawtooth', hz(grado(raiz + 12, g + n)), t, semi * 1.6, 0.4, sinte, des);
        const m = melodia[s];
        if (hayLider && m !== null) k.nota('square', hz(grado(raiz + 24, c % 4 === 3 ? m + 1 : m)), t, semi * 1.2, 0.5, lider);
      }
      if (c === 18) { // subida antes de que vuelva el ritmo
        const s = ctx.createBufferSource(), v = ctx.createGain(), f = k.filtro('bandpass', 500, mezcla), fin = t0 + 8 * pulso;
        s.buffer = k.ruido; s.loop = true; f.frequency.setValueAtTime(500, t0); f.frequency.exponentialRampToValueAtTime(7000, fin);
        v.gain.setValueAtTime(0.001, t0); v.gain.linearRampToValueAtTime(0.3, fin);
        s.connect(v).connect(f); s.start(t0); s.stop(fin);
      }
    }
    return ctx.startRendering();
    }
  }

  async function calma() {
    const k = taller(16, 64 + Math.floor(Math.random() * 9)), { pulso, mezcla } = k;
    const raiz = 50 + Math.floor(Math.random() * 6), prog = una(ACORDES);
    const fondo = k.filtro('lowpass', 750, k.nivel(0.3, mezcla)), campana = k.filtro('lowpass', 2200, k.nivel(0.22, mezcla));
    for (let c = 0; c < 16; c += 2) {
      const t0 = c * 4 * pulso, g = prog[(c / 2) % 4];
      for (const n of [-7, 0, 2, 4, 8]) for (const des of [-6, 6]) k.nota('triangle', hz(grado(raiz, g + n)), t0, 8 * pulso, 0.35, fondo, des, 3 * pulso);
      for (let s = 0; s < 16; s++) if (Math.random() < 0.3) k.nota('sine', hz(grado(raiz + 12, g + una([0, 2, 4, 7]))), t0 + s * pulso / 2, Math.min(2.4, (16 - s) * pulso / 2), 0.5, campana, 0, 0.02);
    }
    return unir([await k.ctx.startRendering()], 64 * pulso, 0.14);
  }

  const componer = modo => (modo === 'calma' ? calma : fuerte)();
  let ctx, salida, turno = 0, modoActual = null, bus = null, volumen = 0.5, voz = false, baja = false;
  const listas = {};
  const ajustar = () => { if (salida) salida.gain.setTargetAtTime(volumen * 0.7 * (voz ? 0.25 : 1) * (baja ? 0.6 : 1), ctx.currentTime, 0.12); };

  function callar() {
    turno++; modoActual = null;
    if (!bus) return;
    const viejo = bus; bus = null;
    viejo.g.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
    viejo.fuentes.forEach(f => f.stop(ctx.currentTime + 2));
  }

  async function poner(modo) {
    if (!ctx || modo === modoActual) return;
    callar();
    const mio = turno; modoActual = modo;
    let hasta = 0;
    while (turno === mio) {
      const pista = await (listas[modo] ??= componer(modo));
      if (turno !== mio) return;
      if (!bus) { bus = { g: ctx.createGain(), fuentes: [] }; bus.g.connect(salida); }
      for (let vez = 0; vez < 2; vez++) { // cada tema suena dos veces y luego llega otro nuevo
        const f = ctx.createBufferSource(), ini = Math.max(ctx.currentTime + 0.05, hasta);
        f.buffer = pista; f.connect(bus.g); f.start(ini); hasta = ini + pista.duration;
        bus.fuentes = [...bus.fuentes.slice(-3), f];
      }
      listas[modo] = componer(modo);
      while (turno === mio && ctx.currentTime < hasta - 5) await new Promise(r => setTimeout(r, 1000));
    }
  }

  return {
    componer, poner, callar,
    preparar(c) { if (ctx) return; ctx = c; salida = c.createGain(); salida.gain.value = 0; salida.connect(c.destination); ajustar(); },
    volumen(v) { volumen = v; ajustar(); },
    hablando(si) { voz = si; ajustar(); },
    descanso(si) { baja = si; ajustar(); },
    get suena() { return modoActual; },
  };
})();
