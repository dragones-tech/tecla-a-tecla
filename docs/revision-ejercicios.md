# Revisión de ejercicios: navegación, feedback y reintentos

Documento de trabajo. Nada de esto está implementado todavía: primero lo discutimos.

Estado del hardware: **sin pedal por ahora**. Solo hay teclas del piano y la pantalla táctil.

---

## 1. Empezar y avanzar (encontrado en la primera revisión)

### Empezar

| Ejercicio | Hoy | Problema |
|---|---|---|
| Ritmo | Tecla del piano, Espacio o botón | — |
| Piezas, melodías y escalas con metrónomo | Solo Espacio o botón | Colocas la mano tocando la 1.ª nota y luego tienes que ir a la tableta |
| Piezas, melodías y escalas a tu ritmo | Tocando la 1.ª nota | — |
| Calibración | Solo botón | — |

### Avanzar tras acertar

| Ejercicio | Hoy |
|---|---|
| Notas, intervalos, acordes, armaduras, oído | Avanza solo (0,65–1 s) |
| Términos, análisis | Botón «Continuar» |
| Ritmo, pedal, piezas | Botón «Continuar». Tiene sentido: hay un resultado que leer. En el modo «arreglar compás» avanza solo. |
| Explicación, resumen | Botón o Enter |

### Tras fallar

| Ejercicio | Hoy |
|---|---|
| Notas, intervalos, acordes | Reintentas en el piano. Para saltar hay un enlace pequeño «continúa» abajo, no en la cabecera. |
| Oído | No se puede reintentar. En «eco», tocar la nota correcta pasa al siguiente: es un atajo oculto. |
| Términos, análisis | Reintentas con los botones |

### Detalles

- Los botones dicen «(Espacio)» o «(Enter)», pero la Surface no tiene teclado.
- En el resumen, mantener Enter pulsado puede saltarlo.
- Si tocaste antes un botón (🎹, vista…), pulsar Espacio puede activarlo además de «Empezar».

---

## 2. Feedback en la partitura

Hay cuatro tipos de señal. Cada ejercicio usa una mezcla distinta:

- **Posición**: la nota que toca ahora, resaltada.
- **Acierto**: la nota se pinta verde al tocarla.
- **Nota fallada**: una cabeza roja fantasma en la altura que tocaste, para comparar con la escrita.
- **Respuesta**: la nota correcta, marcada en el teclado o en la partitura.

| Ejercicio | Posición | Verde al acertar | Fantasma roja | Muestra la respuesta |
|---|---|---|---|---|
| Notas (leer una nota) | — | Sí | **No**. La nota escrita sigue negra y solo el teclado marca la tecla roja. | Tras 3 fallos (ajuste «revelar») |
| Intervalos / pasos (2 notas) | — | Sí (2.ª nota) | **No**. La 2.ª nota está oculta hasta acertar. | Tras 3 fallos |
| Acordes, armaduras, intervalos | — | Sí | **No** | Tras 3 fallos |
| Melodía / pieza a una mano, a tu ritmo | Sí | Sí. Naranja si hubo tropiezo. | **Sí** | **Tras el 1.er fallo** en el teclado |
| Escalas | Sí | Sí | Sí | **Siempre**: la siguiente tecla está marcada en el teclado desde el principio |
| Piezas a dos manos, a tu ritmo | Sí | Sí | **Sí** | **Tras el 1.er fallo** |
| Cualquier pieza con metrónomo | No. La página sigue el compás, sin marcar la nota. | Al final: verde, naranja (a destiempo) o rojo | **No**. Una nota equivocada solo se pinta roja y no se ve qué tocaste. Las notas de más no aparecen. | — |
| Ritmo | No | Al final, por golpe | — (solo cuenta el momento) | — |
| Pedal | Sí | No | **No**. El error sale solo en texto. | Siempre (es demostración guiada) |
| Explicación (mini pentagrama) | Sí | Sí | **No** | Tras el 1.er fallo |
| De memoria | Partitura oculta hasta terminar | Al final | No | — |

### Incoherencias

