"use strict";

// Only preferences are persistent. Patient choices stay in memory.
const PREF_KEY = "medivoice-preferences-v1";
const defaults = { lang: "mn", font: 100, contrast: false };
function readPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(PREF_KEY) || "{}") || {};
    return {
      lang: saved.lang === "en" ? "en" : "mn",
      font: [100, 150, 200].includes(saved.font) ? saved.font : 100,
      contrast: saved.contrast === true
    };
  } catch { return { ...defaults }; }
}
const preferences = readPreferences();
const state = { content: {}, categoryId: "needs", selectedId: null, bodyPart: null, painLevel: null, speaking: false, speechError: false, offline: "offlinePending" };
const $ = id => document.getElementById(id);
const synthesis = window.speechSynthesis;
$("language").disabled = true;
let speechGeneration = 0;
let activeAudio = null;
const mnAudio = globalThis.MEDIVOICE_MN_AUDIO || {};
function recordedAudio() {
  if (preferences.lang !== "mn") return null;
  const key = state.categoryId !== "pain" ? (state.selectedId ? "card-" + state.selectedId : null) :
    [state.bodyPart ? "part-" + state.bodyPart : "", state.painLevel !== null ? "level-" + state.painLevel : ""].filter(Boolean).join("-");
  return key && Object.hasOwn(mnAudio, key) ? mnAudio[key] : null;
}

function savePreferences() {
  try { localStorage.setItem(PREF_KEY, JSON.stringify(preferences)); }
  catch { /* Settings still work for the current page. */ }
}

function content() { return state.content[preferences.lang]; }
function t(key) { return content()?.ui[key] ?? state.content.mn?.ui[key] ?? ""; }
function selectedItem() {
  if (state.categoryId === "pain" || state.selectedId === null) return null;
  return content()?.categories.find(c => c.id === state.categoryId)?.items.find(i => i.id === state.selectedId) ?? null;
}
function messageText() {
  if (state.categoryId !== "pain") return selectedItem()?.message ?? "";
  const part = content()?.bodyParts.find(p => p.id === state.bodyPart);
  return [part?.message, state.painLevel === null ? "" : content().painLevel.replace("{level}", state.painLevel)].filter(Boolean).join(" ");
}

// Never call a remote voice, and never fall back to a mismatched language.
function localVoice() {
  if (!synthesis || typeof synthesis.getVoices !== "function") return null;
  try {
    return synthesis.getVoices().find(voice =>
      voice.localService === true && voice.lang.toLowerCase().split(/[-_]/)[0] === preferences.lang
    ) ?? null;
  } catch { return null; }
}
function updateSpeechControls() {
  if (!content()) return;
  const voice = localVoice();
  const available = Boolean(recordedAudio() || voice);
  $("speak").disabled = !messageText() || !available || state.speaking;
  $("stop").disabled = !state.speaking;
  $("speech-status").textContent = state.speechError ? t("speechError") :
      state.speaking ? t("speaking") : !available && !(preferences.lang === "mn" && !messageText() && Object.keys(mnAudio).length) ? t("localUnavailable") : "";
}
function stopSpeech() {
  speechGeneration++;
  if (activeAudio) { activeAudio.pause(); activeAudio = null; }
  if (state.speaking) { try { synthesis?.cancel(); } catch {} }
  state.speaking = false;
  state.speechError = false;
}
function speakMessage() {
  const path = recordedAudio();
  if (path) {
    stopSpeech();
    const generation = speechGeneration;
    const finish = (error=false) => {
      if (generation !== speechGeneration) return;
      activeAudio = null; state.speaking = false; state.speechError = error;
      updateSpeechControls();
    };
    try {
      const player = new Audio(path);
      activeAudio = player;
      player.onended = () => finish();
      player.onerror = () => finish(true);
      state.speaking = true; updateSpeechControls();
      Promise.resolve(player.play()).catch(() => finish(true));
    } catch { finish(true); }
    return;
  }
  const voice = localVoice();
  const message = messageText();
  if (!voice || !message || !synthesis || typeof SpeechSynthesisUtterance !== "function") {
    state.speechError = true; updateSpeechControls(); return;
  }
  stopSpeech();
  const generation = speechGeneration;
  try {
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.onend = () => {
      if (generation !== speechGeneration) return;
      state.speaking = false; updateSpeechControls();
    };
    utterance.onerror = () => {
      if (generation !== speechGeneration) return;
      state.speaking = false; state.speechError = true; updateSpeechControls();
    };
    state.speaking = true;
    updateSpeechControls();
    synthesis.speak(utterance);
  } catch { state.speaking = false; state.speechError = true; updateSpeechControls(); }
}

