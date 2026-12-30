// The native WebView and localhost static folder can already run from disk.
export async function prepareOffline(){
    const label=document.querySelector("#screen-title .version");
    const status=(state,text)=>{
        document.documentElement.dataset.offline=state;
        if(label)label.textContent=text;
    };
    if(location.hostname==="appassets.androidplatform.net")return status("native","Offline game");
    if(!navigator.serviceWorker||!isSecureContext)return;
    const root=new URL("../",import.meta.url);
    try{
        const other=await navigator.serviceWorker.getRegistration(root.href);
        if(other&&other.scope===root.href&&!/\/(offline87|sw)\.js$/.test((other.active||other.installing||other.waiting)?.scriptURL||""))return;
        const registration=await navigator.serviceWorker.register(new URL("offline87.js",root),{scope:root.href,updateViaCache:"none"});
        if(!registration.active)status("saving","Saving for offline play…");
        const worker=registration.installing;
        if(worker)worker.addEventListener("statechange",()=>{
            if(worker.state==="redundant"&&!registration.active)status("failed","Offline copy incomplete · reconnect and reload");
        });
        await navigator.serviceWorker.ready;
        status("ready","Offline ready  ·  Headphones recommended");
    }catch{status("failed","Offline save unavailable")}
}
