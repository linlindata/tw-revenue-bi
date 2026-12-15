const uxKey='linda-industry-favorites-v1';let uxFavorites=[];try{let v=JSON.parse(localStorage.getItem(uxKey)||'[]');if(Array.isArray(v))uxFavorites=v.filter(x=>x&&typeof x.name==='string').slice(0,30)}catch{}
const uxScope=()=>({market:$('market').value,industry:$('industry').value,group:discoveryGroup,keyword:discoveryKeyword});
function uxUpdateFavorites(){let el=$('favoriteScope');el.replaceChildren(new Option('收藏產業／查詢範圍',''));uxFavorites.forEach((x,i)=>el.add(new Option(x.name,String(i))))}
$('favoriteSave').onclick=()=>{let s=uxScope(),name=[s.group,s.keyword,s.industry,$('market').selectedOptions[0]?.textContent].filter(Boolean).join(' / ')||'全市場';if(uxFavorites.some(x=>JSON.stringify(x.scope)===JSON.stringify(s)))return;uxFavorites.push({name,scope:s});uxFavorites=uxFavorites.slice(-30);try{localStorage.setItem(uxKey,JSON.stringify(uxFavorites))}catch{alert('目前瀏覽器無法永久儲存收藏')}uxUpdateFavorites();$('favoriteScope').value=String(uxFavorites.length-1)};
$('favoriteScope').onchange=()=>{let x=uxFavorites[Number($('favoriteScope').value)];if($('favoriteScope').value===''||!x)return;let s=x.scope;$('market').value=s.market||'';discoveryGroup=Object.hasOwn(discoveryCategories,s.group)?s.group:'';discoveryKeyword=(discoveryCategories[discoveryGroup]||[]).includes(s.keyword)?s.keyword:'';$('search').value='';$('industry').value='';linkedSignature='';renderDiscovery();syncLinkedFilters();$('industry').value=s.industry||'';switchTab('radar')};
$('favoriteDelete').onclick=()=>{let n=$('favoriteScope').value;if(n==='')return;uxFavorites.splice(Number(n),1);try{localStorage.setItem(uxKey,JSON.stringify(uxFavorites))}catch{}uxUpdateFavorites()};uxUpdateFavorites();
function uxCollapse(v){$('queryBody').hidden=v;$('queryToggle').textContent=v?'展開條件':'收合條件';$('queryToggle').setAttribute('aria-expanded',String(!v))}
$('queryToggle').onclick=()=>uxCollapse(!$('queryBody').hidden);
$('refresh').addEventListener('click',()=>{if(matchMedia('(max-width:1099px)').matches){uxCollapse(true);document.querySelector('.tabs').scrollIntoView({block:'start',behavior:'auto'})}else{uxCollapse(false)}});$('resetAll').addEventListener('click',()=>uxCollapse(false));
let zoomed=null,zoomOrigin=null;
function uxCloseZoom(){if(!zoomed)return;zoomed.classList.remove('zoomed-chart');zoomOrigin.parentNode.insertBefore(zoomed,zoomOrigin);zoomOrigin.remove();zoomed=null;zoomOrigin=null;document.body.classList.remove('chart-zoom-open');$('zoomShade').hidden=true;requestAnimationFrame(render)}
$('zoomShade').onclick=uxCloseZoom;document.addEventListener('keydown',e=>{if(e.key==='Escape')uxCloseZoom()});
document.querySelectorAll('canvas').forEach(cv=>{let wrap=document.createElement('div');wrap.className='chart-view';cv.before(wrap);wrap.append(cv);let b=document.createElement('button');b.type='button';b.className='chart-zoom-button';b.textContent='放大圖表 ↗';b.onclick=()=>{if(zoomed===wrap){uxCloseZoom();return}if(zoomed)uxCloseZoom();zoomOrigin=document.createComment('chart origin');wrap.before(zoomOrigin);zoomed=wrap;document.body.append(wrap);wrap.classList.add('zoomed-chart');$('zoomShade').hidden=false;document.body.classList.add('chart-zoom-open');requestAnimationFrame(render)};wrap.prepend(b)});

