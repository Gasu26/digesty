import type { Dish } from './menu';

export type StudentProfile = {
  firstName: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  digestiveProfile: string;
  allergies: string[];
  plan: {
    name: string;
    price: number;
    meals: number;
    used: number;
    renewal: string;
  };
  nextDelivery: {
    date: string;
    timeWindow: string;
    address: string;
  };
  /** Zero-based index matching `orderSteps`. */
  currentOrderStep: number;
};

export const studentProfile: StudentProfile = {
  firstName: 'Camila',
  email: 'camila.vega@digesty.example',
  phone: '+51 900 000 001',
  city: 'Arequipa, Perú',
  address: 'Calle Pizarro 210, Cayma',
  digestiveProfile: 'Gastritis leve y reflujo ocasional',
  allergies: ['Gluten', 'Lactosa'],
  plan: {
    name: 'Plan Mensual',
    price: 65.31,
    meals: 16,
    used: 9,
    renewal: 'por confirmar',
  },
  nextDelivery: {
    date: 'Hoy',
    timeWindow: '12:30 – 13:30',
    address: 'Calle Pizarro 210, Cayma',
  },
  currentOrderStep: 4,
};

export const orderSteps = [
  'Pedido recibido',
  'Pago confirmado',
  'En preparación',
  'Listo para despacho',
  'En camino',
  'Entregado',
] as const;

export type OrderHistoryRow = {
  date: string;
  dish: string;
  status: string;
  total: number;
  payment: 'pendiente' | 'confirmado';
};

export const orderHistory: OrderHistoryRow[] = [
  {
    date: '18 nov 2025',
    dish: 'Pollo al vapor con arroz y verduras',
    status: 'Entregado',
    total: 4.99,
    payment: 'confirmado',
  },
  {
    date: '15 nov 2025',
    dish: 'Bowl de quinoa con vegetales',
    status: 'Entregado',
    total: 4.66,
    payment: 'confirmado',
  },
  {
    date: '12 nov 2025',
    dish: 'Pescado a la plancha con camote',
    status: 'Entregado',
    total: 5.49,
    payment: 'confirmado',
  },
  {
    date: '10 nov 2025',
    dish: 'Crema de zapallo sin lácteos',
    status: 'Cancelado',
    total: 0,
    payment: 'pendiente',
  },
];

export const favoriteDishes = [
  'Pollo al vapor con arroz y verduras',
  'Bowl de quinoa con vegetales',
];

export type StudentReview = {
  dish: string;
  rating: number;
  comment: string;
};

export const studentReviews: StudentReview[] = [
  {
    dish: 'Pollo al vapor con arroz y verduras',
    rating: 5,
    comment: 'Muy suave y justo en porción. No me causó pesadez.',
  },
  {
    dish: 'Tallarines con zanahoria al vapor',
    rating: 4,
    comment: 'Rico, aunque preferiría un poco menos de sal.',
  },
];

/**
 * Very small recommendation helper for the demo.
 * It only hides dishes that contain one of the student's allergies
 * and keeps dishes currently available.
 */
export function recommendDishes(menu: Dish[], profile: StudentProfile): Dish[] {
  const profileAllergies = profile.allergies.map((a) => a.toLowerCase());
  return menu.filter(
    (dish) =>
      dish.available &&
      !dish.allergens.some((allergen) =>
        profileAllergies.includes(allergen.toLowerCase())
      )
  );
}

export type Kpi = {
  name: string;
  /** String labels are rendered as-is; numbers are formatted as soles. */
  value: string | number;
  detail?: string;
};

