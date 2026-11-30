import { site, formatSoles } from '../config/site';
import { plans } from './plans';
import { menu } from './menu';
import { faqItems } from './faq';

export type QuickReply = {
  /** Stable id used for analytics/test selectors. */
  id: string;
  /** Visible chip label. */
  label: string;
  /** Prompt text sent as the user message when the chip is clicked. */
  prompt: string;
  /** Explicit intent this chip maps to (chips bypass keyword guessing). */
  intent: Intent;
};

export type Intent =
  | 'greeting'
  | 'plans'
  | 'menu'
  | 'allergens'
  | 'order'
  | 'payments'
  | 'personalization'
  | 'coverage'
  | 'faq'
  | 'account'
  | 'contact'
  | 'investors'
  | 'fallback';

export type Reply = {
  text: string;
  /** When true, the text is trusted HTML that may contain links. */
  html?: boolean;
};

const currency = (value: number) => formatSoles(value);

/** Larger pool of quick-reply options. Only the first `VISIBLE_COUNT` are shown initially. */
export const quickReplies: QuickReply[] = [
  { id: 'plans', label: 'Planes', prompt: '¿Cuáles son los planes y precios?', intent: 'plans' },
  { id: 'prices', label: 'Precios', prompt: '¿Cuánto cuestan los almuerzos?', intent: 'plans' },
  { id: 'menu', label: 'Ingredientes y alérgenos', prompt: '¿Qué ingredientes y alérgenos tienen los platos?', intent: 'menu' },
  { id: 'order', label: '¿Cómo pido?', prompt: '¿Cómo hago un pedido?', intent: 'order' },
  { id: 'payments', label: 'Pagos', prompt: '¿Qué métodos de pago aceptan?', intent: 'payments' },
  { id: 'coverage', label: 'Entregas', prompt: '¿Dónde entregan?', intent: 'coverage' },
  { id: 'personalization', label: 'Personalización y cuestionario', prompt: '¿Cómo funciona la personalización?', intent: 'personalization' },
  { id: 'account', label: 'Cuenta y registro', prompt: '¿Cómo creo una cuenta?', intent: 'account' },
  { id: 'contact', label: 'Contacto', prompt: 'Quiero contactarlos', intent: 'contact' },
  { id: 'investors', label: 'Inversores', prompt: '¿Dónde veo la información para inversores?', intent: 'investors' },
  { id: 'faq', label: 'Preguntas frecuentes', prompt: 'Preguntas frecuentes', intent: 'faq' },
];

const normalize = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim();

const hasAny = (haystack: string, needles: string[]) => needles.some((needle) => haystack.includes(needle));

const keywords: Record<Exclude<Intent, 'fallback'>, string[]> = {
  greeting: ['hola', 'buenas', 'hey', 'saludos', 'buen dia', 'buenos dias', 'buenas tardes', 'buenas noches', 'que tal'],
  plans: ['plan', 'planes', 'precio', 'precios', 'costo', 'costos', 'cuanto', 'cuesta', 'cuestan', 'mensual', 'semanal', 'diario', 'suscripcion', 'subscripcion', 'membresia'],
  menu: ['plato', 'platos', 'menu', 'ingrediente', 'ingredientes', 'almuerzo', 'almuerzos', 'comida', 'comidas', 'platillo', 'platillos', 'carta'],
  allergens: ['alergeno', 'alergenos', 'alergia', 'alergias', 'intolerancia', 'intolerancias', 'gluten', 'lactosa', 'pescado', 'mariscos', 'cacahuate', 'mani', 'nueces', 'apio', 'huevo', 'huevos', 'soya', 'soja', 'sesamo'],
  order: ['pedido', 'pedir', 'orden', 'ordenar', 'comprar', 'encargar', 'whatsapp', 'pago', 'pagos', 'yape', 'plin', 'tarjeta', 'efectivo', 'transferencia'],
  payments: ['yape', 'plin', 'tarjeta', 'transferencia', 'efectivo', 'metodo de pago', 'formas de pago'],
  personalization: ['personaliza', 'personalizacion', 'perfil', 'digestivo', 'nutricionista', 'ia', 'recomendacion', 'recomendaciones', 'adaptar', 'adapta', 'medico', 'medica', 'cuestionario'],
  coverage: ['donde', 'zona', 'zonas', 'cobertura', 'entrega', 'entregan', 'delivery', 'arequipa', 'lima', 'direccion', 'ubicacion', 'lugar', 'mapa'],
  faq: ['pregunta', 'preguntas', 'frecuente', 'frecuentes', 'faq', 'duda', 'dudas', 'informacion'],
  account: ['cuenta', 'registro', 'registrarme', 'login', 'iniciar sesion', 'ingresar', 'acceder', 'perfil', 'mis pedidos'],
  contact: ['contacto', 'contactar', 'escribir', 'instagram', 'correo', 'email', 'hablar', 'llamar', 'telefono', 'celular', 'mensaje'],
  investors: ['inversores', 'inversion', 'pitch', 'ronda', 'financiamiento', 'valuacion', 'startup', 'equipo directivo'],
};

