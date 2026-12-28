// Generador de sesiones: funciones puras, sin acceso a la pantalla.
const NIVELES = {
  suave: { n: 'Suave', trabajo: 35, descanso: 60, series: 2 },
  medio: { n: 'Medio', trabajo: 40, descanso: 50, series: 3 },
  intenso: { n: 'Intenso', trabajo: 45, descanso: 40, series: 3 },
};
const OBJETIVOS = {
  mixto: { n: 'Mixto', cardio: 0.35, grupos: ['pierna', 'empuje', 'tiron', 'core', 'brazo'] },
  fuerza: { n: 'Fuerza', cardio: 0.15, grupos: ['empuje', 'tiron', 'pierna', 'brazo', 'core'] },
  cardio: { n: 'Cardio', cardio: 0.7, grupos: ['pierna', 'core', 'tiron', 'empuje'] },
  espalda: { n: 'Cuidar la espalda', cardio: 0.35, grupos: ['core', 'pierna', 'tiron'] },
};
// El remo va por tramos con pausas de pie, para no cargar la zona lumbar, y con un tope por sesión.
const REMO = [
  { tramo: 120, pausa: 40 },
  { tramo: 240, pausa: 60 },
  { tramo: 180, pausa: 45, ritmos: true },
];
const REMO_MAX = 900, ELIPTICA_MIN = 300;
const TIEMPOS = { prep: 25, pilates: 50, cambio: 10 };

// Tiempos de la dificultad elegida, con los cambios hechos a mano en Ajustes.
const tiemposDe = (nivel, cfg) => ({ ...TIEMPOS, ...NIVELES[nivel], ...cfg.tiempos });

const enBloque = (e, bloque) => e.b === bloque || e.tambien === bloque;

function disponibles(cfg) {
  return EJERCICIOS.filter(e =>
    e.m.every(m => cfg.material[m]) &&
    !cfg.excluidos.includes(e.id) &&
    (!e.consultar || cfg.permitidos.includes(e.id)) &&
    !(e.flex && cfg.evitarFlexion) &&
    (e.kg === undefined || cfg.pesas.length > 0));
}

// Peso guardado, o el inicial, ajustado a las mancuernas que hay.
function pesoPara(e, cfg) {
  if (e.kg === undefined) return null;
  const quiere = cfg.kg[e.id] ?? e.kg;
  const caben = cfg.pesas.filter(p => p <= quiere);
  return caben.length ? Math.max(...caben) : Math.min(...cfg.pesas);
}

function costeEjercicio(nivel) {
  return nivel.prep + nivel.series * nivel.trabajo + (nivel.series - 1) * nivel.descanso;
}

// Cardio de "total" segundos con una máquina. Si el remo pasa de su tope, sigue la elíptica.
function bloquesCardio(id, total, { nivel, objetivo }, cfg, azar = Math.random) {
  const prep = tiemposDe(nivel, cfg).prep, animado = objetivo !== 'espalda' && nivel !== 'suave';
  const base = { bloque: 'cardio', prep };
  if (id !== 'remo-maquina') {
    const t = Math.floor((total - prep) / 60) * 60;
    return [{ ...base, id, series: 1, trabajo: t, descanso: 0, intervalos: animado && t >= 480 }];
  }
  let t = total - prep, despues = [];
  if (t > REMO_MAX) {
    const otra = disponibles(cfg).find(e => e.b === 'cardio' && e.id !== id);
    if (otra) {
      despues = bloquesCardio(otra.id, Math.max(ELIPTICA_MIN + prep, t - REMO_MAX), { nivel, objetivo }, cfg);
      t -= duracion(despues);
    }
    t = Math.min(t, REMO_MAX);
  }
  const { tramo, pausa, ritmos } = REMO[Math.floor(azar() * REMO.length)];
  const series = Math.ceil((t + pausa) / (tramo + pausa));
  const trabajo = Math.floor((t - (series - 1) * pausa) / series / 10) * 10;
  return [{ ...base, id, series, trabajo, descanso: pausa, ritmos: !!ritmos && animado && series > 2 }, ...despues];
}

