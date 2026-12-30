// Catálogo de ejercicios.
// b: bloque (inicio, principal, cardio, final) · g: grupo muscular · m: material necesario
// v: vídeo de paisaje, en vez de foto · f: carpeta de la foto · fr: fotogramas que se alternan · lado: se cambia de lado a mitad
// kg: peso inicial, max: tope sugerido · flex: redondea la espalda
// tambien: otro bloque en el que puede salir
// favorito: pedido por el usuario; al empezar salen al menos dos en cada sesión, y al terminar, uno sobre el rulo
// consultar: desactivado hasta que el usuario lo permita en "Mi espalda"
const FOTOS = 'fotos/'; // Origen: github.com/yuhonas/free-exercise-db (derechos de las fotos sin aclarar: solo uso personal)
const VIDEOS = 'videos/'; // De Pexels, montados y sin sonido. Cada .mp4 tiene un .jpg con su imagen fija

const MATERIAL = [
  { id: 'esterilla', n: 'Esterilla', de: true },
  { id: 'rulo', n: 'Rulo de pilates', de: true },
  { id: 'mancuernas', n: 'Mancuernas', de: true },
  { id: 'torre', n: 'Torre de dominadas y fondos', de: true },
  { id: 'banda', n: 'Banda elástica larga', de: true },
  { id: 'eliptica', n: 'Elíptica', de: true },
  { id: 'remo', n: 'Máquina de remo', de: true },
  { id: 'rueda', n: 'Rueda abdominal', de: true },
];
const PESOS = [3, 5, 7.5, 10, 12.5];

