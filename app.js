const $ = id => document.getElementById(id);
const ej = id => EJERCICIOS.find(e => e.id === id);
const kgTxt = n => String(n).replace('.', ',') + ' kg';
const reloj = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

// ---------- Datos guardados en el móvil ----------
const leer = (k, def) => { try { return JSON.parse(localStorage.getItem('pesas.' + k)) ?? def; } catch { return def; } };
const guardar = (k, v) => { try { localStorage.setItem('pesas.' + k, JSON.stringify(v)); } catch { /* sin espacio */ } };
const base = {
  material: Object.fromEntries(MATERIAL.map(m => [m.id, m.de])), pesas: PESOS, excluidos: [], permitidos: [],
  evitarFlexion: true, kg: {}, tiempos: {}, voz: true, tipoVoz: 'grabada', motivacion: true, cuenta: true, musica: true, volumen: 50, fuente: 'app',
  clienteSpotify: '', listas: { fuerte: LISTAS.fuerte.map(l => l.id), calma: LISTAS.calma.map(l => l.id) }, propias: { fuerte: [], calma: [] }, minutos: 45, objetivo: 'mixto', nivel: 'medio',
};
const cfg = { ...base, ...leer('cfg', {}) };
let historial = leer('historial', []);
Voz.usar(cfg.tipoVoz);
const guardarCfg = () => guardar('cfg', cfg);

function moverPeso(id, dir) {
  const e = ej(id), lista = cfg.pesas.filter(p => p <= e.max).sort((a, b) => a - b);
  if (!lista.length) return;
  const i = lista.indexOf(pesoPara(e, cfg));
  cfg.kg[id] = lista[Math.min(lista.length - 1, Math.max(0, i + dir))];
  guardarCfg();
}

// ---------- Pantallas ----------
// clave, nombre, mínimo, máximo, paso, unidad
const TIEMPOS_AJUSTE = [
  ['prep', 'Pausa entre ejercicios', 10, 120, 5, ' s'],
  ['descanso', 'Descanso entre series', 15, 180, 5, ' s'],
  ['trabajo', 'Duración de cada serie', 20, 90, 5, ' s'],
  ['series', 'Series por ejercicio', 1, 5, 1, ''],
  ['pilates', 'Duración de cada ejercicio', 30, 120, 10, ' s'],
  ['cambio', 'Pausa entre ejercicios', 5, 60, 5, ' s'],
];
let vista = 'inicio', sesion = null, prueba = null;
const casilla = (k, n, detalle) => `<li><label><input type="checkbox" data-ajuste="${k}" ${cfg[k] ? 'checked' : ''}><span>${n}${detalle ? `<br><span class="nota">${detalle}</span>` : ''}</span></label></li>`;
const miniatura = e => e.v ? `<img src="${VIDEOS}${e.v}.jpg" alt="">` : e.f ? `<img src="${FOTOS}${e.f}-${(e.fr || [0, 1]).at(-1)}.jpg" alt="">` : '<span class="sinfoto"></span>';
const opciones = (campo, pares) => `<div class="opciones">${pares.map(([v, n]) =>
  `<button data-campo="${campo}" data-valor="${v}" aria-pressed="${String(cfg[campo]) === String(v)}">${n}</button>`).join('')}</div>`;

const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const listasDe = modo => [...LISTAS[modo], ...cfg.propias[modo]];
function ajustesSpotify() {
  if (!Spotify.conectado) return `<p class="nota" style="margin-top:12px">Necesitas Spotify Premium. Solo hay que hacerlo una vez (Spotify pide repetir el permiso cada seis meses):</p>
    ${Spotify.sirveAqui() ? `<ol class="pasos">
      <li>Entra en <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noopener">el panel de Spotify</a> con tu cuenta y crea una app llamada «Pesas». Marca «Web API».</li>
      <li>En «Redirect URIs» pon exactamente:<br><code>${esc(Spotify.vuelta())}</code></li>
      <li>Copia el «Client ID» y pégalo aquí. No copies el «Client secret»: no hace falta.</li></ol>
    <div class="campo"><input id="s-cliente" aria-label="Client ID de Spotify" placeholder="Client ID" autocomplete="off" value="${esc(cfg.clienteSpotify)}"><button data-hacer="conectar">Conectar</button></div>`
    : '<p class="nota">Spotify solo se puede conectar con la app ya publicada en internet, no abriéndola desde una carpeta. Mientras tanto sonará la música de la app.</p>'}`;
  const grupo = (modo, titulo) => `<h2>${titulo}</h2><p class="nota">En cada sesión suena una de las marcadas.</p>
    <div class="opciones" style="margin-top:8px">${listasDe(modo).map(l => `<button data-lista="${esc(l.id)}" data-modo="${modo}" aria-pressed="${cfg.listas[modo].includes(l.id)}">${esc(l.n)}</button>`).join('')}</div>
    <div class="campo"><input id="s-${modo}" aria-label="Enlace de otra lista" placeholder="Pega el enlace de otra lista"><button data-anadir="${modo}">Añadir</button></div>`;
  const a = Spotify.altavoz;
  return `<h2>Dónde suena</h2><ul class="lista"><li><div class="txt">${a ? esc(a.n) : 'Este móvil'}<br><span class="nota">${a ? 'Elegido por ti' : 'Automático: nunca en otro aparato de la casa'}</span></div><button data-hacer="altavoz">Cambiar</button></li></ul>` +
    grupo('fuerte', 'Listas para entrenar') + grupo('calma', 'Listas para pilates') +
    '<p class="nota" style="margin-top:14px">El volumen se cambia en Spotify o con los botones del móvil.</p><div class="opciones" style="margin-top:10px"><button data-hacer="desconectar">Desconectar Spotify</button></div>';
}

