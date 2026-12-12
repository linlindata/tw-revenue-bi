const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync('public/'+p,'utf8');
const context=vm.createContext({console,Map,Set,Math,Number,Array,sum:(a,k)=>a.reduce((s,r)=>s+(r[k]??0),0),pct:(a,b)=>b?100*(a/b-1):null,$:()=>({})});
for(const p of ['radar.js','pulse.js','watch.js']){const s=read(p);vm.runInContext(s.replace(/for\(let id of \['radarIndustry','radarSort','radarQuery'\]\)\$\(id\)\.oninput=renderRadar;/,'').replace(/\$\('watchMode'\)\.onchange=renderWatch;\$\('watchQuery'\)\.oninput=renderWatch;/,''),context,{filename:p})}
function check(expr,expected){assert.equal(vm.runInContext(expr,context),expected)}
check('radarMonth("11501",-1)','11412');
check('radarStats([{rev:110,last:100},{rev:90,last:100},{rev:100,last:0}]).n',2);
check('radarStats([{rev:110,last:100},{rev:90,last:100}]).y',0);
check('pulseMetrics([{rev:110,last:100},{rev:90,last:100}]).down',1);
check('pulseMetrics([{rev:110,last:100}]).rest',null);
check('pulseMetrics([]).weighted',null);
check('watchSignals(new Map([["測試",new Map([["11501",[{rev:80,last:100}]]])]]),"11501").length',0);
const app=read('app.js'),start=app.indexOf('function scopeRows('),end=app.indexOf('\nfunction render(){',start);assert(start>=0&&end>start);
vm.runInContext(app.slice(start,end),context);
vm.runInContext("var data=[{code:'A',market:'sii',industry:'鞋',month:'11501'},{code:'B',market:'otc',industry:'鞋',month:'11501'},{code:'A',market:'sii',industry:'鞋',month:'11412'}]; var controls={market:'sii',industry:'鞋',search:'A',from:'11501',to:'11501'}; $=id=>({value:controls[id]}); var linkedCodeSet=()=>new Set(['A']);",context);
check('scopeRows().length',1);check('scopeRows(true,false).length',2);check("controls.search='B';scopeRows().length",0);
console.log('Core calculation and filtering tests passed (10 assertions).');
