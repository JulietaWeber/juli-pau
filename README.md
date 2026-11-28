# Portfolios · UX/UI 5to

Dos portfolios (May y Juli) hechos a partir del Figma, más un menú para elegir a cuál entrar. Es un sitio 100 % estático: HTML, CSS y JS, sin build ni dependencias.

```
index.html        → menú para elegir portfolio (pantalla dividida)
mayte/index.html  → portfolio de May (8 secciones)
juli/index.html   → portfolio de Juli (7 secciones)
shared/           → motor común (escalado, scroll, animaciones, lightbox, modo oscuro)
*/assets/         → imágenes y vectores exportados del Figma
```

## Verlo en tu compu

Desde esta carpeta:

```bash
python3 -m http.server 5180
```

y abrí http://localhost:5180. Tiene que ser con un servidor; abrir el archivo con doble clic no carga bien las rutas.

## Deploy

Se sube la carpeta tal cual. Cualquiera de estas opciones sirve:

- **Vercel:** `npx vercel` dentro de la carpeta, o importás el repo en vercel.com (Framework: *Other*, sin build command).
- **Netlify:** arrastrá la carpeta a https://app.netlify.com/drop.
- **GitHub Pages:** subí la carpeta a un repo → Settings → Pages → *Deploy from branch* (`main`, carpeta raíz).

## Links de contacto

Los links reales (mail, Instagram, LinkedIn, GitHub de cada proyecto) se completan en un solo lugar, cerca del final de cada `index.html`, en el objeto `LINKS`:

- `mayte/index.html` → `email`, `instagram`, `linkedin`
- `juli/index.html` → `github`, `linkedin`, `instagram`, `email`, `github-neurolearning`, `github-kronos`, `github-speakup`

Ahora tienen valores de ejemplo (`tu-mail@ejemplo.com` y las páginas de inicio de cada red).

## Cómo funciona

- Cada sección es el frame de Figma de 1440×1024, con las mismas capas, posiciones, fuentes y colores, escalado al ancho de la ventana.
- Todo el portfolio es una sola página que se scrollea. La siguiente sección se desliza sobre la anterior y las animaciones de entrada se disparan cada vez que una sección aparece.
- Los links del menú llevan con scroll suave a su sección. Si la sección queda lejos, hay una transición: un círculo en el de May y una cortina en el de Juli.
- La URL cambia según la sección (`#/proyectos`, `#/contacto`, …), así que se puede compartir el link directo a una sección.
- Interacciones: parallax con el mouse, cursor propio, hovers en todo lo clickeable, tilt 3D y lightbox en las fotos, modo oscuro con el toggle (queda guardado), y flechas ← → del teclado para pasar entre proyectos.
- Respeta "reducir movimiento" del sistema operativo.