1. **La fantasma roja solo existe en las piezas a tu ritmo.** En «Notas», donde más ayudaría a aprender a leer («tocaste Fa: mira dónde se escribe Fa»), no aparece.
2. **Cuándo se revela la respuesta cambia según el ejercicio.** En las piezas se revela en el 1.er fallo, en los ejercicios de notas en el 3.º, y en las escalas siempre.
3. **Con metrónomo no hay posición ni fantasma.** El resultado te dice «nota equivocada» pero no cuál tocaste.
4. **Las notas de más**, tocadas sin que tocara ninguna, no se ven en ningún ejercicio.

---

## 3. Intentar de nuevo

| Ejercicio | ¿Puedes reintentar enseguida? |
|---|---|
| Notas, intervalos, acordes, armaduras | Sí, sigues tocando |
| Términos, análisis | Sí, sigues eligiendo |
| Oído | **No** |
| Ritmo | **No**: solo «Continuar» (y vuelve al final de la lección) |
| Pedal | **No** |
| Pieza / melodía / escala, a tu ritmo | A mitad: «Empezar de nuevo». **Al terminar: no**, solo «Continuar». |
| Pieza con metrónomo | **No**, ni a mitad ni al final. Hay «Arreglar compases» si fallaste. |
| Modo «arreglar compás» | Sí, «Otra vez» |
| Calibración | Sí, «Repetir» |

---

## 4. Propuesta (en discusión)

### A. Regla única de feedback en la partitura

- **Posición:** siempre se resalta la nota que toca ahora. Con metrónomo, un marcador fino avanza con el pulso.
- **Al acertar:** verde.
- **Al fallar:** fantasma roja en la altura que tocaste, en todos los ejercicios con partitura, incluidos notas, intervalos, explicación y resultados con metrónomo. Las notas de más salen como fantasmas rojas en el resultado.
- **La respuesta no se muestra antes de intentarlo.** Se revela igual en todos los ejercicios, tras N fallos. Hay que decidir N: ¿1, 2 o 3?
- **Escalas:** la siguiente tecla marcada siempre es una excepción. ¿Se mantiene? Las escalas son un ejercicio de digitación, no de lectura.

### B. «Intentar de nuevo» en todos

Toda pantalla de resultado tiene dos acciones en la cabecera: **Intentar de nuevo** y **Continuar**.

- Solo cuenta el primer intento para el progreso.
- Lo fallado vuelve al final de la lección, como ahora.

### C. Navegar desde el piano (sin pedal)

Hay que decidir cómo se dice «empezar», «continuar» e «intentar de nuevo» con las teclas. Opciones:

1. **Teclas de los extremos.**
   - La tecla más aguda (Do8) es Continuar y la más grave (La0) es Intentar de nuevo.
   - Ningún ejercicio llega ahí, así que no hay confusión posible.
   - Cuando haya pedal, el pedal se añade como alias de Continuar.
2. **Cualquier tecla en la pantalla de resultado**, con un margen de 1 s para no saltarla sin querer.
   - Solo sirve para una acción (Continuar). Intentar de nuevo seguiría en la tableta.
3. **Empezar siempre desde el piano.**
   - Tocar la 1.ª nota arranca la cuenta del metrónomo.
   - En los ejercicios sin preparación, la arranca cualquier tecla.
   - Es compatible con 1 y 2.

---

## 5. Decisiones provisionales (se pueden cambiar)

| Tema | Decisión |
|---|---|
| Cuándo revelar la respuesta | En todos igual. **1.er fallo**: nota roja donde tocaste y una pista en texto, sin la respuesta. **2.º fallo**: se marca la respuesta. El ajuste «revelar respuesta» del perfil sigue pudiendo apagarlo. |
| Escalas | La siguiente tecla sigue marcada **solo a tu ritmo**: es un ejercicio de digitación. Con metrónomo, sin marca, como el resto. |
| Navegar desde el piano | **Do8** (la tecla más aguda) = Continuar / Siguiente. **La0** (la más grave) = Intentar de nuevo. Cuando haya pedal, el pedal también vale como Continuar. Los botones de la tableta se quedan. |
| Empezar | Siempre desde el piano. Tocar la 1.ª nota arranca la cuenta del metrónomo. Sin preparación, cualquier tecla. |
| Reintentar | En toda pantalla de resultado: «Intentar de nuevo» y «Continuar». Cuenta solo el primer intento. |
| Feedback en partitura | La regla única del punto 4.A: posición, verde, nota roja en la altura tocada (también en los resultados con metrónomo y para las notas de más). |
| Atajos de teclado | Los botones dejan de decir «(Espacio)» o «(Enter)». Los atajos siguen funcionando si hay teclado. |

