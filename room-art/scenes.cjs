// Rooms from plain shapes. Metres, y up, back wall at z=0, camera in front (+z).
const lin=h=>[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4})
const PAT={plain:0,boards:1,tiles:2,wood:3,cloth:4,stripes:5,wall:6,window:7,rug:8,print:9,rough:10,dots:11,pleats:12,sky:13}
function room({eye=[1.0,1.45,5.4],at=[0,1.05,0],fov=36,env='#8d8a92',envK=.55,expo=1.05}={}){
  const prims=[],mats=[],index=new Map(),lights=[]
  const mat=(color,o={})=>{
    const key=JSON.stringify([color,o])
    if(!index.has(key)){
      index.set(key,mats.length/16)
      const e=o.glow?lin(o.glow).map(v=>v*(o.k??1)):[0,0,0]
      mats.push(...lin(color),PAT[o.pat||'plain'],...(o.b2?lin(o.b2).map(v=>v*(o.k??1)):lin(o.b||color)),o.s??1,...e,0,o.rough??.75,o.spec??.03,o.metal?1:0,o.ratio??1)
    }
    return index.get(key)
  }
  const quat=(x=0,y=0,z=0)=>{const d=Math.PI/360,[a,b,c]=[x*d,y*d,z*d],[sx,cx,sy,cy,sz,cz]=[Math.sin(a),Math.cos(a),Math.sin(b),Math.cos(b),Math.sin(c),Math.cos(c)]
    return [sx*cy*cz+cx*sy*sz,cx*sy*cz-sx*cy*sz,cx*cy*sz+sx*sy*cz,cx*cy*cz-sx*sy*sz]}
  let O={x:0,y:0,z:0,ry:0}
  const push=(t,x,y,z,h,m,o={})=>{
    if(O.ry){const a=O.ry*Math.PI/180;[x,z]=[x*Math.cos(a)+z*Math.sin(a),-x*Math.sin(a)+z*Math.cos(a)]}
    const r=[o.rx||0,(o.ry||0)+O.ry,o.rz||0]
    prims.push(t,o.clear?1:0,r.some(Boolean)?1:0,m,x+O.x,y+O.y,z+O.z,o.r||0,...h,0,...quat(...r))
  }
  const k={mat,
    // x and z are the middle, y the lower edge
    box:(x,y,z,w,h,d,m,o={})=>push(o.r?1:0,x,y+h/2,z,[w/2,h/2,d/2],m,o),
    cyl:(x,y,z,r,h,m,o={})=>push(2,x,y+h/2,z,[r,h/2,o.top??r],m,{r:.004,...o}),
    ball:(x,y,z,rx,ry,rz,m,o={})=>push(3,x,y,z,[rx,ry,rz],m,o),
    ring:(x,y,z,R,r,m,o={})=>push(4,x,y,z,[R,r,0],m,o),
    shade:(x,y,z,r,h,top,m,o={})=>push(5,x,y+h/2,z,[r,h/2,top],m,{clear:1,...o}),
    light:(x,y,z,c,power,r=.05)=>lights.push({p:[x,y,z,r],c:lin(c).map(v=>v*power)}),
    group:(x,y,z,ry,f)=>{const old=O;O={x,y,z,ry};f();O=old}}
  const warm='#ffd3a0'
  // ready-made pieces
  k.shell=(wall,floor,{w=6.4,h=2.7,d=5,ceil='#e8e2d8',left=true,right=true}={})=>{
    k.box(0,-.1,d/2,w,.1,d,floor);k.box(0,0,-.05,w,h,.1,wall)
    if(left)k.box(-w/2-.05,0,d/2,.1,h,d,wall);if(right)k.box(w/2+.05,0,d/2,.1,h,d,wall)
    k.box(0,h,d/2,w,.1,d,mat(ceil))
    const base=mat('#e9e4da',{rough:.5,spec:.04});k.box(0,0,.008,w,.09,.016,base)
    if(left)k.box(-w/2+.008,0,d/2,.016,.09,d,base);if(right)k.box(w/2-.008,0,d/2,.016,.09,d,base)
  }
  k.window=(x,y,w,h,{curtain,sky='#2f4a86',low='#f0a878',power=1.1}={})=>{
    const f=mat('#ece7dd',{rough:.45,spec:.04})
    k.box(x,y,.004,w,h,.01,mat('#000000',{pat:'window',b2:sky,glow:low,k:power}))
    k.box(x,y-.03,.03,w+.12,.05,.06,f);k.box(x,y+h-.02,.03,w+.12,.05,.06,f)
    for(const s of [-1,1])k.box(x+s*(w/2+.02),y,.03,.05,h,.06,f)
    k.box(x,y,.025,.035,h,.05,f);k.box(x,y+h*.62,.022,w,.03,.045,f);k.box(x,y-.05,.09,w+.2,.03,.18,f)
    if(curtain){
      const c=mat(curtain,{pat:'cloth',rough:.95})
      for(const s of [-1,1])for(let i=0;i<6;i++)k.cyl(x+s*(w/2+.36-i*.062),.03,.13+.022*(i%2),.043,y+h+.12,c,{r:.01})
      k.cyl(x,y+h+.17,.13,.012,.001,mat('#2b2724'));k.box(x,y+h+.165,.13,w+1,.022,.022,mat('#3a332d',{rough:.4,spec:.1}),{r:.01})
    }
  }
  k.pendant=(x,y,z,color='#f3e3c8',{r=.17,power=2.6,h=.19,top=.06,ceil=2.7}={})=>{
    k.cyl(x,y+h,z,.005,ceil-y-h,mat('#2b2724'),{clear:1})
    k.shade(x,y,z,r,h,top,mat(color,{glow:'#ffc98a',k:.7,rough:.8}));k.ball(x,y+.07,z,.045,.05,.045,mat('#fff2d8',{glow:'#ffd9a0',k:7}),{clear:1})
    k.light(x,y+.03,z,warm,power,.05)
  }
  k.globe=(x,y,z,r=.13,power=2.4,ceil=2.7)=>{
    if(ceil>y)k.cyl(x,y+r,z,.005,ceil-y-r,mat('#2b2724'),{clear:1})
    k.ball(x,y,z,r,r,r,mat('#fff0d6',{glow:'#ffcf94',k:2.6}),{clear:1});k.light(x,y,z,warm,power,r*.9)
  }
  k.tableLamp=(x,y,z,color='#f2dcba',{s=1,power=.75,foot='#8a5a3c'}={})=>{
    k.cyl(x,y,z,.055*s,.02,mat(foot,{rough:.4,spec:.06}));k.ball(x,y+.1*s,z,.062*s,.085*s,.062*s,mat(foot,{rough:.35,spec:.07}));k.cyl(x,y+.17*s,z,.008,.06*s,mat('#c9a26b',{rough:.3,metal:1}))
    k.shade(x,y+.21*s,z,.125*s,.17*s,.085*s,mat(color,{glow:'#ffc27c',k:1.15,rough:.9}));k.light(x,y+.29*s,z,warm,power,.04)
  }
  k.floorLamp=(x,z,color='#f2dcba',{h=1.55,power=1.5}={})=>{
    const m=mat('#2a2725',{rough:.4,spec:.08});k.cyl(x,0,z,.14,.02,m);k.cyl(x,.02,z,.011,h-.1,m)
    k.shade(x,h-.12,z,.21,.27,.15,mat(color,{glow:'#ffc27c',k:1.15,rough:.9}));k.light(x,h+.02,z,warm,power,.05)
  }
  k.plant=(x,y,z,{s=1,pot='#c98a5e',leaf='#4d7a4a',n=15,seed=1}={})=>{
    k.cyl(x,y,z,.095*s,.19*s,mat(pot,{rough:.6,spec:.03}),{top:.125*s,r:.012});k.cyl(x,y+.17*s,z,.11*s,.021*s,mat('#3a2a20'))
    const R=i=>{const v=Math.sin((i+1)*127.1*seed)*43758.5453;return v-Math.floor(v)}
    for(let i=0;i<n;i++){
      const a=i*137.5+R(i)*30,t=18+R(i+40)*48,l=(.2+.17*R(i+80))*s,q=a*Math.PI/180,e=t*Math.PI/180
      const cx=x+Math.sin(q)*Math.sin(e)*l*.95,cz=z+Math.cos(q)*Math.sin(e)*l*.95,cy=y+.19*s+Math.cos(e)*l*.95
      k.ball(cx,cy,cz,.058*s,l,.012*s,mat(i%3?leaf:'#6c9a5c',{rough:.45,spec:.05}),{rx:t,ry:a})
    }
  }
  k.picture=(x,y,w,h,a,b,frame='#c9a26b')=>{k.box(x,y,.018,w,h,.03,mat(frame,{rough:.4,spec:.05}));k.box(x,y+.02,.032,w-.04,h-.04,.006,mat('#efe9dd'));k.box(x,y+.06,.036,w-.12,h-.12,.006,mat(a,{pat:'print',b}))}
  k.books=(x,y,z,n,{seed=1,d=.17,colors=['#a5563a','#d9a441','#48645f','#e3d8c3','#6d4b5e','#2f4858']}={})=>{
    for(let i=0,p=x;i<n;i++){const v=Math.abs(Math.sin((i+2)*91.7*seed)),w=.022+.02*v,h=.19+.075*Math.abs(Math.sin((i+5)*37.3*seed));k.box(p+w/2,y,z,w-.002,h,d,mat(colors[(i*3+Math.floor(v*7))%colors.length],{rough:.7}),{r:.003});p+=w}
  }
  k.chair=(x,z,ry,seat='#b9744b',wood='#8a5f3f')=>k.group(x,0,z,ry,()=>{
    const m=mat(wood,{pat:'wood',b:'#6d472d',rough:.5,spec:.04})
    for(const a of [-1,1])for(const b of [-1,1])k.cyl(a*.18,0,b*.18,.014,.45,m,{top:.018})
    k.box(0,.44,0,.45,.05,.44,mat(seat,{pat:'cloth',rough:.9}),{r:.022});for(const a of [-1,1])k.cyl(a*.18,.45,-.2,.014,.4,m,{rx:-6});k.box(0,.68,-.235,.44,.2,.03,m,{r:.014,rx:-6})
  })
  k.done=()=>({prims,mats,lights,eye,at,fov,env:lin(env).map(v=>v*envK),expo})
  return k
}
const cushion=(k,x,y,z,color,o={})=>k.box(x,y,z,.42,.4,.13,k.mat(color,{pat:'cloth',rough:.95,...(o.m||{})}),{r:.06,rx:-16,...o})
const oak={pat:'boards',b:'#8f6540',s:.15,rough:.42,spec:.045}

