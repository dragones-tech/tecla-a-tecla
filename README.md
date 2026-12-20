# Tecla a Tecla

App web (PWA) para aprender piano desde cero, con lecciones cortas al estilo de los cursos gamificados.
Sigue el plan de [plan-aprender-piano.md](plan-aprender-piano.md) y escucha lo que tocas por USB-MIDI.
La meta es la de un aficionado: leer para aprender por tu cuenta, acompañar canciones con cifrado y disfrutar.
El plan se basa en el piano funcional (*class piano*) y en los métodos para adultos; el programa del RCM 2022
solo sirve para medir la dificultad de cada pieza.

## Uso

Hace falta Node 24 o posterior: el servidor usa el SQLite que trae Node (`node:sqlite`).

```bash
npm install
npm run build
npm start          # abre http://localhost:4317 en Chrome o Chromium
```

Al abrir la app se elige **quién va a practicar**. Cada perfil (nombre y avatar) tiene su avance, sus errores
frecuentes y sus preferencias; se pueden crear todos los que haga falta. La latencia calibrada del piano es
del equipo y la comparten todos los perfiles.

El avance se guarda en el servidor, en SQLite (`data/tecla.sqlite`). En la pantalla de perfiles,
**Descargar copia de seguridad** baja la base de datos entera.

Variables de entorno del servidor:

- `PORT`: puerto (4317).
- `HOST`: por defecto `127.0.0.1`, solo este equipo. Con `HOST=0.0.0.0` lo ve la red de casa, pero aún no
  hay inicio de sesión.
- `DB`: ruta de la base de datos.

El piano (Web MIDI) solo funciona en páginas seguras: `localhost` o HTTPS. Para usarlo desde otro dispositivo
o desde un dominio, el servidor tiene que ir detrás de HTTPS (por ejemplo, con un proxy como Caddy).

1. Conecta el piano (por ejemplo, el Casio CDP-S110) con un cable USB-A a USB-B y enciéndelo.
   Para que se evalúe la dinámica, deja activada la sensibilidad al tacto (Touch Response) del piano.
2. Pulsa **🎹 Conectar piano** (arriba a la derecha) y acepta el permiso MIDI del navegador.
3. Sigue el viaje: a la izquierda, las etapas del plan (de la 0 a la 5, más una 6 opcional); en el centro, las unidades y
   lecciones de la etapa; a la derecha, la **sesión de hoy** con los bloques del plan en su orden (calentamiento, algo
   nuevo para leer, una canción, tu pieza, oído y teoría) y las metas para pasar de etapa, que marcas tú.

En ⚙ se elige el nombre de las notas, los sonidos y el modo:

- **Historia:** las lecciones se abren en orden.
- **Prueba:** todo abierto, para probar cualquier ejercicio; lo que hagas no se guarda.

Sin piano también se puede practicar: clic en el teclado en pantalla, o teclado del ordenador
(`A S D F G H J K` = Do a Do, `W E T Y U` = teclas negras, `Z`/`X` = bajar/subir octava).

## Cómo enseña

Cada lección que trae algo nuevo empieza con una explicación corta, como las páginas del método antes de los
ejercicios: el concepto, el dibujo en el pentagrama (o el ritmo con su conteo) y la tecla marcada en el piano.
Casi siempre hay que tocar lo explicado para seguir. Se muestra la primera vez que abres la lección y se puede
volver a ver con el botón «📖 Explicación». El contenido está en `intro` de cada lección en `src/lib/course.ts`.

**Escuchar antes de tocar.** Como el profesor que toca el pasaje primero (y como las grabaciones que acompañan
a Faber o Alfred), las piezas y las explicaciones con ritmo o notas tienen «▶ Escuchar» (tecla R), también
«Más despacio». Mientras suena, la nota se marca con fondo verde fosforito en la partitura y en el teclado de la pantalla, con
la dinámica escrita y el acompañamiento más suave que la melodía. Si el piano está conectado por USB, el ejemplo
suena en el propio piano (se puede desactivar en Ajustes). No hay ejemplo en la lectura a primera vista, de memoria
ni en los ejercicios de oído: ahí oírlo antes daría la respuesta. Está en `src/lib/demo.svelte.ts`.