---

## 6. Números de conteo bajo las notas («1 y 2 y»)

### Hoy

- Solo salen en las **explicaciones** de las lecciones de ritmo: unas 15 figuras, escritas a mano en `course.ts`.
- No salen en los ejercicios de ritmo ni en melodías, piezas o escalas. Por eso «en los primeros sí y luego no»: los primeros ejercicios de ritmo vienen justo después de una explicación con números.

### Propuesta: botón «1 2 3» en la cabecera de todo ejercicio con partitura medida

- Los números se calculan solos a partir del compás, así que valen para cualquier pieza, también las avanzadas:
  - **Negra**: `1 2 3 4`.
  - **Corcheas**: `1 y 2 y`.
  - **Semicorcheas**: `1 i y a`. Las explicaciones actuales usan «y» para todas, así que hay que unificar.
  - **Tresillo**: `tre-si-llo`.
  - **Nota larga**: `1 (2 3)`.
  - **Silencio**: `(3)`.
  - **6/8**: `1 2 3 4 5 6`, dos pulsos.
  - **¢**: dos pulsos.
- **Dos manos**: una sola fila de números bajo el sistema, en cada momento en que empieza alguna nota de cualquiera de las dos manos. El pulso es común, como hablamos.
- **Con metrónomo**: el número del pulso actual se ilumina a la vez que el clic. Es el «cuándo entrar».
- **Puntos**: con los números encendidos, el acierto cuenta para pasar, pero da **menos XP** (la mitad, por ejemplo). Tampoco cuenta como «lección perfecta».
- **Por defecto**: encendido en las primeras etapas, donde los métodos (Alfred, Faber) escriben los números, y apagado después. El botón queda siempre disponible y recuerda tu elección.
- Encaja con la pedagogía: los métodos escriben el conteo al principio y lo van retirando. Aquí lo retiras tú.

### A decidir

- **Semicorcheas**: ¿`1 i y a` o `1 y y y`, como ahora?
- **XP**: ¿la mitad, o una cantidad fija menos?
- **Lectura a primera vista**: ¿permitimos los números? Propuesta: sí, con menos puntos.

### Lo que dicen los métodos (revisado el 27/12/2026)

Páginas de muestra revisadas:
- Schaum, *Adult Method, Beginner Level* (págs. 6, 10 y 19).
- Alfred's *Basic Piano Library, Lesson Book 4* (págs. 4, 20 y 38).

1. **Al principio, el conteo va impreso.** Schaum, pág. 6: «The counting numbers are printed below the notes. At first, be sure to count aloud.» En la pág. 10: «Counting numbers are printed between the staffs.»
2. **Se numera cada pulso, no cada nota.** Una redonda lleva «1 2 3 4» bajo el compás entero, y una blanca con puntillo seguida de negra lleva «1 2 3 4». No usan paréntesis como «1 (2 3 4)». En dos manos, una sola fila entre los pentagramas.
3. **El conteo se retira.** Schaum, pág. 19: el ejemplo de la blanca con puntillo lleva números, pero la pieza siguiente ya no. Ahí se pide «As a preparatory, count and clap the rhythm for the entire piece».
4. **Las figuras nuevas traen su sílaba cuando aparecen.** Alfred Nivel 4, pág. 4: los tresillos se cuentan «TRIP-A-LET» (o «ONE & THEN»), con ejercicios previos. Las piezas de ese nivel ya no llevan números.
5. **Paul Harris** (*Improve Your Sight-Reading!*): antes de tocar, marcar el pulso y contar dos compases de entrada, uno en voz alta y otro en silencio.
   - Fuente: resumen de un profesor, no el libro: https://broekmans.com/nl/amfile/file/download/file/299172/product/4435

**Sin fuente todavía:**
- Las sílabas de las semicorcheas en español: «1 i y a», «1 e y a» o «1 y y y».
- Cómo imprime el conteo Faber Adult. No encontré una muestra legible.

