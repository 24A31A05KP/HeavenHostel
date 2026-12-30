async()=>{
    const {interactionSystem:use,inventory:a,startPlaying,ghosts:g}=__game;
    const {ALL,story}=await import("/js/story.js");
    const {theCase}=await import("/js/gen.js");
    const {menu}=await import("/js/menu.js");
    const check=(v,name)=>{if(!v)throw Error(name);console.log("PASS",name)};
    const wait=ms=>new Promise(ok=>setTimeout(ok,ms));
    const touch=document.body.classList.contains("touch");
    document.body.requestPointerLock=()=>{};
    menu.stopPractice();a.reset();startPlaying();g.reset(false);
    const c=theCase();
    const station=id=>use.interactableObjects.find(o=>o.userData.puzzleId===id);
    const press=code=>{
        const key=code.replace(/^(Digit|Key)/,"").toLowerCase();
        for(const type of ["keydown","keyup"])document.body.dispatchEvent(new KeyboardEvent(type,{key,code,bubbles:true,cancelable:true}));
    };
    const enter=code=>{
        if(!touch)return press(code);
        const text={Enter:"OK",ArrowLeft:"◀",ArrowRight:"▶",Backspace:"DEL"}[code]||code.replace(/^(Key|Digit)/,"");
        const btn=[...document.querySelectorAll("#hh-pad button")].find(b=>b.offsetHeight>0&&b.textContent===text);
        if(!btn)throw Error("missing touch key "+text);
        btn.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true}));
    };
    const open=async id=>{
        const o=station(id);check(!!o,id+" station present");
        o.userData.interact();if(touch)await wait(145);
        check(a.mode==="puzzle"&&!story.busy,id+" accepting input");
    };
    const close=id=>{
        check(a.mode==="view"&&story.solved(id)&&a.has("clue_"+id),id+" reward");
        press("KeyQ");check(!a.reading,id+" reader closes");
    };
    const advance=flag=>{
        story.tick();
        for(let k=0;k<60&&story.busy;k++)press("Enter");
        check(a.flag(flag)&&!story.busy&&!a.reading,"transition "+flag);
    };
    const find=re=>use.interactableObjects.find(o=>re.test(o.userData.getPrompt?.()||""));
    const world=async(id,re,ms)=>{
        const o=find(re);check(o,id+" object present");
        o.userData.interact();
        for(let t=0;t<ms+1000&&!story.solved(id);t+=100)await wait(100);
        close(id);
    };
    const locked=id=>{station(id).userData.interact();check(!a.reading&&!story.solved(id),id+" locked early")};
    locked("fuse");locked("cellar");locked("candles");
    await open("drawer");enter("Digit9");enter("Enter");
    check(a.mode==="puzzle"&&!story.solved("drawer"),"wrong answer gives another try");
    enter("Digit"+c.code.at(-1));enter("Enter");close("drawer");
    await open("cipher");for(const ch of c.word)enter("Key"+ch);enter("Enter");close("cipher");
    await world("book",new RegExp("Pull out the "+c.book.color+" book","i"),1800);
    // Recreate the state of a tab closed after earning the last clue of a chapter.
    story.queue.length=0;delete a.defs.clue_book;
    story.restoreProgress();story.restoreProgress();
    check(a.readable("clue_book")&&story.queue.join()==="story","recover held page and exactly one chapter");
    advance("story_shown");
    await open("fuse");c.fuse.sol.forEach((v,i)=>{if(v)enter("Key"+"ABCDEF"[i])});enter("Enter");close("fuse");
    await open("radio");const n=Math.round((c.radio.answer-91)*10);
    for(let i=0;i<Math.abs(n);i++)enter(n<0?"ArrowLeft":"ArrowRight");
    enter("Enter");close("radio");
    await open("keys");for(const n of c.keys.room)enter("Digit"+n);enter("Enter");close("keys");
    advance("story3_shown");
    a.add("cheese");await world("rat",/Put the cheese down/i,3700);
    a.add("handle");find(/Fit the handle on/i).userData.interact();
    check(a.flag("lever_fitted")&&!a.has("handle"),"lever fitted once");
    await world("lever",/Pull the lever$/i,1900);
    locked("candles");await open("cellar");
    for(const n of c.cellar.code)enter("Digit"+n);enter("Enter");close("cellar");
    advance("story4_shown");await open("candles");
    for(const nm of c.candles.order)enter("Digit"+(1+c.candles.shown.indexOf(nm)));
    enter("Enter");close("candles");advance("wish_known");
    check(ALL.every(id=>story.solved(id))&&a.has("blade")&&!story.next(),"ten puzzles unlock blade");
    story.solve("candles");check(!a.reading&&!story.queue.length,"no repeat reward");
    g.showDeath(204);document.querySelector("#ghost-retry").click();
    check(c===theCase()&&a.has("blade")&&ALL.every(id=>story.solved(id)),"all puzzle progress retained on retry");
    return "puzzles passed";
}
