(() => {
  const intro=document.querySelector("[data-type-intro]");
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  if(!intro||motion.matches||document.hidden)return;

  const full=intro.textContent.trim();
  const spoken=document.createElement("span");
  spoken.className="visually-hidden";
  spoken.textContent=full;
  const display=document.createElement("span");
  display.setAttribute("aria-hidden","true");
  const letters=[];
  full.split(" ").forEach((word,i)=>{
    if(i)display.append(" ");
    const run=document.createElement("span");
    run.className="intro-word";
    for(const char of word){
      const letter=document.createElement("span");
      letter.className="intro-letter";
      letter.textContent=char;
      run.append(letter);
      letters.push(letter);
    }
    display.append(run);
  });
  intro.replaceChildren(spoken,display);
  intro.setAttribute("data-writing","");

  let cursor=0, timer, done=false;
  function finish(){
    if(done)return;
    done=true;
    clearTimeout(timer);
    intro.removeAttribute("data-writing");
    intro.textContent=full;
    document.removeEventListener("visibilitychange",visibility);
    motion.removeEventListener("change",reconsider);
  }
  function reconsider(){if(motion.matches)finish();}
  function visibility(){if(document.hidden)finish();}
  function type(){
    if(done)return;
    letters[cursor-1]?.removeAttribute("data-caret");
    const next=letters[cursor++];
    next.setAttribute("data-shown","");
    next.setAttribute("data-caret","");
    if(cursor===letters.length){timer=setTimeout(finish,210);return;}
    const pause=next.textContent===","?68:0;
    const rhythm=[9,13,10,15,19,11,9][cursor%7];
    timer=setTimeout(type,rhythm+pause);
  }
  document.addEventListener("visibilitychange",visibility);
  motion.addEventListener("change",reconsider);
  timer=setTimeout(type,200);
})();
