// Session fallback for private WebViews, disabled storage and quota errors.
// A failed write shadows any older value for the remainder of the session.
const session = new Map();
let persistent;
try {
    persistent = window.localStorage;
    persistent.setItem("hh_write_probe","1");
    persistent.removeItem("hh_write_probe");
} catch { persistent = null; }

export const store = {
    get persistent(){return !!persistent && !session.size},
    getItem(key){
        if(session.has(key))return session.get(key);
        try{return persistent?.getItem(key) ?? null}catch{return null}
    },
    setItem(key,value){
        try{
            if(persistent){
                if(value===null)persistent.removeItem(key);
                else persistent.setItem(key,String(value));
                session.delete(key);
                return;
            }
        }catch{}
        session.set(key,value===null?null:String(value));
    },
    removeItem(key){this.setItem(key,null)}
};

export const SAVE_KEY="haven_save_v1";
export function checkpoint(p){
    const save={x:p.pos.x,y:p.pos.y,z:p.pos.z,yaw:p.yaw};
    if(p.stamina)save.stamina=p.stamina.snapshot();
    if(!p.grounded && Number.isFinite(p._airTop)){
        save.air={peak:p._airTop,velocity:p.verticalVelocity};
        if(p.roofFlight)save.air.roof=true;
    }
    return validSave(save);
}
export function validSave(s){
    if(!s||![s.x,s.y,s.z,s.yaw].every(Number.isFinite)||
       Math.abs(s.x)>100||Math.abs(s.z)>100||s.y< -30||s.y>35)return null;
    if(s.air && (!Number.isFinite(s.air.peak)||!Number.isFinite(s.air.velocity)||
        Math.abs(s.air.peak)>40||Math.abs(s.air.velocity)>60))return null;
    return s;
}
export function loadSave(){
    try{return validSave(JSON.parse(store.getItem(SAVE_KEY)))}catch{return null}
}
export function restoreAir(player,save){
    if(!save.air)return;
    player.roofFlight=save.air.roof===true && save.air.peak>=15.35 && player.pos.y>=13.7;
    player._airTop=save.air.peak;
    player.verticalVelocity=save.air.velocity;
    player.grounded=false;
    player.fallDrop=Math.max(0,save.air.peak-player.pos.y+player.playerHeight);
}