**Un solo código de colores** (`src/lib/colors.ts`): el verde fosforito marca siempre la nota de ahora, la que toca
el ejemplo o la que te toca a ti, en la partitura, en las explicaciones y en el teclado. Verde: acierto; naranja: a
destiempo; rojo: error; azul claro: lo que estás pulsando. Los botones de acción (Empezar, Escuchar, Siguiente) van en
la cabecera, junto a la barra de progreso, para que la partitura y el teclado quepan siempre en la pantalla.

## Cómo corrige

Primero intentas tú; la ayuda llega después de un fallo y por pasos. Se aprende más intentando y
recibiendo una corrección informativa que recibiendo la respuesta antes (Kornell, Hays y Bjork, 2009;
Metcalfe, 2017).

- **Lectura de notas:**
  1. Diagnóstico del error, sin dar la respuesta: línea por espacio, una línea de más, octava, otra clave,
     líneas adicionales, tecla negra vecina.
  2. La estrategia: la nota guía más cercana, o la referencia de las teclas negras.
  3. La respuesta, que se toca igualmente (se puede desactivar en ⚙).
- **Piezas:** al terminar se ofrece **arreglar los compases con errores**, como haría un profesor:
  1. El compás aislado, más lento, hasta que sale bien tres veces seguidas.
  2. Cada mano por separado, si hace falta.
  3. El compás unido con el anterior.
  4. Otra vez la pieza entera.

  Esta práctica no cuenta para los puntos.
- **Tus errores frecuentes:** los errores diagnosticados se guardan; en el inicio aparecen los que se
  repiten en las últimas dos semanas, con la lección para trabajarlos.

## Contenido actual