// Cambia el cardio de la sesión por el de la otra máquina, con la misma duración.
function cambiarCardio(bloques, opciones, cfg, azar = Math.random) {
  const cardio = bloques.filter(b => b.bloque === 'cardio'), maquinas = disponibles(cfg).filter(e => e.b === 'cardio');
  const otra = maquinas.find(e => e.id !== cardio[0].id);
  if (!otra) return null;
  const i = bloques.indexOf(cardio[0]);
  return [...bloques.slice(0, i), ...bloquesCardio(otra.id, duracion(cardio), opciones, cfg, azar), ...bloques.slice(i + cardio.length)];
}

// Lista de bloques: { id, bloque, series, trabajo, descanso, prep, intervalos }
function generarSesion({ minutos, objetivo, nivel }, cfg, historial = [], azar = Math.random) {
  const niv = tiemposDe(nivel, cfg), obj = OBJETIVOS[objetivo], pool = disponibles(cfg);
  // Primero lo que hace más tiempo que no se hace; el azar deshace empates.
  const recientes = historial.slice(0, 4).map(s => s.ejercicios);
  const antiguedad = (id, bloque) => { const i = recientes.findIndex(l => l.some(x => x.id === id && (!bloque || !x.bloque || x.bloque === bloque))); return i < 0 ? 99 : i; };
  const porAntiguedad = (lista, bloque) => lista.map(e => ({ e, k: antiguedad(e.id, bloque) + azar() })).sort((a, b) => b.k - a.k).map(x => x.e);

  // Elige "tope" ejercicios: los fijos, "cupo" de los preferidos y el resto de los demás.
  const elegir = (lista, tope, fijo, prefiere, cupo) => {
    const fijos = lista.filter(fijo), cola = porAntiguedad(lista.filter(e => !fijo(e)));
    const si = cola.filter(prefiere), no = cola.filter(e => !prefiere(e));
    const base = [...fijos, ...si.slice(0, cupo)], resto = [...no, ...si.slice(cupo)];
    return [...base, ...resto.slice(0, Math.max(0, tope - base.length))].sort((a, b) => EJERCICIOS.indexOf(a) - EJERCICIOS.indexOf(b));
  };
  const pilates = (lista, bloque) => lista.map(e => ({ id: e.id, bloque, series: 1, trabajo: niv.pilates, descanso: 0, prep: niv.cambio }));
  // Uno de cada tipo sale siempre de los favoritos, por turnos; el resto varía.
  const suelo = pool.filter(e => e.b === 'inicio');
  const turno = ['activar', 'movilidad'].map(g => porAntiguedad(suelo.filter(e => e.favorito && e.g === g), 'inicio')[0]?.id);
  const inicio = pilates(elegir(suelo, 6, e => e.id === 'respiracion' || turno.includes(e.id), e => e.g === 'activar', 1), 'inicio');
  const conRulo = e => e.m.includes('rulo'), topeFinal = minutos <= 20 ? 4 : 6;
  const paraFinal = elegir(pool.filter(e => enBloque(e, 'final') && !inicio.some(b => b.id === e.id)), topeFinal, e => e.id === 'rulo-respirar', conRulo, topeFinal === 4 ? 2 : 3);
  const final = pilates([...paraFinal.filter(conRulo), ...paraFinal.filter(e => !conRulo(e))], 'final');
  let resto = minutos * 60 - duracion(inicio) - duracion(final);

  // Las máquinas se alternan: toca la que lleva más sesiones sin usarse. Para cuidar la espalda, sin remo.
  const maquinas = pool.filter(e => e.b === 'cardio' && !(objetivo === 'espalda' && e.id === 'remo-maquina'));
  const usadas = maquinas.map(e => antiguedad(e.id));
  const maquina = usadas.every(k => k === 99) ? maquinas[Math.floor(azar() * maquinas.length)] : maquinas[usadas.indexOf(Math.max(...usadas))];
  let tCardio = maquina ? Math.round(resto * obj.cardio / 60) * 60 : 0;
  if (maquinas.length === 1 && maquina.id === 'remo-maquina') tCardio = Math.min(tCardio, REMO_MAX + niv.prep);
  if (tCardio < 180) tCardio = 0;

  const colas = {};
  for (const g of obj.grupos) {
    colas[g] = porAntiguedad(pool.filter(e => e.b === 'principal' && e.g === g));
  }
  const coste = costeEjercicio(niv);
  const cuantos = Math.floor((resto - tCardio) / coste);
  const principal = [];
  for (let vuelta = 0; principal.length < cuantos && obj.grupos.some(g => colas[g].length); vuelta++) {
    const e = colas[obj.grupos[vuelta % obj.grupos.length]].shift();
    if (e) principal.push({ id: e.id, bloque: 'principal', series: niv.series, trabajo: niv.trabajo, descanso: niv.descanso, prep: niv.prep });
  }
  resto -= duracion(principal);
  const cardio = maquina && resto >= 180 ? bloquesCardio(maquina.id, resto, { nivel, objetivo }, cfg, azar) : [];
  return [...inicio, ...cardio, ...principal, ...final];
}

