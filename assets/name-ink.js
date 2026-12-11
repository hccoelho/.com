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
    if(target===end||pos>iconEnd) reserveName(true);
    render(pos);
  }

  const collapse=480, hold=115, unfold=820;
  const iconEnd=collapse+hold, end=iconEnd+unfold;
  // Both phases ease in and out, but collapse peaks early and unfolding peaks late.
  const front=t=>{const p=cap(t);return 1-Math.pow(1-p,3)*(1+3*p);};
  const back=t=>1-front(1-cap(t));
  function show(node,dimensions,width,opacity=1){
    node.style.opacity=String(opacity);
    const hidden=Math.max(0,dimensions.width-width);
    node.style.clipPath=hidden>.05?`inset(-2px ${hidden}px -2px 0px)`:'none';
  }
  function morph(p){
    const f=cap(p), alpha=ease((f-.63)/.37);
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
    if(t<collapse){
      const p=front(t/collapse);
      const erased=cap(p/.62), bent=cap((p-.52)/.48);
      const cross=ease((p-.54)/.11);
      show(shortText,short,short.width+(short.c-short.width)*erased,1-cross);
      svg.style.opacity=String(cross);
      if(cross>0) morph(bent);
    }else if(t<=iconEnd){
      svg.style.opacity=mark.style.opacity='1';
    }else{
      const p=back((t-iconEnd)/unfold);
      const bent=1-cap(p/.39), written=cap((p-.33)/.67);
      const cross=ease((p-.28)/.13);
      show(longText,long,long.c+(long.width-long.c)*written,cross);
      svg.style.opacity=String(1-cross);
      if(cross<1) morph(bent);
    }
  }
  let pos=0,target=0,frame=0,last=0,timer,hover=false,pinned=false,focused=false;
  let reservedRight=null, laneIsClear=()=>true;
  function reserveName(active){
    const right=active?longText.getBoundingClientRect().right:null;
    if(right===reservedRight) return;
    reservedRight=right;
    const detail={right};
    button.dispatchEvent(new CustomEvent('name:reserve',{bubbles:true,detail}));
    laneIsClear=detail.isClear??(()=>true);
  }
  function tick(now){
    const dt=last?Math.min(36,now-last):16;
    last=now;
    const next=pos+Math.sign(target-pos)*Math.min(Math.abs(target-pos),dt);
    // If he is still getting up, let the ink rest on the mark before writing.
    pos=target===end&&pos<=iconEnd&&!laneIsClear()?Math.min(next,iconEnd):next;
    if(target===0&&pos<=iconEnd) reserveName(false);
    render(pos);
    if(pos!==target)frame=requestAnimationFrame(tick);
    else {frame=0;last=0;}
  }
  function sync(){
    target=hover||pinned||focused?end:0;
    if(target===end) reserveName(true);
    else if(pos<=iconEnd||motion.matches) reserveName(false);
    button.setAttribute('aria-expanded',String(target===end));
    button.setAttribute('aria-label',target===end?'Henrique Carvalho Coelho':'Henrique Coelho');
    if(motion.matches){
      cancelAnimationFrame(frame);frame=0;last=0;pos=target;render(pos);
    }else if(!frame&&pos!==target) frame=requestAnimationFrame(tick);
  }
  function reset(){clearTimeout(timer);hover=pinned=focused=false;sync();}
  button.addEventListener('pointerenter',e=>{
    if(e.pointerType!=='mouse') return;
    timer=setTimeout(()=>{
      if(!target) window.trackEasterEgg?.('name_reveal','hover');
      hover=true;sync();
    },155);
  });
  button.addEventListener('pointerleave',()=>{clearTimeout(timer);hover=false;sync();});
  button.addEventListener('focus',()=>{
    focused=button.matches(':focus-visible');
    if(focused&&!target) window.trackEasterEgg?.('name_reveal','keyboard');
    sync();
  });
  button.addEventListener('blur',()=>{focused=false;sync();});
  button.addEventListener('click',e=>{
    e.stopPropagation();
    pinned=!pinned;
    if(pinned) window.trackEasterEgg?.('name_reveal',e.detail===0?'keyboard':'click');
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
