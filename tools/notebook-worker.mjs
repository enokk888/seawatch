// Bundle only the static program. No API responses, notebook data or release pointers.
import { readFile, readdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = "apps/web/dist";
const files = [
  "/index.html",
  ...(await readdir(root + "/assets"))
    .filter(
      (name) => !name.startsWith("canyon-") && /\.(js|css|woff2)$/.test(name),
    )
    .map((name) => "/assets/" + name),
];
const revision = createHash("sha256")
  .update(await readFile(root + "/index.html"))
  .update(JSON.stringify(files))
  .digest("hex");
const script = `
const name="seawatch-notebook-${revision}"
const files=${JSON.stringify(files)}
self.addEventListener("install",e=>e.waitUntil(caches.open(name).then(c=>c.addAll(files))))
self.addEventListener("activate",e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith("seawatch-notebook-")&&key!==name)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener("fetch",e=>{
 const url=new URL(e.request.url)
 if(e.request.method!=="GET"||url.origin!==self.location.origin)return
 const notebook=e.request.mode==="navigate"&&url.pathname==="/"&&url.searchParams.get("view")==="notebook"
 if(!notebook&&!url.pathname.startsWith("/assets/"))return
 const target=notebook?"/index.html":url.pathname
 if(!files.includes(target))return
 e.respondWith((async()=>{
   const cache=await caches.open(name)
   const hit=await cache.match(target)
   if(hit)return hit
   return fetch(e.request)
 })())
})
`;
await writeFile(root + "/notebook-worker.js", script);
