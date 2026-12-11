import json,pathlib,urllib.request,urllib.parse,datetime,time,re
from html.parser import HTMLParser
p=pathlib.Path('public/data/companies.json')
if not p.exists(): raise SystemExit('Company directory not yet available')
j=json.loads(p.read_text())
cache=pathlib.Path('public/data/business.json')
out=json.loads(cache.read_text()) if cache.exists() else {}
class Cells(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True); self.cells=[]; self.active=False; self.parts=[]
    def handle_starttag(self,tag,attrs):
        if tag in ('td','th'): self.active=True; self.parts=[]
        elif tag=='br' and self.active:self.parts.append(' / ')
    def handle_data(self,data):
        if self.active:self.parts.append(data)
    def handle_endtag(self,tag):
        if tag in ('td','th') and self.active:
            self.cells.append(re.sub(r'\s+',' ',' '.join(self.parts)).strip());self.active=False
now=datetime.datetime.now(datetime.timezone.utc)
rows={c:v for m in j.values() for c,v in m.get('rows',{}).items()}
priority=['8443','1476','1477','2903','8454','8044','2912','5903']
eligible=[c for c in rows if not out.get(c,{}).get('checked') or (now-datetime.datetime.fromisoformat(out[c]['checked'])).days >= (30 if out[c].get('business') else 1)]
codes=sorted(eligible,key=lambda c:(c not in priority, bool(out.get(c,{}).get('business')),out.get(c,{}).get('checked',''),c))
for code in codes[:30]:
    old=out.get(code,{})
    try:
        params=urllib.parse.urlencode(dict(co_id=code,TYPEK='all',step='1',firstin='1',off='1'))
        req=urllib.request.Request('https://mopsov.twse.com.tw/mops/web/ajax_t05st03',data=params.encode(),headers={'User-Agent':'Mozilla/5.0','Referer':'https://mopsov.twse.com.tw/mops/web/t05st03'})
        with urllib.request.urlopen(req,timeout=15) as res: raw=res.read()
        parser=Cells();parser.feed(raw.decode('utf-8',errors='replace'))
        cells=parser.cells
        value=next((cells[i+1] for i,t in enumerate(cells[:-1]) if re.sub(r'\s+','',t).rstrip('：:')=='主要經營業務' and cells[i+1]),'')
        if value and len(value)<2000 and not any(x in value for x in ['查無資料','請輸入','驗證碼']):
            out[code]={'business':value,'source':'MOPS t05st03','checked':now.isoformat()}
            print(code,value[:100],flush=True)
        else:
            out[code]={**old,'checked':now.isoformat()}; print(code,'No verified business field',flush=True)
    except Exception as e:
        out[code]={**old,'checked':now.isoformat()};print(code,str(e),flush=True)
    cache.write_text(json.dumps(out,ensure_ascii=False),encoding='utf-8')
    time.sleep(3)
