/**
 * Shared test helpers for Digesty Playwright tests.
 */

export const SITE_NAV_ROUTES = [
  { path: '/', label: 'Inicio' },
  { path: '/almuerzos', label: 'Almuerzos' },
  { path: '/como-funciona', label: 'Cómo funciona' },
  { path: '/planes', label: 'Planes' },
  { path: '/personalizacion', label: 'Personalización' },
  { path: '/nosotros', label: 'Nosotros' },
  { path: '/testimonios', label: 'Testimonios' },
  { path: '/preguntas', label: 'Preguntas' },
  { path: '/contacto', label: 'Contacto' },
  { path: '/inversores', label: 'Inversores' },
] as const;

export const EXTRA_ROUTES = [
  '/cuestionario',
  '/carrito',
  '/registro',
  '/login',
  '/terminos',
  '/privacidad',
  '/cuenta',
  '/admin',
] as const;

export const ADMIN_SUBMODULES = [
  '/admin/pedidos',
  '/admin/clientes',
  '/admin/inventario',
  '/admin/platos',
  '/admin/pagos',
  '/admin/suscripciones',
  '/admin/repartidores',
  '/admin/zonas',
  '/admin/resenas',
  '/admin/reportes',
  '/admin/nutricion',
  '/admin/cancelaciones',
  '/admin/documentos-medicos',
  '/admin/administradores',
  '/admin/configuracion',
] as const;

export const CUENTA_SUBMODULES = [
  '/cuenta/pedidos',
  '/cuenta/perfil',
  '/cuenta/suscripcion',
  '/cuenta/favoritos',
  '/cuenta/direcciones',
  '/cuenta/resenas',
  '/cuenta/soporte',
  '/cuenta/notificaciones',
  '/cuenta/documentos-medicos',
] as const;

/** Deprecated /demo routes that should now redirect. */
export const OLD_DEMO_ADMIN_SUBMODULES = [
  '/demo/admin/pedidos',
  '/demo/admin/inventario',
  '/demo/admin/cancelaciones',
  '/demo/admin/resenas',
  '/demo/admin/configuracion',
  '/demo/admin/clientes',
  '/demo/admin/platos',
  '/demo/admin/nutricion',
  '/demo/admin/pagos',
  '/demo/admin/suscripciones',
  '/demo/admin/repartidores',
  '/demo/admin/zonas',
  '/demo/admin/reportes',
  '/demo/admin/documentos-medicos',
  '/demo/admin/administradores',
] as const;

export const OLD_DEMO_CLIENTE_SUBMODULES = [
  '/demo/cliente/direcciones',
  '/demo/cliente/notificaciones',
  '/demo/cliente/documentos-medicos',
  '/demo/cliente/suscripcion',
  '/demo/cliente/favoritos',
  '/demo/cliente/resenas',
  '/demo/cliente/soporte',
  '/demo/cliente/perfil',
] as const;

export const OLD_DEMO_ROUTES = [
  '/demo',
  '/demo/admin',
  '/demo/cliente',
  ...OLD_DEMO_ADMIN_SUBMODULES,
  ...OLD_DEMO_CLIENTE_SUBMODULES,
] as const;

export const ALL_ROUTES = [
  ...SITE_NAV_ROUTES.map((r) => r.path),
  ...EXTRA_ROUTES,
  ...ADMIN_SUBMODULES,
  ...CUENTA_SUBMODULES,
] as const;

export const SCREENSHOT_ROUTES = ALL_ROUTES;

export function screenshotName(path: string): string {
  const safe = path === '/' ? 'index' : path.replace(/^\//, '').replace(/\//g, '-');
  return `${safe}.png`;
}

export async function clearSiteData(page: { evaluate: (fn: () => void) => Promise<unknown> }) {
  await page.evaluate(async () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
      const databases = await indexedDB.databases();
      for (const db of databases) {
        if (db.name) indexedDB.deleteDatabase(db.name);
      }
    } catch {
      // Storage may be disabled in some contexts.
    }
  });
}

export async function clearCart(page: { evaluate: (fn: () => void) => Promise<unknown> }) {
  await page.evaluate(() => {
    try {
      localStorage.removeItem('digesty-cart-v2');
    } catch {
      // ignore
    }
  });
}

/** Logs in through the public /login form (team and seeded client accounts share the same password). */
export async function loginAs(page: import('@playwright/test').Page, email: string, password = 'Digesty2025!') {
  await page.goto('/login');
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.locator('#login-form button[type="submit"]').click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 10000 });
}

/** Protected dashboards need a session: admins for /admin, a seeded client for /cuenta. */
export async function loginForRoute(page: import('@playwright/test').Page, route: string) {
  if (route.startsWith('/admin')) await loginAs(page, 'caleb@digesty.example');
  else if (route.startsWith('/cuenta')) await loginAs(page, 'camila.vega@digesty.example');
}
