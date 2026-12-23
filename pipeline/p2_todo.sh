#!/bin/sh
# Rehace todo P2 en orden. Requiere ~/work/raw (Overture), ~/work/dem_tampico.tif, ~/work/tmp_p1/worldcover.tif y satelite.pmtiles (P1).
set -e; cd "$(dirname "$0")"
python3 p2_01_openbuildings.py; python3 p2_02_huellas.py; python3 p2_03_muestreo.py
rm -f ~/work/tmp_p2/color.npy; python3 p2_04_atributos.py; python3 p2_09_color.py; python3 p2_04_atributos.py; python3 p2_05_edificios_teselas.py
python3 p2_06_agua.py; python3 p2_07_base.py; python3 p2_08_arboles.py; python3 p2_10_celdas.py; python3 p2_11_resumen.py; python3 p2_12_perfil.py; python3 p2_91_valida.py