/* Product UI: presentation state only. Source queries and calculations remain in app.js. */
(()=>{
 const titles={home:['景氣總覽','先掌握整體營收、企業成長分布及重要產業訊號。'],radar:['景氣診斷','檢視選定產業或公司範圍的景氣方向及歷史動能。'],watch:['商機與風險','找出近期改善或衰退的產業，深入查看其訊號。'],overview:['市場景氣戰情室','查看景氣摘要、歷史趨勢與產業比較。'],industry:['產業營收分析','比較產業與公司營收成長、排名及結構。'],company:['個別公司分析','從公司營收、歷史成長及同業比較了解企業表現。'],competitor:['競品比較','選擇多家公司，直接比較營收與成長表現。'],cross:['市場交叉分析','比較上市櫃樣本與全國官方統計，留意兩者母體差異。'],economy:['官方市場景氣','查看經濟部與國發會的全國統計資料。'],report:['經營分析報告','閱讀目前篩選條件下的分析摘要，支援複製與匯出。'],quality:['資料品質','查看資料完整度及官方來源覆蓋情形。'],detail:['完整營收明細','查詢、排序及匯出目前篩選範圍的原始資料。']};
 const context=$('viewContext'), status=$('status'), summary=$('queryScopeSummary'), notice=$('uiNotice'), analysis=document.querySelector('.desktop-analysis'), strip=status.closest('.status-strip');
 let current='home';
 function showView(t,scroll=false){
  const item=titles[t]||titles.home,changed=current!==t;current=t;
  $('viewTitle').textContent=item[0];$('viewDescription').textContent=item[1];
  document.querySelectorAll('.tabs button[data-tab]').forEach(b=>{if(b.dataset.tab===t)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  for(const id of ['analysisNav','toolsNav']){const select=$(id);select.classList.toggle('is-current',Array.from(select.options).some(o=>o.value===t&&o.value!==''))}
  if(scroll&&changed&&context.getBoundingClientRect().top<0)requestAnimationFrame(()=>document.querySelector('.tabs').scrollIntoView({block:'start',behavior:'auto'}));
 }
 function syncState(){
  const message=status.textContent||'', failed=status.classList.contains('warn')||message.includes('初始化失敗'), busy=!failed&&(!data.length||message.includes('正在載入'));
  const ready=!failed&&!busy;strip.dataset.state=failed?'error':busy?'loading':'ready';
  analysis.setAttribute('aria-busy',String(busy));
  const end=$('to').value, hasPeriod=Boolean(end), hasLatest=ready&&hasPeriod&&filtered.some(r=>r.month===end);
  $('periodEnd').textContent=hasPeriod?dateFmt(end):'尚未選擇';
  $('refresh').disabled=busy||failed;$('export').disabled=!ready||!filtered.length;
  const empty=ready&&hasPeriod&&!hasLatest;
  notice.hidden=!(failed||empty);
  if(failed)notice.textContent='營收資料尚未成功載入，請使用上方「重新載入」；以下數值不可視為最新結果。';
  else if(empty)notice.textContent='目前條件在期末月份查無營收資料。請調整期間、產業或公司範圍；缺少資料不代表營收為零。';
  const opts=Array.from($('from').options).map(o=>o.value);
  const a=opts.indexOf($('from').value),b=opts.indexOf(end),count=a>=0&&b>=a?b-a+1:0;
  document.querySelectorAll('#quickRange button[data-months]').forEach(el=>el.classList.toggle('active',count===Number(el.dataset.months)));
 }
 document.addEventListener('analysisviewchange',e=>showView(e.detail.tab,true));
 $('queryToggle').setAttribute('aria-controls','queryBody');
 if(matchMedia('(max-width:1099px)').matches)uxCollapse(true);
 const observer=new MutationObserver(syncState);
 observer.observe(status,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['class','data-coverage']});
 observer.observe(summary,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['hidden']});
 showView('home');syncState();
})();
