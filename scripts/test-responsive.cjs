const { chromium } = require('playwright');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({headless:true});
 const dimensions=[[375,812],[390,844],[430,932],[768,1024],[1024,768],[1280,720],[1366,768],[1440,900],[1920,1080],[2560,1440]];
 fs.mkdirSync('ui-results',{recursive:true});
 const results=[];
 for(const [width,height] of dimensions){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>['ready','error'].includes(document.querySelector('.status-strip')?.dataset.state),{},{timeout:45000}).catch(()=>{});
  await page.waitForTimeout(300);
  const desktop=await page.evaluate(()=>matchMedia('screen and (min-width:701px)').matches);
  const base=await page.evaluate(()=>({body:document.documentElement.scrollWidth,viewport:innerWidth,main:document.querySelector('main').getBoundingClientRect().width,productSheet:[...document.styleSheets].some(s=>s.href?.includes('product-ui.css')),state:document.querySelector('.status-strip').dataset.state,kpis:document.querySelectorAll('#kpis .kpi').length}));
  await page.screenshot({path:'ui-results/'+width+'x'+height+'-home.png',fullPage:true});
  const interaction=[];
  if([390,768,1366].includes(width)&&base.state==='ready'){
   await page.locator('#queryToggle').click();
   if(await page.locator('#queryBody').isHidden())await page.locator('#queryToggle').click();
   interaction.push({name:'filters open',pass:await page.locator('#queryBody').isVisible()});
   await page.locator('#quickRange button[data-months="3"]').click();
   interaction.push({name:'range selector',pass:await page.evaluate(()=>{const opts=Array.from(document.getElementById('from').options).map(o=>o.value);return opts.indexOf(document.getElementById('to').value)-opts.indexOf(document.getElementById('from').value)===2;})});
   await page.locator('#refresh').click();
   interaction.push({name:'responsive query behavior',pass:(await page.locator('#queryBody').isHidden())===(width<1100)});
   await page.locator('#resetAll').click();
   interaction.push({name:'reset filters',pass:await page.locator('#queryBody').isVisible()});
  }
  const panels=[];
  for(const tab of ['radar','industry','company','competitor','detail','watch','cross','economy','report','quality','overview']){
   await page.evaluate(t=>switchTab(t),tab);
   await page.waitForTimeout(250);
   const layout=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth-innerWidth,viewTitle:document.getElementById('viewTitle')?.textContent,visible:[...document.querySelectorAll('main .panel')].filter(e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0).length,canvas:[...document.querySelectorAll('canvas')].filter(e=>e.getBoundingClientRect().width>0).map(e=>({id:e.id,w:Math.round(e.getBoundingClientRect().width),h:Math.round(e.getBoundingClientRect().height)}))}));
   panels.push({tab,...layout});
   if(['radar','industry','detail'].includes(tab)&&[390,768,1366,1920,2560].includes(width))await page.screenshot({path:'ui-results/'+width+'x'+height+'-'+tab+'.png',fullPage:true});
  }
  results.push({width,height,desktop,base,panels,errors,interaction});await page.close();
 }
 await browser.close();
 fs.writeFileSync('ui-results/results.json',JSON.stringify(results,null,2));
 const summary=results.map(r=>({width:r.width,height:r.height,desktop:r.desktop,productSheet:r.base.productSheet,state:r.base.state,kpis:r.base.kpis,overflow:Math.max(r.base.body-r.width,...r.panels.map(p=>p.overflow)),errors:r.errors,interaction:r.interaction,views:r.panels.map(p=>p.viewTitle)}));
 console.log(JSON.stringify(summary));
 if(summary.some(r=>!r.productSheet||r.state!=='ready'||r.kpis!==4||r.overflow>2||r.errors.length||r.interaction.some(t=>!t.pass)||r.views.some(v=>!v))){console.error('Responsive product acceptance checks failed; inspect results.json.');process.exitCode=1;}
})().catch(e=>{console.error(e);process.exitCode=1});