const EJERCICIOS = [
  // Pilates de suelo para empezar: se eligen seis, variando, y se hacen en este orden.
  // g: activar (trabajo suave) o movilidad (estirar y rotar)
  { id: 'respiracion', n: 'Respiración y pelvis', b: 'inicio', g: 'movilidad', m: ['esterilla'], f: 'Pelvic_Tilt_Into_Bridge', fr: [0],
    t: ['Boca arriba, rodillas dobladas', 'Al soltar el aire, acerca suavemente la zona lumbar al suelo', 'Movimiento muy pequeño, sin levantar la cadera'] },
  { id: 'puente', n: 'Puente de glúteos', b: 'inicio', g: 'activar', m: ['esterilla'], f: 'Butt_Lift_Bridge',
    t: ['Aprieta los glúteos y sube la cadera', 'Para cuando hombros, cadera y rodillas estén en línea', 'No arquees la espalda arriba'] },
  { id: 'puente-marcha', n: 'Puente con marcha', b: 'inicio', g: 'activar', m: ['esterilla'], f: 'Single_Leg_Glute_Bridge', nota: 'Levanta un pie y luego el otro',
    t: ['Sube la cadera y quédate arriba', 'Despega un pie, apóyalo y cambia', 'La cadera no se cae ni se gira'] },
  { id: 'gato', n: 'Gato-vaca suave', b: 'inicio', g: 'movilidad', m: ['esterilla'], f: 'Cat_Stretch',
    t: ['Recorrido corto, sin llegar al límite', 'Muévete al ritmo de la respiración', 'Menos recorrido que en la foto'] },
  { id: 'perro-pajaro', favorito: true, n: 'Perro-pájaro', b: 'inicio', g: 'activar', m: ['esterilla'], f: 'Rear_Leg_Raises', nota: 'Añade el brazo contrario',
    t: ['Estira una pierna y el brazo contrario', 'Aguanta 3 segundos y alterna', 'La cadera no se gira ni se hunde'] },
  { id: 'dead-bug', n: 'Dead bug', b: 'inicio', g: 'activar', m: ['esterilla'], f: 'Dead_Bug', nota: 'Sin barra: brazos hacia el techo',
    t: ['Alarga una pierna y vuelve; alterna', 'La zona lumbar no se despega del suelo', 'Si se despega, baja menos la pierna'] },
  { id: 'flexor', n: 'Estiramiento de cadera', b: 'inicio', g: 'movilidad', m: ['esterilla'], f: 'Kneeling_Hip_Flexor', lado: true,
    t: ['Una rodilla en el suelo, la otra delante', 'Aprieta el glúteo de atrás y avanza un poco', 'Tronco recto, sin arquear la espalda'] },
  { id: 'rodillas-lado', n: 'Rodillas de lado a lado', b: 'inicio', g: 'movilidad', m: ['esterilla'], f: 'Pelvic_Tilt_Into_Bridge', fr: [0], nota: 'Deja caer las rodillas a los lados',
    t: ['Boca arriba, brazos en cruz, rodillas juntas', 'Llévalas despacio a un lado y al otro', 'Recorrido corto, hombros en el suelo'] },
  { id: 'rotacion-suelo', n: 'Rotación de espalda en el suelo', b: 'inicio', tambien: 'final', g: 'movilidad', m: ['esterilla'], f: 'Knee_Across_The_Body', lado: true,
    t: ['Cruza una rodilla hacia el lado contrario', 'El hombro no se despega del suelo', 'Acompaña con la mano, sin empujar'] },
  { id: 'piramidal', favorito: true, n: 'Estiramiento del piramidal', b: 'inicio', tambien: 'final', g: 'movilidad', m: ['esterilla'], f: 'Ankle_On_The_Knee', lado: true,
    t: ['Tobillo sobre la rodilla contraria', 'Acerca el muslo hasta notar el glúteo', 'Si baja dolor u hormigueo por la pierna, para'] },
  { id: 'costado', n: 'Estirar el costado', b: 'inicio', tambien: 'final', g: 'movilidad', m: ['esterilla'], f: 'Side-Lying_Floor_Stretch', lado: true,
    t: ['Túmbate de lado, rodilla de abajo doblada', 'Alarga el brazo de arriba por encima de la cabeza', 'Respira hacia las costillas'] },
  { id: 'rodillas-pecho', n: 'Rodillas al pecho', b: 'inicio', tambien: 'final', g: 'movilidad', m: ['esterilla'], f: 'Hug_Knees_To_Chest', fr: [1], flex: true,
    t: ['Abraza las dos rodillas', 'Acércalas despacio, sin tirones', 'Respira y relaja la zona lumbar'] },
  { id: 'pierna-cruzada', n: 'Rotación con la pierna larga', b: 'inicio', g: 'movilidad', m: ['esterilla'], f: 'Windmills', lado: true, consultar: 'Rotación amplia que tira también del nervio ciático',
    t: ['Boca arriba, brazos en cruz', 'Cruza una pierna despacio hacia el otro lado', 'Llega solo hasta donde sea cómodo'] },
  { id: 'cobra', favorito: true, n: 'Cobra suave', b: 'inicio', g: 'movilidad', m: ['esterilla'], f: 'Lower_Back_Curl', nota: 'Apóyate en los antebrazos',
    t: ['Boca abajo, codos bajo los hombros', 'Sube el pecho con los brazos, cadera en el suelo', 'Si el dolor baja por la pierna, para'] },
  { id: 'nadador', favorito: true, n: 'Nadador', b: 'inicio', g: 'activar', m: ['esterilla'], f: 'Superman', nota: 'Alterna brazo y pierna, sin subir tanto',
    t: ['Boca abajo, brazos estirados', 'Sube un poco un brazo y la pierna contraria', 'Abdomen firme y cuello largo'] },

  // Pecho y empuje
  { id: 'press-rulo', n: 'Press de pecho en el rulo', b: 'principal', g: 'empuje', m: ['mancuernas', 'rulo'], f: 'Dumbbell_Bench_Press', kg: 10, max: 12.5, nota: 'Hazlo tumbado a lo largo del rulo',
    t: ['Cabeza, espalda y pelvis sobre el rulo', 'Pies firmes y separados', 'Baja con control y sube soltando el aire'] },
  { id: 'press-neutro-rulo', n: 'Press neutro en el rulo', b: 'principal', g: 'empuje', m: ['mancuernas', 'rulo'], f: 'Dumbbell_Bench_Press_with_Neutral_Grip', kg: 10, max: 12.5, nota: 'Hazlo tumbado a lo largo del rulo',
    t: ['Palmas mirándose entre sí', 'Codos cerca del cuerpo', 'Zona lumbar apoyada, sin arquear'] },
  { id: 'aperturas-rulo', n: 'Aperturas en el rulo', b: 'principal', g: 'empuje', m: ['mancuernas', 'rulo'], f: 'Dumbbell_Flyes', kg: 5, max: 10, nota: 'Hazlo tumbado a lo largo del rulo',
    t: ['Codos algo doblados todo el tiempo', 'Abre hasta notar un estiramiento cómodo', 'Cierra como si abrazaras un árbol'] },
  { id: 'press-suelo', n: 'Press de pecho en el suelo', b: 'principal', g: 'empuje', m: ['mancuernas', 'esterilla'], f: 'Dumbbell_Floor_Press', kg: 10, max: 12.5,
    t: ['Rodillas dobladas, pies en el suelo', 'Baja hasta que los codos toquen el suelo', 'Zona lumbar apoyada'] },
  { id: 'flexiones', n: 'Flexiones', b: 'principal', g: 'empuje', m: ['esterilla'], f: 'Pushups',
    t: ['Cuerpo en línea, abdomen firme', 'Si la cadera se hunde, apoya las rodillas', 'Baja con control'] },
  { id: 'fondos', n: 'Fondos en la torre', b: 'principal', g: 'empuje', m: ['torre'], f: 'Dips_-_Triceps_Version',
    t: ['Sube y baja por los apoyos, sin saltar', 'Tronco recto', 'Codos hasta 90 grados, no más'] },

  // Espalda alta y tirón
  { id: 'dominadas-banda', n: 'Dominadas con banda', b: 'principal', g: 'tiron', m: ['torre', 'banda'], f: 'Band_Assisted_Pull-Up',
    t: ['Comprueba la banda antes de cargar peso', 'Sube sin balancearte', 'Al acabar, apoya los pies: no saltes'] },
  { id: 'dominadas', n: 'Dominadas', b: 'principal', g: 'tiron', m: ['torre'], f: 'Pullups',
    t: ['Sube sin balancearte', 'Baja despacio y con control', 'Al acabar, apoya los pies: no saltes'] },
  { id: 'remo-mano', n: 'Remo a una mano', b: 'principal', g: 'tiron', m: ['mancuernas'], f: 'One-Arm_Dumbbell_Row', kg: 7.5, max: 12.5, lado: true, nota: 'Apóyate en un mueble firme',
    t: ['La otra mano siempre bien apoyada', 'Espalda larga y quieta', 'Lleva el codo hacia la cadera, sin girar'] },
  { id: 'pullover-rulo', n: 'Pullover en el rulo', b: 'principal', g: 'tiron', m: ['mancuernas', 'rulo'], f: 'Bent-Arm_Dumbbell_Pullover', kg: 5, max: 10, nota: 'Tumbado a lo largo del rulo, una mancuerna',
    t: ['Costillas abajo y zona lumbar apoyada', 'Lleva el peso atrás solo hasta donde no arquees', 'Vuelve despacio'] },
  { id: 'aperturas-banda', n: 'Aperturas con banda', b: 'principal', g: 'tiron', m: ['banda'], f: 'Band_Pull_Apart',
    t: ['Brazos al frente, separa las manos', 'Junta los omóplatos', 'Hombros lejos de las orejas'] },

  // Pierna y glúteo
  { id: 'sentadilla-copa', n: 'Sentadilla con mancuerna', b: 'principal', g: 'pierna', m: ['mancuernas'], f: 'Goblet_Squat', kg: 7.5, max: 12.5, nota: 'Una mancuerna pegada al pecho',
    t: ['Baja solo hasta donde la espalda siga recta', 'Talones apoyados', 'Sube empujando el suelo'] },
  { id: 'zancada', n: 'Zancada atrás', b: 'principal', g: 'pierna', m: ['mancuernas'], f: 'Dumbbell_Rear_Lunge', kg: 3, max: 7.5,
    t: ['Paso atrás corto y controlado', 'Tronco recto', 'Alterna las piernas'] },
  { id: 'puente-una', n: 'Puente a una pierna', b: 'principal', g: 'pierna', m: ['esterilla'], f: 'Single_Leg_Glute_Bridge', lado: true,
    t: ['Cadera nivelada, sin girarla', 'Sube con el glúteo, no con la espalda', 'Si molesta, usa las dos piernas'] },
  { id: 'gemelos', n: 'Elevación de talones', b: 'principal', g: 'pierna', m: ['mancuernas'], f: 'Standing_Dumbbell_Calf_Raise', kg: 7.5, max: 12.5,
    t: ['Sube todo lo que puedas', 'Pausa de un segundo arriba', 'Baja despacio'] },
  { id: 'pierna-lado', n: 'Elevación lateral de pierna', b: 'principal', g: 'pierna', m: [], f: 'Side_Leg_Raises', lado: true,
    t: ['Apóyate en algo firme', 'Sube la pierna sin inclinar el tronco', 'Movimiento lento'] },

  // Abdomen y estabilidad
  { id: 'plancha-lateral', n: 'Plancha lateral', b: 'principal', g: 'core', m: ['esterilla'], f: 'Side_Bridge', lado: true,
    t: ['Codo bajo el hombro', 'Cadera arriba, cuerpo en línea', 'Más fácil: apoya las rodillas'] },
  { id: 'plancha', n: 'Plancha', b: 'principal', g: 'core', m: ['esterilla'], f: 'Plank', fr: [1],
    t: ['Codos bajo los hombros', 'Aprieta glúteos y abdomen', 'Si se hunde la espalda, apoya las rodillas'] },
  { id: 'dead-bug-2', n: 'Dead bug lento', b: 'principal', g: 'core', m: ['esterilla'], f: 'Dead_Bug', nota: 'Sin barra: brazos hacia el techo',
    t: ['Alarga brazo y pierna contrarios', 'Suelta el aire al alargar', 'Zona lumbar siempre apoyada'] },
  { id: 'rodillas-torre', n: 'Rodillas arriba en la torre', b: 'principal', g: 'core', m: ['torre'], f: 'Knee_Hip_Raise_On_Parallel_Bars', consultar: 'Carga y flexiona la zona lumbar',
    t: ['Espalda pegada al respaldo', 'Sube las rodillas despacio', 'No te balancees'] },
  { id: 'rueda', n: 'Rueda abdominal', b: 'principal', g: 'core', m: ['rueda', 'esterilla'], f: 'Ab_Roller', consultar: 'Tiende a arquear mucho la zona lumbar',
    t: ['De rodillas, recorrido corto', 'Glúteos y abdomen apretados', 'Vuelve antes de que se hunda la espalda'] },

  // Hombro y brazo
  { id: 'laterales', n: 'Elevaciones laterales', b: 'principal', g: 'brazo', m: ['mancuernas'], f: 'Side_Lateral_Raise', kg: 3, max: 7.5,
    t: ['Sube hasta la altura del hombro', 'Codos algo doblados', 'Sin impulso del cuerpo'] },
  { id: 'press-hombro', n: 'Press de hombro', b: 'principal', g: 'brazo', m: ['mancuernas'], f: 'Dumbbell_One-Arm_Shoulder_Press', kg: 5, max: 7.5, lado: true,
    t: ['Aprieta glúteos y abdomen', 'No arquees la espalda al subir', 'Una mano y poco peso'] },
  { id: 'biceps', n: 'Curl de bíceps', b: 'principal', g: 'brazo', m: ['mancuernas'], f: 'Dumbbell_Bicep_Curl', kg: 7.5, max: 12.5,
    t: ['Codos pegados al cuerpo', 'Sin balancear la espalda', 'Baja despacio'] },
  { id: 'martillo', n: 'Curl martillo', b: 'principal', g: 'brazo', m: ['mancuernas'], f: 'Hammer_Curls', kg: 7.5, max: 12.5,
    t: ['Palmas mirándose entre sí', 'Codos quietos', 'Baja despacio'] },
  { id: 'triceps-rulo', n: 'Tríceps en el rulo', b: 'principal', g: 'brazo', m: ['mancuernas', 'rulo'], f: 'Lying_Dumbbell_Tricep_Extension', kg: 5, max: 7.5, nota: 'Hazlo tumbado a lo largo del rulo',
    t: ['Los codos apuntan al techo', 'Solo se mueven los antebrazos', 'Baja con mucho control'] },
  { id: 'rotacion-banda', n: 'Rotación externa con banda', b: 'principal', g: 'brazo', m: ['banda', 'torre'], f: 'External_Rotation_with_Band', lado: true, nota: 'Engancha la banda a la torre',
    t: ['Codo pegado al costado', 'Gira el antebrazo hacia fuera', 'Tensión suave'] },

  // Cardio
  { id: 'eliptica', n: 'Elíptica', b: 'cardio', g: 'cardio', m: ['eliptica'], v: 'montana',
    t: ['Tronco erguido, hombros sueltos', 'Pies apoyados todo el tiempo', 'Empuja también con los brazos'] },
  { id: 'remo-maquina', n: 'Máquina de remo', b: 'cardio', g: 'cardio', m: ['remo'], v: 'rio',
    t: ['Empuja primero con las piernas', 'Inclínate desde la cadera, sin redondear la espalda', 'Resistencia baja'] },

  // Pilates y estiramientos para terminar, sobre todo con el rulo
  { id: 'rulo-respirar', n: 'Respirar sobre el rulo', b: 'final', g: 'estirar', m: ['rulo'], f: null,
    t: ['Túmbate a lo largo del rulo', 'Cabeza y pelvis apoyadas, rodillas dobladas', 'Suelta el aire despacio y relaja los hombros'] },
  { id: 'rulo-pecho', n: 'Abrir el pecho en el rulo', b: 'final', g: 'estirar', m: ['rulo'], f: 'Dynamic_Chest_Stretch', nota: 'Hazlo tumbado a lo largo del rulo',
    t: ['Abre los brazos en cruz', 'Deja que el peso los baje', 'Costillas y zona lumbar relajadas'] },
  { id: 'rulo-escapulas', favorito: true, n: 'Escápulas sobre el rulo', b: 'final', g: 'estirar', m: ['rulo'], f: 'Dynamic_Chest_Stretch', fr: [0], nota: 'Tumbado a lo largo del rulo, brazos hacia el techo',
    t: ['Codos estirados todo el tiempo', 'Sube los hombros hacia el techo', 'Bájalos despacio hasta abrazar el rulo con las escápulas'] },
  { id: 'rulo-tijera-brazos', favorito: true, n: 'Tijera de brazos sobre el rulo', b: 'final', g: 'estirar', m: ['rulo'], f: 'Tijera_Brazos', nota: 'Tumbado a lo largo del rulo y sin pesas',
    t: ['Un brazo sube por encima de la cabeza y el otro baja hacia la cadera', 'Cámbialos a la vez, despacio y con los codos estirados', 'Pies firmes y costillas abajo, sin arquear la espalda'] },
  { id: 'rulo-circulos', favorito: true, n: 'Círculos de brazos sobre el rulo', b: 'final', g: 'estirar', m: ['rulo'], f: 'Arm_Circles', nota: 'Hazlo tumbado a lo largo del rulo',
    t: ['Brazos por encima de la cabeza, a los lados y a las caderas', 'Círculos grandes y lentos, y cambia de sentido', 'Costillas abajo, sin arquear la espalda'] },
  { id: 'rulo-dorsal', n: 'Parte alta de la espalda', b: 'final', g: 'estirar', m: ['rulo', 'esterilla'], f: 'Rhomboids-SMR',
    t: ['Rulo atravesado a la altura de los omóplatos', 'Rueda poco y despacio', 'Nunca sobre la zona lumbar'] },
  { id: 'rulo-gluteo', n: 'Glúteo en el rulo', b: 'final', g: 'estirar', m: ['rulo', 'esterilla'], f: 'Piriformis-SMR', lado: true,
    t: ['Cruza una pierna y carga ese lado', 'Rueda despacio', 'Si baja dolor por la pierna, para'] },
  { id: 'rulo-cuadriceps', n: 'Cuádriceps en el rulo', b: 'final', g: 'estirar', m: ['rulo', 'esterilla'], f: 'Quadriceps-SMR',
    t: ['Abdomen firme', 'Rueda entre cadera y rodilla', 'No dejes caer la zona lumbar'] },
  { id: 'isquios', n: 'Parte de atrás del muslo', b: 'final', g: 'estirar', m: ['esterilla'], f: '90_90_Hamstring', lado: true,
    t: ['Sujeta el muslo y estira la rodilla', 'Estiramiento suave, sin tirones', 'Si notas hormigueo, dobla la rodilla'] },
  { id: 'rodilla-pecho', n: 'Rodilla al pecho', b: 'final', g: 'estirar', m: ['esterilla'], f: 'One_Knee_To_Chest', lado: true, flex: true,
    t: ['Acerca una rodilla con las manos', 'La otra pierna, relajada', 'Respira y no fuerces'] },
  { id: 'nino', n: 'Postura del niño', b: 'final', g: 'estirar', m: ['esterilla'], f: 'Childs_Pose', flex: true,
    t: ['Siéntate hacia los talones', 'Alarga los brazos', 'Solo hasta donde sea cómodo'] },
];