export const kpiData: Kpi[] = [
  { name: 'Clientes registrados', value: '312', detail: 'últimos 30 días' },
  { name: 'Suscripciones activas', value: '178', detail: 'plan mensual principal' },
  { name: 'Pedidos del día', value: '47', detail: 'hasta las 14:00' },
  { name: 'Ingresos diarios', value: 231.4, detail: 'ventas confirmadas' },
  { name: 'Almuerzos más vendidos', value: 'Pollo al vapor', detail: '120 esta semana' },
  { name: 'Pedidos pendientes', value: '12', detail: 'por preparar' },
  { name: 'Entregas en curso', value: '8', detail: 'repartidores activos' },
  { name: 'Nuevos clientes', value: '23', detail: 'esta semana' },
  { name: 'Retención', value: '68 %', detail: 'mensual estimada' },
  { name: 'Renovaciones', value: '15', detail: 'próximas 48 h' },
  { name: 'Demanda por plato y zona', value: 'Ver gráfico', detail: 'distritos de Arequipa' },
  { name: 'Valor promedio de pedido', value: 4.92, detail: 'últimos 7 días' },
];

export type TopDish = {
  name: string;
  value: number;
};

export const topDishesData: TopDish[] = [
  { name: 'Pollo al vapor', value: 120 },
  { name: 'Tallarines c/ zanahoria', value: 95 },
  { name: 'Pescado a la plancha', value: 78 },
  { name: 'Bowl de quinoa', value: 64 },
  { name: 'Pavo c/ camote', value: 52 },
];

export type DemandZone = {
  zone: string;
  dishes: Record<string, number>;
};

export const demandByZoneData: DemandZone[] = [
  {
    zone: 'Cayma',
    dishes: { 'Pollo al vapor': 34, 'Tallarines c/ zanahoria': 22, Pescado: 18, 'Bowl de quinoa': 12, 'Pavo c/ camote': 8 },
  },
  {
    zone: 'Yanahuara',
    dishes: { 'Pollo al vapor': 28, 'Tallarines c/ zanahoria': 19, Pescado: 15, 'Bowl de quinoa': 10, 'Pavo c/ camote': 6 },
  },
  {
    zone: 'Miraflores (Arequipa)',
    dishes: { 'Pollo al vapor': 25, 'Tallarines c/ zanahoria': 17, Pescado: 14, 'Bowl de quinoa': 9, 'Pavo c/ camote': 5 },
  },
  {
    zone: 'Selva Alegre',
    dishes: { 'Pollo al vapor': 20, 'Tallarines c/ zanahoria': 14, Pescado: 11, 'Bowl de quinoa': 7, 'Pavo c/ camote': 4 },
  },
  {
    zone: 'Cerro Colorado',
    dishes: { 'Pollo al vapor': 18, 'Tallarines c/ zanahoria': 12, Pescado: 10, 'Bowl de quinoa': 6, 'Pavo c/ camote': 3 },
  },
  {
    zone: 'Mariano Melgar',
    dishes: { 'Pollo al vapor': 15, 'Tallarines c/ zanahoria': 11, Pescado: 9, 'Bowl de quinoa': 5, 'Pavo c/ camote': 2 },
  },
];

export type PendingOrder = {
  id: string;
  client: string;
  dish: string;
  zone: string;
  payment: 'pendiente' | 'confirmado';
};

export const pendingOrders: PendingOrder[] = [
  { id: 'PED-1024', client: 'Camila R.', dish: 'Pollo al vapor con arroz y verduras', zone: 'Cayma', payment: 'confirmado' },
  { id: 'PED-1025', client: 'Andrés G.', dish: 'Bowl de quinoa con vegetales', zone: 'Yanahuara', payment: 'pendiente' },
  { id: 'PED-1026', client: 'Lucía M.', dish: 'Pescado a la plancha con camote', zone: 'Miraflores (Arequipa)', payment: 'confirmado' },
  { id: 'PED-1027', client: 'Mateo S.', dish: 'Tallarines con zanahoria al vapor', zone: 'Selva Alegre', payment: 'pendiente' },
];

export type ActiveDelivery = {
  id: string;
  client: string;
  zone: string;
  courier: string;
  eta: string;
};

