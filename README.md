# Tampico 3D

Atlas abierto en 3D de Tampico, Ciudad Madero, el sur de Altamira y la orilla norte de Veracruz, hecho para [México 3D](https://github.com/CoyStan/mexico-3d).

- 266,731 edificios, con el origen de cada altura a la vista
- 13 monumentos modelados a mano con su entorno inmediato, giro de 360 grados, vista de cerca y datos con fuente
- 463 tiendas, farmacias, gasolineras y plazas en 3D con modelo aproximado, sobre su huella más probable
- Modo Manejar: auto por las calles y el Puente Tampico, y lancha por ríos, lagunas y mar, al tacto o con teclado
- 10 capas de datos, buscador, recorrido, hora y fecha del sol
- Río, lagunas y mar con olas, corriente, reflejos y tres situaciones de viento

## Correrlo

```
npm install
npm run dev
npm run build        # sale en web/dist, sitio estático
npm run monumentos   # vuelve a generar los modelos
```

No usa claves ni servicios externos: los datos están en `web/public/datos`.

## Qué es dato y qué es dibujo

La huella, el relieve, la orilla, las calles y los nombres son datos. De las alturas, 138 vienen de OpenStreetMap, 234,697 son estimación de satélite y 31,896 son supuestas por el tamaño de la huella. Colores, ventanas, especies de árbol, olas y nubes son dibujo. No sirve para calcular inundaciones ni para construir.

## Documentos

`docs/analisis-ciudades.md`, `docs/perfil-composicion.md`, `docs/perfil-oficial.md`, `docs/datos-p1.md`, `docs/agua.md`.

## Licencias

Código MIT. Modelos de monumentos CC BY 4.0. Los datos conservan sus términos: OpenStreetMap y Overture (ODbL y CDLA Permissive 2.0), Google Open Buildings (CC BY 4.0), Copernicus DEM y Sentinel-2, JRC Global Surface Water, ESA WorldCover (CC BY 4.0), Meta y WRI (CC BY 4.0), INEGI (términos de libre uso). El detalle está en "Acerca de", dentro del mapa.
