"""P1.0  Inventario de escenas Sentinel-2 L2A (14QPK y 14QNK, 2024-2026) con su nubosidad (STAC por escena)."""
import concurrent.futures as cf
import json
import re
import urllib.request

from p1_comun import TMP

B="https://sentinel-cogs.s3.us-west-2.amazonaws.com/"
def ls(p):
    out=[];tok=''
    while True:
        u=B+"?list-type=2&delimiter=/&prefix="+p+(("&continuation-token="+urllib.request.quote(tok)) if tok else '')
        s=urllib.request.urlopen(u,timeout=60).read().decode()
        out+=re.findall(r'<Prefix>([^<]+/)</Prefix>',s)
        m=re.search(r'<NextContinuationToken>([^<]+)<',s)
        if not m: return [x for x in out if x!=p]
        tok=m.group(1)
def meta(e):
    n=e.rstrip('/').split('/')[-1]
    try: j=json.load(urllib.request.urlopen(B+e+n+'.json',timeout=60))
    except Exception as x: return None
    p=j['properties']; return dict(id=n,pre=e,cc=p.get('eo:cloud_cover'),dt=p.get('datetime'),nod=p.get('s2:nodata_pixel_percentage'),boa=p.get('earthsearch:boa_offset_applied'),pb=p.get('s2:processing_baseline'),sol=p.get('view:sun_elevation'))
ex=cf.ThreadPoolExecutor(16); R=[]
for t in ['PK','NK']:
    ms=[m for y in (2024,2025,2026) for m in ls(f'sentinel-s2-l2a-cogs/14/Q/{t}/{y}/')]
    es=[e for l in ex.map(ls,ms) for e in l]
    r=[x for x in ex.map(meta,es) if x]; R+=r; print(t,len(es),len(r))
json.dump(R,open(TMP / 's2_inventario.json', 'w'))
for r in sorted((r for r in R if 'QPK' in r['id'] and r['cc']<8),key=lambda r:r['dt']): print(r['id'],round(r['cc'],2),round(r['nod'] or 0,1),r['boa'],r['pb'],round(r['sol'] or 0))
