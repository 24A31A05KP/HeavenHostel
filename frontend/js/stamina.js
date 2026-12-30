import { VOID, DOOR_Z } from "./layout.js";

// Two long corridors plus the link across the atrium, measured along
// the patrol lanes. Same distance with a thumbstick or a keyboard.
const laneSpan=DOOR_Z+VOID.z1;
export const SPRINT_METRES=4*10.5+laneSpan; // 57.75 m before stair effort
export const RESTART=.3;
export class Stamina {
    constructor(){this.reset()}
    reset(save){
        this.level=Number.isFinite(save?.level)?Math.max(0,Math.min(1,save.level)):1;
        this.rest=Number.isFinite(save?.rest)?Math.max(0,Math.min(.85,save.rest)):0;
        this.tired=this.level<=0||(save?.tired===true&&this.level<RESTART);
    }
    snapshot(){return {level:this.level,rest:this.rest,tired:this.tired}}
    step(dt,metres,run,stairs){
        if(run && metres>0){
            this.level=Math.max(0,this.level-metres*(stairs?1.35:1)/SPRINT_METRES);
            this.rest=.85;
            if(this.level===0)this.tired=true;
            return;
        }
        const recover=Math.max(0,dt-this.rest);
        this.rest=Math.max(0,this.rest-dt);
        this.level=Math.min(1,this.level+recover/(metres>.001?5:3.6));
        if(this.level>=RESTART)this.tired=false;
    }
}

export function staminaDisplay(){
    const hud=document.createElement("div");
    hud.id="stamina";
    hud.hidden=true;
    hud.setAttribute("role","meter");
    hud.setAttribute("aria-label","Running stamina");
    hud.setAttribute("aria-valuemin","0");
    hud.setAttribute("aria-valuemax","100");
    hud.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2 5 14h6l-1 8 9-13h-6z"/></svg><div><i></i></div><span></span>';
    document.body.appendChild(hud);
    const line=hud.querySelector("i"), label=hud.querySelector("span");
    let previous=-1,oldMode="";
    return (p,show)=>{
        if(!show){hud.hidden=true;return}
        hud.hidden=false;
        const {level,tired}=p.stamina;
        const amount=Math.round(level*100);
        const mode=tired?"tired":level<RESTART?"low":p.running?"run":level===1?"full":"rest";
        if(amount!==previous||mode!==oldMode){
            hud.dataset.mode=mode;
            line.style.transform="scaleX("+level+")";
            label.textContent=tired?"RECOVER":amount+"%";
            hud.setAttribute("aria-valuenow",String(amount));
            hud.setAttribute("aria-valuetext",amount+"%"+(tired?", recovering":""));
            previous=amount;oldMode=mode;
        }
    }
}