export const activeDeliveries: ActiveDelivery[] = [
  { id: 'PED-1019', client: 'Diego V.', zone: 'Cayma', courier: 'Rodrigo', eta: '12:45' },
  { id: 'PED-1020', client: 'Sofía T.', zone: 'Yanahuara', courier: 'Caleb', eta: '13:00' },
  { id: 'PED-1021', client: 'Bruno P.', zone: 'Selva Alegre', courier: 'Mariajose', eta: '13:10' },
  { id: 'PED-1022', client: 'Elena Q.', zone: 'Cerro Colorado', courier: 'Andrea', eta: '13:25' },
];

export const adminModules = [
  'Clientes',
  'Platos',
  'Inventario',
  'Nutrición',
  'Pedidos',
  'Pagos',
  'Suscripciones',
  'Repartidores',
  'Zonas',
  'Reseñas',
  'Reportes',
];

export const adminTeam = ['Caleb', 'Andrea', 'Mariajose', 'Rodrigo'];

/* Admin orders — six verbatim states from the master document. */
export type AdminOrderStatus =
  | 'Pedido recibido'
  | 'Pago confirmado'
  | 'En preparación'
  | 'Listo para despacho'
  | 'En camino'
  | 'Entregado';

export type AdminOrder = {
  id: string;
  client: string;
  dish: string;
  status: AdminOrderStatus;
  zone: string;
  payment: 'pendiente' | 'confirmado';
  incident?: string;
};

export const adminOrders: AdminOrder[] = [
  {
    id: 'PED-1030',
    client: 'Valeria H.',
    dish: 'Pollo al vapor con arroz y verduras',
    status: 'Pedido recibido',
    zone: 'Cayma',
    payment: 'pendiente',
  },
  {
    id: 'PED-1029',
    client: 'Camila R.',
    dish: 'Bowl de quinoa con vegetales',
    status: 'Pago confirmado',
    zone: 'Yanahuara',
    payment: 'confirmado',
  },
  {
    id: 'PED-1028',
    client: 'Andrés G.',
    dish: 'Tallarines con zanahoria al vapor',
    status: 'En preparación',
    zone: 'Selva Alegre',
    payment: 'confirmado',
  },
  {
    id: 'PED-1026',
    client: 'Lucía M.',
    dish: 'Pescado a la plancha con camote',
    status: 'Listo para despacho',
    zone: 'Miraflores (Arequipa)',
    payment: 'confirmado',
  },
  {
    id: 'PED-1024',
    client: 'Diego V.',
    dish: 'Pavo con camote y ensalada',
    status: 'En camino',
    zone: 'Cerro Colorado',
    payment: 'confirmado',
    incident: 'Retraso estimado 10 min por tráfico',
  },
  {
    id: 'PED-1018',
    client: 'Sofía T.',
    dish: 'Crema de zapallo sin lácteos',
    status: 'Entregado',
    zone: 'Mariano Melgar',
    payment: 'confirmado',
  },
];

/* Admin inventory. */
export type InventoryItem = {
  dish: string;
  units: number;
  soldOut: boolean;
  lowStock: boolean;
  demand: number;
  category: string;
};

export const inventoryData: InventoryItem[] = [
  { dish: 'Pollo al vapor con arroz y verduras', units: 0, soldOut: true, lowStock: false, demand: 120, category: 'Proteína' },
  { dish: 'Tallarines con zanahoria al vapor', units: 8, soldOut: false, lowStock: true, demand: 95, category: 'Pasta' },
  { dish: 'Bowl de quinoa con vegetales', units: 14, soldOut: false, lowStock: true, demand: 64, category: 'Vegano' },
  { dish: 'Pescado a la plancha con camote', units: 32, soldOut: false, lowStock: false, demand: 78, category: 'Proteína' },
  { dish: 'Pavo con camote y ensalada', units: 45, soldOut: false, lowStock: false, demand: 52, category: 'Proteína' },
  { dish: 'Crema de zapallo sin lácteos', units: 22, soldOut: false, lowStock: false, demand: 38, category: 'Sopa' },
];

