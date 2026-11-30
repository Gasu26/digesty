export type Testimonial = {
  /** Internal identifier. */
  id: string;
  /** Student name and age. */
  name: string;
  /** Short context (career and city). */
  role: string;
  /** Review text. */
  quote: string;
  /** Star rating from 1 to 5. */
  rating: number;
  /** Optional plan used by the reviewer. */
  plan?: 'Diario' | 'Semanal' | 'Mensual';
};

/** Testimonials from university students and young professionals in Arequipa. */
export const testimonials: Testimonial[] = [
  {
    id: 'maria',
    name: 'María F., 20',
    role: 'Estudiante de Derecho — Arequipa',
    quote:
      'El plan mensual me da seguridad: sé que tendré un almuerzo suave todos los días y no tengo que pensar en qué pedir.',
    rating: 5,
    plan: 'Mensual',
  },
  {
    id: 'luis',
    name: 'Luis A., 22',
    role: 'Estudiante de Ingeniería — Arequipa',
    quote:
      'Me gusta que se preocupen por las restricciones. Les escribo mis alergias y el menú se adapta sin complicaciones.',
    rating: 5,
    plan: 'Semanal',
  },
  {
    id: 'camila',
    name: 'Camila R., 21',
    role: 'Estudiante de Medicina — Arequipa',
    quote:
      'El plan semanal me ahorra tiempo y dinero. Los platos son ligeros, pero me mantienen llena durante la tarde.',
    rating: 4,
    plan: 'Semanal',
  },
  {
    id: 'diego',
    name: 'Diego S., 23',
    role: 'Estudiante de Arquitectura — Arequipa',
    quote:
      'El punto de encuentro en la universidad me funciona perfecto. Recojo mi almuerzo entre clases sin perder tiempo.',
    rating: 5,
    plan: 'Diario',
  },
  {
    id: 'ana',
    name: 'Ana L., 19',
    role: 'Estudiante de Psicología — Arequipa',
    quote:
      'Empecé con el cuestionario y me sorprendió lo fácil que es encontrar opciones que no me caigan pesadas.',
    rating: 4,
    plan: 'Semanal',
  },
  {
    id: 'jorge',
    name: 'Jorge M., 24',
    role: 'Practicante de marketing — Arequipa',
    quote:
      'Llevo el plan mensual al trabajo. La comida llega puntual y el empaque mantiene todo en buen estado.',
    rating: 5,
    plan: 'Mensual',
  },
 {
    id: 'valeria',
    name: 'Valeria P., 20',
    role: 'Estudiante de Administración — Arequipa',
    quote:
      'Entre prácticas y clases no cocino. Digesty me salva la semana con almuerzos que sí me caen bien.',
    rating: 5,
    plan: 'Semanal',
  },
  {
    id: 'carlos',
    name: 'Carlos B., 22',
    role: 'Estudiante de Contabilidad — Arequipa',
    quote:
      'El plan diario me da flexibilidad. Pido los días que estoy en la universidad y listo, sin compromiso.',
    rating: 4,
    plan: 'Diario',
  },
  {
    id: 'fernanda',
    name: 'Fernanda T., 21',
    role: 'Estudiante de Enfermería — Arequipa',
    quote:
      'Me cuido mucho lo que como. Aquí veo claros los ingredientes y eso me da confianza para elegir.',
    rating: 5,
    plan: 'Mensual',
  },
  {
    id: 'ricardo',
    name: 'Ricardo G., 23',
    role: 'Estudiante de Economía — Arequipa',
    quote:
      'El ahorro del plan mensual se nota. Además, la entrega en el punto de encuentro es súper práctica.',
    rating: 4,
    plan: 'Mensual',
  },
  {
    id: 'lucia',
    name: 'Lucía V., 20',
    role: 'Estudiante de Educación — Arequipa',
    quote:
      'Antes saltaba el almuerzo o comía lo primero que encontraba. Ahora tengo opciones suaves entre clases.',
    rating: 5,
    plan: 'Diario',
  },
  {
    id: 'andres',
    name: 'Andrés N., 25',
    role: 'Desarrollador junior — Arequipa',
    quote:
      'La variedad del plan mensual me mantiene lejos del mismo sándwich de siempre. Me siento más energético.',
    rating: 5,
    plan: 'Mensual',
  },
];
