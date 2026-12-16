const $ = selector => document.querySelector(selector);
const menu = $('#menu');
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  $('#nav-links').classList.toggle('open', open);
}
menu.onclick = () => setMenu(menu.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', e => { if (!menu.contains(e.target)) setMenu(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false); menu.focus();
  }
});

// Count a deployed browser-tab session once across the portfolio and blog.
// The initial number in the HTML is a dated, read-only snapshot.
const offlineRoute = url => window.IS_PREVIEW && url.startsWith('/blog/') ? '#'+url : url;
(async function visits(){
  if(window.IS_PREVIEW || !['adityamitra.vercel.app','portfolio-website-umber-six-92.vercel.app'].includes(location.hostname))return;
  const el=$('#visitor-count');
  const paint=(value,note)=>{
    el.querySelector('b').textContent=value.toLocaleString('en-US');
    el.querySelector('small').textContent=note;
  };
  let counted=true;
  try {
    counted=!!sessionStorage.getItem('counted');
    const earlier=Number(localStorage.getItem('previous-visits'));
    if (Number.isSafeInteger(earlier)&&earlier>=1672)paint(earlier,'Cached');
    if (!counted) sessionStorage.setItem('counted','1');
  } catch { counted=true; }
  try {
    const endpoint='https://abacus.jasoncameron.dev/'+(counted?'get':'hit')+'/adityamitra-vercel-app/visits';
    const res=await fetch(endpoint,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6000)});
    if(!res.ok)return;
    const {value}=await res.json();
    if (!Number.isSafeInteger(value)||value<0)return;
    paint(value,'');
    localStorage.setItem('previous-visits',String(value));
  } catch { /* Keep the dated or cached count. */ }
})();

const bar=$('#progress-bar');
function progress(){
  if(!bar)return;
  const length=document.documentElement.scrollHeight-innerHeight;
  bar.style.transform='scaleX('+(length>0?Math.min(scrollY/length,1):0)+')';
}
addEventListener('scroll',progress,{passive:true});
progress();