/* Cancellation rules — verbatim from the master document. */
export const cancellationRules = [
  {
    state: 'Antes de comenzar la preparación',
    rule: 'se permite cancelar.',
  },
  {
    state: 'Durante la preparación',
    rule: 'cancelación sujeta a revisión.',
  },
  {
    state: 'Cuando el pedido está en camino',
    rule: 'no se permite cancelar normalmente.',
  },
  {
    state: 'Si Digesty cancela por inconvenientes propios',
    rule: 'gestionar reembolso o solución para el cliente.',
  },
];

/* Admin reviews — only purchased dishes. */
export type AdminReview = {
  dish: string;
  author: string;
  rating: number;
  comment: string;
};

export const adminReviews: AdminReview[] = [
  {
    dish: 'Pollo al vapor con arroz y verduras',
    author: 'Camila R.',
    rating: 5,
    comment: 'Ligero y justo en porción. Me cayó muy bien.',
  },
  {
    dish: 'Tallarines con zanahoria al vapor',
    author: 'Andrés G.',
    rating: 4,
    comment: 'Rico, aunque con un poco más de sal quedaría mejor.',
  },
  {
    dish: 'Bowl de quinoa con vegetales',
    author: 'Lucía M.',
    rating: 5,
    comment: 'Perfecto para días de digestión sensible.',
  },
  {
    dish: 'Pescado a la plancha con camote',
    author: 'Diego V.',
    rating: 3,
    comment: 'Buen sabor, pero llegó tibio.',
  },
];

/* Client addresses. */
export type ClientAddress = {
  id: string;
  label: string;
  address: string;
  reference: string;
};

export const clientAddresses: ClientAddress[] = [
  {
    id: 'dir-1',
    label: 'Casa',
    address: 'Calle Pizarro 210, Cayma, Arequipa',
    reference: 'Portón azul, timbre 2B',
  },
  {
    id: 'dir-2',
    label: 'Universidad',
    address: 'Av. Universitaria 601, Campus Norte',
    reference: 'Entrada principal, módulo de ciencias',
  },
  {
    id: 'dir-3',
    label: 'Trabajo',
    address: 'Calle Comercio 456, Oficina 301, Cercado',
    reference: 'Recepción pide por Camila R.',
  },
];

/* Client in-app notifications. */
export type NotificationCategory =
  | 'registro y verificación'
  | 'confirmación de pagos'
  | 'estados de pedidos'
  | 'retrasos'
  | 'renovaciones'
  | 'pagos fallidos'
  | 'respuestas de soporte';

export type Notification = {
  id: string;
  title: string;
  body: string;
  category: NotificationCategory;
  date: string;
  read: boolean;
};

export const notificationList: Notification[] = [
  {
    id: 'notif-1',
    title: 'Bienvenida a Digesty',
    body: 'Tu cuenta está activa. No necesitas confirmar tu correo.',
    category: 'registro y verificación',
    date: 'Hoy, 09:00',
    read: true,
  },
  {
    id: 'notif-2',
    title: 'Pago confirmado',
    body: 'Recibimos el pago de tu plan mensual.',
    category: 'confirmación de pagos',
    date: 'Hoy, 09:05',
    read: true,
  },
  {
    id: 'notif-3',
    title: 'Pedido en preparación',
    body: 'Tu almuerzo de hoy está siendo preparado.',
    category: 'estados de pedidos',
    date: 'Hoy, 10:30',
    read: false,
  },
  {
    id: 'notif-4',
    title: 'Retraso en la entrega',
    body: 'El repartidor indica un retraso estimado de 10 min.',
    category: 'retrasos',
    date: 'Hoy, 12:15',
    read: false,
  },
  {
    id: 'notif-5',
    title: 'Renovación próxima',
    body: 'Tu plan mensual vence en 5 días. Confirma si deseas renovar.',
    category: 'renovaciones',
    date: 'Ayer, 18:00',
    read: true,
  },
  {
    id: 'notif-6',
    title: 'Pago fallido',
    body: 'Pago rechazado. No se realizó ningún cobro.',
    category: 'pagos fallidos',
    date: '15 nov 2025',
    read: true,
  },
  {
    id: 'notif-7',
    title: 'Respuesta de soporte',
    body: 'El equipo respondió tu consulta sobre horarios de entrega.',
    category: 'respuestas de soporte',
    date: '14 nov 2025',
    read: true,
  },
];

