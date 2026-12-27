// Texto del cuadro "Acerca de".
import { t, raw, rich } from './i18n/index.js';

const LINKS = {
  intro: { a1: 'https://github.com/CoyStan/mexico-3d' },
  stores: { a1: 'https://overturemaps.org' },
  sources: [
    { a1: 'https://www.openstreetmap.org/copyright' },
    { a1: 'https://overturemaps.org' },
    { a1: 'https://www.alltheplaces.xyz' },
    { a1: 'https://sites.research.google/gr/open-buildings/temporal/' },
    {},
    {},
    {},
    {},
    {},
    {
      a1: 'http://po.tamaulipas.gob.mx/wp-content/uploads/2018/10/cxxxvi-132-031111F-ANEXO-MATAMOROS.pdf',
      a2: 'https://finanzas.tamaulipas.gob.mx/uploads/2026/proyecto-analisis-costo-beneficio/01/ACB_SIT_Publico_ZCTMA.pdf',
      a3: 'https://www.tamaulipas.gob.mx/datosabiertos/datos_abiertos/ruta-de-transporte-publico-en-tamaulipas',
    },
    {},
  ],
};

const list = (prefix, count, linkList) =>
  `<ul>${Array.from({ length: count }, (_, i) => `<li>${rich(`${prefix}.${i}`, linkList?.[i] ?? {})}</li>`).join('')}</ul>`;

export function acercaHtml() {
  const dataCount = raw('about.dataItems')?.length ?? 0;
  const drawCount = raw('about.drawingItems')?.length ?? 0;
  const moveCount = raw('about.moveItems')?.length ?? 0;
  const srcCount = raw('about.sourcesItems')?.length ?? 0;
  return `
<p>${rich('about.intro', LINKS.intro)}</p>
<h3>${t('about.dataTitle')}</h3>
${list('about.dataItems', dataCount)}
<h3>${t('about.drawingTitle')}</h3>
${list('about.drawingItems', drawCount)}
<h3>${t('about.storesTitle')}</h3>
<p>${rich('about.storesBody', LINKS.stores)}</p>
<h3>${t('about.iestTitle')}</h3>
<p>${rich('about.iestBody')}</p>
<h3>${t('about.uatTitle')}</h3>
<p>${rich('about.uatBody')}</p>
<h3>${t('about.moveTitle')}</h3>
${list('about.moveItems', moveCount)}
<h3>${t('about.notTitle')}</h3>
<p>${rich('about.notBody')}</p>
<h3>${t('about.sourcesTitle')}</h3>
${list('about.sourcesItems', srcCount, LINKS.sources)}
<h3>${t('about.programTitle')}</h3>
<p>${rich('about.programBody')}</p>`;
}