**Consecuencia para la propuesta del punto 6:**
- Los números van **por pulso**: 1 2 3 4, alineados con el pulso aunque no haya nota. Las corcheas añaden «y» en la mitad solo donde empieza una nota.
- **Por defecto**: encendidos al introducir cada figura nueva (como en los métodos) y apagados en las piezas.
- El botón para encenderlos siempre, con menos puntos, es una ayuda opcional nuestra. Los métodos no lo tienen, pero tampoco lo contradicen: es el mismo «cuenta en voz alta».

---

## 7. «5/6» en el último ejercicio (investigado)

- **No falta ningún ejercicio.** El contador de la cabecera cuenta los ejercicios **terminados**, no el que estás haciendo (`LessonView.svelte`: `done` sube al pasar al siguiente).
- En el 6.º de 6 marca «5/6». Al acertarlo, la lección termina y salta al resumen sin llegar a mostrar «6/6».
- **Con fallos**, el contador se queda quieto mientras repasas lo fallado al final, porque solo suma los acertados.
- **Propuesta:**
  - Mostrar «Ejercicio 6 de 6» (el actual).
  - En el repaso, «Repaso 1 de 2» en lugar del contador.
  - La barra se llena al acertar, antes del resumen.

---

## 8. Posiciones nuevas (Sol, Fa) sin metrónomo: se hace largo

### Cómo está hoy el orden

- Cada posición o tonalidad nueva se practica primero **a tu ritmo** (`bpm: null`): solo se evalúan las notas, no el tiempo.
- Unas lecciones después vuelve el metrónomo. Por ejemplo, después de «Posición de Sol» y «Mano izquierda» viene «Melodías de cuatro compases» a 66 bpm.
- Es el principio de los métodos: una sola dificultad nueva a la vez. Primero, dónde están las notas. Después, a tiempo.

### Lo que le pasa al usuario

- Sin pulso ni números, intenta llevar el ritmo de memoria y contar mientras busca las notas nuevas. Son dos dificultades a la vez, justo lo que el orden quería evitar.
- **A tu ritmo, el tiempo no se evalúa**, y la app no lo dice claramente.

### Propuestas

1. **Decirlo en el ejercicio**: «A tu ritmo: solo cuentan las notas. Tómate el tiempo que necesites en cada una.»
2. **Números de conteo** (punto 6): con el botón puedes encenderlos también aquí.
3. **Metrónomo de apoyo opcional** en los ejercicios a tu ritmo: suena el pulso pero no se evalúa.
   - Encaja con Paul Harris (marcar el pulso).
   - Ojo: no debe convertir el ejercicio en «con metrónomo».
4. Antes de tocar, **«Escuchar»** la melodía (ya existe en piezas): así el ritmo se oye antes de leerlo, como el «count and clap» de Schaum.

---

## 9. Implementado (27/12/2026)

- **«Solo cuentan las notas»**: en piezas, melodías y escalas a tu ritmo, al empezar: «Solo cuentan las notas, no el tiempo: tómate el que necesites en cada una».
- **Pulso de apoyo**: botón «Pulso» en la cabecera de los ejercicios a tu ritmo. Es un clic continuo a 60 bpm, con acento en el primer pulso, y no se evalúa.
- **Números de conteo**: botón «1 2 3» en la cabecera de piezas, melodías y lectura a primera vista. No aparece en escalas (no tienen compás escrito) ni de memoria.
  - Numeran cada pulso, con «y» solo donde empieza una nota a mitad de pulso. En x/8 se cuentan corcheas; en ¢ y x/2, blancas.
  - Con dos manos, una sola fila entre los pentagramas.
  - Con metrónomo, el número del pulso que suena se resalta (no durante la cuenta previa).
  - Se recuerda en el perfil.
  - **XP**: cada acierto al primer intento con los números vale medio punto, redondeando en contra (`progress.ts`, `assisted`). La lección ya no cuenta como «perfecta». En las lecciones que presentan una figura nueva (con ritmo en la explicación), los números no cuestan.
- **Ejercicios de ritmo («Toca este ritmo»)**: conservan su conteo de siempre bajo cada figura, sin botón. Es el ejercicio de «contar y palmear» de los métodos, que lleva el conteo impreso.
- **Contador de la cabecera**: muestra el ejercicio en curso («6/6»). En los repasos dice «Repaso (quedan N)» o «Repaso (último)».
- **«Mano izquierda» (Melodías)**: la explicación ahora cuenta que es la misma posición de Do una octava más abajo (Do3), y cómo se lee en clave de Fa. Antes daba por hecha la unidad «Clave de Fa», que no es requisito de «Melodías».

