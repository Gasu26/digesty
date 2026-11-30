/**
 * Central site configuration.
 * Change the brand name, slogan or contact data here and the whole site updates.
 */
export const site = {
  name: 'Digesty',
  tagline: 'Almuerzos saludables personalizados para tu bienestar digestivo',
  description:
    'Digesty es una Startup de salud digital que busca mejorar el bienestar digestivo en jóvenes universitarios. Ofrece almuerzos saludables personalizados para personas con problemas digestivos, restricciones alimentarias y poco tiempo para cocinar.',
  lang: 'es',
  // Exchange rate used to display plan and dish prices in soles (S/) across the site.
  // Investor and company figures stay in US$ as provided in the pitch.
  // S/ per US$, change here.
  exchangeRate: 3.75,
  // Browser toolbar color (meta theme-color). Meta tags cannot read CSS variables,
  // so keep these in sync with --brand (light) and --bg (dark) in src/styles/theme.css.
  themeColor: { light: '#4443bb', dark: '#12121a' },
  contact: {
    email: 'hola@digesty.example',
    // International format, digits only (used for the WhatsApp link). Placeholder number.
    whatsapp: '51900000000',
    whatsappLabel: '+51 900 000 000',
    instagram: 'digesty_global',
    instagramUrl: 'https://www.instagram.com/digesty_global/',
    city: 'Arequipa, Perú',
    hours: 'Horario por confirmar',
  },
  nav: [
    { href: '/', label: 'Inicio' },
    { href: '/almuerzos', label: 'Almuerzos' },
    { href: '/como-funciona', label: 'Cómo funciona' },
    { href: '/planes', label: 'Planes' },
    { href: '/personalizacion', label: 'Personalización' },
    { href: '/nosotros', label: 'Nosotros' },
    { href: '/testimonios', label: 'Testimonios' },
    { href: '/preguntas', label: 'Preguntas' },
    { href: '/contacto', label: 'Contacto' },
    { href: '/inversores', label: 'Inversores' },
  ],
} as const;

/**
 * Format a US dollar source value as Peruvian soles using the configured rate.
 * Use this helper for every plan, dish, cart and demo price shown to visitors.
 */
export function formatSoles(value: number): string {
  // Multiply by 100 first to reduce floating-point drift on common pitch values.
  const inCents = Math.round(value * 100 * site.exchangeRate);
  return `S/ ${(inCents / 100).toFixed(2)}`;
}
