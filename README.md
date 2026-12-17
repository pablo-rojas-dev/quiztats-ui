# Quiztats UI

Biblioteca estática de guías HTML independientes. Astro 5 + Tailwind CSS 4 + React 19 y componentes locales shadcn/ui (estilo New York, Radix Slot). Python estándar para preparar el catálogo. No requiere backend ni servicios externos en tiempo de ejecución del catálogo.

## Requisitos

- Node.js 22.12 o superior, npm.
- Python 3.10 o superior disponible como `python3` (Linux/macOS o WSL).
- Git para publicar y obtener fechas de actualización.

## Desarrollo

```sh
npm install
npm run dev
```

Abre la URL que imprime Astro. El catálogo se genera antes de `dev`, `check` y `build`. Si agregas, eliminas o cambias los metadatos de un HTML mientras el servidor está activo, ejecuta `npm run catalog` desde otra terminal (o reinicia dev). Los HTML y sus assets se copian sin modificarlos a `public/guides/`; no edites esa carpeta generada.

```sh
npm test          # pruebas del generador
npm run check     # comprobación de tipos Astro/TS
npm run build     # salida estática dist/
npm run preview   # revisar la compilación
```

## Publicar en GitHub Pages

1. Crea un repositorio, por ejemplo `quiztats-ui`, y sube estos archivos (incluido `.github/`).
2. En GitHub abre Settings → Pages → Build and deployment → Source → GitHub Actions.
3. Haz push a `main` o ejecuta manualmente el workflow **Deploy Quiztats UI** desde Actions.
4. La URL normalmente será `https://<usuario>.github.io/quiztats-ui/`.

El workflow configura Node y Python, instala dependencias, ejecuta las pruebas del generador y el análisis de tipos, compila y despliega `dist/`. La configuración deduce `base` y `site` usando `GITHUB_REPOSITORY`; para dominio propio, configura variables de entorno `QUIZTATS_BASE=/` y `QUIZTATS_SITE=https://tu-dominio` en el job build y configura el dominio en Pages. Para probar localmente un subdirectorio: `QUIZTATS_BASE=/quiztats-ui npm run build` y `QUIZTATS_BASE=/quiztats-ui npm run preview`.

El ZIP inicial no incluye lockfile: después de `npm install`, añade `package-lock.json` al repositorio para que el workflow utilice `npm ci`.

## Agregar una guía

Copia cualquier HTML UTF-8 a `guides/`. El contenido de cada guía es libre. Consulta **Help** dentro del sitio para el contrato de metadatos, iconos, plantilla HTML descargable y prompt de IA.

Ejemplo:

```html
<title>Java y Spring Boot</title>
<meta name="description" content="Notas y ejercicios de backend">
<meta name="quiztats:icon" content="leaf">
<meta name="quiztats:color" content="#16a34a">
<meta name="quiztats:version" content="1.0.0">
```

Todos los campos son opcionales. El ID es la ruta relativa a `guides/`. Los HTML con metadato `quiztats:catalog=false` y los ubicados en rutas que empiezan por `_` o `.` no aparecen en el catálogo. Las rutas ocultas con punto no se copian; las de `_` sí. No se permiten enlaces simbólicos. Puedes eliminar `guides/ejemplo.html` cuando quieras.

## Componentes shadcn/ui

Los componentes están en `src/components/ui/` como código fuente local editable. `components.json` y los alias están configurados para agregar nuevos componentes con `npx shadcn@latest add ...` (revisa los cambios del CLI antes de confirmarlos). Los selectores de filtros son controles HTML nativos accesibles, y las tarjetas, botones, badges y inputs son componentes React siguiendo la estructura de shadcn/ui.

## Seguridad y persistencia

GitHub Pages no es almacenamiento privado. Solo publica HTML de confianza y contenido autorizado. Las guías comparten origen y por tanto almacenamiento; usa claves únicas por guía (`quiztats-guide:<slug>:v1:<campo>`). El catálogo reserva `quiztats-ui:v1:` y guarda favoritos, recientes y tema en el navegador. No sincroniza progreso ni cuentas. Descargar una guía guarda únicamente el HTML: incrusta sus recursos si necesitas que funcione sin archivos adicionales.

## Referencias oficiales

- Astro + GitHub Pages: https://docs.astro.build/en/guides/deploy/github/
- shadcn/ui + Astro: https://ui.shadcn.com/docs/installation/astro
- Tailwind v4: https://ui.shadcn.com/docs/tailwind-v4

### Agregar guías desde el navegador (local)

Ejecuta `npm run dev` y abre la URL localhost que muestra Astro. En Mis guías, pulsa **Agregar guía**, selecciona uno o varios HTML autónomos, pulsa Guardar guías y luego Actualizar catálogo. Los originales se guardan en `guides/`, sin sobrescribir archivos existentes. El generador lee los metadatos existentes. Máximo 20 MiB por archivo, UTF-8. No se importan recursos externos asociados (cópialos manualmente si son necesarios). Solo importa código de confianza.

El importador usa un middleware exclusivo del servidor de desarrollo, restringido a loopback; no existe en GitHub Pages ni en `npm run preview`. HMR se desactiva para evitar recargas durante la importación múltiple; recarga manualmente tras editar código. Publica con `git add guides/`, `git commit -m "Agregar guías"` y `git push`.

### Personalizar tarjetas (local)

En `npm run dev`, pulsa el lápiz de una tarjeta. Puedes editar sus metadatos, color e icono, o elegir un estilo rápido. Los cambios se guardan en `guides/<archivo>.html.card.json`, sin alterar el HTML. Incluye esos archivos al ejecutar `git add guides/`. Para volver a los metadatos originales, elimina el archivo `.card.json` y ejecuta `npm run catalog`. Importa SVG de hasta 64 KiB desde el editor (formas simples sin DTD, scripts, estilos ni referencias externas). Se guardan en el JSON complementario y se colorean mediante una máscara. Las rutas SVG existentes siguen funcionando. El hexadecimal es editable; las categorías y etiquetas antiguas se ignoran. El botón de luna/sol alterna claro y oscuro. En la importación local puedes editar el nombre de destino de cada HTML antes de guardar.
