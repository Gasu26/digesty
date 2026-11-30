// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// GitHub Pages serves project sites from https://<user>.github.io/<repo>/.
// The deploy workflow sets SITE and BASE automatically; locally both fall back to the root.
const base = process.env.BASE ?? '/';
const baseRoot = base.replace(/\/+$/, '');

/** Prefixes an internal path with the deploy base so redirect targets work under a sub-path. */
const withBase = (path) => `${baseRoot}${path}`;

// Former dashboard URLs (/demo/...) now live under /cuenta and /admin.
const clientModules = ['suscripcion', 'soporte', 'resenas', 'perfil', 'notificaciones', 'favoritos', 'documentos-medicos', 'direcciones'];
const adminModules = [
  'zonas', 'suscripciones', 'resenas', 'reportes', 'repartidores', 'platos', 'pedidos', 'pagos', 'nutricion',
  'inventario', 'documentos-medicos', 'configuracion', 'clientes', 'cancelaciones', 'administradores',
];

const redirects = {
  '/demo': withBase('/cuenta'),
  '/demo/cliente': withBase('/cuenta'),
  '/demo/admin': withBase('/admin'),
  ...Object.fromEntries(clientModules.map((name) => [`/demo/cliente/${name}`, withBase(`/cuenta/${name}`)])),
  ...Object.fromEntries(adminModules.map((name) => [`/demo/admin/${name}`, withBase(`/admin/${name}`)])),
};

export default defineConfig({
  site: process.env.SITE ?? 'http://localhost:4321',
  base,
  vite: {
    plugins: [tailwindcss()],
  },
  redirects,
});