- **Empezar desde el piano**:
  - **Con metrónomo** (piezas, melodías, escalas, también el modo «arreglar compás»): la primera nota, o el primer acorde completo a dos manos, coloca la mano y arranca sola la cuenta. Esa nota no cuenta como tocada. Una tecla equivocada se señala y se marca la buena.
  - **Ritmo y calibración**: cualquier tecla.
  - El botón «Empezar» sigue en la cabecera.

### Implementado después (27/12/2026, «haz todos»)

- **Navegar desde el piano**:
  - **Do8** (la tecla más aguda) hace lo mismo que Enter: Continuar, Siguiente o saltar tras un fallo. También arranca la cuenta en «Toca este ritmo».
  - **La0** (la más grave) es «Intentar de nuevo». En el resumen de la lección, «Repetir».
  - Esas dos teclas no cuentan como notas en ningún ejercicio.
- **«Intentar de nuevo»** en la cabecera de todo ejercicio largo (ritmo, pedal, escalas, melodías, piezas, primera vista), tanto a mitad como al terminar. Vuelve a montar el ejercicio desde cero y cuenta solo el primer intento.
- **Preguntas cortas**:
  - Tras un fallo, «Continuar» va en la cabecera (antes era un enlace en el texto).
  - Términos y análisis avanzan solos al acertar.
  - **Oído** deja reintentar, como las demás, y ya no tiene el atajo oculto de «tocar la nota correcta para pasar».
- **Revelar al 2.º fallo** en todos: notas, intervalos, acordes, oído, términos, análisis, piezas a tu ritmo y explicaciones. En las piezas, antes era al 1.º; en notas, al 3.º. Las escalas a tu ritmo siguen marcando la tecla siguiente. El ajuste de la app ahora dice «al segundo fallo».
- **Nota roja** donde tocaste:
  - En el pentagrama de una nota, en los intervalos y en el mini pentagrama de las explicaciones.
  - En los resultados con metrónomo, la nota equivocada en su altura y las notas de más junto a la nota más cercana en el tiempo. El resumen dice cuántas notas de más hubo.
  - En el pentagrama de una nota, la nota pedida ya no se pinta de rojo al revelar: la roja es solo lo que tocaste.
- **Detalles**:
  - Los botones ya no dicen «(Espacio)», «(Enter)» ni «(R)». Los atajos siguen y se explican en el `title`.
  - Mantener Enter pulsado no salta el resumen.
  - Un botón tocado con el dedo suelta el foco, así que Espacio no lo vuelve a pulsar.
- **Explicaciones de ritmo**: números por pulso, sin paréntesis, como en los métodos. El pulso que suena se resalta al escuchar. Los patrones con tresillos o semicorcheas conservan sus sílabas por figura («tre-si-llo»), porque para las semicorcheas no hay fuente en español.

### «Escuchar» al inicio (27/12/2026, según el método)

| Ejercicio | Antes de tocar | Por qué |
|---|---|---|
| Piezas, explicaciones, ritmo | Sí (ya estaba) | El profesor lo demuestra (Faber y Alfred traen grabaciones). |
| Escalas y arpegios | **Sí (nuevo)** | Técnica, no lectura: el profesor las demuestra. |
| Melodías («Lee y toca») | No; sí al terminar | Son práctica de lectura: si las oyes antes, tocas de oído. |
| Primera vista, memoria | No; sí al terminar | Oírlas antes anula lo que miden (Paul Harris). |
| Oído | — | El sonido es la pregunta. |
| Pedal | No | La demostración aún no envía el pedal al piano: sonaría sin él y enseñaría mal. |

### «Al instante» (28/12/2026)

- **Qué hace:** con metrónomo, cada tecla deja en la partitura una cabeza translúcida sobre su nota.
  - Se desplaza a la izquierda si entraste antes y a la derecha si entraste tarde (medio pulso = 26 px).
  - Es verde si fue a tiempo, ámbar si fue un poco fuera y roja si la nota era otra.
  - Se borra un compás después.