const VISTAS = {
  inicio: () => `<h1>¿Qué hacemos hoy?</h1>
    <p class="nota">Versión ${VERSION} · Siempre empieza y termina con pilates para la espalda.</p>
    <h2>Tiempo</h2>${opciones('minutos', [20, 30, 45, 60].map(m => [m, m + ' min']))}
    <h2>Objetivo</h2>${opciones('objetivo', Object.entries(OBJETIVOS).map(([k, o]) => [k, o.n]))}
    <h2>Intensidad</h2>${opciones('nivel', Object.entries(NIVELES).map(([k, o]) => [k, o.n]))}
    <button class="fuerte ancho" data-hacer="proponer">Proponer sesión</button>`,

  sesion: () => {
    const nombres = { inicio: 'Pilates para empezar', cardio: 'Cardio', principal: 'Fuerza', final: 'Pilates y estiramientos' };
    let previo = '', html = `<h1>Tu sesión</h1><p class="nota">${Math.round(duracion(sesion) / 60)} minutos</p>
      <button class="fuerte ancho" data-hacer="empezar">Empezar</button><div class="opciones" style="margin-top:12px"><button data-hacer="proponer">Proponer otra</button><button data-ir="inicio">Volver</button></div>`;
    sesion.forEach((b, i) => {
      const e = ej(b.id);
      if (b.bloque !== previo) { html += `${previo ? '</ul>' : ''}<h2>${nombres[b.bloque]}</h2><ul class="lista">`; previo = b.bloque; }
      const kg = pesoPara(e, cfg);
      const det = b.bloque === 'principal' ? `${b.series} series de ${b.trabajo} s${kg ? ', ' + kgTxt(kg) : ''}` : b.trabajo >= 60 ? `${b.trabajo / 60} min${b.intervalos ? ', con cambios de ritmo' : ''}` : `${b.trabajo} s`;
      html += `<li>${miniatura(e)}<div class="txt">${e.n}<div class="nota">${det}</div></div><button data-cambiar="${i}" aria-label="Cambiar ${e.n}">Cambiar</button></li>`;
    });
    return html + '</ul>';
  },

  historial: () => `<h1>Historial</h1>` + (historial.length ? `<ul class="lista">${historial.map(s => {
    const pesos = s.ejercicios.filter(x => x.kg).map(x => `${ej(x.id)?.n ?? x.id} ${kgTxt(x.kg)}`).join(', ');
    return `<li><div class="txt">${new Date(s.fecha).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
      <div class="nota">${OBJETIVOS[s.objetivo]?.n ?? ''}, ${s.minutos} min${s.completa ? '' : ' (sin terminar)'}${pesos ? '. ' + pesos : ''}</div></div></li>`;
  }).join('')}</ul>` : '<p class="nota">Aquí verás tus sesiones y los pesos que has usado.</p>'),

  material: () => `<h1>Mi material</h1><p class="nota">Solo se proponen ejercicios con lo que esté marcado.</p><ul class="lista">${MATERIAL.map(m =>
    `<li><label><input type="checkbox" data-material="${m.id}" ${cfg.material[m.id] ? 'checked' : ''}>${m.n}</label></li>`).join('')}</ul>
    <h2>Parejas de mancuernas</h2><div class="opciones">${PESOS.map(p => `<button data-pesa="${p}" aria-pressed="${cfg.pesas.includes(p)}">${kgTxt(p)}</button>`).join('')}</div>`,

  ajustes: () => {
    const t = tiemposDe(cfg.nivel, cfg);
    const fila = ([k, n, , , , u]) => `<li><div class="txt">${n}</div><div class="paso"><button data-tiempo="${k}" data-dir="-1" aria-label="Menos: ${n}">−</button><b>${t[k]}${u}</b><button data-tiempo="${k}" data-dir="1" aria-label="Más: ${n}">+</button></div></li>`;
    return `<h1>Ajustes</h1><p class="nota">Se aplican a la próxima sesión que propongas.</p>
    <h2>Dificultad</h2>${opciones('nivel', Object.entries(NIVELES).map(([k, o]) => [k, o.n]))}
    <p class="nota" style="margin-top:8px">Al elegir una dificultad se ponen sus tiempos. Después puedes cambiarlos.</p>
    <h2>Fuerza</h2><ul class="lista">${TIEMPOS_AJUSTE.slice(0, 4).map(fila).join('')}</ul>
    <h2>Pilates y estiramientos</h2><ul class="lista">${TIEMPOS_AJUSTE.slice(4).map(fila).join('')}</ul>
    <h2>Voz</h2>${opciones('tipoVoz', [['grabada', 'Grabada (Sharvard)'], ['movil', 'La del móvil (Android)']])}
    <div class="opciones" style="margin-top:10px"><button data-hacer="oirvoz">Escuchar la voz</button></div><ul class="lista">${casilla('voz', 'Indicaciones', 'Qué ejercicio toca, descansos y cambios de lado')}${casilla('motivacion', 'Mensajes motivadores')}${casilla('cuenta', 'Cuenta atrás en los ejercicios duros')}</ul>
    <h2>Música</h2><ul class="lista">${casilla('musica', 'Música de fondo', 'Con ritmo en fuerza y cardio, suave en el pilates')}
      ${cfg.fuente === 'spotify' ? '' : `<li><div class="txt">Volumen</div><div class="paso"><button data-volumen="-10" aria-label="Bajar volumen">−</button><b>${cfg.volumen} %</b><button data-volumen="10" aria-label="Subir volumen">+</button></div></li>`}</ul>
    <div style="height:14px"></div>${opciones('fuente', [['app', 'Música de la app'], ['spotify', 'Spotify']])}
    ${cfg.fuente === 'spotify' ? ajustesSpotify() : `<div class="opciones" style="margin-top:14px"><button data-probar="fuerte" aria-pressed="${prueba === 'fuerte'}">${prueba === 'fuerte' ? 'Parar' : 'Escuchar la de entrenar'}</button><button data-probar="calma" aria-pressed="${prueba === 'calma'}">${prueba === 'calma' ? 'Parar' : 'Escuchar la de pilates'}</button></div>`}
    <p class="nota" style="margin-top:26px">Versión ${VERSION}</p>`;
  },

  espalda: () => {
    const fuera = cfg.excluidos.map(ej).filter(Boolean);
    return `<h1>Mi espalda</h1><p class="nota">Esta app no sustituye a tu médico o fisio. Enséñale los ejercicios. Para si el dolor baja por la pierna; si pierdes fuerza, se te duerme la zona genital o tienes problemas para orinar, ve a urgencias.</p>
    <h2>Estiramientos</h2><ul class="lista"><li><label><input type="checkbox" data-ajuste="evitarFlexion" ${cfg.evitarFlexion ? 'checked' : ''}>Evitar los que redondean la espalda (rodillas al pecho, postura del niño)</label></li></ul>
    <h2>Solo con el visto bueno de tu fisio</h2><ul class="lista">${EJERCICIOS.filter(e => e.consultar).map(e =>
      `<li>${miniatura(e)}<label><input type="checkbox" data-permitir="${e.id}" ${cfg.permitidos.includes(e.id) ? 'checked' : ''}><span>${e.n}<br><span class="nota">${e.consultar}</span></span></label></li>`).join('')}</ul>
    <h2>Ejercicios que te molestan</h2>${fuera.length ? `<ul class="lista">${fuera.map(e => `<li>${miniatura(e)}<div class="txt">${e.n}</div><button data-recuperar="${e.id}">Volver a incluir</button></li>`).join('')}</ul>`
      : '<p class="nota">Ninguno. Si pulsas «Me molesta» durante una sesión, aparecerá aquí.</p>'}`;
  },

  fin: () => {
    const conPeso = sesion.filter(b => ej(b.id).kg !== undefined);
    return `<h1>Sesión terminada</h1><p class="nota">Guardada en el historial.</p>
      ${conPeso.length ? `<h2>Pesos para la próxima vez</h2><p class="nota">Sube solo si completaste todas las series con buena técnica y sin molestias.</p><ul class="lista">${conPeso.map(b =>
        `<li><div class="txt">${ej(b.id).n}</div><div class="paso"><button data-peso="${b.id}" data-dir="-1" aria-label="Menos peso">−</button><b>${kgTxt(pesoPara(ej(b.id), cfg))}</b><button data-peso="${b.id}" data-dir="1" aria-label="Más peso">+</button></div></li>`).join('')}</ul>` : ''}
      <button class="fuerte ancho" data-ir="inicio">Listo</button>`;
  },
};

let hayNueva = false;
function ir(v, arriba = true) {
  if (hayNueva && v === 'inicio') return location.reload();
  if (prueba && v !== 'ajustes') { prueba = null; Musica.callar(); }
  vista = v;
  $('vista').innerHTML = VISTAS[v]();
  document.querySelectorAll('#menu button').forEach(b => {
    const activo = b.dataset.ir === v || (b.dataset.ir === 'inicio' && ['sesion', 'fin'].includes(v));
    activo ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  });
  if (arriba) scrollTo(0, 0);
}
const alternar = (lista, x, si) => si ? [...new Set([...lista, x])] : lista.filter(y => y !== x);

document.addEventListener('click', ev => {
  const b = ev.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.ir) return ir(d.ir);
  if (d.campo) { if (d.campo === 'fuente') { prueba = null; Musica.callar(); } cfg[d.campo] = d.campo === 'minutos' ? +d.valor : d.valor; if (d.campo === 'nivel') cfg.tiempos = {}; if (d.campo === 'tipoVoz') { Voz.callar(); Voz.usar(d.valor); } guardarCfg(); return ir(vista, false); }
  if (d.lista) { cfg.listas[d.modo] = alternar(cfg.listas[d.modo], d.lista, !cfg.listas[d.modo].includes(d.lista)); guardarCfg(); return ir(vista, false); }
  if (d.anadir) {
    const m = d.anadir, id = idDeLista($('s-' + m).value);
    if (!id) return anunciar('Ese enlace no es de una lista de Spotify. En Spotify, usa «Compartir» y «Copiar enlace».');
    if (!listasDe(m).some(l => l.id === id)) cfg.propias[m].push({ id, n: `Mi lista ${cfg.propias[m].length + 1}` });
    cfg.listas[m] = alternar(cfg.listas[m], id, true); guardarCfg(); return ir(vista, false);
  }
  if (d.hacer === 'conectar') {
    const c = $('s-cliente').value.trim();
    if (!/^[0-9a-f]{32}$/i.test(c)) return anunciar('El Client ID son 32 letras y números. Cópialo del panel de Spotify.');
    cfg.clienteSpotify = c; guardarCfg(); return Spotify.conectar(c);
  }
  if (d.hacer === 'altavoz') return elegirAltavoz();
  if (d.hacer === 'desconectar') { Spotify.desconectar(); return ir(vista, false); }
  if (d.volumen) {
    cfg.volumen = Math.min(100, Math.max(10, cfg.volumen + +d.volumen)); guardarCfg();
    Musica.volumen(cfg.volumen / 100); return ir(vista, false);
  }
  if (d.probar) {
    prueba = prueba === d.probar ? null : d.probar;
    abrirAudio(); prueba ? Musica.poner(prueba) : Musica.callar();
    return ir(vista, false);
  }
  if (d.tiempo) {
    const [k, , min, max, paso] = TIEMPOS_AJUSTE.find(x => x[0] === d.tiempo);
    cfg.tiempos = { ...cfg.tiempos, [k]: Math.min(max, Math.max(min, tiemposDe(cfg.nivel, cfg)[k] + paso * d.dir)) };
    guardarCfg(); return ir(vista, false);
  }
  if (d.pesa) { cfg.pesas = alternar(cfg.pesas, +d.pesa, !cfg.pesas.includes(+d.pesa)); guardarCfg(); return ir(vista, false); }
  if (d.peso) { moverPeso(d.peso, +d.dir); return ir(vista, false); }
  if (d.recuperar) { cfg.excluidos = alternar(cfg.excluidos, d.recuperar, false); guardarCfg(); return ir(vista, false); }
  if (d.cambiar) {
    if (sesion[d.cambiar].bloque === 'cardio') {
      const nueva = cambiarCardio(sesion, cfg, cfg);
      if (nueva) { sesion = nueva; ir('sesion', false); } else avisar('No hay otra máquina', 'Marca la elíptica y la máquina de remo en «Material» para poder cambiar.', [['Vale']]);
      return;
    }
    const i = +d.cambiar, otro = alternativa(sesion[i].id, sesion, cfg);
    if (otro) { sesion[i] = { ...sesion[i], id: otro.id }; ir('sesion', false); }
    else avisar('No hay otro parecido', 'Con tu material y tus ajustes no queda otro ejercicio de este tipo.', [['Vale']]);
    return;
  }
  if (d.hacer === 'proponer') {
    sesion = generarSesion(cfg, cfg, historial);
    if (!sesion.length) return avisar('Falta material', 'Marca lo que tienes en «Material» para poder proponerte ejercicios.', [['Vale']]);
    return ir('sesion');
  }
  if (d.hacer === 'oirvoz') { abrirAudio(); Voz.decir([siguienteFrase('fuerza', bolsas), siguienteFrase('calma', bolsas)]); }
  if (d.hacer === 'empezar') comprobarSpotify().then(si => si && empezar());
});
document.addEventListener('change', ev => {
  const d = ev.target.dataset, si = ev.target.checked;
  if (d.material) cfg.material[d.material] = si;
  else if (d.ajuste) cfg[d.ajuste] = si;
  else if (d.permitir) cfg.permitidos = alternar(cfg.permitidos, d.permitir, si);
  else return;
  guardarCfg();
});

