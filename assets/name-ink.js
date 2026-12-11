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
  const glyph={
    C:[8.9,'M8 2.4C6.9 1.1 4.9 .9 3.4 2C1.8 3.2 1.4 5.7 1.9 8.2C2.4 10.5 4.5 11.6 6.5 10.8C7 10.6 7.8 9.9 8.2 9.4'],
    a:[6.15,'M4.95 5.8Q4.1 4.7 3.25 4.75C1.95 4.76 .85 5.8 .9 7.75C.96 9.4 1.87 10.35 3.15 10.35Q4.27 10.35 5.1 9.25','M5.16 4.9L5.09 10.3'],
    r:[4.58,'M1.25 4.9L1.2 10.25','M1.26 6.75Q2.24 4.5 4.1 4.98'],
    v:[5.82,'M.86 5.1Q1.8 7.9 3.05 10.24L5.45 4.95'],
    l:[2.76,'M1.6 1.42Q1.45 5.8 1.56 10.3'],
    h:[6.09,'M1.25 1.59L1.23 10.3','M1.23 6.52Q2.33 4.75 3.62 4.8Q5.05 4.84 5.03 6.73L5.05 10.29'],
    o:[6.11,'M3.3 4.78C1.8 4.78 .95 5.98 .95 7.58C.95 9.32 1.85 10.4 3.26 10.4C4.72 10.4 5.51 9.2 5.51 7.55C5.51 5.88 4.68 4.79 3.3 4.78'],
    e:[5.98,'M.94 7.4L5.23 7.35C5.22 5.78 4.43 4.75 3.11 4.75C1.79 4.75 .9 6.12 .94 7.59C.97 9.29 1.9 10.34 3.34 10.34Q4.45 10.34 5.15 9.65'],
  };
  const make=(type,attrs={})=>{
    const node=document.createElementNS(ns,type);
    for(const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
    return node;
  };
  function word(value){
    const group=make('g');
    const parts=[];
    let x=0,time=0;
    svg.append(group);
    for(const letter of value){
      if(letter===' '){x+=3.6;time+=26;continue;}
      const [width,...paths]=glyph[letter];
      for(const d of paths){
        const path=make('path',{d,transform:`translate(${x} 0)`,pathLength:1,'stroke-dasharray':'1 1'});
        group.append(path);
        const duration=Math.max(23,Math.min(88,path.getTotalLength()*4.8));
        parts.push({path,start:time,duration});
        time+=duration+6;
      }
      x+=width;
    }
    return {group,parts,time,width:x};
  }
  const short=word('Coelho'), long=word('Carvalho Coelho');
  const bridge=make('path');
  const mark=make('path',{class:'name-brush',d:'M2.10 12.25C5.36 12.10 5.97 10.94 7.41 8.43C8.66 6.25 10.33 4.18 14 3.35C11.79 4.95 10.93 6.44 9.67 8.64C8.22 11.22 6.04 13.20 2.10 12.25Z',transform:'translate(-.55 .31) scale(.82)'});
  svg.append(bridge,mark);
  const letter=[8,2.4,6.9,1.1,4.9,.9,3.4,2,1.8,3.2,1.4,5.7,1.9,8.2,2.4,10.5,4.5,11.6,6.5,10.8,7,10.6,7.8,9.9,8.2,9.4];
  const axis=[13.6,3.6,11.7,4.3,10.6,5.2,9.35,6.73,8.1,8.1,7.83,9.19,6.53,10.4,5.5,11.5,4.55,11.88,3.85,12.02,3.4,12.12,2.88,12.2,2.3,12.22].map((v,i)=>v*.82+(i%2?.31:-.55));
  const dim=0.75+long.width;
  svg.setAttribute('viewBox',`0 0 ${dim} 14`);
  function measure(){
    const unit=shortText.getBoundingClientRect().width/short.width;
    if(unit>0)svg.style.width=`${dim*unit}px`;
  }
  new ResizeObserver(measure).observe(shortText);
  measure();

  const fade=102, erase=440, turn=375, hold=130, write=680, settle=95;
  const eraseEnd=fade+erase, iconStart=eraseEnd+turn, iconEnd=iconStart+hold;
  const turnEnd=iconEnd+turn, written=turnEnd+write, end=written+settle;
  const first=s=>s.parts[0].duration;
  function trace(group,time){
    group.group.style.display='';
    for(const segment of group.parts){
      const p=cap((time-segment.start)/segment.duration);
      segment.path.style.visibility=p>0?'visible':'hidden';
      segment.path.style.strokeDashoffset=String(1-p);
    }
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
    shortText.style.opacity=String(1-ease(t/fade));
    longText.style.opacity=String(ease((t-written)/settle));
    svg.style.opacity=String(ease(t/fade)*(1-ease((t-written)/settle)));
    short.group.style.display=long.group.style.display='none';
    bridge.style.opacity=mark.style.opacity='0';
    if(t<=eraseEnd){
      trace(short,short.time+(first(short)-short.time)*cap((t-fade)/erase));
    }else if(t<iconStart){
      morph((t-eraseEnd)/turn);
    }else if(t<=iconEnd){
      mark.style.opacity='1';
    }else if(t<turnEnd){
      morph(1-(t-iconEnd)/turn);
    }else{
      trace(long,first(long)+(long.time-first(long))*cap((t-turnEnd)/write));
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
  render(0);
})();
