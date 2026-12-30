// The pause menu retains the life summary. The three world relics own the visual loss.
import { MAX_LIVES } from "./inventory.js";

export function lifeMarks(root,left){
    if(!root.children.length){
        for(let i=0;i<MAX_LIVES;i++){
            const el=document.createElement("span");
            el.className="life-mark";el.setAttribute("aria-hidden","true");
            el.innerHTML='<i class="relic"></i>';
            root.append(el);

        }
    }
    root.dataset.left=String(left);
    root.setAttribute("aria-label",left===1?"Last life remaining":left+" of "+MAX_LIVES+" lives left");
    for(const [i,el] of Array.from(root.children).entries()){
        el.classList.toggle("spent",i>=left);

    }
}