let quitarNota;
function anunciar(texto) {
  $('nota').textContent = texto; $('nota').hidden = false;
  clearTimeout(quitarNota); quitarNota = setTimeout(() => { $('nota').hidden = true; }, 8000);
}

function avisar(titulo, texto, botones) {
  $('a-titulo').textContent = titulo; $('a-texto').textContent = texto;
  $('a-botones').replaceChildren(...botones.map(([n, f], i) => {
    const b = document.createElement('button');
    b.textContent = n; if (!i) b.className = 'fuerte';
    b.onclick = () => { $('aviso').close(); f?.(); };
    return b;
  }));
  $('aviso').showModal();
}

// ---------- Sonido, voz y pantalla encendida ----------
let audio, bloqueo;
const bolsas = leer('frases', {});
function abrirAudio() {
  audio ??= new (window.AudioContext || window.webkitAudioContext)();
  audio.resume();
  Musica.preparar(audio); Voz.preparar(Musica.hablando); Musica.volumen(cfg.volumen / 100);
}
function pitido(hz = 880, seg = 0.12) {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
  o.frequency.value = hz; g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + seg);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + seg);
}
const decir = (...textos) => { if (cfg.voz) Voz.decir(textos); };
const FALLOS = {
  red: 'No hay conexión con Spotify', sesion: 'Spotify pide que vuelvas a conectar tu cuenta en Ajustes', dispositivo: 'Spotify se ha cerrado', elegir: 'Hay varios móviles con tu Spotify: elige uno en Ajustes',
  permiso: 'Spotify no lo permite: hace falta Premium', denegado: 'No se dio permiso a Pesas en Spotify', estado: 'La conexión con Spotify no se completó; prueba otra vez',
};
const usaSpotify = () => cfg.musica && cfg.fuente === 'spotify' && Spotify.conectado;
Spotify.alFallar((tipo, sonaba) => {
  // Sin conexión, Spotify puede seguir sonando por su cuenta: no se le pone otra música encima.
  if (E && tipo === 'red' && (sonaba || E.cortado)) {
    if (!E.cortado) anunciar('No hay conexión con Spotify. Lo volveré a intentar en el próximo ejercicio.');
    E.cortado = true; return;
  }
  anunciar(`${FALLOS[tipo] ?? 'Spotify no responde'}. Suena la música de la app.`);
  if (E) { E.sinSpotify = true; if (E.corre) musicaDelPaso(); }
});
async function elegirAltavoz(alAcabar = () => ir(vista, false)) {
  let lista;
  try { lista = await Spotify.dispositivos(); } catch (e) { return anunciar((FALLOS[e.tipo] ?? 'Spotify no responde') + '.'); }
  lista.sort((x, y) => (y.type === 'Smartphone') - (x.type === 'Smartphone')); // los móviles, primero
  const poner = d => () => { Spotify.elegir(d); alAcabar(); };
  avisar('¿Dónde debe sonar?', 'Si no ves tu móvil, abre Spotify en él y vuelve a intentarlo.',
    [...lista.map(d => [d.name, poner(d)]), ['Automático: este móvil', poner(null)], ['Cancelar']]);
}
// Spotify tiene que estar abierto en el móvil para poder darle órdenes.
async function comprobarSpotify() {
  if (!usaSpotify()) return true;
  try { await Spotify.dispositivo(); return true; } catch (e) {
    if (e.tipo === 'elegir') { elegirAltavoz(() => comprobarSpotify().then(si => si && empezar())); return false; }
    if (e.tipo !== 'dispositivo') return true; // al empezar se avisará y sonará la música de la app
    const a = Spotify.altavoz;
    avisar(a ? `No encuentro «${a.n}»` : 'Abre Spotify en este móvil', 'Ábrelo, pon cualquier canción y vuelve aquí. Después pulsa «Empezar» otra vez y la música sonará donde toca.', [
      ['Abrir Spotify', () => open('https://open.spotify.com/playlist/' + (cfg.listas.calma[0] ?? LISTAS.calma[0].id), '_blank', 'noopener')],
      ['Elegir dónde suena', () => elegirAltavoz()],
      ['Usar la música de la app', () => { empezar(); E.sinSpotify = true; Spotify.pausar(); musicaDelPaso(); }],
    ]);
    return false;
  }
}
function musicaDelPaso() {
  const p = E.pasos[E.i], modo = ['cardio', 'principal'].includes(sesion[p.b].bloque) ? 'fuerte' : 'calma';
  if (usaSpotify() && !E.sinSpotify) {
    Musica.callar();
    const marcadas = cfg.listas[modo].length ? cfg.listas[modo] : LISTAS[modo].map(l => l.id);
    E.listas[modo] ??= marcadas[Math.floor(Math.random() * marcadas.length)];
    return Spotify.sonar(E.listas[modo]);
  }
  Spotify.pausar();
  if (!cfg.musica) return Musica.callar();
  Musica.poner(modo);
  Musica.descanso(p.tipo !== 'trabajo');
}
async function despierta() { try { bloqueo = await navigator.wakeLock?.request('screen'); } catch { /* no disponible */ } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && E) despierta(); });

