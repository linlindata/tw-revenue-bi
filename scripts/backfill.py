import csv, io, json, urllib.request, pathlib, datetime, time
p=pathlib.Path('public/data/revenue.json')
j=json.loads(p.read_text())
today=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8)))
for result in j['results']:
    market=result['market']
    merged={(str(r['資料年月']),str(r['公司代號'])):r for r in result['rows']}
    for offset in range(1,61):
        y,m=divmod(today.year*12+today.month-1-offset,12)
        m+=1
        month=f'{y-1911}{m:02d}'
        refresh = offset<=3 and today.hour==9 or offset<=12 and today.weekday()==0 and today.hour==9 or today.day==1 and today.hour==9
        if not refresh and sum(k[0]==month for k in merged)>500: continue
        url=f'https://mopsov.twse.com.tw/nas/t21/{market}/t21sc03_{y-1911}_{m}.csv'
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=25) as response:
                raw=response.read()
            try: body=raw.decode('utf-8-sig')
            except UnicodeDecodeError: body=raw.decode('cp950')
            rows=list(csv.DictReader(io.StringIO(body)))
            rows=[{str(k).strip():v for k,v in r.items() if k is not None} for r in rows]
            rows=[r for r in rows if str(r.get('公司代號','')).strip().isdigit() and '營業收入-當月營收' in r]
            if len(rows)<300: raise ValueError(f'Unexpected row count {len(rows)}')
            for r in rows:
                r['資料年月']=month
                r['公司代號']=r['公司代號'].strip()
                merged[(month,r['公司代號'])]=r
            print(market,month,len(rows),flush=True)
        except Exception as e: print('FAILED',market,month,str(e),flush=True)
        time.sleep(3)
    result['rows']=list(merged.values())
j['updated']=datetime.datetime.now(datetime.timezone.utc).isoformat()
p.write_text(json.dumps(j,ensure_ascii=False),encoding='utf-8')