| Unidad | Etapa | Se abre tras | Ejercicios |
| --- | --- | --- | --- |
| Conoce el teclado | 0 | — | Encontrar notas por nombre en cualquier octava; el Do central |
| Do = C | 0 | Conoce el teclado | Solfeo ↔ letras (Sol = G), tocar y leer en letras |
| Clave de Sol | 1 | Conoce el teclado | Notas guía, leer y nombrar Do4–Sol5, pasos y saltos, leer desde la nota guía |
| Ritmo | 1 | Conoce el teclado | Negras, blancas, 3/4, corcheas, silencios, 2/4, puntillo; con metrónomo |
| Ritmo 2 | 2 | Ritmo | Ligaduras de prolongación, silencio de corchea, semicorcheas, tresillos («tre-si-llo»), alla breve (¢, el metrónomo marca blancas) |
| Melodías | 1 | Clave de Sol | Melodías generadas de 2 y 4 compases, a tu ritmo y con metrónomo |
| Clave de Fa | 1 | Clave de Sol | Notas guía, leer y nombrar Fa2–Do4, pasos y saltos |
| Oído | 1–2 | Conoce el teclado | Mayor/menor, repetir una nota, intervalos (2ª, 3ª, 5ª, 8ª, 3ª mayor/menor) |
| Las dos claves | 1 | Clave de Fa | Lectura alternando claves alrededor del Do central |
| Escalas mayores | 2 | Clave de Sol | Do, Sol, Re, La y Fa mayor, cada mano, a tu ritmo y con metrónomo |
| Manos juntas | 1 | Las dos claves, Melodías y Partituras | Pentagrama doble: manos alternadas, una mano sostiene, movimiento paralelo y contrario, acordes de Do, Sol7 y Fa, melodía con acompañamiento |
| Canciones con cifrado | 1 | Manos juntas y Do = C | Las letras C, F y G7 (cualquier posición; la de Do, como en Alfred); Oda a la alegría, Au clair de la lune y Estrellita con solo el cifrado encima de la melodía; la Oda a 60 bpm. La izquierda no está escrita: vale el acorde en cualquier inversión (piano funcional) |
| Canciones en Do, Sol y Fa | 2 | Canciones con cifrado, Cifrado y funciones y Ritmo 2 | Canciones nuevas de dominio público (melodías de las partituras de Wikipedia): Michael, Row the Boat Ashore (C, F, G7), Sublime gracia y El valle del río Rojo (G, C, D7), La cucaracha (F, C7); las letras de Sol y de Fa; la anacrusa; acordes quebrados (fundamental en la letra, una nota del acorde en cada tiempo); una con metrónomo |
| Canciones en menor, vals y transporte | 3 | Canciones en Do, Sol y Fa, Menores armónicas y Pedal | Korobeiniki en La menor (Am, Dm, E7), también en acordes quebrados; Sublime gracia en vals; Las mañanitas en La mayor (A, D, E7), plaqué y en vals; Auld Lang Syne (el vi, con pedal); Noche de paz en 6/8; la Oda con bajo de Alberti; transportar la Oda a Sol y Michael a Fa (se lee en Do, se toca en la tonalidad nueva) |
| Acompañar a dos manos | 4 | Canciones en menor, vals y transporte | El bajo con la izquierda y el acorde con la derecha mientras la app canta la melodía (a tu ritmo, frase a frase; con metrónomo, a tempo): Michael y Las mañanitas a dos manos, Noche de paz con bajos que caminan (C/E, G7/D), Red River Valley (G/B), Bella ciao (Re menor), acordes maj7 y m7, Scarborough Fair (Am7, Re dórico), acordes sus4, Auld Lang Syne (Csus4 → C7) y la prueba: Aura Lea a primera vista y a tempo |
| Partituras | 1–2 | Melodías, Ritmo y Tonos y acordes | Signos de dinámica y términos, p/f, crescendo y diminuendo, líneas adicionales, alteraciones en la partitura (valen hasta la barra; el becuadro las anula), piezas completas con preparación |
| Tonos y acordes | 1 | Conoce el teclado | En el teclado: semitonos y tonos, sostenidos y bemoles, acordes mayores (Do, Fa, Sol, Re, La, Mi) |
| Escalas a dos manos | 2 | Escalas mayores y Manos juntas | Do, Sol, Re, La y Fa a dos octavas con cada mano (digitación de Alfred's *Complete Book of Scales*), manos juntas a una y dos octavas, con metrónomo |
| Armaduras, intervalos y menores | 2 | Tonos y acordes y Escalas mayores | Ver una armadura y tocar la tónica (con sostenidos, con bemoles, círculo de quintas); intervalos por número (elegir o tocar); relativas menores; escalas menores naturales de La, Mi y Re |
| Lectura a primera vista | 2 | Melodías y Escalas mayores | Al estilo de Paul Harris: preparación (compás, tonalidad, ritmo, patrones) y tocar sin parar; 3/4, Sol y Fa mayor con armadura, corcheas, mano izquierda, ocho compases con metrónomo |
| Primera vista, nivel 2 | 3 | Primera vista, Ritmo 2, Armaduras, Manos juntas y Partituras | Paul Harris, nivel 2: piezas generadas con negra con puntillo, silencios, dinámica, 2/4, Re mayor, La y Mi menor, y dos manos (la izquierda sostiene tónica o dominante); sin «Escuchar» |
| Primera vista, nivel 3 | 3 | Primera vista nivel 2 y Burgmüller | 6/8, semicorcheas, cambios de posición (Do4–Mi5), Re menor, Si♭ mayor, Sol menor y la izquierda con fundamental y quinta; ocho compases con metrónomo |
| Primera vista, niveles 4 y 5 | 4 | Primera vista nivel 3, Menores, Escalas 3 e Inversiones y cadencias | Ocho compases: La y Mi♭ mayor, síncopas, tresillos, Mi y Do menor con la sensible, acordes I–IV–V en la izquierda, melodía en clave de Fa; prueba final a dos manos con metrónomo |
| Inversiones y cadencias | 2 | Tonos y acordes, Escalas mayores y Clave de Fa | 1.ª y 2.ª inversión; cadencia I–IV–V–I en Do, Sol, Re, Fa y La, con armadura; con metrónomo |
| Cuaderno de Ana Magdalena | 2 | Manos juntas, Escalas mayores, Ritmo 2, Partituras y Armaduras | Minuetos en Sol (BWV Anh. 114) y Sol menor (Anh. 115), Musette en Re (Anh. 126): de 4 en 4 compases, cada mano y juntas; cada parte, entera, con metrónomo y de memoria (la partitura se oculta y aparece al terminar con los fallos) |
| Si♭ y Mi♭ mayor | 3 | Escalas a dos manos | Las mayores de dos y tres bemoles a dos octavas, cada mano y juntas; las siete mayores de hasta tres alteraciones a 60 bpm (RCM niveles 3–4) |
| Menores armónicas | 3 | Si♭ y Mi♭ mayor y Armaduras | La, Mi, Re, Sol, Do, Si y Fa♯ menor armónica (7.ª elevada), cada mano y juntas; las siete a 60 bpm |
| Arpegios | 3 | Escalas a dos manos y Tonos y acordes | Arpegios a dos octavas de Do, Sol, Fa, Re, La y Mi, mayores y menores; cada mano y juntas |
| Hanon (opcional) | 3 | Escalas a dos manos y Ritmo 2 | No se propone ni cuenta para avanzar. *El pianista virtuoso*, ejercicios 1–10, a dos manos (una octava de distancia), con cambios de clave; 1–3 con metrónomo |
| Pedal | 3 | Tonos y acordes | Pedal sincopado (de legato): soltar y pisar tras cada nota o acorde, con notas largas, bajos y cadencias; se toca con el pedal de la Casio (CC64) o la barra espaciadora |
| Burgmüller Op. 100 | 3 | Cuaderno de Ana Magdalena y Términos y forma | La candeur, L'arabesque (semicorcheas, staccato, La menor), La pastorale (6/8), Petite réunion (terceras, cambio de clave en la izquierda), Le progrès (escalas a dos manos, D.C. al Fine) |
| Burgmüller Op. 100 (2) | 3 | Burgmüller Op. 100 | L'innocence (acentos, 8va), La gracieuse (fusas, grupeto escrito), La chasse (punto y raya, calderón), Tendre fleur (notas de adorno), La bergeronnette (sf, la izquierda en clave de Sol). Con estos, diez estudios: la meta de la etapa |
| Álbumes para la juventud | 3 | Cuaderno de Ana Magdalena y Términos y forma | Schumann: Melodía (melodía y acompañamiento), Marcha de los soldados (corchea con puntillo), El alegre campesino (la melodía en la izquierda, acordes a contratiempo); Chaikovski: Canción antigua francesa (anacrusa, Sol menor, dos voces en la izquierda) |
| La primera sonatina | 3 | Álbumes para la juventud y Canciones en menor, vals y transporte | Clementi, Sonatina Op. 36 n.º 1, primer movimiento: forma sonata (exposición, desarrollo, reexposición), alla breve, escalas y acordes quebrados |
| Pequeños preludios de Bach | 4 | La primera sonatina | Preludio en Do BWV 939 y Preludio en Re menor BWV 926: acordes quebrados, una carrera de semicorcheas que se pasan las dos manos |
| Más piezas de los álbumes | 4 | Álbumes para la juventud, Burgmüller (2) y Menores armónicas | Chaikovski: Oración de la mañana (coral a cuatro voces, nota pedal); Schumann: Primera pérdida (dos voces en la izquierda); Burgmüller: Balada (3/8, Do menor, acordes picados, sf, 8va) |
| Burgmüller Op. 100 (3) | 4 | Burgmüller (2) y Más piezas de los álbumes | Estudios n.º 12 a 18 (el 15, la Balada, está en los álbumes): El adiós (tresillos), Consuelo (dos voces en una mano), Danza de Estiria (vals, trío y D.C. escrito), Dulce lamento (Sol menor), La parlanchina (3/8, notas repetidas), Inquietud (semicorcheas tras silencio) |
| Sonatinas | 4 | La primera sonatina y Burgmüller (2) | Clementi Op. 36 n.º 1: Andante (tresillos, Fa mayor) y Vivace (3/8); Kuhlau Op. 20 n.º 1, Allegro (forma sonata más grande, tresillos, escalas de la técnica) |
| Todas las escalas mayores | 4 | Si♭ y Mi♭ mayor | Mi, Si, Fa♯, Re♭ y La♭ mayor a dos octavas, cada mano y juntas; las doce a 60 bpm |
| Más menores armónicas | 4 | Menores armónicas y Todas las escalas mayores | Fa, Do♯ y Sol♯ menor armónica (con el doble sostenido), cada mano y juntas; las diez a 60 bpm |
| Menores melódicas | 4 | Más menores armónicas | La, Mi, Si, Re, Sol, Do y Fa menor melódica a dos octavas (suben con 6.º y 7.º subidos, bajan como la natural), cada mano, juntas y a 60 bpm |
| La escala cromática | 4 | Todas las escalas mayores | Desde Do, a una y dos octavas, con la digitación de Alfred (el 3 en las negras); cada mano, juntas y a 60 y 80 bpm |
| Arpegios con metrónomo | 4 | Arpegios | Los doce arpegios de dos octavas, manos juntas, a 60 y a 80 bpm |
| La séptima de dominante y sus inversiones | 4 | Inversiones y cadencias y Todas las escalas mayores | El V7 completo (cuatro notas) de Do, Sol, Fa, Re y Si♭ en estado fundamental y sus tres inversiones |
| Invenciones a dos voces | 5 | Pequeños preludios de Bach, Más piezas de los álbumes y Más menores armónicas | Bach, Invenciones n.º 1 (Do), 4 (Re menor, 3/8) y 8 (Fa, casi un canon). Primera unidad de autonomía: los cuatro pasos para aprender una pieza sin ayuda y fragmentos sin «Antes de tocar, mira» |
| Chopin: Preludio en Mi menor | 5 | Burgmüller (2), Álbumes para la juventud, Pedal, Ritmo 2 e Invenciones | Op. 28 n.º 4: acordes de la izquierda que cambian nota a nota, tresillos, alla breve Largo, acciaccatura |
| Para Elisa | 5 | Más piezas de los álbumes, Pedal, La escala cromática, Sonatinas e Invenciones | Rondó A-B-A-C-A (solo hay fragmentos de lo que no se repite), fusas, semicorchea con puntillo, tresillos de semicorcheas, 8va, nota pedal, bajada cromática |
| Gymnopédie n.º 1 | 5 | Más piezas de los álbumes, Pedal e Invenciones | Satie: bajo y acorde en la izquierda con pedal, melodía lenta en pp, ligaduras largas |
| Sonata Op. 49 n.º 2 | 5 | Sonatinas, Ritmo 2, Burgmüller (2) e Invenciones | Beethoven: Allegro, ma non troppo (forma sonata, alla breve, tresillos contra corcheas, apoyaturas) y Tempo di Menuetto (rondó, corchea con puntillo, episodio en Do mayor) |
| Canciones para piano y voz | 5 | Acompañar a dos manos, Si♭ y Mi♭ mayor y Pedal | Partitura de tres pentagramas (la voz con su letra, que canta la app, y el piano): Schubert, Heidenröslein (bajo y acorde a contratiempo, calderones) y Brahms, Canción de cuna (a tu ritmo y a tempo); simplificar el arreglo a melodía y acordes en vals |
| Técnica de mantenimiento | 5 | Arpegios con metrónomo, Menores melódicas, La escala cromática y Más menores armónicas | Rutina corta, sin tensión: las doce mayores a 80 y a 100, diez menores armónicas y siete melódicas a 80, los doce arpegios a 96 |
| Acordes con tensiones | 6 | Canciones para piano y voz | Cifrado popular: C6 y Am6, m7♭5 y °7, add9, maj9, m9, 9 y 13; abiertos o a dos manos |
| Voicings: shells y sin fundamental | 6 | Acordes con tensiones | Levine: shells (fundamental y tercera o séptima) bajo la melodía de Auld Lang Syne con séptimas; ii–V–I sin fundamental en Do, Fa y Si♭ |
| Acompañar por estilos | 6 | Canciones para piano y voz | Balada (Red River Valley), bolero (Bella ciao), bossa nova en dos capas (Michael con séptimas) y blues de 12 compases con shuffle, en Do y en Fa |
| Mozart: Sonata K. 545 | 6 | Sonata Op. 49 n.º 2 | Los tres movimientos: Allegro (forma sonata, reexposición en Fa), Andante (bajo de Alberti, parte central en Sol menor) y Rondó (2/4 con anacrusa) |
| Bach: Sinfonías a tres voces | 6 | Invenciones | n.º 1 en Do y n.º 2 en Do menor (12/8): dos voces en una mano, con ligaduras en la nota que se sostiene; comprobadas con dos ediciones |
| Debussy: Arabesque n.º 1 | 6 | Sonata Op. 49 n.º 2 | Arpegios en tresillos repartidos entre las manos, negra de tresillo, dos contra tres, cambios de armadura (Mi, La, Do, Mi) y un compás de 2/4 |
| Chopin: Nocturno Op. 9 n.º 2 | 6 | Chopin: Preludio en Mi menor y Sonata Op. 49 n.º 2 | 12/8 con anacrusa, notas de adorno en grupo, grupos irregulares (4 en 3, 8 en 6), tresillos de fusas, 8va y una cadencia sin medida |
| Términos y forma | 3 | Partituras | Largo, andantino, allegretto, dolce, cantabile, espressivo, scherzando, rall., D.C. al Fine; forma binaria y ternaria |
| Cifrado y funciones | 2 | Inversiones y cadencias y Armaduras | Cifrado americano (C, Am, G7, F♯m…) en cualquier inversión; los grados I, IV, V, V7 y vi en Do, Sol, Fa y Re (Alfred's *Essentials of Music Theory*) |
| Oído: acordes y ritmos | 3 | Oído e Inversiones y cadencias | Tras la tónica, reconocer I, V y IV; dictado rítmico en 4/4 y 3/4 (oír un compás y elegir cuál de tres ritmos es) |
| Análisis armónico y modulación | 4 | Cifrado y funciones, Séptima de dominante y Menores | Leer acordes escritos por su grado (I, ii, IV, V, V7, vi; en menor i, iv, V, VI), las cuatro cadencias (perfecta, plagal, semicadencia, rota) y la modulación a la dominante, la subdominante o la relativa; después de contestar se escriben los grados |
| Oído: cadencias, progresiones y melodías | 4 | Oído: acordes y ritmos y Cifrado y funciones | Reconocer de oído las cuatro cadencias y cinco progresiones de canciones (I–IV–V–I, I–V–vi–IV, I–vi–IV–V…); repetir en el piano melodías de 4 a 6 notas, en mayor y en menor (prueba de «playback» del RCM) |

**Cada cosa, antes de usarse:** una unidad solo se abre cuando están hechas las que explican y practican lo
que aparece en ella (por ejemplo, el Cuaderno de Ana Magdalena pide Ritmo 2 por las ligaduras y semicorcheas,
Partituras por la dinámica y Armaduras por Sol menor). El test `src/lib/prereq.test.ts` lo comprueba rasgo a rasgo.

**Partituras:** se dibujan con su armadura, con las alteraciones (♯, ♭, ♮) que no da la armadura y con el número
de compás al principio de cada sistema. En las piezas largas se ven dos sistemas a buen tamaño y la partitura
avanza sola mientras tocas.

**Repertorio:** solo obras de dominio público, transcritas de ediciones verificables. Los minuetos y la Musette vienen de la
edición de la Bach-Gesellschaft que publica Mutopia Project (CC0) y se comprobaron nota a nota con su MIDI.
En las lecciones se usan fragmentos: `minueto-sol@5-8:left` son los compases 5–8 de la mano izquierda.
Las ligaduras de prolongación se escriben con la marca `~` (`d5:8:~ | d5:8 …`): la segunda nota se dibuja
pero no se toca.

**Nomenclatura:** el selector "Notas" de la cabecera cambia entre solfeo (Do), letras (C) o ambas (Do (C)).

**Lectura:** se enseña con notas guía (Do central, Sol y Do5 en clave de Sol; Do3, Fa3 y Do4 en clave de Fa)
y leyendo distancias (pasos y saltos), no solo nota por nota. Las melodías combinan altura y ritmo.

**Ritmo y escalas con metrónomo:** suena un compás de cuenta y se compara el momento de cada nota
con el pulso (±60 ms = justa, ±140 ms = bien, a 60 bpm). Las escalas a tu ritmo miden la regularidad.
Antes de los ejercicios de ritmo conviene **calibrar la latencia** (botón "Calibrar" en "Tu piano"):
se toca junto a 8 clics y la app compensa el retraso del sistema.

- Las preguntas falladas se repiten al final de la lección; para seguir hay que tocar la nota correcta.
- Las notas que menos dominas salen más a menudo (dominio por nota, guardado en el navegador).
- XP, racha diaria, meta diaria y estrellas por lección (mejor porcentaje de aciertos al primer intento).
- El progreso de cada perfil se guarda en el servidor (SQLite), con el historial de cada lección terminada.

## Desarrollo

```bash
npm run dev     # el mismo servidor, con Vite para recargar al guardar: http://localhost:5173, data/dev.sqlite
npm run check   # tipos (svelte-check)
npm test        # pruebas de la lógica (node --test)
npm run build   # versión de producción en dist/
```

Estructura:

- `server/db.ts`: base de datos SQLite: casas, perfiles, avance, preferencias e historial de lecciones.
  El esquema se versiona con `PRAGMA user_version`.
- `server/app.ts`: API JSON con Hono (`/api/profiles…`, `/api/backup`).
- `server/index.ts`: el único servidor: la API y la app (con Vite en desarrollo, desde `dist/` en producción).
- `src/lib/api.ts`: cliente de la API.
- `src/lib/notes.ts`: notas, nombres en solfeo y posición en el pentagrama.
- `src/lib/course.ts`: unidades y lecciones.
- `src/lib/exercise.ts`: generación de preguntas y evaluación de respuestas.
- `src/lib/progress.ts`: XP, racha y dominio.
- `src/lib/rhythm.ts`: patrones rítmicos y evaluación de tiempos.
- `src/lib/melody.ts`: generador de melodías para leer (pasos y saltos dentro de una posición).
- `src/lib/score.ts`: formato de texto para escribir partituras (`c4:h:p:1`, acordes `c3+e3+g3:w`), evaluación
  de la dinámica por la fuerza de las notas (velocidad MIDI) y unión de las dos manos por momentos (`toEvents`).
- `src/lib/pieces.ts`: piezas y ejercicios (dominio público). Para añadir una pieza, escríbela en ese formato;
  con `left` es para las dos manos y se dibuja en pentagrama doble.
- `src/lib/terms.ts`: signos y términos de las partituras.
- `src/lib/harmony.ts`: teoría en el teclado (tonos y semitonos, sostenidos y bemoles, acordes e inversiones) con su diagnóstico de errores.
- `src/lib/theory.ts`: escalas (con su ortografía y digitación), intervalos y acordes.
- `src/lib/metronome.ts`: metrónomo con cuenta previa, sincronizado con el reloj de la página.
- `src/lib/settings.svelte.ts`: preferencias del perfil (sonidos, nomenclatura, modo prueba) y latencia del equipo.
- `src/lib/stages.ts`: las etapas del plan (objetivo, metas, repertorio) y los bloques de la sesión.
- `src/lib/journey.ts`: el recorrido: etapa actual, siguiente lección y sesión de hoy.
- `src/lib/diagnose.ts`: diagnóstico de errores de lectura, estrategia (notas guía) y errores frecuentes.
- `src/lib/input.svelte.ts`: entrada por MIDI, pantalla y teclado del ordenador.
- `src/lib/audio.ts`: sonido sintetizado (solo para la entrada sin piano y los efectos).
- `src/lib/components/`: teclado, partituras (VexFlow), un componente por tipo de ejercicio
  (`NoteExercise`, `PairExercise`, `KeyExercise`, `RhythmExercise`, `EarExercise`, `TermExercise`, y `SequenceExercise`
  para `ScaleExercise`, `MelodyExercise` y `PieceExercise`; `HandsExercise` para las dos manos) dentro de `LessonView`,
  calibración, perfiles (`ProfilePicker`), inicio (`JourneyView`) y resumen.