module.exports={
  living(){
    const k=room({eye:[.9,1.4,5.3],at:[-.02,.98,0],envK:.8,expo:1.45}),m=k.mat
    k.shell(m('#b98d6a',{pat:'wall'}),m('#b98a5c',oak))
    k.window(-2.15,.75,1.15,1.45,{curtain:'#e5d6bf'})
    const s=m('#5f7370',{pat:'cloth',rough:.95})
    k.box(0,.12,.55,2.2,.3,.85,s,{r:.05});k.box(0,.3,.24,2.2,.55,.24,s,{r:.09})
    for(const a of [-1,1]){k.box(a*1.1,.12,.56,.22,.52,.9,s,{r:.08});k.box(a*.5,.38,.64,.97,.17,.7,s,{r:.06});k.box(a*.5,.5,.36,.93,.4,.18,s,{r:.08,rx:-10})}
    for(const a of [-1,1])for(const b of [.2,.9])k.cyl(a*1.02,0,b,.02,.13,m('#4a3325'))
    cushion(k,-.72,.54,.56,'#d99a3d',{rz:8});cushion(k,-.34,.53,.6,'#efe3cc',{rz:-6});cushion(k,.72,.54,.56,'#b65f3c',{rz:-9})
    k.box(1.02,.6,.62,.36,.04,.62,m('#efe3cc',{pat:'cloth',rough:1}),{r:.018})
    k.box(0,0,1.75,3,.02,1.9,m('#e4d7c0',{pat:'rug',b:'#a86a45',rough:1}),{r:.008})
    const w=m('#8f6442',{pat:'wood',b:'#6b452b',rough:.4,spec:.05})
    k.cyl(-.1,.36,1.62,.48,.035,w,{r:.012});for(let i=0;i<3;i++)k.cyl(-.1+.32*Math.sin(i*2.1+.4),0,1.62+.32*Math.cos(i*2.1+.4),.017,.36,w)
    k.box(-.26,.395,1.62,.26,.03,.19,m('#a5563a'),{r:.004,ry:14});k.box(-.25,.425,1.62,.23,.025,.17,m('#e8dcc6'),{r:.004,ry:4})
    k.cyl(.1,.395,1.66,.045,.085,m('#f1e9da',{rough:.3,spec:.06}),{r:.01});k.cyl(.02,.395,1.42,.035,.05,m('#d99a3d',{rough:.3,spec:.06}))
    k.floorLamp(1.62,.45,'#f4dfbd',{h:1.6,power:2.3});k.plant(-1.55,0,.5,{s:1.75,pot:'#efe6d6',n:19})
    k.picture(-.42,1.42,.62,.82,'#efe0c5','#d0793f');k.picture(.38,1.5,.5,.66,'#dfe3d8','#5f7f78','#3a332d')
    k.box(2.5,1.05,.13,.95,.035,.24,w,{r:.006});k.books(2.12,1.085,.13,11);k.box(2.5,1.55,.13,.95,.035,.24,w,{r:.006});k.books(2.45,1.585,.13,10,{seed:2});k.tableLamp(2.24,1.585,.13,'#f4dfbd',{s:.72,power:.35})
    return k.done()
  },
  kitchen(){
    const k=room({eye:[-.9,1.5,5],at:[.02,1.16,0],env:'#9a948c',envK:.95,expo:1.6}),m=k.mat
    k.shell(m('#e9dfcd',{pat:'wall'}),m('#c9b79c',{pat:'tiles',b:'#9c8b72',s:.6,rough:.4,spec:.05}))
    const f=m('#86a38a',{rough:.5,spec:.04}),top=m('#c69b6c',{pat:'wood',b:'#97683f',rough:.4,spec:.05}),brass=m('#d6ab66',{metal:1,rough:.28})
    k.box(0,.92,.006,5.2,.56,.012,m('#f3eee4',{pat:'tiles',b:'#d3c9b8',s:.2,ratio:.5,rough:.18,spec:.06}))
    k.box(0,.1,.3,5.2,.78,.58,m('#6f8a74'));k.box(0,0,.26,5.2,.1,.5,m('#33302c'));k.box(0,.88,.32,5.24,.045,.66,top,{r:.008})
    for(let i=0;i<8;i++){const x=-2.27+i*.648;if(i===4)continue
      if(i%3===1)for(let j=0;j<3;j++){k.box(x,.12+j*.255,.6,.63,.245,.03,f,{r:.006});k.box(x,.3+j*.255,.632,.16,.014,.02,brass,{r:.006})}
      else{k.box(x,.12,.6,.63,.755,.03,f,{r:.006});k.box(x+.24*(i%2?-1:1),.62,.632,.014,.16,.02,brass,{r:.006})}}
    const x=-2.27+4*.648,steel=m('#b9b6b0',{metal:1,rough:.32})
    k.box(x,.12,.6,.63,.755,.03,steel,{r:.006});k.box(x,.2,.618,.5,.4,.006,m('#1a1512',{glow:'#ff8a30',k:.32,rough:.1,spec:.08}));k.box(x,.66,.645,.48,.02,.02,steel,{r:.009})
    for(let i=0;i<4;i++)k.cyl(x-.21+i*.14,.77,.625,.02,.02,m('#2b2724'),{rx:90})
    k.box(x,.925,.32,.56,.008,.48,m('#17181a',{rough:.08,spec:.07}))
    k.cyl(x-.12,.933,.24,.1,.13,m('#c65f36',{rough:.25,spec:.06}),{r:.015});k.cyl(x-.12,1.063,.24,.102,.016,m('#c65f36',{rough:.25,spec:.06}));k.ball(x-.12,1.09,.24,.018,.014,.018,brass)
    k.box(x,1.62,.2,.6,.3,.38,m('#ded5c4',{rough:.6}),{r:.01});k.box(x,1.92,.17,.3,.78,.28,m('#ded5c4'),{r:.01});k.light(x,1.58,.24,'#ffd6a0',.35,.04)
    for(const a of [-1.33,1.86]){k.box(a,1.52,.13,1.5,.035,.25,top,{r:.006});k.box(a,1.95,.13,1.5,.035,.25,top,{r:.006});k.box(a,1.505,.12,1.4,.012,.03,m('#ffe6bd',{glow:'#ffc67e',k:5}),{clear:1});k.light(a-.4,1.47,.14,'#ffc98a',.4,.04);k.light(a+.4,1.47,.14,'#ffc98a',.4,.04)}
    const cup=['#efe6d6','#d99a3d','#efe6d6','#8fa79a','#c65f36','#efe6d6']
    cup.forEach((c,i)=>k.cyl(-1.95+i*.13,1.555,.14,.045,.1,m(c,{rough:.3,spec:.05}),{r:.01}));for(let i=0;i<6;i++)k.cyl(-1.0,1.555+i*.014,.14,.105,.012,m(i%2?'#dfe3d8':'#efe6d6',{rough:.3,spec:.05}))
    ;['#d9b98a','#8c5a35','#e8d9b5','#b65f3c'].forEach((c,i)=>{k.cyl(-1.85+i*.2,1.985,.14,.062,.16,m(c,{rough:.2,spec:.06}),{r:.012});k.cyl(-1.85+i*.2,2.145,.14,.064,.03,top)});k.plant(-.86,1.985,.13,{s:.62,n:12})
    for(let i=0;i<5;i++)k.cyl(1.35+i*.14,1.555,.14,.04+.01*(i%2),.12+.05*(i%3),m(['#8fa79a','#efe6d6','#d99a3d','#efe6d6','#6f8a74'][i],{rough:.3,spec:.05}),{r:.012});k.books(2.1,1.555,.14,9,{seed:3});k.plant(1.45,1.985,.13,{s:.55,n:11,seed:3});k.cyl(1.9,1.985,.13,.14,.09,m('#c98a5e',{rough:.4,spec:.05}),{top:.19,r:.01})
    k.box(-.95,.925,.12,.34,.44,.025,m('#a87446',{pat:'wood',b:'#7d5230'}),{r:.012,rx:-7});k.box(-1.05,.925,.17,.24,.32,.02,m('#c69b6c',{pat:'wood',b:'#97683f'}),{r:.01,rx:-9})
    k.cyl(-.5,.925,.42,.15,.06,m('#efe6d6',{rough:.3,spec:.05}),{top:.2,r:.012});[['#d8742c',-.55,.4],['#e0a52e',-.45,.38],['#d8742c',-.48,.49],['#b9402c',-.57,.48]].forEach(([c,a,b])=>k.ball(a,1.01,b,.055,.052,.055,m(c,{rough:.4,spec:.04})))
    k.cyl(-1.75,.925,.2,.02,.3,brass);k.ring(-1.75,1.225,.28,.08,.012,brass,{rz:90});k.box(-1.75,.923,.36,.6,.008,.38,m('#8f8d88',{metal:1,rough:.35}))
    ;['#48642f','#2f3b2a'].forEach((c,i)=>{k.cyl(1.2+i*.11,.925,.2,.036,.2,m(c,{rough:.1,spec:.08}),{r:.01});k.cyl(1.2+i*.11,1.125,.2,.014,.08,m(c,{rough:.1,spec:.08}))});k.cyl(1.6,.925,.24,.075,.15,m('#efe6d6',{rough:.4}),{r:.01});for(let i=0;i<5;i++)k.cyl(1.57+i*.016,1.0,.24,.007,.27,m(i%2?'#a87446':'#c69b6c'),{rz:(i-2)*7})
    return k.done()
  },
  dining(){
    const k=room({eye:[-.9,1.5,5.4],at:[0,1.0,.6],envK:.65,expo:1.12}),m=k.mat
    k.shell(m('#b8725a',{pat:'wall'}),m('#a87b52',oak))
    k.window(1.95,.75,1.2,1.45,{curtain:'#e9d9c2'})
    const w=m('#9a6a44',{pat:'wood',b:'#6f4629',rough:.38,spec:.05})
    k.box(0,.7,1.25,2,.045,.95,w,{r:.014});for(const a of [-1,1])for(const b of [-1,1])k.cyl(a*.86,0,1.25+b*.36,.022,.7,w,{top:.034})
    for(const a of [-.52,.52]){k.chair(a,.68,0,'#dcc9a8');k.chair(a,1.95,180,'#dcc9a8')}k.chair(-1.3,1.25,90,'#dcc9a8');k.chair(1.3,1.25,-90,'#dcc9a8')
    k.box(0,.746,1.25,1.5,.006,.34,m('#efe6d6',{pat:'cloth',rough:1}))
    for(const a of [-.52,.52])for(const b of [.97,1.55]){k.cyl(a,.746,b,.13,.012,m('#f3ece0',{rough:.25,spec:.06}));k.cyl(a,.757,b,.09,.012,m('#8fa79a',{rough:.25,spec:.06}));k.cyl(a+.2,.746,b,.03,.11,m('#d9e0dd',{rough:.08,spec:.12}))}
    k.cyl(0,.75,1.22,.05,.19,m('#efe6d6',{rough:.35,spec:.05}),{top:.035,r:.012});for(let i=0;i<9;i++)k.ball(.13*Math.sin(i*2.4)*(.5+i/14),1.05+.025*(i%4),1.22+.13*Math.cos(i*2.4)*(.5+i/14),.035,.035,.035,m(['#e0a52e','#f0dcc0','#c65f36'][i%3]));for(let i=0;i<6;i++)k.cyl(.04*Math.sin(i),.93,1.22+.04*Math.cos(i),.004,.12,m('#4d7a4a'),{rx:14*Math.cos(i),rz:-14*Math.sin(i)})
    k.pendant(-.5,1.5,1.25,'#e9b160',{r:.2,h:.2});k.pendant(.5,1.5,1.25,'#e9b160',{r:.2,h:.2})
    k.box(-1.35,.12,.25,1.5,.66,.42,w,{r:.01});for(const a of [-.37,.37])k.box(-1.35+a,.15,.465,.71,.6,.02,m('#b98a5c',{pat:'wood',b:'#8f6540',rough:.4,spec:.05}),{r:.006});for(const a of [-1.98,-.72])k.cyl(a,0,.25,.018,.13,m('#2b2724'))
    k.plant(-1.85,.78,.25,{s:.85,pot:'#efe6d6'});k.cyl(-1.25,.78,.25,.05,.3,m('#48645f',{rough:.3,spec:.06}),{top:.03,r:.012});k.tableLamp(-.85,.78,.25,'#f4dfbd',{s:.95,power:.5})
    k.picture(-1.4,1.42,.95,.68,'#efe0c5','#d99a3d');k.picture(-.55,1.5,.5,.62,'#dfe3d8','#48645f','#3a332d')
    return k.done()
  },
  bedroom(){
    const k=room({eye:[.9,1.5,5.3],at:[0,.95,0],env:'#8688a0',envK:.85,expo:1.6}),m=k.mat
    k.shell(m('#6c7690',{pat:'wall'}),m('#b08a63',oak))
    k.window(2.15,.75,1.1,1.45,{curtain:'#d8cfc6'})
    k.box(0,.3,.09,2.05,.95,.1,m('#c89a72',{pat:'cloth',rough:.95}),{r:.045});for(const a of [-.68,0,.68])k.box(a,.35,.15,.66,.86,.07,m('#c89a72',{pat:'cloth',rough:.95}),{r:.034})
    k.box(0,.14,1.15,1.86,.2,2.1,m('#8f6442',{pat:'wood',b:'#6b452b'}),{r:.02});k.box(0,.32,1.15,1.8,.24,2.02,m('#f1ebe0',{pat:'cloth',rough:1}),{r:.08})
    for(const a of [-1,1]){k.box(a*.45,.53,.36,.76,.42,.17,m('#f6f0e6',{pat:'cloth',rough:1}),{r:.08,rx:-24});k.box(a*.4,.53,.56,.58,.36,.14,m(a<0?'#8d6474':'#d6b48a',{pat:'cloth',rough:1}),{r:.065,rx:-28})}
    k.box(0,.45,1.45,1.94,.16,1.5,m('#e6dccd',{pat:'cloth',rough:1}),{r:.07});k.box(0,.5,1.78,1.98,.13,.72,m('#8d6474',{pat:'cloth',rough:1}),{r:.055})
    for(const a of [-1,1]){const x=a*1.33;k.box(x,.16,.27,.5,.36,.4,m('#8f6442',{pat:'wood',b:'#6b452b',rough:.45,spec:.04}),{r:.012});k.box(x,.2,.475,.44,.13,.015,m('#a87b52',{pat:'wood',b:'#7d5230'}),{r:.004});k.box(x,.35,.475,.44,.13,.015,m('#a87b52',{pat:'wood',b:'#7d5230'}),{r:.004});for(const b of [-.19,.19])k.cyl(x+b,0,.27,.014,.17,m('#2b2724'));k.tableLamp(x,.52,.25,'#f7e2c0',{s:1.12,power:1.05,foot:a<0?'#efe6d6':'#efe6d6'})}
    k.box(-1.2,.52,.4,.17,.03,.12,m('#a5563a'),{r:.004,ry:20});k.cyl(1.49,.52,.38,.03,.09,m('#d9e0dd',{rough:.1,spec:.1}))
    k.picture(-.42,1.5,.7,.5,'#e9e2d8','#8d6474');k.picture(.42,1.5,.7,.5,'#efe0c5','#d99a3d')
    k.box(0,0,2.1,3.2,.02,1.7,m('#ddd2c4',{pat:'rug',b:'#8d6474',rough:1}),{r:.008});k.plant(-2.2,0,.5,{s:1.6,pot:'#c98a5e',n:18})
    return k.done()
  },
  kids(){
    const k=room({eye:[-.8,1.35,5.2],at:[.02,.95,0],env:'#a09a94',expo:1.0}),m=k.mat
    k.shell(m('#9cc0b0',{pat:'dots',b:'#f3ead6',s:.34,rough:.9}),m('#cfa878',{...oak,b:'#ab7f50'}))
    k.window(-2.15,.8,1.1,1.35,{curtain:'#f0c75e'})
    const w=m('#f3ece0',{rough:.5,spec:.04}),pine=m('#d8af7c',{pat:'wood',b:'#b98a55'})
    // house bed
    k.box(.35,.14,.55,1.9,.16,.95,pine,{r:.015});k.box(.35,.28,.55,1.82,.17,.88,m('#f6f0e6',{pat:'cloth',rough:1}),{r:.06});k.box(.7,.38,.57,1.2,.12,.94,m('#e58b52',{pat:'stripes',b:'#f3dfc0',s:.16,rough:1}),{r:.05});k.box(-.32,.44,.45,.44,.13,.6,m('#fbf5ea',{pat:'cloth',rough:1}),{r:.06})
    for(const a of [-.6,1.3])for(const b of [.09,1.01])k.box(a,0,b,.055,1.3,.055,pine,{r:.006})
    for(const b of [.09,1.01]){k.box(.35,1.28,b,1.95,.055,.055,pine,{r:.006})};for(const a of [-.6,1.3]){for(const s of [-1,1])k.box(a,1.5,.55+s*.25,.055,.055,.72,pine,{r:.006,rx:s*44})}k.box(.35,1.755,.55,1.95,.055,.055,pine,{r:.006})
    ;['#e2574c','#f0b93a','#5b9bb5','#f3ece0','#7fae5e','#e58b52','#8f6fa8'].forEach((c,i)=>k.box(-.42+i*.255,1.12,1.03,.15,.15,.008,m(c,{pat:'cloth',rough:1}),{rz:45}));k.box(.35,1.27,1.03,1.9,.008,.008,m('#8f6442'))
    // teddy
    const t=m('#a9713f',{pat:'cloth',rough:1}),n=m('#e3bd8b',{pat:'cloth',rough:1});k.group(-.12,.54,.72,-14,()=>{k.ball(0,.13,0,.12,.135,.1,t);k.ball(0,.32,.01,.098,.09,.09,t);k.ball(0,.3,.09,.042,.034,.034,n);k.ball(0,.312,.125,.014,.01,.01,m('#2b1a12'));for(const a of [-1,1]){k.ball(a*.075,.4,0,.036,.036,.02,t);k.ball(a*.036,.342,.088,.01,.01,.008,m('#1b120d',{rough:.1,spec:.08}));k.ball(a*.13,.17,.04,.04,.085,.04,t,{rz:a*35});k.ball(a*.075,.045,.12,.046,.046,.09,t)}k.ball(0,.13,.06,.075,.085,.055,n)})
    k.cyl(.1,.0,2.05,1.0,.018,m('#f3e3c4',{pat:'cloth',rough:1}));k.cyl(.1,.004,2.05,.72,.018,m('#e9a65c',{pat:'cloth',rough:1}));k.cyl(.1,.008,2.05,.42,.018,m('#f3e3c4',{pat:'cloth',rough:1}))
    ;[['#e2574c',-.35,1.75,0,8],['#5b9bb5',-.22,1.77,0,-6],['#f0b93a',-.29,1.76,.12,14],['#7fae5e',.35,1.95,0,25],['#f0b93a',.5,1.8,0,-10]].forEach(([c,a,b,y,r])=>k.box(a,.026+y,b,.12,.12,.12,m(c,{rough:.45,spec:.04}),{r:.012,ry:r}))
    ;['#e2574c','#f0b93a','#7fae5e','#5b9bb5'].forEach((c,i)=>k.ring(.78,.06+i*.055,1.75,.1-i*.017,.03,m(c,{rough:.4,spec:.05})));k.ball(.78,.28,1.75,.035,.035,.035,m('#f3ece0'))
    k.ball(-.75,.14,1.55,.14,.14,.14,m('#5b9bb5',{pat:'stripes',b:'#f3ece0',s:.13,rough:.4,spec:.04}),{rz:25})
    // shelf
    k.box(2.05,0,.2,.9,.03,.34,w);for(const y of [.42,.84,1.24])k.box(2.05,y,.2,.9,.03,.34,w,{r:.004});for(const a of [1.6,2.5])k.box(a,0,.2,.03,1.27,.34,w,{r:.004});k.box(1.83,.03,.22,.36,.3,.28,m('#e58b52',{pat:'cloth',rough:1}),{r:.03});k.box(2.26,.03,.22,.36,.3,.28,m('#5b9bb5',{pat:'cloth',rough:1}),{r:.03});k.books(1.66,.45,.2,12,{colors:['#e2574c','#f0b93a','#5b9bb5','#7fae5e','#f3ece0']});k.books(1.66,.87,.2,8,{seed:3,colors:['#e2574c','#f0b93a','#5b9bb5','#7fae5e','#f3ece0']});k.ball(2.28,.95,.2,.08,.08,.08,m('#f0b93a'))
    // moon lamp
    k.ball(1.85,1.42,.2,.14,.14,.14,m('#fff3d8',{glow:'#ffd08a',k:2.8}),{clear:1});k.light(1.85,1.42,.24,'#ffcf90',1.0,.13);k.globe(-.55,2.12,1.0,.17,2.7);k.plant(2.28,1.27,.2,{s:.55,pot:'#f3ece0',n:11})
    return k.done()
  },
  bath(){
    const k=room({eye:[.95,1.5,5],at:[.08,1.02,0],env:'#90a0a4',expo:1.0}),m=k.mat,chrome=m('#d6ab66',{metal:1,rough:.22}),white=m('#f5f2ec',{rough:.12,spec:.06})
    k.shell(m('#e6dfd2',{pat:'wall'}),m('#d9d2c5',{pat:'tiles',b:'#a9a091',s:.45,rough:.35,spec:.05}))
    k.box(0,0,.01,6.4,1.45,.02,m('#3f7f80',{pat:'tiles',b:'#cfd9d4',s:.15,rough:.13,spec:.07}));k.box(0,1.45,.02,6.4,.035,.05,m('#e9e2d4',{rough:.3,spec:.05}),{r:.008})
    // tub
    k.box(-.75,.04,.72,1.8,.58,.86,white,{r:.17});k.box(-.75,.575,.72,1.62,.05,.68,m('#cfe3e2',{rough:.05,spec:.09}),{r:.02});for(const [a,b,c,d] of [[-.75,.32,1.86,.09],[-.75,1.12,1.86,.09]])k.box(a,.57,b,c,.07,d,white,{r:.032});for(const a of [-1.63,.13])k.box(a,.57,.72,.1,.07,.86,white,{r:.032})
    for(let i=0;i<34;i++){const a=i*2.399,r=.05+.0088*i;k.ball(-1.12+r*Math.cos(a)*1.45,.632,.72+r*Math.sin(a)*.8,.055+.02*(i%3),.04+.014*(i%4),.055,m('#fbfaf6',{rough:.6}))}
    k.cyl(-.75,.64,.12,.016,.32,chrome);k.cyl(-.75,.94,.12,.013,.17,chrome,{rx:90});k.cyl(-.75,.86,.3,.013,.1,chrome);for(const a of [-1,1])k.cyl(-.75+a*.1,.7,.1,.022,.06,chrome,{rx:90})
    k.box(-.32,.64,.72,.16,.025,.98,m('#a87446',{pat:'wood',b:'#7d5230'}),{r:.006});k.cyl(-.32,.665,.62,.035,.08,m('#f4e3c4',{glow:'#ffb35c',k:.6}));k.ball(-.32,.765,.62,.01,.022,.01,m('#fff',{glow:'#ffcf80',k:12}),{clear:1});k.light(-.32,.8,.62,'#ffb060',.16,.02);k.box(-.32,.665,.86,.1,.035,.07,m('#e8cfa8'),{r:.012})
    // vanity
    const w=m('#a87446',{pat:'wood',b:'#7d5230',rough:.4,spec:.05});k.box(1.12,.38,.3,1.15,.42,.5,w,{r:.01});k.box(1.12,.585,.555,1.1,.006,.01,m('#4a3020'));for(const y of [.5,.7])k.box(1.12,y,.56,.26,.014,.02,chrome,{r:.006});k.box(1.12,.8,.3,1.2,.035,.54,m('#efe9de',{rough:.25,spec:.05}),{r:.008});k.cyl(1.12,.835,.32,.17,.13,white,{top:.23,r:.02});k.cyl(1.12,.955,.32,.2,.012,m('#d5d2cb',{rough:.2}));k.cyl(1.12,.835,.1,.014,.27,chrome);k.cyl(1.12,1.03,.16,.012,.14,chrome,{rx:90})
    k.cyl(1.12,1.24,.045,.36,.03,chrome,{rx:90});k.cyl(1.12,1.243,.066,.342,.014,m('#c9d2d2',{metal:1,rough:.02}),{rx:90})
    for(const a of [-1,1]){k.cyl(1.12+a*.52,1.52,.05,.012,.09,chrome,{rx:90});k.ball(1.12+a*.52,1.62,.11,.085,.085,.085,m('#fff0d6',{glow:'#ffd6a0',k:3}),{clear:1});k.light(1.12+a*.52,1.62,.13,'#ffcf98',.95,.08)}
    ;[['#c98a5e',.1],['#efe6d6',.15],['#48645f',.12]].forEach(([c,h],i)=>k.cyl(.64+i*.085,.835,.24,.032,h,m(c,{rough:.3,spec:.06}),{r:.01}));k.plant(1.58,.835,.24,{s:.6,n:12,pot:'#efe6d6'})
    for(let i=0;i<3;i++)k.box(1.12,.06+i*.085,.32,.42,.08,.3,m(['#efe6d6','#d99a3d','#8fb3ae'][i],{pat:'cloth',rough:1}),{r:.034})
    for(let i=0;i<9;i++)k.box(-2.3,.85+i*.13,.09,.5,.025,.025,chrome,{r:.011});for(const a of [-1,1])k.box(-2.3+a*.25,.78,.07,.025,1.2,.025,chrome,{r:.011});k.box(-2.3,1.02,.12,.4,.55,.05,m('#e8b05a',{pat:'cloth',rough:1}),{r:.02})
    k.box(-.3,0,1.85,1.3,.03,.75,m('#e9dcc6',{pat:'cloth',rough:1}),{r:.014});k.picture(-1.05,1.6,.5,.62,'#e9e2d8','#3f7f80');k.picture(-.42,1.6,.5,.62,'#efe0c5','#d0793f');k.plant(-1.95,0,.7,{s:1.35,n:17,pot:'#efe6d6'});k.globe(0,2.35,1.6,.16,1.7)
    return k.done()
  },
  toilet(){
    const k=room({eye:[.75,1.35,4.2],at:[0,.98,0],env:'#9a9690'}),m=k.mat,brass=m('#d6ab66',{metal:1,rough:.22}),white=m('#f6f3ee',{rough:.1,spec:.06})
    k.shell(m('#d8a27c',{pat:'wall'}),m('#ded6c8',{pat:'tiles',b:'#aaa090',s:.3,rough:.35,spec:.05}),{w:3.6,d:4.4})
    k.box(0,0,.08,3.6,1.12,.16,m('#ece4d6',{pat:'tiles',b:'#c4b8a5',s:.22,ratio:.5,rough:.15,spec:.06}));k.box(0,1.12,.09,3.6,.035,.2,m('#a87446',{pat:'wood',b:'#7d5230',rough:.4,spec:.05}),{r:.006})
    k.ball(0,.3,.46,.19,.2,.3,white);k.box(0,.12,.24,.3,.3,.2,white,{r:.06});k.box(0,.39,.44,.385,.035,.54,white,{r:.017});k.box(0,.425,.43,.375,.025,.52,m('#fbf9f5',{rough:.12,spec:.06}),{r:.012})
    k.box(0,.84,.165,.25,.16,.014,brass,{r:.006});k.box(-.055,.86,.174,.1,.12,.008,m('#e7c58c',{metal:1,rough:.15}),{r:.003});k.box(.06,.86,.174,.1,.12,.008,m('#e7c58c',{metal:1,rough:.15}),{r:.003})
    k.cyl(.48,.72,.23,.055,.11,white,{rz:90,r:.012});k.box(.48,.8,.2,.15,.012,.09,brass,{r:.005});k.cyl(-.42,0,.32,.05,.3,m('#efe6d6',{rough:.4}),{r:.012});k.cyl(-.42,.3,.32,.008,.16,brass)
    k.plant(-.42,1.155,.1,{s:.72,n:14,pot:'#efe6d6'});k.cyl(.3,1.155,.1,.04,.12,m('#48645f',{rough:.3,spec:.06}),{r:.012});k.cyl(.42,1.155,.1,.033,.07,m('#f4e3c4',{glow:'#ffb35c',k:.5}));k.ball(.42,1.245,.1,.009,.02,.009,m('#ffffff',{glow:'#ffcf80',k:10}),{clear:1})
    k.picture(0,1.45,.48,.6,'#efe0c5','#48645f');k.box(1.2,.7,.4,.46,.14,.44,white,{r:.05});k.box(1.2,.835,.42,.36,.012,.32,m('#d5d2cb',{rough:.2}),{r:.005});k.cyl(1.2,.84,.24,.012,.16,brass);k.cyl(1.2,.99,.3,.011,.12,brass,{rx:90});k.cyl(1.2,1.3,.03,.26,.02,brass,{rx:90});k.cyl(1.2,1.302,.045,.245,.014,m('#c9d2d2',{metal:1,rough:.02}),{rx:90})
    k.box(1.2,0,.4,.4,.5,.36,m('#a87446',{pat:'wood',b:'#7d5230'}),{r:.01});k.box(1.2,.5,.4,.32,.13,.28,m('#efe6d6',{pat:'cloth',rough:1}),{r:.05});k.box(-1.25,.7,.2,.3,.6,.05,m('#8fa79a',{pat:'cloth',rough:1}),{r:.02})
    for(const a of [-.68,.68]){k.cyl(a,1.6,.05,.012,.09,brass,{rx:90});k.ball(a,1.7,.12,.1,.1,.1,m('#fff0d6',{glow:'#ffd6a0',k:2.8}),{clear:1});k.light(a,1.7,.15,'#ffcf98',.85,.09)}
    k.box(0,0,1.15,.8,.025,.55,m('#c65f36',{pat:'cloth',rough:1}),{r:.011});return k.done()
  },
  hall(){
    const k=room({eye:[.85,1.45,5.1],at:[0,1.08,0]}),m=k.mat,w=m('#a87446',{pat:'wood',b:'#7d5230',rough:.42,spec:.05})
    k.shell(m('#d3a350',{pat:'wall'}),m('#b08a63',oak))
    // front door
    const d=m('#48645f',{rough:.5,spec:.04}),fr=m('#efe9de',{rough:.5,spec:.04});k.box(-1.62,0,.02,1.02,2.12,.06,d,{r:.004});for(const y of [.16,.82,1.48])k.box(-1.62,y,.055,.72,.52,.02,m(y>1.4?'#ffd9a0':'#567570',y>1.4?{glow:'#e8a45e',k:.6,rough:.2}:{rough:.5,spec:.04}),{r:.008});for(const a of [-1,1])k.box(-1.62+a*.57,0,.035,.1,2.2,.07,fr,{r:.006});k.box(-1.62,2.12,.035,1.24,.1,.07,fr,{r:.006});k.cyl(-1.22,1.02,.1,.012,.13,m('#d6ab66',{metal:1,rough:.25}),{rz:90})
    // bench, coats, mirror
    k.box(.25,.4,.3,1.35,.05,.4,w,{r:.012});k.box(.25,.448,.3,1.26,.07,.36,m('#b65f3c',{pat:'cloth',rough:1}),{r:.03});for(const a of [-1,1])k.box(.25+a*.62,0,.3,.045,.4,.36,w,{r:.008});k.box(.25,.13,.3,1.2,.025,.34,w,{r:.006})
    ;[['#efe6d6',-.12],['#8f5a3a',.18],['#2f4858',.52]].forEach(([c,a])=>{for(const b of [-.055,.055]){k.box(a+b,.155,.32,.09,.07,.26,m(c,{rough:.6}),{r:.032});k.box(a+b,.18,.25,.085,.09,.12,m(c,{rough:.6}),{r:.03})}})
    k.box(.25,1.62,.025,1.5,.13,.03,w,{r:.008});for(let i=0;i<6;i++){k.cyl(-.37+i*.25,1.665,.08,.013,.09,m('#2b2724',{rough:.4,spec:.08}),{rx:90});k.ball(-.37+i*.25,1.665+.045,.13,.02,.02,.012,m('#2b2724',{rough:.4,spec:.08}))}k.box(.25,1.84,.13,1.5,.035,.26,w,{r:.008})
    k.box(-.35,.78,.13,.34,.9,.13,m('#5f7370',{pat:'cloth',rough:1}),{r:.06});for(const a of [-1,1])k.box(-.35+a*.19,.95,.13,.1,.66,.1,m('#5f7370',{pat:'cloth',rough:1}),{r:.045,rz:a*5});k.box(.13,.7,.13,.36,.98,.13,m('#c98a5e',{pat:'cloth',rough:1}),{r:.06});for(const a of [-1,1])k.box(.13+a*.2,.9,.13,.1,.72,.1,m('#c98a5e',{pat:'cloth',rough:1}),{r:.045,rz:a*5});k.box(.63,1.0,.12,.13,.68,.06,m('#efe3cc',{pat:'stripes',b:'#b65f3c',s:.08,rough:1}),{r:.025})
    k.cyl(-.2,1.875,.13,.15,.012,m('#d8b679',{pat:'cloth',rough:1}));k.cyl(-.2,1.885,.13,.09,.09,m('#d8b679',{pat:'cloth',rough:1}),{top:.075,r:.02});k.box(.62,1.875,.13,.4,.2,.22,m('#c69b6c',{pat:'cloth',rough:1}),{r:.03})
    k.cyl(1.7,1.28,.03,.37,.03,w,{rx:90});k.cyl(1.7,1.282,.052,.34,.012,m('#c9d2d2',{metal:1,rough:.02}),{rx:90});k.box(1.7,.76,.18,.95,.035,.3,w,{r:.008});for(const a of [-1,1])for(const b of [.06,.3])k.cyl(1.7+a*.42,0,b,.014,.76,m('#2b2724',{rough:.4,spec:.08}))
    k.tableLamp(2.02,.795,.17,'#f7e2c0',{s:1,power:.8,foot:'#48645f'});k.cyl(1.55,.795,.2,.09,.035,m('#efe6d6',{rough:.35,spec:.05}),{top:.12,r:.01});k.plant(-2.65,0,.5,{s:1.7,n:18,pot:'#efe6d6'})
    k.box(.1,0,1.9,2.6,.018,1.0,m('#e4d7c0',{pat:'rug',b:'#48645f',rough:1}),{r:.007});k.globe(.1,2.22,.95,.17,3)
    k.cyl(1.05,0,.32,.11,.5,m('#48645f',{rough:.5}),{r:.015});k.cyl(1.03,.3,.32,.015,.6,m('#b65f3c'),{rz:5});k.cyl(1.09,.3,.3,.015,.55,m('#2f4858'),{rz:-6})
    return k.done()
  },
  storage(){
    const k=room({eye:[-.7,1.45,4.7],at:[0,1.08,0],env:'#98948e'}),m=k.mat,w=m('#d0a877',{pat:'wood',b:'#ab7f50',rough:.5,spec:.03})
    k.shell(m('#b7b2a6',{pat:'wall'}),m('#a9a59b',{pat:'tiles',b:'#87837a',s:.4,rough:.5,spec:.04}),{w:4.4,d:4.6})
    for(const a of [-1.5,-.02,1.48])for(const b of [.05,.43])k.box(a,0,b,.05,2.25,.05,w,{r:.006});for(const y of [.18,.68,1.18,1.68,2.14])k.box(0,y,.24,3.05,.035,.44,w,{r:.005})
    const crate=(x,y,c,wd=.42)=>{k.box(x,y,.25,wd,.27,.36,m(c,{pat:'cloth',rough:1}),{r:.03});k.box(x,y+.12,.435,.12,.07,.006,m('#f3ece0'))}
    crate(-1.2,.215,'#c98a5e');crate(-.73,.215,'#c98a5e');crate(-.3,.215,'#5f7370',.36);const card=(x,y,wd,h)=>{k.box(x,y,.25,wd,h,.36,m('#c39a69',{rough:.85}),{r:.006});k.box(x,y+h-.001,.25,.055,.003,.362,m('#e3cf9f'));k.box(x,y+h*.6,.432,.055,h*.4,.003,m('#e3cf9f'))};card(.35,.215,.5,.34);card(.95,.215,.56,.26);card(.98,.475,.4,.16)
    for(let i=0;i<9;i++){const c=['#b9402c','#e0a52e','#6f8a3f','#d8742c'][i%4];k.cyl(-1.33+i*.135,.715,.3,.05,.15,m(c,{rough:.15,spec:.06}),{r:.012});k.cyl(-1.33+i*.135,.865,.3,.052,.022,m('#d6ab66',{metal:1,rough:.35}));if(i<8)k.cyl(-1.27+i*.135,.715,.14,.05,.17,m(['#e8d9b5','#8c5a35'][i%2],{rough:.2,spec:.05}),{r:.012})}
    ;[['#b9402c',.17],['#efe6d6',.28],['#b9402c',.39],['#2f4858',.5]].forEach(([c,x],i)=>{k.cyl(x,.715,.28,.048,.12,m(c,{rough:.35,spec:.06}));if(i%2===0)k.cyl(x,.835,.28,.048,.12,m('#e0a52e',{rough:.35,spec:.06}))});k.box(.78,.715,.26,.3,.3,.2,m('#e8d9b5'),{r:.02});k.cyl(1.2,.715,.27,.13,.2,m('#48645f',{rough:.35,spec:.05}),{top:.15,r:.02})
    for(let i=0;i<4;i++)k.box(-1.12,1.215+i*.062,.25,.56,.058,.34,m(['#efe6d6','#8fa79a','#efe6d6','#d99a3d'][i],{pat:'cloth',rough:1}),{r:.026});for(let i=0;i<3;i++)k.box(-.45,1.215+i*.07,.25,.5,.066,.34,m(['#b65f3c','#efe6d6','#5f7370'][i],{pat:'cloth',rough:1}),{r:.03})
    // tool box, bottles
    k.box(.42,1.215,.26,.52,.2,.26,m('#c0392b',{rough:.35,spec:.06}),{r:.02});k.box(.42,1.3,.395,.52,.012,.01,m('#7d2219'));k.box(.42,1.43,.26,.3,.025,.03,m('#2b2724'),{r:.01});for(const a of [-.14,.14])k.box(.42+a,1.41,.26,.025,.04,.03,m('#2b2724'));[['#5b9bb5',.3],['#f0b93a',.26],['#efe6d6',.3],['#7fae5e',.24]].forEach(([c,h],i)=>{k.cyl(.9+i*.14,1.215,.27,.05,h*.75,m(c,{rough:.3,spec:.05}),{r:.015});k.cyl(.9+i*.14,1.215+h*.75,.27,.02,h*.18,m('#efe6d6'))})
    crate(-1.15,1.715,'#5f7370',.5);card(-.45,1.715,.6,.3);crate(.42,1.715,'#c98a5e',.5);crate(1.05,1.715,'#c98a5e',.5)
    // broom and ladder
    k.box(1.92,.1,.12,.03,1.5,.03,m('#c69b6c'),{r:.012,rz:-3});k.box(1.89,.02,.14,.34,.14,.07,m('#d8a23c',{pat:'pleats',s:.02,rough:1}),{r:.01});k.cyl(1.72,0,.75,.15,.27,m('#5b9bb5',{rough:.4,spec:.05}),{top:.18,r:.01})
    for(const a of [-1,1])k.box(-1.88+a*.16,0,.42,.03,1.75,.05,m('#b9b6b0',{metal:1,rough:.4}),{r:.008,rx:-9});for(let i=0;i<5;i++)k.box(-1.88,.28+i*.31,.6-i*.05,.3,.025,.08,m('#b9b6b0',{metal:1,rough:.4}),{r:.008})
    k.globe(0,2.5,1.35,.13,2.6);k.light(-1.2,2.4,1.8,'#ffd6a8',1.1,.1);return k.done()
  },
  office(){
    const k=room({eye:[.85,1.45,5.1],at:[0,1.08,0],env:'#868c90',envK:.85,expo:1.55}),m=k.mat,w=m('#a06f48',{pat:'wood',b:'#744b2c',rough:.4,spec:.05})
    k.shell(m('#527068',{pat:'wall'}),m('#b08a63',oak));k.window(-2.1,.8,1.1,1.4,{curtain:'#d9cbb5'})
    k.box(0,.7,.48,1.9,.045,.8,w,{r:.01});for(const a of [-1,1])for(const b of [.14,.82])k.box(a*.88,0,b,.045,.7,.045,m('#2a2725',{rough:.4,spec:.08}),{r:.006});k.box(.62,.42,.48,.5,.28,.6,w,{r:.008});for(const y of [.44,.57])k.box(.62,y,.785,.46,.115,.012,m('#b98a5c',{pat:'wood',b:'#8f6540'}),{r:.004})
    k.cyl(-.05,.745,.3,.13,.014,m('#2a2725',{rough:.4,spec:.08}));k.box(-.05,.75,.26,.05,.24,.03,m('#2a2725',{rough:.4,spec:.08}));k.box(-.05,.9,.3,.98,.56,.035,m('#1b1c1f',{rough:.3,spec:.05}),{r:.012});k.box(-.05,.92,.319,.945,.52,.004,m('#d99a3d',{pat:'print',b:'#2f5f6a',rough:.2}));k.box(-.05,.92,.322,.945,.52,.003,m('#000000',{pat:'window',b2:'#2d5b78',glow:'#e9a45c',k:.75}))
    k.box(-.08,.745,.68,.46,.018,.15,m('#e9e4da',{rough:.5}),{r:.007});for(let j=0;j<4;j++)k.box(-.08,.763,.628+j*.034,.43,.005,.026,m('#cfc8bb'));k.box(.28,.745,.68,.065,.028,.1,m('#e9e4da',{rough:.4}),{r:.013});k.cyl(-.62,.745,.62,.042,.095,m('#c65f36',{rough:.3,spec:.06}),{r:.01});k.box(-.72,.745,.36,.24,.035,.18,m('#e3d8c3'),{r:.004,ry:8});k.box(-.71,.78,.36,.22,.03,.17,m('#a5563a'),{r:.004,ry:-4})
    // task lamp
    const bl=m('#d99a3d',{rough:.35,spec:.06});k.cyl(.72,.745,.36,.085,.02,bl);k.cyl(.72,.76,.36,.01,.42,bl,{rz:16});k.cyl(.55,1.12,.36,.01,.34,bl,{rz:64});k.shade(.4,1.13,.4,.1,.13,.04,m('#d99a3d',{glow:'#ffb35c',k:.5}),{rz:-14});k.ball(.41,1.16,.4,.035,.035,.035,m('#fff',{glow:'#ffdca8',k:9}),{clear:1});k.light(.41,1.12,.42,'#ffc98c',.85,.04)
    // chair
    const c=m('#c98a5e',{pat:'cloth',rough:.95});k.box(-.12,.44,1.22,.5,.09,.48,c,{r:.04,ry:-18});k.box(-.02,.6,1.44,.46,.5,.08,c,{r:.036,ry:-18,rx:8});k.cyl(-.12,.1,1.22,.022,.35,m('#2a2725',{rough:.4,spec:.08}));for(let i=0;i<5;i++)k.box(-.12+.14*Math.sin(i*1.257),.06,1.22+.14*Math.cos(i*1.257),.035,.03,.3,m('#2a2725',{rough:.4,spec:.08}),{r:.012,ry:i*72})
    for(const [y,x] of [[1.68,0],[2.08,0]])k.box(x,y,.13,1.7,.035,.25,w,{r:.006});k.books(-.8,1.715,.13,16);k.plant(.1,1.715,.13,{s:.55,n:11,pot:'#efe6d6'});k.books(.34,1.715,.13,13,{seed:4});k.books(-.45,2.115,.13,12,{seed:5});k.box(.3,2.115,.13,.34,.17,.2,m('#c98a5e',{pat:'cloth',rough:1}),{r:.02})
    k.box(0,1.668,.12,1.6,.012,.02,m('#ffe6bd',{glow:'#ffc67e',k:4}),{clear:1});k.light(-.5,1.63,.14,'#ffc98a',.38,.04);k.light(.3,1.63,.14,'#ffc98a',.38,.04)
    k.floorLamp(1.75,.5,'#f4dfbd',{h:1.6,power:1.9});k.picture(1.75,1.62,.01,.01,'#efe0c5','#d0793f');k.plant(-1.4,0,.45,{s:1.5,n:17,pot:'#efe6d6'});k.box(0,0,1.55,2.7,.018,1.7,m('#d9cbb5',{pat:'rug',b:'#3f5a55',rough:1}),{r:.007});return k.done()
  },
  laundry(){
    const k=room({eye:[-.8,1.45,4.8],at:[0,1.05,0],env:'#a0a4a8'}),m=k.mat,white=m('#f3f1ec',{rough:.25,spec:.05}),w=m('#c69b6c',{pat:'wood',b:'#97683f',rough:.42,spec:.05}),ch=m('#c9c7c2',{metal:1,rough:.25})
    k.shell(m('#8fb0bd',{pat:'wall'}),m('#ddd7cb',{pat:'tiles',b:'#aca595',s:.33,rough:.35,spec:.05}),{w:5})
    for(const [a,cl] of [[-.68,['#b65f3c','#efe6d6','#d99a3d']],[0.02,['#5f7370','#8fb0bd','#f3ece0']]]){k.box(a,.02,.34,.64,.86,.62,white,{r:.018});k.box(a,.75,.652,.6,.1,.006,m('#dedad2'));k.box(a-.17,.765,.657,.18,.07,.008,white,{r:.003});k.cyl(a+.06,.776,.665,.036,.03,ch,{rx:90});k.box(a+.21,.775,.657,.1,.045,.004,m('#0d1512',{glow:'#ffb35c',k:.8}));
      k.cyl(a,.37,.655,.225,.03,ch,{rx:90,r:.01});k.cyl(a,.372,.672,.185,.02,m('#1d2328',{rough:.05,spec:.09}),{rx:90});cl.forEach((c,i)=>k.ball(a-.07+i*.075,.34+.03*(i%2),.672,.075,.06,.022,m(c,{pat:'cloth',rough:1})))}
    k.box(-.02,.9,.34,2.5,.04,.68,w,{r:.008});k.box(.8,.02,.34,.8,.86,.6,m('#5f8290',{rough:.5,spec:.04}),{r:.006});for(const a of [-1,1]){k.box(.8+a*.2,.06,.645,.38,.8,.02,m('#6d92a1',{rough:.5,spec:.04}),{r:.006});k.box(.8+a*.05,.6,.665,.014,.14,.02,m('#d6ab66',{metal:1,rough:.3}),{r:.006})}
    k.box(-.02,1.6,.14,2.3,.035,.27,w,{r:.006});[['#efe6d6',.3],['#8fa79a',.24],['#e8b05a',.3],['#efe6d6',.2]].forEach(([c,h],i)=>{k.cyl(-1.0+i*.17,1.635,.15,.06,h*.72,m(c,{rough:.35,spec:.05}),{r:.018});k.cyl(-1.0+i*.17,1.635+h*.72,.15,.024,.05,m('#f3ece0'))});for(const a of [.05,.62])k.box(a,1.635,.15,.44,.26,.24,m('#c9a26b',{pat:'pleats',s:.035,rough:1}),{r:.03});k.plant(-.32,1.635,.15,{s:.6,n:12,pot:'#efe6d6'})
    for(let i=0;i<4;i++)k.box(-.75,.94+i*.075,.32,.46,.07,.34,m(['#efe6d6','#b65f3c','#efe6d6','#e8b05a'][i],{pat:'cloth',rough:1}),{r:.032});k.cyl(.1,.94,.33,.2,.22,m('#c9a26b',{pat:'pleats',s:.03,rough:1}),{top:.25,r:.02});for(let i=0;i<5;i++)k.ball(.1+.1*Math.cos(i*1.3),1.17,.33+.1*Math.sin(i*1.3),.12,.07,.1,m(['#f3ece0','#8fb0bd','#efe6d6','#d99a3d','#f3ece0'][i],{pat:'cloth',rough:1}));k.cyl(.88,.94,.15,.014,.26,ch);k.cyl(.88,1.19,.22,.012,.15,ch,{rx:90});k.box(.88,.937,.36,.46,.008,.36,ch)
    k.box(-1.72,0,.4,.5,.55,.42,m('#c9a26b',{pat:'pleats',s:.035,rough:1}),{r:.04});k.box(-1.72,.5,.4,.44,.12,.36,m('#f3ece0',{pat:'cloth',rough:1}),{r:.055})
    k.box(1.75,1.5,.12,.7,.02,.02,m('#2b2724'));for(const [a,c] of [[1.55,'#efe6d6'],[1.78,'#d99a3d'],[2.0,'#5f7370']]){k.box(a,.85,.13,.2,.62,.09,m(c,{pat:'cloth',rough:1}),{r:.04})}
    k.box(0,1.585,.15,2.1,.012,.02,m('#ffe6bd',{glow:'#ffd6a0',k:4}),{clear:1});for(const a of [-.7,0,.7])k.light(a,1.55,.17,'#ffd6a4',.36,.04);k.globe(0,2.3,1.3,.16,2.8);k.box(0,0,1.45,1.7,.02,.8,m('#e4d7c0',{pat:'rug',b:'#5f8290',rough:1}),{r:.008});return k.done()
  },
  garage(){
    const k=room({eye:[1.2,1.5,6.2],at:[0,.98,.6],env:'#8a8e92'}),m=k.mat,glass=m('#141a20',{rough:.04,spec:.1}),red=m('#c8792c',{rough:.12,spec:.07}),dark=m('#1b1c1e',{rough:.6,spec:.04}),ch=m('#cfccc6',{metal:1,rough:.18})
    k.shell(m('#a7a49b',{pat:'wall'}),m('#8b8881',{pat:'rough',b:'#6f6c66',rough:.45,spec:.04}),{w:6.6,d:6})
    // small friendly car from the front
    k.box(0,.3,1.5,1.72,.42,2.5,red,{r:.14});k.box(0,.32,2.6,1.62,.3,.5,red,{r:.13});k.box(0,.66,1.1,1.42,.62,1.5,red,{r:.2});k.box(0,.76,1.72,1.24,.4,.34,glass,{r:.09,rx:-24});for(const a of [-1,1]){k.box(a*.69,.8,1.1,.06,.34,1.1,glass,{r:.03});k.cyl(a*.78,.04,2.2,.29,.2,dark,{rz:90,y:0,r:.05});k.ball(a*.58,.58,2.8,.125,.125,.06,m('#fff3d8',{glow:'#ffd9a0',k:3.2}),{clear:1});k.cyl(a*.58,.44,2.76,.145,.05,ch,{rx:90});k.ball(a*.92,.86,1.75,.1,.07,.05,red);k.light(a*.58,.58,2.95,'#ffd6a0',.35,.08)}
    k.box(0,.3,2.84,1.5,.1,.08,ch,{r:.036});k.box(0,.44,2.85,.6,.1,.03,dark,{r:.012});k.box(0,.3,2.89,.42,.1,.01,m('#f3f1ec'))
    k.box(1.95,.85,.3,1.5,.05,.55,m('#a87446',{pat:'wood',b:'#7d5230'}),{r:.008});for(const a of [-1,1])k.box(1.95+a*.68,0,.3,.07,.85,.45,m('#7d5230'));k.box(1.95,1.15,.02,1.5,.8,.03,m('#c9b08a',{pat:'dots',b:'#7d6a4c',s:.07}));[['#c0392b',1.4],['#e0a52e',1.62],['#48645f',1.84]].forEach(([c,a])=>{k.box(a,1.35,.05,.035,.22,.03,m(c,{rough:.4,spec:.05}),{r:.012});k.box(a,1.57,.05,.022,.22,.015,ch,{r:.005})});k.box(2.25,1.4,.05,.3,.05,.03,m('#8f6442'),{r:.01});k.box(2.25,1.45,.05,.3,.12,.01,ch);k.box(2.35,.9,.3,.44,.22,.28,m('#c0392b',{rough:.35,spec:.06}),{r:.02});k.box(1.65,.9,.3,.34,.12,.24,m('#5f7370',{rough:.5}),{r:.02})
    k.box(-2.05,.75,.2,1.5,.035,.4,m('#a87446',{pat:'wood',b:'#7d5230'}),{r:.006});k.box(-2.05,1.3,.2,1.5,.035,.4,m('#a87446',{pat:'wood',b:'#7d5230'}),{r:.006});k.box(-2.05,.2,.2,1.5,.035,.4,m('#a87446',{pat:'wood',b:'#7d5230'}),{r:.006});for(const a of [-1,1])k.box(-2.05+a*.76,0,.2,.05,1.75,.4,m('#2b2724'),{r:.005});for(const y of [.235,.785,1.335])for(let i=0;i<3;i++)k.box(-2.5+i*.45,y,.22,.4,.26+.05*((i+y*2)%2),.32,m(['#c39a69','#5f7370','#c98a5e','#b8b2a5'][Math.floor(i+y*3)%4],{rough:.85}),{r:.012})
    for(const a of [-1.2,1.2]){k.box(a,2.6,1.3,.12,.05,1.6,m('#fff3dc',{glow:'#ffe2b8',k:3.4}),{clear:1});for(const z of [.8,1.8])k.light(a,2.55,z,'#ffe0b8',1.35,.08)}return k.done()
  },
  outdoor(){
    const k=room({eye:[-1,1.5,5.8],at:[0,1.0,0],env:'#4d6396',envK:.75,expo:1.45}),m=k.mat,w=m('#a87446',{pat:'wood',b:'#7d5230',rough:.55,spec:.03})
    k.box(0,-.1,6,30,.1,14,m('#5b7a45',{pat:'rough',b:'#39552d',rough:1}));k.box(0,0,1.45,5.2,.06,2.9,m('#b98a5c',{pat:'boards',b:'#8f6540',s:.14,rough:.6,spec:.03}))
    k.box(0,0,-3,40,14,.1,m('#000000',{pat:'sky',b2:'#22386f',glow:'#e0a07c',k:.6}))
    for(let i=0;i<26;i++){const x=-4.8+i*.385;k.box(x,0,-.12,.33,1.45,.035,m('#8a5f3f',{pat:'wood',b:'#66432a',rough:.8}),{r:.006})}for(const y of [.35,1.1])k.box(0,y,-.16,10,.09,.03,m('#66432a'))
    for(let i=0;i<34;i++){const x=-4.3+((i*2.63)%8.6),v=Math.abs(Math.sin(i*5.1));if(Math.abs(x)<1.25&&i%3)continue;k.ball(x,.18+.3*v,.12+.1*(i%3),.26+.1*v,.3+.16*v,.2,m(['#4d7a4a','#3f6640','#648f52'][i%3],{pat:'cloth',rough:.9}))}
    for(let i=0;i<22;i++){const x=-3.9+((i*1.87)%7.8);if(Math.abs(x)<1.3)continue;k.ball(x,.55+.22*Math.abs(Math.sin(i*3.3)),.36,.04,.04,.03,m(['#e8b05a','#e58b8b','#f3ece0'][i%3]))}
    for(const s of [-1,1]){k.ball(s*4.6,1.9,-1.6,1.2,1.3,1,m('#36573a',{pat:'cloth',rough:1}));k.cyl(s*4.6,0,-1.6,.12,1,m('#4a3325'))}k.ball(-3.3,1.7,-2,.9,1.0,.7,m('#3f6640',{pat:'cloth',rough:1}))
    const s=m('#e4d9c6',{pat:'cloth',rough:1});k.box(0,.2,.6,1.75,.1,.75,w,{r:.012});k.box(0,.3,.62,1.62,.15,.68,s,{r:.06});for(const a of [-.4,.4])k.box(a,.43,.34,.78,.42,.16,s,{r:.07,rx:-12});for(const a of [-1,1]){k.box(a*.88,.06,.6,.06,.6,.75,w,{r:.01});k.box(a*.88,.64,.6,.1,.03,.8,w,{r:.01})}k.box(0,.55,.23,1.75,.32,.04,w,{r:.01})
    cushion(k,-.55,.45,.55,'#d99a3d',{rz:8});cushion(k,.55,.45,.55,'#b65f3c',{rz:-8});k.cyl(0,.36,1.55,.36,.03,w,{r:.01});for(let i=0;i<3;i++)k.cyl(.24*Math.sin(i*2.1),.06,1.55+.24*Math.cos(i*2.1),.015,.3,m('#2b2724'))
    const lan=(x,y,z,s=1)=>{for(const a of [-1,1])for(const b of [-1,1])k.box(x+a*.07*s,y,z+b*.07*s,.012,.24*s,.012,m('#2b2724'));k.box(x,y,z,.17*s,.015,.17*s,m('#2b2724'));k.box(x,y+.24*s,z,.18*s,.02,.18*s,m('#2b2724'));k.ring(x,y+.29*s,z,.04*s,.006,m('#2b2724'),{rx:90});k.cyl(x,y+.015,z,.036*s,.1*s,m('#fff0d6',{glow:'#ffb866',k:3}),{clear:1});k.light(x,y+.16*s,z,'#ffb35c',.42*s,.03)}
    lan(.05,.39,1.5,.9);lan(-1.35,.06,1.3,1.35);lan(1.5,.06,1.6,1.2);k.cyl(-.2,.39,1.62,.035,.09,m('#efe6d6',{rough:.3}))
    // string of lights
    for(const a of [-2.35,2.35])k.box(a,0,.15,.07,2.45,.07,w,{r:.008});for(let i=0;i<15;i++){const t=i/14*2-1,x=t*2.35,y=1.95+.48*t*t;k.ball(x,y-.05,.2,.036,.046,.036,m('#fff2d8',{glow:'#ffc678',k:9}),{clear:1});k.cyl(x,y,.2,.012,.03,m('#2b2724'),{clear:1});if(i<14){const u=(i+1)/14*2-1,dy=.48*(u*u-t*t),dx=2.35*(u-t);k.box((x+u*2.35)/2,y+.03+dy/2,.2,Math.hypot(dx,dy),.006,.006,m('#2b2724'),{rz:Math.atan2(dy,dx)*180/Math.PI,clear:1})}}
    for(const x of [-1.7,-.6,.6,1.7])k.light(x,1.9+.09*x*x,.28,'#ffc27a',.62,.06);k.plant(-2.0,.06,.75,{s:1.5,n:18});k.plant(1.95,.06,.7,{s:1.3,n:16,seed:2,pot:'#efe6d6'});return k.done()
  },
  neutral(){
    const k=room({eye:[.8,1.4,5],at:[0,1.1,0],envK:.7,expo:1.2}),m=k.mat,w=m('#a87446',{pat:'wood',b:'#7d5230',rough:.42,spec:.05})
    k.shell(m('#8f8a83',{pat:'wall'}),m('#b08a63',oak));k.window(-1.95,.75,1.2,1.45,{curtain:'#ddd2c0'})
    // armchair, side table, lamp
    const c=m('#d99a3d',{pat:'cloth',rough:.95});k.group(-.2,0,.85,16,()=>{k.box(0,.2,0,.72,.2,.7,c,{r:.07});k.box(0,.34,.04,.56,.15,.62,c,{r:.06});k.box(0,.34,-.3,.72,.66,.18,c,{r:.085,rx:-10});for(const a of [-1,1])k.box(a*.36,.22,.02,.15,.4,.7,c,{r:.07});for(const a of [-1,1])for(const b of [-1,1])k.cyl(a*.29,0,b*.28,.014,.21,m('#4a3325'),{top:.022})});k.box(-.2,.52,.82,.4,.36,.12,m('#efe3cc',{pat:'cloth',rough:1}),{r:.055,rx:-18,ry:16})
    k.cyl(.62,.48,.75,.24,.03,w,{r:.01});k.cyl(.62,.02,.75,.018,.47,m('#2b2724'));k.cyl(.62,0,.75,.15,.02,m('#2b2724'));k.box(.56,.51,.78,.2,.03,.15,m('#48645f'),{r:.004,ry:18});k.box(.56,.54,.78,.18,.025,.14,m('#e3d8c3'),{r:.004,ry:6});k.cyl(.73,.51,.7,.036,.08,m('#efe6d6',{rough:.3,spec:.06}),{r:.01})
    k.floorLamp(.98,.42,'#f4dfbd',{h:1.6,power:2.4});k.plant(-1.05,0,.4,{s:1.6,n:18,pot:'#efe6d6'});k.picture(-.2,1.4,.62,.8,'#efe0c5','#48645f');k.picture(.42,1.55,.42,.54,'#e9e2d8','#d0793f','#3a332d')
    k.box(1.85,0,.24,.95,.8,.4,w,{r:.01});for(const y of [.05,.3,.55])k.box(1.85,y,.445,.9,.23,.014,m('#b98a5c',{pat:'wood',b:'#8f6540'}),{r:.005});k.books(1.5,.8,.24,8);k.cyl(2.1,.8,.24,.06,.24,m('#48645f',{rough:.35,spec:.06}),{top:.035,r:.015});k.cyl(0,.0,1.35,1.25,.016,m('#e4d7c0',{pat:'cloth',rough:1}));k.globe(1.5,2.3,1.2,.15,1.3);return k.done()
  }
}
