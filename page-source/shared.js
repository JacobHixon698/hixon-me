const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)], root=document.documentElement;
const still=matchMedia('(prefers-reduced-motion:reduce)'), solid=matchMedia('(prefers-reduced-transparency:reduce),(prefers-contrast:more)');

// Text marked data-ink is painted too, letter by letter where the browser laid them out, so the glass can bend them
function letters(x,sec){
  const o=sec.getBoundingClientRect(), g=document.createRange();
  for(const el of $$('[data-ink]',sec)){
    const cs=getComputedStyle(el), walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    x.font=`${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;x.fillStyle=cs.color;x.textBaseline='alphabetic';
    const up=x.measureText('H').fontBoundingBoxAscent;
    for(let n;n=walk.nextNode();)for(let i=0;i<n.length;i++){
      if(!n.data[i].trim()||n.parentElement.closest('[data-no-ink]'))continue;
      g.setStart(n,i);g.setEnd(n,i+1);const r=g.getBoundingClientRect();x.fillText(n.data[i],r.left-o.left,r.top-o.top+up);
    }
  }
}

// ---- Liquid glass ----
// Each section's table becomes a texture. The shader bends it through every .glass box and through loose drops,
// and lets shapes that touch run together.
const FRAG=ND=>`#version 300 es
precision highp float;
#define NB 8
#define ND ${ND}
uniform sampler2D T; uniform vec2 R; uniform float D,J; uniform int N,M;
uniform vec4 S[NB],A[NB],C[NB]; uniform vec3 P[ND]; uniform vec2 L;
out vec4 o;
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float bx(vec2 p,int i){vec2 q=p-S[i].xy;float c=cos(A[i].x),s=sin(A[i].x);q=abs(vec2(c*q.x+s*q.y,c*q.y-s*q.x))-S[i].zw+A[i].y;return length(max(q,0.))+min(max(q.x,q.y),0.)-A[i].y;}
float boxes(vec2 p){float d=1e4;for(int i=0;i<N;i++)d=smin(d,bx(p,i),J);return d;}
float drops(vec2 p){float d=1e4;for(int i=0;i<M;i++)if(P[i].z>1.)d=smin(d,length(p-P[i].xy)-P[i].z,56.);return d;}
float sd(vec2 p){return smin(boxes(p),drops(p),44.);}
vec3 tx(vec2 p,float l){return textureLod(T,clamp(p/R,.001,.999),l).rgb;}
vec3 soft(vec2 p,float r,float l){vec3 c=tx(p,l)*2.;for(int i=0;i<8;i++){float a=float(i)*.7854;c+=tx(p+vec2(cos(a),sin(a))*r*(i%2==0?1.:.55),l);}return c/10.;}
void main(){
  vec2 p=vec2(gl_FragCoord.x,R.y*D-gl_FragCoord.y)/D;
  vec3 bg=tx(p,0.);
  float db=boxes(p),dd=drops(p),d=smin(db,dd,44.);
  if(d>50.){o=vec4(bg,1.);return;}
  if(d>-2.)bg*=1.-.2*smoothstep(32.,-10.,sd(p-vec2(0.,14.)));
  if(d>1.){o=vec4(bg,1.);return;}
  vec4 t=vec4(0.);float ws=0.;
  for(int i=0;i<N;i++){float k=exp(-max(bx(p,i),-60.)/7.);t+=C[i]*k;ws+=k;}
  t=ws>0.?t/ws:vec4(1.,1.,1.,0.);
  vec3 b=vec3(0.);ws=0.;
  for(int i=0;i<M;i++)if(P[i].z>1.){float k=exp(-max(length(p-P[i].xy)-P[i].z,-90.)/12.);b+=P[i]*k;ws+=k;}
  b=ws>0.?b/ws:vec3(p,1.);
  float w=max(smoothstep(-26.,26.,dd-db),smoothstep(3.,-9.,db)); // 0 in a drop, 1 in a box; labels keep their tint
  float bev=mix(max(b.z*.62,8.),24.,w),e=clamp(-d/bev,0.,1.),bend=1.-sqrt(1.-pow(1.-e,2.));
  vec2 n=vec2(0.);
  if(e<1.)n=normalize(vec2(sd(p+vec2(1,0))-sd(p-vec2(1,0)),sd(p+vec2(0,1))-sd(p-vec2(0,1)))+1e-5);
  vec2 q=mix(b.xy+(p-b.xy)*.8,p,w);
  float s=mix(b.z*.7,64.,w)*bend,f=log2(D)+mix(0.,1.9,w);
  vec3 clear=vec3(tx(q-n*s*1.12,f).r,tx(q-n*s,f).g,tx(q-n*s*.88,f).b);
  vec3 c=w<.02?clear:mix(clear,soft(q-n*s,9.,f),smoothstep(.0,.6,w)*(1.-.6*bend));
  c=mix(c,t.rgb,mix(.06,t.a*(1.-.45*bend),w));              // the poured edge stays clearer than the middle
  float l=dot(n,normalize(vec2(-.6,-.8))),g=mix(1.,.8,w);
  c+=smoothstep(3.2,.4,-d)*(.22+.78*l*l)*.85*g+bend*bend*(.1+.34*max(l,0.)+.16*max(-l,0.))*g;
  vec2 h=(p-b.xy)/max(b.z,1.)-vec2(-.34,-.44);
  c+=(1.-w)*.5*smoothstep(.2,.0,length(h*vec2(1.,1.5)));
  c+=w*.13*smoothstep(170.,0.,length(p-L));                 // light gathers under the pointer
  o=vec4(mix(bg,c,smoothstep(1.,-.5,d)),1.);
}`;

function glass(canvas,nd){
  const gl=canvas.getContext('webgl2',{antialias:false,alpha:false});
  if(!gl)return null;
  const mk=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);return x}, pr=gl.createProgram();
  gl.attachShader(pr,mk(gl.VERTEX_SHADER,`#version 300 es
void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1);}`));
  gl.attachShader(pr,mk(gl.FRAGMENT_SHADER,FRAG(nd)));gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){console.warn(gl.getProgramInfoLog(pr));return null}
  gl.useProgram(pr);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  return{gl,u:Object.fromEntries(['R','D','J','N','M','S','A','C','P','L'].map(n=>[n,gl.getUniformLocation(pr,n)]))};
}
