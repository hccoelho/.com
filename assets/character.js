
  (() => {
    const lane=document.querySelector(".playground"), header=lane.closest("header"), title=header.querySelector("h1"), artwork=lane.querySelector("svg");
    const $=id=>document.getElementById(id);
    const props=[...document.querySelectorAll("[data-prop]")], motion=matchMedia("(prefers-reduced-motion: reduce)");
    const rig=$("rig"), scene=$("props"), facing=$("facing"), boy=$("boy"), laugh=$("laugh-mouth"), rope=$("rope");
    const pieces=props.map(node=>({actor:node.querySelector("[data-actor]"), object:node.querySelector("[data-object]")}));
    const uniform=(a,b)=>a+Math.random()*(b-a), clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
    const mix=(a,b,t)=>a+(b-a)*t, ease=t=>t*t*(3-2*t), cap=t=>clamp(t,0,1);
    const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
    const n=v=>v.toFixed(2);
    // Each key is one drawing: hip, shoulder, head, knees, ankles, elbow, hand.
    const seated=[-.7,-2.1, -3.0,-13.6, -.5,-16.9,-5, 5.0,-1.5, 4.9,5.8, 3.8,-.6, 3.6,5.2, -4.8,-8.5, -7.1,-2.4];
    const shift=[.7,-2.5, -1.3,-13.5, 1.5,-16.9,6, 5.7,-1.0, 6.1,4.2, 4.5,-.5, 4.6,4.4, -5.0,-8.0, -6.0,-2.4];
    const tuck=[1.2,-5.8, 2.7,-14.1, 5.4,-17.4,13, 6.4,-4.7, 3.9,-1.0, 5.3,-3.8, 3,-.8, 1.0,-10.4, 3.2,-7.9];
    const crouch=[.25,-8.8, 2.3,-17.4, 4.7,-20.9,12, 4.7,-5.8, 1.9,-1.1, 2.8,-4.5, -.5,-1.1, .4,-13.6, 3.2,-11.5];
    const standing=[0,-12.1, -.55,-22.0, .4,-25.4,3, 1.5,-6.9, 1.6,-1.2, -1.15,-6.8, -1.5,-1.2, -1.2,-17.4, .3,-13.3];
    const brace=[.54,-9.8, 3.32,-18.9, 5.3,-21.4,17, 5.9,-4.8, 3.7,-1.2, 1.42,-5.76, -1.72,-1.18, 5.83,-15.1, 9.48,-17.16];
    const recoil=[-.94,-11.3, -2.3,-20.9, -.73,-24.95,-14, 2.8,-5.96, 3.7,-1.2, -.75,-6.5, -1.72,-1.18, 1.55,-17.47, 2.18,-16.4];
    const chuckle=[-.6,-12, -1.0,-21.56, .22,-25.5,-8, 1.5,-6.9, 1.6,-1.2, -1.15,-6.8, -1.5,-1.2, 1.8,-17.5, .96,-19.2];
    const reach=[-.2,-3.2, -1.25,-12.86, 1.22,-16.07,14, 5.3,-1.7, 4.65,5.17, 3.8,-.6, 3.3,4.68, -1.7,-8.55, 1.28,-4.25];
    const folding=[-3.7,-3.4, -5.6,-14.1, -3.7,-17.9,12, 1.5,-3.5, 3.1,-.98, -.2,-3.3, 1.1,-1.22, -3.17,-9.28, 4.65,-6.0];
    const hanging=[.45,-9.1, -1.13,-18.75, 1.22,-21.52,-7, 3.6,-4.2, 4.55,.25, .65,-4.7, -1.02,-.46, 1.54,-21.0, 4.82,-27.6];
    const climb=[[0,seated],[.22,shift],[.50,tuck],[.73,crouch],[1,standing]];
    let width=0,edge=0,shortEdge=0,laneLeft=0,nameRight=null,x=0,face=1,side=1,mode="sit",state=seated, time=0, down=0;
    // Context changes request a beat. They never replace an animation already playing.
    const dwell=1500, recovery=2700, ropeAt=uniform(67000,83000);
    let blockedUntil=0, cue=null, cueSince=0, cueServed=false, pointerPage=null, pointerAt=0, eggDone=false, visibleInPage=true, attentionTime=0;
    let last=0, raf, idle, inspect, relax, action=null, pending=null, coming=null, pointer=null;
    let present=false, interest=0, acknowledge=0, glance=1, noticedAt=0, nearSide=1, first=true, passiveWasCameo=false, bag=[], propIndex=-1;

    function boundaries(manual) {
      if(manual) return [edge,Math.max(edge,width-12)];
      return [Math.max(edge,Math.min(width-36,Math.max(width*.41,128))),Math.max(edge,width-23)];
    }
    function range(v,manual) { const [a,b]=boundaries(manual); return clamp(v,a,b); }
    function shortRange(v) { return clamp(v,shortEdge,Math.max(shortEdge,width-12)); }
    function nameBoundary() {
      return nameRight===null ? shortEdge : shortRange(nameRight-laneLeft+20);
    }
    function clearName() {
      if(nameRight===null) return;
      const goal=pending??coming;
      if(x>=edge-.05&&!((mode==="rise"||mode==="pivot"||mode==="walk"||mode==="brake")&&goal&&goal.to<edge)) return;
      if(motion.matches){travel(edge,false);return;}
      if(mode==="name-stow"){
        pending={to:edge,show:false};
        return;
      }
      if(["reach","unfold","hold","stow"].includes(mode)){
        const part=pieces[propIndex];
        pending={to:edge,show:false};
        start("name-stow",440,{from:state.slice(),body:Number(part.actor.style.opacity),item:Number(part.object.style.opacity),
          lift:part.object.transform.baseVal.getItem(0).matrix.f});
        return;
      }
      if(mode==="beat"){pending={to:edge,show:false};settle();return;}
      travel(edge,false);
    }
    header.addEventListener("name:reserve",event=>{
      nameRight=event.detail.right;
      edge=nameBoundary();
      clearName();
      event.detail.isClear=()=>x>=edge-.05;
    });
    function paint() {
      boy.setAttribute("transform","translate("+n(x)+" "+n(60+down)+")");
      const shownFace=Math.abs(face)>.39?face:(face<0?-.39:.39);
      facing.setAttribute("transform","scale("+n(shownFace)+" 1)");
    }
    function path(id,d) { $(id).setAttribute("d",d); }
    // A narrow filled contour keeps the pressure and taper of the brush drawing.
    function limb(id,ax,ay,bx,by,cx,cy,r) {
      const v=Math.hypot(cx-ax,cy-ay)||1, dx=(cy-ay)/v, dy=-(cx-ax)/v;
      const xy=(x,y,k)=>n(x+dx*k)+" "+n(y+dy*k);
      path(id,"M"+xy(ax,ay,r)+" Q"+xy(bx,by,r*1.38)+" "+xy(cx,cy,r*.59)+
        " Q"+xy(cx,cy,-r*.96)+" "+xy(cx,cy,-r*.54)+" Q"+xy(bx,by,-r*1.25)+" "+xy(ax,ay,-r*.9)+"Z");
    }
    function shoe(id,ax,ay,kx,ky) {
      const q=clamp((ax-kx)*.28,-1.5,.9), drop=(ay>1?.62:.07);
      path(id,"M"+n(ax-1.03)+" "+n(ay-.62)+" Q"+n(ax+.34)+" "+n(ay-1.02)+" "+n(ax+1.05)+" "+n(ay-.23)+
        " Q"+n(ax+2.52+q)+" "+n(ay+.27)+" "+n(ax+2.65+q)+" "+n(ay+.78+drop)+
        " Q"+n(ax+1.04)+" "+n(ay+1.69+drop)+" "+n(ax-1.05)+" "+n(ay+.43)+"Z");
    }
    function drawing(s) {
      let [hx,hy,sx,sy,headx,heady,angle,kx,ky,fx,fy,bkx,bky,bfx,bfy,ex,ey,wx,wy]=s;
      limb("leg-back",hx-.9,hy,bkx,bky,bfx,bfy,1.28);
      shoe("shoe-back",bfx,bfy,bkx,bky);
      limb("leg-front",hx+.4,hy,kx,ky,fx,fy,1.43);
      shoe("shoe-front",fx,fy,kx,ky);
      path("rig-shirt","M"+n(sx-1.05)+" "+n(sy-.95)+" Q"+n(sx+2.1)+" "+n(sy-1.85)+" "+n(sx+2.12)+" "+n(sy+1.6)+
        " Q"+n(mix(sx,hx,.74)+2.92)+" "+n(mix(sy,hy,.74))+" "+n(hx+2.28)+" "+n(hy-.6)+
        " Q"+n(hx-.8)+" "+n(hy+1.06)+" "+n(hx-3.27)+" "+n(hy-.12)+
        " Q"+n(mix(sx,hx,.48)-2.98)+" "+n(mix(sy,hy,.58))+" "+n(sx-2.34)+" "+n(sy+3.3)+
        " Q"+n(sx-2.3)+" "+n(sy+.36)+" "+n(sx-1.05)+" "+n(sy-.95)+"Z");
      path("rig-pressure","M"+n(sx-2.28)+" "+n(sy+2.1)+" Q"+n(mix(sx,hx,.5)-2.69)+" "+n((sy+hy)/2)+" "+n(hx-3.22)+" "+n(hy-.26)+
        " Q"+n(hx-3.67)+" "+n(hy-.35)+" "+n(hx-3.54)+" "+n(hy-1.4)+" Q"+n(mix(sx,hx,.5)-3.02)+" "+n((sy+hy)/2)+" "+n(sx-2.28)+" "+n(sy+2.1)+"Z");
      const ax=sx-.25,ay=sy+1.72;
      limb("rig-arm",ax,ay,ex,ey,wx,wy,1.11);
      path("rig-hand","M"+n(wx-.65)+" "+n(wy-.25)+" q-.14 .86 .65 1.12 q.82 .17 1.18 -.69");
      $("rig-head").setAttribute("transform","translate("+n(headx)+" "+n(heady)+") rotate("+n(angle)+")");
    }
    function eyes(turn) {
      const profile=Math.abs(turn);
      $("profile-head").setAttribute("transform","scale("+(turn<0?-1:1)+" 1)");
      $("profile-head").style.opacity=n(ease(cap((profile-.18)/.72)));
      $("front-head").style.opacity=n(1-ease(cap((profile-.18)/.72)));
    }
    function keyframe(t) {
      for(let i=1;i<climb.length;i++){
        const [b,kb]=climb[i], [a,ka]=climb[i-1];
        if(t<=b) return blend(ka,kb,ease(cap((t-a)/(b-a))));
      }
      return standing;
    }
    function gait(dist, strength, running) {
      const s=standing.slice();
      function foot(ph, off) {
        const span=running?8.6:6.25, stance=running?.45:.59;
        const p=((dist/(running?36:22) + ph)%1+1)%1;
        if(p<stance) return [mix(span,-span,p/stance)+off,-1.16];
        const v=(p-stance)/(1-stance);
        return [mix(-span,span,ease(v))+off,-1.16-(running?4.5:2.52)*Math.sin(Math.PI*v)];
      }
      const a=foot(.28,.3),b=foot(.78,-.3);
      const sway=Math.sin(Math.PI*dist/(running?9:11));
      s[1]-=.47*sway; s[3]-=.55*sway; s[5]-=.42*sway;
      s[4]+=running?2.9:.63; s[6]+=(running?7:2.1)+2.1*sway;
      if(running){ s[0]+=.55; s[2]+=1.9; s[1]-=.55*Math.abs(sway); }
      s[7]=a[0]*.56+1.4; s[8]=(a[1]+s[1])*.52; s[9]=a[0]; s[10]=a[1];
      s[11]=b[0]*.55+.9; s[12]=(b[1]+s[1])*.54; s[13]=b[0]; s[14]=b[1];
      s[15]=-a[0]*.22-1; s[16]=running?-17.9:-17.25; s[17]=-a[0]*(running?.79:.69); s[18]=running?-17.3:-13.45;
      return blend(standing,s,strength);
    }
    function schedule() {
      clearTimeout(idle);
      if (motion.matches||document.hidden||mode!=="sit"||present||noticedAt) return;
      idle=setTimeout(()=>{
        if(present||noticedAt||mode!=="sit") return;
        if(!visibleInPage||performance.now()<blockedUntil||(cue&&!cueServed)){schedule();return;}
        if(first){first=false;passiveWasCameo=true;cameo();}
        else if(passiveWasCameo||Math.random()<.56){
          passiveWasCameo=false;
          const [lo,hi]=boundaries(false);
          const dir=x>hi-15?-1:x<lo+15?1:Math.random()<.5?-1:1;
          travel(range(x+dir*uniform(27,74),false),false);
        }else {passiveWasCameo=true;cameo();}
      },first?uniform(5800,8500):uniform(9200,17200));
    }
    function start(kind,duration,options={}) {
      mode=kind;
      action={start:performance.now(),duration,...options};
    }
    function choose(prefer) {
      if (prefer) propIndex=props.findIndex(p=>p.dataset.prop===prefer);
      else {
        if(!bag.length) {
          bag=props.map((_,i)=>i).filter(i=>i!==propIndex);
          for(let i=bag.length-1;i>0;i--){
            const j=Math.floor(uniform(0,i+1)); [bag[i],bag[j]]=[bag[j],bag[i]];
          }
        }
        if(bag.at(-1)===propIndex&&bag.length>1)[bag[0],bag[bag.length-1]]=[bag.at(-1),bag[0]];
        propIndex=bag.pop();
      }
      for(const [i,p] of props.entries()) p.toggleAttribute("hidden",i!==propIndex);
    }
    function showPieces(body, item, lift=0) {
      const part=pieces[propIndex];
      part.actor.style.opacity=n(body);
      part.object.style.opacity=n(item);
      part.object.setAttribute("transform","translate(0 "+n(lift)+")");
      rig.style.opacity=n(1-body);
    }
    function cameo(prefer=null, fromCue=null) {
      clearTimeout(idle);
      if(!motion.matches){ start("beat",fromCue?520:uniform(830,1320),{prefer,fromCue});return; }
      choose(prefer);
      scene.toggleAttribute("hidden",false);
      scene.style.opacity="1";scene.style.transform="none";
      showPieces(1,1);
      start("still-prop",3650);
      idle=setTimeout(()=>settle(true),3650);
    }
    function engage(prefer) {
      if(x-edge<19)face=1;
      else if(width-x<24)face=-1;
      choose(prefer);
      scene.style.opacity="1";
      scene.style.transform="none";
      scene.toggleAttribute("hidden",false);
      showPieces(0,0,4);
      const onFloor=["spectrum","laptop","agents"].includes(props[propIndex].dataset.prop);
      start("reach",700,{pose:onFloor?folding:reach});
    }
    function contextualMotion(now) {
      if(!visibleInPage) return false;
      if(now<blockedUntil) return false;
      if(cue&&!cueServed&&now-cueSince>=dwell){
        cueServed=true;
        cameo(cue.dataset.cameo,cue);
        return true;
      }
      if(!eggDone&&attentionTime>=ropeAt&&!present&&(!cue||cueServed)){
        eggDone=true;
        const dx=pointerPage?pointerPage.x-x:4;
        const swing=clamp(dx*.34,Math.max(-21,edge-x+9),Math.min(21,width-x-12));
        const open=pointerPage?pointerPage.y-60:78;
        const depth=clamp(open,58,106);
        clearTimeout(idle);
        start("rope",4500,{anchor:x,swing,depth});
        window.trackEasterEgg?.("rope_drop","idle");
        return true;
      }
      return false;
    }
    function settle(recover=false) {
      if(recover){
        blockedUntil=performance.now()+recovery;
        cueSince=performance.now();
      }
      down=0;
      rope.toggleAttribute("hidden",true);
      mode="sit"; action=null;
      laugh.toggleAttribute("hidden",true);
      scene.toggleAttribute("hidden",true);
      rig.style.opacity="1";
      face=side;
      state=seated;eyes(1);
      if (pending) {const request=pending;pending=null;travel(range(request.to,true),request.show,request.running,request.hitEdge);return;}
      if(nameRight!==null&&x<edge-.05){clearName();return;}
      if (!motion.matches) proximity();
      schedule(); drawing(state); paint();
    }
    function travel(to,show,running=false,hitEdge=false) {
      clearTimeout(idle);
      clearTimeout(inspect); clearTimeout(relax);
      present=false; noticedAt=0;
      if(motion.matches){
        x=to; side=1; face=1; paint(); scene.toggleAttribute("hidden",true);
        if(show) cameo(); else settle();
        return;
      }
      if(mode!=="sit"){
        pending={to,show,running,hitEdge};
        if(mode==="walk"){
          const t=cap((performance.now()-action.start)/action.duration);
          const ramp=Math.min(.23,290/action.duration);
          const speed=action.d/(action.duration*(1-ramp*(action.bump?.5:1)))*
            Math.min(1,t/ramp,action.bump?1:(1-t)/ramp);
          start("brake",250,{from:state.slice(), x, distance:side*speed*125});
        }
        return;
      }
      coming={to,show,running,hitEdge};
      if(Math.abs(to-x)<(x<edge-.05?.05:5)){ if(show) cameo(); else settle(); return; }
      start("rise",running?570:755,{from:state.slice(),turn:Math.abs(face)<.25?side:Math.sign(face)});
    }
    function beginWalk() {
      if (pending) { coming=pending; pending=null; }
      const end=range(coming.to,true), d=Math.abs(end-x);
      const dir=end>=x?1:-1;
      if(d<(x<edge-.05?.05:4)){ start("sit-down",680); return; }
      if(side!==dir){start("pivot",300,{from:side,to:dir});return;}
      const running=coming.running, bump=running&&coming.hitEdge&&side<0&&d>8;
      start("walk",Math.max(380,290+d/(running?68:27)*1000),{from:x,end,d,running,bump});
    }

    function proximity() {
      const close=!!pointer&&Math.abs(pointer.x-x)<(present?32:25)&&pointer.y>16&&pointer.y<73;
      if(close===present || !["sit"].includes(mode)) return;
      present=close;
      clearTimeout(inspect);clearTimeout(relax);
      if(!close){
        relax=setTimeout(()=>{noticedAt=0;schedule();},370);
      }else{
        clearTimeout(idle);
        inspect=setTimeout(()=>{
          if(!present||mode!=="sit")return;
          nearSide=pointer.x<x-3?-1:pointer.x>x+3?1:side;
          noticedAt=performance.now();
          window.trackEasterEgg?.("header_boy","hover");
        },uniform(155,250));
      }
    }
    let contactPose=null;
    const contactSparks=$("contact-header-sparks");
    header.addEventListener("contact:pose",event=>{
      const {phase,progress=0}=event.detail;
      if(phase==="reset"){
        if(!contactPose) return;
        contactPose=null;
        delete header.dataset.contactPose;
        boy.style.removeProperty("opacity");
        contactSparks?.setAttribute("opacity","0");
        pending=null;
        settle(true);
        return;
      }
      if(phase==="begin"){
        clearTimeout(idle);clearTimeout(inspect);clearTimeout(relax);
        pending=null;coming=null;pointer=null;present=false;noticedAt=0;action=null;
        contactPose={from:state.slice(),side:Math.sign(face)||side};
        mode="contact";
        scene.toggleAttribute("hidden",true);
        rope.toggleAttribute("hidden",true);
        laugh.toggleAttribute("hidden",true);
        rig.style.opacity="1";
        down=0;
        return;
      }
      if(!contactPose) return;
      if(header.dataset.contactPose!==phase) header.dataset.contactPose=phase;
      const p=cap(progress), eased=ease(p);
      let tilt=contactPose.side, alpha=1, profile=1;
      if(phase==="rise") {
        state=blend(keyframe(p),contactPose.from,1-ease(cap(p/.32)));
      } else if(phase==="spin-out"||phase==="spin-in") {
        state=standing.slice();
        state[1]-=.95*Math.sin(Math.PI*eased);
        state[5]-=.95*Math.sin(Math.PI*eased);
        tilt=contactPose.side*Math.cos(2*Math.PI*eased);
        profile=.24+.76*Math.abs(tilt);
        alpha=phase==="spin-out" ? 1-ease(cap((p-.62)/.38)) : ease(cap(p/.33));
      } else if(phase==="away") {
        alpha=0;
      } else if(phase==="sit") {
        state=keyframe(1-p);
      }
      face=contactPose.side;
      drawing(state);eyes(profile);paint();
      facing.setAttribute("transform","scale("+n(Math.abs(tilt)<.05?(tilt<0?-.05:.05):tilt)+" 1)");
      boy.style.opacity=n(alpha);
      if(contactSparks){
        const spinning=phase==="spin-out"||phase==="spin-in";
        const pulse=spinning?Math.pow(Math.sin(Math.PI*cap((p-.15)/.74)),1.6):0;
        const drift=spinning?.91+.17*eased:1;
        contactSparks.setAttribute("opacity",n(.84*pulse));
        contactSparks.setAttribute("transform","translate("+n(x)+" 60) translate(0 -24) scale("+n(drift)+") translate(0 24)");
      }
    });
    function tick(now) {
      const dt=last?Math.min(35,now-last):16;
      last=now;time+=dt;
      if(mode==="contact"){raf=requestAnimationFrame(tick);return;}
      if(visibleInPage)attentionTime+=dt;
      else if(mode==="sit"){raf=requestAnimationFrame(tick);return;}
      if(mode==="sit"){
        if(present&&now-pointerAt>5800){
          present=false;noticedAt=0;pointer=null;schedule();
        }
        contextualMotion(now);

        const desire=noticedAt?1:0;
        interest=mix(interest,desire,1-Math.exp(-dt/(desire?.20e3:.32e3)));
        const waveT=noticedAt?cap((now-noticedAt-430)/1160):1;
        const wave=interest*Math.pow(Math.sin(Math.PI*waveT),1.1);
        acknowledge=mix(acknowledge,wave,1-Math.exp(-dt/110));
        const glanceAim=noticedAt?nearSide*side:1;
        glance=mix(glance,glanceAim,1-Math.exp(-dt/(noticedAt?135:225)));
        eyes(glance);
        face=side;
        const s=seated.slice(), breath=Math.sin(time/930);
        s[3]+=.22*breath-.31*interest;s[5]+=.25*breath-.72*interest;
        s[4]+=.74*interest*glance;s[6]-=10*interest*glance;
        const swing=Math.sin(time/570);
        s[9]+=.58*swing+1.1*interest;s[10]-=.72*interest;
        s[13]+=.39*Math.sin(time/570+.4)+.69*interest;s[14]-=.46*interest;
        s[15]=mix(s[15],.25*glance,acknowledge);s[16]=mix(s[16],-10.1,acknowledge);
        s[17]=mix(s[17],4+1.3*glance,acknowledge);s[18]=mix(s[18],-17.4+.68*Math.sin(time/83),acknowledge);
        state=s;
      }else if(action){
        const t=cap((now-action.start)/action.duration);
        switch(mode){
          case "rise":
            state=blend(keyframe(t),action.from,1-ease(cap(t/.26)));
            glance=mix(glance,1,1-Math.exp(-dt/115));eyes(glance);
            face=mix(face,action.turn,1-Math.exp(-dt/100));
            if(t===1){side=action.turn;face=side;beginWalk();}
            break;
          case "pivot":
            face=mix(action.from,action.to,ease(t));
            state=standing.slice();state[1]+=.39*Math.sin(t*Math.PI);
            if(t===1){side=action.to;face=side;beginWalk();}
            break;
          case "walk": {
            // Ease speed only during the first and last tenth of the route.
            const ramp=Math.min(.23,290/action.duration);
            const f=t<ramp ? t*t/(2*ramp) : !action.bump&&t>1-ramp ? 1-ramp-(1-t)*(1-t)/(2*ramp) : t-ramp/2;
            const progress=f/(1-ramp*(action.bump?.5:1));
            x=mix(action.from,action.end,progress);
            state=gait(action.d*progress,Math.min(ease(cap(t/(ramp*1.25))),action.bump?1:ease(cap((1-t)/(ramp*1.2)))),action.running);
            if(t===1){
              x=action.end;
              if(pending){coming=pending;pending=null;beginWalk();}
              else if(action.bump) start("stumble",510,{from:state.slice(),edge:action.end});
              else start("sit-down",690);
            }
            break;
          }
          case "stumble":
            // Plant a foot and put a hand out, then rock back from the edge.
            x=shortRange(action.edge+2.8*ease(cap((t-.29)/.71)));
            state=t<.35?blend(action.from,brace,ease(t/.35)):
              t<.77?blend(brace,recoil,ease((t-.35)/.42)):
              blend(recoil,chuckle,ease((t-.77)/.23));
            if(t===1){
              laugh.toggleAttribute("hidden",false);
              start("giggle",980);
            }
            break;
          case "giggle": {
            const pulse=Math.max(0,Math.sin(4.15*Math.PI*t))*Math.sin(Math.PI*t);
            state=blend(chuckle,standing,ease(cap((t-.62)/.38)));
            state[1]-=.62*pulse; state[3]-=1.16*pulse; state[5]-=1.21*pulse; state[6]-=5.5*pulse;
            laugh.style.opacity=n(Math.sin(Math.PI*(.14+.86*t)));
            if(t===1){
              laugh.toggleAttribute("hidden",true);
              start("sit-down",690);
            }
            break;
          }
          case "brake":
            x=shortRange(action.x+action.distance*(1-(1-t)*(1-t)));
            state=blend(action.from,standing,ease(t));
            if(t===1)beginWalk();
            break;
          case "sit-down":
            state=keyframe(1-t);
            if(t===1){
              const show=coming?.show;
              coming=null;
              if(show&&!pending) cameo(); else settle();
            }
            break;
          case "beat": {
            state=seated.slice();
            state[5]+=.21*Math.sin(time/870);
            state[9]+=.53*Math.sin(time/590);
            if(action.fromCue && cue!==action.fromCue) settle();
            else if(t===1) engage(action.prefer);
            break;
          }
          case "reach":
            state=blend(seated,action.pose,ease(t));
            if(t===1) start("unfold",920,{pose:action.pose});
            break;
          case "unfold": {
            const object=ease(cap((t-.38)/.62));
            const actor=ease(cap((t-.21)/.66));
            state=action.pose.slice();
            state[5]-=.57*Math.sin(Math.PI*t);
            showPieces(actor,object,4.1*(1-object));
            if(t===1) start("hold",uniform(3800,5000),{pose:action.pose});
            break;
          }
          case "hold":
            if(t===1) start("stow",1230,{pose:action.pose});
            break;
          case "stow": {
            const item=1-ease(cap(t/.58)), actor=1-ease(cap((t-.22)/.57));
            state=blend(action.pose,seated,ease(cap((t-.38)/.62)));
            showPieces(actor,item,3.4*(1-item));
            if(t===1) settle(true);
            break;
          }
          case "name-stow": {
            const p=ease(t);
            state=blend(action.from,seated,p);
            showPieces(action.body*(1-p),action.item*(1-p),action.lift+3.4*p);
            if(t===1) settle();
            break;
          }
          case "rope": {
            const grip=ease(cap(t/.12));
            const lower=ease(cap((t-.10)/.28));
            const climbBack=ease(cap((t-.68)/.25));
            down=action.depth*(lower-climbBack);
            const sway=(action.swing+2.3*Math.sin(t*Math.PI*8))*Math.sin(Math.PI*cap((t-.1)/.82));
            x=shortRange(action.anchor+sway);
            state=blend(seated,hanging,grip*(1-ease(cap((t-.88)/.12))));
            const hand=x+face*state[17], handY=60+down+state[18];
            rope.setAttribute("d","M"+n(action.anchor+face*4.8)+" 59.5 Q"+n(mix(action.anchor,hand,.40))+" "+n(mix(60,handY,.52))+" "+n(hand)+" "+n(handY));
            rope.toggleAttribute("hidden",down<29);
            if(t===1){x=shortRange(action.anchor);settle(true);}
            break;
          }
        }
      }
      drawing(state);paint();
      raf=requestAnimationFrame(tick);
    }
    function measure() {
      const old=width, oldEdge=edge, laneBox=lane.getBoundingClientRect();
      width=laneBox.width;
      visibleInPage=laneBox.bottom>=0&&laneBox.top<=innerHeight;
      if(!width) return;
      laneLeft=laneBox.left;
      shortEdge=clamp(title.getBoundingClientRect().right-laneLeft+13,11,Math.max(11,width-12));
      edge=nameBoundary();
      if(!old)x=range(width-43,false);
      else if(Math.abs(width-old)>.5||Math.abs(edge-oldEdge)>.5) {
        x=shortRange(x+(width-old));
        if(mode==="walk"||mode==="brake"||mode==="pivot"||mode==="rise"){
          const goal=coming;
          pending=null;settle();
          if(goal&&mode==="sit")travel(goal.hitEdge?edge:range(goal.to,true),goal.show,goal.running,goal.hitEdge);
        }
      }
      if(motion.matches||mode==="sit") clearName();
      paint();
    }
    function pause() {
      cancelAnimationFrame(raf);clearTimeout(idle);clearTimeout(inspect);clearTimeout(relax);
      if(contactPose){contactPose=null;delete header.dataset.contactPose;boy.style.removeProperty("opacity");contactSparks?.setAttribute("opacity","0");}
      action=null;coming=null;pending=null;pointer=null;pointerPage=null;cue=null;cueServed=false;noticedAt=0;interest=0;acknowledge=0;glance=1;present=false;last=0;
      lane.classList.toggle("paused",document.hidden||motion.matches);
      settle();
      if(!document.hidden&&!motion.matches) raf=requestAnimationFrame(tick);
    }
    header.addEventListener("pointermove",event=>{
      if(motion.matches||(event.pointerType!=="mouse"&&event.pointerType!=="pen"))return;
      const r=lane.getBoundingClientRect();
      pointer={x:event.clientX-r.left,y:event.clientY-artwork.getBoundingClientRect().top};
      pointerAt=performance.now();
      proximity();
    });
    header.addEventListener("pointerleave",()=>{pointer=null;proximity();});
    document.addEventListener("pointermove",event=>{
      if(motion.matches||(event.pointerType!=="mouse"&&event.pointerType!=="pen"))return;
      const bounds=lane.getBoundingClientRect();
      pointerPage={x:event.clientX-bounds.left,y:event.clientY-artwork.getBoundingClientRect().top};
      const next=event.target.closest?.("[data-cameo]")??null;
      if(next!==cue){
        cue=next;cueSince=performance.now();cueServed=false;
      }
    });
    document.addEventListener("pointerleave",()=>{pointerPage=null;cue=null;cueServed=false;});
    let clickDiscovery;
    header.addEventListener("click",event=>{
      const locked=["sit-down","beat","reach","unfold","hold","stow","name-stow","still-prop","rope","stumble","giggle"].includes(mode);
      if(event.button!==0||mode==="contact"||locked||performance.now()<blockedUntil)return;
      const r=lane.getBoundingClientRect();
      const clicked=event.clientX-r.left, hitEdge=clicked<=edge+.5;
      clearTimeout(clickDiscovery);
      if(event.detail>=2) window.trackEasterEgg?.("header_boy","double_click");
      else if(event.detail===1) clickDiscovery=setTimeout(()=>window.trackEasterEgg?.("header_boy","click"),450);
      travel(range(clicked,true),!hitEdge,event.detail>=2,hitEdge);
    });
    motion.addEventListener("change",pause);
    document.addEventListener("visibilitychange",pause);
    const layout=new ResizeObserver(measure);
    layout.observe(lane);layout.observe(title);
    if(typeof IntersectionObserver==="function"){
      new IntersectionObserver(([entry])=>{visibleInPage=entry.isIntersecting;}).observe(lane);
    }
    $("sit").toggleAttribute("hidden",true);
    measure();pause();
  })();