- **Por qué es opcional:** según la hipótesis de la guía (Schmidt), la ayuda continua mejora la ejecución del momento pero empeora lo que se retiene. Hay que usarla para aprender y luego retirarla.
- **Cómo se usa:** botón «Al instante» en la cabecera, apagado por defecto, en «Toca este ritmo», melodías, escalas y piezas con metrónomo.
  - No aparece en primera vista (no se mira atrás) ni en memoria.
  - El acierto da la mitad de XP, igual que «1 2 3».
- **Cómo empareja cada tecla:** con la nota esperada más cercana en el tiempo dentro del margen, prefiriendo la de la misma altura. En las canciones con cifrado vale cualquier posición del acorde.

### Práctica antes del metrónomo y feedback en la partitura (28/12/2026)

- **Práctica primero.** En melodías, escalas y piezas con metrónomo, al entrar empieza una vuelta a tu ritmo, sin metrónomo.
  - Tiene el feedback del modo libre y no cuenta para la XP.
  - Al terminarla pasa sola a la vuelta con metrónomo, que es la que cuenta.
  - «Saltar práctica» (o Do8 / Enter) la salta. «Practicar otra vez» la repite.
  - Las ayudas («1 2 3», «Pulso») son gratis en la práctica.
  - No aplica en primera vista (Paul Harris), en memoria ni al arreglar un compás.
  - Ajuste de la app: «Practicar a tu ritmo antes de tocar con metrónomo» (encendido por defecto).
- **El feedback, donde se mira (la partitura):**
  - Al fallar, la nota de ahora parpadea en rojo.
  - Al segundo fallo, su nombre aparece debajo («Re4 (D4)»), en lugar de marcarse solo en el teclado.
  - En los acordes, cada nota se pinta de verde en cuanto está pulsada.
  - Con metrónomo, en el resultado, cada nota equivocada lleva su nombre debajo, junto a la roja de lo que se tocó.
- **Pista por distancias tras un fallo (29/12/2026)**: en melodías, primera vista, piezas (una y dos manos) y el Gimnasio, el primer fallo ya no dice solo «Esa no». Dice qué distancia tocaste y cuál está escrita, sin dar el nombre de la nota:
  - Tiene que leerse de un vistazo, con las manos en el piano: un título corto y grande con lo esencial, y debajo, pequeño, el porqué.
  - Desde la nota anterior, si está a una 5.ª o menos: **«Desde Mi4: sube un paso ↑»** · «Línea → espacio, la tecla de al lado. Tocaste Sol4: subiste un salto».
  - Si no, desde la nota guía más cercana: **«Desde la guía Fa5: sube un salto ↑»** · «Fa5 está en la 5.ª línea; línea → línea, salta 1 tecla».
  - Casos aparte: la octava equivocada, la letra bien pero sin el ♯/♭ (de la armadura o escrito), y una tecla negra cuando la nota es blanca.
  - La respuesta sigue llegando al segundo fallo. No hay pista de memoria, por imitación, al transportar ni en el cifrado. En las notas sueltas, el segundo paso («la estrategia») también lee la distancia desde la nota guía en vez de «línea, espacio, línea…».
  - No se enseña a contar línea por línea desde abajo: los métodos lo desaconsejan porque se vuelve una muleta lenta.
- **No se ponen nombres fijos en todas las notas**: el ojo leería la palabra y no el pentagrama. Se enseña con notas guía (Faber).
- **Postura:** la posición de Do (Alfred, Faber) es la de partida. Hay que sentarse frente a Mi4–Fa4, con los codos por delante del cuerpo. El teclado en pantalla sigue abajo, como en un piano real.

### Gimnasio (28/12/2026)

Se entra con el botón «🏋 Gimnasio» del inicio. Es para practicar cuando quieras, sin presión: da 3 XP fijos por partida o canción y no desbloquea lecciones.

- **Calentar la lectura** (60 s, con récord personal):
  - **Nota rápida**, en clave de Sol, en clave de Fa o en las dos. Es como las tarjetas de Faber y Alfred.
  - **Paso o salto**: tres notas a distancia de 2.ª o 3.ª, para leer por distancia.
  - **Desde la nota guía** (29/12/2026), en clave de Sol y de Fa: una nota guía, en gris y con su nombre, y otra a una 5.ª como mucho. Se toca la segunda leyendo la distancia desde la guía. Es la lectura por intervalos desde notas guía (*landmark/guide notes*) de Music Tree (Frances Clark) y Faber. Se añadió porque encontrar las notas seguía costando y los ejercicios no bastaban.
  - Primero exactitud: puntos = aciertos − fallos.
  - Las notas falladas y las menos dominadas salen más, y cada respuesta actualiza el dominio de la nota, el mismo que usan las lecciones.
  - Al no superar una lección de leer notas, el resumen ofrece «🏋 Calentar la lectura» con sus notas.
