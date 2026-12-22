{
@@SHARED@@
$('#copy').addEventListener('click',async e=>{
  const b=$('span',e.currentTarget);
  try{await navigator.clipboard.writeText('contact@hixon.me');b.textContent='Copied'}catch{b.textContent='Copy failed'}
  setTimeout(()=>b.textContent='Copy Email',2000);
});

const spy=new IntersectionObserver(es=>es.forEach(e=>{
  const a=$(`nav a[href="#${e.target.id}"]`);
  e.isIntersecting?a?.setAttribute('aria-current','true'):a?.removeAttribute('aria-current');
}),{rootMargin:'-50% 0px -49% 0px'});
$$('section[id]').forEach(s=>spy.observe(s));

// Party cards: a taste of each game until the real ones exist. Add prompts here.
const PROMPTS=[
  ['Reply-all by accident','Fall asleep first','Lose their phone while holding it','Cry at a commercial','Befriend a raccoon'],
  ['“I’m five minutes away.”','“I could totally win a marathon.”','“I read the instructions.”','“One more round.”','“That’s not how I remember it.”'],
  ['The word is lighthouse. One of you has no idea.','The word is karaoke. Act natural.','The word is waffle. Somebody is bluffing.','The word is volcano. Trust no one.'],
  ['Always whisper, or always shout?','Give up cheese, or give up music?','Fight one goose, or ten ducks?','Know every language, or every song?']];
const cards=$$('.float'), turn=[0,0,0,0];
const deal=i=>{const c=cards[i];$('span',c).textContent=PROMPTS[i][turn[i]++%PROMPTS[i].length];c.classList.add('on');c.kick=1};
$('#go').addEventListener('click',e=>{cards.forEach((c,i)=>deal(i));e.currentTarget.textContent='Deal Again'});
cards.forEach((c,i)=>c.addEventListener('click',()=>{if(!c.moved)deal(i)}));

// Up or down: the Worker at /api/status checks each service. No answer means no dots, never a guess.
async function status(){
  let s=self.STATUS_SAMPLE;
  if(!s)try{const r=await fetch('/api/status');if(!r.ok)return;s=(await r.json()).sites}catch{return}
  for(const d of $$('[data-status]')){const v=s[d.dataset.status];d.hidden=v!=='up'&&v!=='down';d.dataset.is=v;d.textContent=v==='up'?'Up':'Down'}
}
status();
document.addEventListener('visibilitychange',()=>document.hidden||status());

// ---- The painted table behind each section ----
// [shape, x, y, size, color, turn]: x and y are fractions of the section, size is a fraction of its shorter side (capped)
const PAINT={
  games:[['disc',.02,.1,.62,'sky'],['ring',.84,.07,.34,'coral'],['disc',.6,.62,.5,'mint'],['disc',.99,.5,.44,'mint'],['bar',.3,.95,.5,'royal',-.5],['bar',.56,.1,.26,'lilac',.6],['ring',.97,.97,.4,'sky']],
  tools:[['ring',.36,.02,.26,'sky'],['disc',.5,.62,.44,'mint'],['disc',.97,.16,.46,'lilac'],['bar',.7,.07,.3,'sun',-.5],['disc',.04,.9,.36,'coral'],['bar',.86,.94,.5,'royal',.4]],
  party:[['disc',.08,.12,.6,'royal'],['ring',.93,.16,.62,'sky'],['disc',.86,.86,.52,'royal'],['ring',.12,.88,.46,'coral'],['bar',.2,.24,.36,'coral',-.6],['disc',.95,.34,.2,'sun'],['bar',.8,.8,.42,'mint',.5],['disc',.24,.8,.17,'sun'],['disc',.5,.99,.34,'sky']],
  homelab:[['disc',.96,.14,.62,'pale'],['ring',.44,.86,.6,'sky'],['disc',.93,.86,.46,'sun'],['bar',.84,.08,.34,'coral',-.5],['disc',.02,.96,.44,'mint'],['bar',.72,.62,.7,'sky',.4]],
  contact:[['ring',.1,.16,.8,'sky'],['disc',.95,.95,.8,'sky'],['disc',.34,.8,.3,'coral'],['bar',.62,.78,.62,'sun',-.4],['ring',.92,.12,.36,'mint'],['disc',.05,.92,.34,'lilac']]};
function table(x,id,w,h){
  const css=getComputedStyle(root), m=Math.min(w,h,900);
  for(const [k,px,py,s,c,a=0] of PAINT[id]||[]){
    const r=m*s/2;x.save();x.translate(px*w,py*h);x.rotate(a);x.fillStyle=x.strokeStyle=css.getPropertyValue('--'+c);
    x.beginPath();
    if(k==='bar'){x.lineWidth=r*.34;x.lineCap='round';x.moveTo(-r,0);x.lineTo(r,0);x.stroke()}
    else if(k==='ring'){x.lineWidth=r*.3;x.arc(0,0,r*.85,0,7);x.stroke()}
    else{x.arc(0,0,r,0,7);x.fill()}
    x.restore();
  }
}
// Hero pieces: beside the name, below it in squarish windows, or stacked on a phone
const scene=$('.scene');
function arrange(w,h){
  const tall=w<=600,k=Math.min(.95,w/860),below=`${1440-w/k} ${170-h*.46/k} ${w/k} ${h/k}`;
  scene.setAttribute('viewBox',tall?'0 0 400 760':w/h<1.5?below:'0 0 1440 820');
  scene.setAttribute('preserveAspectRatio',tall?'xMidYMid slice':'xMaxYMid slice');
  $('.wide').setAttribute('display',tall?'none':'inline');$('.tall').setAttribute('display',tall?'inline':'none');
}
async function pieces(x,w,h,d){
  const c=scene.cloneNode(true);c.setAttribute('width',w*d);c.setAttribute('height',h*d);$(w<=600?'.wide':'.tall',c).remove();
  // An SVG drawn as an image can't see the page's fonts, so it carries its own four glyphs: 7 9 S A
  c.insertAdjacentHTML('afterbegin','<style>@font-face{font-family:Fredoka;font-weight:300 700;src:url(data:font/woff2;base64,@@MINI@@)}</style>');
  const img=new Image();img.src='data:image/svg+xml,'+encodeURIComponent(new XMLSerializer().serializeToString(c));
  await img.decode();x.drawImage(img,0,0,w,h);
}

function stage(sec){
  const canvas=$(':scope>canvas',sec), id=sec.id, alive=id==='top'||id==='party';
  const kit=glass(canvas,5), gl=kit?.gl, u=kit?.u;
  let W=0,H=0,D=1,cut=1,ready=false,seen=false,raf=0,last=0,slow=0,pointer=null,job=0,quiet=0,boxes=[];
  const spring=(o,x,y,k,c,dt)=>{o.vx+=((x-o.x)*k-o.vx*c)*dt;o.vy+=((y-o.y)*k-o.vy*c)*dt;o.x+=o.vx*dt;o.y+=o.vy*dt};
  // Drops: 0 leads (it follows the pointer), 1 trails it, the rest wander
  const drops=[1,.62,.55,.4,.3].map((s,i)=>({s,x:0,y:0,vx:0,vy:0,r:0,on:alive||i<2}));
  const path=(i,t)=>{
    const a=t*(.3+i*.05)+i*2.1,b=t*(.47+i*.04)+i*1.3,phone=W<=600;
    if(id==='top')return phone?[W*(.5+.38*Math.sin(a)),H*(.56+.1*Math.sin(b))]:[W*(.74+.2*Math.sin(a+.4)),H*(.47+.25*Math.sin(b))];
    return[W*(.5+.43*Math.cos(a)),H*(.5+.38*Math.sin(a))];                     // circle the words, not over them
  };
  const size=()=>W<=600?40:Math.min(88,W*.062);
  const send=()=>{
    const S=[],A=[],C=[],r=size();
    for(const b of boxes){S.push(b.x+b.ox,b.y+b.oy,b.w/2,b.h/2);A.push(b.a,Math.min(b.r,b.w/2,b.h/2),0,0);C.push(...b.t)}
    gl.uniform1i(u.N,boxes.length);gl.uniform4fv(u.S,S);gl.uniform4fv(u.A,A);gl.uniform4fv(u.C,C);
    gl.uniform1i(u.M,drops.length);gl.uniform3fv(u.P,drops.flatMap(d=>[d.x,d.y,r*d.s*d.r]));
    gl.uniform2f(u.L,...(pointer?[pointer.x,pointer.y]:[-999,-999]));
    gl.drawArrays(gl.TRIANGLES,0,3);
  };
  const drift=(t,dt)=>{for(const b of boxes)if(b.el.matches('.float')){
    const i=b.i,g=b.el.held;
    if(b.el.kick){b.va+=(i%2?2.4:-2.4);b.vy-=190;b.el.kick=0}
    const tx=g?g.x:Math.sin(t*.5+i*1.7)*13,ty=g?g.y:Math.sin(t*.7+i*2.3)*15,ta=[-.09,.08,.07,-.08][i]+Math.sin(t*.45+i)*.03;
    b.vx+=((tx-b.ox)*(g?260:46)-b.vx*(g?26:6))*dt;b.vy+=((ty-b.oy)*(g?260:46)-b.vy*(g?26:6))*dt;b.va+=((ta-b.a)*60-b.va*7)*dt;
    b.ox+=b.vx*dt;b.oy+=b.vy*dt;b.a+=b.va*dt;
    b.el.style.transform=`translate(${b.ox}px,${b.oy}px) rotate(${b.a}rad)`;
  }};
  const tick=now=>{
    raf=0;const raw=(now-last)/1000,dt=Math.min(raw||.016,.033)/2,t=now/1000;last=now;
    if(raw<.5&&cut===1&&D>1){slow=slow*.95+raw*.05;if(slow>.03){cut=.6;paint()}}       // slower graphics: fewer pixels
    for(let k=0;k<2;k++){
      drops.forEach((d,i)=>{
        if(!d.on)return;
        const [x,y]=i===0?(pointer?[pointer.x,pointer.y]:alive?path(0,t):[d.x,d.y]):i===1?[drops[0].x,drops[0].y]:path(i,t);
        spring(d,x,y,i===1?46:pointer&&!i?90:14,i===1?9:pointer&&!i?15:7,dt);
        d.r+=((alive||pointer?1:0)-d.r)*Math.min(1,dt*7);
      });
      drift(t,dt);
    }
    send();
    quiet=alive||pointer||drops[0].r>.01?0:quiet+1;
    go();
  };
  const go=()=>{if(ready&&seen&&quiet<2&&!still.matches&&!raf)raf=requestAnimationFrame(tick)};
  async function paint(){
    const n=++job,w=sec.clientWidth,h=sec.clientHeight,d=Math.min(devicePixelRatio||1,2)*(gl?cut:1);
    if(!w||!h)return;
    if(id==='top')arrange(w,h);
    const c=gl?document.createElement('canvas'):canvas;c.width=w*d;c.height=h*d;
    const x=c.getContext('2d');x.scale(d,d);x.fillStyle=getComputedStyle(sec).backgroundColor;x.fillRect(0,0,w,h);
    if(id!=='top')table(x,id,w,h);
    else if(gl)try{await pieces(x,w,h,d)}catch{return}
    else{canvas.hidden=true;return}
    if(!gl||n!==job)return;
    letters(x,sec);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);
    canvas.width=c.width;canvas.height=c.height;gl.viewport(0,0,c.width,c.height);
    const moved=w!==W,o=sec.getBoundingClientRect(),old=boxes;W=w;H=h;D=d;
    boxes=$$('.glass',sec).map((el,i)=>{
      const cs=getComputedStyle(el),v=cs.getPropertyValue('--tint').match(/[\d.]+/g).map(Number),r=el.getBoundingClientRect(),f=el.matches('.float'),was=old[i]||{};
      const m=f?{x:el.offsetLeft+el.offsetWidth/2,y:el.offsetTop+el.offsetHeight/2}:{x:r.left-o.left+r.width/2,y:r.top-o.top+r.height/2};
      return{el,i,...m,w:el.offsetWidth,h:el.offsetHeight,r:parseFloat(cs.borderTopLeftRadius),t:[v[0]/255,v[1]/255,v[2]/255,solid.matches?1:v[3]],
        ox:was.ox||0,oy:was.oy||0,a:f?was.a??[-.09,.08,.07,-.08][i]:0,vx:0,vy:0,va:0};
    });
    gl.uniform2f(u.R,W,H);gl.uniform1f(u.D,D);gl.uniform1f(u.J,id==='party'?46:.01);
    if(moved)drops.forEach((d,i)=>{const [a,b]=alive?path(i,1.2):[W/2,H/2];Object.assign(d,{x:a,y:b,vx:0,vy:0,r:alive?1:0})});
    drift(0,0);quiet=0;send();ready=true;sec.classList.add('gl');go();
  }
  sec.addEventListener('pointermove',e=>{
    const o=sec.getBoundingClientRect(),p={x:e.clientX-o.left,y:e.clientY-o.top};
    if(!alive&&!pointer&&drops[0].r<.05)drops.forEach(d=>Object.assign(d,p,{vx:0,vy:0}));
    pointer=p;quiet=0;go();
  });
  for(const n of ['pointerleave','pointercancel'])sec.addEventListener(n,()=>pointer=null);
  const near=new IntersectionObserver(e=>{seen=e[0].isIntersecting;last=performance.now();go()});near.observe(sec);
  let wait;const fit=new ResizeObserver(()=>{clearTimeout(wait);wait=setTimeout(paint,W?120:0)});fit.observe(sec);
  const theme=new MutationObserver(paint);theme.observe(root,{attributeFilter:['data-theme']});
  for(const q of [matchMedia('(prefers-color-scheme:dark)'),solid,still])q.addEventListener('change',paint);
  canvas.addEventListener('webglcontextlost',()=>{ready=false;sec.classList.remove('gl')});
}

// Drag a party card; it springs back when let go
cards.forEach(c=>{
  c.addEventListener('pointerdown',e=>{c.moved=false;c.from={x:e.clientX,y:e.clientY}});
  c.addEventListener('pointermove',e=>{
    if(!c.from||still.matches)return;
    const x=e.clientX-c.from.x,y=e.clientY-c.from.y;
    if(!c.moved&&Math.hypot(x,y)>6){c.moved=true;try{c.setPointerCapture(e.pointerId)}catch{}}
    if(c.moved)c.held={x,y};
  });
  for(const n of ['pointerup','pointercancel'])c.addEventListener(n,()=>c.from=c.held=null);
});
document.fonts.load('700 1em Fredoka').catch(()=>{}).then(()=>$$('.stage').forEach(stage)); // letters are painted, so the font comes first
}
