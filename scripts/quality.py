import json,pathlib,datetime,re,collections
root=pathlib.Path('public/data')
now=datetime.datetime.now(datetime.timezone.utc).isoformat()
def read(name):
    try:return json.loads((root/name).read_text(encoding='utf-8'))
    except Exception:return None
def month(v):
    s=str(v)
    if not re.fullmatch(r'\d{5}',s) or not 1<=int(s[-2:])<=12:return None
    return s
def shift(s,n):
    y=int(s[:-2])*12+int(s[-2:])-1+n
    return f'{y//12:03d}{y%12+1:02d}'
rev=read('revenue.json') or {}
result={'checked':now,'markets':[],'sources':[]}
for market in ('sii','otc'):
    entry=next((x for x in rev.get('results',[]) if x.get('market')==market),{})
    rows=entry.get('rows',[])
    seen=set(); duplicates=0; invalid=0; counts=collections.Counter(); codes=collections.defaultdict(set)
    for row in rows:
        m=month(row.get('資料年月')); c=str(row.get('公司代號','')).strip()
        if not m or not c:invalid+=1;continue
        k=(m,c)
        if k in seen:duplicates+=1;continue
        seen.add(k);counts[m]+=1;codes[m].add(c)
    latest=max(counts,default=None)
    expected=[shift(latest,-i) for i in range(59,-1,-1)] if latest else []
    missing=[m for m in expected if m not in counts]
    low=[m for m in expected if m in counts and len(codes[m])<.7*len(codes[latest])]
    result['markets'].append(dict(market=market,rows=len(rows),unique=len(seen),duplicates=duplicates,invalid=invalid,latest=latest,months=len(counts),missing=missing,lowCoverage=low,counts=dict(sorted(counts.items())),error=entry.get('error'),updated=rev.get('updated')))
for name,file in [('上市櫃營收','revenue.json'),('企業基本資料','companies.json'),('企業經營業務','business.json'),('經濟部與國發會','economy.json')]:
    x=read(file)
    result['sources'].append({'name':name,'file':file,'exists':x is not None,'bytes':(root/file).stat().st_size if (root/file).exists() else 0})
econ=read('economy.json') or {}
result['economy']={k:{'rows':len(econ.get(k,{}).get('rows',[])),'latest':econ.get(k,{}).get('latest'),'updated':econ.get(k,{}).get('updated'),'error':econ.get(k,{}).get('error')} for k in ('trade','ndc')}
root.mkdir(parents=True,exist_ok=True)
(root/'quality.json').write_text(json.dumps(result,ensure_ascii=False),encoding='utf-8')
print(json.dumps(result,ensure_ascii=False)[:3000])