// ---------- Entrenamiento ----------
let E = null; // { pasos, i, queda (ms), fin, corre, hechos }

function empezar() {
  abrirAudio();
  E = { pasos: pasosDe(sesion), i: 0, corre: true, hechos: new Set(), listas: {}, inicio: Date.now(), ultimo: null };
  $('entreno').hidden = false; $('vista').hidden = $('menu').hidden = true;
  document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
  despierta();
  entrar(0);
  E.reloj = setInterval(tic, 200);
}

function entrar(i) {
  E.i = i; E.ultimo = null; E.mitad = false;
  const p = E.pasos[i], b = sesion[p.b], e = ej(b.id), kg = pesoPara(e, cfg);
  E.queda = p.dur * 1000; E.fin = Date.now() + E.queda;
  if (p.tipo === 'prep') decir(i ? MENSAJES.siguiente : MENSAJES.empezamos, conPunto(e.n), kg && KILOS[kg], e.nota && conPunto(e.nota));
  else if (p.tipo === 'descanso') decir(MENSAJES.descansa);
  else decir(p.ritmo ? conPunto(p.ritmo) : MENSAJES.vamos);
  if (p.tipo === 'trabajo') { E.plan = planVoz(p, b, e, E.conFrase); E.conFrase = E.plan.frases.length > 0; } else E.plan = null;
  musicaDelPaso();
  pintar();
}