/* Medical documents UI-only list. */
export type MedicalDocument = {
  id: string;
  name: string;
  type: string;
  date: string;
  status: 'verificado' | 'pendiente';
};

export const medicalDocumentList: MedicalDocument[] = [
  {
    id: 'doc-1',
    name: 'Informe_nutricional_2025.pdf',
    type: 'Nutrición',
    date: '10 oct 2025',
    status: 'verificado',
  },
  {
    id: 'doc-2',
    name: 'Resultados_laboratorio_2025.pdf',
    type: 'Laboratorio',
    date: '05 oct 2025',
    status: 'pendiente',
  },
  {
    id: 'doc-3',
    name: 'Receta_médica_nov2025.jpg',
    type: 'Receta',
    date: '01 oct 2025',
    status: 'verificado',
  },
];

/* Admin client management. */
export type DemoClient = {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  digestiveProfile: string;
  allergies: string[];
  plan: string;
  status: 'activo' | 'inactivo' | 'por verificar';
};

export const adminClients: DemoClient[] = [
  {
    id: 'CLI-001',
    name: 'Camila R.',
    email: 'camila.vega@digesty.example',
    phone: '+51 900 000 001',
    city: 'Arequipa',
    digestiveProfile: 'Gastritis leve y reflujo ocasional',
    allergies: ['Gluten', 'Lactosa'],
    plan: 'Plan Mensual',
    status: 'activo',
  },
  {
    id: 'CLI-002',
    name: 'Andrés G.',
    email: 'andres.garcia@digesty.example',
    phone: '+51 900 000 002',
    city: 'Arequipa',
    digestiveProfile: 'Intolerancia a la lactosa',
    allergies: ['Lactosa'],
    plan: 'Plan Semanal',
    status: 'activo',
  },
  {
    id: 'CLI-003',
    name: 'Lucía M.',
    email: 'lucia.mendoza@digesty.example',
    phone: '+51 900 000 003',
    city: 'Arequipa',
    digestiveProfile: 'Colon irritable',
    allergies: ['Fructosa'],
    plan: 'Plan Mensual',
    status: 'activo',
  },
  {
    id: 'CLI-004',
    name: 'Diego V.',
    email: 'diego.vargas@digesty.example',
    phone: '+51 900 000 004',
    city: 'Arequipa',
    digestiveProfile: 'Gastritis crónica',
    allergies: [],
    plan: 'Plan Diario',
    status: 'por verificar',
  },
  {
    id: 'CLI-005',
    name: 'Sofía T.',
    email: 'sofia.torres@digesty.example',
    phone: '+51 900 000 005',
    city: 'Arequipa',
    digestiveProfile: 'Reflujo',
    allergies: ['Cítricos'],
    plan: 'Plan Semanal',
    status: 'inactivo',
  },
];

/* Admin nutrition / digestive profile review flow. */
export type NutritionProfile = {
  client: string;
  condition: string;
  aiStage: 'preliminar' | 'en revisión' | 'validado';
  aiNotes: string;
  nutritionistReview: string;
  validated: boolean;
};

