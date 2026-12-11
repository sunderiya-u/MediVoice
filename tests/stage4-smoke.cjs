// Core regression check after adding Stage 5 features.
const assert=require("node:assert/strict");
const {launch}=require("./harness.cjs");
(async()=>{
 const {ids}=await launch();
 assert.equal(ids.categories.children.length,4);
 assert.equal(ids.tiles.children.length,6);
 assert.equal(ids.loading.hidden,true);
 ids.tiles.children[0].click();assert.equal(ids.message.textContent,"Надад ус хэрэгтэй.");
 assert.equal(ids.tiles.children[0].attributes["aria-pressed"],"true");
 ids.tiles.children[1].click();assert.equal(ids.message.textContent,"Надад хоол хэрэгтэй.");
 assert.equal(ids.tiles.children[0].attributes["aria-pressed"],"false");
 ids.categories.children[1].click();assert.equal(ids.tiles.children.length,4);assert.equal(ids.clear.disabled,true);
 ids.tiles.children[0].click();assert.equal(ids.message.textContent,"Миний дотор муухайрч байна.");
 ids.categories.children[3].click();ids.tiles.children[1].click();assert.equal(ids.message.textContent,"Үгүй.");
 ids.clear.click();assert.equal(ids.message.textContent,"Мэдээлэл сонгоно уу.");assert.equal(ids.clear.disabled,true);
 assert.equal(ids.tiles.children[0].focused,true);
 console.log("PASS: Stage 4 core regression (simulated DOM)");
})().catch(e=>{console.error(e);process.exitCode=1});
