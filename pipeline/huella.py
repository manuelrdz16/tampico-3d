"""Huellas, calles y agua alrededor de un punto en metros locales (x este, z sur), para modelar monumentos.
Uso: python3 pipeline/huella.py LON LAT [radio_m]   (lee ~/work/raw/*.parquet de Overture 2026-12-16.0)"""
import sys,math,os,json
import pyarrow.parquet as pq
from shapely import wkb,affinity
RAW=os.environ.get('RAW',os.path.expanduser('~/work/raw'))
lon,lat=map(float,sys.argv[1:3]);R=float(sys.argv[3]) if len(sys.argv)>3 else 80
kx=111320*math.cos(math.radians(lat))*1.00336;ky=110574+1.2*(lat-22)*10
f=lambda p:[round((p[0]-lon)*kx,1),round(-(p[1]-lat)*ky,1)]
def cerca(t,cols):
    d=R/kx;e=R/ky;T=pq.read_table(f'{RAW}/{t}.parquet',columns=cols+['bbox','geometry'],filters=[('bbox.xmin','<',lon+d),('bbox.xmax','>',lon-d),('bbox.ymin','<',lat+e),('bbox.ymax','>',lat-e)] if False else None).to_pylist()
    return [r for r in T if r['bbox']['xmin']<lon+d and r['bbox']['xmax']>lon-d and r['bbox']['ymin']<lat+e and r['bbox']['ymax']>lat-e]
def pts(g): return [[f(c) for c in p.exterior.coords[:-1]] for p in (g.geoms if g.geom_type.startswith('Multi') else [g])] if 'Polygon' in g.geom_type else [f(c) for c in g.coords] if g.geom_type!='Point' else f(g.coords[0])
print('EDIFICIOS (centro lon/lat, área m2, huella [x,z])')
for r in cerca('building',['id','names','class','height','num_floors','sources']):
    g=wkb.loads(r['geometry']);c=g.centroid;print(json.dumps(dict(id=r['id'],nombre=(r['names'] or {}).get('primary'),clase=r['class'],alto=r['height'],pisos=r['num_floors'],fuente=r['sources'][0]['dataset'],centro=[round(c.x,6),round(c.y,6)],area=round(g.area*kx*ky),huella=pts(g)),ensure_ascii=False))
print('CALLES')
for r in cerca('segment',['names','class','subtype']): print(json.dumps(dict(nombre=(r['names'] or {}).get('primary'),clase=r['class'],eje=pts(wkb.loads(r['geometry']))),ensure_ascii=False)[:600])
for t in ('water','land_use','infrastructure'):
    for r in cerca(t,['names','class']):
        g=wkb.loads(r['geometry']);print(t,r['class'],(r['names'] or {}).get('primary'),g.geom_type,json.dumps(pts(g) if g.geom_type in('Point','LineString') else [])[:500])
