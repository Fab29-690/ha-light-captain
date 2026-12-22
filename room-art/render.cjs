// Path traced room pictures from plain shapes. Everything is drawn here, no foreign models or photos.
// Usage: node render.cjs <outdir> <spp> [width] [scene…]
const {chromium}=require('playwright'),fs=require('fs'),path=require('path')
const out=process.argv[2],spp=+process.argv[3]||60,W=+process.argv[4]||600,only=process.argv.slice(5)
const H=Math.round(W*9/16)
fs.mkdirSync(out,{recursive:true})
const scenes=require('./scenes.cjs')

const frag=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform sampler2D P,M,Prev;uniform int N,NL,frame;uniform vec4 L[8];uniform vec3 LC[8];
uniform vec3 eye,at,env;uniform float fov;uniform vec2 res;out vec4 o;
uint s;
float rnd(){s^=s<<13;s^=s>>17;s^=s<<5;return float(s>>8)/16777216.;}
float h1(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return noise(p)*.55+noise(p*2.1)*.28+noise(p*4.3)*.17;}
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec4 inv(vec4 q){return vec4(-q.xyz,q.w);}
float sd(int t,vec3 p,vec3 h,float r){
 if(t<2){vec3 q=abs(p)-h+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
 if(t==2){ // cylinder or cone frustum: h=(bottom radius,half height,top radius)
  float R=mix(h.x,h.z,clamp((p.y+h.y)/(2.*h.y),0.,1.));float k=abs(h.x-h.z)/(2.*h.y);
  vec2 d=vec2((length(p.xz)-R+r)/sqrt(1.+k*k),abs(p.y)-h.y+r);return min(max(d.x,d.y),0.)+length(max(d,0.))-r;}
 if(t==3){float k0=length(p/h),k1=length(p/(h*h));return k0*(k0-1.)/max(k1,1e-4);}
 if(t==4){vec2 q=vec2(length(p.xz)-h.x,p.y);return length(q)-h.y;} // torus
 // open shade: hollow frustum
 float R=mix(h.x,h.z,clamp((p.y+h.y)/(2.*h.y),0.,1.));float k=abs(h.x-h.z)/(2.*h.y);
 return max(abs(length(p.xz)-R)/sqrt(1.+k*k)-.006,abs(p.y)-h.y);
}
vec3 ext(int t,vec3 h){return t<2||t==3?h:t==4?vec3(h.x+h.y,h.y,h.x+h.y):vec3(max(h.x,h.z)+.01,h.y,max(h.x,h.z)+.01);}
float trace(vec3 ro,vec3 rd,float mx,bool shadow,out int id,out vec3 n){
 float best=mx;id=-1;
 for(int i=0;i<N;i++){
  vec4 a=texelFetch(P,ivec2(0,i),0);
  if(shadow&&a.y>.5)continue;
  vec4 b=texelFetch(P,ivec2(1,i),0),c=texelFetch(P,ivec2(2,i),0),q=texelFetch(P,ivec2(3,i),0);
  int t=int(a.x);vec3 h=c.xyz,O=ro-b.xyz,D=rd;
  if(a.z>.5){q=inv(q);O=rot(q,O);D=rot(q,D);}
  vec3 m=1./(D+vec3(equal(D,vec3(0)))*1e-7),k=abs(m)*ext(t,h),nn=m*O,t1=-nn-k,t2=-nn+k;
  float tn=max(max(t1.x,t1.y),t1.z),tf=min(min(t2.x,t2.y),t2.z);
  if(tn>tf||tf<1e-4||tn>best)continue;
  if(t==0){
   float hit=tn>1e-4?tn:-1.;if(hit<0.||hit>=best)continue;
   best=hit;id=i;if(shadow)return best;continue;
  }
  float u=max(tn,0.)+1e-4;bool got=false;
  for(int j=0;j<70;j++){float d=sd(t,O+D*u,h,b.w);if(d<4e-4){got=true;break;}u+=max(d,3e-4)*.95;if(u>tf||u>best)break;}
  if(got&&u<best&&u>1.5e-3){best=u;id=i;if(shadow)return best;}
 }
 if(id>=0&&!shadow){
  vec4 a=texelFetch(P,ivec2(0,id),0),b=texelFetch(P,ivec2(1,id),0),c=texelFetch(P,ivec2(2,id),0),q=texelFetch(P,ivec2(3,id),0);
  vec3 p=ro+rd*best-b.xyz;vec4 qi=inv(q);p=rot(qi,p);int t=int(a.x);
  if(t==0){vec3 e=abs(p/c.xyz);n=e.x>e.y&&e.x>e.z?vec3(sign(p.x),0,0):e.y>e.z?vec3(0,sign(p.y),0):vec3(0,0,sign(p.z));}
  else{vec2 e=vec2(1,-1)*6e-4;n=normalize(e.xyy*sd(t,p+e.xyy,c.xyz,b.w)+e.yyx*sd(t,p+e.yyx,c.xyz,b.w)+e.yxy*sd(t,p+e.yxy,c.xyz,b.w)+e.xxx*sd(t,p+e.xxx,c.xyz,b.w));}
  n=rot(q,n);if(dot(n,rd)>0.)n=-n;
 }
 return best;
}
vec3 cosdir(vec3 n){float a=6.2831853*rnd(),z=2.*rnd()-1.;return normalize(n+vec3(sqrt(max(0.,1.-z*z))*vec2(cos(a),sin(a)),z)*.999);}
void surf(int id,vec3 p,vec3 n,out vec3 alb,out vec3 em,out float rough,out float spec,out float metal){
 vec4 a=texelFetch(P,ivec2(0,id),0),b=texelFetch(P,ivec2(1,id),0),c=texelFetch(P,ivec2(2,id),0),q=texelFetch(P,ivec2(3,id),0);
 int m=int(a.w);
 vec4 A=texelFetch(M,ivec2(0,m),0),B=texelFetch(M,ivec2(1,m),0),E=texelFetch(M,ivec2(2,m),0),R=texelFetch(M,ivec2(3,m),0);
 alb=A.rgb;em=E.rgb;rough=R.x;spec=R.y;metal=R.z;int pat=int(A.w);float sc=B.w;
 vec3 l=rot(inv(q),p-b.xyz),w=l+b.xyz*3.7;vec3 ln=abs(rot(inv(q),n));
 if(pat==1){ // floor boards along z
  float x=p.x/sc,i=floor(x),z=p.z/(sc*9.)+h1(vec3(i,3,1))*7.,j=floor(z);float v=h1(vec3(i,j,2));
  float g=fbm(vec3(p.x*42.+v*90.,1,p.z*3.+v*40.));alb=mix(alb,B.rgb,clamp(v*.65+(g-.5)*.9,0.,1.));
  float e=min(min(fract(x),1.-fract(x))*sc,min(fract(z),1.-fract(z))*sc*9.);alb*=mix(.45,1.,smoothstep(.0,.0035,e));rough+=g*.12;}
 else if(pat==2){ // tiles, B.w size
  vec2 u=ln.y>.5?p.xz:ln.x>.5?p.zy:p.xy;vec2 k=vec2(sc,sc*R.w);vec2 g=u/k;if(R.w<.9)g.x+=.5*mod(floor(g.y),2.);
  vec2 f=min(fract(g),1.-fract(g))*k;float e=min(f.x,f.y);float v=h1(vec3(floor(g),1));
  alb*=.86+.24*v;float gr=smoothstep(.002,.0045,e);alb=mix(B.rgb,alb,gr);rough=mix(.9,rough,gr);spec*=gr;}
 else if(pat==3){ // wood grain along the longest side
  vec3 s3=c.x>=c.y&&c.x>=c.z?vec3(1.6,26,26):c.y>=c.z?vec3(26,1.6,26):vec3(26,26,1.6);
  float g=fbm(w*s3*sc);alb=mix(alb,B.rgb,smoothstep(.3,.72,g));}
 else if(pat==4){ // cloth
  float g=noise(w*170.)*.5+noise(w*60.)*.3+fbm(w*7.)*.5;alb=mix(alb*.78,alb*1.12,g);}
 else if(pat==5){float v=step(.5,fract((ln.x>.6?l.z:l.x)/sc));alb=mix(alb,B.rgb,v);alb*=.88+.2*noise(w*120.);}
 else if(pat==6){alb*=.93+.12*fbm(p*3.)+.05*(noise(p*60.)-.5);}
 else if(pat==7){ // evening window
  float y=clamp(l.y/c.y*.5+.5,0.,1.);vec3 sky=mix(E.rgb,B.rgb,smoothstep(.25,1.,y));float hill=.2+.1*sin(l.x*5.+1.)+.05*sin(l.x*13.);
  em=mix(sky,E.rgb*vec3(.16,.2,.26),smoothstep(.015,-.015,y-hill));alb=vec3(.02);}
 else if(pat==13){float y=clamp(p.y/7.,0.,1.);em=mix(E.rgb,B.rgb,smoothstep(0.,.62,y));float st=step(.9985,h1(floor(vec3(p.xy*14.,3))));em+=st*y*1.5;alb=vec3(0);}
 else if(pat==8){ // rug with border
  vec2 d=c.xz-abs(l.xz);float e=min(d.x,d.y);float v=smoothstep(.0,.006,.018-abs(e-.13));alb=mix(alb,B.rgb,v);alb*=.8+.35*noise(w*110.);}
 else if(pat==9){ // print
  vec2 u=l.xy/c.xy;vec3 k=A.rgb;float d=length((u-vec2(.15,.25))*vec2(c.x/c.y,1.));k=mix(k,B.rgb,smoothstep(.02,-.02,d-.42));
  k=mix(k,B.rgb*.42,smoothstep(.02,-.02,u.y+.35-.28*sin(u.x*2.6+.6)));k=mix(k,mix(A.rgb,B.rgb,.35)*.7,smoothstep(.02,-.02,u.y+.68-.2*sin(u.x*3.+2.4)));alb=k;}
 else if(pat==10){float g=fbm(p*5.)*.7+.5*noise(p*30.);alb=mix(alb,B.rgb,g*g);} // concrete, lawn
 else if(pat==11){vec2 g=l.xy/sc+vec2(.5*mod(floor(l.y/sc),2.),0);float d=length(fract(g)-.5);alb=mix(alb,B.rgb,smoothstep(.2,.17,d));}
 else if(pat==12){float v=.5+.5*sin(l.x/sc*6.2831);alb*=.62+.45*v;} // pleats, slats
}
vec3 radiance(vec3 ro,vec3 rd){
 vec3 T=vec3(1),C=vec3(0);bool sharp=true;
 for(int b=0;b<6;b++){
  int id;vec3 n;float t=trace(ro,rd,60.,false,id,n);
  if(id<0){C+=T*(b==0?env*.5:sharp?vec3(.34,.27,.2)*(.75+.5*rd.y):env);break;}
  vec3 p=ro+rd*t,alb,em;float rough,spec,metal;surf(id,p,n,alb,em,rough,spec,metal);
  vec3 add=T*em;if(b>0&&!sharp)add=min(add,vec3(2.5));C+=add;
  float f=spec+(1.-spec)*pow(1.-max(dot(-rd,n),0.),5.)*(1.-rough)*step(.001,spec);
  ro=p+n*1.2e-3;
  if(rnd()<max(f,metal)){
   vec3 r=reflect(rd,n);rd=normalize(mix(r,cosdir(n),rough*rough));if(dot(rd,n)<=0.)rd=r;T*=metal>.5?alb:vec3(1);sharp=rough<.3;
  }else{
   T*=alb;sharp=false;
   if(NL>0){int k=min(int(rnd()*float(NL)),NL-1);float z=2.*rnd()-1.,a=6.2831853*rnd();vec3 lp=L[k].xyz+L[k].w*vec3(sqrt(1.-z*z)*vec2(cos(a),sin(a)),z);
    vec3 d=lp-ro;float dl=length(d);d/=dl;float c=dot(d,n);
    if(c>0.){int q;vec3 nn;if(trace(ro,d,dl-.01,true,q,nn)>=dl-.011)C+=min(T*LC[k]*float(NL)*c/(dl*dl+.02),vec3(6));}}
   rd=cosdir(n);
  }
  if(b>2){float k=max(T.x,max(T.y,T.z));if(rnd()>k)break;T/=k;}
 }
 return C;
}
void main(){
 ivec2 px=ivec2(gl_FragCoord.xy);s=uint(px.x*1973+px.y*9277+frame*26699)|1u;for(int i=0;i<4;i++)rnd();s^=uint(frame)*2654435761u;s|=1u;rnd();rnd();
 vec2 u=(gl_FragCoord.xy+vec2(rnd(),rnd())-.5)/res*2.-1.;u.x*=res.x/res.y;
 vec3 f=normalize(at-eye),r=normalize(cross(f,vec3(0,1,0))),up=cross(r,f);
 vec3 c=radiance(eye,normalize(f+tan(fov*.5)*(u.x*r+u.y*up)));
 if(any(isnan(c))||any(isinf(c)))c=vec3(0);
 o=texelFetch(Prev,px,0)+vec4(min(c,vec3(12)),1);
}`
const show=`#version 300 es
precision highp float;uniform sampler2D S;uniform float expo;out vec4 o;uniform vec2 res;
void main(){vec4 a=texelFetch(S,ivec2(gl_FragCoord.xy),0);vec3 c=a.rgb/a.a*expo*vec3(.96,1.,1.12);
 c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));
 vec2 u=gl_FragCoord.xy/res-.5;c*=1.-.32*dot(u,u);o=vec4(c,1);}`

;(async()=>{
 const b=await chromium.launch({args:['--use-angle='+(process.env.ANGLE||'gl')+'','--enable-gpu','--ignore-gpu-blocklist']})
 try{
  const page=await b.newPage();page.on('pageerror',e=>console.log('ERR',e.message));page.on('console',m=>console.log(m.text()))
  await page.setContent('<canvas></canvas>')
  for(const [name,make] of Object.entries(scenes)){
   if(only.length&&!only.includes(name))continue
   const t=Date.now(),data=make()
   const url=await page.evaluate(async({data,frag,show,W,H,spp})=>{
    const cv=document.createElement('canvas');cv.width=W;cv.height=H
    const g=cv.getContext('webgl2',{preserveDrawingBuffer:true})
    if(!window.told){window.told=1;const e=g.getExtension('WEBGL_debug_renderer_info');console.log(g.getParameter(e.UNMASKED_RENDERER_WEBGL))}
    g.getExtension('EXT_color_buffer_float')
    const prog=f=>{const p=g.createProgram();for(const [t,c] of [[g.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}'],[g.FRAGMENT_SHADER,f]]){const s=g.createShader(t);g.shaderSource(s,c);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));g.attachShader(p,s)}g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));return p}
    const tex=(w,h,d)=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA32F,w,h,0,g.RGBA,g.FLOAT,d);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST);return t}
    const P=tex(4,data.prims.length/16,new Float32Array(data.prims)),M=tex(4,data.mats.length/16,new Float32Array(data.mats))
    const buf=[0,1].map(()=>{const t=tex(W,H,null),f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);return{t,f}})
    const p=prog(frag),q=prog(show),u=n=>g.getUniformLocation(p,n)
    g.viewport(0,0,W,H);g.useProgram(p)
    g.uniform1i(u('P'),0);g.uniform1i(u('M'),1);g.uniform1i(u('Prev'),2)
    g.uniform1i(u('N'),data.prims.length/16);g.uniform1i(u('NL'),data.lights.length);g.uniform2f(u('res'),W,H)
    if(data.lights.length){g.uniform4fv(u('L'),data.lights.flatMap(l=>l.p));g.uniform3fv(u('LC'),data.lights.flatMap(l=>l.c))}
    g.uniform3fv(u('eye'),data.eye);g.uniform3fv(u('at'),data.at);g.uniform3fv(u('env'),data.env);g.uniform1f(u('fov'),data.fov*Math.PI/180)
    g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,P);g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,M);g.activeTexture(g.TEXTURE2)
    g.enable(g.SCISSOR_TEST)
    const px=new Float32Array(4),rows=4
    for(let i=0;i<spp;i++){
     const a=buf[i&1],c=buf[1-(i&1)];g.bindTexture(g.TEXTURE_2D,a.t);g.bindFramebuffer(g.FRAMEBUFFER,c.f);g.uniform1i(u('frame'),i+1)
     for(let r=0;r<rows;r++){const y=Math.floor(H*r/rows);g.scissor(0,y,W,Math.floor(H*(r+1)/rows)-y);g.drawArrays(g.TRIANGLES,0,3);g.flush()}
     g.readPixels(0,0,1,1,g.RGBA,g.FLOAT,px)
     if(i%8===0)await new Promise(r=>setTimeout(r))
    }
    g.disable(g.SCISSOR_TEST);g.bindFramebuffer(g.FRAMEBUFFER,null);g.useProgram(q);g.bindTexture(g.TEXTURE_2D,buf[spp&1].t)
    g.uniform1i(g.getUniformLocation(q,'S'),2);g.uniform1f(g.getUniformLocation(q,'expo'),data.expo);g.uniform2f(g.getUniformLocation(q,'res'),W,H);g.drawArrays(g.TRIANGLES,0,3)
    const err=g.getError();if(err)console.log('GL',err)
    const r=cv.toDataURL('image/webp',.82);g.getExtension('WEBGL_lose_context')?.loseContext();return r
   },{data,frag,show,W,H,spp})
   fs.writeFileSync(path.join(out,name+'.webp'),Buffer.from(url.split(',')[1],'base64'))
   console.log(name,data.prims.length/16,'shapes',((Date.now()-t)/1000).toFixed(1)+'s',Math.round(fs.statSync(path.join(out,name+'.webp')).size/1024)+'kB')
  }
  // contact sheet
  const list=fs.readdirSync(out).filter(f=>f.endsWith('.webp'))
  await page.setViewportSize({width:1500,height:300})
  await page.setContent('<body style="margin:0;background:#222;display:grid;grid-template-columns:repeat(3,1fr);gap:6px;font:14px sans-serif;color:#fff">'+list.map(f=>`<div>${f}<br><img style="width:77%;vertical-align:top" src="data:image/webp;base64,${fs.readFileSync(path.join(out,f)).toString('base64')}"> <img style="width:78px;height:78px;object-fit:cover;border-radius:12px" src="data:image/webp;base64,${fs.readFileSync(path.join(out,f)).toString('base64')}"></div>`).join(''))
  await page.screenshot({path:path.join(out,'sheet.png'),fullPage:true})
 }finally{await b.close()}
})()