// Vídeo del cardio: sin sonido, en bucle y empezando cada vez por un sitio distinto.
function paisaje(nombre) {
  const v = Object.assign(document.createElement('video'), { src: `${VIDEOS}${nombre}.mp4`, poster: `${VIDEOS}${nombre}.jpg`, muted: true, loop: true, playsInline: true, preload: 'auto' });
  v.addEventListener('loadedmetadata', () => { v.currentTime = Math.random() * v.duration; }, { once: true });
  return v;
}

function pintar() {
  const p = E.pasos[E.i], b = sesion[p.b], e = ej(b.id), kg = pesoPara(e, cfg);
  $('entreno').className = p.tipo === 'trabajo' ? '' : 'descanso';
  $('e-bloque').textContent = `Ejercicio ${p.b + 1} de ${sesion.length}`;
  $('e-fase').textContent = p.tipo === 'prep' ? 'Prepárate' : p.tipo === 'descanso' ? 'Descanso' : p.ritmo ?? (e.lado ? (E.mitad ? 'Segundo lado' : 'Primer lado') : 'Trabajo');
  $('e-nombre').textContent = e.n;
  $('e-serie').textContent = b.series > 1 ? `Serie ${p.serie} de ${b.series}` : '';
  $('e-peso').hidden = !kg; if (kg) $('e-kg').textContent = kgTxt(kg);
  $('e-trucos').replaceChildren(...e.t.map(t => Object.assign(document.createElement('li'), { textContent: t })));
  if (E.foto !== e.id) {
    E.foto = e.id;
    const imgs = e.f ? (e.fr || [0, 1]).map(n => Object.assign(new Image(), { src: `${FOTOS}${e.f}-${n}.jpg`, alt: '' })) : [];
    const nota = document.createElement('span');
    const conImagen = e.f || e.v;
    nota.textContent = conImagen ? e.nota ?? '' : e.t[0]; if (!conImagen) nota.className = 'solo';
    const marco = Object.assign(document.createElement('div'), { className: 'marco' });
    marco.append(...(e.v ? [paisaje(e.v)] : imgs));
    $('e-foto').replaceChildren(...(conImagen ? [marco] : []), ...(nota.textContent ? [nota] : []));
  }
  $('e-foto').classList.toggle('parada', !E.corre);
  const video = $('e-foto').querySelector('video');
  if (video) E.corre ? video.play().catch(() => {}) : video.pause();
  $('c-musica').textContent = cfg.musica ? 'Quitar música' : 'Poner música';
  $('c-pausa').textContent = E.corre ? 'Pausa' : 'Seguir';
  tiempo();
  encajar();
}

