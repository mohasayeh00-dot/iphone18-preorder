{
const D=JSON.parse(document.getElementById('data').textContent),SHELL_HEAD=document.head.innerHTML;
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const byId=Object.fromEntries(CATALOG.map(p=>[p.id,p]));
const vars=p=>D.prices[p.id]?.length?D.prices[p.id]:p.sizes.map(s=>[s,null]);
// [الإصدار، السعر، {لون: سعر خاص}]
const tag=p=>`<span class="tag ${p.cond=='جديد'?'new':''}">${p.cond}${p.grade?' · '+p.grade:''}</span>`;
// مدة الضمان حسب الحالة
const gar=p=>p.cond=='جديد'?'سنة':'3 شهور';
const pr=(v,c)=>v[2]?.[c]??v[1];
// العنصر الرابع في السعر: الألوان المتوفرة لهذي النسخة فقط
const has=(v,c)=>!v[3]||v[3].includes(c),btn=(p,v,c)=>D.out.includes(p.id)?['disabled','غير متوفر الآن']:has(v,c)?['','أضف للسلة']:['disabled','اللون مش متوفر بهذي النسخة'],more=p=>p.more?'<span class="s">تبي لون ثاني؟ اكتبه في ملاحظات الطلبية.</span>':'';
const img=(p,c)=>`img/${p.pic||p.id}-${c}.webp`,usd=n=>'$'+Number(n).toLocaleString('en-US');
// السعر بالدينار: الدولار × سعر الصرف، بلا كسور
// إنفينكس له سعر صرف بروحه
const rate=id=>id?.startsWith('infinix')?D.rateInfinix||11.35:D.rate||11.21,lyd=(n,id)=>Math.floor(n*rate(id)+1e-6),ld=n=>Number(n).toLocaleString('en-US')+' د.ل',two=(n,id,l=lyd(n,id))=>`<span class="ld">${ld(l)}</span> <bdi class="us">${usd(n)}</bdi>`;
const CATS=[['all','الكل'],...['18','17','16','15','14','13','12','11'].map(n=>['iphone-'+n+'-series','آيفون '+n,n]),['samsung','سامسونج','samsung'],['honor','هونر','honor'],['tecno','تكنو','tecno'],['infinix','إنفينكس','infinix'],['ipad','آيباد','ipad'],['oscal','تابلت أوسكال','oscal'],['audio','سماعات','audio']];
const sel={};CATALOG.forEach(p=>sel[p.id]={c:p.colors[0],v:0});
let cat='all',fam='',cond='',admin=false,cart=[],cap=0,cur=null;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
// يظهر للزبون فقط الجهاز اللي عنده سعر. المالك يشوف الكل وقت التعديل
const shown=p=>admin||vars(p).some(x=>x[1]!=null);
// واجهة المتجر: كل الأجهزة بالدور، آيفون وبعده جهاز من ماركة ثانية
const TOUR=(()=>{const all=CATALOG.filter(shown),ip=all.filter(p=>p.id.startsWith('iphone')),g={};all.forEach(p=>{if(!ip.includes(p))(g[p.cat]??=[]).push(p)});
const q=Object.values(g),ot=[],out=[];while(q.some(x=>x.length))q.forEach(x=>x.length&&ot.push(x.shift()));while(ip.length||ot.length){if(ip.length)out.push(ip.shift());if(ot.length)out.push(ot.shift())}return out.length?out:[CATALOG[0]]})();
let at=0,play=true,timer=0;const hcol={},hc=p=>hcol[p.id]||p.colors[0];
const dark=h=>{const n=parseInt(h.slice(1),16);return (n>>16)*.3+(n>>8&255)*.59+(n&255)*.11<140};
try{cart=JSON.parse(localStorage.getItem('mega-cart')||'[]').filter(i=>byId[i.id]&&shown(byId[i.id])&&i.q>0)}catch{}
const PAY=[['كاش بالدينار الليبي','بسعر الدينار المكتوب في المتجر.'],['دولار','بسعر الدولار المكتوب في المتجر.'],['يورو','نأكدوا لك المبلغ على واتساب.'],['حوالة مصرفية','نبعتولك بيانات الحساب على واتساب بعد ما نأكدوا طلبيتك.']];
const local='0'+D.phone.slice(3);
$('#app').innerHTML=`<div id="adm" hidden><div class="w"><b>لوحة المالك</b><button id="edit">تعديل الأسعار</button><label id="rt" hidden>سعر الدولار بالدينار <input id="rate" inputmode="decimal"> وإنفينكس <input id="rate2" aria-label="سعر الدولار لإنفينكس" inputmode="decimal"></label><button id="save" hidden>حفظ ونشر</button><span id="msg" role="status"></span></div></div>
<header class="hero" id="hero"><div class="slash"></div><div class="w"><div class="t"><div class="logo"><img src="img/logo.webp" alt="شعار ميقا موبايل Mega Mobile"><div class="co"><b><bdi>Mega Mobile</bdi></b><span>ميقا موبايل للهواتف المحمولة</span></div></div><h1 class="slo"><span>جودة</span> <span>وثقة</span> <span>وضمان</span></h1><div class="r"><a class="btn main" href="#products" id="see">شوف الأسعار</a><button data-copy="">انسخ رابط المتجر</button></div></div>
<div class="stage" id="stage" role="region" aria-label="أجهزة المتجر"><div class="shots" id="shots"></div><div class="pick"><div class="nm"><bdi id="hm"></bdi><b id="hp"></b></div><div class="sw" id="hs"></div><div class="ctl"><button data-go="-1" aria-label="الجهاز اللي قبله">›</button><button id="pp" aria-label="وقّف الحركة"></button><button data-go="1" aria-label="الجهاز اللي بعده">‹</button><button class="main" id="hd">التفاصيل</button></div></div></div></div></header>
<div class="bar" id="products"><div class="w"><div class="f"><img class="mini" src="img/logo.webp" alt=""><input id="q" type="search" placeholder="ابحث: 15 Pro" aria-label="ابحث عن جهاز"><select id="sort" aria-label="الترتيب"><option value="new">الأحدث</option><option value="low">الأرخص</option><option value="high">الأغلى</option></select></div><div class="tabs" id="tabs"></div></div></div>
<div class="w tools"><div class="fam" id="cond" role="group" aria-label="صنّف بالحالة"></div><div class="fam" id="fam" role="group" aria-label="صنّف باللون"></div><label class="bud"><span>ميزانيتك: <b id="bv"></b></span><input id="bud" type="range" min="100" max="1500" step="50" value="1500"></label><span class="s" id="count" role="status"></span></div>
<main class="w"><div class="grid" id="grid"></div></main>
<section class="pay" id="pay"><div class="w"><h2>طرق الدفع</h2><div class="pays">${PAY.map(p=>`<div><h3>${p[0]}</h3><p>${p[1]}</p></div>`).join('')}</div></div></section>
<section class="steps"><div class="w"><div><h3>اختار</h3><p>الجهاز واللون والسعة اللي تبيها.</p></div><div><h3>أضف للسلة</h3><p>تقدر تطلب أكثر من جهاز في طلبية وحدة.</p></div><div><h3>ابعت على واتساب</h3><p>الطلبية تنكتب بروحها، ونأكدوا معاك التوفر والاستلام.</p></div></div></section>
<footer><div class="w"><div class="logo"><img src="img/logo.webp" alt=""><div class="co"><b><bdi>Mega Mobile</bdi></b><span>ميقا موبايل · سيمافرو بن عاشور، طرابلس</span></div></div><p>الضمان: سنة للأجهزة الجديدة، و3 شهور للمستعملة. ما يغطيش الكسر والماء.</p><p>جملة وتجزئة وتوريد، متوفر 24/7</p><p>الأسعار بالدينار الليبي وبالدولار، وسعر الدينار يتبدّل مع الصرف.</p></div></footer>
<dialog id="pd" class="pd" aria-label="تفاصيل الجهاز"><div id="pb"></div></dialog>
<div class="cart" id="cart" hidden><div class="w"><span id="ct"></span><button class="main" id="open">كمّل الطلبية</button></div></div>
<dialog id="dlg" aria-labelledby="dt"><div class="h"><h2 id="dt">طلبيتك</h2><button id="close">إغلاق</button></div><div id="items"></div><div class="sum"><span>المجموع</span><span id="tot"></span></div><p class="s" id="askn"></p><p class="s">الضمان ما يغطيش الكسر والماء.</p>
<form id="form"><label>الاسم<input id="name" autocomplete="name"></label><label>المدينة أو المنطقة<input id="city" autocomplete="address-level2"></label><label>طريقة الدفع<select id="payby"><option value="">اختار طريقة الدفع</option>${PAY.map(p=>`<option>${p[0]}</option>`).join('')}</select></label><p class="s" id="bk" hidden>بعد ما نأكدوا طلبيتك، نبعتولك بيانات الحساب والمبلغ على واتساب.</p><label>ملاحظات<textarea id="note" rows="2"></textarea></label>
<a class="btn main" id="send" target="_blank" rel="noopener">ابعت الطلبية على واتساب</a><button type="button" id="cpo">انسخ نص الطلبية</button><p class="s">لو واتساب ما فتحش، انسخ النص وابعته على <bdi>${esc(local)}</bdi></p></form></dialog>`;
// شعار المحل واسمه على كل صورة جهاز
const mark=`<span class="mk" aria-hidden="true"><i></i><span><b>ميقا موبايل</b><bdi>Mega Mobile</bdi></span></span>`;
const card=p=>{const s=sel[p.id],vs=vars(p),v=vs[Math.min(s.v,vs.length-1)]||['',null],[off,bt]=btn(p,v,s.c),n=C[s.c][0];
return `<article class="p" id="${p.id}" style="--c:${C[s.c][1]}"><button class="pic" data-open="${p.id}" aria-label="تفاصيل ${esc(p.name)}"><img src="${img(p,s.c)}" alt="${esc(p.name)} ${n}" loading="lazy">${mark}</button><div class="h"><h3>${esc(p.name)}</h3>${v[1]!=null?`<span class="price">${two(pr(v,s.c),p.id)}</span>`:'<span class="price ask">السعر عند الطلب</span>'}</div><div class="tags">${tag(p)}<span class="gar">ضمان ${gar(p)}</span></div>
<div class="sw">${p.colors.map(c=>`<button data-c="${c}" aria-label="${C[c][0]}" title="${C[c][0]}" aria-pressed="${c==s.c}"><i style="background:${C[c][1]}"></i></button>`).join('')}<span>${n}</span>${more(p)}</div>
<div class="v">${vs.filter(x=>x[0]).map((x,i)=>`<button data-v="${i}" aria-pressed="${x==v}">${esc(x[0])}</button>`).join('')}</div>
<div class="act"><button class="main" data-add ${off}>${bt}</button><button data-copy="${p.id}">انسخ الرابط</button></div>${admin?ed(p):''}</article>`};
const ed=p=>`<div class="ed">${vars(p).map((x,i)=>`<div><input aria-label="الإصدار" data-l="${i}" value="${esc(x[0])}"><input aria-label="السعر بالدولار" data-n="${i}" inputmode="decimal" placeholder="السعر" value="${x[1]??''}"><button data-rm="${i}" aria-label="حذف">×</button></div>${Object.entries(x[2]||{}).map(([c,n])=>`<div><span>سعر ${C[c][0]}</span><input aria-label="سعر ${C[c][0]}" data-n="${i}" data-k="${c}" inputmode="decimal" value="${n}"></div>`).join('')}`).join('')}<button data-new>إضافة إصدار</button><label><input type="checkbox" data-out ${D.out.includes(p.id)?'checked':''}>غير متوفر</label></div>`;
const low=p=>{const a=vars(p).map(x=>x[1]).filter(x=>x!=null);return a.length?Math.min(...a):null};
const bind=r=>r.querySelectorAll('.pic img').forEach(i=>i.onerror=()=>i.parentNode.classList.add('none'));
const detail=()=>{const p=byId[cur],s=sel[cur],vs=vars(p),v=vs[Math.min(s.v,vs.length-1)]||['',null],[off,bt]=btn(p,v,s.c),[chip,scr,cam]=SPEC[p.id];
$('#pb').innerHTML=`<div class="big" style="--c:${C[s.c][1]}"><img src="${img(p,s.c)}" alt="${esc(p.name)} ${C[s.c][0]}">${mark}</div><div class="info p" data-id="${p.id}"><div class="h"><h3>${esc(p.name)}</h3><button data-x>إغلاق</button></div><span class="price ${v[1]==null?'ask':''}">${v[1]==null?'السعر عند الطلب':two(pr(v,s.c),p.id)}</span>
<div><b>اللون: ${C[s.c][0]}</b><div class="sw">${p.colors.map(c=>`<button data-c="${c}" aria-label="${C[c][0]}" aria-pressed="${c==s.c}"><i style="background:${C[c][1]}"></i></button>`).join('')}</div>${more(p)}</div>
<div class="v">${vs.filter(x=>x[0]).map((x,i)=>`<button data-v="${i}" aria-pressed="${x==v}">${esc(x[0])}</button>`).join('')}</div>
<dl class="dc"><div><dt>الحالة</dt><dd>${p.note}</dd></div><div><dt>الضمان</dt><dd>${gar(p)}، ما يغطيش الكسر والماء</dd></div></dl><dl>${chip?`<div><dt>المعالج</dt><dd><bdi>${chip}</bdi></dd></div>`:''}${scr?`<div><dt>الشاشة</dt><dd><bdi>${scr}</bdi> بوصة</dd></div>`:''}${cam?`<div><dt>الكاميرا</dt><dd><bdi>${cam}</bdi> ميجابكسل</dd></div>`:''}</dl>
<div class="act"><button class="main" data-add ${off}>${bt}</button><button data-copy="${p.id}">انسخ الرابط</button></div></div>`};
const openP=id=>{window.tally?.('device',id);cur=id;detail();if(!$('#pd').open)$('#pd').showModal()};
const paint=()=>{const p=TOUR[at],c=hc(p),b=C[c][1],h=$('#hero'),n=TOUR.length,box=$('#shots'),keep=new Set();h.style.setProperty('--hb',b);h.style.setProperty('--hi',dark(b)?'#fff':'#0b1626');
const m=Math.min(2,Math.floor((n-1)/2));for(let k=-m;k<=m;k++){const x=TOUR[(at+k+n)%n];keep.add(x.id);let e=box.querySelector(`[data-m="${x.id}"]`);if(!e){e=document.createElement('img');e.dataset.m=x.id;e.alt='';e.draggable=false;e.dataset.pos=k;box.append(e);e.offsetWidth}const u=img(x,hc(x));if(e.getAttribute('src')!=u)e.src=u;e.dataset.pos=k;e.alt=k?'':x.name+' '+C[c][0]}
box.querySelectorAll('img').forEach(e=>{if(!keep.has(e.dataset.m))e.remove()});
const l=low(p);$('#hm').textContent=p.name;$('#hp').innerHTML=l==null?'':(vars(p).length>1?'من ':'')+two(l,p.id);$('#hs').innerHTML=p.colors.map(k=>`<button data-hc="${k}" aria-label="${C[k][0]}" aria-pressed="${k==c}"><i style="background:${C[k][1]}"></i></button>`).join('')+`<span>${p.cond} · ضمان ${gar(p)}</span>`};
const step=d=>{at=(at+d+TOUR.length)%TOUR.length;paint();again()};
const again=()=>{clearInterval(timer);if(play)timer=setInterval(()=>{if(!document.hidden&&scrollY<500&&!$('#stage').matches(':hover')&&!document.querySelector('dialog[open]')){at=(at+1)%TOUR.length;paint()}},3200)};
const setPlay=v=>{play=v;$('#pp').textContent=v?'❚❚':'▶';$('#pp').setAttribute('aria-label',v?'وقّف الحركة':'شغّل الحركة');again()};
const flow=f=>!calm&&document.startViewTransition&&!document.querySelector('dialog[open]')?document.startViewTransition(f):f();
const draw=()=>{const key=CATS.find(c=>c[0]==cat)[2],q=$('#q').value.toLowerCase().replace(/آيفون|ايفون/g,'iphone').replace(/برو/g,'pro').replace(/ماكس/g,'max').replace(/سامسونج/g,'samsung').replace(/آيباد|ايباد/g,'ipad').replace(/هونر|هونور|اونر/g,'honor').replace(/تكنو|تيكنو/g,'tecno').replace(/سبارك/g,'spark').replace(/كامون/g,'camon').replace(/بوفا/g,'pova').replace(/إنفينكس|انفينكس|انفنكس/g,'infinix').replace(/سمارت/g,'smart').replace(/نوت/g,'note').replace(/هوت/g,'hot').replace(/أوسكال|اوسكال/g,'oscal').replace(/تابلت/g,'pad').replace(/سماعات|سماعة|سماعه|ايربودز|إيربودز|اير بودز/g,'airpods').replace(/بلاي/g,'play').replace(/بلس/g,'plus').replace(/الترا/g,'ultra').trim().split(/\s+/);
const F=FAM.find(f=>f.id==fam);
$('#cond').innerHTML=[['','جديد ومستعمل'],['جديد','جديد'],['مستعمل','مستعمل']].map(c=>`<button data-cond="${c[0]}" aria-pressed="${c[0]==cond}">${c[1]}</button>`).join('');
let l=CATALOG.filter(p=>shown(p)&&(!cond||p.cond==cond)&&(!key||p.cat==key)&&(!F||p.colors.some(c=>F.c.includes(c)))&&(!cap||(low(p)!=null&&low(p)<=cap))&&q.every(w=>p.name.toLowerCase().includes(w)));const o=$('#sort').value;
if(o!='new')l=[...l].sort((a,b)=>{const x=low(a),y=low(b);return x==null?(y==null?0:1):y==null?-1:o=='low'?x-y:y-x});
if(F)l.forEach(p=>{if(!F.c.includes(sel[p.id].c))sel[p.id].c=p.colors.find(c=>F.c.includes(c))});
$('#fam').innerHTML=FAM.map(f=>`<button data-f="${f.id}" aria-pressed="${f.id==fam}"><i style="background:${f.h}"></i>${f.n}</button>`).join('');$('#bv').innerHTML=cap?`لعند ${two(cap)}`:'الكل';$('#count').textContent='عدد الأجهزة: '+l.length;
$('#tabs').innerHTML=CATS.filter(c=>CATALOG.some(p=>shown(p)&&(!c[2]||p.cat==c[2]))).map(c=>`<button data-t="${c[0]}" aria-pressed="${c[0]==cat}">${c[1]}</button>`).join('');
$('#grid').innerHTML=l.map(card).join('')||'<p>ما فيش جهاز يطابق اختيارك. <button data-reset>امسح التصنيف</button></p>';bind($('#grid'))};
const redraw=id=>{const e=document.getElementById(id),t=document.createElement('div');t.innerHTML=card(byId[id]);bind(t);if(e)e.replaceWith(t.firstElementChild);if(cur==id&&$('#pd').open)detail()};
const cost=i=>{const v=vars(byId[i.id]).find(x=>x[0]==i.v);return v?pr(v,i.c):null};
const text=()=>{const known=cart.filter(i=>cost(i)!=null);let t='السلام عليكم، نبي نطلب من ميقا موبايل:\n';
cart.forEach((i,n)=>{const c=cost(i);t+=`${n+1}) ${byId[i.id].name}${' ('+byId[i.id].cond+(byId[i.id].grade?' '+byId[i.id].grade:'')+'، ضمان '+gar(byId[i.id])+')'}${i.v?' - '+i.v:''} - ${C[i.c][0]} × ${i.q} = ${c==null?'السعر عند الطلب':`${ld(lyd(c,i.id)*i.q)} (${usd(c*i.q)})`}\n`});
if(known.length)t+=`المجموع: ${ld(known.reduce((a,i)=>a+lyd(cost(i),i.id)*i.q,0))} (${usd(known.reduce((a,i)=>a+cost(i)*i.q,0))})${known.length<cart.length?' + أجهزة سعرها عند الطلب':''}\n`;
t+='الضمان ما يغطيش الكسر والماء.\n';
for(const [k,l] of [['name','الاسم'],['city','المدينة'],['payby','طريقة الدفع'],['note','ملاحظات']])if($('#'+k).value.trim())t+=`${l}: ${$('#'+k).value.trim()}\n`;return t};
const upd=()=>{const n=cart.reduce((a,i)=>a+i.q,0),k=cart.filter(i=>cost(i)!=null),sum=k.reduce((a,i)=>a+cost(i)*i.q,0);
const lsum=cart.reduce((a,i)=>a+(cost(i)==null?0:lyd(cost(i),i.id)*i.q),0);$('#cart').hidden=!n;$('#ct').innerHTML=`<b>${n}</b> في السلة${k.length?` · ${two(sum,'',lsum)}`:''}`;$('#tot').innerHTML=k.length?two(sum,'',lsum):'عند الطلب';$('#askn').textContent=k.length&&k.length<cart.length?'المجموع ما يشملش الأجهزة اللي سعرها عند الطلب.':'';
$('#items').innerHTML=cart.map((i,x)=>{const c=cost(i);return `<div class="li"><img src="${img(byId[i.id],i.c)}" alt=""><div><b><bdi>${esc(byId[i.id].name)}</bdi></b> ${tag(byId[i.id])}<div class="s"><bdi>${esc(i.v)}</bdi> ${C[i.c][0]} · ${c==null?'السعر عند الطلب':two(c,i.id)}</div></div><div class="q"><button data-d="${x}" aria-label="نقص">−</button><b>${i.q}</b><button data-u="${x}" aria-label="زيد">+</button></div></div>`}).join('');
$('#send').href=`https://wa.me/${D.phone}?text=${encodeURIComponent(text())}`;try{localStorage.setItem('mega-cart',JSON.stringify(cart))}catch{}if(!n&&$('#dlg').open)$('#dlg').close()};
const copy=async(b,t)=>{const o=b.textContent;try{await navigator.clipboard.writeText(t);b.textContent='تم النسخ'}catch{const a=document.createElement('textarea');a.value=t;b.after(a);a.select();b.textContent='انسخ النص من هنا'}setTimeout(()=>b.textContent=o,1800)};
// الصفحة المنشورة تشتغل داخل إطار، فالرابط العام يؤخذ من data.url إن وُجد
const link=id=>(D.url||location.origin+location.pathname)+(id?'#'+id:'');
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,a=b.closest('.p'),id=a?.dataset.id||a?.id;
if(d.t){flow(()=>{cat=d.t;draw()});$('#products').scrollIntoView()}
else if(d.hc){hcol[TOUR[at].id]=d.hc;paint();again()}
else if(d.go)step(+d.go);
else if(b.id=='pp')setPlay(!play);
else if(b.id=='hd'){const p=TOUR[at];sel[p.id].c=hc(p);redraw(p.id);openP(p.id)}
else if(d.f){flow(()=>{fam=fam==d.f?'':d.f;draw()})}
else if(d.cond!=null)flow(()=>{cond=d.cond;draw()});
else if(d.reset!=null){cat='all';fam='';cond='';cap=0;$('#q').value='';$('#bud').value=1500;draw()}
else if(d.open)openP(d.open)
else if(d.x!=null)$('#pd').close()
else if(d.copy!=null)copy(b,link(d.copy));
else if(d.c){sel[id].c=d.c;redraw(id)}else if(d.v!=null){sel[id].v=+d.v;redraw(id)}
else if(d.add!=null){const s=sel[id],vs=vars(byId[id]),v=(vs[Math.min(s.v,vs.length-1)]||[''])[0],i=cart.find(i=>i.id==id&&i.c==s.c&&i.v==v);i?i.q++:cart.push({id,c:s.c,v,q:1});window.tally?.('cart',id);upd();b.textContent='انضاف';setTimeout(()=>b.textContent='أضف للسلة',1000)}
else if(d.u!=null){cart[d.u].q++;upd()}else if(d.d!=null){if(!--cart[d.d].q)cart.splice(d.d,1);upd()}
else if(d.rm!=null){D.prices[id]=vars(byId[id]).filter((_,i)=>i!=d.rm);redraw(id)}else if(d.new!=null){D.prices[id]=[...vars(byId[id]),['',null]];redraw(id)}});
document.addEventListener('input',e=>{const t=e.target,d=t.dataset,id=t.closest('.p')?.id;if(!id)return;
if(d.l!=null||d.n!=null){const a=D.prices[id]=vars(byId[id]).map(x=>[...x]);if(d.l!=null)a[d.l][0]=t.value.trim();else{const n=parseFloat(t.value.replace(/[^\d.]/g,''));if(d.k){a[d.n][2]={...a[d.n][2]};if(n>0)a[d.n][2][d.k]=n;else delete a[d.n][2][d.k]}else a[d.n][1]=n>0?n:null}}
if(d.out!=null)D.out=t.checked?[...D.out,id]:D.out.filter(x=>x!=id)});
$('#q').oninput=draw;$('#sort').onchange=()=>flow(draw);$('#bud').oninput=e=>{cap=+e.target.value>=1500?0:+e.target.value;draw()};
$('#see').onclick=e=>{e.preventDefault();$('#products').scrollIntoView({behavior:calm?'auto':'smooth'})};
$('#pd').onclick=e=>{if(e.target==$('#pd'))$('#pd').close()};$('#pd').onclose=()=>cur=null;
let sx=null;$('#shots').onpointerdown=e=>{sx=e.clientX};addEventListener('pointerup',e=>{if(sx!=null){const g=e.clientX-sx;sx=null;if(Math.abs(g)>36)step(g>0?1:-1)}});addEventListener('pointercancel',()=>sx=null);
paint();setPlay(!calm);$('#open').onclick=()=>$('#dlg').showModal();$('#close').onclick=()=>$('#dlg').close();$('#form').oninput=()=>{$('#bk').hidden=$('#payby').value!='حوالة مصرفية';upd()};$('#form').onsubmit=e=>e.preventDefault();$('#send').addEventListener('click',()=>window.tally?.('whatsapp'));$('#cpo').onclick=e=>copy(e.target,text());
const go=()=>{const h=location.hash.slice(1);if(CATS.some(c=>c[0]==h)){cat=h;draw();$('#products').scrollIntoView()}else if(byId[h]&&shown(byId[h])){cat='all';cond='';$('#q').value='';draw();const e=document.getElementById(h);e.classList.add('hit');e.scrollIntoView({block:'center'});openP(h)}};
draw();upd();addEventListener('hashchange',go);go();
// لوحة المالك: تظهر فقط لصاحب الصفحة على claude.ai
const doc=()=>`<!DOCTYPE html>\n<html lang="ar" dir="rtl">\n<head>${SHELL_HEAD.replace(/<script[\s\S]*?<\/script>/gi,'')}</head>\n<body>\n<div id="app"><p style="padding:24px">ميقا موبايل: آيفون وسامسونج وآيباد.</p></div>\n<script type="application/json" id="data">${JSON.stringify(D).replace(/</g,'\\u003c')}<\/script>\n<script src="catalog.js"><\/script>\n<script src="app.js"><\/script>\n</body>\n</html>\n`;
$('#edit').onclick=()=>{admin=!admin;$('#save').hidden=$('#rt').hidden=!admin;$('#rate').value=rate();$('#rate2').value=rate('infinix');$('#edit').textContent=admin?'إنهاء التعديل':'تعديل الأسعار';draw()};
$('#rate').oninput=$('#rate2').oninput=e=>{const n=parseFloat(e.target.value.replace(/[^\d.]/g,''));if(n>0){D[e.target.id=='rate'?'rate':'rateInfinix']=n;draw();upd();paint()}};
$('#save').onclick=async()=>{$('#msg').textContent='جاري الحفظ';try{const a=await window.claude.use('artifact');await a.publish(doc());$('#msg').textContent='تم الحفظ'}catch{$('#msg').textContent='ما تمش الحفظ، جرب مرة ثانية'}};
window.claude?.use?.('user').then(u=>u?.isOwner()).then(o=>{if(o)$('#adm').hidden=false}).catch(()=>{});
}
