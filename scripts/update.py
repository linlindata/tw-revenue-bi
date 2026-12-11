import json, urllib.request, pathlib, datetime, re
p=pathlib.Path('public/data/revenue.json'); old=json.loads(p.read_text()) if p.exists() else {'results':[]}; results=[]; success=0
for market,url in [('sii','https://openapi.twse.com.tw/v1/opendata/t187ap05_L'),('otc','https://www.tpex.org.tw/openapi/v1/mopsfin_t187ap05_O')]:
    previous=next((x['rows'] for x in old['results'] if x['market']==market),[])
    try:
        with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0','Accept':'application/json'}),timeout=60) as r: rows=json.load(r)
        if not isinstance(rows,list) or not rows or any(not isinstance(x,dict) or not x.get('公司代號') or not re.fullmatch(r'\d{5,6}',str(x.get('資料年月',''))) for x in rows): raise ValueError('Invalid official response')
        months={str(x['資料年月']) for x in rows}; merged={(str(x['資料年月']),str(x['公司代號'])):x for x in previous if str(x['資料年月']) not in months}; merged.update({(str(x['資料年月']),str(x['公司代號'])):x for x in rows}); results.append({'market':market,'rows':list(merged.values())}); success+=1; print(market,len(rows),months)
    except Exception as e:
        print(market,e); results.append({'market':market,'rows':previous,'error':str(e)})
p.parent.mkdir(parents=True,exist_ok=True); p.write_text(json.dumps({'updated':datetime.datetime.now(datetime.timezone.utc).isoformat(),'results':results},ensure_ascii=False),encoding='utf-8')
if not success: raise SystemExit('Both official sources failed')