// Reduce el texto lo justo para que nunca llegue a los botones ni aplaste la foto.
function encajar() {
  const d = document.querySelector('.datos'), c = document.querySelector('.centro'), trucos = [...$('e-trucos').children];
  const tope = c.clientHeight * (innerHeight > innerWidth ? 0.62 : 1);
  trucos.forEach(t => { t.hidden = false; });
  let e = 1;
  d.style.setProperty('--e', e);
  while (d.offsetHeight > tope && e > 0.6) d.style.setProperty('--e', e = +(e - 0.05).toFixed(2));
  while (d.offsetHeight > tope && trucos.length > 1) trucos.pop().hidden = true;
}
addEventListener('resize', () => { if (E) encajar(); });

function tiempo() {
  const s = Math.max(0, Math.ceil(E.queda / 1000));
  $('e-tiempo').textContent = reloj(s);
  const total = E.pasos.reduce((t, p) => t + p.dur, 0), falta = s + E.pasos.slice(E.i + 1).reduce((t, p) => t + p.dur, 0);
  $('e-resto').textContent = `Quedan ${Math.ceil(falta / 60)} min`;
  $('e-barra').style.width = (100 * (1 - falta / total)).toFixed(1) + '%';
  return s;
}

function tic() {
  if (!E?.corre) return;
  E.queda = E.fin - Date.now();
  const p = E.pasos[E.i], s = tiempo();
  if (s !== E.ultimo) {
    E.ultimo = s;
    const contar = cfg.cuenta && E.plan?.cuenta;
    if (contar && s > 0 && s <= 10) Voz.decir([NUMEROS[s]], 1.25);
    else if (s > 0 && s <= 3) pitido();
    if (cfg.motivacion && E.plan?.frases.includes(s)) { Voz.decir([siguienteFrase(E.plan.grupo, bolsas)]); guardar('frases', bolsas); }
    if (p.tipo === 'trabajo' && ej(sesion[p.b].id).lado && !E.mitad && s <= p.dur / 2) {
      E.mitad = true; pitido(660, 0.3); decir(MENSAJES.lado); pintar();
    }
  }
  if (E.queda <= 0) {
    pitido(1320, 0.35);
    if (p.tipo === 'trabajo') E.hechos.add(p.b);
    avanzar();
  }
}

