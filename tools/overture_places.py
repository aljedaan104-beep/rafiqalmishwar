# يجيب محلات المملكة من Overture Maps (بيانات مفتوحة) ويقسمها ملفات صغيرة حسب المربع (0.1 درجة)
# يشتغل في GitHub Actions. الناتج: data/ov/<lat10>_<lon10>.json + meta.json
import duckdb, json, os, re, math, sys, urllib.request, subprocess, collections
OUT='data/ov'; BBOX=(34.4,16.2,55.8,32.3)  # lon_min, lat_min, lon_max, lat_max
def latest():
    try:
        cat=json.load(urllib.request.urlopen('https://stac.overturemaps.org/catalog.json',timeout=30))
        if cat.get('latest'): return cat['latest'].strip('/').split('/')[-1]
        ids=[l['href'].strip('./').split('/')[0] for l in cat.get('links',[]) if l.get('rel')=='child']
        ids=[i for i in ids if re.match(r'^\d{4}-\d{2}-\d{2}\.\d+$',i)]
        if ids: return max(ids)
    except Exception as e: print('stac failed',e)
    out=subprocess.run(['aws','s3','ls','--no-sign-request','s3://overturemaps-us-west-2/release/'],capture_output=True,text=True).stdout
    ids=re.findall(r'(\d{4}-\d{2}-\d{2}\.\d+)/',out); return max(ids)
REL=os.environ.get('OV_RELEASE') or latest(); print('release',REL)
# التصنيف: (رمز، اسم عربي) حسب كلمات في التصنيف
RULES=[('fuel',r'gas_station|fuel|petrol'),('fix',r'auto(motive)?_(repair|service)|car_wash|tire|tyre|oil_change|auto_glass|body_shop|mechanic|car_repair'),
 ('mosque',r'mosque|islamic|place_of_worship|religious'),('pharm',r'outpatient_care|pharmacy|drugstore|hospital|clinic|medical|doctor|dentist|health|laborator'),
 ('food',r'casual_eatery|restaurant|cafe|coffee|bakery|food|dessert|juice|ice_cream|tea|shawarma|pizza|burger|sweet|eat_and_drink'),
 ('shop',r'supermarket|grocery|convenience|hypermarket|market$|butcher|food_store'),
 ('bank',r'\bbank|atm|money|exchange|financ'),
 ('store',r'store|shop|retail|mall|boutique|clothing|electronics|furniture|hardware|jewel|perfume|optic|mobile|phone|book|gift|toy|cosmetic|tailor|laundry|salon|barber|beauty')]
RX=[(k,re.compile(r,re.I)) for k,r in RULES]
def kind(*cs):
    s=' '.join(c for c in cs if c)
    for k,r in RX:
        if r.search(s): return k
    return None
con=duckdb.connect(); con.sql("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2';")
src=f"s3://overturemaps-us-west-2/release/{REL}/theme=places/type=place/*"
cols=[r[0] for r in con.sql(f"DESCRIBE SELECT * FROM read_parquet('{src}', hive_partitioning=1) LIMIT 0").fetchall()]; print('cols',cols)
ar="NULL"
try:
    con.sql(f"SELECT names.common['ar'] FROM read_parquet('{src}') LIMIT 1").fetchall(); ar="names.common['ar']"
except Exception as e: print('no ar names',e)
st="AND (operating_status IS NULL OR operating_status='open')" if 'operating_status' in cols else ''
bc="basic_category" if 'basic_category' in cols else "NULL"
tx="taxonomy.primary" if 'taxonomy' in cols else ("categories.primary" if 'categories' in cols else "NULL")
q=f"""SELECT bbox.ymin la, bbox.xmin lo, names.primary nm, {ar} nar, {bc} bc, {tx} tx, confidence cf
 FROM read_parquet('{src}', hive_partitioning=1)
 WHERE bbox.xmin BETWEEN {BBOX[0]} AND {BBOX[2]} AND bbox.ymin BETWEEN {BBOX[1]} AND {BBOX[3]} AND confidence>=0.55 AND names.primary IS NOT NULL {st}"""

rows=con.sql(q).fetchall(); print('rows',len(rows))
tiles=collections.defaultdict(list); miss=collections.Counter(); kc=collections.Counter(); seen=set()
for la,lo,nm,nar,b,t,cf in rows:
    if isinstance(nar,list): nar=nar[0] if nar else None
    k=kind(b,t)
    if not k: miss[b or t]+=1; continue
    n=(nar or nm or '').strip()[:60]
    if not n: continue
    key=(n.lower(),round(la,4),round(lo,4))
    if key in seen: continue
    seen.add(key); kc[k]+=1
    tiles[f"{math.floor(la*10)}_{math.floor(lo*10)}"].append([round(la,5),round(lo,5),n,k,(b or t or '').replace('_',' ')[:30]])
# نفس المكان مكرر بالعربي والإنجليزي (ضمن 25 م ونفس النوع): نخلي العربي
AR=re.compile('[\u0600-\u06FF]')
def dd(v):
    keep=[]
    for x in sorted(v,key=lambda x:0 if AR.search(x[2]) else 1):
        if not AR.search(x[2]) and any(y[3]==x[3] and AR.search(y[2]) and abs(y[0]-x[0])<0.00025 and abs(y[1]-x[1])<0.00025 for y in keep): continue
        keep.append(x)
    return keep
for key in list(tiles): tiles[key]=dd(tiles[key])
kc=collections.Counter(x[3] for v in tiles.values() for x in v)
os.makedirs(OUT,exist_ok=True)
for f in os.listdir(OUT):
    if f.endswith('.json'): os.remove(os.path.join(OUT,f))
for key,v in tiles.items():
    with open(f'{OUT}/{key}.json','w',encoding='utf-8') as fh: json.dump(v,fh,ensure_ascii=False,separators=(',',':'))
meta={'release':REL,'count':sum(kc.values()),'tiles':len(tiles),'kinds':kc,'unmapped_top':miss.most_common(60),
 'attribution':'Overture Maps Foundation — places: CDLA-Permissive-2.0 (Meta, Microsoft, others) and Apache-2.0 (Foursquare). https://docs.overturemaps.org/attribution/'}
with open(f'{OUT}/meta.json','w',encoding='utf-8') as fh: json.dump(meta,fh,ensure_ascii=False,indent=1)
print(json.dumps({k:meta[k] for k in ['release','count','tiles','kinds']},ensure_ascii=False))
