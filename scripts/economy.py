import csv,io,json,pathlib,urllib.request,datetime,re,zipfile
p=pathlib.Path('public/data/economy.json')
out=json.loads(p.read_text()) if p.exists() else {}
def download(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=60) as r:return r.read()
def decode(raw):
    for enc in ('utf-8-sig','cp950','big5'):
        try:return raw.decode(enc)
        except UnicodeDecodeError:pass
    raise ValueError('Unknown encoding')
def parse_month(v):
    v=str(v).strip()
    m=re.fullmatch(r'(\d{3,4})[年/.-]?(\d{1,2})月?',v)
    if not m:return None
    y,mn=map(int,m.groups())
    if y<1911:y+=1911
    return f'{y:04d}-{mn:02d}' if 1<=mn<=12 else None
def number(v):
    try:return float(str(v).replace(',','').strip())
    except (ValueError,TypeError):return None
def read_trade(raw):
    rows=[]
    for row in csv.DictReader(io.StringIO(decode(raw))):
        r={str(k).strip():v for k,v in row.items() if k}
        get=lambda prefix:next((v for k,v in r.items() if k.startswith(prefix)),None)
        month=parse_month(get('資料期')); value=number(get('統計值')); name=get('行業別')
        if month and value is not None and name:rows.append(dict(month=month,name=name.strip(),code=str(get('行業代碼') or '').strip(),value=value,unit=str(get('計量單位') or '').strip(),item=str(get('統計項目') or '').strip()))
    if len(rows)<30:raise ValueError('No validated monthly trade records')
    return rows
def read_ndc(raw):
    z=zipfile.ZipFile(io.BytesIO(raw)); result=[]
    for filename in z.namelist():
        if not filename.lower().endswith('.csv'):continue
        for row in csv.DictReader(io.StringIO(decode(z.read(filename)))):
            r={str(k).strip():v for k,v in row.items() if k}
            month=parse_month(r.get('Date',''))
            if not month:continue
            score=number(r.get('景氣對策信號綜合分數'))
            if score is None or not 9<=score<=45:continue
            result.append(dict(month=month,score=score,signal=r.get('景氣對策信號',''),leading=number(r.get('領先指標不含趨勢指數')),coincident=number(r.get('同時指標不含趨勢指數'))))
    if len(result)<12:raise ValueError('No validated monthly NDC records')
    return result
sources={'trade':('https://service.moea.gov.tw/EE520/opendata/ea.csv',read_trade),'ndc':('https://ws.ndc.gov.tw/Download.ashx?icon=.zip&n=5pmv5rCj5oyH5qiZ5Y%2BK54eI6JmfLnppcA%3D%3D&u=LzAwMS9hZG1pbmlzdHJhdG9yLzEwL3JlbGZpbGUvNTc4MS82MzkyL2VhMjM1YmQ5LWQwNTItNGE2OS1hYmZjLWQ1Yzc4NWQzZDBlMi56aXA%3D',read_ndc)}
for key,(url,parse) in sources.items():
    try:
        rows=parse(download(url))
        out[key]={'rows':rows,'updated':datetime.datetime.now(datetime.timezone.utc).isoformat(),'latest':max(r['month'] for r in rows)}
        print(key,len(rows),out[key]['latest'])
    except Exception as e:
        out.setdefault(key,{'rows':[]})['error']=str(e)
        print(key,'FAILED',e)
p.parent.mkdir(parents=True,exist_ok=True)
p.write_text(json.dumps(out,ensure_ascii=False),encoding='utf-8')