function avanzar() { E.i + 1 < E.pasos.length ? entrar(E.i + 1) : terminar(true); }
function pausar(si) {
  if (!E || E.corre === !si) return;
  E.corre = !si;
  if (si) { E.queda = Math.max(0, E.fin - Date.now()); Voz.callar(); audio?.suspend(); Spotify.pausar(); } else { E.fin = Date.now() + E.queda; audio?.resume(); musicaDelPaso(); }
  pintar();
}

function terminar(completa) {
  audio?.resume(); Musica.callar(); Spotify.pausar();
  clearInterval(E.reloj);
  const hechos = [...E.hechos].sort((a, b) => a - b), minutos = Math.max(1, Math.round((Date.now() - E.inicio) / 60000));
  if (hechos.length) {
    historial.unshift({ fecha: Date.now(), objetivo: cfg.objetivo, minutos, completa, ejercicios: hechos.map(i => ({ id: sesion[i].id, bloque: sesion[i].bloque, kg: pesoPara(ej(sesion[i].id), cfg) })) });
    historial = historial.slice(0, 200); guardar('historial', historial);
  }
  E = null;
  bloqueo?.release?.().catch(() => {}); bloqueo = null;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  $('e-foto').replaceChildren(); // suelta el vídeo
  $('entreno').hidden = true; $('vista').hidden = $('menu').hidden = false;
  if (completa) decir(MENSAJES.fin); else Voz.callar();
  ir(completa ? 'fin' : 'inicio');
}