- **Canciones por imitación** (*rote pieces*, Piano Safari):
  - Frase a frase: primero suena sola, luego la copias con el teclado marcando la siguiente tecla, y al final la canción entera. Los fallos no cuentan.
  - Canciones y fuentes:
    - **Estrellita**: partitura de la Wikipedia en inglés, revisión 1393041061.
    - **Martinillo**: las cuatro voces del canon, Wikipedia en inglés, revisión 1393247427.
    - **Chopsticks**: primera sección, transcrita del impreso de 1877 en Wikimedia Commons.
  - Descartadas por falta de fuente verificable: Jingle Bells, Los pollitos dicen y Cumpleaños feliz (la partitura de Wikipedia tiene el compás mal sumado).
- **Lo que ya sabes**: las piezas de lecciones superadas, a tu ritmo y sin contar.
- **🎹 Tocar libre** (29/12/2026), arriba del todo en el Gimnasio: lo que tocas se escribe en el pentagrama doble, nota a nota y sin ritmo.
  - Las notas que llegan casi a la vez (menos de 80 ms) forman un acorde.
  - Del Do central hacia arriba, en clave de Sol; por debajo, en clave de Fa.
  - Nombres debajo (se pueden ocultar), teclas negras con ♯ o ♭ a elegir, y «Borrar».
  - Se ven dos líneas de 8 momentos, como una hoja que no se mueve al tocar.
  - No evalúa nada: es para ver cómo se escribe lo que suena.

### 🖐 Dedos: técnica y «memoria muscular» (28/12/2026)

Como los libros de técnica paralelos de los métodos (Faber *Technique & Artistry*, los ejercicios de Beyer y Schmitt que usan los profesores), pero medidos con lo que envía el piano. El piano no sabe qué dedo se usó; la digitación de cada combo es fija y está a la vista, así que cada nota es un dedo.