function button(label, id, pressed, action, className = "") {
  const b = document.createElement("button");
  b.type = "button"; b.dataset.id = id; b.className = className;
  b.textContent = label; b.setAttribute("aria-pressed", String(pressed));
  b.addEventListener("click", action); return b;
}
function setPressed(container, selected) {
  container.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.id === selected)));
}
function renderMessage() {
  const text = messageText();
  $("message").textContent = text || t("empty");
  $("clear").disabled = !text;
  setPressed($("tiles"), state.selectedId);
  setPressed($("parts"), state.bodyPart);
  setPressed($("pain-scale"), state.painLevel === null ? null : String(state.painLevel));
  document.querySelectorAll("[data-part]").forEach(region => region.classList.toggle("selected", region.dataset.part === state.bodyPart));
  updateSpeechControls();
}
function clearSelection() {
  stopSpeech(); state.selectedId = null; state.bodyPart = null; state.painLevel = null;
}
function selectCategory(id) {
  if (id !== state.categoryId) { clearSelection(); state.categoryId = id; }
  setPressed($("categories"), id); renderCategory();
}
function renderCategories() {
  const categories = [...content().categories.slice(0,2), { id:"pain", label:t("pain") }, ...content().categories.slice(2)];
  $("categories").replaceChildren(...categories.map(c => button(c.label,c.id,c.id===state.categoryId,()=>selectCategory(c.id))));
}
function choosePart(id) { stopSpeech(); state.bodyPart = id; renderMessage(); }
function chooseLevel(level) { stopSpeech(); state.painLevel = level; renderMessage(); }
function painFace(level) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 32 32"); svg.setAttribute("aria-hidden","true"); svg.setAttribute("class","pain-face");
  const draw = (type,attrs) => { const el=document.createElementNS("http://www.w3.org/2000/svg",type); Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));svg.append(el); };
  draw("circle",{cx:16,cy:16,r:13,fill:"none",stroke:"currentColor","stroke-width":2});
  for (const x of [11,21]) draw("circle",{cx:x,cy:12,r:1.5,fill:"currentColor"});
  const mouth = level<=2 ? "M10 18Q16 25 22 18" : level<=5 ? "M10 20H22" : "M10 22Q16 16 22 22";
  draw("path",{d:mouth,fill:"none",stroke:"currentColor","stroke-width":2,"stroke-linecap":"round"});
  return svg;
}
function renderPain() {
  $("parts").replaceChildren(...content().bodyParts.map(p => button(p.label,p.id,state.bodyPart===p.id,()=>choosePart(p.id))));
  const levels=[];
  for (let i=0;i<=10;i++) {
    const b=button("",String(i),state.painLevel===i,()=>chooseLevel(i));
    b.append(painFace(i),document.createTextNode(String(i))); levels.push(b);
  }
  $("pain-scale").replaceChildren(...levels);
}
function renderCategory() {
  const pain = state.categoryId === "pain";
  $("pain-panel").hidden = !pain;
  $("tiles").hidden = pain;
  $("tiles").replaceChildren();
  if (pain) {
    $("category-title").textContent = t("pain"); renderPain();
  } else {
    const category = content().categories.find(c => c.id===state.categoryId);
    $("category-title").textContent = category.label;
    for (const item of category.items) {
      const b=button("",item.id,item.id===state.selectedId,()=>{stopSpeech();state.selectedId=item.id;renderMessage();},"tile");
      const image=document.createElement("img");
      image.src="assets/icons/"+item.icon;image.alt="";image.width=48;image.height=48;
      const label=document.createElement("span");label.textContent=item.label;
      b.append(image,label);$("tiles").append(b);
    }
  }
  renderMessage();
}
function applyPreferences() {
  document.documentElement.lang=preferences.lang;
  document.documentElement.dataset.font=String(preferences.font);
  document.body.classList.toggle("high-contrast",preferences.contrast);
  $("language").value=preferences.lang;$("font").value=String(preferences.font);
  $("contrast").setAttribute("aria-pressed",String(preferences.contrast));
}
function renderOffline() {
  if (content()) $("offline").textContent=t(state.offline==="offlineReady" && !navigator.onLine ? "offlineActive" : state.offline);
}
function renderLanguage() {
  document.querySelectorAll("[data-i18n]").forEach(el=>{el.textContent=t(el.dataset.i18n);});
  $("categories").setAttribute("aria-label",t("categories"));
  $("parts").setAttribute("aria-label",t("where"));
  $("pain-scale").setAttribute("aria-label",t("intensity"));
  renderCategories();renderCategory();renderOffline();
}

