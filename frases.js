// Mensajes de voz. Se barajan y no se repite ninguno hasta que han salido todos los de su grupo.
const FRASES = {
  fuerza: [
    'Muy bien, sigue así.', 'Esa es la técnica. Mantenla.', '¡Vamos, que tú puedes!', 'Controla la bajada, ahí está el trabajo.',
    'Cada repetición cuenta.', 'Respira. Suelta el aire en el esfuerzo.', '¡Qué buen ritmo llevas!', 'Fuerte y con control.',
    'Hoy un poco más que ayer.', 'Abdomen firme y a por ello.', '¡Eso es! Sigue, sigue.', 'Calidad antes que cantidad.',
    'Lo difícil era empezar, y ya estás aquí.', 'Hombros abajo y mirada al frente.', '¡Grande! No aflojes ahora.', 'Tu yo de mañana te lo va a agradecer.',
    'Aquí es donde se progresa.', '¡Venga, con energía!', 'Lo estás haciendo genial.', 'Concéntrate en el músculo que trabaja.',
  ],
  cardio: [
    '¡Buen ritmo, no lo sueltes!', 'Respira profundo y sigue.', 'Tu corazón te da las gracias.', '¡Vamos, a sudar!', 'Suelta los hombros y disfruta.',
    'Paso a paso se llega lejos.', '¡Así se hace!', 'Mantén el tronco erguido. Muy bien.', 'Déjate llevar por la música.', 'Un minuto más es un minuto ganado.',
    '¡Qué energía!', 'Encuentra tu ritmo y quédate ahí.',
  ],
  calma: [
    'Sin prisa. Respira.', 'Muy bien. Movimientos suaves.', 'Tu espalda agradece este rato.', 'Relaja la cara y los hombros.',
    'Suelta el aire despacio.', 'Llega solo hasta donde sea cómodo.', 'Bien. Nota cómo se suelta la espalda.', 'Este momento es para ti.',
    'Despacio y con control.', 'Cuidarse también es entrenar.',
  ],
};
const NUMEROS = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];

// Ejercicios exigentes, en los que a veces se cuenta en voz alta el final.
const DUROS = ['press-rulo', 'press-neutro-rulo', 'press-suelo', 'flexiones', 'fondos', 'dominadas', 'dominadas-banda', 'sentadilla-copa',
  'zancada', 'puente-una', 'plancha', 'plancha-lateral', 'rodillas-torre', 'rueda'];

function siguienteFrase(grupo, bolsas, azar = Math.random) {
  let b = (bolsas[grupo] ?? []).filter(i => i < FRASES[grupo].length);
  if (!b.length) {
    b = FRASES[grupo].map((_, i) => i);
    for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  }
  const i = b.pop();
  bolsas[grupo] = b;
  return FRASES[grupo][i];
}

// Qué se dirá durante un paso de trabajo: segundos restantes con frase y si hay cuenta atrás.
function planVoz(paso, bloque, ejercicio, anteriorConFrase, azar = Math.random) {
  const grupo = bloque.bloque === 'cardio' ? 'cardio' : bloque.bloque === 'principal' ? 'fuerza' : 'calma';
  const duro = DUROS.includes(ejercicio.id), ultima = paso.serie === bloque.series;
  const cuenta = paso.dur >= 20 && (duro ? azar() < (ultima ? 0.75 : 0.25) : paso.ritmo === 'Ritmo alegre' && azar() < 0.3);
  const frases = [];
  if (paso.dur > 120) for (let s = paso.dur - 60; s > 25; s -= 100) frases.push(s);
  else if (!anteriorConFrase && azar() < (grupo === 'calma' ? 0.35 : 0.5)) {
    const s = Math.round(paso.dur * (ejercicio.lado ? 0.8 : 0.5));
    if (s > 14) frases.push(s);
  }
  return { grupo, cuenta, frases };
}
