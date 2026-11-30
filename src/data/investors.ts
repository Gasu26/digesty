/**
 * Investor page content sourced from the pitch deck.
 * Figures come from the "Digesty – Pitch Pre-Semilla" deck and are kept verbatim.
 */
export const investors = {
  slogan: 'Opción saludable para tu alocado horario',

  problem: {
    eyebrow: 'Problema',
    title: 'El dilema de los problemas digestivos: comer fuera de casa es un riesgo',
    points: [
      'Muchos jóvenes universitarios no almuerzan bien por falta de tiempo.',
      'Las restricciones digestivas e intolerancias complican la elección de menús.',
      'Las opciones de delivery suelen ser poco personalizables y repetitivas.',
    ],
  },

  market: {
    eyebrow: 'Mercado',
    title: 'Oportunidad',
    note: 'Cifras referenciales del pitch. Supuestos del equipo: 25% de prevalencia y 30% con poder de compra, a validar.',
    figures: [
      {
        label: 'TAM',
        value: 'US$ 1.23 B',
        detail: '3.15 M de jóvenes en Perú, Chile, Colombia y México con gastritis o afecciones digestivas.',
      },
      {
        label: 'SAM',
        value: 'US$ 439 M',
        detail: '1.26 M de personas en ciudades principales con cobertura y hábito de compra digital.',
      },
      {
        label: 'SOM (año 3)',
        value: 'US$ 1.96 M',
        detail: 'Meta de ingresos al tercer año.',
      },
    ],
    caveats: [
      'Supuestos del equipo: 25% de prevalencia y 30% con poder de compra, a validar.',
      'Muestra pequeña: estimación temprana que la ronda permite validar.',
    ],
    sources:
      'INEI Censo 2025 ...; JNE 2025 ...; La Cámara de Comercio de Lima (delivery US$1,942 M).',
  },

  model: {
    eyebrow: 'Modelo de negocio',
    title: 'Escalera de suscripción al 50% de margen',
    description:
      'Suscripciones recurrentes con un plan mensual como ancla. Margen bruto objetivo del 50%.',
    plans: [
      { name: 'Diario', price: 4.88, detail: 'Paga lo que comes' },
      { name: 'Semanal', price: 21.72, detail: 'Pack de 5 almuerzos' },
      { name: 'Mensual', price: 65.31, detail: 'Suscripción de 16 almuerzos · Modelo principal' },
    ],
  },

  unitEconomics: {
    eyebrow: 'Unit economics',
    title: 'Economía unitaria (piloto)',
    note: 'Métricas medidas en el piloto. Muestra pequeña: estimación temprana que la ronda permite validar.',
    items: [
      { label: 'CAC medido', value: 'US$ 61.51', detail: 'Costo de adquisición por cliente.' },
      {
        label: 'Gasto por participante',
        value: 'US$ 11.08',
        detail: 'US$ 8.16 en almuerzos de prueba + US$ 2.92 en publicidad.',
      },
      {
        label: 'Conversión a pago',
        value: '18%',
        detail: '30 participantes, 5.4 suscriptores reales.',
      },
      { label: 'LTV a 6 meses', value: 'US$ 196', detail: 'Ingreso esperado por cliente a seis meses.' },
      { label: 'LTV : CAC', value: '3.2 : 1', detail: 'Relación lifetime value / costo de adquisición.' },
      { label: 'Payback', value: '1.9 meses', detail: 'Tiempo para recuperar el CAC.' },
      { label: 'Churn estimado', value: '< 10% mensual', detail: 'Tasa de abandono mensual proyectada.' },
    ],
  },

  investment: {
    eyebrow: 'Ronda',
    title: 'Inversión pre-semilla',
    ask: 'Pedimos US$ 100,000 pre-semilla por 15%',
    valuation: {
      preMoney: 'US$ 566,000',
      postMoney: 'US$ 666,000',
    },
    useOfFunds: [
      '45% Captación de clientes (CAC) $45,000 USD (~730 clientes nuevos a un CAC de US$ 61.50)',
      '30% Cocina y operaciones $30,000 USD (Equipamiento de Dark Kitchens)',
      '15% Tecnología y plataforma $15,000 USD (Automatización de triaje y suscripciones)',
      '10% Respaldos legal y clínico $10,000 USD (Registro de marca, S.A.C. y aval clínico)',
    ],
    milestones: [
      'Usuarios Activos Recurrentes 500 usuarios',
      'Ingreso Anual Recurrente (ARR) US$ 195,930 (Basado en US$ 65.31/mes x 6 meses promedio)',
      'Consolidación de Mercado Arequipa + Lima Top',
      'Expansión Operativa Escala en Dark Kitchens',
      'LTV:CAC de 3.2:1',
    ],
  },

  competition: {
    eyebrow: 'Competencia',
    title: 'Solo Digesty',
    description: 'Comparativa frente a opciones cercanas del mercado.',
    rows: [
      { feature: 'Suscripción por plan', manzanaVerde: true, fitia: true, menusEjecutivos: true, digesty: true },
      { feature: 'Entrega de comida a domicilio', manzanaVerde: true, fitia: true, menusEjecutivos: false, digesty: true },
      { feature: 'Aval de nutricionista clínico', manzanaVerde: true, fitia: true, menusEjecutivos: false, digesty: true },
      { feature: 'Menú terapéutico para gastritis', manzanaVerde: false, fitia: false, menusEjecutivos: false, digesty: true },
      { feature: 'Empaque al vacío y térmico (Nutri-Thermic)', manzanaVerde: false, fitia: false, menusEjecutivos: false, digesty: true },
      { feature: 'Monitoreo semanal de síntomas digestivos', manzanaVerde: false, fitia: false, menusEjecutivos: false, digesty: true },
    ],
    moat: 'Ventaja defendible (Moat): Aval Clínico, Empaque Nutri-Thermic y Monitoreo de Síntomas.',
    callout: '0% irritantes, gastro-protector, 90% alivio síntomas',
  },

  team: {
    eyebrow: 'Equipo',
    title: 'Cofundadoras y cofundadores',
    description: 'Equipo fundador. Roles definidos por el pitch.',
    members: [
      {
        name: 'Mariajose',
        role: 'CEO',
        initial: 'M',
        responsibilities: 'Marketing, marca, captación y alianzas.',
        description:
          'Liderazgo y ventas en el sector gastronómico. Producción audiovisual, branding y captación en redes (CAC). Alianzas con universidades y espacios meta.',
      },
      {
        name: 'Caleb',
        role: 'COO',
        initial: 'C',
        responsibilities: 'Cocina, estandarización y control operativo.',
        description:
          'Recetas estandarizadas y operación en Dark Kitchen. Gestión eficiente y resguardo del Margen Bruto (50%).',
      },
      {
        name: 'Rodrigo',
        role: 'CTO',
        initial: 'R',
        responsibilities: 'Producto digital y plataforma web.',
        description:
          'Liderazgo estratégico: dirige equipos y alinea sus objetivos con la visión del negocio. Adaptabilidad: responde rápidamente a los cambios del mercado.',
      },
      {
        name: 'Andrea',
        role: 'Finanzas (CFO)',
        initial: 'A',
        responsibilities: 'Alianzas, control financiero y experiencia.',
        description:
          'Proactiva, emprendedora y orientada a las alianzas estratégicas, oportunidades de negocio y control financiero.',
      },
    ],
  },

  roadmap: {
    eyebrow: 'Hoja de ruta',
    title: 'De Arequipa hacia la región',
    stages: [
      { phase: 'Año 1', label: 'Arequipa y Lima Top' },
      { phase: 'Año 2', label: 'Expansión nacional y llegada a capitales clave de LATAM' },
    ],
    features: [
      'WhatsApp Business para pedidos y soporte',
      'Programa de fidelización',
      'Aplicación móvil',
    ],
  },

  references: {
    title: 'Fuentes y referencias',
    text: 'Salud y Prevalencia: Vargas et al. (2016) & Regional Prevalence Study (2014). Mercado e Inversión VC: Revista Economía (2025), Diario Gestión & Informe PECAP/COFIDE. Estructura de Capital y Métricas: Neauhaus, N. / Key Aspects in Venture Capital & Tracking VC Chart. Datos Operativos y Financieros: Modelo Operativo y Capacidad Instalada Digesty (2026).',
  },
} as const;