export function matchIntent(rawInput: string): Intent {
  const input = normalize(rawInput);
  if (!input) return 'fallback';

  if (hasAny(input, keywords.greeting)) return 'greeting';
  if (hasAny(input, keywords.allergens)) return 'allergens';
  if (hasAny(input, keywords.plans)) return 'plans';
  if (hasAny(input, keywords.order)) return 'order';
  if (hasAny(input, keywords.payments)) return 'payments';
  if (hasAny(input, keywords.personalization)) return 'personalization';
  if (hasAny(input, keywords.coverage)) return 'coverage';
  if (hasAny(input, keywords.faq)) return 'faq';
  if (hasAny(input, keywords.account)) return 'account';
  if (hasAny(input, keywords.contact)) return 'contact';
  if (hasAny(input, keywords.investors)) return 'investors';
  if (hasAny(input, keywords.menu)) return 'menu';

  return 'fallback';
}

function faqAnswer(id: string): string {
  const item = faqItems.find((faq) => faq.id === id);
  return item?.answer ?? '';
}

function pagePath(base: string, slug: string): string {
  const cleanBase = base.replace(/\/+$/, '') || '/';
  return cleanBase === '/' ? `/${slug}` : `${cleanBase}/${slug}`;
}

function greetingReply(): string {
  return `¡Hola! Soy el asistente virtual de ${site.name}. Puedo ayudarte con planes, ingredientes, alérgenos, cómo pedir, pagos, personalización, entregas y más. ¿Qué te gustaría saber?`;
}

function plansReply(): string {
  const list = plans
    .map((plan) => {
      const perLunch = plan.perLunch ?? plan.price / plan.lunches;
      return `• ${plan.name}: ${plan.quantity} — ${currency(plan.price)} (${currency(perLunch)} por almuerzo)`;
    })
    .join('\n');
  return `Nuestros planes son:\n\n${list}\n\nEl plan Mensual es el modelo comercial principal.`;
}

function menuReply(): string {
  const list = menu
    .map((dish) => {
      const availability = dish.available ? '' : ' (no disponible por ahora)';
      const allergens = dish.allergens.length
        ? dish.allergens.join(', ')
        : 'Ninguno identificado';
      return `• ${dish.name}${availability}\n  Ingredientes: ${dish.ingredients.join(', ')}.\n  Alérgenos: ${allergens}.\n  Precio: ${currency(dish.price)}.`;
    })
    .join('\n\n');
  return `Este es nuestro menú actual:\n\n${list}\n\nLas alergias e intolerancias las tratamos como restricciones de seguridad, no como simples preferencias.`;
}

function orderReply(): string {
  return faqAnswer('pedido');
}

