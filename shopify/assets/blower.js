/* Animated 3D blower: assembles, comes apart and rebuilds in a loop. Needs three.js r128 (blower-three.min.js). */
(()=>{
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,T=window.THREE;
const rnd=n=>(Math.sin(n*91.7)*43758.5)%1;
const init=root=>{
if(root.dataset.ready)return;root.dataset.ready=1;
const $=i=>root.querySelector('[data-el='+i+']');
if(!T){root.classList.add('no3d');return}
let R;try{R=new T.WebGLRenderer({canvas:$('c'),alpha:true,antialias:true})}catch(e){root.classList.add('no3d');return}
R.outputEncoding=T.sRGBEncoding;
const S=new T.Scene(),cam=new T.PerspectiveCamera(28,1,.1,60),G=new T.Group(),M=new T.Group();
S.add(G);G.add(M);
{const E=new T.Scene();E.background=new T.Color(0x08080a);const p=(w,h,x,y,z,c,i)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);E.add(m)};
p(1.6,9,-6,1,5,0xffffff,3);p(1.2,9,6,1,4,0xffffff,3);p(8,1.6,0,7,2,0xffffff,3);p(3,6,0,0,-8,0xff3f7f,.5);
const P=new T.PMREMGenerator(R);S.environment=P.fromScene(E,.03).texture;P.dispose()}
S.add(new T.HemisphereLight(0xffffff,0x30303a,.35));
const L=(c,i,x,y,z)=>{const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);S.add(l)};
L(0xffffff,1.25,-3,6,6);L(0xffffff,.9,6,2,3);L(0xff6fa0,.7,-5,1,-4);
const mat=(c,r=.46,m=.35)=>new T.MeshStandardMaterial({color:new T.Color(c).convertSRGBToLinear(),roughness:r,metalness:m,flatShading:true});
const glass=(c,o,ro=.16)=>new T.MeshPhysicalMaterial({color:new T.Color(c).convertSRGBToLinear(),roughness:ro,metalness:.15,clearcoat:.6,clearcoatRoughness:.12,envMapIntensity:.55,transparent:true,opacity:o,flatShading:true});
const body=glass(0x050506,.9),clear=glass(0x050506,.66,.1),deep=mat(0x1b1c1f,.6),edge=glass(0x222126,.93),glow=mat(0x8b9096,.35);
const tex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;return t};
const parts=[];
const part=(pos,off,rot,...ms)=>{const g=new T.Group();ms.forEach(m=>g.add(m));g.position.set(...pos);M.add(g);parts.push({g,p:new T.Vector3(...pos),o:off,r:rot})};
const mesh=(geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);return o};
const oct=(a,b,len)=>new T.CylinderGeometry(a,b,len,8).rotateY(Math.PI/8).rotateZ(Math.PI/2);
const cham=(w,d,h,c=.16)=>{const s=new T.Shape(),x=w/2,z=d/2;s.moveTo(-x+c,-z);[[x-c,-z],[x,-z+c],[x,z-c],[x-c,z],[-x+c,z],[-x,z-c],[-x,-z+c]].forEach(q=>s.lineTo(...q));s.closePath();return new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:1}).translate(0,0,-h/2).rotateX(Math.PI/2)};
const box=(w,h,d)=>new T.BoxGeometry(w,h,d);
const face=(r,m)=>new T.Mesh(new T.CircleGeometry(r,8).rotateZ(Math.PI/8),m);

