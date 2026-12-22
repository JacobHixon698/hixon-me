{
@@SHARED@@
const sec=$('#lost'), canvas=$('canvas',sec), MAX=22, kit=glass(canvas,MAX), gl=kit?.gl, u=kit?.u;
const SAY=['Checked under the couch. Nothing.','Found a die. Not your page.','It was here a second ago.','Have you tried turning the table over?','Okay, now you’re just playing.','The page is hiding. It’s winning.'];
// Pieces that fell off the table: [name, x, y, turn, scale]. The zero holds one more, and a poke swaps it.
const BITS=[['c9',.08,.2,-22,1],['die',.92,.2,0,.95],['tS',.17,.74,14,.9],['pencil',.8,.9,-14,.9],['watch',.93,.62,10,.8],['chp',.05,.55,0,.9],['cs',.7,.06,24,.8],['tA',.34,.97,-12,.8]];
const INSIDE=['die','pawn','tS','lens','watch','c7','notes','tA'];
let W=0,H=0,D=1,job=0,item=0,said=0,grav=1,drops=[],boxes=[],raf=0,last=0,calm=0,hold=null,light=null,pour=0;
const slot=()=>{const o=sec.getBoundingClientRect(),r=$('.slot').getBoundingClientRect();return{x:r.left-o.left+r.width/2,y:r.top-o.top+r.height/2,r:r.width*.47}};

async function paint(){
  const n=++job,w=sec.clientWidth,h=sec.clientHeight,d=Math.min(devicePixelRatio||1,2),z=slot(),s=Math.min(1,Math.max(.5,w/1200));
  const use=(id,x,y,a,k)=>`<use href="#${id}" transform="translate(${x} ${y}) rotate(${a}) scale(${k})"/>`;
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w*d}" height="${h*d}" viewBox="0 0 ${w} ${h}"><style>@font-face{font-family:Fredoka;font-weight:300 700;src:url(data:font/woff2;base64,@@MINI@@)}</style>${new XMLSerializer().serializeToString($('.scene defs'))}<g fill="none" stroke="#1b262c" stroke-opacity=".2" stroke-width="${z.r*.42}">${[1.9,3.3,4.7].map(k=>`<circle cx="${z.x}" cy="${z.y}" r="${z.r*k}"/>`).join('')}</g>${BITS.map(([id,x,y,a,k])=>use(id,x*w,y*h,a,k*s)).join('')}${gl?use(INSIDE[item],z.x,z.y,item%2?8:-8,z.r/(INSIDE[item]==='die'?100:145)):''}</svg>`;
  const img=new Image();img.src='data:image/svg+xml,'+encodeURIComponent(svg);
  try{await img.decode()}catch{return}
  if(n!==job)return;
  const c=gl?document.createElement('canvas'):canvas;c.width=w*d;c.height=h*d;
  const x=c.getContext('2d');x.scale(d,d);x.fillStyle=getComputedStyle(sec).backgroundColor;x.fillRect(0,0,w,h);x.drawImage(img,0,0,w,h);
  if(!gl)return;
  letters(x,sec);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);
  if(canvas.width!==c.width||canvas.height!==c.height){canvas.width=c.width;canvas.height=c.height}
  gl.viewport(0,0,c.width,c.height);
  const o=sec.getBoundingClientRect(),first=!drops.length,resized=w!==W||h!==H;W=w;H=h;D=d;
  boxes=$$('.glass',sec).map(el=>{const r=el.getBoundingClientRect(),v=getComputedStyle(el).getPropertyValue('--tint').match(/[\d.]+/g).map(Number);return{x:r.left-o.left+r.width/2,y:r.top-o.top+r.height/2,w:r.width/2,h:r.height/2,t:[v[0]/255,v[1]/255,v[2]/255,solid.matches?1:v[3]]}});
  gl.uniform2f(u.R,W,H);gl.uniform1f(u.D,D);gl.uniform1f(u.J,.01);
  gl.uniform1i(u.N,boxes.length);gl.uniform4fv(u.S,boxes.flatMap(b=>[b.x,b.y,b.w,b.h]));gl.uniform4fv(u.A,boxes.flatMap(b=>[0,Math.min(b.w,b.h),0,0]));gl.uniform4fv(u.C,boxes.flatMap(b=>b.t));
  if(first){
    drops=[{x:z.x,y:z.y,vx:0,vy:0,r:z.r,zero:true}];
    for(let i=0;i<(W<600?8:13);i++)add(Math.random()*W,-60-Math.random()*H*.9);
  }else if(resized){drops[0].r=z.r;for(const p of drops)p.x=Math.min(p.x,W-p.r)}
  sec.classList.add('gl');wake();
}
function add(x,y,vx=0,vy=0){
  const k=W<600?.66:1;
  if(drops.length>=MAX)drops.splice(1,1);                       // the oldest one evaporates
  drops.push({x,y,vx:vx+(Math.random()-.5)*160,vy,r:(24+Math.random()**2*46)*k});
}
function step(dt){
  const z=slot();
  for(const p of drops){
    if(p===hold?.p){
      p.vx=(hold.x-p.x)*18;p.vy=(hold.y-p.y)*18;
    }else if(p.zero){p.vx+=((z.x-p.x)*70-p.vx*5)*dt;p.vy+=((z.y-p.y)*70-p.vy*5)*dt}
    else{p.vy+=1500*grav*dt;const f=Math.exp(-dt*.5);p.vx*=f;p.vy*=f}
    p.x+=p.vx*dt;p.y+=p.vy*dt;
  }
  for(let n=0;n<3;n++){
    for(let i=0;i<drops.length;i++)for(let j=i+1;j<drops.length;j++){
      const a=drops[i],b=drops[j],dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1,m=(a.r+b.r)*.9;
      if(l>=m)continue;
      const nx=dx/l,ny=dy/l,ma=a.r*a.r,mb=b.r*b.r,q=m-l,s=ma+mb,v=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
      a.x-=nx*q*mb/s;a.y-=ny*q*mb/s;b.x+=nx*q*ma/s;b.y+=ny*q*ma/s;
      if(v<0){const e=v<-120?1.35:1;a.vx+=nx*v*e*mb/s;a.vy+=ny*v*e*mb/s;b.vx-=nx*v*e*ma/s;b.vy-=ny*v*e*ma/s}
    }
    for(const p of drops){
      if(p.zero)continue;
      for(const b of boxes){                                      // the buttons are solid
        const k=b.w-b.h,cx=Math.max(b.x-k,Math.min(p.x,b.x+k)),dx=p.x-cx,dy=p.y-b.y,l=Math.hypot(dx,dy)||1,m=b.h+p.r*.96;
        if(l<m){const nx=dx/l,ny=dy/l,v=p.vx*nx+p.vy*ny;p.x=cx+nx*m;p.y=b.y+ny*m;if(v<0){p.vx-=nx*v*1.3;p.vy-=ny*v*1.3}}
      }
      const e=.45,r=p.r*.94;
      if(p.x<r){p.x=r;p.vx=Math.abs(p.vx)*e}if(p.x>W-r){p.x=W-r;p.vx=-Math.abs(p.vx)*e}
      if(grav>0?p.y>H-r:p.y>H*3){p.y=H-r;p.vy=-Math.abs(p.vy)*e;p.vx*=.97}
      if(grav<0&&p.y<r){p.y=r;p.vy=Math.abs(p.vy)*e;p.vx*=.97}
    }
  }
}
function draw(){
  gl.uniform1i(u.M,drops.length);gl.uniform3fv(u.P,drops.flatMap(p=>[p.x,p.y,p.r]));
  gl.uniform2f(u.L,...(light||[-999,-999]));gl.drawArrays(gl.TRIANGLES,0,3);
}
function tick(now){
  raf=0;const dt=Math.min((now-last)/1000||.016,.033);last=now;
  if(pour&&pour.at<now&&!hold){pour.at=now+130;add(pour.x,pour.y)}
  for(let i=0;i<3;i++)step(dt/3);
  draw();
  calm=hold||pour||drops.some(p=>Math.hypot(p.vx,p.vy)>26)?0:calm+1;  // rest once everything has settled
  if(calm<90&&!document.hidden)raf=requestAnimationFrame(tick);
}
function wake(){
  if(!gl||!drops.length)return;
  calm=0;
  if(still.matches){for(let i=0;i<900;i++)step(.008);draw();return}   // reduced motion: jump to the settled state
  if(!raf){last=performance.now();raf=requestAnimationFrame(tick)}
}
const at=e=>{const o=sec.getBoundingClientRect();return[e.clientX-o.left,e.clientY-o.top]};
canvas.addEventListener('pointerdown',e=>{
  if(!gl||!drops.length)return;
  const [x,y]=at(e),p=drops.toReversed().find(p=>Math.hypot(p.x-x,p.y-y)<p.r+8);
  try{canvas.setPointerCapture(e.pointerId)}catch{}
  if(p){hold={p,x,y,sx:x,sy:y,moved:false};canvas.style.cursor='grabbing'}
  else{add(x,y);if(!still.matches)pour={x,y,at:performance.now()+260}}
  wake();
});
canvas.addEventListener('pointermove',e=>{
  const [x,y]=at(e);light=[x,y];
  if(hold){hold.x=x;hold.y=y;if(Math.hypot(x-hold.sx,y-hold.sy)>8)hold.moved=true}
  if(pour){pour.x=x;pour.y=y}
  if(still.matches){if(hold){hold.p.x=x;hold.p.y=y}if(gl&&drops.length)draw()}else wake();
});
for(const n of ['pointerup','pointercancel'])canvas.addEventListener(n,()=>{
  if(hold?.p.zero&&!hold.moved&&n==='pointerup'){item=(item+1)%INSIDE.length;hold.p.vy-=420;paint()}
  hold=null;pour=0;canvas.style.cursor='';wake();
});
$('#shake').addEventListener('click',()=>{
  for(const p of drops){const a=Math.random()*7,k=p.zero?700:500+Math.random()*1300;p.vx+=Math.cos(a)*k;p.vy+=Math.sin(a)*k-(p.zero?0:900*grav)}
  $('#say').textContent=SAY[said++%SAY.length];paint();
});
$('#flip').addEventListener('click',()=>{grav=-grav;wake()});
document.addEventListener('visibilitychange',()=>document.hidden||wake());
canvas.addEventListener('webglcontextlost',()=>{drops=[];sec.classList.remove('gl')});
document.fonts.load('700 1em Fredoka').catch(()=>{}).then(()=>{
  let wait;const fit=new ResizeObserver(()=>{clearTimeout(wait);wait=setTimeout(paint,W?120:0)});fit.observe(sec);
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change',paint);
  const theme=new MutationObserver(paint);theme.observe(root,{attributeFilter:['data-theme']});
});
}
