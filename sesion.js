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

  const maquina = pool.filter(e => e.b === 'cardio')[0];
  let tCardio = maquina ? Math.round(resto * obj.cardio / 60) * 60 : 0;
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
  const cardio = [];
  if (maquina && resto >= 180) {
    const t = Math.floor((resto - niv.prep) / 60) * 60;
    cardio.push({ id: maquina.id, bloque: 'cardio', series: 1, trabajo: t, descanso: 0, prep: niv.prep, intervalos: objetivo !== 'espalda' && nivel !== 'suave' && t >= 480 });
  }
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
      pasos.push({ tipo: 'trabajo', b: i, dur: b.trabajo, serie: s });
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

if (typeof module !== 'undefined') module.exports = { generarSesion, duracion, pasosDe, disponibles, pesoPara, alternativa };
