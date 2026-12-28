// Ayudas de la lección en curso: lo que la lección regala y lo que el alumno ha usado.
// Lo escribe LessonView (al abrir la lección y en cada pregunta) y lo leen los ejercicios.

export const help = $state({
  /**
   * La lección presenta una figura rítmica nueva: los números de conteo no cuestan XP. Los métodos los imprimen
   * en el ejemplo de la figura nueva y los retiran en la pieza siguiente (que se cuenta en voz alta).
   */
  lessonCounts: false,
  /** El alumno encendió los números en la pregunta actual (el acierto da la mitad de XP). */
  usedCounts: false,
  /** Encendió «al instante» (ver si cada nota entró a tiempo) en la pregunta actual: la mitad de XP. */
  usedInstant: false,
});
