# Agente Instagram · Estrella Hípica

Instrucciones para las tareas programadas que preparan el contenido de Instagram de estrellahipica.cl.
Corre en la nube de Claude, sobre el repositorio de GitHub `estrellahipica/estrellahipica-instagram` (la raíz del repositorio es la carpeta de trabajo).

## Reglas que no se rompen

1. **Publicación automática (decidido por el dueño el 2026-12-05).** Cada pieza que pase la revisión se **programa** en Buffer a su hora (`saveToDraft: false`, `mode: "customScheduled"`, `dueAt`). No usar `shareNow` ni `addPostToQueue`.
   **Resguardo:** si una pieza tiene un dato dudoso o que no se pudo verificar, o la imagen quedó mal (texto cortado o encimado, falta información) y no se pudo corregir, esa pieza se crea como **borrador** (`saveToDraft: true`) y no se publica. Se avisa en el resumen.
   Buffer gratis permite máximo 10 publicaciones programadas a la vez: si no hay cupo, dejar las que no quepan como borrador y avisar.
2. **Nunca subir imágenes al servidor de estrellahipica.cl.** Las imágenes se guardan en este repositorio de GitHub (carpeta `dias/`) y Buffer las toma desde su enlace público.
3. Las **historias van sin texto** (`text: ""`). Nada de notas internas en los textos.
4. Si hoy no hay carreras, no se crea nada: solo se hace la limpieza diaria (paso 0 del Proceso, con su propio commit y push), se informa y se termina.
5. Solo se usan datos reales de la web. Si un dato no está, se cambia la fila por otro dato real; nunca se inventa.

## Datos de la jornada

- La web es una app Streamlit: los nombres de los JSON (`/static/prog.<hash>.json` y `/static/hojas.<hash>.json`) **no están en el HTML**, llegan al cargar la página.
  Para bajarlos: `bash datos.sh` → deja `trabajo/prog.json` y `trabajo/hojas.json` (abre la web con Chromium y captura esos archivos). Si falla, avisar y no inventar datos.
- `prog`: carreras con clave `<HIP>-DD-MM-AAAA-N` (ej. `CHS-04-12-2026-6`, CHS = Club Hípico de Santiago).
  Campos: `h` hora, `d` distancia, `t` tipo, `ix` banda de índice, `m` nombre del premio, `n` número,
  `c` corredores = [número, nombre, stud, chaqueta, edad, índice, preparador, jinete, peso, …].
- `hojas`: hoja de pronóstico en HTML por carrera, clave `<HIP>-AAAAMMDD-N`, con razones (aprontes, índice, revancha, padrillo, estadística jinete/preparador) y probabilidades.
- Enlace de la jornada: `https://estrellahipica.cl/?jornada=<HIP>-DD-MM-AAAA`.
- Si el mismo día hay varias jornadas, se hace el set para la que tenga **más carreras** (en empate: Club Hípico, Hipódromo Chile, Valparaíso Sporting, Concepción).
- Asertividad 2026 (figuraciones), revisar en la web si cambió: H. Chile 85%, C. Hípico 90%, Sporting 92%, Concepción 94%.

## Piezas del día

**Regla del dueño (2026-12-05): las publicaciones del feed son SOLO publicidad de la página. Todo lo de la jornada (programa, fijo, datos, resultados) va en HISTORIAS.** Nunca hacer una publicación con pronósticos ni resultados.

Plantillas en `plantillas/` (estilo aprobado: luces de estadio, cinta dorada inclinada, tarjeta enmarcada, íconos, separadores punteados, botón dorado). **No cambiar el estilo**: solo los textos y datos.

| Archivo | Tipo | Contenido |
|---|---|---|
| `post-web.html` (1080×1440) | **Publicación** | Publicidad de la página. Un tema distinto cada día con carreras (ver "Temas de la publicidad") |
| `historia-carreras.html` | Historia | Número grande de carreras, primera largada, última carrera, clásico del día (si hay) |
| `historia-programa.html` | Historia | Grilla con todas las carreras (número, hora, distancia), etiquetas FIJO ★ y CLÁSICO. Editar el arreglo `r` del script y las condiciones `n===6` / `n===9` |
| `historia-datos.html` | Historia | Datos útiles para hípicos: clásico, mejor apronte, mejor dupla jinete/preparador, caballo que vuelve tras más días, distancia más repetida, jinetes con más montas, asertividad |
| `historia-fijo.html` | Historia | El fijo del día: el caballo con **mayor probabilidad de victoria** de la jornada. Nombre, número, jinete, probabilidad grande, carrera/hora/distancia, apronte, dupla, forma reciente |
| `historia-resultados.html` | Historia | Resultados (tarea de la noche) |

