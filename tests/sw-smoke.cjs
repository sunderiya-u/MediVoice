// Static cache allowlist and synthetic service worker events.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const scope="https://example.test/MediVoice/",events={},stored=new Map(),fetched=[];
 let cachedAssets=[],claimed=false;
 const cache={addAll:async assets=>{cachedAssets=Array.from(assets);assets.forEach(a=>stored.set(new URL(a,scope).href,{cached:a}))},match:async request=>stored.get(request.url)};
 const self={registration:{scope},addEventListener:(n,fn)=>events[n]=fn,skipWaiting:()=>{},clients:{claim:()=>{claimed=true}}};
 const caches={open:async()=>cache,keys:async()=>[],delete:async()=>true};
 vm.runInContext(fs.readFileSync("sw.js","utf8"),vm.createContext({self,caches,URL,fetch:async req=>{fetched.push(req.url);return {network:true}}}));
 let promise;events.install({waitUntil:p=>promise=p});await promise;
 for(const file of cachedAssets)assert(fs.existsSync(file),file);
 events.activate({waitUntil:p=>promise=p});await promise;assert(claimed);
 let result;events.fetch({request:{method:"GET",url:scope+"data/mn.json"},respondWith:p=>result=p});assert((await result).cached);
 result=undefined;events.fetch({request:{method:"GET",url:scope+"patient?message=private"},respondWith:p=>result=p});assert.equal(result,undefined);
 assert.equal(fetched.length,0);
 console.log("PASS: service worker asset list, install/activate, cache hit, non-allowlisted URL ignored (simulated)");
})().catch(e=>{console.error(e);process.exitCode=1});