const lin=c=>new T.Color(c).convertSRGBToLinear();
const brush=(x,w,h,c,v)=>{x.fillStyle=c;x.fillRect(0,0,w,h);for(let i=0;i<1500;i++){x.fillStyle=i%2?'rgba(255,255,255,.05)':'rgba(0,0,0,.12)';const n=Math.abs(rnd(i))*60+10;v?x.fillRect(Math.abs(rnd(i+7))*w,Math.abs(rnd(i+3))*h,1.5,n):x.fillRect(Math.abs(rnd(i+7))*w,Math.abs(rnd(i+3))*h,n,1.5)}};
const lines=(x,a,c='#0c0d0e',w=5)=>{x.strokeStyle=c;x.lineWidth=w;a.forEach(q=>{x.beginPath();q.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.stroke()})};
const skin=(w,h,t)=>new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshPhysicalMaterial({map:t,color:0x5c5c60,roughness:.25,metalness:.2,clearcoat:.5,clearcoatRoughness:.15,envMapIntensity:.5,transparent:true,opacity:.9}));
const orange=new T.MeshStandardMaterial({color:lin(0xd9700a),roughness:.5});
const silver=new T.MeshStandardMaterial({color:lin(0x7f8286),roughness:.35,metalness:.35});
const spin=new T.Group();
const hole=face(.3,new T.MeshBasicMaterial({color:0x050505}));hole.rotation.y=-Math.PI/2;hole.position.x=-.45;
const lip=new T.Mesh(new T.TorusGeometry(.325,.035,8,32),edge);lip.rotation.y=Math.PI/2;lip.position.x=-.45;
part([-1.13,0,0],[-1.75,.3,.5],[1.3,.25,.2],mesh(oct(.36,.72,.88),clear),hole,lip);
const cone=new T.Mesh(new T.CylinderGeometry(.03,.4,.75,32).rotateZ(Math.PI/2),silver);
const flange=new T.Mesh(new T.CylinderGeometry(.5,.5,.06,32).rotateZ(Math.PI/2),silver);flange.position.x=.38;
part([-1.09,0,0],[-.8,.12,.25],[.9,.1,0],cone,flange);
const ft=tex(512,512,x=>{x.fillStyle='#3a3c40';x.fillRect(0,0,512,512);x.translate(256,256);x.fillStyle='#060606';for(let i=0;i<11;i++){x.save();x.rotate(i*Math.PI*2/11);x.beginPath();x.moveTo(-16,-78);x.lineTo(-44,-184);x.quadraticCurveTo(0,-204,44,-184);x.lineTo(16,-78);x.fill();x.restore()}x.beginPath();x.arc(0,0,26,0,7);x.fill()});
const fan=new T.Mesh(new T.CircleGeometry(.64,8).rotateZ(Math.PI/8),new T.MeshStandardMaterial({map:ft,roughness:.55,metalness:.3}));fan.rotation.y=-Math.PI/2;fan.position.x=-.052;
part([-.66,0,0],[-.35,1.05,.1],[-.5,.15,.1],mesh(oct(.72,.72,.09),edge),fan);
const bt=tex(512,200,x=>{brush(x,512,200,'#3c3e42');lines(x,[[[14,14],[498,14],[498,186],[14,186],[14,14]],[[60,170],[130,40],[200,170],[60,170]],[[170,40],[300,40],[235,160],[170,40]],[[320,40],[450,40],[385,160],[320,40]]])});
const bz=skin(1.36,.5,bt);bz.position.z=.668;const bk=skin(1.36,.5,bt);bk.position.z=-.668;bk.rotation.y=Math.PI;
part([.12,0,0],[.15,.7,0],[.2,0,-.1],mesh(oct(.72,.72,1.46),body),bz,bk);
const rb=face(.5,new T.MeshStandardMaterial({color:lin(0x0c0c0d),roughness:.8}));rb.rotation.y=Math.PI/2;rb.position.x=.132;
part([.97,0,0],[1.35,.45,.2],[-1.2,.4,0],mesh(oct(.72,.56,.26),edge),rb);
const HT=3.75,sd=tex(320,1100,x=>{brush(x,320,1100,'#3f4145',1);x.fillStyle='#060606';x.fillRect(90,52,130,22);lines(x,[[[12,12],[44,12],[44,110],[14,140],[14,1086],[306,1086],[306,12],[250,12]],[[20,400],[280,110]],[[20,450],[290,160]],[[20,450],[290,560]],[[20,800],[290,620]],[[20,800],[290,1000]],[[20,880],[230,1040]]])});
const fr=tex(200,1100,x=>{brush(x,200,1100,'#8d8f93');for(let i=1;i<11;i++)lines(x,[[[0,i*100],[200,i*100]]],'#4b4d51',5)});
const s1=skin(.78,HT-.06,sd);s1.position.z=.425;const s2=skin(.78,HT-.06,sd);s2.position.z=-.425;s2.rotation.y=Math.PI;
const s3=skin(.5,HT-.06,fr);s3.position.x=-.575;s3.rotation.y=-Math.PI/2;
const hd=[mesh(cham(1.1,.8,HT),body),s1,s2,s3];
for(let i=0;i<3;i++){const v=mesh(box(.03,.05,.17),deep,-.49,HT/2-.42-i*.12,.34);v.rotation.set(0,Math.PI/4,.35);hd.push(v)}
part([.16,-.66-HT/2,0],[.1,-.55,0],[0,.3,.05],...hd);
part([-.43,-1.22,0],[-.95,-.1,.9],[.6,.8,.4],mesh(box(.07,.26,.26),orange));
M.position.set(.1,1.85,0);