$("language").addEventListener("change",()=> {
  if (!content() || !state.content[$("language").value]) return;
  stopSpeech();preferences.lang=$("language").value;savePreferences();applyPreferences();renderLanguage();
});
$("font").addEventListener("change",()=> {
  const size=Number($("font").value);
  if ([100,150,200].includes(size)) { preferences.font=size;savePreferences();applyPreferences(); }
});
$("contrast").addEventListener("click",()=> {
  preferences.contrast=!preferences.contrast;savePreferences();applyPreferences();
});
$("clear").addEventListener("click",()=> {
  clearSelection();renderMessage();(state.categoryId==="pain"?$("parts"):$("tiles")).querySelector("button")?.focus();
});
$("speak").addEventListener("click",speakMessage);
$("stop").addEventListener("click",()=>{stopSpeech();updateSpeechControls();$("speak").focus();});
document.querySelectorAll("[data-part]").forEach(region=>region.addEventListener("click",()=>choosePart(region.dataset.part)));
synthesis?.addEventListener?.("voiceschanged",updateSpeechControls);
window.addEventListener("online",renderOffline);window.addEventListener("offline",renderOffline);
window.addEventListener("pagehide",stopSpeech);

async function enableOffline() {
  if (!("serviceWorker" in navigator)) { state.offline="offlineUnavailable";renderOffline();return; }
  try {
    const registration = await navigator.serviceWorker.register("./sw.js");
    const cacheName = "medivoice-static-" + registration.scope + "-" + (globalThis.MEDIVOICE_CACHE_VERSION || "v1.1-dev");
    const deadline = Date.now() + 60000;
    while (true) {
      if (await caches.has(cacheName)) {
        const cache = await caches.open(cacheName);
        const checks = await Promise.all(["./index.html", "./js/mn-audio.js", ...Object.values(mnAudio)].map(path => cache.match(new URL(path, registration.scope).href)));
        if (checks.every(Boolean) && registration.active?.state === "activated" && !registration.installing && !registration.waiting) break;
      }
      if (Date.now() > deadline) throw new Error("Offline setup timed out");
      await new Promise(resolve => setTimeout(resolve, 400));
    }
    state.offline="offlineReady";
  } catch { state.offline="offlineUnavailable"; }
  renderOffline();
}

async function initialize() {
  applyPreferences();
  try {
    const files=await Promise.all(["mn","en"].map(async lang=>{
      const response=await fetch("data/"+lang+".json");
      if(!response.ok) throw new Error("Content request failed");
      return [lang,await response.json()];
    }));
    state.content=Object.fromEntries(files);
    renderLanguage();$("loading").hidden=true;$("language").disabled=false;
  } catch(error) {
    $("loading").textContent=preferences.lang==="en"?"Could not load content. Reload using a local server.":"Агуулга ачаалж чадсангүй. Local server ашиглан дахин нээнэ үү.";
    console.error("MediVoice initialization failed:",error);
  }
  enableOffline();
}
initialize();
