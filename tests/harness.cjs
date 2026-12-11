const fs = require("node:fs");
const vm = require("node:vm");
class Element {
  constructor(tag) { this.tag=tag;this.children=[];this.dataset={};this.attributes={};this.events={};this.disabled=false;this.hidden=false;this.textContent="";this.classes=new Set();this.classList={toggle:(name,value)=>value?this.classes.add(name):this.classes.delete(name)}; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children=children; }
  setAttribute(k,v) { this.attributes[k]=String(v); }
  addEventListener(k,fn) { this.events[k]=fn; }
  querySelectorAll(tag) { return this.children.filter(x=>x.tag===tag); }
  querySelector(tag) { return this.querySelectorAll(tag)[0]||null; }
  focus() { this.focused=true; }
  click() { if(!this.disabled) this.events.click?.(); }
  change(value) { this.value=value;this.events.change?.(); }
}
async function launch({stored={},voices=[]}={}) {
  const names=["categories","tiles","category-title","message","clear","loading","speak","stop","speech-status","language","font","contrast","pain-panel","parts","pain-scale","offline"];
  const ids=Object.fromEntries(names.map(n=>[n,new Element("div")]));
  const translations=[...fs.readFileSync("index.html","utf8").matchAll(/data-i18n="([^"]+)"/g)].map(m=>{const el=new Element("span");el.dataset.i18n=m[1];return el});
  const regions=[...fs.readFileSync("index.html","utf8").matchAll(/data-part="([^"]+)"/g)].map(m=>{const el=new Element("path");el.dataset.part=m[1];return el});
  const document={getElementById:id=>ids[id],createElement:tag=>new Element(tag),createElementNS:(_,tag)=>new Element(tag),createTextNode:x=>x,documentElement:new Element("html"),body:new Element("body"),querySelectorAll:s=>s==="[data-i18n]"?translations:s==="[data-part]"?regions:[]};
  const history=[]; const synthesis={getVoices:()=>voices,addEventListener(){},speak:u=>history.push(u),cancel:()=>history.push("cancel")};
  const navigator={onLine:true}; const window={speechSynthesis:synthesis,addEventListener(){}};
  const localStorage={getItem:k=>stored[k]??null,setItem:(k,v)=>stored[k]=v};
  const context=vm.createContext({document,window,navigator,localStorage,SpeechSynthesisUtterance:class {constructor(text){this.text=text}},fetch:async url=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(url,"utf8"))}),console});
  vm.runInContext(fs.readFileSync("js/app.js","utf8"),context);
  await new Promise(resolve=>setImmediate(resolve));
  return {ids,document,regions,stored,history,voices};
}
module.exports={launch};