- **Controles** (gimnasio): sale «Derecha 4» con el dibujo de las manos y se toca esa tecla en la posición de Do (derecha Do4–Sol4, izquierda Do3–Sol3), por mano o las dos mezcladas. Si fallas, te dice qué dedo tocaste. 60 s, con récord; los dedos que más fallas salen más.
- **Combos** (fuentes de dominio público, sin inventar patrones ni digitación):
  - **Beyer Op. 101**, «ejercicios para los dedos» n.º 1–10 de cada mano (p. 8 de la edición Universal Edition n.º 167, archive.org/details/beyervorschule). La repetición se toca dos veces, como está escrita; octavas como en el libro (derecha Do5–Sol5, izquierda Do4–Sol4 en clave de Sol). La digitación impresa coincide con la posición fija.
  - **Schmitt Op. 16** (edición Karl Schumann, Tiflis, en Wikimedia Commons): n.º 1 (manos juntas a la octava, con la digitación impresa) y n.º 34 (Do sostenido bajo semicorcheas: independencia; sin digitación impresa, la de la posición). Leídos del escaneo.
  - **Beyer, p. 9, a dos manos n.º 1–8: en espejo** (movimiento contrario). Derecha Si4–Fa5, izquierda Si3–Fa4: así los semitonos caen en el mismo sitio y el espejo es exacto. Las cabezas de nota se leyeron del escaneo a 500 ppp con una herramienta que detecta su posición en el pentagrama. La izquierda va en clave de Sol, como en el libro. Son el calentamiento de «Movimiento contrario» (h-l4) y de h-l6.
  - **Paso del pulgar** (calentamiento de las lecciones de escala de Do, s-l1 a s-l3):
    - **Merz**, *Piano Method* (Brainard, c1885), p. 87, «Preparatory Exercises for Scales». Archive.org (Universidad de Toronto), marcado «NOT_IN_COPYRIGHT». Solo dedos 1 y 2 a lo largo de una octava, cada mano.
    - **Rohde**, *Klavierschule* Op. 100 (ed. Bohm), p. 35. Archive.org, con marca de dominio público. Ejercicios 1-2-3-1 de cada mano y la escala de Do con la mano derecha.
    - Toda la digitación está impresa.
  - **Acordes: tomados de nuestras propias piezas.** No apareció un ejercicio de acordes de dominio público con digitación y fuente segura. Así que, como hacen los métodos al calentar con los acordes de la pieza que viene, los combos son los acordes de la izquierda de nuestras piezas, tal como están escritos y con la digitación de cada pieza:
    - Do = Do-Mi-Sol (5-3-1), Sol7 = Si-Fa-Sol (5-2-1), Fa = Do-Fa-La (5-2-1).
    - Tres combos: «Acordes de Do y Sol7», «Acorde de Fa» y la izquierda de «Oda a la alegría con acordes».
    - Son el calentamiento de h-l6, h-l8 y cc-l2.
    - Miden que las tres notas caigan juntas y la fuerza de cada dedo.
    - Urbach (*Preis-Klavierschule*, n.º 191–197) queda como candidato, comprobando antes las fechas del autor.
  - A tu ritmo (antes del metrónomo) no se juzga la regularidad, porque no hay pulso.
  - **Schmitt n.º 34–39** (nota sostenida): el Do se sostiene bajo un compás de semicorcheas, las dos manos a la octava, y termina en la nota final. Leídos a ojo del escaneo (p. 3) a 500 ppp, porque la herramienta automática no funciona con ese papel oscuro.
  - **Con el maestro: Beyer, a tres manos n.º 1, Tema.**
    - Tú tocas la derecha sola: redondas Do5 Re5 Mi5 Re5 Fa5 Mi5 Re5 Do5, dedos 1 2 3 2 4 3 2 1, legato y contando en voz alta, como pide Beyer.
    - Con el metrónomo, el piano toca a la vez la parte del maestro (bajo y acordes) y no se calla cuando tocas.
    - Fuente: edición de E. Heu, París, 1850 («École préliminaire de piano», en francés y español), BnF VM8 S-106 (Gallica bpt6k312805r), imágenes en Wikimedia Commons con {{PD-France}}, pp. 6–7.
    - El escaneo de Universal Edition tenía los acordes empastados; este se lee limpio. Revisé en el escaneo los compases 1 y 7.
    - **Variaciones 1–6** (la edición Heu trae 12). Cada una es su propio combo, con la parte del alumno (p. 7) y la del maestro (p. 6) leídas del escaneo; la Var. 3 va en 3/4. Revisé contra el escaneo los compases más difíciles: Var. 2 c. 7, Var. 3 c. 2 y Var. 4 c. 7. El único accidente es un La♭ del maestro en la Var. 6, c. 7.
    - **Arranque con metrónomo (29/12/2026):** la primera nota (o el primer acorde, con las dos manos) arranca la cuenta, y el resto de ese acorde ya no cuenta como nota de más. Antes, en los combos a dos manos y en los de acordes, una vuelta perfecta salía «Todavía no · 1 de más». Probado tocando los 50 combos a tiempo en el navegador: todos salen «Limpia».
    - **Digitación distinta de la cuenta:** en todas las partituras, los números de dedo van pequeños, en cursiva y en naranja. Los números de conteo van en negrita y oscuros. En Beyer n.º 6 el «4» del primer dedo se leía como «empieza en el 4». La cuenta dice «Prepárate: entras en el 1».
    - Cada combo lleva el compás de su fuente (`meter`, obligatorio): ya no se deduce de la duración total. Deducirlo ponía Schmitt n.º 1 en 3/4 (dos compases de 4/4 y una negra final suman 9 pulsos). Los 3/4 son Beyer 2, 3 y 7 de cada mano, en espejo 3 y 7, y la Var. 3 a tres manos; el resto, 4/4. Una prueba comprueba que ninguna nota cruce la barra.

### Pendiente
- Técnica: ejercicio de acordes de una fuente de dominio público (Urbach), si aparece; las variaciones 7–12 a tres manos de Beyer (edición Heu, pp. 6–7) y, más adelante, los dúos de Diabelli Op. 149.
- Sílabas de las semicorcheas en español: buscar fuente (Faber o un método en español).
- Probarlo todo con el Casio de verdad.