export const nutritionProfiles: NutritionProfile[] = [
  {
    client: 'Camila R.',
    condition: 'Gastritis leve y reflujo ocasional',
    aiStage: 'preliminar',
    aiNotes:
      'Análisis preliminar: evitar irritantes, preferir cocción al vapor y horneado.',
    nutritionistReview: 'Pendiente de validación profesional',
    validated: false,
  },
  {
    client: 'Andrés G.',
    condition: 'Intolerancia a la lactosa',
    aiStage: 'en revisión',
    aiNotes:
      'Recomendación inicial: menú sin lácteos ni traza de leche.',
    nutritionistReview: 'Nutricionista revisa alérgenos cruzados',
    validated: false,
  },
  {
    client: 'Lucía M.',
    condition: 'Colon irritable',
    aiStage: 'validado',
    aiNotes:
      'Plan bajo FODMAP aprobado para primera fase.',
    nutritionistReview: 'Validado por Dra. López — nutricionista clínica',
    validated: true,
  },
  {
    client: 'Diego V.',
    condition: 'Gastritis crónica',
    aiStage: 'preliminar',
    aiNotes:
      'Sugerencia inicial: evitar café, alcohol, picante y comidas muy grasas.',
    nutritionistReview: 'Pendiente de validación profesional',
    validated: false,
  },
];

/* Admin payments (including failed payments and vouchers). */
export type DemoPayment = {
  id: string;
  orderId: string;
  client: string;
  method: 'Yape' | 'Plin' | 'Tarjeta' | 'Transferencia' | 'Efectivo';
  amount: number;
  status: 'confirmado' | 'fallido' | 'pendiente';
  voucher?: string;
  failureReason?: string;
  date: string;
};

export const adminPayments: DemoPayment[] = [
  {
    id: 'PAG-2001',
    orderId: 'PED-1030',
    client: 'Valeria H.',
    method: 'Yape',
    amount: 21.72,
    status: 'confirmado',
    voucher: 'Comprobante #Y-8842',
    date: '29 nov 2025',
  },
  {
    id: 'PAG-2002',
    orderId: 'PED-1025',
    client: 'Andrés G.',
    method: 'Plin',
    amount: 21.72,
    status: 'fallido',
    failureReason: 'Saldo insuficiente en la cuenta origen',
    date: '29 nov 2025',
  },
  {
    id: 'PAG-2003',
    orderId: 'PED-1026',
    client: 'Lucía M.',
    method: 'Tarjeta',
    amount: 5.49,
    status: 'confirmado',
    voucher: 'Autorización #TX-5512',
    date: '29 nov 2025',
  },
  {
    id: 'PAG-2004',
    orderId: 'PED-1027',
    client: 'Mateo S.',
    method: 'Transferencia',
    amount: 21.72,
    status: 'pendiente',
    date: '29 nov 2025',
  },
  {
    id: 'PAG-2005',
    orderId: 'PED-1019',
    client: 'Diego V.',
    method: 'Efectivo',
    amount: 4.99,
    status: 'confirmado',
    voucher: 'Pago contra entrega',
    date: '28 nov 2025',
  },
];

/* Admin subscriptions (renewal, cancellation, history). */
export type DemoSubscription = {
  id: string;
  client: string;
  plan: 'Diario' | 'Semanal' | 'Mensual';
  price: number;
  status: 'activa' | 'por cancelar' | 'cancelada';
  renewalDate: string;
  history: { date: string; event: string }[];
};

export const adminSubscriptions: DemoSubscription[] = [
  {
    id: 'SUB-1001',
    client: 'Camila R.',
    plan: 'Mensual',
    price: 65.31,
    status: 'activa',
    renewalDate: '05 dic 2025',
    history: [
      { date: '05 nov 2025', event: 'Suscripción mensual creada' },
      { date: '20 nov 2025', event: 'Renovación automática confirmada' },
    ],
  },
  {
    id: 'SUB-1002',
    client: 'Andrés G.',
    plan: 'Semanal',
    price: 21.72,
    status: 'por cancelar',
    renewalDate: '02 dic 2025',
    history: [
      { date: '15 nov 2025', event: 'Suscripción semanal creada' },
      { date: '29 nov 2025', event: 'Cliente solicitó cancelación' },
    ],
  },
  {
    id: 'SUB-1003',
    client: 'Sofía T.',
    plan: 'Diario',
    price: 4.88,
    status: 'cancelada',
    renewalDate: '-',
    history: [
      { date: '10 nov 2025', event: 'Plan diario activado' },
      { date: '25 nov 2025', event: 'Cancelación efectuada' },
    ],
  },
];

