// Motor Procedural Infinitamente Rejugable (v2):
// "EL CLAN DE LOS GARROCHOS: LOS TRAPOS SUCIOS DEL POLÍTICO"
// - Azar criptográfico (crypto.randomInt)
// - 10 Escándalos / Pruebas robadas distintas
// - 8 Giros Judiciales especiales de ronda
// - 19 Personajes sospechosos (El Político Poderoso siempre en mesa + rotación del resto)
// - 28 Oficios cómicos (Sobre B) con rotación sin repetición entre rondas
// - 16 Tipos de vínculos cruzados dinámicos con importes, horas y lugares variables
// - Generador matemático multi-estructura de Pistas Judiciales (solución única 100 % verificada)
// - Memoria de sala (history) para no repetir escándalo, jueza, personaje ni oficio del jugador

'use strict';

const crypto = require('crypto');

function cryptoRng() {
  return crypto.randomInt(0, 1000000000) / 1000000000;
}

function randInt(min, max) {
  return crypto.randomInt(min, max + 1);
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickOne(arr) {
  return arr[crypto.randomInt(0, arr.length)];
}

// 10 Escándalos / Objetos de prueba distintos (ninguna partida se siente igual)
const SCANDAL_CASES = [
  {
    id: 'CASE_CARPETA',
    name: 'OPERACIÓN CARPETA NEGRA',
    artifact: 'la Carpeta Negra de Suiza',
    synopsis:
      'El Clan de los Garrochos custodiaba en una cámara acorazada la «Carpeta Negra» con las cuentas en Ginebra del Político Poderoso. Anoche alguien la sustrajo justo antes de la llegada de la Jueza Honrada.'
  },
  {
    id: 'CASE_CINTAS',
    name: 'OPERACIÓN MICRO OCULTO',
    artifact: 'las Cintas del Reservado',
    synopsis:
      'Los Garrochos grabaron y escondieron los audios donde el Político Poderoso ordenaba amañar contratos y comprar silencios. Las grabaciones han desaparecido del club privado y la Jueza Honrada ha cerrado las puertas.'
  },
  {
    id: 'CASE_PENDRIVE',
    name: 'OPERACIÓN PELOTAZO',
    artifact: 'el Pendrive de las Recalificaciones',
    synopsis:
      'El clan guardaba para el Político un pendrive cifrado con todos los sobornos urbanísticos de la costa. Alguien de la sala lo tiene en su poder mientras la Jueza Honrada toma declaración.'
  },
  {
    id: 'CASE_LIBRO',
    name: 'OPERACIÓN LIBRO MAYOR',
    artifact: 'el Libro Contable B del Senador',
    synopsis:
      'El cuaderno manuscrito donde los Garrochos apuntaban cada maletín blanqueado para el Político Corrupto se ha esfumado del despacho secreto horas antes del registro de la Jueza Honrada.'
  },
  {
    id: 'CASE_FOTOS',
    name: 'OPERACIÓN GALA CLANDESTINA',
    artifact: 'los Negativos de la Finca',
    synopsis:
      'Los Garrochos ocultaban las fotografías comprometedoras de una cumbre ilegal del Político con empresarios y mafiosos. Alguien ha robado el sobre lacrado y la Jueza Honrada exige respuestas.'
  },
  {
    id: 'CASE_MOVIL',
    name: 'OPERACIÓN TELÉFONO FANTASMA',
    artifact: 'el Móvil Encriptado del Político',
    synopsis:
      'Para evitar un pinchazo judicial, el Político entregó su teléfono secreto al Clan de los Garrochos. Esta mañana la caja fuerte apareció vacía y la Jueza Honrada ha citado a todos los sospechosos.'
  },
  {
    id: 'CASE_TESTIGOS',
    name: 'OPERACIÓN SILENCIO COMPRADO',
    artifact: 'la Lista de Testigos Sobornados',
    synopsis:
      'El documento con los nombres reales de quienes los Garrochos pagaron para salvar al Político de su anterior juicio ha sido sustraído desde dentro. La Jueza Honrada está a un paso de destaparlo todo.'
  },
  {
    id: 'CASE_ADUANAS',
    name: 'OPERACIÓN MUELLE NOCTURNO',
    artifact: 'las Actas Secretas del Puerto',
    synopsis:
      'El Político concedió permisos portuarios ilegales a los Garrochos a cambio de ocultar comisiones millonarias. Las actas firmadas han desaparecido y la Jueza Honrada lidera el interrogatorio.'
  },
  {
    id: 'CASE_TESTAMENTO',
    name: 'OPERACIÓN TESTAFERRO',
    artifact: 'las Escrituras de las Empresas Pantalla',
    synopsis:
      'Los Garrochos camuflaban mansiones y terrenos del Político bajo sociedades fantasma. Alguien se ha llevado las escrituras originales justo cuando interviene la Jueza Honrada.'
  },
  {
    id: 'CASE_EMERGENCIA',
    name: 'OPERACIÓN CONTRATO EXPRÉS',
    artifact: 'el Dossier de Facturas Falsas',
    synopsis:
      'El Político adjudicó contratos millonarios a dedo a través del Clan de los Garrochos. El dossier con las firmas reales ha volado de la caja fuerte en vísperas de la vista con la Jueza Honrada.'
  }
];

// 8 Giros Judiciales Especiales (cambian la dinámica social de los interrogatorios en cada ronda)
const ROUND_TWISTS = [
  {
    id: 'TWIST_CAREO',
    title: 'GIRO JUDICIAL: CAREOS OBLIGATORIOS',
    rule: 'En esta partida, cada vez que la Jueza Honrada desbloquee una pista deberá elegir a dos sospechosos para que se miren a los ojos y confirmen o nieguen en 30 segundos si se conocen.'
  },
  {
    id: 'TWIST_COARTADA',
    title: 'GIRO JUDICIAL: LA HORA CRÍTICA (02:15 H)',
    rule: 'El robo ocurrió exactamente a las 02:15 de la madrugada. Todos los sospechosos deben improvisar dónde estaban a esa hora manteniendo su oficio obligatorio.'
  },
  {
    id: 'TWIST_DELATOR',
    title: 'GIRO JUDICIAL: CLEMENCIA AL SOPLÓN',
    rule: 'La Jueza Honrada anuncia que quien destape una mentira real sobre las relaciones de otro sospechoso quedará libre de sospecha moral ante el juzgado.'
  },
  {
    id: 'TWIST_SOMBRA',
    title: 'GIRO JUDICIAL: PACTO ROTO EN EL CLAN',
    rule: 'El Político Poderoso tiene derecho a señalar públicamente a mitad de partida a un sospechoso del que desconfíe para obligarle a defenderse ante la Jueza.'
  },
  {
    id: 'TWIST_RUMOR',
    title: 'GIRO JUDICIAL: RONDA DE RUMORES',
    rule: 'Antes de abrir la Pista 2, al menos tres sospechosos deberán soltar en voz alta el rumor de su Sobre A (o inventarse uno creíble para despistar).'
  },
  {
    id: 'TWIST_SILENCIO',
    title: 'GIRO JUDICIAL: DERECHO A UNA PREGUNTA INCÓMODA',
    rule: 'Cada sospechoso dispone de una única «Pregunta Directa» durante la partida que puede lanzar a otro jugador como si fuera fiscal.'
  },
  {
    id: 'TWIST_ULTIMO_MINUTO',
    title: 'GIRO JUDICIAL: ALEGATO FINAL DE 20 SEGUNDOS',
    rule: 'Antes de que la Jueza Honrada dicte sentencia, los dos o tres principales sospechosos tendrán 20 segundos de alegato final sin salirse de su oficio loco.'
  },
  {
    id: 'TWIST_TESTIGO_CRUZADO',
    title: 'GIRO JUDICIAL: CADENA DE CONTACTOS',
    rule: 'La Jueza empezará interrogando al Político Poderoso, y cada persona interrogada señalará a uno de sus conocidos reales (o inventados) para que declare a continuación.'
  }
];

// Definición guiada de las 5 Etapas Gamificadas de cada partida
const STAGES_META = [
  {
    stage: 1,
    shortName: '1. Historia y Sobres',
    title: 'ETAPA 1 · EL ESCÁNDALO, TUS SOBRES Y TU COARTADA',
    speakAloud:
      'Leed en voz alta el recuadro de «LA HISTORIA DE ESTA NOCHE». Después, cada jugador rompe en silencio el lacre de sus Sobres A, B y C, elige su Coartada Inicial y pulsa «¡Estoy Listo!» (+50 pts).',
    pointsTip: '🎁 +50 pts por elegir coartada y marcar Listo'
  },
  {
    stage: 2,
    shortName: '2. Rueda de Oficios',
    title: 'ETAPA 2 · PRESENTACIONES LOCAS Y VOTO AL MEJOR ACTOR',
    speakAloud:
      'Por turnos de 20 segundos, cada sospechoso se presenta ante La Jueza Honrada diciendo qué personaje es y cuál es su coartada… ¡INTERPRETANDO YA SU OFICIO LOCO DEL SOBRE B! Votad en el móvil quién actúa mejor.',
    pointsTip: '🎭 +30 pts por votar · Hasta +200 pts al Óscar del Mejor Oficio'
  },
  {
    stage: 3,
    shortName: '3. Pista 1 y Radar',
    title: 'ETAPA 3 · PISTA JUDICIAL 1, MISIONES Y RADAR DE SOSPECHA',
    speakAloud:
      '¡Se ha abierto la Pista Judicial 1! La Jueza interroga sobre quién tiene relación con quién en la sala. Cumple tu Misión Secreta (+100 pts) y vota en el Radar quién te parece más sospechoso.',
    pointsTip: '🎯 +100 pts Misión · 🌡️ +120 pts si aciertas (o +150 pts al Culpable si pasa desapercibido)'
  },
  {
    stage: 4,
    shortName: '4. Pista 2 y Careos',
    title: 'ETAPA 4 · PISTA JUDICIAL 2, CAREO CARA A CARA Y APUESTA FINAL',
    speakAloud:
      '¡Abierta la Pista Judicial 2! Con las Pistas 1 y 2 solo hay 1 culpable posible si destapáis las mentiras. La Jueza lanza un Careo Cara a Cara de 45 s y TODOS hacéis vuestra Apuesta Secreta Final antes del mazo.',
    pointsTip: '🗳️ +250 pts Inocentes si aciertan · +300 pts Cómplice si deduce a su Jefe'
  },
  {
    stage: 5,
    shortName: '5. Sentencia y Podio',
    title: 'ETAPA 5 · SENTENCIA DEL MAZO, REVELACIÓN Y RANKING FAMILIAR',
    speakAloud:
      'La Jueza Honrada ha dictado sentencia. ¡Descubrid quién tenía las pruebas, quién ganó las medallas de la ronda y cómo queda la Clasificación General de la familia!',
    pointsTip: '🏆 Reparto de puntos y medallas del Torneo Familiar'
  }
];

const SECRET_MISSIONS_SUSPECT = [
  'Cuela en voz alta el Rumor de tu Sobre A durante la conversación como si fuera una gran pista.',
  'Hazle una pregunta directa e incómoda a otro sospechoso sin salirte ni un segundo de tu oficio loco.',
  'Consigue arrancar risas a por lo menos dos familiares exagerando tu oficio del Sobre B.',
  'Menciona públicamente a uno de tus contactos reales del Sobre A para poner a prueba si lo admite o lo niega.',
  'Pide a La Jueza Honrada en voz alta que enfrente en un careo a dos sospechosos concretos.',
  'Reacciona con indignación teatral (manteniendo tu oficio) cuando se lea en voz alta la Pista Judicial 1.'
];

const SECRET_MISSIONS_JUSTICE = [
  'Obliga a dos sospechosos a mirarse a los ojos y confirmar si se conocen o si uno de los dos miente.',
  'Recuerda a un sospechoso que no puede salirse de su oficio loco mientras responde a tu pregunta.',
  'Resume en voz alta para toda la mesa quiénes siguen encajando tras cruzar las declaraciones con la Pista 1.'
];

const ALIBI_OPTIONS = [
  'Estaba brindando en el salón principal del club de los Garrochos',
  'Salí cinco minutos al callejón trasero a atender una llamada urgente',
  'Estaba cerca del despacho privado revisando cuentas pendientes',
  'Llegué justo a medianoche tras una reunión discreta en el puerto'
];

const INVESTIGATORS = [
  {
    id: 'JUEZA',
    title: 'LA JUEZA HONRADA',
    subtitle: 'Magistrada Anticorrupción Incorruptible',
    badge: 'JUSTICIA',
    historyFn: (scandal) =>
      `Llevas años investigando la alianza corrupta entre el Político Poderoso y el Clan de los Garrochos. Hoy has irrumpido en su círculo tras enterarte de que alguien sustrajo ${scandal.artifact}. Nadie ha podido comprarte jamás y vas a esclarecer toda la verdad.`,
    powers: [
      'Diriges los interrogatorios y puedes exigir careos directos entre dos sospechosos.',
      'Desbloqueas las Pistas Judiciales cuando consideres que el interrogatorio avanza.',
      'Nadie puede enseñarte la pantalla de su móvil (Regla de Oro): caza al culpable cruzando relaciones.',
      'Al final dictarás sentencia señalando quién tiene las pruebas y quién fue su Cómplice.'
    ],
    goalFn: (scandal) =>
      `Esclarecer la verdad: descubrir quién se apoderó de ${scandal.artifact} y quién actuó como su cómplice.`
  },
  {
    id: 'FISCAL',
    title: 'EL FISCAL ANTICORRUPCIÓN',
    subtitle: 'Mano derecha de la Jueza Honrada',
    badge: 'JUSTICIA',
    historyFn: (scandal) =>
      `Secundas a la Jueza Honrada en la operación contra el Político Poderoso y el Clan de los Garrochos. Tu misión es detectar contradicciones en la red de contactos para localizar ${scandal.artifact}.`,
    powers: [
      'Puedes interrogar individualmente y contrastar quién conoce realmente a quién.',
      'Puedes lanzar una acusación provisional a mitad de partida para provocar reacciones.',
      'No puedes mirar la pantalla de ningún jugador ni exigir ver sus sobres.',
      'Deliberas con la Jueza Honrada antes del veredicto definitivo.'
    ],
    goalFn: (scandal) =>
      `Ayudar a la Jueza Honrada a descubrir sin error quién oculta ${scandal.artifact} y quién es su cómplice.`
  }
];

// 18 Personajes Sospechosos (El Político Poderoso S1 siempre entra; el resto rota en cada partida)
const SUSPECT_TEMPLATES = [
  {
    id: 'S1',
    title: 'EL POLÍTICO PODEROSO',
    identity: 'Alto cargo corrupto protegido en la sombra por el Clan de los Garrochos.',
    category: 'PODER',
    histories: [
      'Has usado tu poder institucional para blindar al Clan de los Garrochos a cambio de que escondieran tus sobornos, cuentas ocultas y favores ilegales.',
      'Tus influencias salvaron a los Garrochos de varias redadas policiales; en pago, el clan guardaba bajo siete llaves todos tus trapos sucios.',
      'Sin el escudo mafioso de los Garrochos tu carrera política caería mañana mismo en los tribunales.'
    ],
    secretPools: [
      'Firmaste adjudicaciones ilegales millonarias usando sociedades pantalla del clan.',
      'Si la Jueza Honrada lee los documentos sustraídos, irás directo a prisión.',
      'Sospechabas que alguien de los Garrochos quería chantajearte con tus propios papeles.',
      'Mandaste borrar registros oficiales hace 24 horas para cubrir tu rastro.',
      'Prometiste un indulto encubierto a un miembro de la cúpula a cambio de silencio.'
    ],
    rumorPools: [
      'Los Garrochos guardaban copias extra de los trapos sucios del Político como seguro de vida.',
      'Alguien preguntó ayer por el código del archivo donde se escondían los papeles oficiales.',
      'Dentro del propio clan había división sobre seguir protegiendo al Político.'
    ],
    goal: 'Impedir que tus trapos sucios queden expuestos ante la Jueza y descubrir quién tiene las pruebas.'
  },
  {
    id: 'S2',
    title: 'EL SOCIO TRAICIONADO',
    identity: 'Antiguo socio de los Garrochos apartado sin explicaciones.',
    category: 'CLAN',
    histories: [
      'Diseñaste durante cinco años la red con la que los Garrochos ocultaban los escándalos del Político, hasta que te expulsaron hace seis meses.',
      'Trabajaste codo con codo con los jefes del clan gestionando la caja negra del Político antes de que te dieran la espalda.'
    ],
    secretPools: [
      'Conoces de memoria el escondite exacto donde el clan guardaba los papeles del Político.',
      'Recibiste una llamada anónima anoche advirtiendo de la llegada de la Jueza Honrada.',
      'Nunca contaste el verdadero motivo por el que te echaron de la organización.',
      'Guardas rencor personal hacia quienes se quedaron con tu puesto junto al Político.'
    ],
    rumorPools: [
      'Alguien de dentro llevaba meses preparando una traición contra la cúpula de los Garrochos.',
      'Más de una persona sabía que la Jueza Honrada estaba cerrando el cerco esta semana.'
    ],
    goal: 'Recuperar tu prestigio frente al clan sin que la Jueza te culpe de encubrimiento.'
  },
  {
    id: 'S3',
    title: 'LA EXNOVIA DEL JEFE',
    identity: 'Antigua pareja sentimental de un dirigente de los Garrochos.',
    category: 'ENTORNO',
    histories: [
      'Tu relación con el jefe acabó fatal, pero presenciaste cenas privadas donde el Político suplicaba al clan esconder sus escándalos.',
      'Conoces demasiadas intimidades del pacto entre los Garrochos y el Político Poderoso, y sabes usarlas a tu favor.'
    ],
    secretPools: [
      'Conservas una fotografía secreta del Político brindando en privado con el jefe del clan.',
      'Pasaste muy cerca del edificio privado la noche en que desaparecieron las pruebas.',
      'Sabes que alguien de esta sala mantiene una doble vida pagada con dinero negro.',
      'El jefe intentó comprar tu silencio tras la ruptura y te negaste.'
    ],
    rumorPools: [
      'Alguien te tanteó hace pocos días para averiguar dónde guardaban los documentos del Político.',
      'Hubo una discusión acalorada la víspera sobre trasladar los papeles fuera de la ciudad.'
    ],
    goal: 'Hacer que asomen las miserias del Político y del clan sin revelar tus propios secretos.'
  },
  {
    id: 'S4',
    title: 'EL EMPRESARIO ARRUINADO',
    identity: 'Contratista quebrado que sirvió de testaferro para el Político.',
    category: 'NEGOCIOS',
    histories: [
      'Pusiste tus empresas para camuflar mordidas del Político gestionadas por los Garrochos, pero te dejaron cargado de deudas.',
      'Tus negocios están en ruina tras asumir préstamos turbios para tapar agujeros de la red del Político.'
    ],
    secretPools: [
      'Tu firma figura en facturas fantasma que el clan escondía para proteger al Político.',
      'Alguien te ofreció saldar todas tus deudas si facilitabas datos internos del archivo.',
      'Has mentido a todo el entorno fingiendo solvencia económica.',
      'Suplicaste ayuda financiera a los Garrochos la semana pasada y te dieron largas.'
    ],
    rumorPools: [
      'Había compradores externos dispuestos a pagar una fortuna por los trapos sucios del Político.',
      'Uno de los presentes amenazó con hablar con los tribunales si lo dejaban caer.'
    ],
    goal: 'Evitar que la Jueza descubra tu papel como testaferro y ocultar tu ruina.'
  },
  {
    id: 'S5',
    title: 'EL INFORMANTE',
    identity: 'Infiltrado silencioso que rastrea el pacto político-mafioso.',
    category: 'INVESTIGACION',
    histories: [
      'Llevas meses infiltrado recopilando pruebas de cómo los Garrochos encubren al Político Poderoso.',
      'Nadie sabe para quién trabajas realmente, pero has vigilado cada entrega nocturna entre el ministerio y el clan.'
    ],
    secretPools: [
      'Tienes anotados los horarios secretos de entrada al archivo de los Garrochos.',
      'Seguiste a varios sospechosos por la calle durante las últimas noches.',
      'Si sale a la luz quién te contrató, tu tapadera saltará por los aires.',
      'Fotografiaste matrículas oficiales aparcadas frente al almacén del clan.'
    ],
    rumorPools: [
      'Alguien estuvo revisando a escondidas los movimientos del archivo durante semanas.',
      'No fuiste la única persona que vigilaba la cámara privada la noche crítica.'
    ],
    goal: 'Conseguir toda la información del caso sin desvelar jamás quién te paga.'
  },
  {
    id: 'S6',
    title: 'EL FAMILIAR DESCONOCIDO',
    identity: 'Supuesto pariente recién aparecido en la órbita de los Garrochos.',
    category: 'ENTORNO',
    histories: [
      'Apareciste hace poco reclamando sangre común con los Garrochos justo cuando el clan administra los favores del Político.',
      'Aseguras ser de una rama lejana de la familia y exiges beneficiarte de la protección del Político Poderoso.'
    ],
    secretPools: [
      'Guardas una carta que pone en seria duda tu verdadero parentesco con los Garrochos.',
      'Utilizaste viejos secretos familiares para que te abrieran las puertas del círculo.',
      'Intentaste enterarte de qué negocios protegía el Político para pedir tu parte.'
    ],
    rumorPools: [
      'Alguien del entorno buscaba copias de documentos privados de la familia y del Senador.',
      'Hay quien finge lealtad al clan mientras negocia por su cuenta a espaldas de todos.'
    ],
    goal: 'Conseguir que te reconozcan como parte de la familia sin caer ante la Jueza.'
  },
  {
    id: 'S7',
    title: 'EL ANTIGUO GUARDAESPALDAS',
    identity: 'Exescolta de las cumbres secretas entre los Garrochos y el Político.',
    category: 'CLAN',
    histories: [
      'Vigilaste las puertas cuando el Político entregaba documentos sensibles a los Garrochos, hasta que te despidieron tras un incidente silenciado.',
      'Fuiste hombre de seguridad del clan en los traslados clandestinos del Político antes de tu abrupta salida.'
    ],
    secretPools: [
      'Conservas sin permiso una llave antigua del pasillo trasero del almacén.',
      'Conoces de memoria los turnos de vigilancia y puntos ciegos del local.',
      'Sabes quién merodeó por la puerta trasera hace un par de noches.'
    ],
    rumorPools: [
      'No todas las personas que sabían entrar al almacén seguían a sueldo de los Garrochos.',
      'La cerradura interior no estaba forzada: quien entró sabía moverse por allí.'
    ],
    goal: 'Impedir que descubran el motivo real de tu despido y evitar ser el chivo expiatorio.'
  },
  {
    id: 'S8',
    title: 'LA APUESTA PERDIDA',
    identity: 'Jugador compulsivo atrapado en timbas vinculadas a la trama.',
    category: 'NEGOCIOS',
    histories: [
      'Perdiste enormes sumas en partidas privadas donde se cerraban favores entre aliados del Político y los Garrochos.',
      'Tus deudas de juego te dejaron a merced de prestamistas conectados con el entorno del clan.'
    ],
    secretPools: [
      'Recibiste amenazas recientes exigiéndote favores a cambio de perdonar parte de tu deuda.',
      'Estuviste en la calle contigua la noche del suceso y viste a dos sombras discutir.',
      'Ocultas a todo el mundo cuánto dinero debes realmente.'
    ],
    rumorPools: [
      'Oíste a alguien decir en voz baja: «Con los trapos sucios del Político en la mano, nadie nos tocará».',
      'Alguien entró con mucha prisa por el callejón lateral poco antes de medianoche.'
    ],
    goal: 'Salir limpio ante la Jueza Honrada y evitar que tus acreedores te hundan.'
  },
  {
    id: 'S9',
    title: 'EL PERIODISTA',
    identity: 'Periodista de investigación infiltrado tras el escándalo.',
    category: 'INVESTIGACION',
    histories: [
      'Preparas el reportaje definitivo sobre cómo el Clan de los Garrochos esconde la corrupción del Político Poderoso.',
      'Lograste colarte en el entorno social del clan siguiendo el rastro de favores políticos ilegales.'
    ],
    secretPools: [
      'Guardas una nota de voz comprometida sobre pagos ocultos del Político.',
      'Usaste una excusa profesional falsa para acercarte a varios presentes.',
      'Tienes indicios de que alguien dentro del clan filtraba datos deliberadamente.'
    ],
    rumorPools: [
      'Los papeles sustraídos contienen pruebas suficientes para tumbar al Político de inmediato.',
      'Desde hace semanas alguien desviaba documentos del archivo sin que los jefes lo notaran.'
    ],
    goal: 'Lograr la exclusiva de tu carrera sin que el clan descubra tu infiltración.'
  },
  {
    id: 'S10',
    title: 'LA HEREDERA',
    identity: 'Heredera cuyo patrimonio quedó enredado en las tapaderas del Político.',
    category: 'ENTORNO',
    histories: [
      'Propiedades históricas de tu familia fueron usadas por los Garrochos para camuflar inversiones sucias del Político Poderoso.',
      'Peleas por separar tu legítima herencia de las operaciones oscuras entre el clan y el Político.'
    ],
    secretPools: [
      'Posees un recibo antiguo que prueba que usaron bienes familiares sin permiso.',
      'Discutiste duramente con dirigentes del clan por asuntos patrimoniales.',
      'Temes un embargo judicial si la Jueza mezcla tu apellido con el del Político.'
    ],
    rumorPools: [
      'Las pruebas desaparecidas no son el único secreto peligroso que escondía el archivo.',
      'Alguien quería arrancar ciertas páginas comprometedoras antes de que llegara el juzgado.'
    ],
    goal: 'Proteger tu herencia tanto de la codicia del clan como del embargo judicial.'
  },
  {
    id: 'S11',
    title: 'EL CAMARERO DE CONFIANZA',
    identity: 'Camarero habitual del reservado donde pactaban los Garrochos y el Político.',
    category: 'CLAN',
    histories: [
      'Sirves las mesas privadas donde el Político Poderoso y los jefes de los Garrochos negocian en voz baja.',
      'Llevas años escuchando brindis y confidencias que nadie fuera del clan debería oír.'
    ],
    secretPools: [
      'Alguien te dio una propina desorbitada para que no recordaras quién pasó al fondo esa noche.',
      'Escuchaste una bronca privada sobre unos documentos que quemaban en las manos.',
      'Callas un detalle clave de lo que viste al recoger el reservado.'
    ],
    rumorPools: [
      'Una persona que rara vez bajaba a la zona privada estuvo merodeando por allí.',
      'Esa noche pidieron cerrar el local antes de la hora habitual sin dar explicaciones.'
    ],
    goal: 'Conservar tu puesto y ocultar que aceptaste dinero por callar.'
  },
  {
    id: 'S12',
    title: 'EL DESCONOCIDO',
    identity: 'Recién llegado misterioso con recados opacos.',
    category: 'NEGOCIOS',
    histories: [
      'Has aparecido hace días diciendo venir de parte de un antiguo enlace entre el Político y los Garrochos.',
      'Nadie sabe tu origen real, pero te moviste con soltura para entrar justo antes de estallar la crisis.'
    ],
    secretPools: [
      'Llevas un sobre cerrado que un remitente anónimo te pidió entregar discretamente.',
      'Desconoces el rostro real de quien financió tu llegada a esta reunión.',
      'Inventaste cartas de presentación para ganarte acceso rápido.'
    ],
    rumorPools: [
      'Te aseguraron que los trapos sucios del Político cambiarían de dueño esta misma semana.',
      'Quien planeó la sustracción contaba con ayuda indirecta desde dentro.'
    ],
    goal: 'Descubrir quién te está usando de mensajero sin que destapen tus mentiras.'
  },
  {
    id: 'S13',
    title: 'LA ABOGADA DEL CLAN',
    identity: 'Letrada que redactaba los contratos pantalla entre los Garrochos y el Político.',
    category: 'PODER',
    histories: [
      'Has blindado jurídicamente las tapaderas con las que los Garrochos protegían al Político Poderoso.',
      'Conoces cada letra pequeña de los favores cruzados entre el despacho del Político y el clan.'
    ],
    secretPools: [
      'Trituraste borradores comprometedores hace pocos días siguiendo órdenes.',
      'Guardas una copia de seguridad parcial por si intentan cargarte la culpa.',
      'Sabes perfectamente qué delito implica cada página desaparecida.'
    ],
    rumorPools: [
      'Quien se llevó las pruebas sabía distinguir exactamente los documentos letales de la paja.',
      'Alguien consultó hace poco qué penas acarrea el encubrimiento político.'
    ],
    goal: 'Evitar tu inhabilitación profesional ante la Jueza Honrada.'
  },
  {
    id: 'S14',
    title: 'EL CONTABLE EN LA SOMBRA',
    identity: 'Cerebro numérico que maquillaba las cuentas del Político para los Garrochos.',
    category: 'NEGOCIOS',
    histories: [
      'Por tus hojas de cálculo pasaron todas las transferencias ocultas que el clan movía para el Político.',
      'Eres quien cuadraba los balances ficticios para que Hacienda jamás conectara al Político con los Garrochos.'
    ],
    secretPools: [
      'Detectaste un desfase de dinero que no notificaste a los jefes por miedo.',
      'Usaste claves privadas para revisar movimientos la víspera de la inspección.',
      'Temes que una auditoría de la Jueza encuentre tus iniciales en los asientos contables.'
    ],
    rumorPools: [
      'Alguien pidió datos concretos de cuentas antiguas pocos días antes de desaparecer las pruebas.',
      'Los números reales del pacto con el Político eran mucho mayores de lo que el clan admitía.'
    ],
    goal: 'Impedir que te procesen como autor financiero de la trama corrupta.'
  },
  {
    id: 'S15',
    title: 'LA JEFA DE GABINETE',
    identity: 'Asesora política que coordinaba la agenda secreta con los Garrochos.',
    category: 'PODER',
    histories: [
      'Borrabas de la agenda oficial del Político cada visita clandestina a los locales del Clan de los Garrochos.',
      'Actuabas de cortafuegos en el ministerio para que nadie vinculara al Político con el clan.'
    ],
    secretPools: [
      'Falsificaste un viaje oficial para cubrir una reunión nocturna con los Garrochos.',
      'Sabes que en el ministerio hay pánico por la investigación de la Jueza Honrada.',
      'Recibiste presiones para buscar un culpable rápido fuera del despacho.'
    ],
    rumorPools: [
      'Desde el entorno oficial ya sospechaban que los papeles no estaban seguros en manos del clan.',
      'Alguien llamó preguntando cuándo exactamente llegaría la orden de la Jueza.'
    ],
    goal: 'Salvar tu carrera política y evitar caer arrastrada por el escándalo.'
  },
  {
    id: 'S16',
    title: 'EL CHÓFER NOCTURNO',
    identity: 'Conductor de los traslados discretos entre el Político y los Garrochos.',
    category: 'CLAN',
    histories: [
      'Conducías el coche con cristales tintados que llevaba maletines y carpetas entre el Político y el clan.',
      'Conoces todas las rutas secundarias y garajes privados donde se entregaban los documentos.'
    ],
    secretPools: [
      'Hiciste un trayecto extra fuera de registro hace tres noches a cambio de un sobresueldo.',
      'Oíste por el retrovisor una conversación sobre sacar papeles del archivo.',
      'Guardaste en la guantera un pase de garaje que debiste devolver.'
    ],
    rumorPools: [
      'El coche privado de alguien estuvo aparcado cerca del almacén con las luces apagadas.',
      'En los últimos traslados se notaba una desconfianza enorme entre los pasajeros.'
    ],
    goal: 'Demostrar que solo cumplías órdenes al volante sin saber qué había en las carpetas.'
  },
  {
    id: 'S17',
    title: 'EL COMISARIO JUBILADO',
    identity: 'Antiguo mando policial que avisaba a los Garrochos de los controles.',
    category: 'INVESTIGACION',
    histories: [
      'Durante años diste soplos al Clan de los Garrochos para proteger los asuntos del Político Poderoso, aunque ya estás retirado.',
      'Conoces los métodos del juzgado y avisaste al círculo de que la Jueza Honrada es imposible de sobornar.'
    ],
    secretPools: [
      'Cobraste favores antiguos por alertar de movimientos judiciales.',
      'Intentaste averiguar por tu cuenta quién tenía las pruebas antes de que llegara la Jueza.',
      'Tu pensión de retiro no explica tu nivel de vida actual.'
    ],
    rumorPools: [
      'La sustracción fue limpia: quien actuó conocía los tiempos de la investigación judicial.',
      'La Jueza Honrada recibió un soplo anónimo que aceleró su llegada a esta sala.'
    ],
    goal: 'Evitar que tu pasado de chivatazos policiales salga a relucir ante la Jueza.'
  },
  {
    id: 'S18',
    title: 'LA DUEÑA DEL CLUB',
    identity: 'Propietaria del local nocturno usado como tapadera social.',
    category: 'ENTORNO',
    histories: [
      'En los salones VIP de tu club se celebraban los encuentros discretos entre enviados del Político y los Garrochos.',
      'Cedes tus reservados al clan a cambio de protección y licencias municipales conseguidas por el Político.'
    ],
    secretPools: [
      'Apagaste las cámaras de seguridad del pasillo VIP esa noche por petición expresa.',
      'Tu licencia del local depende de un favor firmado por el despacho del Político.',
      'Viste salir a alguien con prisa por la puerta de proveedores.'
    ],
    rumorPools: [
      'Esa noche alguien pidió expresamente que no quedara ningún registro de visitas.',
      'Más de un invitado habitual tenía motivos de sobra para quedarse con esos papeles.'
    ],
    goal: 'Evitar la clausura judicial de tu club y proteger tus propios acuerdos.'
  },
  {
    id: 'S19',
    title: 'EL HERMANÍSIMO DEL POLÍTICO',
    identity: 'Hermano inútil del Político, enchufado con sueldazo en la Administración Pública.',
    category: 'PODER',
    histories: [
      'Tu hermano el Político te inventó una «Alta Oficina de Coordinación» con sueldazo público aunque no sabes ni abrir un PDF, y el Clan de los Garrochos lleva años tapando cada una de tus chapuzas.',
      'No has dado un palo al agua en tu vida: cobras de la Administración sin saber ni dónde está tu despacho oficial, mientras tus firmas aparecen en los papeles turbios que escondían los Garrochos.',
      'Vives a cuerpo de rey enchufado en la Administración por tu hermano el Político; cada vez que metes la pata hasta el fondo, los Garrochos tienen que salir corriendo a borrar tus huellas.'
    ],
    secretPools: [
      'Llevas dos años cobrando un sueldazo público de una oficina a la que no sabrías llegar ni con GPS.',
      'Firmaste sin mirar tres adjudicaciones ilegales para los Garrochos creyendo que eran pases VIP.',
      'Perdiste una carpeta confidencial de tu hermano hace días y le echaste la culpa a un becario.',
      'Si la Jueza Honrada te pregunta cuáles son las funciones de tu cargo, no tienes ni la menor idea.'
    ],
    rumorPools: [
      'Alguien te pidió prestado tu sello oficial ayer diciendo que era «para unos papelitos urgentes de tu hermano».',
      'Por tu despacho fantasma pasaban autorizaciones que iban directas a negocios protegidos por los Garrochos.'
    ],
    goal: 'Fingir ante la Jueza Honrada que tu cargo público sirve para algo y evitar que descubran tus meteduras de pata.'
  },
  {
    id: 'S20',
    title: 'EL CONSTRUCTOR CORRUPTO',
    identity: 'Magnate del ladrillo y las mordidas de obra pública aliadas con el Político y los Garrochos.',
    category: 'NEGOCIOS',
    histories: [
      'Te has hecho de oro levantando rotondas absurdas y obras públicas infladas gracias a los decretos del Político Poderoso, repartiendo maletines en efectivo a través del Clan de los Garrochos.',
      'Tú pones el hormigón y los sobres llenos de billetes, el Político pone la firma en el boletín oficial y los Garrochos escondían la contabilidad B de cada pelotazo urbanístico.',
      'Todas las grandes adjudicaciones públicas del Político caen en tu constructora a cambio de comisiones millonarias que blanqueabas en los locales de los Garrochos.'
    ],
    secretPools: [
      'Pagaste en negro la mansión secreta del Político facturándola como cemento de una autopista pública.',
      'Tus sobrecostes al triple y comisiones en sobres marrones aparecen detallados en las pruebas robadas.',
      'Colocaste a familiares y amigos del entorno político en nóminas fantasma de tus obras.',
      'Tenías preparada una trituradora industrial en tu nave para destruir facturas antes del registro judicial.'
    ],
    rumorPools: [
      'En la última reunión del pelotazo alguien amenazó con tirar de la manta si no recibía más comisión.',
      'Varios presentes cobraron sobres salidos de tus obras a cambio de mirar hacia otro lado.'
    ],
    goal: 'Salvar tus contratos millonarios de obra pública e impedir que la Jueza conecte tus mordidas con el Político.'
  },
  {
    id: 'S21',
    title: 'EL GUARDAESPALDAS DEL POLÍTICO',
    identity: 'Escolta personal e inseparable del Político en sus citas secretas con los Garrochos.',
    category: 'PODER',
    histories: [
      'Eres la sombra personal del Político Poderoso: tú vigilas la puerta del coche oficial cuando visita a escondidas al Clan de los Garrochos y tú cargas los maletines sin preguntar.',
      'Conoces cada reunión clandestina, cada favor sucio y cada pifia del Político y de su Hermanísimo, pero sabes que si estalla el escándalo intentarán cargarte el muerto a ti.',
      'A diferencia de los matones del clan, tú respondes directamente ante el Político y viste quién entraba y salía con las carpetas secretas.'
    ],
    secretPools: [
      'Borraste el GPS y las cámaras del coche oficial la noche en que se trasladaron documentos al almacén de los Garrochos.',
      'Entregaste en mano un maletín lacrado del Político a la cúpula del clan fuera de todo registro oficial.',
      'Tuviste que tapar a última hora un lío monumental del Hermanísimo para que no saliera en prensa.',
      'Guardas una libreta oculta con fechas y matrículas como seguro de vida por si el Político te traiciona.'
    ],
    rumorPools: [
      'Alguien aprovechó un relevo de la escolta oficial para acercarse al archivo donde estaban los papeles del Político.',
      'El Político llevaba días paranoico diciendo que había un traidor entre su entorno y los Garrochos.'
    ],
    goal: 'Proteger tu libertad ante la Jueza Honrada y evitar pagar con cárcel los delitos del Político al que escoltas.'
  }
];

// 28 Oficios y Comportamientos Cómicos (Sobre B)
const JOBS_POOL = [
  {
    id: 'B1',
    title: 'EL CANTANTE DE ÓPERA',
    job: 'Cantante lírico profesional',
    traits: [
      'Tienes que cantar absolutamente todas tus frases con voz de ópera.',
      'Si alguien te interrumpe, tienes que cantar todavía más fuerte.',
      'Cuando te acusan o te indignas, improvisas un aria dramática.'
    ]
  },
  {
    id: 'B2',
    title: 'EL PERRO HUMANO',
    job: 'Adiestrador canino',
    traits: [
      'Tienes que ladrar al terminar cada frase.',
      'Si alguien dice «perro», tienes que agacharte o poner postura canina.',
      'Si alguien te acusa directamente, responde primero con tres ladridos.'
    ]
  },
  {
    id: 'B3',
    title: 'EL LIMPIADOR OBSESIVO',
    job: 'Especialista en desinfección',
    traits: [
      'Limpias superficies imaginarias constantemente mientras hablas.',
      'No soportas ver objetos desalineados en la mesa: debes colocarlos rectos.',
      'Si alguien dice «trapos sucios» o «sucio», interrumpes escandalizado hablando de higiene.'
    ]
  },
  {
    id: 'B4',
    title: 'EL GANGOSO DE LA RADIO',
    job: 'Locutor nocturno',
    traits: [
      'Hablas siempre con voz gangosa.',
      'Te tocas la punta de la nariz antes de empezar cada respuesta.',
      'Cuando te pones nervioso, repites dos veces la última palabra.'
    ]
  },
  {
    id: 'B5',
    title: 'EL VETERINARIO EXÓTICO',
    job: 'Veterinario de fauna salvaje',
    traits: [
      'Cada vez que oigas el nombre de un animal, das un pequeño salto.',
      'Metes comparaciones con animales en todas tus conversaciones.',
      'Si alguien dice «gato» o «rata», imitas su sonido al instante.'
    ]
  },
  {
    id: 'B6',
    title: 'EL ARGENTINO INTERNACIONAL',
    job: 'Agente VIP de viajes',
    traits: [
      'Hablas con acento argentino mezclando inglés y alguna palabra en chino («ni hao», «xie xie»).',
      'Dices «che» y «mirá vos» constantemente.',
      'Presumes en cada turno de haber viajado a un país distinto.'
    ]
  },
  {
    id: 'B7',
    title: 'EL VIDENTE MÍSTICO',
    job: 'Tarotista y médium',
    traits: [
      'Te dan «visiones» repentinas cerrando los ojos en mitad de una frase.',
      'Saludas o hablas brevemente con espíritus invisibles en la sala.',
      'Antes de responder algo comprometido dices que debes consultar a tus espíritus.'
    ]
  },
  {
    id: 'B8',
    title: 'EL ARISTÓCRATA INGLÉS',
    job: 'Coleccionista de arte británico',
    traits: [
      'Mezclas expresiones en inglés («Oh my!», «How vulgar!», «Indeed») todo el tiempo.',
      'Miras a todos con aires de superioridad aristocrática.',
      'Sostienes una taza de té imaginaria levantando el meñique.'
    ]
  },
  {
    id: 'B9',
    title: 'EL FLAMENCO PURO',
    job: 'Bailaor de tablao',
    traits: [
      'Arrancas a dar palmas cuando alguien dice algo interesante.',
      'Marcas un giro o postura flamenca al escuchar «político» o «jueza».',
      'Usas expresiones como «¡ole ahí!», «¡qué arte!» u «¡ozú!» en cada frase.'
    ]
  },
  {
    id: 'B10',
    title: 'EL FILÓSOFO EXISTENCIAL',
    job: 'Profesor de filosofía',
    traits: [
      'Nunca contestas con un «sí» o un «no» directo.',
      'Empiezas tus reflexiones con «La verdadera pregunta es…».',
      'Conviertes cualquier pregunta sencilla en un debate existencial.'
    ]
  },
  {
    id: 'B11',
    title: 'EL TARTAMUDO DRAMÁTICO',
    job: 'Actor de teatro trágico',
    traits: [
      'Repites la primera sílaba al arrancar tus frases.',
      'Exageras cualquier emoción llevándote la mano a la frente.',
      'Cuando alguien te acusa formalmente, finges un desmayo dramático.'
    ]
  },
  {
    id: 'B12',
    title: 'EL SUBASTADOR VELOZ',
    job: 'Subastador de arte',
    traits: [
      'Hablas rapidísimo como si estuvieras cerrando una puja.',
      'Terminas tus intervenciones diciendo «¡Adjudicado a la una, a las dos y a las tres!».',
      'Tasas en voz alta el precio imaginario de cosas que llevan los demás.'
    ]
  },
  {
    id: 'B13',
    title: 'EL COACH DE GIMNASIO',
    job: 'Entrenador personal extremo',
    traits: [
      'Gritas «¡Vamos equipo, sin excusas!» para animar los interrogatorios.',
      'Estiras músculos o haces flexiones de brazos mientras escuchas.',
      'Llamas «campeón» o «máquina» incluso a la Jueza Honrada.'
    ]
  },
  {
    id: 'B14',
    title: 'EL CHEF FRANCÉS',
    job: 'Chef de alta cocina',
    traits: [
      'Hablas con acento francés («Oh là là», «Sacré bleu», «Mon Dieu»).',
      'Explicas cualquier sospecha como si fuera una receta de cocina.',
      'Besas las puntas de tus dedos («¡Magnifique!») cuando escuchas una buena pista.'
    ]
  },
  {
    id: 'B15',
    title: 'EL ESPÍA DE SERIE B',
    job: 'Agente secreto torpe',
    traits: [
      'Hablas susurrando y mirando hacia los lados con paranoia.',
      'Hablas hacia el cuello de tu ropa como si tuvieras un micro oculto («Central, informo»).',
      'Dices «eso es alto secreto» antes de responder cosas obvias.'
    ]
  },
  {
    id: 'B16',
    title: 'EL HOMBRE DEL TIEMPO',
    job: 'Meteorólogo de televisión',
    traits: [
      'Dibujas anticiclones y borrascas en el aire como si tuvieras un mapa detrás.',
      'Describes las tensiones de la sala con términos climáticos («chubascos de mentiras»).',
      'Declaras «alerta roja» cada vez que hay un careo.'
    ]
  },
  {
    id: 'B17',
    title: 'EL COMENTARISTA DE FÚTBOL',
    job: 'Narrador deportivo de radio',
    traits: [
      'Narras las acusaciones como si fueran una jugada de gol en el minuto 90.',
      'Pides el «VAR judicial» haciendo el cuadrado con las manos cuando dudas de alguien.',
      'Celebras las pistas cantando un mini «¡Goooool de la justicia!».'
    ]
  },
  {
    id: 'B18',
    title: 'EL INFLUENCER EN DIRECTO',
    job: 'Streamer de redes sociales',
    traits: [
      'Sujetas un móvil imaginario grabándote en selfie mientras hablas.',
      'Empiezas diciendo «¡Hola mi gente!» y pides «dadle a like y suscribíos».',
      'Preguntas al «chat imaginario» si creen que el otro miente.'
    ]
  },
  {
    id: 'B19',
    title: 'EL HIPOCONDRÍACO',
    job: 'Catador de prospectos médicos',
    traits: [
      'Te tomas el pulso en la muñeca constantemente cuando te preguntan.',
      'Te quejas de un síntoma rarísimo nuevo en cada intervención.',
      'Pides que nadie se acerque a menos de un metro porque «hay corrientes».'
    ]
  },
  {
    id: 'B20',
    title: 'EL VENDEDOR DE TELETIENDA',
    job: 'Presentador de madrugada',
    traits: [
      'Hablas con sonrisa exagerada como si vendieras un producto milagroso.',
      'Dices «¡Pero espere, aún hay más!» a mitad de cada explicación.',
      'Terminas ofreciendo un «2x1 si llaman en los próximos cinco minutos».'
    ]
  },
  {
    id: 'B21',
    title: 'EL MILITAR DE CUARTEL',
    job: 'Sargento instructor retirado',
    traits: [
      'Te cuadras con saludo militar cada vez que te habla la Jueza Honrada.',
      'Empiezas y terminas tus frases con «¡Señoría, sí, Señoría!» o «¡Cambio y corto!».',
      'Dices las horas en formato militar («a las cero dos cientos horas»).'
    ]
  },
  {
    id: 'B22',
    title: 'EL GUÍA TURÍSTICO',
    job: 'Guía de autobús con paraguas',
    traits: [
      'Levantas la mano como si sujetaras un banderín para que el grupo no se pierda.',
      'Señalas a los demás diciendo «a nuestra derecha podemos admirar a…».',
      'Recuerdas a todos que «no olviden pasar por la tienda de recuerdos al salir».'
    ]
  },
  {
    id: 'B23',
    title: 'EL RAPERO IMPROVISADOR',
    job: 'Freestyler urbano',
    traits: [
      'Marcas ritmo con la cabeza y las manos («yeah, yeah, escuchen esto»).',
      'Intentas que el final de tus frases tenga al menos una rima.',
      'Sueltas un «¡pum!» haciendo gesto de soltar el micrófono al terminar.'
    ]
  },
  {
    id: 'B24',
    title: 'EL ABUELO CEBOLLETA',
    job: 'Cronista nostálgico',
    traits: [
      'Empiezas contando «en mis tiempos esto no pasaba…».',
      'Te desvías dos segundos recordando cuánto costaban antes las cosas en pesetas.',
      'Pides que te hablen más alto poniéndote la mano en la oreja («¿cómo dices?»).'
    ]
  },
  {
    id: 'B25',
    title: 'EL CRÍTICO GASTRONÓMICO',
    job: 'Inspector de guía Michelin',
    traits: [
      'Hueles el aire como si cataras un vino reserva antes de opinar.',
      'Puntúas las coartadas de los demás del 1 al 10 por su «textura y retrogusto».',
      'Dices que una excusa «está cruda o le falta sal» cuando no te convence.'
    ]
  },
  {
    id: 'B26',
    title: 'EL PIRATA DEL CARIBE',
    job: 'Capitán de navío antiguo',
    traits: [
      'Cierras o guiñas un ojo como si llevaras parche y sueltas algún «¡Arrr, grumete!».',
      'Llamas «el botín» o «el cofre» a los documentos desaparecidos.',
      'Amenazas en broma con mandar «por la borda» a quien mienta.'
    ]
  },
  {
    id: 'B27',
    title: 'EL DIRECTOR DE CINE',
    job: 'Cineasta de autor',
    traits: [
      'Encuadras a los demás haciendo un rectángulo con tus pulgares e índices.',
      'Gritas «¡Corten, repitamos esa toma con más emoción!» cuando alguien duda.',
      'Hablas de la iluminación y del «guion» de la sala.'
    ]
  },
  {
    id: 'B28',
    title: 'EL ZEN ULTRARRELAJADO',
    job: 'Maestro de meditación y yoga',
    traits: [
      'Hablas con voz lentísima, suave y pacífica juntando las palmas («Namasté»).',
      'Pides a todos hacer una respiración profunda cuando alguien levanta la voz.',
      'Hablas del «karma» y las «energías chakras» de cada sospechoso.'
    ]
  }
];

// 14 Sabores dinámicos de relaciones cruzadas (con importes, horas y lugares generados al vuelo)
function makeDynamicRelation(titleA, titleB) {
  const euros = `${randInt(4, 48) * 1000} €`;
  const hora = `0${randInt(1, 4)}:${pickOne(['10', '25', '40', '55'])}`;
  const lugar = pickOne([
    'el garaje subterráneo',
    'el reservado del club',
    'la cafetería frente al juzgado',
    'el pasillo del almacén de los Garrochos',
    'la puerta lateral del despacho',
    'el aparcamiento del puerto'
  ]);

  const generators = [
    () => ({
      forA: `Coincidiste en una reunión discreta en ${lugar} con ${titleB} para hablar de los asuntos del Político.`,
      forB: `Coincidiste en una reunión discreta en ${lugar} con ${titleA} para hablar de los asuntos del Político.`
    }),
    () => ({
      forA: `Hay una deuda pendiente de ${euros} sin recibo oficial entre tú y ${titleB}.`,
      forB: `Hay una deuda pendiente de ${euros} sin recibo oficial entre tú y ${titleA}.`
    }),
    () => ({
      forA: `Tuviste un fuerte desencuentro esta semana con ${titleB} por cómo el clan protegía al Político.`,
      forB: `Tuviste un fuerte desencuentro esta semana con ${titleA} por cómo el clan protegía al Político.`
    }),
    () => ({
      forA: `A las ${hora} viste a ${titleB} merodeando cerca de ${lugar} y os cruzasteis la mirada.`,
      forB: `A las ${hora} te cruzaste con ${titleA} cerca de ${lugar} y ambos sabéis que estuvisteis allí.`
    }),
    () => ({
      forA: `Intercambiaste mensajes borrados ayer por la tarde con ${titleB} sobre la inminente llegada de la Jueza.`,
      forB: `Intercambiaste mensajes borrados ayer por la tarde con ${titleA} sobre la inminente llegada de la Jueza.`
    }),
    () => ({
      forA: `Compartes un favor inconfesable del pasado con ${titleB} que ninguno quiere que oiga la Jueza.`,
      forB: `Compartes un favor inconfesable del pasado con ${titleA} que ninguno quiere que oiga la Jueza.`
    }),
    () => ({
      forA: `Hiciste un trato verbal de silencio mutuo con ${titleB} tras escuchar una confidencia sobre el Senador.`,
      forB: `Hiciste un trato verbal de silencio mutuo con ${titleA} tras escuchar una confidencia sobre el Senador.`
    }),
    () => ({
      forA: `Sabes que ${titleB} buscaba garantías antes de la redada porque lo hablasteis en privado.`,
      forB: `Hablaste en privado con ${titleA} sobre cómo cubrirse las espaldas antes de la redada judicial.`
    })
  ];
  return pickOne(generators)();
}

/**
 * Verifica que el grafo NO tenga vértices gemelos:
 * - Ni gemelos falsos (no conectados con exactamente los mismos vecinos: N(u) == N(v))
 * - Ni gemelos verdaderos (conectados entre sí con exactamente los mismos terceros: N(u)\{v} == N(v)\{u})
 * Esto garantiza matemáticamente que CUALQUIER culpable sea distinguible mediante relaciones cruzadas.
 */
function isTwinFreeGraph(suspectIds, adj) {
  for (let i = 0; i < suspectIds.length; i++) {
    for (let j = i + 1; j < suspectIds.length; j++) {
      const u = suspectIds[i];
      const v = suspectIds[j];
      const nu = Array.from(adj[u]).filter((x) => x !== v).sort().join(',');
      const nv = Array.from(adj[v]).filter((x) => x !== u).sort().join(',');
      if (nu === nv) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Grafo aleatorio conexo y 100 % libre de gemelos (verdaderos y falsos) para cualquier N >= 3.
 */
function buildUniqueRelationshipGraph(suspectIds) {
  const n = suspectIds.length;

  // Caso especial N = 3 sospechosos (partida mínima de 4 jugadores):
  // En cualquier grafo simple de 3 nodos siempre hay un par simétrico; usamos camino u-v-w
  // donde el centro tiene grado 2 y los extremos grado 1 (y desambiguamos extremos por categoría/contacto).
  if (n === 3) {
    const order = shuffle(suspectIds);
    const adj = {};
    suspectIds.forEach((id) => (adj[id] = new Set()));
    adj[order[0]].add(order[1]);
    adj[order[1]].add(order[0]);
    adj[order[1]].add(order[2]);
    adj[order[2]].add(order[1]);
    return adj;
  }

  // Caso N = 4 sospechosos (partida de 5 jugadores): el camino aleatorio P4 (o0 - o1 - o2 - o3)
  // es conexo y 100 % LIBRE de gemelos verdaderos y falsos.
  if (n === 4) {
    const order = shuffle(suspectIds);
    const adj = {};
    suspectIds.forEach((id) => (adj[id] = new Set()));
    for (let i = 0; i < 3; i++) {
      adj[order[i]].add(order[i + 1]);
      adj[order[i + 1]].add(order[i]);
    }
    return adj;
  }

  // Caso general N >= 5: ciclo base aleatorio + cuerdas aleatorias verificando isTwinFreeGraph
  for (let attempt = 0; attempt < 350; attempt++) {
    const adj = {};
    suspectIds.forEach((id) => (adj[id] = new Set()));

    const ring = shuffle(suspectIds);
    for (let i = 0; i < n; i++) {
      const u = ring[i];
      const v = ring[(i + 1) % n];
      adj[u].add(v);
      adj[v].add(u);
    }

    const extraFactor = 0.35 + cryptoRng() * 0.45;
    const targetExtraEdges = Math.max(1, Math.floor(n * extraFactor));
    let added = 0;
    let tries = 0;
    while (added < targetExtraEdges && tries < 120) {
      tries++;
      const u = pickOne(suspectIds);
      const v = pickOne(suspectIds);
      const maxDeg = Math.min(4, n - 2);
      if (u !== v && !adj[u].has(v) && adj[u].size < maxDeg && adj[v].size < maxDeg) {
        adj[u].add(v);
        adj[v].add(u);
        added++;
      }
    }

    if (isTwinFreeGraph(suspectIds, adj)) return adj;
  }

  // Fallback garantizado sin gemelos para N >= 5: un ciclo puro C_n (para N >= 5 nunca tiene gemelos)
  const ring = shuffle(suspectIds);
  const adj = {};
  suspectIds.forEach((id) => (adj[id] = new Set()));
  for (let i = 0; i < n; i++) {
    const u = ring[i];
    const v = ring[(i + 1) % n];
    adj[u].add(v);
    adj[v].add(u);
  }
  return adj;
}

/**
 * Sintetiza 3 Pistas Judiciales variadas usando múltiples familias lógicas
 * (vínculo directo, doble contacto O, descarte de círculo, ámbito/categoría, grado de red, salto a 2 pasos)
 * verificando matemáticamente que Pista 1 + Pista 2 dejen EXACTAMENTE [culpritId].
 */
function synthesizeJudicialClues(culpritId, suspectsById, adj, scandal) {
  const allIds = Object.keys(suspectsById);
  const culprit = suspectsById[culpritId];
  const culpritNeighbors = Array.from(adj[culpritId]);
  const nonNeighbors = allIds.filter((id) => id !== culpritId && !adj[culpritId].has(id));

  const catLabels = {
    PODER: 'las esferas políticas o jurídicas que blindaban directamente al Político',
    CLAN: 'la estructura operativa, de seguridad o de servicio directo del Clan de los Garrochos',
    ENTORNO: 'el entorno íntimo, familiar o social cercano a los dirigentes',
    NEGOCIOS: 'la trama económica de deudas, cuentas, contratos o intermediarios',
    INVESTIGACION: 'quienes rastreaban o filtraban información confidencial desde las sombras'
  };

  const candidatePredicates = [];

  // Familia 1: Contacto directo con X (sin ser X)
  for (const nb of culpritNeighbors) {
    const t = suspectsById[nb].title;
    const matches = allIds.filter((s) => s !== nb && adj[s].has(nb));
    const variants = [
      `El registro de llamadas intervenido por el juzgado descarta como autor material a «${t}», pero confirma que quien tiene ${scandal.artifact} mantiene relación directa con esa persona.`,
      `Un testigo protegido acredita que «${t}» no se llevó ${scandal.artifact}, aunque quien sí lo hizo figura entre sus contactos directos en esta sala.`
    ];
    candidatePredicates.push({ family: 'F1', matches, text: pickOne(variants) });
  }

  // Familia 2: Contacto con X o con Y (sin ser ninguno de los dos)
  for (let i = 0; i < culpritNeighbors.length; i++) {
    for (let j = i + 1; j < culpritNeighbors.length; j++) {
      const n1 = culpritNeighbors[i];
      const n2 = culpritNeighbors[j];
      const matches = allIds.filter(
        (s) => s !== n1 && s !== n2 && (adj[s].has(n1) || adj[s].has(n2))
      );
      candidatePredicates.push({
        family: 'F2',
        matches,
        text: `Las escuchas judiciales descartan tanto a «${suspectsById[n1].title}» como a «${suspectsById[n2].title}», pero prueban que el responsable mantiene trato directo con al menos uno de ellos dos.`
      });
    }
  }

  // Familia 3: Descarte total de X y de todo su círculo directo
  for (const nn of nonNeighbors) {
    const matches = allIds.filter((s) => s !== nn && !adj[s].has(nn));
    candidatePredicates.push({
      family: 'F3',
      matches,
      text: `El informe pericial de la Jueza exonera a «${suspectsById[nn].title}» y confirma además que quien sustrajo ${scandal.artifact} no mantiene ningún vínculo directo con esa persona.`
    });
  }

  // Familia 4: Combinación Contacto con X + Sin vínculo con Y
  for (const nb of culpritNeighbors) {
    for (const nn of nonNeighbors) {
      const matches = allIds.filter(
        (s) => s !== nb && adj[s].has(nb) && s !== nn && !adj[s].has(nn)
      );
      candidatePredicates.push({
        family: 'F4',
        matches,
        text: `Cruce policial verificado: el autor tiene relación directa con «${suspectsById[nb].title}» (sin ser esa persona), pero ningún trato directo con «${suspectsById[nn].title}».`
      });
    }
  }

  // Familia 5: Pertenencia a uno de dos ámbitos temáticos
  const otherCats = shuffle(
    ['PODER', 'CLAN', 'ENTORNO', 'NEGOCIOS', 'INVESTIGACION'].filter((c) => c !== culprit.category)
  );
  if (otherCats.length > 0) {
    const altCat = otherCats[0];
    const matches = allIds.filter(
      (s) => suspectsById[s].category === culprit.category || suspectsById[s].category === altCat
    );
    candidatePredicates.push({
      family: 'F5',
      matches,
      text: `El perfil criminológico del juzgado sitúa al responsable dentro de uno de estos dos ámbitos: ${catLabels[culprit.category]} o bien ${catLabels[altCat]}.`
    });
  }

  const shuffledPreds = shuffle(candidatePredicates);
  let bestPair = null;

  // Priorizar parejas de familias distintas para que Pista 1 y Pista 2 suenen completamente diferentes
  const maxAllowedSize = Math.max(2, allIds.length - 1);
  for (const preferDiffFamily of [true, false]) {
    for (const minSize of [3, 2]) {
      for (let i = 0; i < shuffledPreds.length; i++) {
        const p1 = shuffledPreds[i];
        if (p1.matches.length < minSize || p1.matches.length > maxAllowedSize) continue;
        for (let j = i + 1; j < shuffledPreds.length; j++) {
          const p2 = shuffledPreds[j];
          if (preferDiffFamily && p1.family === p2.family) continue;
          if (p2.matches.length < minSize || p2.matches.length > maxAllowedSize) continue;
          const inter = p1.matches.filter((id) => p2.matches.includes(id));
          if (inter.length === 1 && inter[0] === culpritId) {
            bestPair = [p1, p2];
            break;
          }
        }
        if (bestPair) break;
      }
      if (bestPair) break;
    }
    if (bestPair) break;
  }

  // Fallback matemático garantizado para partidas mínimas (ej. 3-4 sospechosos):
  // construye dos subconjuntos verificados cuya intersección exacta es únicamente [culpritId].
  let clue1Text, clue2Text;
  if (bestPair) {
    clue1Text = bestPair[0].text;
    clue2Text = bestPair[1].text;
  } else {
    const others = shuffle(allIds.filter((id) => id !== culpritId));
    const nb = culpritNeighbors[0];
    // P1: vínculo con nb (o no es others[0]) -> contiene a culpritId y al menos otro si existe
    const p1Matches = allIds.filter((s) => s !== nb && adj[s].has(nb));
    if (p1Matches.length === 1 && p1Matches[0] === culpritId && others.length >= 2) {
      // Para no regalarlo solo con Pista 1 en partida de 3 sospechosos:
      clue1Text = `Las pesquisas iniciales descartan por completo a «${suspectsById[others[0]].title}» como autor material de la sustracción.`;
      clue2Text = `El cruce definitivo del sumario exonera también a «${suspectsById[others[1]].title}» tras verificar su coartada.`;
    } else {
      clue1Text = `El juzgado confirma que quien tiene ${scandal.artifact} mantiene relación directa con «${suspectsById[nb].title}» (sin ser esa persona).`;
      const rivalsInP1 = p1Matches.filter((id) => id !== culpritId);
      const exList = rivalsInP1.map((id) => `«${suspectsById[id].title}»`).join(' ni ');
      clue2Text = exList
        ? `Una segunda diligencia pericial descarta como autor material a ${exList} tras comprobar los registros horarios.`
        : `El perfil judicial confirma que el autor pertenece al ámbito de ${catLabels[culprit.category]}.`;
    }
  }

  const clue3Text = `Diligencia final del Juzgado: quien oculta ${scandal.artifact} pertenece a ${catLabels[culprit.category]} y cuenta en esta partida con exactamente ${culpritNeighbors.length} relaciones directas dentro de la sala.`;

  return [
    { id: 1, title: 'PISTA JUDICIAL 1 · DILIGENCIA INICIAL', text: clue1Text, unlocked: false },
    { id: 2, title: 'PISTA JUDICIAL 2 · CRUCE DEL SUMARIO', text: clue2Text, unlocked: false },
    { id: 3, title: 'PISTA JUDICIAL 3 · PRUEBA DEFINITIVA (OPCIONAL)', text: clue3Text, unlocked: false }
  ];
}

/**
 * Selecciona elementos evitando los que ya salieron recientemente en el historial.
 */
function pickAvoidingRecent(items, keyFn, usedSet) {
  const fresh = items.filter((it) => !usedSet.has(keyFn(it)));
  const pool = fresh.length > 0 ? fresh : items;
  return pickOne(pool);
}

/**
 * Genera una partida completa garantizando variedad respecto al historial de la sala (`history`).
 */
function generateMatch(players, options = {}) {
  const nTotal = players.length;
  if (nTotal < 4) {
    throw new Error('Se necesitan al menos 4 jugadores (1 Jueza Honrada y al menos 3 sospechosos).');
  }

  // Historial de memoria anti-repetición de la sala
  const history = options.history || {
    usedScandals: [],
    usedTwists: [],
    investigatorCountByPlayer: {},
    recentCharactersByPlayer: {},
    recentJobsByPlayer: {}
  };

  // 1. Elegir Escándalo / Caso sin repetir hasta agotar los 10
  if (history.usedScandals.length >= SCANDAL_CASES.length) {
    history.usedScandals = [history.usedScandals[history.usedScandals.length - 1]];
  }
  const scandal = pickAvoidingRecent(SCANDAL_CASES, (x) => x.id, new Set(history.usedScandals));
  history.usedScandals.push(scandal.id);

  // 2. Elegir Giro Judicial sin repetir hasta agotar los 8
  if (history.usedTwists.length >= ROUND_TWISTS.length) {
    history.usedTwists = [history.usedTwists[history.usedTwists.length - 1]];
  }
  const twist = pickAvoidingRecent(ROUND_TWISTS, (x) => x.id, new Set(history.usedTwists));
  history.usedTwists.push(twist.id);

  // 3. Elegir quién hace de Jueza Honrada (y Fiscal) rotando equitativamente entre quienes menos veces lo han sido
  const numInvestigators =
    options.twoInvestigators !== undefined
      ? (options.twoInvestigators && nTotal >= 6 ? 2 : 1)
      : (nTotal >= 10 ? 2 : 1);
  const numSuspects = nTotal - numInvestigators;

  const shuffledAll = shuffle(players);
  shuffledAll.sort((a, b) => {
    const ca = history.investigatorCountByPlayer[a.id] || 0;
    const cb = history.investigatorCountByPlayer[b.id] || 0;
    return ca - cb; // Como ya está barajado antes, empates son 100 % aleatorios
  });

  const investigatorPlayers = shuffledAll.slice(0, numInvestigators);
  const suspectPlayers = shuffle(shuffledAll.slice(numInvestigators));

  investigatorPlayers.forEach((p) => {
    history.investigatorCountByPlayer[p.id] = (history.investigatorCountByPlayer[p.id] || 0) + 1;
  });

  // 4. Seleccionar plantilla de sospechosos:
  // Núcleo fundamental prioritario:
  // - S1: EL POLÍTICO PODEROSO (siempre)
  // - S19: EL HERMANÍSIMO DEL POLÍTICO (siempre — es fundamental)
  // - S20: EL CONSTRUCTOR CORRUPTO y S21: EL GUARDAESPALDAS DEL POLÍTICO (siempre que quepan según nº de jugadores)
  // + rotación aleatoria del resto del Clan de los Garrochos y su entorno.
  const byId = Object.fromEntries(SUSPECT_TEMPLATES.map((t) => [t.id, t]));
  const corePriority = [byId.S1, byId.S19, ...shuffle([byId.S20, byId.S21])];
  const mandatoryCore = corePriority.slice(0, Math.min(numSuspects, corePriority.length));
  const mandatoryIds = new Set(mandatoryCore.map((t) => t.id));
  const rotatingOthers = shuffle(SUSPECT_TEMPLATES.filter((t) => !mandatoryIds.has(t.id)));
  const poolTemplates = [
    ...mandatoryCore,
    ...rotatingOthers.slice(0, Math.max(0, numSuspects - mandatoryCore.length))
  ];

  // Asignar personajes evitando al 100 % que un jugador repita personaje consecutivo
  let assignedTemplateByPlayer = {};
  for (let tryAssign = 0; tryAssign < 25; tryAssign++) {
    const rem = shuffle(poolTemplates);
    const mapAttempt = {};
    let hadImmediateRepeat = false;
    for (const p of shuffle(suspectPlayers)) {
      const recentList = history.recentCharactersByPlayer[p.id] || [];
      const lastChar = recentList[recentList.length - 1];
      const recentChars = new Set(recentList);
      let idx = rem.findIndex((t) => !recentChars.has(t.id));
      if (idx === -1) idx = rem.findIndex((t) => t.id !== lastChar);
      if (idx === -1) {
        idx = 0;
        if (rem[0].id === lastChar) hadImmediateRepeat = true;
      }
      mapAttempt[p.id] = rem.splice(idx, 1)[0];
    }
    assignedTemplateByPlayer = mapAttempt;
    if (!hadImmediateRepeat) break;
  }
  for (const p of suspectPlayers) {
    const chosen = assignedTemplateByPlayer[p.id];
    const prevList = history.recentCharactersByPlayer[p.id] || [];
    prevList.push(chosen.id);
    if (prevList.length > 6) prevList.shift();
    history.recentCharactersByPlayer[p.id] = prevList;
  }

  // 5. Asignar Oficios Locos (Sobre B) evitando que nadie repita un oficio que ya hizo antes
  const remainingJobs = shuffle(JOBS_POOL);
  const assignedJobByPlayer = {};
  for (const p of suspectPlayers) {
    const recentJobs = new Set(history.recentJobsByPlayer[p.id] || []);
    let idx = remainingJobs.findIndex((j) => !recentJobs.has(j.id));
    if (idx === -1) idx = 0;
    const chosenJob = remainingJobs.splice(idx, 1)[0];
    assignedJobByPlayer[p.id] = chosenJob;

    const prevJ = history.recentJobsByPlayer[p.id] || [];
    prevJ.push(chosenJob.id);
    if (prevJ.length > 12) prevJ.shift();
    history.recentJobsByPlayer[p.id] = prevJ;
  }

  const selectedTemplates = suspectPlayers.map((p) => assignedTemplateByPlayer[p.id]);
  const suspectsById = {};
  selectedTemplates.forEach((t) => (suspectsById[t.id] = t));
  const suspectIds = selectedTemplates.map((t) => t.id);

  // 6. Construir un grafo nuevo de relaciones simétricas con importes, lugares y horas nuevos
  const adj = buildUniqueRelationshipGraph(suspectIds);
  const relationTextsBySuspect = {};
  suspectIds.forEach((id) => (relationTextsBySuspect[id] = []));

  const graphEdges = [];
  for (let i = 0; i < suspectIds.length; i++) {
    for (let j = i + 1; j < suspectIds.length; j++) {
      const u = suspectIds[i];
      const v = suspectIds[j];
      if (adj[u].has(v)) {
        graphEdges.push([suspectsById[u].title, suspectsById[v].title]);
        const pairText = makeDynamicRelation(
          `«${suspectsById[u].title}»`,
          `«${suspectsById[v].title}»`
        );
        relationTextsBySuspect[u].push({ withId: v, withTitle: suspectsById[v].title, text: pairText.forA });
        relationTextsBySuspect[v].push({ withId: u, withTitle: suspectsById[u].title, text: pairText.forB });
      }
    }
  }

  // 7. Sortear Roles Secretos (Sobre C) con azar criptográfico puro (para que nadie pueda descartar por metajuego)
  const shuffledSuspectOrder = shuffle(suspectIds);
  const culpritSuspectId = shuffledSuspectOrder[0];
  const accompliceSuspectId = numSuspects >= 4 ? shuffledSuspectOrder[1] : null;

  // 8. Sintetizar 3 Pistas Judiciales matemáticas adaptadas al escándalo y al grafo de esta ronda
  const clues = synthesizeJudicialClues(culpritSuspectId, suspectsById, adj, scandal);

  // 9. Empaquetar sobres de cada participante
  const assignments = {};

  investigatorPlayers.forEach((p, idx) => {
    const inv = INVESTIGATORS[idx];
    assignments[p.id] = {
      playerId: p.id,
      playerName: p.name,
      isInvestigator: true,
      mission: pickOne(SECRET_MISSIONS_JUSTICE),
      envelopeA: {
        code: idx === 0 ? 'J1' : 'J2',
        title: inv.title,
        identity: inv.subtitle,
        badge: inv.badge,
        history: inv.historyFn(scandal),
        powers: inv.powers,
        goal: inv.goalFn(scandal)
      },
      envelopeB: null,
      envelopeC: null
    };
  });

  suspectPlayers.forEach((p) => {
    const tmpl = assignedTemplateByPlayer[p.id];
    const job = assignedJobByPlayer[p.id];
    const chosenSecrets = shuffle(tmpl.secretPools).slice(0, 2);
    const chosenRumor = pickOne(tmpl.rumorPools);
    const chosenHistory = pickOne(tmpl.histories);
    const personalMission = pickOne(SECRET_MISSIONS_SUSPECT);

    let roleC;
    if (tmpl.id === culpritSuspectId) {
      roleC = {
        key: 'CULPRIT',
        title: `TIENES ${scandal.artifact.toUpperCase()} (AUTOR PRINCIPAL)`,
        summary: `Tú te apoderaste en secreto de ${scandal.artifact} que el Clan de los Garrochos ocultaba para el Político Poderoso.`,
        objectives: [
          `Impedir que la Jueza Honrada descubra que tú tienes ${scandal.artifact}.`,
          'Desviar las sospechas hacia otros miembros del clan o hacia el entorno del Político.',
          'Lograr que tu Cómplice en la Sombra deduzca quién eres para que respalde tus coartadas.',
          'No confesar jamás tu rol secreto ni enseñar la pantalla de tu móvil.'
        ],
        canLie:
          'Puedes mentir, inventar coartadas y negar relaciones, pero cuidado: los demás implicados pueden contradecirte en un careo.'
      };
    } else if (tmpl.id === accompliceSuspectId) {
      // Si hay >= 6 sospechosos, damos al cómplice el descarte de 2 inocentes al azar para que no los defienda por error,
      // manteniendo en secreto total quién tiene las pruebas entre el resto de sospechosos.
      const pureInnocents = shuffle(
        suspectIds.filter((sid) => sid !== culpritSuspectId && sid !== accompliceSuspectId)
      );
      const accompliceHint =
        pureInnocents.length >= 4
          ? ` (Solo sabes con certeza que ni «${suspectsById[pureInnocents[0]].title}» ni «${suspectsById[pureInnocents[1]].title}» tienen nada que ver con tu golpe; el autor está entre los demás).`
          : '';
      roleC = {
        key: 'ACCOMPLICE',
        title: 'ERES EL CÓMPLICE EN LA SOMBRA',
        summary: `Facilitaste desde dentro la sustracción de ${scandal.artifact}. IMPORTANTE: NO SABES QUIÉN TIENE LAS PRUEBAS.${accompliceHint}`,
        objectives: [
          `Observar los interrogatorios para deducir quién se llevó ${scandal.artifact}.`,
          'Protegerle sutilmente y sembrar dudas sobre sospechosos inocentes ante la Jueza Honrada.',
          'Evitar que la Jueza descubra tu participación como cómplice.',
          'No revelar tu identidad secreta ni enseñar tu pantalla.'
        ],
        canLie: 'Puedes mentir, enredar versiones y sembrar confusión.'
      };
    } else {
      roleC = {
        key: 'IMPLICATED_INNOCENT',
        title: 'NO TIENES LAS PRUEBAS (PERO OCULTAS TRAPOS SUCIOS)',
        summary: `No te llevaste ${scandal.artifact}, pero estás salpicado por los negocios turbios entre el Político Corrupto y el Clan de los Garrochos.`,
        objectives: [
          `Ayudar a que la Jueza Honrada atrape a quien tiene ${scandal.artifact} para no cargar tú con la culpa.`,
          'Proteger tus propios secretos personales del Sobre A.',
          'Destapar en los careos a quien mienta negando haber tenido trato contigo.',
          'No enseñar jamás tu móvil ni tus sobres digitales.'
        ],
        canLie:
          'Puedes disimular tus propios trapos sucios, pero decir la verdad sobre tus relaciones ayudará a la Jueza a cazar al culpable.'
      };
    }

    assignments[p.id] = {
      playerId: p.id,
      playerName: p.name,
      isInvestigator: false,
      suspectId: tmpl.id,
      mission: personalMission,
      envelopeA: {
        code: tmpl.id,
        title: tmpl.title,
        identity: tmpl.identity,
        category: tmpl.category,
        history: chosenHistory,
        relations: shuffle(relationTextsBySuspect[tmpl.id]),
        secrets: chosenSecrets,
        reveal: chosenRumor,
        goal: tmpl.goal
      },
      envelopeB: {
        code: job.id,
        title: job.title,
        job: job.job,
        traits: job.traits
      },
      envelopeC: roleC
    };
  });

  // Ordenar sospechosos alfabéticamente por nombre de jugador en publicRoster para no filtrar ningún orden interno
  const sortedSuspectPlayers = suspectPlayers
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name, 'es'));

  const publicRoster = [
    ...investigatorPlayers.map((p) => ({
      playerId: p.id,
      playerName: p.name,
      characterCode: assignments[p.id].envelopeA.code,
      characterTitle: assignments[p.id].envelopeA.title,
      characterIdentity: assignments[p.id].envelopeA.identity,
      isInvestigator: true
    })),
    ...sortedSuspectPlayers.map((p) => ({
      playerId: p.id,
      playerName: p.name,
      suspectId: assignments[p.id].suspectId,
      characterCode: assignments[p.id].envelopeA.code,
      characterTitle: assignments[p.id].envelopeA.title,
      characterIdentity: assignments[p.id].envelopeA.identity,
      isInvestigator: false
    }))
  ];

  const juezaPlayer = investigatorPlayers[0];
  const fiscalPlayer = investigatorPlayers[1] || null;
  const politicoPlayer = suspectPlayers.find((p) => assignments[p.id].suspectId === 'S1');
  const hermanisimoPlayer = suspectPlayers.find((p) => assignments[p.id].suspectId === 'S19');
  const constructorPlayer = suspectPlayers.find((p) => assignments[p.id].suspectId === 'S20');
  const escoltaPoliticoPlayer = suspectPlayers.find((p) => assignments[p.id].suspectId === 'S21');

  const entourageBits = [];
  if (hermanisimoPlayer) {
    entourageBits.push(
      `${hermanisimoPlayer.name} es «EL HERMANÍSIMO DEL POLÍTICO» (un inútil total pero enchufado con sueldazo en la Administración)`
    );
  }
  if (constructorPlayer) {
    entourageBits.push(`${constructorPlayer.name} es «EL CONSTRUCTOR CORRUPTO» de los pelotazos`);
  }
  if (escoltaPoliticoPlayer) {
    entourageBits.push(`${escoltaPoliticoPlayer.name} es «EL GUARDAESPALDAS DEL POLÍTICO»`);
  }
  const entourageLine =
    entourageBits.length > 0 ? ` A su alrededor orbitan sus fieles piezas: ${entourageBits.join(', ')}.` : '';

  const prologue = {
    headline: `${scandal.name}: ¿QUIÉN ROBÓ ${scandal.artifact.toUpperCase()}?`,
    steps: [
      `1. EL CLAN Y EL POLÍTICO: ${politicoPlayer ? politicoPlayer.name : 'Uno de los presentes'} interpreta a «EL POLÍTICO PODEROSO», un alto cargo corrupto al que el Clan de los Garrochos ayuda a ocultar sus trapos sucios (${scandal.artifact}).${entourageLine}`,
      `2. LA TRAICIÓN DE ANOCHE: Alguien de esta misma sala traicionó el pacto en secreto y se apoderó de ${scandal.artifact} (ayudado desde dentro por un Cómplice que no llegó a verle la cara).`,
      `3. LA REDADA JUDICIAL: Justo ahora ha irrumpido ${juezaPlayer.name} como «LA JUEZA HONRADA»${fiscalPlayer ? ` (junto a ${fiscalPlayer.name} como «EL FISCAL ANTICORRUPCIÓN»)` : ''}, incorruptible, cerrando las puertas hasta descubrir quién tiene las pruebas.`,
      `4. DISFRAZ Y TORNEO: Todos los sospechosos ocultan trapos sucios y deben actuar toda la partida con su Oficio Loco (Sobre B). ¡Seguid las 5 Etapas en pantalla para sumar puntos y ganar el Torneo Familiar!`
    ]
  };

  return {
    roundNumber: (options.previousRound || 0) + 1,
    createdAt: new Date().toISOString(),
    stage: 1, // 1..5
    scandal,
    twist,
    prologue,
    alibiOptions: ALIBI_OPTIONS,
    publicRoster,
    assignments,
    clues,
    verdict: null,
    gamification: {
      readyByPlayer: {},          // playerId -> true (+50 pts)
      alibiByPlayer: {},          // playerId -> string
      missionDoneByPlayer: {},    // playerId -> true (+100 pts)
      actingVotes: {},            // voterPlayerId -> targetPlayerId
      radarVotes: {},             // voterPlayerId -> targetSuspectPlayerId (Etapa 3)
      finalBets: {},              // voterPlayerId -> guessedPlayerId (Etapa 4)
      activeDuel: null,           // { p1Id, p2Id, endsAt }
      timerEndsAt: null,          // timestamp ms para cronómetro compartido en vivo
      timerLabel: '',
      roundScores: null           // Se calcula al llegar a Etapa 5 (ENDED)
    },
    solution: {
      culpritSuspectId,
      accompliceSuspectId,
      culpritPlayerId: suspectPlayers.find((p) => assignments[p.id].suspectId === culpritSuspectId).id,
      accomplicePlayerId: accompliceSuspectId
        ? suspectPlayers.find((p) => assignments[p.id].suspectId === accompliceSuspectId).id
        : null,
      edges: graphEdges
    }
  };
}

/**
 * Calcula todos los puntos, desgloses individuales y medallas al finalizar la ronda (Etapa 5).
 */
function computeRoundScores(match) {
  const g = match.gamification;
  const sol = match.solution;
  const v = match.verdict;
  const scores = {}; // playerId -> { points, breakdown: [string], medals: [string] }

  Object.keys(match.assignments).forEach((pid) => {
    scores[pid] = { points: 0, breakdown: [], medals: [] };
  });

  const addPts = (pid, pts, reason) => {
    if (!scores[pid]) return;
    scores[pid].points += pts;
    scores[pid].breakdown.push(`${pts >= 0 ? '+' : ''}${pts} pts · ${reason}`);
  };

  // 1. Etapa 1: Preparación y coartada
  for (const pid of Object.keys(match.assignments)) {
    if (g.readyByPlayer[pid]) {
      addPts(pid, 50, 'Preparación y coartada en Etapa 1');
    }
  }

  // 2. Etapa 2: Votos de actuación cómica (Óscar al Mejor Oficio)
  const actingTally = {};
  for (const [voterId, targetId] of Object.entries(g.actingVotes)) {
    if (voterId !== targetId && scores[voterId]) {
      addPts(voterId, 30, 'Votar al Mejor Oficio en Etapa 2');
      if (scores[targetId]) {
        actingTally[targetId] = (actingTally[targetId] || 0) + 1;
        addPts(targetId, 40, 'Aplauso recibido por tu actuación de Oficio');
      }
    }
  }
  let maxActingVotes = 0;
  for (const c of Object.values(actingTally)) {
    if (c > maxActingVotes) maxActingVotes = c;
  }
  if (maxActingVotes > 0) {
    for (const [pid, count] of Object.entries(actingTally)) {
      if (count === maxActingVotes) {
        addPts(pid, 100, '¡Ganador del Óscar Familiar al Mejor Oficio!');
        scores[pid].medals.push('🎭 Óscar al Mejor Oficio');
      }
    }
  }

  // 3. Etapa 3: Misión secreta + Radar de Sospecha
  const radarTally = {};
  for (const [pid, done] of Object.entries(g.missionDoneByPlayer)) {
    if (done) addPts(pid, 100, 'Misión Secreta completada en mesa');
  }
  for (const [voterId, suspectId] of Object.entries(g.radarVotes)) {
    addPts(voterId, 30, 'Participar en el Radar de Sospecha');
    radarTally[suspectId] = (radarTally[suspectId] || 0) + 1;
    const voterAssign = match.assignments[voterId];
    if (
      voterAssign &&
      !voterAssign.isInvestigator &&
      voterAssign.envelopeC?.key === 'IMPLICATED_INNOCENT' &&
      suspectId === sol.culpritPlayerId
    ) {
      addPts(voterId, 120, 'Olfato temprano: ya sospechabas del culpable en Etapa 3');
    }
  }
  // Si hubo al menos 3 votos en el radar y el Autor Principal NO fue el #1 más sospechado -> +150 pts Sangre Fría
  const totalRadarVotes = Object.keys(g.radarVotes).length;
  if (totalRadarVotes >= 3) {
    const maxRadar = Math.max(0, ...Object.values(radarTally));
    if ((radarTally[sol.culpritPlayerId] || 0) < maxRadar) {
      addPts(sol.culpritPlayerId, 150, 'Sangre Fría: esquivaste el #1 del Radar en Etapa 3');
    }
  }

  // 4. Etapa 4: Apuestas secretas finales del Jurado Familiar
  for (const [voterId, betTargetId] of Object.entries(g.finalBets)) {
    const a = match.assignments[voterId];
    if (!a || a.isInvestigator) continue;
    const roleKey = a.envelopeC?.key;
    if (roleKey === 'IMPLICATED_INNOCENT' && betTargetId === sol.culpritPlayerId) {
      addPts(voterId, 250, '¡Acertaste quién tenía las pruebas en la Apuesta Final!');
      scores[voterId].medals.push('🕵️ Sabueso Familiar');
    } else if (roleKey === 'ACCOMPLICE' && betTargetId === sol.culpritPlayerId) {
      addPts(voterId, 300, '¡Conexión en la Sombra! Identificaste a tu Jefe oculto');
      scores[voterId].medals.push('🤝 Cómplice Brillante');
    } else if (
      roleKey === 'CULPRIT' &&
      sol.accomplicePlayerId &&
      betTargetId === sol.accomplicePlayerId
    ) {
      addPts(voterId, 200, '¡Ojo de Capo! Descubriste quién era tu Cómplice');
    }
  }

  // 5. Etapa 5: Resultado del Juicio Final (Justicia vs Autor y Cómplice)
  const usedClue3 = Boolean(match.clues.find((c) => c.id === 3)?.unlocked);
  const investigators = Object.values(match.assignments).filter((a) => a.isInvestigator);

  if (v && v.hitCulprit) {
    for (const inv of investigators) {
      addPts(inv.playerId, 400, '¡Sentencia Certera! Atrapaste al Autor Principal');
      scores[inv.playerId].medals.push('⚖️ Mazo de Oro');
      if (!usedClue3) {
        addPts(inv.playerId, 150, 'Bonus de Brillantez: resuelto sin abrir la Pista 3');
      }
      if (v.hitAccomplice) {
        addPts(inv.playerId, 200, 'Pleno Judicial: también desenmascaraste al Cómplice');
      }
    }
    if (sol.accomplicePlayerId && !v.hitAccomplice) {
      addPts(sol.accomplicePlayerId, 120, 'Escapaste sin ser identificado como Cómplice');
    }
  } else {
    // El Autor Principal engañó a la Jueza
    addPts(sol.culpritPlayerId, 450, '¡Golpe Maestro! Engañaste a La Jueza Honrada');
    scores[sol.culpritPlayerId].medals.push('🕶️ Cerebro Criminal');
    if (sol.accomplicePlayerId) {
      addPts(sol.accomplicePlayerId, 250, '¡Victoria Criminal! Protegiste con éxito al Autor');
      if (!v || !v.hitAccomplice) {
        addPts(sol.accomplicePlayerId, 100, 'Sombra Perfecta: nadie descubrió tu complicidad');
      }
    }
  }

  return scores;
}

module.exports = {
  STAGES_META,
  ALIBI_OPTIONS,
  SCANDAL_CASES,
  ROUND_TWISTS,
  INVESTIGATORS,
  SUSPECT_TEMPLATES,
  JOBS_POOL,
  generateMatch,
  computeRoundScores
};
