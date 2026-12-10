(() => {
  const toggle = document.querySelector('.bench-say-hi');
  const panel = document.getElementById('contact-panel');
  const form = document.getElementById('contact-form');
  const message = document.getElementById('contact-message');
  const count = document.getElementById('contact-count');
  const status = document.getElementById('contact-status');
  if (!toggle || !panel || !form || !message || !count || !status) return;
  const wrapper = toggle.closest('.contact-float');
  const close = panel.querySelector('.contact-close');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const outline = panel.querySelector('.contact-panel-outline');
  const thanks = panel.querySelector('.contact-thanks');
  const introTitle = panel.querySelector('#contact-title');
  const introCopy = panel.querySelector('.contact-intro');
  const scroll = panel.querySelector('.contact-scroll');
  const announcement = document.getElementById('contact-delivery-announcement');
  const visitorTemplate = document.getElementById('contact-visitor-template');
  const svgNS = 'http://www.w3.org/2000/svg';
  let open = false, motion = null, submitted = false, visit = null;

  // Both resting outlines and the moving surface use this one right-tailed contour.
  function bubble(w, h, r, tail) {
    const x = w - 2, y = h - tail - 2, t = x - 15;
    const xy = (a, b) => `${a.toFixed(2)} ${b.toFixed(2)}`;
    return `M${xy(r+3,2.5)} C${xy(8,2)} ${xy(2,8)} ${xy(2.5,r+3)}
      L${xy(2.5,y-r+1)} Q${xy(2,y)} ${xy(r+2,y)}
      C${xy(w*.42,y+.35)} ${xy(t-32,y-.1)} ${xy(t-13,y)}
      Q${xy(t-5,h-2.5)} ${xy(t+4,h-2)}
      Q${xy(t,y+2)} ${xy(t+1,y-.9)}
      Q${xy(x,y-2.5)} ${xy(x-0.2,y-r+1)}
      L${xy(x-0.25,r+2)} Q${xy(x-0.3,2.1)} ${xy(x-r,2.2)}
      Q${xy(w*.55,1.5)} ${xy(r+3,2.5)} Z`;
  }
  function draw(svg,w,h,r,tail) {
    if (w < 1 || h < 1) return;
    svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
    svg.firstElementChild.setAttribute('d',bubble(w,h,r,tail));
  }
  function panelOutline() {
    const p=panel.getBoundingClientRect();
    if(p.width && p.height) draw(outline,p.width,p.height,19,12);
  }
  const mix=(a,b,t)=>a+(b-a)*t;
  function shape(el,r,tail) {
    const b=el.getBoundingClientRect();
    return [b.left,b.top,b.width,b.height,r,tail];
  }
  function finish() {
    if(!motion) return;
    const active=motion;
    motion=null;
    cancelAnimationFrame(active.frame);
    active.svg.remove();
    panel.removeAttribute('data-morphing');
    panel.hidden=!open;
    if(!open) { toggle.style.removeProperty('visibility'); resetThanks(); }
    if(active.focus) (open ? close : toggle).focus({preventScroll:true});
  }
  function setOpen(next,focus=false) {
    if(next===open) return;
    const from=motion?.current ?? (open ? shape(panel,19,12) : shape(toggle,17,8));
    if(motion) { motion.focus=false; finish(); }
    open=next;
    if(!open) clearVisit();
    toggle.setAttribute('aria-expanded',String(open));
    if(open) { panel.hidden=false; panelOutline(); }
    const to=open ? shape(panel,19,12) : shape(toggle,17,8);
    if(reduced.matches||!from[2]||!to[2]) {
      panel.hidden=!open;
      if(!open) resetThanks();
      if(focus) (open ? close : toggle).focus({preventScroll:true});
      return;
    }
    const svg=document.createElementNS(svgNS,'svg');
    svg.setAttribute('class','contact-surface contact-morph-surface');
    svg.setAttribute('aria-hidden','true');
    svg.append(document.createElementNS(svgNS,'path'));
    wrapper.append(svg);
    panel.setAttribute('data-morphing','');
    toggle.style.visibility='hidden';
    const active={svg,frame:0,current:from,focus};
    motion=active;
    let start;
    function paint(values) {
      const [x,y,w,h,r,tail]=values;
      Object.assign(svg.style,{left:`${x}px`,top:`${y}px`,width:`${w}px`,height:`${h}px`});
      draw(svg,w,h,r,tail);
    }
    paint(from);
    function tick(now) {
      if(motion!==active) return;
      start??=now;
      const t=Math.min(1,(now-start)/(open?285:225));
      const e=t*t*(3-2*t);
      active.current=from.map((v,i)=>mix(v,to[i],e));
      paint(active.current);
      if(t===1) finish(); else active.frame=requestAnimationFrame(tick);
    }
    active.frame=requestAnimationFrame(tick);
  }

  function resetThanks() {
    if(!thanks) return;
    thanks.hidden=true;
    form.hidden=false;
    introTitle.hidden=false;
    introCopy.hidden=false;
    panel.setAttribute('aria-labelledby','contact-title');
  }
  function clearVisit() {
    if(!visit) return;
    const active=visit;
    visit=null;
    for(const animation of active.animations) animation.cancel();
    clearTimeout(active.timer);
    active.sprite?.remove();
    active.header?.removeAttribute('data-contact-visit');
  }
  function closeAfterThanks(active) {
    if(visit!==active||!open) return;
    setOpen(false,wrapper.contains(document.activeElement));
  }
  function completeDelivery() {
    if(announcement) announcement.textContent='Message sent. Thank you for saying hi!';
    if(!open||!thanks) return;
    clearVisit();
    const focused=wrapper.contains(document.activeElement);
    const before=scroll.getBoundingClientRect().height;
    form.hidden=true;
    introTitle.hidden=true;
    introCopy.hidden=true;
    thanks.hidden=false;
    const title=thanks.querySelector('.contact-thanks-title');
    title.id='contact-thanks-title';
    panel.setAttribute('aria-labelledby',title.id);
    if(focused) title.focus({preventScroll:true});
    const active={animations:[],timer:0,sprite:null,header:null};
    visit=active;
    if(reduced.matches||!visitorTemplate||!Element.prototype.animate){
      active.timer=setTimeout(()=>closeAfterThanks(active),2900);
      return;
    }
    const after=scroll.getBoundingClientRect().height;
    if(Math.abs(before-after)>1) active.animations.push(scroll.animate(
      [{height:`${before}px`},{height:`${after}px`}],{duration:235,easing:'cubic-bezier(.22,.75,.24,1)'}
    ));
    active.timer=setTimeout(()=>launchVisitor(active),245);
  }
  function launchVisitor(active) {
    if(visit!==active||!open) return;
    const boy=document.getElementById('boy');
    const header=document.querySelector('.bench-head');
    const art=boy?.getBoundingClientRect();
    const card=thanks.getBoundingClientRect();
    const homeVisible=!!art&&art.bottom>0&&art.top<innerHeight&&art.width>0;
    const target={x:card.left+5,y:card.top+card.height/2-25};
    const home=homeVisible ? {x:art.left+art.width/2-20,y:art.bottom-42}
      : {x:target.x-17,y:target.y-19};
    const sprite=visitorTemplate.content.firstElementChild.cloneNode(true);
    active.sprite=sprite;
    active.header=header;
    header?.setAttribute('data-contact-visit','');
    document.body.append(sprite);
    const distance=Math.hypot(home.x-target.x,home.y-target.y);
    const flight=homeVisible?Math.min(640,Math.max(410,distance*.85)):320;
    const hold=1550, total=flight*2+hold;
    const a=flight/total, b=(flight+hold)/total;
    const pose=(p,r=0,s=1)=>`translate(${p.x}px,${p.y}px) rotate(${r}deg) scale(${s})`;
    const via={x:mix(home.x,target.x,.68)-12,y:mix(home.y,target.y,.52)};
    const travel=sprite.animate([
      {transform:pose(home,0,.9),opacity:homeVisible?1:0,offset:0,easing:'ease-out'},
      {transform:pose(via,-9,.98),opacity:1,offset:a*.57,easing:'ease-in-out'},
      {transform:pose(target,0,1),opacity:1,offset:a,easing:'ease-in-out'},
      {transform:pose({x:target.x,y:target.y-2},3,1),opacity:1,offset:a+.085,easing:'ease-in-out'},
      {transform:pose(target,0,1),opacity:1,offset:b,easing:'ease-in'},
      {transform:pose(via,8,.95),opacity:1,offset:b+(1-b)*.52,easing:'ease-out'},
      {transform:pose(home,0,.9),opacity:homeVisible?1:0,offset:1},
    ],{duration:total,fill:'both'});
    active.animations.push(travel);
    travel.finished.then(()=>closeAfterThanks(active),()=>{});
  }

  toggle.addEventListener('click',event=>setOpen(!open,event.detail===0));
  close.addEventListener('click',()=>setOpen(false,true));
  document.addEventListener('pointerdown',event=>{
    if(open && !wrapper.contains(event.target)) setOpen(false,false);
  });
  wrapper.addEventListener('keydown',event=>{
    if(!open||event.key!=='Escape') return;
    event.preventDefault();
    setOpen(false,true);
  });
  if(typeof ResizeObserver==='function') new ResizeObserver(panelOutline).observe(panel);
  addEventListener('resize',()=>{finish();panelOutline();if(visit&&open) closeAfterThanks(visit);});
  reduced.addEventListener('change',()=>{finish();if(visit&&open) closeAfterThanks(visit);});

  form.addEventListener('input',()=>{
    message.setCustomValidity('');
    status.textContent='';
    const max=message.maxLength, length=message.value.length;
    count.textContent=length>=max-150 ? `${length.toLocaleString('en-US')} / ${max.toLocaleString('en-US')}` : '';
  });
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(!message.value.trim()){
      message.setCustomValidity('Write a quick message before sending.');
      message.reportValidity();
      return;
    }
    if(submitted) return;
    const send=form.querySelector('button[type="submit"]');
    submitted=true;
    send.disabled=true;
    status.textContent='Sending…';
    try {
      const response=await fetch('/api/contact',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      if(!response.ok) {
        const result=await response.json().catch(()=>null);
        const issues={
          CONTACT_KEY_MISSING:'Vercel is missing BREVO_API_KEY for this deployment.',
          CONTACT_SENDER_MISSING:'Vercel is missing a valid CONTACT_FROM_EMAIL for this deployment.',
          CONTACT_ORIGIN:'The form request did not match the preview origin.',
          CONTACT_RATE:'Too many attempts. Wait a few minutes and try again.',
          BREVO_IP:'Brevo blocked the Vercel server IP.',
          BREVO_AUTH:'Brevo did not accept the API key or its permissions.',
          BREVO_RATE:'Brevo is limiting sends right now.',
          BREVO_REJECTED:'Brevo rejected the send. Check the verified sender and Brevo account status.',
          BREVO_UNAVAILABLE:'Brevo returned a server error.',
          BREVO_NETWORK:'The Vercel function could not reach Brevo.',
        };
        const issue=result?.code && Object.hasOwn(issues,result.code)?issues[result.code]:null;
        const preview=location.hostname.endsWith('.vercel.app');
        status.textContent=preview
          ? (issue??`The contact function returned HTTP ${response.status}.`)
          : 'I couldn’t send your message. Try again, or email hello@hccoelho.com.';
        return;
      }
      const receipt=await response.json().catch(()=>null);
      if(receipt?.ok!==true) throw new Error('Missing submission receipt');
      form.reset();
      count.textContent='';
      status.textContent='';
      completeDelivery();
    } catch {
      status.textContent='I couldn’t send your message. Try again, or email hello@hccoelho.com.';
    } finally {
      submitted=false;
      send.disabled=false;
    }
  });
  toggle.hidden=false;
  const b=toggle.getBoundingClientRect();
  draw(toggle.querySelector('.say-hi-outline'),b.width,b.height,17,8);
})();
