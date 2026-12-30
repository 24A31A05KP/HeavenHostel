// This worker is served from the game root, including when installed in a subfolder.
importScripts("./offline-list.js");
const root=self.registration.scope;
const prefix="heaven-hostel:"+root+":";
const version=prefix+self.hostelVersion;
const urls=new Set(self.hostelFiles.map(file=>new URL(file,root).href));
const page=new URL("index.html",root).href;
self.addEventListener("install",event=>event.waitUntil((async()=>{
    const cache=await caches.open(version);
    const work=Array.from(urls);
    // Bounded downloads keep the GLBs and decoded mobile audio from competing for memory.
    const load=async()=>{
        while(work.length){
            const url=work.shift();
            const response=await fetch(url,{cache:"no-cache",credentials:"same-origin"});
            if(!response.ok||response.redirected)throw Error("Could not store "+url);
            await cache.put(url,response);
        }
    };
    await Promise.all([load(),load(),load()]);
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
    for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==version)await caches.delete(key);
    await self.clients.claim();
})()));
self.addEventListener("fetch",event=>{
    const req=event.request;
    if(req.method!=="GET")return;
    const u=new URL(req.url);
    u.hash="";u.search="";
    const key=u.href===root?page:u.href;
    // Only game files are cached. Accounts, saves and score requests stay on the network.
    if(!urls.has(key))return;
    event.respondWith((async()=>{
        const cache=await caches.open(version);
        const response=await cache.match(key);
        return response||fetch(req);
    })());
});