const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sm=(x,a,b)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},out=x=>1-(1-x)**4;
let W=0,H=0,kx=1,phone=false;
const pose=(e,t=1)=>parts.forEach((q,i)=>{
 const d=t<1?1-out(cl((t*1.5)-i*.04)):0,a=Math.max(e,d*1.5),f=t<1?1+d*1.6:1;
 q.g.position.set(q.p.x+q.o[0]*a*kx*f,q.p.y+q.o[1]*a*f*(phone?1.1:1),q.p.z+q.o[2]*a*.8);
 q.g.rotation.set(q.r[0]*a,q.r[1]*a,q.r[2]*a)});
const view=(w,h)=>{const a=w/h,t=Math.tan(14*Math.PI/180);cam.aspect=a;cam.position.set(0,.25,Math.max(7.2/2/t,4.1/2/(t*a)));cam.lookAt(0,0,0);cam.updateProjectionMatrix()};

let clock=0,last=0,play=!calm,on=true,raf=0,drawn='';
const frame=now=>{raf=0;clock+=last?Math.min(now-last,50):0;last=now;
 const s=clock/1000,t=calm?1:cl(s/2.6),c=calm?0:Math.max(0,s-2.6)%9.5;
 const e=sm(c,1.8,3.8)*(1-sm(c,5.2,7.6)),turn=sm(c,5,8.2);
 pose(e,t);
 G.rotation.set(.1+e*.1,.72+(1-out(t))*1.6-e*.3-turn*Math.PI*2,-.05*(1-e));
 G.scale.setScalar(phone?.86:.96);G.position.set(phone?0:1.2,0,0);
 R.render(S,cam);
 $('word').style.transform=`translate3d(${phone?0:Math.sin(s*.35)*1.5}%,${phone?Math.sin(s*.35)*2:0}%,0)`;
 if(on&&play)kick();else last=0};
const icon=()=>{$('play').innerHTML=play?'<svg viewBox="0 0 16 16"><path d="M2 1h4v14H2zM10 1h4v14h-4z"/></svg>':'<svg viewBox="0 0 16 16"><path d="M3 1l12 7-12 7z"/></svg>';$('play').setAttribute('aria-label',play?root.dataset.pause:root.dataset.play)};
$('play').onclick=()=>{play=!play;icon();kick()};icon();
const kick=()=>{if(!raf)raf=requestAnimationFrame(frame)};
const fit=()=>{const w=root.clientWidth,h=root.clientHeight;if(w===W&&h===H)return;W=w;H=h;phone=w<701;kx=phone?.52:1.15;R.setPixelRatio(Math.min(devicePixelRatio,1.75));R.setSize(W,H,false);view(W,H);kick()};
const ro=new ResizeObserver(fit);ro.observe(root);
const io=new IntersectionObserver(e=>{on=e[0].isIntersecting;if(on)kick()});io.observe(root);
fit();

root.stop=()=>{on=false;ro.disconnect();io.disconnect();cancelAnimationFrame(raf);R.dispose()};
};
const end=el=>{
if(el.dataset.ready)return;el.dataset.ready=1;
const h=el.querySelector('[data-line]'),t=h.textContent.trim();h.setAttribute('aria-label',t);let k=0;h.textContent='';
t.split(/\s+/).forEach((w,n)=>{if(n)h.append(' ');const sp=document.createElement('span');sp.setAttribute('aria-hidden','true');
for(const ch of w){k++;const i=document.createElement('i');i.textContent=ch;i.style.cssText=`--i:${k};--x:${rnd(k)*220}px;--y:${rnd(k+40)*260}px;--r:${rnd(k+80)*160}deg`;sp.append(i)}h.append(sp)});
if(calm||!('IntersectionObserver' in window))return;
el.classList.add('wait');new IntersectionObserver((e,o)=>{if(e[0].isIntersecting){el.classList.remove('wait');o.disconnect()}},{threshold:.35}).observe(el)};
if(window.blowerLoaded)return;window.blowerLoaded=1;
const scan=r=>{r.querySelectorAll('[data-blower]').forEach(init);r.querySelectorAll('[data-blower-end]').forEach(end)};
scan(document);
document.addEventListener('shopify:section:load',e=>scan(e.target));
document.addEventListener('shopify:section:unload',e=>e.target.querySelectorAll('[data-blower]').forEach(r=>r.stop&&r.stop()));
})();
