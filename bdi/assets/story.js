/* story */
const story=$("#story"),stage=$("#stage"),pans=$$(".pan"),cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
let tgt=0,pr=0,vis=true,mx=.72,my=.3,lx=.72,ly=.3,W=0,H=0,D=1,raf=0;
const c2=$("#st"),g=c2.getContext("2d"),cg=$("#gl"),gl=cg.getContext("webgl",{antialias:false,alpha:false});let U=null;
if(gl){const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},p=gl.createProgram();
gl.attachShader(p,sh(gl.VERTEX_SHADER,"attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"));
gl.attachShader(p,sh(gl.FRAGMENT_SHADER,`precision highp float;uniform vec2 r,m;uniform float t,k;
float f(vec2 p){p+=.16*vec2(sin(p.y*2.1+t*.5),sin(p.x*1.7-t*.4));float a=sin(p.x*3.1+p.y*1.5-t*.75)*.5;a+=sin(p.x*5.7-p.y*2.6-t*1.1+1.7*sin(p.y*1.9))*.24;a+=sin(p.x*9.5+p.y*5.2-t*1.5+sin(p.x*3.))*.085;return a*k;}
void main(){vec2 u=gl_FragCoord.xy/r,p=vec2(u.x*r.x/r.y,u.y)*1.5;float e=.004,h=f(p);vec3 n=normalize(vec3(h-f(p+vec2(e,0.)),h-f(p+vec2(0.,e)),e*3.2));
vec3 l=normalize(vec3((m.x-u.x)*1.4,(1.-m.y-u.y)*1.2,.75));float d=max(dot(n,l),0.);float s=pow(max(dot(n,normalize(l+vec3(0.,0.,1.))),0.),26.);float rim=pow(1.-n.z,2.);
vec3 c=mix(vec3(.022,.04,.17),vec3(.115,.19,.60),d);c+=vec3(.13,.17,.34)*s+vec3(.03,.05,.16)*rim;
float left=smoothstep(.0,.75,u.x);c*=mix(.62,1.05,left);c*=1.-.35*length(u-vec2(.6,.5));
float q=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);c+=(q-.5)*.014;gl_FragColor=vec4(c,1.);}`));
gl.linkProgram(p);if(gl.getProgramParameter(p,gl.LINK_STATUS)){gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.bindAttribLocation(p,0,"a");gl.vertexAttribPointer(gl.getAttribLocation(p,"a"),2,gl.FLOAT,false,0,0);U={};for(const k of["r","m","t","k"])U[k]=gl.getUniformLocation(p,k)}}
if(!U)cg.remove();
let F=[];
function forms(){const mob=W<=800,N=23,D0=(cx,cy,S,z)=>[...Array(N)].map((_,i)=>[cx,cy,z,-Math.PI/2+i/N*Math.PI*2,S*.45]),
net=(cx,cy,S)=>B.map(q=>[cx+(q[4]-47)/100*S*1.15,cy+(q[5]-52)/100*S*1.12,S*.03]),
hemi=(cx,base,S,k)=>{const c=[];[[5,.2],[8,.34],[10,.48]].forEach(([n,rr])=>{for(let j=0;j<n;j++){const an=Math.PI+j/(n-1)*Math.PI;c.push([cx+Math.cos(an)*S*rr*k,base+Math.sin(an)*S*rr*k,S*.034])}});return c};
if(mob){/* phones: every shape is fitted to the free space above the words, as measured */
const top=k=>pans[k].querySelector("h1,h2").offsetTop,T=92,cx=W/2,rib=$(".ribbon").offsetHeight;
const Bt=H-rib-50,cy=(T+Bt)/2,ry=(Bt-T)/2,rx=Math.min(W*.43,230),s=cl((cy-(top(0)-20))/ry,.12,.96),tight=top(0)-T<30,a0=tight?-Math.PI*.36:-(Math.PI-Math.asin(s)),a1=Math.PI*.29,zk=Math.min(1.28,ry/170)*(tight?.72:1);
const a=[...Array(N)].map((_,i)=>{const u=i/(N-1),an=a0+(a1-a0)*u;return[cx+Math.cos(an)*rx,cy+Math.sin(an)*ry,(6.5+7*u)*zk]});
const band=k=>{const b=top(k)-18;return[(84+b)/2,Math.max(56,b-84),b]},b1=band(1),b2=band(2),b3=band(3);
const S1=Math.min(W*.82,b1[1]/1.1),S2=Math.min(W*.86,b2[1]/.56),S3=Math.min(W*.8,b3[1]/.99);
F=[a,net(cx,b1[0],S1).map(p=>[p[0],p[1],Math.max(6,p[2])]),hemi(cx,Math.min(b2[2]-8,b2[0]+S2*.25),S2,1),D0(cx,b3[0],S3,Math.max(6,S3*.036))];return}
const cx=W*.73,cy=H*.5,S=Math.min(W*.38,H*.58),hx=W*.705,hy=H*(H<700?.5:.492),hr=Math.min(W*.235,H<700?H*.32:H*.358);
const a=[...Array(N)].map((_,i)=>{const u=i/(N-1),an=-Math.PI*.94+u*Math.PI*1.26;return[hx+Math.cos(an)*hr*(1+.1*u),hy+Math.sin(an)*hr*(1+.1*u),Math.min(W*.0085,H*.0165)+Math.min(W*.0125,H*.024)*u]});
F=[a,net(cx,cy,S),hemi(W*.785,cy+S*.2,S,.84),D0(cx,cy,S,S*.036)]}
function size(){W=stage.clientWidth;H=stage.clientHeight;D=Math.min(devicePixelRatio||1,2);c2.width=W*D;c2.height=H*D;if(U){const q=Math.min(D,1.25);cg.width=W*q;cg.height=H*q;gl.viewport(0,0,cg.width,cg.height)}forms()}
function facet(x,y,r,yaw,rot,la){const c=Math.cos(yaw),v=[];for(let k=0;k<10;k++){const q=rot-Math.PI/2+k*Math.PI/5,R=k%2?r*.42:r;v.push([x+Math.cos(q)*R*c,y+Math.sin(q)*R])}
for(let k=0;k<10;k++){const p=v[k],n=v[(k+1)%10];let nx=n[1]-p[1],ny=p[0]-n[0];const m=Math.hypot(nx,ny)||1,s=cl(.5+.5*(nx/m*Math.cos(la)+ny/m*Math.sin(la)));const mix=(a,b,w)=>Math.round(a+(b-a)*w),C=s<.55?[mix(150,244,s/.55),mix(104,196,s/.55),mix(14,48,s/.55)]:[mix(244,255,(s-.55)/.45),mix(196,240,(s-.55)/.45),mix(48,176,(s-.55)/.45)];g.fillStyle=g.strokeStyle=`rgb(${C})`;g.lineWidth=.6;g.beginPath();g.moveTo(x,y);g.lineTo(p[0],p[1]);g.lineTo(n[0],n[1]);g.closePath();g.fill();g.stroke()}}
function at(f,i,t){const q=F[f][i];if(f==3){const a=q[3]+t*.06;return[q[0]+Math.cos(a)*q[4],q[1]+Math.sin(a)*q[4],q[2]]}if(f==0){const w=RM.matches?0:1;return[q[0]+Math.sin(t*.75+q[1]*.01)*5*w,q[1]+Math.sin(t*.9+q[0]*.008)*8*w,q[2]]}return q}
function frame(ms){raf=0;const t=RM.matches?4:ms/1000;pr=RM.matches?Math.round(tgt):pr+(tgt-pr)*.13;lx+=(mx-lx)*.05;ly+=(my-ly)*.05;
if(U){gl.uniform2f(U.r,cg.width,cg.height);gl.uniform2f(U.m,lx,ly);gl.uniform1f(U.t,t);gl.uniform1f(U.k,1-.62*ss(.1,1.1,pr));gl.drawArrays(gl.TRIANGLES,0,3)}
g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);const i0=Math.min(2,Math.floor(pr)),fr=pr-i0,la=Math.atan2(ly-.5,lx-.5)+Math.PI*0-.9;const P=[];
for(let i=0;i<23;i++){const w=ss(.18+i*.012,.62+i*.012,fr),a=at(i0,i,t),b=at(i0+1,i,t),z=Math.sin(w*Math.PI);P.push([a[0]+(b[0]-a[0])*w+z*(i%2?1:-1)*W*.02,a[1]+(b[1]-a[1])*w-z*H*.05,(a[2]+(b[2]-a[2])*w)*(1+z*.5),w*Math.PI*2+(RM.matches?0:Math.sin(t*.7+i)*.28)])}
const la1=ss(.8,1,pr)*(1-ss(1.08,1.3,pr));if(la1>.01){g.globalAlpha=la1;g.strokeStyle="#fff";g.lineWidth=Math.max(2,W*.0026);g.lineJoin="round";for(let k=0;k<4;k++){g.beginPath();let s=0;B.forEach((b,i)=>{if(b[6]==k){s++?g.lineTo(P[i][0],P[i][1]):g.moveTo(P[i][0],P[i][1])}});g.stroke()}g.globalAlpha=1}
g.shadowColor="rgba(3,7,35,.55)";g.shadowBlur=0;P.forEach(p=>{g.fillStyle="rgba(3,7,35,.38)";g.beginPath();g.ellipse(p[0]+p[2]*.28,p[1]+p[2]*.4,p[2]*.72,p[2]*.66,0,0,7);g.filter="none";g.globalAlpha=.55;g.fill();g.globalAlpha=1;facet(p[0],p[1],p[2],p[3],0,la)});
pans.forEach((e,j)=>{const o=1-ss(.2,.42,Math.abs(pr-j));e.style.opacity=o;e.style.visibility=o<.02?"hidden":"visible";e.style.transform=RM.matches?"none":`translateY(${(j-pr)*46}px)`});
if(vis&&(!RM.matches||Math.abs(tgt-pr)>.01))raf=requestAnimationFrame(frame)}
const kick=()=>{if(!raf&&vis)raf=requestAnimationFrame(frame)};
function onS(){const r=story.getBoundingClientRect(),on=true;if(r.height)tgt=cl((SH()-r.top)/(r.height-stage.clientHeight))*3;kick()}
addEventListener("scroll",onS,{passive:true});addEventListener("pointermove",e=>{if(e.pointerType=="mouse"){mx=e.clientX/innerWidth;my=e.clientY/innerHeight}},{passive:true});
new ResizeObserver(()=>{if(stage.clientWidth){size();kick()}}).observe(stage);new IntersectionObserver(e=>{vis=e[0].isIntersecting;kick()}).observe(stage);
size();onS();
const refit=()=>{if(stage.clientWidth){size();kick()}};document.addEventListener("lang",refit);if(document.fonts){document.fonts.ready.then(refit);document.fonts.addEventListener("loadingdone",refit)}
