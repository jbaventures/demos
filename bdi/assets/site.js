const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const RM=matchMedia("(prefers-reduced-motion:reduce)"),mq=matchMedia("(max-width:800px)"),li={sq:0,mk:1,en:2};
let L="sq",cur=2;const nm=b=>b[li[L]];
/* language */
function lang(l){L=l;const t=T[l],fb=$("#fb")?.value;document.documentElement.lang=l;$$("[data-t]").forEach(e=>e.textContent=t[e.dataset.t]+("dot"in e.dataset?".":""));$$(".lang button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.l==l));
try{localStorage.setItem("bdi-lang",l)}catch(e){}
const o=B.map((b,i)=>[nm(b),i]).sort((a,b)=>a[0].localeCompare(b[0],l)).map(x=>`<option value="${x[1]}">${x[0]}</option>`).join("");$$(".bs").forEach(s=>{s.innerHTML=o;s.value=cur});if($("#fb")){$("#fb").innerHTML=`<option value="">${t.choose}</option>`+o;$("#fb").value=fb}$$(".err").forEach(e=>{if(e.textContent)e.textContent=t[e.id]});if($("#ok"))$("#ok").textContent="";window.onlang&&onlang();document.dispatchEvent(new Event("lang"))}
$$(".lang button").forEach(b=>b.onclick=()=>lang(b.dataset.l));
/* menu */
$("#mo").onclick=()=>$("#dl").showModal();$("#mc").onclick=()=>$("#dl").close();
/* form: nothing is sent or stored */
const V={fn:["e1",v=>v.value.trim().length>2],ft:["e2",v=>v.value.replace(/\D/g,"").length>=8],fb:["e3",v=>v.value!==""],fc:["e4",v=>v.checked]};
function check(id){const[e,f]=V[id],el=$("#"+id),g=f(el);el.setAttribute("aria-invalid",!g);$("#"+e).textContent=g?"":T[L][e];return g}
if($("#f")){Object.keys(V).forEach(id=>$("#"+id).addEventListener("change",()=>{$("#ok").textContent="";check(id)}));
$("#f").onsubmit=e=>{e.preventDefault();const b=Object.keys(V).filter(i=>!check(i));$("#ok").textContent=b.length?"":T[L].ok;b.length&&$("#"+b[0]).focus()};}
/* concept strip stays visible */
function SH(){return $(".demo").offsetHeight}
{const s=()=>document.documentElement.style.setProperty("--sh",SH()+"px");s();addEventListener("resize",s);document.addEventListener("lang",s)}
/* lists */
{let f="";const ls=$("#ls"),q=$("#q"),no=$("#no"),n=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const run=()=>{let c=0;[...ls.children].forEach(e=>{const h=(f&&e.dataset.k!=f)||(q.value&&!n(e.textContent).includes(n(q.value.trim())));e.hidden=h;c+=!h});no.hidden=c>0};
if(ls&&q){q.oninput=run;$$(".fl button").forEach(b=>b.onclick=()=>{f=b.dataset.f;$$(".fl button").forEach(x=>x.setAttribute("aria-pressed",x==b));run()})}}
/* branch links between pages */
if($("#ts"))$("#ts").onchange=e=>{cur=+e.target.value;$("#tg").href="dega-ime.html#"+cur};
{const s=()=>$("#hd").classList.toggle("solid",!$("#story")||$("#story").getBoundingClientRect().bottom<SH()+80);addEventListener("scroll",s,{passive:true});s()}
let l0="sq";try{l0=localStorage.getItem("bdi-lang")||"sq"}catch(e){}
{const h=location.hash.slice(1);if(/^\d+$/.test(h)&&B[h])cur=+h}
/* keep long words inside the page in every language */
function fit(){$$(".ph h1,.s>h2,.tz h2,.jg h1,.jg h2,.dg h1,.mun h2,.ldr h3").forEach(e=>{e.style.fontSize="";let z=parseFloat(getComputedStyle(e).fontSize),n=0;while(e.scrollWidth>e.clientWidth+1&&n++<30)e.style.fontSize=(z*=.95)+"px"})}
document.addEventListener("lang",fit);addEventListener("resize",fit);if(document.fonts){document.fonts.ready.then(fit);document.fonts.addEventListener("loadingdone",fit)}
lang(T[l0]?l0:"sq");
