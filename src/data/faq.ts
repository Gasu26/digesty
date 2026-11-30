import { site } from '../config/site';

export type FaqItem = {
  /** Stable slug used as the details element id. */
  id: string;
  /** Question text shown in the summary. */
  question: string;
  /** Answer text as HTML-safe plain string. */
  answer: string;
};

/** FAQ entries for the Digesty landing page. Answers must not invent commercial rules. */
export const faqItems: FaqItem[] = [
  {
    id: 'que-es',
    question: `¿Qué es ${site.name}?`,
    answer:
      `${site.name} es una startup de salud digital que busca mejorar el bienestar digestivo en jóvenes universitarios a través de almuerzos saludables y personalizados.`,
  },
  {
    id: 'para-quien',
    question: `¿Para quién es ${site.name}?`,
    answer:
      'Está pensado para estudiantes universitarios con poco tiempo para cocinar, problemas digestivos leves o restricciones alimentarias que quieren comer mejor sin complicaciones.',
  },
  {
    id: 'reemplaza-profesional',
    question: `¿${site.name} reemplaza a un médico o nutricionista?`,
    answer:
      `No. ${site.name} no diagnostica ni reemplaza la orientación de un médico o nutricionista. Si tienes una condición diagnosticada, consulta a un profesional de salud antes de cambiar tu alimentación.`,
  },
  {
    id: 'alergias',
    question: '¿Cómo manejan las alergias e intolerancias?',
    answer:
      'Las tomamos como restricciones de seguridad, no como simples preferencias. Cuéntanos tus alergias o intolerancias al hacer tu pedido y las usaremos para adaptar o descartar opciones.',
  },
  {
    id: 'planes',
    question: '¿Cómo funcionan los planes?',
    answer:
      `Ofrecemos tres opciones: Diario (un almuerzo), Semanal (cinco almuerzos) y Mensual (dieciséis almuerzos). Las reglas exactas de distribución, vigencia, programación de entregas y otros detalles comerciales serán confirmadas por el equipo de ${site.name}.`,
  },
  {
    id: 'pedido',
    question: '¿Cómo hago un pedido?',
    answer:
      'Puedes escribirnos por WhatsApp o completar el formulario de contacto. El equipo te confirmará tu plan, restricciones alimentarias y punto de entrega.',
  },
  {
    id: 'zona',
    question: '¿Dónde entregan?',
    answer:
      'El lanzamiento inicial es en Arequipa, Perú. La entrega es programada y puntual, en un punto de encuentro en la universidad.',
  },
  {
    id: 'personalizacion',
    question: '¿Puedo personalizar mis almuerzos?',
    answer:
      'Sí. El proceso comienza con tu perfil digestivo, luego se generan recomendaciones preliminares y un nutricionista las revisa antes de proponerte almuerzos adaptados a ti.',
  },
];