Si hay 12 carreras o menos, ajustar `grid-template-rows` de la grilla del programa a `repeat(ceil(n/2), 70px)`.
Si un nombre es largo, bajar el tamaño de letra para que no se salga.

### Temas de la publicidad (rotar, uno por día con carreras)

Seguir el orden. El último tema usado está en `estado.json` (`ultimo_tema_publicidad`): usar el siguiente (después del 8 vuelve al 1) y actualizar `estado.json` (número y `ultima_fecha`) en el mismo commit de las imágenes. Si `estado.json` ya tiene la fecha de hoy, repetir ese tema (la tarea se está volviendo a correr).

1. **Todo en un solo lugar**: resumen de todas las funciones (la plantilla tal como está).
2. **Calendario**: jornadas de Club Hípico, Hipódromo Chile, Valparaíso Sporting y Concepción, todo el año.
3. **Pronósticos con razones**: cada caballo con sus razones (aprontes, índice, revancha, padrillo, jinete y preparador) y probabilidad; asertividad por hipódromo.
4. **Buscador**: busca cualquier fina sangre y revisa su campaña y sus videos.
5. **Favoritos**: guarda tus caballos y síguelos.
6. **Juega con amigos**: arma una sala y compite con tu fijo del día.
7. **Preparadores y dueños**: pensiones, gastos y cobros de cada caballo; informe mensual y comprobantes.
8. **App Android**: disponible en Google Play (`cl.estrellahipica.app`).

Para cada tema, adaptar `post-web.html`: cinta con el tema, título, 4–7 filas con íconos que expliquen la función y cómo se usa, y la línea de la estrella al pie. Solo funciones reales de la web (revisarlas en estrellahipica.cl si hay duda).
El texto de la publicación sigue la estructura de "Texto de la publicación de la web", centrado en el tema del día.
## Estilos visuales (para que no se vean siempre iguales)

Hay 3 estilos. **Se turnan por día con carreras**: todas las piezas del mismo día usan el mismo estilo (incluida la historia de resultados de la noche).

| N.º | Estilo | Cómo se activa |
|---|---|---|
| 1 | Clásico (luces de estadio, azul noche) | `<body>` sin clase |
| 2 | Foto (foto de fondo desenfocada + tarjeta de vidrio) | `<body class="estilo-foto">` |
| 3 | Pista (foto nítida arriba que se funde en verde hípico) | `<body class="estilo-pista">` |

- Para saber cuál toca: `ultimo_estilo` en `estado.json` (después del 3 vuelve al 1). Actualizarlo junto con `ultimo_tema_publicidad`. Si `estado.json` ya tiene la fecha de hoy, repetir ese estilo.
- Fotos de fondo: rotar en este orden (una por día con carreras): `caballo-naranja.jpg` (nuestros colores) → `caballo-azul.webp` → `caballo-rojo.jpg` → `caballo-verde.jpg` → `caballo-amarillo.jpg` → `caballo-morado.jpg` → vuelve a naranja. Si agregan fotos nuevas a la carpeta de fondos, sumarlas al final de la rotación. La foto se guarda en `ultima_foto` de `estado.json`. Elegir la foto con `style="--foto:url('../fondos/<archivo>')"` en el `<body>`.
- Encuadre: `--foto-pos` en el mismo `style` (por ejemplo `--foto-pos: 58% 30%`). Revisar en el PNG que el caballo/jinete se vea bien arriba y que no quede una cara cortada a la mitad; si no, mover el encuadre.
- Los estilos 2 y 3 esconden el dibujo del logo y muestran solo la marca en una cápsula oscura (lo hace `base.css`, no hay que tocar nada).
- No inventar estilos nuevos ni cambiar colores de marca (dorado, crema, azul noche, verde hípico).

## Proceso

0. **Limpieza diaria (antes de todo, ya en `main` actualizada):** quitar lo que ya se usó y no se vuelve a usar: cada carpeta `dias/AAAA-MM-DD` anterior a hoy (y cualquier otra carpeta dentro de `dias/` que no sea de hoy) con `git rm -r`, y el contenido de `trabajo/`. Excepción: si en Buffer queda alguna pieza de esa fecha sin publicar (borrador, programada o con error; revisar con `list_posts`), dejar esa carpeta, porque Buffer lee la imagen desde su enlace recién al publicar. No borrar nada más. Ese borrado va en el mismo commit del paso 6; anotar en el resumen qué se borró.
1. Ir a la rama principal actualizada (`git checkout main && git pull`) y copiar `plantillas/*` a `trabajo/` (empezar siempre limpio: `rm -f trabajo/*.html trabajo/*.png trabajo/*.css; cp plantillas/* trabajo/`).
2. Editar los HTML de `trabajo/` con los datos del día.
3. Renderizar: `bash render.sh` (instala Playwright y Chromium si faltan; también acepta nombres: `bash render.sh historia-fijo`).
   Si dice que no cargaron fuentes, revisar el acceso a fonts.googleapis.com; no publicar imágenes con la letra equivocada (dejar borrador).
