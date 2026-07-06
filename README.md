# AlmaPrompt Studio

Generador profesional de prompts para IA de imagen, orientado a diseñadores gráficos, imprentas, artistas de IA y creadores de ropa/merchandising.

100% frontend. Sin backend, sin frameworks, sin servicios de pago. Funciona offline como PWA instalable.

## Stack

- HTML5 + CSS3 + JavaScript vanilla (ES2025)
- IndexedDB para persistencia local
- Service Worker para modo offline
- Compatible con GitHub Pages (sitio 100% estático)

## Estructura del proyecto

```
almaprompt-studio/
├── index.html          → estructura de la app (generador / historial / favoritos)
├── styles.css           → sistema de diseño y layout
├── app.js               → controlador de la UI (eventos, tabs, render)
├── db.js                → capa de datos (IndexedDB, CRUD, export/import)
├── promptEngine.js       → motor de ensamblado de prompts (lógica pura)
├── manifest.json         → configuración PWA
├── sw.js                 → service worker (cache-first del app shell)
├── icons/                → iconos de la app (192, 512, maskable)
└── README.md
```

## Funcionalidades incluidas (v1)

- Generador de prompts con sujeto, detalles, producto, estilo y modelo de IA
- 9 productos de impresión: DTF, sublimación, UV DTF, láser, aluminio, puzzle, gorra, sticker, funda móvil
- 10 estilos: Cinematic, Streetwear, Anime, Cartoon, Vintage, Luxury, Cyberpunk, Dark Fantasy, Minimalista, Fotorealista
- 5 modelos de IA con formateo específico: ChatGPT Image, Midjourney, Flux, Imagen, Stable Diffusion
- Negative prompt automático adaptado a cada modelo
- Copiar prompt con un clic
- Guardar en historial (IndexedDB)
- Marcar/desmarcar favoritos
- Búsqueda instantánea en historial y favoritos
- Exportar/importar toda la base de datos en JSON (copias de seguridad)
- Diseño oscuro, responsive, con animaciones sutiles
- PWA instalable y 100% funcional sin conexión tras la primera carga

## Cómo probarlo en local

No requiere build ni instalación de dependencias. Como los Service Workers necesitan un origen http(s), sirve la carpeta con cualquier servidor estático simple:

```bash
cd almaprompt-studio
python3 -m http.server 8080
```

Abre `http://localhost:8080` en el navegador.

## Cómo publicarlo en GitHub Pages

1. Crea un repositorio nuevo (o usa uno existente) y sube el contenido de `almaprompt-studio/` a la raíz del repo (o a una carpeta `/docs`).
2. En GitHub: **Settings → Pages → Source**, selecciona la rama y carpeta donde subiste los archivos.
3. Guarda. GitHub te dará una URL del tipo `https://tuusuario.github.io/turepo/`.
4. Abre esa URL desde el móvil o el escritorio y usa "Añadir a pantalla de inicio" / "Instalar app" para instalarla como PWA.

No se necesita ninguna configuración adicional: todas las rutas del proyecto son relativas.

## Notas técnicas

- **Base de datos:** un único object store `prompts` en IndexedDB, con índices por fecha y por favorito. El esquema está versionado (`DB_VERSION` en `db.js`) para poder añadir migraciones futuras sin romper los datos existentes de los usuarios.
- **Motor de prompts:** `promptEngine.js` no toca el DOM — recibe una selección y devuelve un texto ensamblado por bloques (sujeto, estilo, detalles, optimización de impresión) más un formateador específico por modelo de IA como última etapa del pipeline.
- **Offline:** `sw.js` cachea el app shell completo en la instalación (estrategia cache-first) y actualiza la caché en segundo plano cuando hay red disponible.
- **Sin dependencias externas:** ninguna fuente, librería ni CDN externos — todo funciona aunque el dispositivo esté completamente sin conexión.

## Próximos pasos (roadmap corto)

- Editor de prompt con resaltado de variables `{{sujeto}}`
- Proyectos (agrupar prompts por cliente/producto)
- Librería de bloques reutilizables (cámara, iluminación, materiales)
- Historial de versiones por prompt
