// Voz grabada: cada mensaje tiene su audio en la carpeta "voz".
// Si falta alguno (por ejemplo, tras cambiar un texto), lo lee la voz del móvil.
const KILOS = { 3: 'Tres kilos.', 5: 'Cinco kilos.', 7.5: 'Siete kilos y medio.', 10: 'Diez kilos.', 12.5: 'Doce kilos y medio.' };
const MENSAJES = {
  empezamos: '¡Empezamos!', siguiente: 'Siguiente ejercicio.', vamos: '¡Vamos!', descansa: 'Descansa.', depie: 'Ponte de pie y camina un poco.',
  lado: 'Cambia de lado.', suave: 'Ritmo suave.', alegre: 'Ritmo alegre.', fin: 'Sesión terminada. ¡Buen trabajo!',
};
const audioDe = texto => 'voz/' + texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.wav';
const conPunto = t => /[.!?]$/.test(t) ? t : t + '.';

function textosVoz() {
  return [...new Set([...Object.values(MENSAJES), ...Object.values(KILOS), ...NUMEROS.filter(Boolean),
    ...EJERCICIOS.flatMap(e => e.nota ? [conPunto(e.n), conPunto(e.nota)] : [conPunto(e.n)]), ...Object.values(FRASES).flat()])];
}

const Voz = (() => {
  let turno = 0, sonando = null, alHablar = () => {}, grabada = true;
  const listos = {};
  const cargar = t => listos[t] ??= Object.assign(new Audio(audioDe(t)), { preload: 'auto' });
  const leer = (t, velocidad) => new Promise(ok => {
    if (!('speechSynthesis' in window)) return ok();
    const u = new SpeechSynthesisUtterance(t);
    u.lang = 'es-ES'; u.rate = velocidad; u.onend = u.onerror = ok;
    setTimeout(ok, 1500 + t.length * 110); // por si el móvil no avisa del final
    speechSynthesis.speak(u);
  });
  const sonar = (t, mio, velocidad) => !grabada ? leer(t, velocidad) : new Promise(ok => {
    const a = cargar(t);
    let fallo = false;
    const falla = () => { if (fallo) return; fallo = true; delete listos[t]; mio === turno ? leer(t, velocidad).then(ok) : ok(); };
    a.onended = a.onpause = ok; a.onerror = falla;
    a.currentTime = 0; sonando = a;
    a.play().catch(e => e.name === 'AbortError' ? ok() : falla());
  });
  function callar() {
    turno++;
    sonando?.pause(); sonando = null;
    window.speechSynthesis?.cancel();
    alHablar(false);
  }
  async function decir(textos, velocidad = 1) {
    callar();
    const mio = turno;
    alHablar(true);
    for (const t of textos.filter(Boolean)) { await sonar(t, mio, velocidad); if (mio !== turno) return; }
    alHablar(false);
  }
  return { decir, callar, usar(tipo) { grabada = tipo !== 'movil'; }, preparar(avisa) { alHablar = avisa; NUMEROS.filter(Boolean).forEach(cargar); } };
})();
