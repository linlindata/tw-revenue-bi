import json, pathlib, urllib.request, datetime
p=pathlib.Path('public/data/companies.json')
old=json.loads(p.read_text()) if p.exists() else {}
for market,url in [('sii','https://openapi.twse.com.tw/v1/opendata/t187ap03_L'),('otc','https://www.tpex.org.tw/openapi/v1/mopsfin_t187ap03_O')]:
    try:
        with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=60) as response: rows=json.load(response)
        result={}
        for row in rows:
            def get(*keys):
                return next((str(row[k]).strip() for k in keys if row.get(k) not in (None,'')),'')
            code=get('公司代號','SecuritiesCompanyCode','CompanyCode','公司代碼')
            if not code: continue
            result[code]={'name':get('公司名稱','CompanyName'),'short':get('公司簡稱','CompanyAbbreviation'),'website':get('網址','Website','CompanyWebsite'),'industry':get('產業別','IndustryCategory'),'business':get('主要經營業務','主要營業項目','MainBusiness','PrincipalBusiness'),'market':market}
        if len(result)<300: raise ValueError('Unexpected profile count '+str(len(result)))
        old[market]={'rows':result,'updated':datetime.datetime.now(datetime.timezone.utc).isoformat()}
        print(market,len(result))
    except Exception as e: print(market,e)
p.parent.mkdir(parents=True,exist_ok=True)
p.write_text(json.dumps(old,ensure_ascii=False),encoding='utf-8')
