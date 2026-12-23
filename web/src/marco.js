// Marco local de la escena: metros, x este, y arriba, z sur, origen en el centro del atlas.
import { MercatorCoordinate } from 'maplibre-gl';
export const ORIGEN = [-97.8574, 22.2159];
export const LIMITES = [-98.06, 22.10, -97.74, 22.56];
const o = MercatorCoordinate.fromLngLat(ORIGEN, 0);
export const OX = o.x, OY = o.y, E = o.meterInMercatorCoordinateUnits();
/** Mercator 0..1 desde longitud y latitud */
export const mercX = lon => (180 + lon) / 360;
export const mercY = lat => (180 - (180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))) / 360;
export const aLocal = (lon, lat, s = {}) => { s.x = (mercX(lon) - OX) / E; s.z = (mercY(lat) - OY) / E; return s; };
export const aLonLat = (x, z) => { const mx = x * E + OX, my = z * E + OY; return [mx * 360 - 180, (360 / Math.PI) * Math.atan(Math.exp((180 - my * 360) * Math.PI / 180)) - 90]; };
/** Lado en metros locales de una tesela de nivel z */
export const lado = z => 1 / (2 ** z * E);
export const esquinaX = (z, x) => (x / 2 ** z - OX) / E;
export const esquinaZ = (z, y) => (y / 2 ** z - OY) / E;
/** Rango de teselas [x0,y0,x1,y1] que cubre el área en el nivel z */
export function rango(z, [w, s, e, n] = LIMITES) { const k = 2 ** z, t = 1e-9; return [Math.floor(mercX(w) * k), Math.floor(mercY(n) * k), Math.floor(mercX(e) * k - t), Math.floor(mercY(s) * k - t)]; }
