(() => {
  const button=document.querySelector('.name-reveal');
  if(!button) return;
  const shortText=button.querySelector('.name-short');
  const longText=button.querySelector('.name-long');
  const svg=button.querySelector('.name-ink');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const ns='http://www.w3.org/2000/svg';
  const cap=x=>Math.min(1,Math.max(0,x));
  const ease=x=>{const p=cap(x);return p*p*(3-2*p);};
  // The visible surnames stay as HTML text. Only the C-to-mark bridge is drawn.
  const bridge=document.createElementNS(ns,'path');
  const mark=document.createElementNS(ns,'path');
  mark.setAttribute('class','name-brush');
  mark.setAttribute('d','M2.10 12.25C5.36 12.10 5.97 10.94 7.41 8.43C8.66 6.25 10.33 4.18 14 3.35C11.79 4.95 10.93 6.44 9.67 8.64C8.22 11.22 6.04 13.20 2.10 12.25Z');
  mark.setAttribute('transform','translate(-.55 .31) scale(.82)');
  svg.append(bridge,mark);
  const letter=[8,2.4,6.9,1.1,4.9,.9,3.4,2,1.8,3.2,1.4,5.7,1.9,8.2,2.4,10.5,4.5,11.6,6.5,10.8,7,10.6,7.8,9.9,8.2,9.4];
  const axis=[13.6,3.6,11.7,4.3,10.6,5.2,9.35,6.73,8.1,8.1,7.83,9.19,6.53,10.4,5.5,11.5,4.55,11.88,3.85,12.02,3.4,12.12,2.88,12.2,2.3,12.22].map((v,i)=>v*.82+(i%2?.31:-.55));
  const dims=[];
  svg.setAttribute('viewBox','0 0 16 14');
  function measure(){
    for(const [i,node] of [shortText,longText].entries()){
      const range=document.createRange();
      range.setStart(node.firstChild,0);
      range.setEnd(node.firstChild,1);
      dims[i]={width:node.getBoundingClientRect().width,c:range.getBoundingClientRect().width};
    }
    if(dims[0].c>0) svg.style.width=`${16*dims[0].c/8.9}px`;
    render(pos);
  }

  const erase=210, turn=270, hold=125, write=820;
  const eraseEnd=erase, iconStart=eraseEnd+turn, iconEnd=iconStart+hold;
  const turnEnd=iconEnd+turn, end=turnEnd+write;
  function show(node,dimensions,width,opacity=1){
    node.style.opacity=String(opacity);
    const hidden=Math.max(0,dimensions.width-width);
    node.style.clipPath=hidden>.05?`inset(-2px ${hidden}px -2px 0px)`:'none';
  }
  function morph(p){
    const f=ease(p), alpha=ease((f-.63)/.37);
    const coords=letter.map((v,i)=>(v+(axis[i]-v)*f).toFixed(2));
    bridge.setAttribute('d','M'+coords.slice(0,2).join(' ')+' C'+[2,8,14,20].map(i=>coords.slice(i,i+6).join(' ')).join(' C'));
    bridge.style.strokeWidth=String(.91+.77*f);
    bridge.style.opacity=String(1-alpha);
    mark.style.opacity=String(alpha);
  }
  function render(t){
    const [short,long]=dims;
    if(!short||!long) return;
    shortText.style.opacity=longText.style.opacity='0';
    svg.style.opacity='0';
    bridge.style.opacity=mark.style.opacity='0';
    if(t<=eraseEnd){
      const p=cap(t/erase);
      const fast=1-(1-p)*(1-p);
      show(shortText,short,short.width+(short.c-short.width)*fast);
    }else if(t<iconStart){
      const p=cap((t-eraseEnd)/turn);
      const cross=ease(p/.18);
      show(shortText,short,short.c,1-cross);
      svg.style.opacity=String(cross);
      morph(p);
    }else if(t<=iconEnd){
      svg.style.opacity=mark.style.opacity='1';
    }else if(t<turnEnd){
      const p=cap((t-iconEnd)/turn);
      const cross=ease((p-.82)/.18);
      show(longText,long,long.c,cross);
      svg.style.opacity=String(1-cross);
      morph(1-p);
    }else{
      const p=cap((t-turnEnd)/write);
      const accelerate=.18*p+.82*p*p;
      show(longText,long,long.c+(long.width-long.c)*accelerate);
    }
  }
  let pos=0,target=0,frame=0,last=0,timer,hover=false,pinned=false,focused=false;
  function tick(now){
    const dt=last?Math.min(36,now-last):16;
    last=now;
    pos+=Math.sign(target-pos)*Math.min(Math.abs(target-pos),dt);
    render(pos);
    if(pos!==target)frame=requestAnimationFrame(tick);
    else {frame=0;last=0;}
  }
  function sync(){
    target=hover||pinned||focused?end:0;
    button.setAttribute('aria-expanded',String(target===end));
    button.setAttribute('aria-label',target===end?'Henrique Carvalho Coelho':'Henrique Coelho');
    if(motion.matches){
      cancelAnimationFrame(frame);frame=0;last=0;pos=target;render(pos);
    }else if(!frame&&pos!==target) frame=requestAnimationFrame(tick);
  }
  function reset(){clearTimeout(timer);hover=pinned=focused=false;sync();}
  button.addEventListener('pointerenter',e=>{
    if(e.pointerType!=='mouse') return;
    timer=setTimeout(()=>{hover=true;sync();},155);
  });
  button.addEventListener('pointerleave',()=>{clearTimeout(timer);hover=false;sync();});
  button.addEventListener('focus',()=>{focused=button.matches(':focus-visible');sync();});
  button.addEventListener('blur',()=>{focused=false;sync();});
  button.addEventListener('click',e=>{
    e.stopPropagation();
    pinned=!pinned;
    if(!pinned){hover=false;focused=false;clearTimeout(timer);}
    sync();
  });
  button.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&target){e.stopPropagation();reset();}
  });
  document.addEventListener('pointerdown',e=>{if(pinned&&!button.contains(e.target))reset();});
  motion.addEventListener('change',sync);
  button.setAttribute('data-ink-ready','');
  measure();
  if(typeof ResizeObserver==='function') new ResizeObserver(measure).observe(shortText);
  else addEventListener('resize',measure);
})();
