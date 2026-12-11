(() => {
  const trigger=document.querySelector('.work-trail-trigger');
  const panel=document.getElementById('work-trail');
  if(!trigger||!panel) return;
  const work=trigger.closest('.bench-work');
  const disclosures=work.querySelector('.work-disclosures');
  const close=panel.querySelector('.work-trail-close');
  const scroller=panel.querySelector('.work-trail-scroll');
  const track=panel.querySelector('.work-trail-track');
  const svg=panel.querySelector('.work-trail-ink');
  const path=svg.querySelector('path');
  const stops=[...panel.querySelectorAll('.work-trail-stop')];
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const offsets=[17,24,38,29,15,22,40,33,19,14,27,40,30,16,23,39,32];
  let dwell=0,leave=0,frame=0,pinned=false;
  let hintTimer=0,hintFrame=0,hintTarget=null,lastLetter=-1,workVisible=false;
  const letters=[...trigger.querySelectorAll('.work-letter')].map(el=>({
    id:el.dataset.workLetter,plain:el.querySelector('.work-letter-plain'),
    ink:el.querySelector('.work-letter-ink'),stroke:el.querySelector('.work-letter-stroke'),
    arm:el.querySelector('.work-letter-arm'),mark:el.querySelector('.work-letter-mark'),
  }));
  const cap=n=>Math.max(0,Math.min(1,n));
  const easy=n=>{const t=cap(n);return t*t*(3-2*t);};
  const shapes={
    W:{main:[1.6,3,2.4,6.3,3.1,9.7,4.5,13,5.6,9.8,6.8,6.3,8,3.5,9.1,6.6,10.2,9.8,11.5,13,12.7,9.7,13.7,6.2,14.4,3]},
    O:{main:[8,2.4,11.1,2.4,13.3,4.5,13.3,8,13.3,11.5,11.1,13.6,8,13.6,4.9,13.6,2.7,11.5,2.7,8,2.7,4.5,4.9,2.4,8,2.4]},
    R:{main:[3,13.4,3,10,3,6.2,3,2.6,5.2,2.6,8.1,2.3,10.1,2.95,13,3.8,13,7,10.4,7.9,8.2,8.65,5.5,8.2,3,8.2],arm:[7.5,8.2,8.8,9.8,10.5,11.6,12.4,13.5]},
    K:{main:[3.2,13.4,3.2,12.6,3.2,11.7,3.2,10.8,3.2,9.9,3.2,9,3.2,8.1,3.2,7.2,3.2,6.3,3.2,5.4,3.2,4.5,3.2,3.6,3.2,2.7],arm:[12.7,2.7,9.9,4.8,6.5,7.5,3.2,9.1,6.2,7.4,9.2,10.8,13,13.4]},
  };
  const brush=[2.1,12.1,3,12,3.9,11.9,4.65,11.4,5.6,10.9,6.55,9.8,7.55,8.45,
    8.6,7.1,9.7,5.9,10.45,5.45,11.35,4.6,12.6,4.05,14,3.4];
  function curve(points){
    const p=points.map(n=>n.toFixed(2));
    let d='M'+p.slice(0,2).join(' ');
    for(let i=2;i<p.length;i+=6) d+=' C'+p.slice(i,i+6).join(' ');
    return d;
  }
  function canHint(){return workVisible&&!document.hidden&&panel.hidden&&!motion.matches;}
  function finishHint(){
    clearTimeout(hintTimer);cancelAnimationFrame(hintFrame);
    if(hintTarget){
      hintTarget.plain.style.removeProperty('opacity');
      hintTarget.ink.style.removeProperty('opacity');
      hintTarget=null;
    }
  }
  function scheduleHint(){
    clearTimeout(hintTimer);
    if(!canHint()||hintTarget||letters.length!==4) return;
    hintTimer=setTimeout(playHint,lastLetter<0?2300:22000+Math.random()*18000);
  }
  function playHint(){
    if(!canHint()||hintTarget) return;
    const available=[0,1,2,3].filter(i=>i!==lastLetter);
    const index=lastLetter<0 ? 0 : available[Math.floor(Math.random()*available.length)];
    lastLetter=index;
    const target=letters[index], glyph=shapes[target.id];
    hintTarget=target;
    let start;
    const total=1750;
    function tick(now){
      start??=now;
      const ms=now-start;
      if(ms>=total||!canHint()){finishHint();scheduleHint();return;}
      const morph=easy((ms-120)/450)*(1-easy((ms-1070)/470));
      const blend=easy((ms-40)/145)*(1-easy((ms-1520)/175));
      const exact=easy((morph-.68)/.32);
      const lerp=(a,b)=>a+(b-a)*morph;
      target.stroke.setAttribute('d',curve(glyph.main.map((v,i)=>lerp(v,brush[i]))));
      target.stroke.style.opacity=String(1-exact);
      if(glyph.arm){
        const armFade=1-easy(morph/.7);
        target.arm.setAttribute('d',curve(glyph.arm.map((v,i)=>lerp(v,i%2?7.5:8.5))));
        target.arm.style.opacity=String(armFade);
      }else target.arm.removeAttribute('d');
      target.mark.style.opacity=String(exact);
      target.ink.style.opacity=String(blend);
      target.plain.style.opacity=String(1-blend);
      hintFrame=requestAnimationFrame(tick);
    }
    hintFrame=requestAnimationFrame(tick);
  }

  for(const stop of stops){
    let wordIndex=0;
    for(const line of stop.querySelectorAll('.trail-date,h4,.trail-detail')){
      const text=line.textContent.trim();
      const sr=document.createElement('span');
      sr.className='visually-hidden';
      sr.textContent=text;
      const display=document.createElement('span');
      display.setAttribute('aria-hidden','true');
      text.split(/\s+/).forEach((word,i)=>{
        if(i) display.append(' ');
        const span=document.createElement('span');
        span.className='trail-word';
        span.textContent=word;
        span.style.setProperty('--word-delay',`${90+Math.min(950,wordIndex++*33)}ms`);
        display.append(span);
      });
      line.replaceChildren(sr,display);
    }
  }

  function draw() {
    if(panel.hidden) return;
    const height=track.offsetHeight;
    const top=track.getBoundingClientRect().top;
    const points=stops.map((stop,i)=>{
      const x=offsets[i%offsets.length];
      const dot=stop.querySelector('.trail-dot');
      dot.style.left=`${x}px`;
      const box=dot.getBoundingClientRect();
      return [x,box.top-top+box.height/2];
    });
    svg.setAttribute('viewBox',`0 0 52 ${height}`);
    const [x0,y0]=points[0];
    let d=`M${x0} 1 Q${x0-7} ${y0*.52} ${x0} ${y0}`;
    for(let i=1;i<points.length;i++){
      const [ax,ay]=points[i-1], [bx,by]=points[i];
      const bend=(by-ay)*.54;
      d+=` C${ax} ${ay+bend} ${bx} ${by-bend} ${bx} ${by}`;
    }
    const [xn,yn]=points.at(-1);
    path.setAttribute('d',d+` Q${xn+6} ${(yn+height)/2} ${xn+1} ${height-3}`);
    reveal();
  }
  function reveal(){
    if(panel.hidden) return;
    const fold=scroller.scrollTop+scroller.clientHeight;
    path.style.strokeDashoffset=String(motion.matches?0:Math.max(0,1-fold/Math.max(1,track.offsetHeight)));
    let rank=0;
    for(const stop of stops){
      if(!stop.classList.contains('trail-revealed')&&(motion.matches||stop.offsetTop+23<fold)){
        stop.style.setProperty('--trail-delay',`${Math.min(220,rank++*62)}ms`);
        stop.classList.add('trail-revealed');
      }
    }
  }
  function open(pin=false,source='hover'){
    clearTimeout(dwell);clearTimeout(leave);
    pinned ||=pin;
    if(!panel.hidden) return;
    window.trackEasterEgg?.('work_timeline',source);
    finishHint();
    panel.hidden=false;
    trigger.setAttribute('aria-expanded','true');
    trigger.tabIndex=-1;
    if(trigger===document.activeElement||disclosures?.contains(document.activeElement))
      scroller.focus({preventScroll:true});
    if(disclosures) disclosures.inert=true;
    scroller.scrollTop=0;
    if(!motion.matches){
      path.style.strokeDashoffset='1';
      for(const stop of stops) stop.classList.remove('trail-revealed');
      // Keep the first frame blank so the line can draw in from the top.
      frame=requestAnimationFrame(()=>{frame=requestAnimationFrame(draw);});
    } else draw();
  }
  function dismiss(focus=false){
    clearTimeout(dwell);clearTimeout(leave);cancelAnimationFrame(frame);
    if(panel.hidden) return;
    panel.hidden=true;
    trigger.setAttribute('aria-expanded','false');
    trigger.removeAttribute('tabindex');
    if(disclosures) disclosures.inert=false;
    pinned=false;
    scheduleHint();
    if(focus) trigger.focus({preventScroll:true});
  }
  trigger.addEventListener('pointerenter',event=>{
    if(event.pointerType!=='mouse'||!panel.hidden) return;
    clearTimeout(dwell);
    dwell=setTimeout(()=>open(),720);
  });
  trigger.addEventListener('pointerleave',()=>clearTimeout(dwell));
  work.addEventListener('pointerenter',()=>clearTimeout(leave));
  work.addEventListener('pointerleave',event=>{
    if(event.pointerType==='mouse'&&!pinned&&!panel.hidden&&!panel.contains(document.activeElement))
      leave=setTimeout(()=>dismiss(),450);
  });
  trigger.addEventListener('click',event=>{
    if(!panel.hidden&&pinned){dismiss(false);return;}
    open(true,event.detail===0?'keyboard':'click');
    if(event.detail===0) scroller.focus({preventScroll:true});
  });
  close.addEventListener('click',()=>dismiss(true));
  document.addEventListener('pointerdown',event=>{
    if(!panel.hidden&&!panel.contains(event.target)&&!trigger.contains(event.target)) dismiss(false);
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!panel.hidden&&!(event.defaultPrevented)){
      event.preventDefault();
      dismiss(work.contains(document.activeElement));
    }
  });
  scroller.addEventListener('scroll',reveal,{passive:true});
  motion.addEventListener('change',()=>{finishHint();draw();scheduleHint();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden) finishHint();else scheduleHint();});
  if(typeof IntersectionObserver==='function'){
    const glance=new IntersectionObserver(([entry])=>{
      workVisible=entry.isIntersecting;
      if(workVisible) scheduleHint();
      else finishHint();
    },{threshold:.6});
    glance.observe(trigger);
  } else {
    const measure=()=>{
      const r=trigger.getBoundingClientRect();
      const inView=r.top>=0&&r.bottom<=innerHeight;
      if(inView===workVisible) return;
      workVisible=inView;
      if(workVisible) scheduleHint();else finishHint();
    };
    addEventListener('scroll',measure,{passive:true});measure();
  }
  if(typeof ResizeObserver==='function') new ResizeObserver(draw).observe(track);
  else addEventListener('resize',draw);
})();
