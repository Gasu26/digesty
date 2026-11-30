# Digesty — sitio web

Sitio estático de Digesty (proyecto universitario): almuerzos saludables personalizados para jóvenes universitarios que buscan cuidar su bienestar digestivo. Hecho con [Astro](https://astro.build), [Tailwind CSS v4](https://tailwindcss.com) y publicado en GitHub Pages.

**Sitio:** https://gasu26.github.io/digesty/

| Inicio | Móvil |
| --- | --- |
| ![Inicio de Digesty en escritorio](docs/screenshots/inicio-escritorio.webp) | ![Inicio de Digesty en móvil](docs/screenshots/inicio-movil.webp) |

| Almuerzos | Mi cuenta | Panel de administración |
| --- | --- | --- |
| ![Catálogo de almuerzos](docs/screenshots/almuerzos.webp) | ![Panel del cliente](docs/screenshots/mi-cuenta.webp) | ![Panel de administración](docs/screenshots/panel-admin.webp) |

## Requisitos

- Node.js 22 o superior

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm install` | Instala dependencias |
| `npm run dev` | Servidor local en `http://localhost:4321` |
| `npm run build` | Genera el sitio en `dist/` |
| `npm run preview` | Sirve `dist/` para revisarlo |
| `npm run check:legacy` | Busca patrones web antiguos con Modern Web Guidance |
| `npm test` | Ejecuta las pruebas de Playwright en escritorio y móvil |

## Pruebas

El proyecto usa [Playwright](https://playwright.dev) para probar la interfaz en Chromium tanto en computadora (1440×900) como en móvil (Pixel 7).

```bash
npm test
```

Para comprobar que todos los enlaces funcionan cuando el sitio se publica en una subruta de GitHub Pages:

```bash
MSYS_NO_PATHCONV=1 BASE=/digesty/ npm run build
npm run test:base
```

(`MSYS_NO_PATHCONV=1` solo hace falta en Git Bash de Windows.) Después vuelve a compilar con `npm run build` para usar el sitio en la raíz.

El comando `npm test`:

1. Compila el sitio con `npm run build`.
2. Lo sirve con `astro preview --port 4321`.
3. Ejecuta las pruebas de navegador en ambos proyectos.

Las capturas de pantalla completas de cada página se guardan en `screenshots/<proyecto>/<pagina>.png` (por ejemplo, `screenshots/desktop/almuerzos.png`). Los reportes y resultados de Playwright se escriben en `playwright-report/` y `test-results/`, respectivamente; estas carpetas están ignoradas por Git.

## Rutas

### Públicas

- `/` — Inicio
- `/almuerzos` — Catálogo de almuerzos
- `/como-funciona` — Cómo funciona el servicio
- `/planes` — Planes y precios
- `/personalizacion` — Personalización según perfil digestivo
- `/nosotros` — Sobre el equipo
- `/testimonios` — Testimonios
- `/preguntas` — Preguntas frecuentes
- `/contacto` — Contacto
- `/inversores` — Inversores
- `/cuestionario` — Cuestionario digestivo
- `/carrito` — Carrito de compras
- `/checkout` — Pago y confirmación
- `/pedido-confirmado` — Confirmación de pedido
- `/terminos` — Términos de uso (incluye la nota académica del proyecto)
- `/privacidad` — Política de privacidad

### Cuenta de usuario

Requieren iniciar sesión:

- `/registro` — Crear cuenta
- `/login` — Iniciar sesión
- `/cuenta` — Panel principal
- `/cuenta/pedidos` — Historial de pedidos
- `/cuenta/perfil` — Perfil digestivo
- `/cuenta/suscripcion` — Suscripción
- `/cuenta/favoritos` — Favoritos
- `/cuenta/direcciones` — Direcciones de entrega
- `/cuenta/resenas` — Reseñas
- `/cuenta/soporte` — Soporte
- `/cuenta/notificaciones` — Notificaciones
- `/cuenta/documentos-medicos` — Documentos médicos

### Panel de administración

Requieren inicio de sesión con cuenta de equipo:

- `/admin` — Dashboard
- `/admin/pedidos` — Pedidos
- `/admin/clientes` — Clientes
- `/admin/inventario` — Inventario
- `/admin/platos` — Platos
- `/admin/pagos` — Pagos
- `/admin/suscripciones` — Suscripciones
- `/admin/repartidores` — Repartidores
- `/admin/zonas` — Zonas de cobertura
- `/admin/resenas` — Reseñas
- `/admin/reportes` — Reportes
- `/admin/nutricion` — Nutrición
- `/admin/cancelaciones` — Cancelaciones
- `/admin/documentos-medicos` — Documentos médicos
- `/admin/administradores` — Administradores
- `/admin/configuracion` — Configuración

## Accesos para la presentación

El sitio usa un backend simulado en el navegador (IndexedDB). Puedes crear una cuenta normal desde `/registro` o usar cualquiera de estas cuentas de equipo en `/login`:

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Admin | `caleb@digesty.example` | `Digesty2025!` |
| Admin | `andrea@digesty.example` | `Digesty2025!` |
| Admin | `mariajose@digesty.example` | `Digesty2025!` |
| Admin | `rodrigo@digesty.example` | `Digesty2025!` |

Para reiniciar todos los datos locales (cuentas, perfiles, pedidos y sesiones), abre las herramientas de desarrollo del navegador y ejecuta:

```js
localStorage.clear();
sessionStorage.clear();
const dbs = await indexedDB.databases();
for (const db of dbs) {
  if (db.name) indexedDB.deleteDatabase(db.name);
}
```

Luego recarga la página.

## Componentes UI

La carpeta `src/components/ui/` contiene primitivas reutilizables con estilo shadcn/ui y los tokens del design system:

- `Button.astro` — botón con variantes (`default`, `secondary`, `outline`, `ghost`, `link`, `destructive`) y tamaños (`sm`, `md`, `lg`, `icon`). Puede renderizar como `<a>` con `as="a"` e `href`.
- `Card.astro`, `CardHeader.astro`, `CardTitle.astro`, `CardDescription.astro`, `CardContent.astro`, `CardFooter.astro` — tarjeta con sus secciones.
- `Badge.astro` — variante (`default`, `secondary`, `outline`, `destructive`, `accent`).
- `Input.astro` — campo de texto con estilo del sistema.
- `Label.astro` — etiqueta de formulario.
- `SectionHeader.astro` — encabezado de sección con eyebrow, título (Geist Pixel) y descripción; `align="center"` para centrar.
- `Icon.astro` — envoltorio que renderiza un icono de Lucide por nombre, p. ej. `<Icon name="Sun" size={20} />`.
- `Drawer.astro` — panel lateral accesible basado en `<dialog>` (usado por el header móvil).

Uso típico:

```astro
import Button from '../components/ui/Button.astro';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui';
import { ArrowRight } from '@lucide/astro';

<Button>
  Empezar <ArrowRight size={16} />
</Button>
```

## Design system

Los tokens completos (colores, tipografías, radios y sombras) están en `src/styles/theme.css` y `src/styles/global.css`.

Resumen rápido:

- **Colores**: tokens en `src/styles/theme.css` usando `light-dark(<claro>, <oscuro>)`. El azul Digesty es `--primary` / `--brand`; el verde suave es `--accent-legacy` / `--accent-foreground`.
- **Tipografía**: `Geist Pixel` solo para títulos grandes (h1/h2), marca y cifras destacadas; `Geist Sans` para cuerpo y UI.
- **Formas**: radio `--radius` (`1rem`), botones píldora (`--radius-pill`).
- **Tema**: modo claro/oscuro por preferencia del dispositivo; el botón animado del header persiste la elección en `localStorage`.

## Cambios rápidos

| Quiero cambiar… | Archivo |
| --- | --- |
| Nombre, eslogan, WhatsApp, correo, Instagram, horario, enlaces del menú | `src/config/site.ts` |
| Colores, tipografías, bordes | `src/styles/theme.css` (cada color: `light-dark(claro, oscuro)`) |
| Color de la barra del navegador | `src/config/site.ts` → `themeColor` (mantenerlo igual a `--primary` / `--background`) |
| Colores del ícono | `public/favicon.svg` |
| Modo claro/oscuro | `src/components/ThemeToggle.astro` y `src/layouts/Base.astro` |
| Primitivas UI o estilos compartidos | `src/components/ui/*.astro` y `src/styles/global.css` |
| Platos y precios | `src/data/menu.ts` |
| Textos de cada sección | `src/components/*.astro` |
| Contenido de cada página (`/almuerzos`, `/planes`, etc.) | `src/pages/<nombre>.astro` |
| Encabezado compartido de página | `src/layouts/Page.astro` |
| Página de inicio (hero + enlaces) | `src/pages/index.astro`, `src/components/Hero.astro`, `src/components/HomeTeasers.astro` |
| Registro, inicio de sesión, sesión y base de datos local | `src/pages/registro.astro`, `src/pages/login.astro`, `src/scripts/session.ts`, `src/lib/db.ts` |
| Encabezado, menú lateral, footer y enlaces | `src/components/Header.astro`, `src/components/Footer.astro` |

## Créditos de fotos

Las fotos de los platos se almacenan localmente en `src/assets/images/` y se muestran con
`astro:assets` para su optimización:

| Plato | Archivo | Fuente | Licencia |
| --- | --- | --- | --- |
| Tallarines con zanahoria al vapor | `src/assets/images/plato-fideos-zanahoria.jpg` | Archivo del proyecto Digesty | Uso interno del proyecto |
| Pollo al vapor con arroz y verduras | `src/assets/images/plato-pollo-arroz.jpg` | Archivo del proyecto Digesty | Uso interno del proyecto |
| Crema de zapallo sin lácteos | `src/assets/images/dishes/crema-zapallo.jpg` | [Pexels photo 539451](https://www.pexels.com/photo/539451/) | Pexels License |
| Pescado a la plancha con camote | `src/assets/images/dishes/pescado-camote.jpg` | [Pexels photo 3655916](https://www.pexels.com/photo/3655916/) | Pexels License |
| Bowl de quinoa con vegetales | `src/assets/images/dishes/bowl-quinoa.jpg` | [Pexels photo 15795821](https://www.pexels.com/photo/15795821/) | Pexels License |
| Pechuga de pavo con puré de camote | `src/assets/images/dishes/pechuga-pavo-camote.jpg` | [Pexels photo 5718015](https://www.pexels.com/photo/5718015/) | Pexels License |

Las fotos del equipo (`src/assets/images/team/`) provienen del pitch deck del proyecto.

## Publicar en GitHub Pages

1. Sube el proyecto a un repositorio de GitHub (rama `main`).
2. En el repositorio: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Cada push a `main` ejecuta `.github/workflows/deploy.yml` y publica en `https://<usuario>.github.io/<repositorio>/`.

La URL base se calcula automáticamente con el nombre del repositorio.
