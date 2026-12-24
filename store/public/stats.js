{
const $=s=>document.querySelector(s),num=n=>n.toLocaleString('en-US');
const names=Object.fromEntries(CATALOG.map(p=>[p.id,p.name]));
const KEY='mega-stats',SKIP='mega-nocount';
let days=30;
const pass=()=>localStorage.getItem(KEY)||'';
const date=d=>{const [,m,x]=d.split('-');return `${+x}/${+m}`};
const cell=(tag,...kids)=>{const e=document.createElement(tag);e.append(...kids);return e};

const ask=text=>{$('#main').hidden=true;$('#login').hidden=false;$('#msg').textContent=text;$('#pw').focus()};
const load=async()=>{
if(!pass())return ask('');
$('#msg').textContent='جاري التحميل';
let r;try{r=await fetch('/api/stats?days='+days,{headers:{Authorization:'Bearer '+encodeURIComponent(pass())}})}catch{$('#msg').textContent='ما فيش اتصال، جرب مرة ثانية.';return}
if(r.status==401){localStorage.removeItem(KEY);return ask('كلمة السر غلط.')}
if(r.status==429){$('#msg').textContent='محاولات هلبا. استنى دقيقة وجرب.';return}
if(!r.ok){$('#msg').textContent='صار خطأ، جرب مرة ثانية.';return}
$('#msg').textContent='';$('#login').hidden=true;$('#main').hidden=false;show(await r.json())};

const show=({days:list,devices})=>{
document.querySelectorAll('[data-days]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.days==days));
const sum=k=>list.reduce((a,d)=>a+d[k],0),today=list.at(-1);
$('#tiles').replaceChildren(...[['زيارات اليوم',today.visit],['واتساب اليوم',today.whatsapp],[`زيارات ${days} يوم`,sum('visit')],[`واتساب ${days} يوم`,sum('whatsapp')]].map(([t,n])=>cell('div',cell('b',num(n)),cell('span',t))));
chart('#c-visit',list,'visit','زيارة');chart('#c-whatsapp',list,'whatsapp','ضغطة');
const top=devices.filter(d=>names[d.id]&&d.views).slice(0,10),max=top[0]?.views;
$('#devices').replaceChildren(...top.map(d=>{const i=cell('i'),bar=cell('div',i,cell('b',num(d.views)));bar.className='bar';i.style.width=d.views/max*85+'%';
const s=cell('small',d.carts?`انضاف للسلة ${num(d.carts)}`:'');return cell('li',cell('div',cell('bdi',names[d.id]),' ',s),bar)}));
if(!top.length)$('#devices').replaceChildren(none());
$('#rows').replaceChildren(...[...list].reverse().map(d=>cell('tr',...[date(d.day),d.visit,d.visitors,d.device,d.cart,d.whatsapp].map(v=>cell('td',typeof v=='number'?num(v):v)))))};
const none=()=>{const p=cell('li','ما فيش بيانات في هالفترة.');p.className='empty';return p};

// سقف المحور رقم زوجي مدوّر، باش النص يطلع رقم صحيح
const ceil=n=>{if(n<=2)return 2;const p=10**Math.floor(Math.log10(n));return [1,2,4,6,8,10].map(k=>k*p).find(v=>v>=n&&v%2==0)};
const chart=(at,list,key,unit)=>{
const top=ceil(Math.max(...list.map(d=>d[key]))),y=cell('div',...[top,top/2,0].map(n=>cell('span',num(n)))),cols=cell('div'),x=cell('div',...[list[0],list[Math.floor(list.length/2)],list.at(-1)].map(d=>cell('span',date(d.day))));
y.className='y';cols.className='cols';x.className='x';
cols.append(...list.map(d=>{const i=cell('i'),b=cell('button',i),t=`${date(d.day)}: ${num(d[key])} ${unit}`;i.style.height=d[key]/top*100+'%';b.type='button';b.setAttribute('aria-label',t);
b.onpointerenter=b.onfocus=()=>tip(b,t);b.onpointerleave=b.onblur=()=>$('#tip').hidden=true;return b}));
const plot=cell('div',y,cols,x);plot.className='plot';$(at).replaceChildren(plot)};
const tip=(b,t)=>{const e=$('#tip'),r=b.querySelector('i').getBoundingClientRect();e.textContent=t;e.hidden=false;
e.style.left=Math.max(4,Math.min(innerWidth-e.offsetWidth-4,r.left+r.width/2-e.offsetWidth/2))+'px';e.style.top=Math.max(4,r.top-e.offsetHeight-6)+'px'};

$('#login').onsubmit=e=>{e.preventDefault();localStorage.setItem(KEY,$('#pw').value);$('#pw').value='';load()};
$('.range').onclick=e=>{const d=e.target.dataset.days;if(d){days=+d;load()}};
$('#out').onclick=()=>{localStorage.removeItem(KEY);ask('')};
$('#mine').checked=!!localStorage.getItem(SKIP);
$('#mine').onchange=e=>e.target.checked?localStorage.setItem(SKIP,'1'):localStorage.removeItem(SKIP);
load();
}
