var gumdropDvisualizer=(()=>{var e,t,r=Object.create,i=Object.defineProperty,o=Object.getOwnPropertyDescriptor,n=Object.getOwnPropertyNames,l=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,u=(t,a,r,l)=>{if(a&&"object"==typeof a||"function"==typeof a)for(let e of n(a))s.call(t,e)||e===r||i(t,e,{get:()=>a[e],enumerable:!(l=o(a,e))||l.enumerable});return t},a=(e,t,a)=>(a=null!=e?r(l(e)):{},u(!t&&e&&e.__esModule?a:i(a,"default",{value:e,enumerable:!0}),e)),c=(e={"external-global-plugin:react"(e,t){t.exports=Spicetify.React}},function(){return t||(0,e[n(e)[0]])((t={exports:{}}).exports,t),t.exports}),m={},Z=(((e,t)=>{for(var a in t)i(e,a,{get:t[a],enumerable:!0})})(m,{default:()=>function(){return w.default.createElement(S,null)}}),a(c())),p=a(c()),v=`#version 300 es
in vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`,d=`#version 300 es
precision highp float;
out vec4 outColor;
uniform vec2 u_resolution;
uniform float u_time;
uniform float u_beat;
uniform float u_beatPhase;
uniform float u_subdivision;
uniform float u_syncConfidence;
uniform float u_bar;
uniform float u_section;
uniform float u_onset;
uniform float u_energy;
uniform float u_brightness;
uniform vec3 u_primary;
uniform vec3 u_secondary;

mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float glow(float d,float p){ return p/max(0.001,d); }
`,W=[{id:"bloom",name:"Bloom",fragment:d+`
void main(){
  vec2 uv=(2.0*gl_FragCoord.xy-u_resolution.xy)/min(u_resolution.x,u_resolution.y);
  uv*=rot(u_time*0.07+u_bar*0.06);
  vec3 col=vec3(0.0);
  float petals=6.0+floor(u_brightness*5.0);
  float a=atan(uv.y,uv.x);
  float r=length(uv);
  float fold=abs(sin(a*petals*0.5+u_time*0.13));
  float ring=abs(r-(0.28+0.11*fold+u_beat*0.055));
  col+=u_primary*glow(ring,0.011+u_energy*0.012);
  col+=u_secondary*glow(abs(r-0.62-u_bar*0.045),0.006);
  col+=mix(u_primary,u_secondary,0.5)*glow(length(uv)-0.05-u_onset*0.08,0.004);
  col*=0.62+0.38*cos(vec3(0.0,2.0,4.0)+r*8.0-u_time);
  col+=u_section*u_primary*0.22*(1.0-r);
  outColor=vec4(pow(max(col,0.0),vec3(0.78)),1.0);
}`},{id:"tunnel",name:"Tunnel",fragment:d+`
void main(){
  vec2 uv=(2.0*gl_FragCoord.xy-u_resolution.xy)/min(u_resolution.x,u_resolution.y);
  float r=length(uv);
  float a=atan(uv.y,uv.x);
  float lockedBeat=u_syncConfidence*pow(max(0.0,1.0-u_beatPhase),6.0);
  float z=1.0/max(0.04,r)+lockedBeat*.24;
  float spokes=abs(sin(a*(5.0+floor(u_brightness*7.0))+z+u_time));
  float rings=abs(sin(z*2.4-u_time*(1.2+u_energy)));
  float field=glow(spokes+0.28*rings,0.018+u_beat*0.018+u_subdivision*.004)/(1.0+z*0.08);
  vec3 col=mix(u_primary,u_secondary,rings)*field;
  col+=u_onset*mix(u_secondary,vec3(1.0),0.25)*0.7/(1.0+r*5.0);
  col*=smoothstep(1.5,0.05,r);
  outColor=vec4(pow(max(col,0.0),vec3(0.72)),1.0);
}`},{id:"aurora",name:"Aurora",fragment:d+`
float hash21(vec2 p){
  p=fract(p*vec2(123.34,456.21));
  p+=dot(p,p+45.32);
  return fract(p.x*p.y);
}
float noise21(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.0-2.0*f);
  return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+vec2(1)),f.x),f.y);
}
float fbm(vec2 p){
  float value=0.0,amp=.5;
  for(int i=0;i<5;i++){
    value+=amp*noise21(p);
    p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;
    amp*=.5;
  }
  return value;
}
void main(){
  vec2 uv=(2.0*gl_FragCoord.xy-u_resolution.xy)/min(u_resolution.x,u_resolution.y);
  vec3 col=vec3(.001,.003,.012);
  float drift=u_time*.038;
  float haze=fbm(vec2(uv.x*.42-drift,uv.y*.34+drift*.3));
  for(float i=0.0;i<3.0;i++){
    float fi=i/2.0;
    float phase=drift*(1.0+fi*.18)+i*2.31;
    float slow=sin(uv.x*(.72+fi*.13)+phase)*.20;
    float fold=sin(uv.x*1.55-phase*.55+sin(uv.x*.48+phase))*0.10;
    float organic=(fbm(vec2(uv.x*.78+phase,fi*5.1))-.5)*.15;
    float center=mix(-.36,.28,fi)+slow+fold+organic;
    float d=uv.y-center;

    // A broad sheet of light, not a glowing line.
    float width=.34+.10*u_energy+.035*sin(i+u_time*.12);
    float sheet=exp(-(d*d)/(width*width));
    float lowerFade=smoothstep(.58,-.28,d);
    float upperFade=smoothstep(.72,.02,d);
    sheet*=mix(lowerFade,upperFade,.2);

    // Fine vertical curtains live inside the large shape.
    float rays=fbm(vec2(uv.x*5.8-phase*1.7,i*3.7));
    rays=pow(smoothstep(.18,.92,rays),1.45);
    float fine=.72+.28*sin(uv.x*34.0+phase*5.0+haze*7.0);
    float density=.34+.66*rays*fine;
    float billow=.72+.28*fbm(vec2(uv.x*1.2-phase,uv.y*.58+i));

    vec3 layer=mix(u_primary,u_secondary,clamp(fi*.62+haze*.28,0.0,1.0));
    float light=sheet*density*billow*(.34+.22*u_energy+.10*u_beat);
    col+=layer*light*(1.0-fi*.17);
    col+=mix(layer,vec3(1.0),.22)*sheet*u_onset*.055;
  }
  float mist=pow(fbm(vec2(uv.x*.5+drift,uv.y*.7-drift*.25)),2.2);
  col+=mix(u_primary,u_secondary,.5)*mist*.075*smoothstep(-1.0,.8,uv.y);
  col*=smoothstep(1.85,.32,length(uv*vec2(.48,.64)));
  outColor=vec4(pow(max(col,0.0),vec3(.68)),1.0);
}`},{id:"orbit",name:"Orbit",fragment:d+`
void main(){
  vec2 uv=(2.0*gl_FragCoord.xy-u_resolution.xy)/min(u_resolution.x,u_resolution.y);
  uv*=rot(u_time*.04);
  vec3 col=vec3(0.0);
  float lockedBeat=u_syncConfidence*pow(max(0.0,1.0-u_beatPhase),6.0);
  for(float i=0.0;i<7.0;i++){
    float fi=i/7.0;
    float a=u_time*(.08+fi*.07)+i*2.399+u_bar*.14;
    float radius=.18+fi*.66+u_beat*.025*sin(i)+lockedBeat*.035;
    vec2 p=vec2(cos(a),sin(a))*radius;
    float d=length(uv-p);
    col+=mix(u_primary,u_secondary,fi)*glow(d,.008+u_onset*.007)*(1.0-fi*.45);
    float arc=abs(length(uv)-radius);
    col+=mix(u_secondary,u_primary,fi)*glow(arc,.0015)*.16;
  }
  col+=mix(u_primary,u_secondary,.5)*glow(length(uv),.006+u_beat*.008);
  outColor=vec4(pow(max(col,0.0),vec3(.72)),1.0);
}`},{id:"prairie",name:"Prairie",fragment:d+`
float prairieHash(float n){ return fract(sin(n*127.17)*43758.5453); }

vec2 prairieBlade(vec2 uv,float cell,float density,float depth,float lockedBeat){
  float seed=prairieHash(cell+depth*911.0);
  float seedB=prairieHash(cell*1.73+depth*317.0);
  float center=(cell+.5+(seed-.5)*.72)/density;
  float rollingGround=
    .055*sin(center*.72+depth*1.8)
    +.024*sin(center*1.9-depth*2.7);
  float base=mix(-.12,-1.08,depth)+rollingGround*(1.0-depth*.55);
  float height=mix(.115,.43,depth)*mix(.65,1.08,seedB);
  float t=(uv.y-base)/height;

  // Prairie wind moves in broad fronts. Beats deepen the gust instead of
  // flashing the image, keeping the field calm and physical.
  float front=sin(uv.x*.82-u_time*.58+depth*1.7);
  float ripple=sin(uv.x*2.35-u_time*1.08+cell*.035);
  float direction=.58+.42*sin(u_time*.16+depth*.38);
  float gust=.034+.082*u_energy+.019*u_bar+.052*lockedBeat+.029*u_onset;
  float wind=gust*(.62+.25*front+.13*ripple)*mix(.5,1.0,direction);
  float bend=(wind+mix(.007,.029,seed))*pow(clamp(t,0.0,1.0),1.52);
  bend+=sin(t*2.2+cell*.07-u_time*.38)*.0075*depth*clamp(t,0.0,1.0);
  float curl=sin(t*3.14159+seed*4.0+u_time*.13)*.0035*depth;
  float distanceToStem=abs(uv.x-center-bend-curl);
  float width=mix(.0007,.0035,depth)*mix(.72,1.25,seed);
  width*=mix(1.0,.18,clamp(t,0.0,1.0));
  float stem=(1.0-smoothstep(width*.25,width,distanceToStem))
    *step(0.0,t)*step(t,1.04);

  vec2 tip=vec2(center+bend+curl,base+height);
  vec2 headUv=(uv-tip)/vec2(mix(.0035,.011,depth),mix(.010,.031,depth));
  headUv*=rot(-.22-(front*.22+seed*.18));
  float seedHead=(1.0-smoothstep(.42,1.0,length(headUv)))
    *smoothstep(.54,.9,seedB)*step(.93,t);
  return vec2(stem,seedHead);
}

void main(){
  vec2 screen=gl_FragCoord.xy/u_resolution.xy;
  vec2 uv=screen*2.0-1.0;
  uv.x*=u_resolution.x/u_resolution.y;
  float lockedBeat=u_syncConfidence*pow(max(0.0,1.0-u_beatPhase),6.0);

  float skyFade=smoothstep(-.95,.92,uv.y);
  vec3 dusk=mix(u_primary*.018,u_secondary*.075,skyFade);
  vec3 col=vec3(.002,.003,.004)+dusk;
  float horizon=exp(-pow((uv.y+.08)*4.2,2.0));
  col+=mix(u_primary,u_secondary,.42)*horizon*(.018+.035*u_section);

  // Soft field contours establish the distant scale before individual grass
  // becomes visible. They remain prairie rolls rather than mountain silhouettes.
  float farHill=-.08
    +.075*sin(screen.x*6.28318*1.08+u_time*.018)
    +.025*sin(screen.x*6.28318*2.35-1.3);
  float middleHill=-.24
    +.105*sin(screen.x*6.28318*.82-1.8)
    +.035*sin(screen.x*6.28318*1.85+.8);
  float farField=smoothstep(farHill+.018,farHill-.018,uv.y);
  float middleField=smoothstep(middleHill+.025,middleHill-.025,uv.y);
  col=mix(col,mix(u_secondary,u_primary,.38)*.13,farField*.72);
  col=mix(col,mix(u_primary,u_secondary,.16)*.22,middleField*.78);

  for(float layer=0.0;layer<6.0;layer++){
    float depth=layer/5.0;
    float density=mix(86.0,42.0,depth);
    float cell=floor(uv.x*density);
    float stems=0.0;
    float heads=0.0;
    for(float neighbor=-1.0;neighbor<=1.0;neighbor++){
      vec2 blade=prairieBlade(uv,cell+neighbor,density,depth,lockedBeat);
      stems=max(stems,blade.x);
      heads=max(heads,blade.y);
    }
    float distanceFade=mix(.18,.92,depth);
    vec3 grass=mix(u_secondary*.42,u_primary,depth*.78+.12);
    float gustBand=.5+.5*sin(uv.x*1.28-u_time*.74-depth*1.9);
    grass*=mix(.34,1.0,depth)+u_brightness*.16+gustBand*(.025+.055*u_energy);
    col=mix(col,grass,clamp(stems*distanceFade,0.0,.94));
    col+=mix(grass,u_secondary,.32)*heads*distanceFade*.42;
  }

  float ground=smoothstep(-.55,-1.0,uv.y);
  col+=mix(u_primary,u_secondary,.18)*ground*(.042+.025*u_energy);
  col*=1.0-.23*smoothstep(.58,1.38,length(uv*vec2(.5,.78)));
  outColor=vec4(pow(max(col,0.0),vec3(.72)),1.0);
}`},{id:"bubbles",name:"Bubbles",fragment:d+`
void main(){
  vec2 uv=(2.0*gl_FragCoord.xy-u_resolution.xy)/min(u_resolution.x,u_resolution.y);
  uv*=rot(.2*sin(u_time*.08)+u_bar*.025);
  float scale=5.0+u_brightness*5.0;
  vec2 cell=fract(uv*scale)-.5;
  vec2 id=floor(uv*scale);
  float wave=sin(length(id)*1.7-u_time*(1.0+u_energy)+u_beat*2.0);
  float shape=abs(length(cell)-(.14+.09*wave+.055*u_onset));
  vec3 col=mix(u_primary,u_secondary,.5+.5*sin(id.x*.8+id.y*.6+u_time*.15));
  col*=glow(shape,.007+.006*u_energy);
  col+=u_bar*mix(u_secondary,u_primary,.35)*.12/(.12+length(uv));
  outColor=vec4(pow(max(col,0.0),vec3(.76)),1.0);
}`},{id:"frog-chorus",name:"Frogs",fragment:d+`
float frogHash(float n){ return fract(sin(n*91.73)*43758.5453); }
float frogSegment(vec2 p,vec2 a,vec2 b){
  vec2 pa=p-a,ba=b-a;
  float h=clamp(dot(pa,ba)/dot(ba,ba),0.0,1.0);
  return length(pa-ba*h);
}
float frogEllipse(vec2 p,vec2 scale){
  return length(p/max(scale,vec2(.001)));
}

vec4 frogIsland(vec2 uv,float cell,float density,float depth){
  float seed=frogHash(cell+depth*701.0);
  float seedB=frogHash(cell*1.91+depth*337.0);
  float perspective=mix(.44,1.08,depth);
  float x=(cell+.5+(seed-.5)*.58)/density;
  float waterY=mix(.43,-.73,depth)+(seedB-.5)*.055*perspective;
  vec2 padCenter=vec2(x,waterY);

  float group=step(.56,seed);
  float freePhase=fract(u_time*(.34+.08*seed)+seed);
  float musicPhase=fract(u_beatPhase+group*.5);
  float phase=mix(freePhase,musicPhase,u_syncConfidence);
  float arc=pow(max(0.0,sin(phase*3.14159)),.72);
  float hop=arc*(.07+.13*u_energy+.045*u_onset)*perspective;
  float squash=(pow(max(0.0,1.0-phase),9.0)+pow(max(0.0,phase),16.0))*u_beat;

  vec2 padUv=(uv-padCenter)/vec2(.105,.031)/perspective;
  float padShape=1.0-smoothstep(.88,1.08,length(padUv));
  float notch=step(0.0,padUv.x)
    *(1.0-step(.22,abs(atan(padUv.y,padUv.x))));
  padShape*=1.0-notch;

  vec2 bodyCenter=padCenter+vec2(0.0,(.043+hop)-squash*.008)*perspective;
  vec2 bodyScale=vec2(.046+.006*seed,.037-squash*.004)*perspective;
  float body=1.0-smoothstep(.88,1.1,frogEllipse(uv-bodyCenter,bodyScale));

  vec2 headCenter=bodyCenter+vec2(0.0,.025)*perspective;
  float head=1.0-smoothstep(.86,1.08,frogEllipse(uv-headCenter,vec2(.036,.029)*perspective));
  vec2 leftHaunch=bodyCenter+vec2(-.039,-.014)*perspective;
  vec2 rightHaunch=bodyCenter+vec2(.039,-.014)*perspective;
  float haunches=max(
    1.0-smoothstep(.86,1.08,frogEllipse(uv-leftHaunch,vec2(.025,.022)*perspective)),
    1.0-smoothstep(.86,1.08,frogEllipse(uv-rightHaunch,vec2(.025,.022)*perspective))
  );
  float eyeSpacing=.021*perspective;
  float eyeRadius=.0096*perspective;
  vec2 leftEye=headCenter+vec2(-eyeSpacing,.021*perspective);
  vec2 rightEye=headCenter+vec2(eyeSpacing,.021*perspective);
  float eyes=(1.0-smoothstep(eyeRadius*.65,eyeRadius,length(uv-leftEye)))
    +(1.0-smoothstep(eyeRadius*.65,eyeRadius,length(uv-rightEye)));

  float legSpread=mix(.043,.059,arc)*perspective;
  vec2 leftHip=bodyCenter+vec2(-.028,-.007)*perspective;
  vec2 rightHip=bodyCenter+vec2(.028,-.007)*perspective;
  vec2 leftFoot=bodyCenter+vec2(-legSpread,-.021-.008*arc)*perspective;
  vec2 rightFoot=bodyCenter+vec2(legSpread,-.021-.008*arc)*perspective;
  float legWidth=mix(.0055,.009,depth);
  float legs=1.0-smoothstep(legWidth,legWidth*1.8,min(
    frogSegment(uv,leftHip,leftFoot),
    frogSegment(uv,rightHip,rightFoot)
  ));

  float landing=pow(max(0.0,1.0-min(phase,1.0-phase)*11.0),3.0);
  float rippleDistance=abs(length((uv-padCenter)/vec2(1.0,.33))-(.09+.07*(1.0-landing))*perspective);
  float ripple=(1.0-smoothstep(.0025,.007,rippleDistance))*landing;
  return vec4(padShape,max(max(max(body,head),haunches),legs),clamp(eyes,0.0,1.0),ripple);
}

void main(){
  vec2 screen=gl_FragCoord.xy/u_resolution.xy;
  vec2 uv=screen*2.0-1.0;
  uv.x*=u_resolution.x/u_resolution.y;
  float waterDepth=smoothstep(.95,-1.0,uv.y);
  vec3 deepWater=mix(u_secondary*.075,u_primary*.11,waterDepth);
  vec3 col=vec3(.002,.005,.007)+deepWater;

  float broadWave=sin(
    uv.y*27.0
    +sin(uv.x*1.7-u_time*.16)*1.15
    +u_time*.24
  );
  float crossWave=sin(
    uv.y*43.0
    -sin(uv.x*3.1+u_time*.12)*.68
    -u_time*.31
  );
  float waterBands=.5+.5*(broadWave*.67+crossWave*.33);
  float waveCrests=pow(smoothstep(.3,.96,waterBands),5.0);
  float reflection=.5+.5*sin(
    uv.x*2.2
    +uv.y*9.0
    +sin(uv.y*17.0-u_time*.28)
  );
  vec3 waterLight=mix(u_primary,u_secondary,.56);
  col+=waterLight*waveCrests*(.018+.025*u_brightness+.015*u_energy);
  col+=waterLight*reflection*waterDepth*(.006+.008*u_section);

  for(float layer=0.0;layer<5.0;layer++){
    float depth=layer/4.0;
    float density=mix(8.5,4.7,depth);
    float cell=floor(uv.x*density);
    vec4 island=vec4(0.0);
    for(float neighbor=-1.0;neighbor<=1.0;neighbor++){
      island=max(island,frogIsland(uv,cell+neighbor,density,depth));
    }
    float distanceFade=mix(.28,1.0,depth);
    vec3 padColor=mix(u_primary*.36,u_primary*.78,depth);
    vec3 frogColor=mix(u_secondary*.6,mix(u_primary,u_secondary,.48),depth*.45);
    col=mix(col,padColor,island.x*distanceFade*.86);
    col=mix(col,frogColor,island.y*distanceFade);
    col+=mix(vec3(1.0),u_secondary,.18)*island.z*distanceFade*.78;
    col+=mix(u_secondary,u_primary,.32)*island.w*distanceFade*.22;
  }

  float mist=smoothstep(-.8,.7,uv.y)*smoothstep(1.0,-.15,uv.y);
  col+=mix(u_primary,u_secondary,.5)*mist*.012*(.45+.55*u_section);
  col*=1.0-.28*smoothstep(.58,1.4,length(uv*vec2(.5,.74)));
  outColor=vec4(pow(max(col,0.0),vec3(.72)),1.0);
}`},{id:"wormhole",name:"Wormhole",fragment:d+`
void main(){
  vec2 uv=(2.0*gl_FragCoord.xy-u_resolution.xy)/min(u_resolution.x,u_resolution.y);
  float t=u_time*.22;
  uv+=vec2(sin(t*.7),cos(t*.53))*.075;
  float r=length(uv),a=atan(uv.y,uv.x);
  float depth=log(max(r,.018));
  float lockedBeat=u_syncConfidence*pow(max(0.0,1.0-u_beatPhase),6.0);
  float twist=a*6.0-depth*5.5+t*2.0+lockedBeat*.55;
  float ribs=.5+.5*cos(twist);
  float rings=.5+.5*cos(depth*15.0-t*3.2);
  float mask=smoothstep(.025,.14,r)*smoothstep(1.55,.22,r);
  float light=pow(ribs,.42)*(.22+.78*pow(rings,3.5));
  vec3 col=mix(u_primary,u_secondary,.5+.5*sin(twist*.33+depth));
  col*=light*mask*(.52+.25*u_energy);
  col+=mix(u_secondary,u_primary,.5)*u_beat*.08/(.12+r*2.8);
  outColor=vec4(pow(max(col,0.0),vec3(.72)),1.0);
}`},{id:"star-tunnel",name:"Star Warp",fragment:d+`
float hash12(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
void main(){
  vec2 uv=(2.0*gl_FragCoord.xy-u_resolution.xy)/min(u_resolution.x,u_resolution.y);
  uv*=rot(u_time*.025);
  float r=length(uv),a=atan(uv.y,uv.x)/6.28318+.5;
  vec2 polar=vec2(a*28.0,1.0/max(r,.025)*2.2-u_time*(.55+.25*u_energy));
  vec2 id=floor(polar),cell=fract(polar)-.5;
  float rnd=hash12(id);
  vec2 point=vec2(rnd-.5,fract(rnd*17.31)-.5)*.72;
  float star=smoothstep(.11,.0,length(cell-point)) * step(.58,rnd);
  float trail=smoothstep(.08,0.0,abs(cell.x-point.x))*smoothstep(.5,-.15,cell.y-point.y)*.28;
  vec3 col=mix(u_primary,u_secondary,rnd)*(star+trail)*smoothstep(1.6,.08,r);
  outColor=vec4(pow(max(col,0.0),vec3(.68)),1.0);
}`},{id:"plasma",name:"Lava",fragment:d+`
void main(){
  vec2 uv=(2.0*gl_FragCoord.xy-u_resolution.xy)/min(u_resolution.x,u_resolution.y);
  float t=u_time*(.16+.05*u_energy);
  float p=sin(uv.x*3.1+t)+sin(uv.y*3.7-t*.7);
  p+=sin((uv.x+uv.y)*2.4+t*.43)+sin(length(uv+vec2(sin(t),cos(t))*.35)*6.2-t);
  p*=.25;
  float bands=.5+.5*sin(p*5.5+t*.8);
  vec3 col=mix(u_primary,u_secondary,bands);
  col*=.16+.55*smoothstep(-.7,.9,p)+.12*u_energy;
  col+=mix(u_secondary,u_primary,.35)*(.5+.5*cos(p*9.0+t))*.075;
  col*=smoothstep(1.7,.18,length(uv*.72));
  outColor=vec4(pow(max(col,0.0),vec3(.76)),1.0);
}`},{id:"milkdrop",name:"Milkdrop",fragment:d+`
void main(){
  vec2 uv=(2.0*gl_FragCoord.xy-u_resolution.xy)/min(u_resolution.x,u_resolution.y);
  float t=u_time*.14;
  vec3 col=vec3(0.0);
  for(float i=0.0;i<5.0;i++){
    float fi=i/5.0;
    vec2 p=uv*rot(t*.11+i*.7);
    p+=vec2(sin(p.y*2.2+t+i),cos(p.x*1.8-t*.7+i))*.16;
    float r=length(p);
    float a=atan(p.y,p.x);
    float wave=abs(sin(r*(8.0+i*1.3)-t*2.0+a*(2.0+fi*3.0)));
    float ribbon=smoothstep(.16,.0,abs(wave-(.24+.05*sin(t+i))));
    col+=mix(u_primary,u_secondary,fi)*ribbon*(.13+.11*u_energy);
  }
  float core=.018/(.04+length(uv+vec2(sin(t),cos(t*.8))*.12));
  col+=mix(u_secondary,u_primary,.5)*core*(.5+.3*u_beat);
  col*=smoothstep(1.65,.16,length(uv*.75));
  outColor=vec4(pow(max(col,0.0),vec3(.7)),1.0);
}`},{id:"radial",name:"Radial",fragment:d+`
void main(){
  vec2 uv=(2.0*gl_FragCoord.xy-u_resolution.xy)/min(u_resolution.x,u_resolution.y);
  float r=length(uv),a=atan(uv.y,uv.x);
  float lockedBeat=u_syncConfidence*pow(max(0.0,1.0-u_beatPhase),6.0);
  float petals=5.0+floor(u_brightness*4.0);
  float warp=r+.075*sin(a*petals+u_time*.3)+.035*sin(a*11.0-u_time*.17);
  float rings=.5+.5*cos(warp*28.0-u_time*(1.0+.25*u_energy)-lockedBeat*.8);
  float spokes=.5+.5*cos(a*petals*2.0+sin(r*8.0-u_time*.2));
  vec3 col=mix(u_primary,u_secondary,rings);
  col*=pow(rings,.7)*(.18+.48*spokes)*smoothstep(1.5,.08,r);
  col+=mix(u_secondary,u_primary,.4)*u_bar*.055/(.1+r);
  outColor=vec4(pow(max(col,0.0),vec3(.72)),1.0);
}`}];function f(a,r){if(a?.length){let e=0,t=a.length-1;for(;e<=t;){var l=e+t>>1;a[l].start<=r?e=1+l:t=l-1}return a[Math.max(0,t)]}}function g(e,t,a=8){return Math.exp((t=t,-((e=e)?.duration?Math.min(1,Math.max(0,(t-e.start)/e.duration)):0)*a))}function h(e,t){var a=f(e.beats,t),r=f(e.bars,t),l=f(e.sections,t),i=f(e.segments,t);let o=i?.pitches??[];var n,s=o.length?o.reduce((e,t,a)=>e+t*(a/o.length),0)/Math.max(.001,o.reduce((e,t)=>e+t,0)):.5;return{time:t,beat:g(a,t,7),bar:g(r,t,4),section:g(l,t,1.5),onset:g(i,t,12)*(i?.confidence??.6),energy:(a=t,(r=i)?(t=r.loudness_max??-12,i=r.loudness_start??t-4,n=Math.max(.01,r.loudness_max_time??.2*r.duration),r=(a=a-r.start)<n?i+a/n*(t-i):t-4*Math.max(0,a-n),Math.min(1,Math.max(0,(r+45)/45))):.25),brightness:s,tempo:l?.tempo??e.track?.tempo??120}}function y(e,t,a){t=e.createShader(t);if(e.shaderSource(t,a),e.compileShader(t),e.getShaderParameter(t,e.COMPILE_STATUS))return t;throw new Error(e.getShaderInfoLog(t)||"Shader compile failed")}function j({analysis:c,scene:m,primary:d,secondary:f}){let e=(0,p.useRef)(null);return(0,p.useEffect)(()=>{let s=e.current,u=s?.getContext("webgl2",{antialias:!1,alpha:!1});if(s&&u){let t=u.createProgram();if(u.attachShader(t,y(u,u.VERTEX_SHADER,v)),u.attachShader(t,y(u,u.FRAGMENT_SHADER,W[m].fragment)),u.linkProgram(t),!u.getProgramParameter(t,u.LINK_STATUS))throw new Error(u.getProgramInfoLog(t)||"Shader link failed");let e=u.createBuffer();u.bindBuffer(u.ARRAY_BUFFER,e),u.bufferData(u.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),u.STATIC_DRAW),u.useProgram(t);var a=u.getAttribLocation(t,"position");u.enableVertexAttribArray(a),u.vertexAttribPointer(a,2,u.FLOAT,!1,0,0);let r=e=>u.getUniformLocation(t,e),l={beat:0,bar:0,section:0,onset:0,energy:.35,brightness:.5},i=(e,t,a,r)=>e+(t-e)*(e<t?a:r),o=0,n=()=>{var e=Math.min(devicePixelRatio,2),t=Math.floor(s.clientWidth*e),e=Math.floor(s.clientHeight*e),a=(s.width===t&&s.height===e||(s.width=t,s.height=e),u.viewport(0,0,t,e),Spicetify.Player.getProgress?.()??Spicetify.Player.data?.progress??0),a=h(c,a/1e3);l.beat=i(l.beat,.62*a.beat,.075,.025),l.bar=i(l.bar,.48*a.bar,.05,.018),l.section=i(l.section,.35*a.section,.035,.012),l.onset=i(l.onset,.42*a.onset,.065,.03),l.energy=i(l.energy,a.energy,.025,.012),l.brightness=i(l.brightness,a.brightness,.018,.018),u.uniform2f(r("u_resolution"),t,e),u.uniform1f(r("u_time"),a.time),u.uniform1f(r("u_beat"),l.beat),u.uniform1f(r("u_beatPhase"),0),u.uniform1f(r("u_subdivision"),0),u.uniform1f(r("u_syncConfidence"),0),u.uniform1f(r("u_bar"),l.bar),u.uniform1f(r("u_section"),l.section),u.uniform1f(r("u_onset"),l.onset),u.uniform1f(r("u_energy"),l.energy),u.uniform1f(r("u_brightness"),l.brightness),u.uniform3f(r("u_primary"),...d),u.uniform3f(r("u_secondary"),...f),u.drawArrays(u.TRIANGLES,0,3),o=requestAnimationFrame(n)};return n(),()=>{cancelAnimationFrame(o),u.deleteProgram(t),u.deleteBuffer(e)}}},[c,m,d.join(","),f.join(",")]),p.default.createElement("canvas",{ref:e,className:"visualizer-canvas"})}var _;for(_ of["rememberSettings","scene","colorMode","customPalette","shuffleEnabled","shuffleSeconds","shuffleScenes","shuffleTrigger","transitionMode","fadeSeconds"]){var b,x="gumdrop-visualizer."+_;for(b of["visualify","visualizer","prism"]){var E=b+"."+_;null===localStorage.getItem(x)&&null!==localStorage.getItem(E)&&localStorage.setItem(x,localStorage.getItem(E))}}"lattice"===localStorage.getItem("gumdrop-visualizer.scene")&&localStorage.setItem("gumdrop-visualizer.scene","bubbles");var G=W.map((e,t)=>({item:e,index:t})).sort((e,t)=>(["tunnel","aurora"].indexOf(e.item.id)<0?99:["tunnel","aurora"].indexOf(e.item.id))-(["tunnel","aurora"].indexOf(t.item.id)<0?99:["tunnel","aurora"].indexOf(t.item.id))),q=()=>"false"!==localStorage.getItem("gumdrop-visualizer.rememberSettings");function J(e,t){var a;return e?.rgb&&"number"==typeof e.rgb.r?"#"+[e.rgb.r,e.rgb.g,e.rgb.b].map(e=>Math.round(e).toString(16).padStart(2,"0")).join(""):(a=(e="string"==typeof e?e:e?.toString?.()||"").match(/#?([0-9a-f]{6})(?:[0-9a-f]{2})?/i))?"#"+a[1]:(a=e.match(/rgba?\(\s*(\d+)\D+(\d+)\D+(\d+)/i))?"#"+a.slice(1,4).map(e=>Number(e).toString(16).padStart(2,"0")).join(""):"#"+t.replace("#","")}function Y(e){let t=J(e,"1ed760").slice(1);return[0,2,4].map(e=>parseInt(t.slice(e,e+2),16)/255)}function K(){if(!q())return{primary:"#ff4f9a",secondary:"#5b8cff"};try{return JSON.parse(localStorage.getItem("gumdrop-visualizer.customPalette")||"")}catch{return{primary:"#ff4f9a",secondary:"#5b8cff"}}}function X(){if(!q())return W.map(e=>e.id);try{var e=JSON.parse(localStorage.getItem("gumdrop-visualizer.shuffleScenes")||"").map(e=>"lattice"===e?"bubbles":e);return e.length?e.filter(t=>W.some(e=>e.id===t)):W.map(e=>e.id)}catch{return W.map(e=>e.id)}}function $(e){var t=e?.metadata?.image_xlarge_url||e?.metadata?.image_url,t="string"==typeof t&&t.startsWith("spotify:image:")?"https://i.scdn.co/image/"+t.slice("spotify:image:".length):t;return{title:e?.name||e?.metadata?.title||"Nothing playing",artist:e?.metadata?.artist_name||e?.metadata?.artists||e?.metadata?.album_title||"Spotify",image:t}}function S(){let[e,o]=(0,Z.useState)({kind:"loading"}),[t,n]=(0,Z.useState)(()=>$(Spicetify.Player.data?.item)),[a,s]=(0,Z.useState)(()=>!!Spicetify.Player.data?.isPaused),[r,l]=(0,Z.useState)(q),[i,u]=(0,Z.useState)(()=>{let t=q()?localStorage.getItem("gumdrop-visualizer.scene"):null;var e=W.findIndex(e=>e.id===t);return 0<=e?e:W.findIndex(e=>"tunnel"===e.id)}),[c,m]=(0,Z.useState)(!0),[d,f]=(0,Z.useState)(()=>q()&&localStorage.getItem("gumdrop-visualizer.colorMode")||"album"),[p,v]=(0,Z.useState)(K),[g,h]=(0,Z.useState)(!1),[y,H]=(0,Z.useState)(!1),[_,T]=(0,Z.useState)(()=>q()&&"true"===localStorage.getItem("gumdrop-visualizer.shuffleEnabled")),[b,L]=(0,Z.useState)(()=>q()&&Number(localStorage.getItem("gumdrop-visualizer.shuffleSeconds"))||30),[x,O]=(0,Z.useState)(X),[E,D]=(0,Z.useState)(()=>q()&&localStorage.getItem("gumdrop-visualizer.shuffleTrigger")||"timer"),[S,V]=(0,Z.useState)(()=>q()&&localStorage.getItem("gumdrop-visualizer.transitionMode")||"fade"),[w,U]=(0,Z.useState)(()=>q()&&Number(localStorage.getItem("gumdrop-visualizer.fadeSeconds"))||2),[k,C]=(0,Z.useState)(null),[z,N]=(0,Z.useState)(!1),P=(0,Z.useRef)(i),F=(0,Z.useRef)(null),I=(0,Z.useRef)(0);var R=(0,Z.useMemo)(()=>({primary:J(getComputedStyle(document.documentElement).getPropertyValue("--spice-button-active"),"1ed760"),secondary:J(getComputedStyle(document.documentElement).getPropertyValue("--spice-text-bright-accent"),"ffffff")}),[]),R="custom"===d?p:"theme"!==d&&"ready"===e.kind?e.album:R;let M=(0,Z.useCallback)(()=>{h(!1),m(!1),document.fullscreenElement?document.exitFullscreen():F.current?.requestFullscreen()},[]),B=((0,Z.useEffect)(()=>{localStorage.setItem("gumdrop-visualizer.rememberSettings",String(r))},[r]),(0,Z.useEffect)(()=>{r&&localStorage.setItem("gumdrop-visualizer.scene",W[i].id)},[i,r]),(0,Z.useEffect)(()=>{r&&localStorage.setItem("gumdrop-visualizer.colorMode",d)},[d,r]),(0,Z.useEffect)(()=>{r&&localStorage.setItem("gumdrop-visualizer.customPalette",JSON.stringify(p))},[p,r]),(0,Z.useEffect)(()=>{r&&localStorage.setItem("gumdrop-visualizer.shuffleEnabled",String(_))},[_,r]),(0,Z.useEffect)(()=>{r&&localStorage.setItem("gumdrop-visualizer.shuffleSeconds",String(b))},[b,r]),(0,Z.useEffect)(()=>{r&&localStorage.setItem("gumdrop-visualizer.shuffleScenes",JSON.stringify(x))},[x,r]),(0,Z.useEffect)(()=>{r&&localStorage.setItem("gumdrop-visualizer.shuffleTrigger",E)},[E,r]),(0,Z.useEffect)(()=>{r&&localStorage.setItem("gumdrop-visualizer.transitionMode",S)},[S,r]),(0,Z.useEffect)(()=>{r&&localStorage.setItem("gumdrop-visualizer.fadeSeconds",String(w))},[w,r]),(0,Z.useEffect)(()=>{if(i!==P.current){var a=P.current;if(P.current=i,"cut"!==S){C(a),N(!1);let e=requestAnimationFrame(()=>N(!0)),t=window.setTimeout(()=>C(null),1e3*w+80);return()=>{cancelAnimationFrame(e),window.clearTimeout(t)}}C(null),N(!1)}},[i]),(0,Z.useEffect)(()=>{let e=()=>H(!!document.fullscreenElement);return document.addEventListener("fullscreenchange",e),()=>document.removeEventListener("fullscreenchange",e)},[]),(0,Z.useCallback)(()=>{u(t=>{var e=x.map(t=>W.findIndex(e=>e.id===t)).filter(e=>0<=e&&e!==t);return e[Math.floor(Math.random()*e.length)]??t})},[x])),A=((0,Z.useEffect)(()=>{if(_&&"timer"===E&&!(x.length<2)){let e=window.setInterval(B,1e3*b);return()=>window.clearInterval(e)}},[_,E,b,x,B]),(0,Z.useCallback)(async e=>{var a=++I.current,t=e?.item??Spicetify.Player.data?.item;if(t){"boolean"==typeof e?.isPaused&&s(e.isPaused),n($(t));e=Spicetify.URI.fromString(t.uri);if(e.type===Spicetify.URI.Type.TRACK){o(e=>"ready"===e.kind?e:{kind:"loading"});try{var r=`https://spclient.wg.spotify.com/audio-attributes/v1/audio-analysis/${e.id}?format=json`,[l,i]=await Promise.all([Spicetify.CosmosAsync.get(r),(async e=>{var t={primary:"#1ed760",secondary:"#7c6cff"},a=e?.metadata?.image_url||e?.metadata?.image_xlarge_url;if(a&&Spicetify.extractColorPreset)try{var r=await Spicetify.extractColorPreset(a),l=Array.isArray(r)?r[0]:r;if(l&&!l.isFallback)return{primary:J(l.colorLight||l.colorRaw,t.primary),secondary:J(l.colorDark||l.colorRaw,t.secondary)}}catch(e){console.warn("[Gumdrop Visualizer] artwork palette extraction failed",e)}try{var i=await Spicetify.colorExtractor(e.uri);return{primary:J(i?.VIBRANT_NON_ALARMING||i?.VIBRANT||i?.PROMINENT,t.primary),secondary:J(i?.LIGHT_VIBRANT||i?.DARK_VIBRANT||i?.DESATURATED,t.secondary)}}catch(e){return console.warn("[Gumdrop Visualizer] URI palette extraction failed",e),t}})(t)]);if(a===I.current){if(!l?.beats?.length||!l?.segments?.length)throw new Error(l?.error||"No timeline was returned");o({kind:"ready",analysis:l,album:i})}}catch(t){a===I.current&&o(e=>"ready"===e.kind?e:{kind:"error",message:"Could not load this track's timeline: "+t})}}}},[]));return(0,Z.useEffect)(()=>{let e=e=>{A(e?.data),_&&"track"===E&&2<=x.length&&B()};return Spicetify.Player.addEventListener("songchange",e),A(Spicetify.Player.data),()=>Spicetify.Player.removeEventListener("songchange",e)},[A,_,E,x.length,B]),(0,Z.useEffect)(()=>{let e=e=>s(!!(e?.data??Spicetify.Player.data)?.isPaused);return Spicetify.Player.addEventListener("onplaypause",e),()=>Spicetify.Player.removeEventListener("onplaypause",e)},[]),(0,Z.useEffect)(()=>{let e=e=>{" "===e.key&&m(e=>!e),"ArrowRight"===e.key&&u(t=>{var e=G.findIndex(e=>e.index===t);return G[(e+1)%G.length].index}),"f"===e.key.toLowerCase()&&M()};return window.addEventListener("keydown",e),()=>window.removeEventListener("keydown",e)},[M]),Z.default.createElement("div",{className:"visualizer",ref:F,onMouseMove:()=>m(!0)},"ready"===e.kind&&Z.default.createElement(Z.default.Fragment,null,null!==k&&Z.default.createElement("div",{className:"visualizer-layer visualizer-layer-out "+(z?"is-fading":""),style:{transitionDuration:w+"s"}},Z.default.createElement(j,{analysis:e.analysis,scene:k,primary:Y(R.primary),secondary:Y(R.secondary)})),Z.default.createElement("div",{className:"visualizer-layer visualizer-layer-in "+(null===k||z?"is-visible":""),style:{transitionDuration:w+"s"}},Z.default.createElement(j,{analysis:e.analysis,scene:i,primary:Y(R.primary),secondary:Y(R.secondary)}))),"ready"!==e.kind&&Z.default.createElement("div",{className:"visualizer-state"},Z.default.createElement("span",{className:"visualizer-mark"},"GUMDROP"),Z.default.createElement("p",null,"loading"===e.kind?"Reading the shape of this track…":e.message)),Z.default.createElement("button",{className:"visualizer-gear "+(g?"is-active":""),onClick:()=>h(e=>!e),"aria-label":"Gumdrop Visualizer settings"},Z.default.createElement("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},Z.default.createElement("path",{d:"M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6Zm8.2 5.1v-2.6l-2.1-.7a7 7 0 0 0-.6-1.4l1-2-1.8-1.8-2 1a7 7 0 0 0-1.4-.6L12.6 3h-2.6l-.7 2.2a7 7 0 0 0-1.4.6l-2-1-1.8 1.8 1 2a7 7 0 0 0-.6 1.4l-2.1.7v2.6l2.1.7c.2.5.4 1 .6 1.4l-1 2 1.8 1.8 2-1c.4.3.9.5 1.4.6l.7 2.2h2.6l.7-2.2c.5-.2 1-.4 1.4-.6l2 1 1.8-1.8-1-2c.3-.4.5-.9.6-1.4l2.1-.7Z"}))),Z.default.createElement("button",{className:"visualizer-fullscreen-button",onClick:M,"aria-label":y?"Exit fullscreen":"Enter fullscreen"},Z.default.createElement("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},Z.default.createElement("path",{d:y?"M9 3v6H3v2h8V3H9Zm6 0v8h8V9h-6V3h-2ZM3 15v2h6v6h2v-8H3Zm14 0h-2v8h2v-6h6v-2h-6Z":"M3 3v8h2V5h6V3H3Zm10 0v2h6v6h2V3h-8ZM3 13v8h8v-2H5v-6H3Zm16 0v6h-6v2h8v-8h-2Z"})),Z.default.createElement("span",null,y?"Exit":"Fullscreen")),Z.default.createElement("div",{className:"visualizer-controls "+(c?"is-visible":"")},Z.default.createElement("div",{className:"visualizer-now-playing"},t.image?Z.default.createElement("img",{src:t.image,alt:""}):Z.default.createElement("div",{className:"visualizer-cover-placeholder"}),Z.default.createElement("div",{className:"visualizer-track-copy"},Z.default.createElement("strong",null,t.title),Z.default.createElement("span",null,t.artist))),Z.default.createElement("div",{className:"visualizer-player-controls"},Z.default.createElement("button",{onClick:()=>Spicetify.Player.back(),"aria-label":"Previous track"},Z.default.createElement("svg",{viewBox:"0 0 24 24"},Z.default.createElement("path",{d:"M6 5h2v14H6V5Zm3 7 10-7v14L9 12Z"}))),Z.default.createElement("button",{className:"visualizer-play",onClick:()=>Spicetify.Player.togglePlay(),"aria-label":a?"Play":"Pause"},a?Z.default.createElement("svg",{viewBox:"0 0 24 24"},Z.default.createElement("path",{d:"m8 5 11 7-11 7V5Z"})):Z.default.createElement("svg",{viewBox:"0 0 24 24"},Z.default.createElement("path",{d:"M7 5h4v14H7V5Zm6 0h4v14h-4V5Z"}))),Z.default.createElement("button",{onClick:()=>Spicetify.Player.next(),"aria-label":"Next track"},Z.default.createElement("svg",{viewBox:"0 0 24 24"},Z.default.createElement("path",{d:"M16 5h2v14h-2V5ZM5 5l10 7-10 7V5Z"}))))),g&&Z.default.createElement("aside",{className:"visualizer-settings"},Z.default.createElement("div",{className:"visualizer-settings-title"},Z.default.createElement("div",null,Z.default.createElement("span",{className:"visualizer-kicker"},"GUMDROP"),Z.default.createElement("strong",null,"Settings")),Z.default.createElement("button",{onClick:()=>h(!1),"aria-label":"Close settings"},"×")),Z.default.createElement("section",{className:"visualizer-display-settings"},Z.default.createElement("div",null,Z.default.createElement("span",{className:"visualizer-kicker"},"NOW RENDERING"),Z.default.createElement("strong",null,W[i].name))),Z.default.createElement("section",null,Z.default.createElement("span",{className:"visualizer-kicker"},"SCENE"),Z.default.createElement("div",{className:"visualizer-scene-grid"},G.map(({item:e,index:t})=>Z.default.createElement("button",{className:i===t?"is-active":"",onClick:()=>u(t),key:e.id},e.name)))),Z.default.createElement("section",null,Z.default.createElement("div",{className:"visualizer-panel-heading"},Z.default.createElement("span",{className:"visualizer-kicker"},"SHUFFLE"),Z.default.createElement("label",{className:"visualizer-switch"},Z.default.createElement("input",{type:"checkbox",checked:_,onChange:e=>T(e.target.checked)}),Z.default.createElement("span",null))),Z.default.createElement("div",{className:"visualizer-mode visualizer-transition-mode"},["timer","track"].map(e=>Z.default.createElement("button",{key:e,className:E===e?"is-active":"",onClick:()=>D(e)},"timer"===e?"Timed":"New track"))),"timer"===E?Z.default.createElement(Z.default.Fragment,null,Z.default.createElement("label",{className:"visualizer-range-label"},Z.default.createElement("span",null,"Change every"),Z.default.createElement("strong",null,b,"s")),Z.default.createElement("input",{className:"visualizer-range",type:"range",min:"10",max:"180",step:"5",value:b,onChange:e=>L(Number(e.target.value))})):Z.default.createElement("p",{className:"visualizer-setting-note"},"Changes visualization when the next song starts."),Z.default.createElement("span",{className:"visualizer-kicker visualizer-scene-label"},"TRANSITION"),Z.default.createElement("div",{className:"visualizer-mode visualizer-transition-mode"},["fade","cut"].map(e=>Z.default.createElement("button",{key:e,className:S===e?"is-active":"",onClick:()=>V(e)},e))),"fade"===S&&Z.default.createElement(Z.default.Fragment,null,Z.default.createElement("label",{className:"visualizer-range-label"},Z.default.createElement("span",null,"Fade duration"),Z.default.createElement("strong",null,w.toFixed(1),"s")),Z.default.createElement("input",{className:"visualizer-range",type:"range",min:"0.5",max:"6",step:"0.5",value:w,onChange:e=>U(Number(e.target.value))})),Z.default.createElement("span",{className:"visualizer-kicker visualizer-scene-label"},"INCLUDE"),Z.default.createElement("div",{className:"visualizer-checklist"},G.map(({item:t})=>{let a=x.includes(t.id);return Z.default.createElement("label",{key:t.id},Z.default.createElement("input",{type:"checkbox",checked:a,onChange:()=>O(e=>a?2<e.length?e.filter(e=>e!==t.id):e:[...e,t.id])}),Z.default.createElement("span",null,t.name))}))),Z.default.createElement("section",null,Z.default.createElement("span",{className:"visualizer-kicker"},"COLORS"),Z.default.createElement("div",{className:"visualizer-mode"},["album","theme","custom"].map(e=>Z.default.createElement("button",{key:e,className:d===e?"is-active":"",onClick:()=>f(e)},e))),Z.default.createElement("label",{className:"visualizer-color-row"},Z.default.createElement("span",null,"Primary"),Z.default.createElement("input",{type:"color",value:R.primary,disabled:"custom"!==d,onChange:t=>v(e=>({...e,primary:t.target.value}))})),Z.default.createElement("label",{className:"visualizer-color-row"},Z.default.createElement("span",null,"Secondary"),Z.default.createElement("input",{type:"color",value:R.secondary,disabled:"custom"!==d,onChange:t=>v(e=>({...e,secondary:t.target.value}))})),Z.default.createElement("div",{className:"visualizer-swatches"},Z.default.createElement("i",{style:{background:R.primary}}),Z.default.createElement("i",{style:{background:R.secondary}}))),Z.default.createElement("section",{className:"visualizer-remember"},Z.default.createElement("div",{className:"visualizer-panel-heading"},Z.default.createElement("div",null,Z.default.createElement("span",{className:"visualizer-kicker"},"PERSISTENCE"),Z.default.createElement("small",null,"Remember settings between sessions")),Z.default.createElement("label",{className:"visualizer-switch"},Z.default.createElement("input",{type:"checkbox",checked:r,onChange:e=>l(e.target.checked)}),Z.default.createElement("span",null))))))}var w=a(c());return d=m,u(i({},"__esModule",{value:!0}),d)})();let render=()=>gumdropDvisualizer.default();