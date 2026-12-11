// Run from the repository root: node tests/stage4-smoke.cjs
// A lightweight simulated-DOM test, not a browser accessibility test.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
class Element {
  constructor(tag) { this.tag = tag; this.children = []; this.dataset = {}; this.attributes = {}; this.events = {}; this.disabled = false; this.hidden = false; this.textContent = ""; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  setAttribute(key,value) { this.attributes[key] = value; }
  addEventListener(key,fn) { this.events[key] = fn; }
  querySelectorAll(tag) { return this.children.filter(x => x.tag === tag); }
  querySelector(tag) { return this.querySelectorAll(tag)[0] || null; }
  focus() { this.focused = true; }
  click() { if(!this.disabled) this.events.click?.(); }
}
(async () => {
  const ids = Object.fromEntries(["categories","tiles","category-title","message","clear","loading"].map(id=>[id,new Element(id==="clear"?"button":"div")]));
  const doc = { getElementById: id=>ids[id], createElement: tag=>new Element(tag) };
  const content = JSON.parse(fs.readFileSync("data/mn.json","utf8"));
  const context = vm.createContext({document:doc,fetch:async()=>({ok:true,json:async()=>content}),console});
  vm.runInContext(fs.readFileSync("js/app.js","utf8"),context);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(ids.categories.children.length,3);
  assert.equal(ids.tiles.children.length,6);
  assert.equal(ids.loading.hidden,true);
  ids.tiles.children[0].click();
  assert.equal(ids.message.textContent,"Надад ус хэрэгтэй.");
  assert.equal(ids.tiles.children[0].attributes["aria-pressed"],"true");
  ids.tiles.children[1].click();
  assert.equal(ids.message.textContent,"Надад хоол хэрэгтэй.");
  assert.equal(ids.tiles.children[0].attributes["aria-pressed"],"false");
  ids.categories.children[1].click();
  assert.equal(ids.tiles.children.length,4);
  assert.equal(ids.clear.disabled,true);
  ids.tiles.children[0].click();
  assert.equal(ids.message.textContent,"Миний дотор муухайрч байна.");
  ids.categories.children[2].click();
  ids.tiles.children[1].click();
  assert.equal(ids.message.textContent,"Үгүй.");
  ids.clear.click();
  assert.equal(ids.message.textContent,"Мэдээлэл сонгоно уу.");
  assert.equal(ids.clear.disabled,true);
  assert.equal(ids.tiles.children[0].focused,true);
  console.log("PASS: load, tabs, phrase selection, replace, clear, focus (simulated DOM)");
})().catch(e=>{console.error(e);process.exitCode=1;});