/* Admin couriers. */
export type Courier = {
  id: string;
  name: string;
  phone: string;
  vehicle: string;
  zones: string[];
  active: boolean;
  deliveries: number;
};

export const adminCouriers: Courier[] = [
  {
    id: 'REP-001',
    name: 'Rodrigo',
    phone: '+51 900 000 011',
    vehicle: 'Moto',
    zones: ['Cayma', 'Yanahuara'],
    active: true,
    deliveries: 12,
  },
  {
    id: 'REP-002',
    name: 'Caleb',
    phone: '+51 900 000 012',
    vehicle: 'Moto',
    zones: ['Selva Alegre', 'Cerro Colorado'],
    active: true,
    deliveries: 9,
  },
  {
    id: 'REP-003',
    name: 'Mariajose',
    phone: '+51 900 000 013',
    vehicle: 'Auto',
    zones: ['Miraflores (Arequipa)', 'Mariano Melgar'],
    active: false,
    deliveries: 0,
  },
  {
    id: 'REP-004',
    name: 'Andrea',
    phone: '+51 900 000 014',
    vehicle: 'Moto',
    zones: ['Cercado', 'Jacobo Hunter'],
    active: true,
    deliveries: 7,
  },
];

/* Coverage zones with delivery costs. */
export type CoverageZone = {
  name: string;
  deliveryCost: string;
  active: boolean;
  orders: number;
};

export const coverageZones: CoverageZone[] = [
  { name: 'Cayma', deliveryCost: 'por confirmar', active: true, orders: 34 },
  { name: 'Yanahuara', deliveryCost: 'por confirmar', active: true, orders: 28 },
  { name: 'Miraflores (Arequipa)', deliveryCost: 'por confirmar', active: true, orders: 25 },
  { name: 'Selva Alegre', deliveryCost: 'por confirmar', active: true, orders: 20 },
  { name: 'Cerro Colorado', deliveryCost: 'por confirmar', active: true, orders: 18 },
  { name: 'Mariano Melgar', deliveryCost: 'por confirmar', active: true, orders: 15 },
  { name: 'Jacobo Hunter', deliveryCost: 'por confirmar', active: false, orders: 0 },
];

/* Admin report cards. */
export type ReportCard = {
  title: string;
  value: number;
  detail: string;
};

export const adminReports: ReportCard[] = [
  { title: 'Ventas del día', value: 231.4, detail: 'Total confirmado' },
  { title: 'Ticket promedio', value: 4.92, detail: 'Últimos 7 días' },
  { title: 'Tasa de conversión', value: 18, detail: 'Porcentaje' },
  { title: 'LTV:CAC', value: 3.2, detail: 'Múltiplo' },
  { title: 'Churn mensual', value: 9, detail: 'Porcentaje estimado' },
  { title: 'Payback', value: 1.9, detail: 'Meses estimados' },
];

/* Admin medical document review list. */
export type MedicalDocReview = {
  id: string;
  client: string;
  name: string;
  type: string;
  date: string;
  status: 'verificado' | 'pendiente';
  reviewer?: string;
};

