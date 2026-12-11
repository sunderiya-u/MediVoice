// Simulated DOM and speech APIs; not a real browser or clinical test.
const assert=require("node:assert/strict");
const {launch}=require("./harness.cjs");
(async()=>{
 const remote={lang:"mn-MN",localService:false}, local={lang:"en-US",localService:true};
 const {ids,document,regions,stored,history}=await launch({voices:[remote,local]});
 ids.tiles.children[0].click();
 assert.equal(ids.speak.disabled,true);assert.match(ids["speech-status"].textContent,/дотоод дуу/);
 ids.language.change("en");assert.equal(ids.message.textContent,"I need water.");
 assert.equal(ids.speak.disabled,false);
 ids.speak.click();assert.equal(history[0].voice,local);assert.equal(history[0].text,"I need water.");
 ids.stop.click();assert.equal(history[1],"cancel");
 ids.categories.children[2].click();assert.equal(ids["pain-panel"].hidden,false);
 assert.equal(ids.clear.disabled,true);
 regions.find(r=>r.dataset.part==="back").click();assert.match(ids.message.textContent,/back pain/);
 ids["pain-scale"].children[0].click();assert.match(ids.message.textContent,/0\/10/);
 ids["pain-scale"].children[10].click();assert.match(ids.message.textContent,/10\/10/);
 ids.language.change("mn");assert.match(ids.message.textContent,/Нуруу/);assert.match(ids.message.textContent,/10\/10/);
 ids.font.change("200");assert.equal(document.documentElement.dataset.font,"200");
 ids.contrast.click();assert.equal(document.body.classes.has("high-contrast"),true);
 assert.deepEqual(JSON.parse(stored["medivoice-preferences-v1"]),{lang:"mn",font:200,contrast:true});
 ids.clear.click();assert.equal(ids.message.textContent,"Мэдээлэл сонгоно уу.");assert.equal(ids.clear.disabled,true);
 const next=await launch({stored});assert.equal(next.document.body.classes.has("high-contrast"),true);
 assert.equal(next.document.documentElement.dataset.font,"200");assert.equal(next.ids.clear.disabled,true);
 assert.equal(history.filter(x=>typeof x==="object").length,1);
 console.log("PASS: pain map, zero/ten, language retention, local voice only, stop, settings persistence and patient state reset (simulated DOM)");
})().catch(e=>{console.error(e);process.exitCode=1});
