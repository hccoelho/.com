(() => {
  const $=id=>document.getElementById(id), stage=document.querySelector(".sketch-stage");
  const heading=document.querySelector(".bench-head h1");
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};
  const phase=(t,a,b)=>clamp((t-a)/(b-a));
  const ease=(t,a,b)=>smooth(phase(t,a,b));
  const lerp=(a,b,x)=>a+(b-a)*x;
  const num=x=>x.toFixed(2);
  const T=13.8;
  let span=0, origin=0, scale=1, begin=null, frame=0, wait=0, hover=0, current=0;
  let playing=false, seen=false, visible=true, hoverNear=false;
  let low=0, high=0, boyX=null, direction=1, travel=null, lastClick=null;

  function seat(lift=0,lean=0) {
    attr("sketch-boy","transform","translate("+num((boyX-origin)/scale)+" "+num(-lift/scale)+") scale("+direction+" 1) rotate("+num(lean)+" -1 0)");
  }
  function restingRig() {
    $("sketch-feet").style.display="";
    $("sketch-stride").style.display="none";
    attr("sketch-rise","transform","translate(0 0)");
    attr("sketch-arm-rest","transform","translate(0 2.8)");
  }
  function strideLeg(side,sign,phase,standing,intensity,running){
    const swing=sign*Math.sin(phase)*intensity;
    const lift=Math.max(0,sign*Math.cos(phase))*Math.abs(swing)*(running?3:1.6);
    const hipX=side==="front"?-1.95:-.35;
    const hipY=lerp(-3.45,-7.15,standing);
    const footX=lerp(side==="front"?2.05:3.35,hipX+swing*(running?5.8:4.25),standing);
    const footY=lerp(side==="front"?10.1:10.45,-lift,standing);
    const kneeX=lerp(side==="front"?2.35:3.8,(hipX+footX)*.5+1.25,standing);
    const kneeY=lerp(1.15,(hipY+footY)*.54,standing);
    const xy=(x,y)=>num(x)+" "+num(y);
    attr("stride-"+side,"d","M"+xy(hipX-1.25,hipY)+" Q"+xy(kneeX-1.55,kneeY)+" "+xy(footX-1.05,footY-1.5)+
      " L"+xy(footX+1.05,footY-1.5)+" Q"+xy(kneeX+1.45,kneeY-.35)+" "+xy(hipX+1.45,hipY-.22)+" Z");
    attr("stride-shoe-"+side,"transform","translate("+xy(footX-3.4,footY-7.75)+")");
  }

  function geometry() {
    const rect=stage.getBoundingClientRect();
    span=rect.width;
    const name=heading.getBoundingClientRect().right-rect.left;
    origin=Math.max(name+13,Math.min(span*.74,span-110));
    scale=clamp((span-origin-8)/102,.32,1);
    $("sketch-world").setAttribute("transform","translate("+num(origin)+" 60) scale("+num(scale)+")");
    low=Math.min(span-7, name+8);
    high=Math.max(low,span-7);
    boyX=playing||boyX===null?origin:clamp(boyX,low,high);
    seat();
    if(!travel&&begin===null) draw(current);
  }
  function attr(id,k,v){$(id).setAttribute(k,typeof v==="number"?num(v):v);}
  function alpha(id,x){attr(id,"opacity",clamp(x));}

  // The runner follows the two Bézier segments on the top edge of the favicon.
  const rampSections=[
    [[2.10,12.25],[5.36,12.10],[5.97,10.94],[7.41,8.43]],
    [[7.41,8.43],[8.66,6.25],[10.33,4.18],[14,3.35]],
  ];
  function rampPoint(progress){
    const u=clamp(progress)*2, i=u<1?0:1, t=u-i, q=1-t;
    const [a,b,c,d]=rampSections[i];
    const xy=a.map((v,k)=>v*q*q*q+b[k]*3*q*q*t+c[k]*3*q*t*t+d[k]*t*t*t);
    return {x:69.4+.9*xy[0],y:-3.4+.9*xy[1]};
  }
  function sprite(t, off){
    const legs=t>.3&&t<.7&&Math.floor(t*36)%2;
    attr("pixel-legs","d",legs
      ?"M-1.15-2.15H0v1.05h1.1V.01h-2.25ZM0-2.15h1.1v1.08h2.15V.01H.01Z"
      :"M-1.15-2.15H0v2.16h-2.26v-1.08h1.11ZM0-2.15h1.1v1.08h1.13V.01H1.1v-.99H0Z");
    attr("pixel","transform","translate("+num(off.x)+" "+num(off.y)+") rotate("+num(off.angle||0)+") scale("+num(off.scale||1)+")");
    alpha("pixel",off.alpha);
  }
  function draw(t){
    current=t;
    const gadget=ease(t,1.58,2.75)*(1-ease(t,12.02,13.22));
    const gap=ease(t,2.75,3.30)*(1-ease(t,12.02,13.22));
    const reach=ease(t,.87,1.77)*(1-ease(t,2.65,3.17));
    const type=ease(t,5.87,6.57)*(1-ease(t,7.27,7.88));
    const studying=ease(t,4.4,5.66)*(1-ease(t,6.6,7.45));
    const kick=phase(t,10.52,11.92);
    const delighted=Math.sin(Math.PI*kick)*Math.sin(kick*4*Math.PI);
    const ledge=ease(t,7.0,7.73)*(1-ease(t,12.02,13.22));
    const middle=origin+79*scale, gapRadius=11.3*scale*gap;
    attr("rail-split","x2",gap?middle-gapRadius:span);
    attr("rail-right","x1",gap?middle+gapRadius:span);
    alpha("console",gadget);
    attr("console","transform","translate(0 "+num(2.7*(1-gadget))+")");
    attr("spectrum-cable","stroke-dashoffset",1-ease(t,2.00,2.85));
    alpha("screen-code",type*.84);
    alpha("screen-cursor",motion.matches?.88:(Math.floor(t*2.4)%2?.92:.12));
    attr("screen-cursor","x",type>.36?30.06:27.2);

    const breathe=motion.matches?0:Math.sin(2.2*t)*.5;
    attr("sketch-lean","transform","rotate("+num(reach*10+type*10+studying*4+breathe)+" -3 0)");
    attr("sketch-face","transform","rotate("+num(-9*studying-8*delighted+type*5)+" -.4 -13.7)");
    alpha("sketch-arm-rest",1-Math.max(reach,type));
    alpha("sketch-arm-type",Math.max(reach,type));
    attr("sketch-arm-type","transform","translate(0 "+num(type*.53*Math.sin(t*39))+")");
    attr("sketch-feet","transform","rotate("+num(breathe*5+delighted*17)+" 1 -2)");
    alpha("new-platform",ledge);
    attr("new-platform","transform","translate("+num(76*(1-ledge))+ " "+num(1.8*(1-ledge))+") scale("+num(Math.max(.01,ledge))+" 1)");

    let o={x:42,y:-.45,alpha:0};
    if(t>=3.09&&t<5.24){
      if(t<4.12) o={x:lerp(42,65,ease(t,3.15,4.12)),y:-.5,alpha:ease(t,3.09,3.35)};
      else if(t<4.76){
        const j=phase(t,4.12,4.76);
        o={x:lerp(65,76,j),y:-.5-5.8*Math.sin(Math.PI*j)+4.4*j,angle:lerp(-8,12,j),alpha:1};
      }else{
        const f=ease(t,4.76,5.24);
        o={x:76+2.3*f,y:3.9+15.5*f,angle:75*f,alpha:1-f};
      }
    }else if(t>=7.55&&t<12.17){
      if(t<8.37) o={x:lerp(42,65,ease(t,7.55,8.37)),y:-.5,alpha:ease(t,7.55,7.85)};
      else if(t<8.96){
        const j=phase(t,8.37,8.96), start=rampPoint(0);
        o={x:lerp(65,start.x,j),y:lerp(-.5,start.y,j)-7.15*Math.sin(Math.PI*j),angle:-8*Math.sin(Math.PI*j),alpha:1};
      }else if(t<9.08) o={...rampPoint(0),scale:.9,alpha:1};
      else if(t<9.53) o={...rampPoint(phase(t,9.08,9.53)),alpha:1};
      else if(t<10.15){
        const j=phase(t,9.53,10.15), tip=rampPoint(1);
        o={x:lerp(tip.x,92.4,j),y:lerp(tip.y,-.5,j)-7.6*Math.sin(Math.PI*j),alpha:1};
      }else o={x:lerp(92.4,100,ease(t,10.15,10.7)),y:-.5,alpha:1-ease(t,11.55,12.17)};
    }
    sprite(t,o);
  }
  function still(){draw(9.51);}
  function stop(){
    clearTimeout(wait);clearTimeout(hover);cancelAnimationFrame(frame);begin=null;playing=false;travel=null;
  }
  function rest(){
    stop();draw(0);seat();
    restingRig();
    stage.toggleAttribute("data-idle",true);
  }
  function tick(now){
    if(document.hidden||!visible||motion.matches){rest();return;}
    if(begin===null)begin=now;
    const t=(now-begin)/1000;
    if(t>=T){rest();return;}
    draw(t);
    frame=requestAnimationFrame(tick);
  }
  function play(clicked=false){
    if(playing||travel||!visible||document.hidden)return;
    if(!clicked&&Math.abs(boyX-origin)>1)return;
    boyX=origin;direction=1;seat();
    if(!clicked&&seen)return;
    if(motion.matches){
      if(clicked){stage.toggleAttribute("data-idle",false);still();}
      return;
    }
    stop();
    seen=true;playing=true;
    stage.toggleAttribute("data-idle",false);
    draw(0);frame=requestAnimationFrame(tick);
  }
  function schedule(){
    clearTimeout(wait);
    if(!seen&&visible&&!document.hidden&&!motion.matches)wait=setTimeout(()=>play(),11200);
  }
  function walkTo(raw,run) {
    if(!visible||document.hidden)return;
    const to=clamp(raw,low,high);
    const prior=travel;
    rest();
    const distance=Math.abs(to-boyX);
    const stumble=run&&(raw<low||raw>high)&&distance>3;
    if(motion.matches||distance<2){
      boyX=to;seat();
      return;
    }
    direction=Math.sign(to-boyX);
    const speed=run?205:79;
    travel={from:boyX,to,duration:Math.max(run?225:325,distance/speed*1000+130),run,stumble,start:null,alreadyMoving:!!prior};
    stage.toggleAttribute("data-idle",false);
    frame=requestAnimationFrame(travelTick);
  }
  function travelTick(now) {
    const trip=travel;
    if(!trip||document.hidden||!visible||motion.matches){rest();return;}
    trip.start??=now;
    const age=now-trip.start;
    const p=clamp(age/trip.duration);
    const eased=.76*p+.24*smooth(p);
    boyX=clamp(lerp(trip.from,trip.to,eased),low,high);
    const wobble=trip.stumble?clamp((age-trip.duration)/280):0;
    const rock=Math.sin(2*Math.PI*wobble)*16*(1-wobble);
    const step=age/(trip.run?390:640)*2*Math.PI;
    const taper=(1-ease(p,.82,1))*(trip.alreadyMoving?1:ease(age,0,115));
    const stride=Math.sin(step)*(trip.run?34:24)*taper;
    const bounce=(trip.run?1.45:.75)*Math.abs(Math.sin(step))*taper;
    const stand=(trip.alreadyMoving?1:ease(age,0,140))*(1-ease(age,trip.duration+(trip.stumble?180:-115),trip.duration+(trip.stumble?350:60)));
    const lean=(trip.run?11:4)*taper+rock;
    seat(bounce,lean);
    $("sketch-feet").style.display=stand>.035?"none":"";
    $("sketch-stride").style.display=stand>.035?"":"none";
    attr("sketch-rise","transform","translate(0 "+num(-3.7*stand)+")");
    attr("sketch-arm-rest","transform","translate(0 2.8) rotate("+num(-stride*.66)+" -3 -13)");
    strideLeg("back",-1,step,stand,taper,trip.run);
    strideLeg("front",1,step,stand,taper,trip.run);
    if(age>=trip.duration+(trip.stumble?350:60)){rest();return;}
    frame=requestAnimationFrame(travelTick);
  }
  stage.addEventListener("click",event=>{
    if(event.detail===0){lastClick=null;rest();play(true);return;}
    const x=event.clientX-stage.getBoundingClientRect().left;
    const run=event.detail===2||!!(lastClick&&event.timeStamp-lastClick.time<=315&&Math.abs(x-lastClick.x)<30);
    lastClick=run?null:{x,time:event.timeStamp};
    walkTo(x,run);
  });
  stage.addEventListener("dblclick",event=>event.preventDefault());
  stage.addEventListener("pointermove",event=>{
    if(event.pointerType!=="mouse"&&event.pointerType!=="pen")return;
    const bounds=stage.getBoundingClientRect();
    const near=Math.abs(event.clientX-bounds.left-boyX)<29&&event.clientY>bounds.bottom-56;
    if(near===hoverNear)return;
    hoverNear=near;
    clearTimeout(hover);
    if(near&&!seen)hover=setTimeout(()=>play(),850);
  });
  stage.addEventListener("pointerleave",()=>{hoverNear=false;clearTimeout(hover);});
  motion.addEventListener("change",()=>{rest();schedule();});
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden)rest();else schedule();
  });
  new ResizeObserver(geometry).observe(stage);
  if(typeof IntersectionObserver==="function"){
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      if(!visible)rest();else schedule();
    },{threshold:.2}).observe(stage);
  }
  geometry();rest();schedule();
})();