export const adminMedicalDocs: MedicalDocReview[] = [
  {
    id: 'doc-1',
    client: 'Camila R.',
    name: 'Informe_nutricional_2025.pdf',
    type: 'Nutrición',
    date: '10 oct 2025',
    status: 'verificado',
    reviewer: 'Dra. López',
  },
  {
    id: 'doc-2',
    client: 'Andrés G.',
    name: 'Resultados_laboratorio_2025.pdf',
    type: 'Laboratorio',
    date: '05 oct 2025',
    status: 'pendiente',
  },
  {
    id: 'doc-3',
    client: 'Lucía M.',
    name: 'Receta_médica_nov2025.jpg',
    type: 'Receta',
    date: '01 oct 2025',
    status: 'verificado',
    reviewer: 'Dra. López',
  },
];

/* Admin team members with permissions and activity log. */
export type AdminUser = {
  name: string;
  role: string;
  permissions: string[];
  lastActivity: string;
};

export const adminUsers: AdminUser[] = [
  {
    name: 'Caleb',
    role: 'COO — Cocina, estandarización y control operativo',
    permissions: ['Pedidos', 'Inventario', 'Platos', 'Repartidores'],
    lastActivity: 'Hace 10 min',
  },
  {
    name: 'Andrea',
    role: 'Finanzas — Alianzas, control financiero y experiencia',
    permissions: ['Pagos', 'Suscripciones', 'Reportes', 'Zonas'],
    lastActivity: 'Hace 35 min',
  },
  {
    name: 'Mariajose',
    role: 'CEO — Marketing, marca, captación y alianzas',
    permissions: ['Clientes', 'Suscripciones', 'Reseñas', 'Reportes'],
    lastActivity: 'Hace 1 h',
  },
  {
    name: 'Rodrigo',
    role: 'CTO — Producto digital y plataforma web',
    permissions: ['Configuración', 'Administradores', 'Documentos médicos'],
    lastActivity: 'Hace 5 min',
  },
];

export const adminActivityLog = [
  { user: 'Rodrigo', action: 'Inicio de sesión', time: 'Hace 5 min' },
  { user: 'Caleb', action: 'Actualizó inventario de Pollo al vapor', time: 'Hace 10 min' },
  { user: 'Andrea', action: 'Revisó pago PAG-2002', time: 'Hace 35 min' },
  { user: 'Mariajose', action: 'Exportó reporte de ventas', time: 'Hace 1 h' },
  { user: 'Dra. López', action: 'Validó perfil de Lucía M.', time: 'Hace 2 h' },
];

/* Client dedicated subscription page. */
export type SubscriptionPayment = {
  date: string;
  amount: number;
  method: string;
  status: 'confirmado' | 'fallido';
};

export const subscriptionPayments: SubscriptionPayment[] = [
  { date: '05 nov 2025', amount: 65.31, method: 'Tarjeta', status: 'confirmado' },
  { date: '05 oct 2025', amount: 65.31, method: 'Yape', status: 'confirmado' },
  { date: '15 sep 2025', amount: 65.31, method: 'Plin', status: 'fallido' },
];

/* Client support tickets. */
export type SupportTicket = {
  id: string;
  subject: string;
  status: 'Abierto' | 'En revisión' | 'Resuelto';
  date: string;
  lastMessage: string;
};

export const supportTickets: SupportTicket[] = [
  {
    id: 'TKT-001',
    subject: 'Consulta sobre horarios de entrega',
    status: 'Resuelto',
    date: '14 nov 2025',
    lastMessage: 'Puedes recibir entre 12:30 y 13:30 en tu punto de encuentro.',
  },
  {
    id: 'TKT-002',
    subject: 'Cambio de dirección universitaria',
    status: 'En revisión',
    date: '28 nov 2025',
    lastMessage: 'Estamos verificando la nueva zona de cobertura.',
  },
];

/* Client favorite dishes with notes. */
export type FavoriteDish = {
  name: string;
  note: string;
};

export const clientFavorites: FavoriteDish[] = [
  { name: 'Pollo al vapor con arroz y verduras', note: 'Cae muy bien después de clases' },
  { name: 'Bowl de quinoa con vegetales', note: 'Ligero para días de digestión sensible' },
];