function paymentsReply(): string {
  return `Aceptamos Yape, Plin, tarjeta de débito o crédito, transferencia bancaria y efectivo contra entrega. En el checkout puedes elegir el que prefieras y el equipo te confirmará los datos para completarlo.`;
}

function personalizationReply(): string {
  return `${faqAnswer('personalizacion')} Recuerda: ${site.name} no diagnostica ni reemplaza la orientación de un médico o nutricionista.`;
}

function coverageReply(): string {
  return faqAnswer('zona');
}

function faqListReply(): string {
  const list = faqItems.map((faq) => `• ${faq.question}`).join('\n');
  return `Estas son algunas preguntas frecuentes:\n\n${list}\n\nSi quieres ampliar alguna, escríbeme el tema.`;
}

function accountReply(base: string): string {
  const registerHref = pagePath(base, 'registro');
  const loginHref = pagePath(base, 'login');
  return [
    `Puedes crear tu cuenta desde <a href="${registerHref}">Registro</a> e iniciar sesión desde <a href="${loginHref}">Iniciar sesión</a>.`,
    `Tus datos (perfil digestivo, pedidos y direcciones) se guardan solo en este navegador.`
  ].join(' ');
}

function contactReply(base: string): string {
  const contactHref = pagePath(base, 'contacto');
  const whatsappUrl = `https://wa.me/${site.contact.whatsapp}`;

  return [
    'Estos son nuestros canales de contacto:',
    '',
    `• <a href="${contactHref}">Formulario de contacto</a>`,
    `• <a href="${whatsappUrl}" target="_blank" rel="noopener noreferrer">WhatsApp ${site.contact.whatsappLabel}</a>`,
    `• <a href="${site.contact.instagramUrl}" target="_blank" rel="noopener noreferrer">Instagram @${site.contact.instagram}</a>`,
    `• <a href="mailto:${site.contact.email}">Correo: ${site.contact.email}</a>`,
  ].join('\n');
}

function investorsReply(base: string): string {
  const investorsHref = pagePath(base, 'inversores');
  return `Puedes conocer la propuesta, cifras del pitch, equipo, roadmap y uso de fondos en <a href="${investorsHref}">Inversores</a>. Allí está el resumen preparado para quienes quieran acompañar a ${site.name}.`;
}

function fallbackReply(base: string): string {
  const contactHref = pagePath(base, 'contacto');
  const whatsappUrl = `https://wa.me/${site.contact.whatsapp}`;

  return [
    'No tengo una respuesta preparada para eso. Te derivo al equipo:',
    '',
    `• <a href="${contactHref}">Formulario de contacto</a>`,
    `• <a href="${whatsappUrl}" target="_blank" rel="noopener noreferrer">WhatsApp ${site.contact.whatsappLabel}</a>`,
    `• <a href="${site.contact.instagramUrl}" target="_blank" rel="noopener noreferrer">Instagram @${site.contact.instagram}</a>`,
    `• <a href="mailto:${site.contact.email}">Correo: ${site.contact.email}</a>`,
  ].join('\n');
}

export function getReply(intent: Intent, context: { base: string }): Reply {
  switch (intent) {
    case 'greeting':
      return { text: greetingReply() };
    case 'plans':
      return { text: plansReply() };
    case 'menu':
    case 'allergens':
      return { text: menuReply() };
    case 'order':
      return { text: orderReply() };
    case 'payments':
      return { text: paymentsReply() };
    case 'personalization':
      return { text: personalizationReply() };
    case 'coverage':
      return { text: coverageReply() };
    case 'faq':
      return { text: faqListReply() };
    case 'account':
      return { text: accountReply(context.base), html: true };
    case 'contact':
      return { text: contactReply(context.base), html: true };
    case 'investors':
      return { text: investorsReply(context.base), html: true };
    case 'fallback':
    default:
      return { text: fallbackReply(context.base), html: true };
  }
}