// Convierte los bloques en pasos con cronómetro.
function pasosDe(bloques) {
  const pasos = [];
  bloques.forEach((b, i) => {
    pasos.push({ tipo: 'prep', b: i, dur: b.prep, serie: 1 });
    if (b.intervalos) {
      const minutos = b.trabajo / 60;
      for (let k = 0; k < minutos; k++) {
        const suave = k < 3 || k >= minutos - 2 || k % 2 === 0;
        pasos.push({ tipo: 'trabajo', b: i, dur: 60, serie: 1, ritmo: suave ? 'Ritmo suave' : 'Ritmo alegre' });
      }
      return;
    }
    for (let s = 1; s <= b.series; s++) {
      if (b.ritmos && s > 1 && s < b.series) {
        const suave = Math.floor(b.trabajo / 20) * 10; // cada tramo empieza suave y acaba alegre
        pasos.push({ tipo: 'trabajo', b: i, dur: suave, serie: s, ritmo: 'Ritmo suave' }, { tipo: 'trabajo', b: i, dur: b.trabajo - suave, serie: s, ritmo: 'Ritmo alegre' });
      } else pasos.push({ tipo: 'trabajo', b: i, dur: b.trabajo, serie: s, ...(b.ritmos && { ritmo: 'Ritmo suave' }) });
      if (s < b.series) pasos.push({ tipo: 'descanso', b: i, dur: b.descanso, serie: s + 1 });
    }
  });
  return pasos;
}

function duracion(bloques) { return pasosDe(bloques).reduce((t, p) => t + p.dur, 0); }

// Otro ejercicio del mismo bloque que no esté ya en la sesión; en fuerza, mejor del mismo grupo.
function alternativa(id, bloques, cfg, azar = Math.random) {
  const e = EJERCICIOS.find(x => x.id === id), usados = bloques.map(b => b.id);
  const bloque = bloques.find(b => b.id === id)?.bloque ?? e.b;
  const libres = disponibles(cfg).filter(x => x.id !== id && enBloque(x, bloque) && !usados.includes(x.id));
  const mismos = bloque === 'principal' ? libres.filter(x => x.g === e.g) : libres;
  const lista = mismos.length ? mismos : libres;
  return lista.length ? lista[Math.floor(azar() * lista.length)] : null;
}

if (typeof module !== 'undefined') module.exports = { generarSesion, duracion, pasosDe, disponibles, pesoPara, alternativa, bloquesCardio, cambiarCardio };
