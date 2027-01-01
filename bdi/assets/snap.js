/* One small scroll moves one section. Sections taller than the screen scroll normally until their edge. */
(()=>{
const secs=()=>[...document.querySelectorAll(".home .s,.home footer")],wide=matchMedia("(min-width:801px)"),still=matchMedia("(prefers-reduced-motion:reduce)");
const maxY=()=>document.documentElement.scrollHeight-innerHeight,topOf=e=>e.getBoundingClientRect().top+scrollY-SH();
let busy=false,id=0,lastT=0,lastD=0,peak=0,endT=0;
/* stops: [top, furthest scroll inside the section] */
function stops(){const s=document.querySelector("#story"),t=topOf(s),len=s.offsetHeight-document.querySelector("#stage").offsetHeight,o=[0,1,2,3].map(k=>{const y=k?t+len*k/3:0;return[y,y]}),v=innerHeight-SH();
secs().forEach((e,i)=>{const a=Math.min(topOf(e),maxY());o.push([a,Math.max(a,Math.min(topOf(e)+e.offsetHeight-v,maxY()))])});return o}
function go(y){cancelAnimationFrame(id);y=Math.round(Math.max(0,Math.min(y,maxY())));if(still.matches){scrollTo(0,y);return}
const a=scrollY,d=y-a,T=Math.min(1100,720+Math.abs(d)*.25),t0=performance.now();busy=true;
const f=n=>{const p=Math.min(1,(n-t0)/T),e=p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;scrollTo(0,a+d*e);if(p<1)id=requestAnimationFrame(f);else{busy=false;endT=performance.now()}};id=requestAnimationFrame(f)}
/* returns the next stop, or null to let the page scroll by itself */
function next(dir){const P=stops(),y=scrollY,E=3;let i=0;P.forEach((p,k)=>{if(p[0]<=y+E)i=k});
const [a,b]=P[i],small=b-a<(innerHeight-SH())*.8;
if(dir>0){if(y<b-E&&b-a>24)return small?b:null;const n=P.slice(i+1).find(p=>p[0]>y+E);return n?n[0]:null}
if(y>b+E)return b-a>24?b:a;if(y>a+E)return small?a:null;return i?(P[i-1][1]-P[i-1][0]>24?P[i-1][1]:P[i-1][0]):null}
addEventListener("wheel",e=>{if(e.ctrlKey||document.querySelector("dialog[open]")||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
if(!wide.matches&&scrollY>stops()[4][0]+3)return;
const now=e.timeStamp,d=Math.abs(e.deltaY),gap=now-lastT;lastT=now;
if(busy||now<endT+60){e.preventDefault();peak=d;lastD=d;return}
/* the tail of the last swipe must not trigger another step */
const fresh=gap>160||d>Math.max(peak*1.6,lastD*1.5)+6;lastD=d;
if(d<1){return}
const y=next(Math.sign(e.deltaY));
if(y===null){peak=0;return}
e.preventDefault();if(fresh){peak=d;go(y)}else peak=Math.min(peak,d)},{passive:false});
/* touch: one swipe per chapter in the opening, normal scrolling after it */
let ty=0,on=false,done=false;
addEventListener("touchstart",e=>{ty=e.touches[0].clientY;on=e.touches.length==1&&!document.querySelector("dialog[open]");done=false},{passive:true});
addEventListener("touchmove",e=>{if(!on||e.touches.length>1)return;const d=ty-e.touches[0].clientY,n=stops()[4][0],y=scrollY;
if(busy||done){if(e.cancelable)e.preventDefault();return}
if(!(y<n-3||(y<=n+3&&d<0))||(y<3&&d<0))return;
if(e.cancelable)e.preventDefault();if(Math.abs(d)>12){const k=next(Math.sign(d));if(k!==null){done=true;go(k)}}},{passive:false});
addEventListener("keydown",e=>{if(e.altKey||e.ctrlKey||e.metaKey||document.querySelector("dialog[open]")||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
const k=e.key,act=/^(A|BUTTON)$/.test(e.target.tagName);let d=k=="ArrowDown"||k=="PageDown"||(k==" "&&!e.shiftKey&&!act)?1:k=="ArrowUp"||k=="PageUp"||(k==" "&&e.shiftKey&&!act)?-1:0;
if(!d)return;if(busy){e.preventDefault();return}const y=next(d);if(y!==null){e.preventDefault();go(y)}});
document.addEventListener("click",e=>{const a=e.target.closest('.home a[href="#news"]');if(a){e.preventDefault();go(stops()[4][0])}});
})();
