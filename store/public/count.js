// عدّاد المتجر: زيارة، فتح جهاز، إضافة للسلة، ضغطة واتساب. بلا أسماء ولا أرقام زبائن.
window.tally=(kind,item='')=>{
try{if(localStorage.getItem('mega-nocount'))return}catch{}
const body=JSON.stringify({kind,item});
if(!navigator.sendBeacon?.('/api/hit',body))fetch('/api/hit',{method:'POST',body,keepalive:true}).catch(()=>{})};
// الزيارة تنحسب مرة وحدة لكل جلسة، ولو الزبون حدّث الصفحة ما تنعادش
{let seen=false;try{seen=sessionStorage.getItem('mega-visit');sessionStorage.setItem('mega-visit','1')}catch{}if(!seen)tally('visit')}
