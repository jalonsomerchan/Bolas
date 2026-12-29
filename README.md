# Bolas

Juego local de clasificación de colores con React, TypeScript, Motion y Vite. Los gráficos se dibujan con CSS y SVG, los efectos se sintetizan con Web Audio y las fuentes se sirven con la aplicación.

## Desarrollo

Con Node 24, ejecuta `npm ci` y `npm run dev`. Para jugar, toca el tubo de origen y el de destino. Repite el toque en el origen para cancelar. El tutorial está en **Cómo jugar**.

- Teclado — flechas o Tab para moverse, Intro o espacio para pulsar y Escape para cancelar o volver.
- Mando estándar — cruceta o stick izquierdo, A para seleccionar y B para volver.
- Ajustes — sonido, símbolos y cuatro temas. El trofeo muestra las victorias y los mejores tiempos y movimientos por separado.

## Comprobaciones

`npm test` comprueba las reglas, el historial, la persistencia, las soluciones y las pistas. `npm run lint` analiza el código. `npm run build` genera la PWA en `dist/`. Para las pruebas de navegador instala Chromium con `npx playwright install chromium` y ejecuta `npm run e2e` después de compilar. El script sirve la compilación en el puerto 4188 y prueba la caché sin red. Para regenerar los iconos ejecuta `node icons.mjs`.

## Dificultad

| Nivel   | Colores | Mínimo de movimientos | Decisiones en la ruta óptima |
| ------- | ------- | --------------------- | ---------------------------- |
| Fácil   | 4–5     | 14–17                 | 8–13                         |
| Normal  | 6–8     | 20–26                 | 13–19                        |
| Difícil | 9–12    | 29–38                 | 19–27                        |
| Experto | 13–16   | 41–50                 | 27–37                        |

Todos los niveles usan dos tubos libres. El generador mezcla desde una posición ordenada y altera las capas superiores. El solucionador independiente descarta cualquier posición que no pueda certificar dentro de su presupuesto. Por color solo puede quedarse sin mover una secuencia continua del fondo de un tubo. Restar las mayores secuencias de cada color al total da una cota inferior. La solución aceptada la alcanza, lo que demuestra que es mínima.

Las decisiones cuentan pasos con varias alternativas que reducen la cota, descontando tubos vacíos equivalentes. Es una medida computacional de dificultad. Se excluyen las últimas 500 huellas de tableros, ignorando el orden de los tubos y el nombre de los colores. Si el usuario se aparta de la ruta calculada, un worker busca otra solución. Si agota su presupuesto o se llega a un bloqueo, se recomienda deshacer.

## Instalación y actualizaciones

Abre el sitio con HTTPS y espera a que el service worker complete la primera carga. Usa la opción de instalación del navegador o **Añadir a pantalla de inicio**. Las nuevas versiones esperan a que se cierren las pestañas de la versión anterior. La partida, ajustes y marcas se guardan en localStorage bajo `bolas.v1`, fuera de la caché. Los datos se limitan a ese navegador y origen.

## GitHub Pages

1. Sube el proyecto a la rama `master` del repositorio de destino. En **Settings → Pages** selecciona **GitHub Actions**.
2. En **Custom domain** registra `bolas.alon.one`. Crea el registro DNS CNAME de `bolas` apuntando a `PROPIETARIO.github.io`, con el nombre de la cuenta u organización propietaria. Activa HTTPS cuando se emita el certificado.
3. Ejecuta **Publicar Bolas** desde Actions o actualiza `master`. El flujo prueba, compila y publica `dist/` con el archivo CNAME. Las rutas parten de la raíz del dominio personalizado.

## Cloudflare

Para Pages usa `npm run build` y `dist` como directorio de salida. Para Workers Static Assets se incluye `wrangler.jsonc`. Con una cuenta configurada, compila y ejecuta `npx wrangler deploy`. El dominio debe apuntar al proveedor elegido.
