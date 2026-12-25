# Rutas de transporte

1. `acb.py` saca los puntos de los 26 derroteros del estudio estatal de 2022 (tablas 21 a 46) y `acbtraza.py` los une por las calles.
2. `po.py` y `pasos.py` leen los itinerarios del Periódico Oficial del 3 de noviembre de 2011, calle por calle.
3. `red.py` arma la red con las calles de OpenStreetMap (vía Overture). `traza.py` y `corre.py` buscan el camino más corto que recorre las calles en el orden publicado.
4. `mezcla.py` compara cada trazo con el largo del padrón de 2012 (Programa Metropolitano, tabla 39), las calles usadas y las vueltas a izquierda o derecha. Lo que no coincide se queda sin trazo.
5. `salida.py` escribe `web/public/datos/rutas.json`.

Los textos de las fuentes no se incluyen; sus enlaces están en "Acerca de".