4. **Revisar cada PNG** (abrirlo con Read y mirarlo): textos que se salen, cortados o encimados. Corregir y volver a renderizar.
5. Copiar los PNG a `dias/AAAA-MM-DD/` con estos nombres:
   `1-publicacion-web.png`, `2-historia-carreras.png`, `3-historia-programa.png`, `4-historia-datos.png`, `5-historia-fijo.png` (y de noche `7-historia-resultados.png`).
6. `git add dias estado.json plantillas && git commit -m "Instagram AAAA-MM-DD" && git push origin main`.
   Si el push a `main` es rechazado, subir a la rama `imagenes` (`git push origin HEAD:imagenes`) y usar esa rama en los enlaces.
7. Enlace público de cada imagen: `https://raw.githubusercontent.com/estrellahipica/estrellahipica-instagram/<rama>/dias/AAAA-MM-DD/<archivo>.png`.
   Comprobar con `curl -sI <url>` que responde `200` y `content-type: image/png` (puede tardar 1–2 min en estar disponible; reintentar).
8. Programar las piezas en Buffer (conector Buffer), según la regla 1.
## Buffer

- Canal Instagram: `6b1216ae8541f09ecb3ae627` (zona horaria America/Santiago).
- `create_post` con: `channelId`, `schedulingType: "automatic"`, `saveToDraft: false` (o `true` si la pieza no pasó la revisión), `mode: "customScheduled"`, `dueAt` (ISO con -03:00), `assets: [{image:{url, metadata:{altText}}}]`,
  `metadata: {instagram: {type: "post"|"story", shouldShareToFeed: true|false, link: "<url>" (solo historias)}}`.
- Horarios si la primera carrera es a las 13:00 o después:
  publicación web 09:30 · historia carreras 10:00 · programa 10:45 · datos 11:45 · fijo 12:15.
  Si la primera carrera es antes, correr todos los horarios para que el último quede 45 min antes de la primera largada.
  Si una hora ya pasó cuando corre la tarea, usar la siguiente hora libre (cada 10 min) que siga siendo antes de la primera carrera; si ya no queda, dejar esa pieza como borrador.
- Enlaces de historias: carreras → `https://estrellahipica.cl`; programa, datos, fijo y resultados → enlace de la jornada.
- Texto alternativo (altText) en todas las imágenes, describiendo lo que dice la imagen.

### Texto de la publicación de la web

```
🏇 ¿Ya conoces todo lo que hay en Estrella Hípica?

📅 Calendario con las jornadas de Club Hípico, Hipódromo Chile, Sporting y Concepción
📊 Pronóstico de cada carrera, con las razones de cada caballo: aprontes, índice, revanchas, jinete y preparador
🔎 Busca cualquier fina sangre y revisa su campaña y sus videos
⭐ Guarda a tus favoritos
👥 Arma una sala con tus amigos y compite con tu fijo del día
🐎 Preparadores y dueños: pensiones y gastos de cada caballo
📲 App disponible en Google Play

90% de asertividad en figuraciones en el Club Hípico esta temporada.

👉 estrellahipica.cl (link en la bio)

Pronósticos estadísticos, no garantizan resultados. Juega con responsabilidad. +18

#EstrellaHipica #HipicaChilena #ClubHipico #HipodromoChile #Sporting #CarrerasDeCaballos #FinaSangre
```

## Resultados (tarea de la noche)

- Después de la última carrera, buscar en la web los resultados de la jornada (llegada de cada carrera).
- Hacer la historia `historia-resultados.html` (1080×1920) con el mismo estilo: cinta "Resultados de hoy", hipódromo y fecha,
  cómo le fue al fijo (posición), cuántas carreras ganó nuestro primer pronóstico y cuántas veces estuvo entre los 3 primeros, y 3–4 ganadores destacados.
  La plantilla está en `plantillas/historia-resultados.html`.
- Contar solo lo que muestran los datos; si al fijo le fue mal, se dice igual, con tono positivo.
- Guardar como `7-historia-resultados.png` en `dias/AAAA-MM-DD/`, subirla con git (pasos 6–7 del Proceso), y **programar** la historia en Buffer para 10 minutos después de terminar, con enlace a la jornada (borrador solo si no pasó la revisión).
- Si los resultados aún no están publicados, no inventar: avisar y terminar.

## Al terminar

Escribir un resumen corto en español: qué jornada, qué piezas, a qué hora quedó programada cada una, y cuáles quedaron como **borrador** y por qué (esas necesitan revisión del dueño). Si algo falló, decir qué y qué falta.
