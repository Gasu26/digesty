export type Plan = {
  /** Internal identifier for the plan. */
  id: string;
  /** Display name of the plan. */
  name: string;
  /** Quantity description, verbatim from the pitch. */
  quantity: string;
  /** Number of lunches included, used for the referential per-lunch price. */
  lunches: number;
  /** Price in US dollars (source value). Displayed in soles via `formatSoles`. */
  price: number;
  /** Optional explicit per-lunch price from the pitch. */
  perLunch?: number;
  /** Savings amount in US dollars (source value). Displayed in soles via `formatSoles`. */
  savings?: number;
  /** Incentive text for the plan. */
  incentive: string;
  /** Whether this plan is the main/recommended option. */
  recommended?: boolean;
};

/** Plan tiers for the Digesty landing page (pitch values, displayed in soles). */
export const plans: Plan[] = [
  {
    id: 'daily',
    name: 'Diario',
    quantity: 'Paga lo que comes',
    lunches: 1,
    price: 4.88,
    incentive: 'Flexibilidad total',
  },
  {
    id: 'weekly',
    name: 'Semanal',
    quantity: 'Pack de 5 almuerzos',
    lunches: 5,
    price: 21.72,
    perLunch: 4.34,
    savings: 1.6,
    incentive: 'Ahorro semanal',
  },
  {
    id: 'monthly',
    name: 'Mensual',
    quantity: 'Suscripción de 16 almuerzos',
    lunches: 16,
    price: 65.31,
    perLunch: 4.08,
    savings: 9.33,
    incentive: 'Ahorro mensual',
    recommended: true,
  },
];
