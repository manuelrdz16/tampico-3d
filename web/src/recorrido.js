// Paradas del recorrido. Cada frase sale de los expedientes de monumentos o del perfil oficial, con su fuente.
import { t } from './i18n/index.js';

export const PARADAS = [
  { titulo: 'Plaza de Armas', vista: [-97.85765, 22.21610, 17.5, 68, 24], hora: 15.5, id: 'catedral', texto: 'La catedral, frente a la plaza, empezó a levantarse en 1841, perdió la nave en 1917 y se volvió a construir con dinero del petróleo.', fuente: 'https://www.milenio.com/estados/catedral-tampico-construida-gracias-bonanza-petroleo', nombre: 'Milenio' },
  { titulo: 'La Aduana y el muelle', vista: [-97.8573, 22.2112, 17.3, 74, 140], hora: 16, id: 'aduana-maritima', texto: 'La Aduana Marítima abrió el 16 de octubre de 1902 a la orilla del Pánuco, armada con hierro fundido y ladrillo inglés.', fuente: 'https://www.mexicodesconocido.com.mx/la-aduana-maritima-de-tampico-tamaulipas.html', nombre: 'México Desconocido' },
  { titulo: 'Atardecer en el Pánuco', vista: [-97.8600, 22.2085, 16.4, 78, 235], hora: 'ocaso', dia: 357, texto: 'En invierno el sol se pone del otro lado del río, sobre la laguna de Pueblo Viejo, un cuerpo de agua de unas 9 mil hectáreas.', fuente: 'http://www.conabio.gob.mx/conocimiento/manglares/doctos/caracterizacion/GM51_Pueblo_Viejo_El_Chairel_caracterizacion.pdf', nombre: 'CONABIO' },
  { titulo: 'Puente Tampico', vista: [-97.8378, 22.2286, 15.9, 77, 58], hora: 16.6, id: 'puente-tampico', texto: 'Desde 1988 une Tamaulipas con Veracruz. El claro central mide 360 metros y la calzada pasa a 55 metros sobre el río para dejar entrar a los barcos.', fuente: 'https://www.gob.mx/capufe/articulos/conectando-a-mexico-a-traves-de-sus-puentes-puente-tampico', nombre: 'CAPUFE' },
  { titulo: 'Laguna del Carpintero', vista: [-97.8568, 22.2318, 15.7, 75, 12], hora: 16, id: 'espacio-cultural-metropolitano', texto: 'Una laguna de unas 73 hectáreas en medio de la ciudad. A su orilla están el teatro METRO, de 2003, y la rueda de 50 metros que gira desde 2023. El Puente de las Artes la cruza a pie.', fuente: 'https://tamaulipas.gob.mx/seduma/wp-content/uploads/sites/8/2025/12/po-tampico.pdf', nombre: 'Programa municipal de ordenamiento' },
  { titulo: 'Pirámide de Las Flores', vista: [-97.87683, 22.2495, 18.1, 60, 105], hora: 10, id: 'piramide-las-flores', texto: 'Un montículo huasteco de tierra, cal y arena entre casas. Se construyó entre los años 1000 y 1250, y es el único que queda de más de veinte.', fuente: 'https://www.inah.gob.mx/zonas/zona-arqueologica-piramide-las-flores', nombre: 'INAH' },
  { titulo: 'Faro de la Barra', vista: [-97.7945, 22.2637, 16.9, 76, 62], hora: 16.2, id: 'faro-ciudad-madero', texto: 'Una torre de hierro de 40 metros hecha en Pittsburgh, encendida en 1883 para marcar la entrada del Pánuco.', fuente: 'https://www.ibiblio.org/lighthouse/mxtm.htm', nombre: 'The Lighthouse Directory' },
  { titulo: 'Playa Miramar y las escolleras', vista: [-97.7763, 22.2657, 16.1, 76, 292], hora: 9.5, texto: 'El Pánuco sale al Golfo entre dos escolleras de piedra y cubos de concreto. La del norte mide 1,470 metros y se camina hasta la baliza de la punta, viendo pasar los barcos.', fuente: 'https://www.gob.mx/cms/uploads/attachment/file/1087543/Tampico.pdf', nombre: 'ASIPONA Tampico, 2026' },
  { titulo: 'Puerto de Altamira', vista: [-97.8700, 22.4830, 14.3, 72, 60], hora: 15.5, texto: 'Empezó el 1 de junio de 1985 con un muelle de 250 metros. En 2025 movió 18.5 millones de toneladas, más del triple que el puerto de Tampico.', fuente: 'https://www.gob.mx/cms/uploads/attachment/file/1048960/12_DICIEMBRE_25.pdf', nombre: 'Secretaría de Marina, 2025' },
];

export function paradaInfo(i) {
  const p = PARADAS[i];
  return {
    ...p,
    titulo: t(`tour.stops.${i}.title`),
    texto: t(`tour.stops.${i}.text`),
    nombre: t(`tour.stops.${i}.sourceName`),
  };
}