function molesta() {
  pausar(true);
  const n = E.pasos[E.i].b, e = ej(sesion[n].id);
  const quitar = () => {
    const otro = alternativa(e.id, sesion, cfg);
    cfg.excluidos = alternar(cfg.excluidos, e.id, true); guardarCfg();
    E.hechos.delete(n);
    if (otro && sesion[n].bloque === 'cardio') sesion.splice(n, 1, ...bloquesCardio(otro.id, duracion([sesion[n]]), cfg, cfg));
    else if (otro) sesion[n] = { ...sesion[n], id: otro.id };
    else sesion.splice(n, 1);
    if (!otro) E.hechos = new Set([...E.hechos].map(i => i > n ? i - 1 : i));
    E.pasos = pasosDe(sesion); E.corre = true; audio?.resume();
    const i = E.pasos.findIndex(p => p.b === n);
    i < 0 ? terminar(true) : entrar(i);
  };
  avisar('¿Te molesta?', `Quitaré «${e.n}» y no lo volveré a proponer. Si el dolor baja por la pierna, es mejor que pares la sesión.`,
    [['Cambiar ejercicio', quitar], ['Parar la sesión', () => terminar(false)], ['Seguir igual', () => pausar(false)]]);
}

$('c-pausa').onclick = () => pausar(E.corre);
$('c-sig').onclick = () => { E.corre = true; audio?.resume(); avanzar(); };
$('c-ant').onclick = () => { E.corre = true; audio?.resume(); entrar(Math.max(0, E.i - 1)); };
$('c-molesta').onclick = molesta;
$('c-musica').onclick = () => { cfg.musica = !cfg.musica; guardarCfg(); if (E.corre) musicaDelPaso(); pintar(); };
$('c-salir').onclick = () => { pausar(true); avisar('¿Terminar ya?', 'Guardaré lo que has hecho hasta ahora.', [['Seguir entrenando', () => pausar(false)], ['Terminar', () => terminar(false)]]); };
$('aviso').addEventListener('cancel', () => pausar(false));
$('e-menos').onclick = () => { moverPeso(sesion[E.pasos[E.i].b].id, -1); pintar(); };
$('e-mas').onclick = () => { moverPeso(sesion[E.pasos[E.i].b].id, 1); pintar(); };
document.addEventListener('keydown', ev => {
  if (!E || $('aviso').open || ev.target.closest('button') && ev.key === ' ') return;
  if (ev.key === ' ') { ev.preventDefault(); pausar(E.corre); }
  if (ev.key === 'ArrowRight') $('c-sig').click();
  if (ev.key === 'ArrowLeft') $('c-ant').click();
});

ir('inicio');
Spotify.volver().then(si => { if (si) { cfg.fuente = 'spotify'; guardarCfg(); anunciar('Spotify conectado. Elige tus listas.'); ir('ajustes'); } })
  .catch(e => { anunciar((FALLOS[e.tipo] ?? 'No se pudo conectar con Spotify') + '.'); ir('ajustes'); });
// Guarda la app en el móvil y la mantiene al día sin interrumpir un entrenamiento.
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const sw = navigator.serviceWorker;
  let habia = !!sw.controller;
  sw.addEventListener('controllerchange', () => { if (habia) { hayNueva = true; if (!E && vista === 'inicio') location.reload(); } habia = true; });
  sw.addEventListener('message', ({ data }) => {
    if (data?.faltaban && !data.fallos) anunciar('Todo guardado: ya puedes usar Pesas sin conexión.');
    else if (data?.fallos) anunciar('Faltan fotos o voces por guardar. Abre Pesas otra vez con buena conexión.');
  });
  sw.register('sw.js', { updateViaCache: 'none' }).then(r => {
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !E) r.update().catch(() => {}); });
    sw.ready.then(l => l.active.postMessage('completar'));
  }).catch(() => {});
}
