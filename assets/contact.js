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
    if(open) window.trackContact?.('open');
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
    cancelAnimationFrame(active.frame);
    thanks.removeAttribute('data-visitor-pending');
    active.sprite?.remove();
    active.header?.dispatchEvent(new CustomEvent('contact:pose',{detail:{phase:'reset'}}));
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
    const active={animations:[],timer:0,frame:0,sprite:null,header:null};
    visit=active;
    if(reduced.matches||!visitorTemplate||!Element.prototype.animate){
      active.timer=setTimeout(()=>closeAfterThanks(active),2900);
      return;
    }
    const after=scroll.getBoundingClientRect().height;
    if(Math.abs(before-after)>1) active.animations.push(scroll.animate(
      [{height:`${before}px`},{height:`${after}px`}],{duration:235,easing:'cubic-bezier(.22,.75,.24,1)'}
    ));
    thanks.setAttribute('data-visitor-pending','');
    active.timer=setTimeout(()=>launchVisitor(active),240);
  }
  function launchVisitor(active) {
    if(visit!==active||!open) return;
    const header=document.querySelector('.bench-head');
    const boy=document.getElementById('boy');
    const layer=visitorTemplate.content.firstElementChild.cloneNode(true);
    const sprite=layer.querySelector('.contact-visitor');
    const sparks=layer.querySelector('.contact-visitor-sparks');
    active.sprite=layer; active.header=header;
    thanks.prepend(layer);
    const arm=sprite.querySelector('.visitor-arm');
    const marks=sprite.querySelector('.visitor-fine');
    const pose=(phase,progress=0)=>header?.dispatchEvent(new CustomEvent('contact:pose',{detail:{phase,progress}}));
    pose('begin');
    const home=boy?.getBoundingClientRect();
    const homeVisible=!!home&&home.bottom>0&&home.top<innerHeight;
    const rise=homeVisible?630:0, spin=homeVisible?505:0;
    const out=rise+spin, arrival=out+(homeVisible?110:100);
    const appear=475, hold=1240, vanish=435, gap=105;
    const greeting=arrival+appear, goodbye=greeting+hold;
    const back=goodbye+vanish+gap, settle=back+spin;
    const total=settle+rise;
    let start;
    const clamp=t=>Math.min(1,Math.max(0,t));
    const smooth=t=>{const p=clamp(t);return p*p*(3-2*p);};
    function tick(now) {
      if(visit!==active||!open) return;
      start??=now;
      const t=now-start;
      if(t<rise) pose('rise',t/rise);
      else if(t<out) pose('spin-out',(t-rise)/spin);
      else if(t<back) pose('away',1);
      else if(t<settle) pose('spin-in',(t-back)/spin);
      else if(t<total) pose('sit',(t-settle)/rise);
      else {closeAfterThanks(active);return;}

      let turn=0, alpha=0, lift=0, thumb=0, glitter=0, drift=1;
      const flash=p=>.88*Math.pow(Math.sin(Math.PI*clamp((p-.08)/.79)),1.55);
      if(t>=arrival&&t<greeting){
        const p=(t-arrival)/appear;
        turn=-360+360*smooth(p);
        alpha=smooth(p/.55);
        lift=-2.5*Math.sin(Math.PI*p);
        glitter=flash(p);
        drift=.9+.19*smooth(p);
      } else if(t>=greeting&&t<goodbye) {
        alpha=1;
        thumb=smooth((t-greeting)/420);
        lift=-.65*Math.sin(Math.PI*thumb);
      } else if(t>=goodbye&&t<goodbye+vanish) {
        const p=(t-goodbye)/vanish;
        turn=360*smooth(p);
        alpha=1-smooth((p-.28)/.72);
        thumb=1-smooth(p/.6);
        lift=-2.5*Math.sin(Math.PI*p);
        glitter=flash(p);
        drift=.9+.19*smooth(p);
      }
      if(t>=greeting) thanks.removeAttribute('data-visitor-pending');
      sprite.style.opacity=String(alpha);
      sparks.style.opacity=String(glitter);
      sparks.style.transform=`scale(${drift})`;
      sprite.style.transform=`translateY(${lift}px) perspective(108px) rotateY(${turn}deg)`;
      arm?.setAttribute('transform',`rotate(${48*(1-thumb)} 0 -19)`);
      marks?.setAttribute('opacity',String(smooth((thumb-.55)/.45)));
      // With an offscreen header the arrival is local and we never scroll the page.
      if(!homeVisible&&t>=goodbye+vanish+gap){closeAfterThanks(active);return;}
      active.frame=requestAnimationFrame(tick);
    }
    active.frame=requestAnimationFrame(tick);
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
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&visit&&open){const active=visit;closeAfterThanks(active);finish();}});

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
      window.trackContact?.('sent');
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
