# Visor de Tampico 3D

Vite, módulos ES sin framework, MapLibre GL JS y Three.js en el mismo contexto WebGL 2. Licencia MIT.

```sh
npm install          # en la raíz del repositorio
npm run dev          # servidor local
npm run build        # deja el sitio en web/dist
```

El sitio no pide nada a otros servidores y funciona dentro de una subcarpeta (rutas relativas).

## Archivos

| Archivo | Qué hace |
|---|---|
| `src/main.js` | Arranque, estado, selección, reloj del agua. Expone `window.mapa`, `window.listo` y `window.atlas` para pruebas |
| `src/marco.js` | Marco local en metros: x este, y arriba, z sur, origen en el centro |
| `src/datos.js` | `urlDato(nombre)`, lector de PMTiles con o sin Range, protocolo `atlas://` |
| `src/estilo.js` | Estilo del mapa base y de las capas ráster y de celdas |
| `src/escena.js` | Capa personalizada: cámara real, luces, sombras y orden de dibujo |
| `src/cielo.js` | Tinte del suelo por la hora, bruma y cielo |
| `src/edificios.js`, `src/obrero.js` | Teselas a mallas en otro hilo, fachadas en el sombreador, selección con un rayo |
| `src/arboles.js` | Árboles y tinacos por instancias |
| `src/tiendas.js`, `src/tiendas/` | Tiendas y plazas de `datos/tiendas.json`: formas por código, dos niveles, estacionamiento, autos, choques y `atlas.tiendas.cerca(lon, lat)`. La huella que sustituyen se quita en `obrero.js` |
| `src/monumentos.js` | GLB con dos niveles y rótulos |
| `src/mar.js`, `src/agua.js` | Elige y triangula las teselas de agua; la clase Agua las dibuja |
| `src/capas.js` | Capas temáticas con leyenda, fuente y fecha |
| `src/cifras.js`, `src/buscar.js`, `src/recorrido.js`, `src/ficha.js`, `src/interfaz.js` | Paneles |
| `src/calidad.js` | Presupuestos de cada nivel |

## Orden de dibujo dentro de la capa 3D

1. Tinte del suelo según la hora (multiplica el mapa).
2. Sombras sobre una malla que sigue al relieve.
3. Bruma y cielo.
4. Edificios, árboles, monumentos.
5. Agua y, al final, rótulos.

MapLibre dibuja sus nombres después. La profundidad se comparte con el terreno: MapLibre usa `depthRange` menor que 1 y la escena lo restaura antes de dibujar, pero las sombras y el reflejo necesitan `depthRange(0, 1)`.

## Dirección con parámetros

`vista=lon,lat,zoom,inclinación,rumbo`, `hora=16.5`, `fecha=MM-DD`, `capa=altura`, `viento=brisa|norte|calma`, `calidad=alta|media|ligera`, `satelite=1`.

## Servidores con límites

`public/atlas-config.js` define `window.ATLAS_EXT` para pedir los archivos con otra extensión o nombre. Si el servidor no acepta Range, el visor baja cada `.pmtiles` completo una vez y corta de memoria.

La lista de archivos presentes en `public/datos` y `public/monumentos` se fija al construir. Si falta un archivo, su capa no aparece.

## Probar sin navegador

`node pruebas/captura.mjs --raiz web/dist --url "index.html?calidad=media" --salida x.png` corre la construcción real con WebGL por software.
