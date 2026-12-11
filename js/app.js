"use strict";

// State: a selected phrase lives only in memory (never in LocalStorage).
const state = { content: null, categoryId: "needs", selectedId: null };

const elements = {
  categories: document.getElementById("categories"),
  tiles: document.getElementById("tiles"),
  categoryTitle: document.getElementById("category-title"),
  message: document.getElementById("message"),
  clear: document.getElementById("clear"),
  loading: document.getElementById("loading")
};

function selectedItem() {
  if (!state.content || state.selectedId === null) return null;
  const current = state.content.categories.find(category => category.id === state.categoryId);
  return current?.items.find(item => item.id === state.selectedId) ?? null;
}

function renderMessage() {
  const item = selectedItem();
  elements.message.textContent = item ? item.message : "Мэдээлэл сонгоно уу.";
  elements.clear.disabled = !item;
  for (const button of elements.tiles.querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button.dataset.id === state.selectedId));
  }
}

function selectCategory(id) {
  if (state.categoryId !== id) {
    state.categoryId = id;
    state.selectedId = null;
  }
  for (const button of elements.categories.querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button.dataset.id === id));
  }
  renderTiles();
}

function renderCategories() {
  elements.categories.replaceChildren();
  for (const category of state.content.categories) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.id = category.id;
    button.textContent = category.label;
    button.setAttribute("aria-pressed", String(category.id === state.categoryId));
    button.addEventListener("click", () => selectCategory(category.id));
    elements.categories.append(button);
  }
}

function renderTiles() {
  const category = state.content.categories.find(item => item.id === state.categoryId);
  elements.categoryTitle.textContent = category.label;
  elements.tiles.replaceChildren();
  for (const item of category.items) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tile";
    button.dataset.id = item.id;
    button.setAttribute("aria-pressed", String(item.id === state.selectedId));
    const icon = document.createElement("img");
    icon.src = "assets/icons/" + item.icon;
    icon.alt = ""; // The visible label already provides the accessible name.
    icon.width = 48;
    icon.height = 48;
    const label = document.createElement("span");
    label.textContent = item.label;
    button.append(icon, label);
    button.addEventListener("click", () => {
      state.selectedId = item.id;
      renderMessage();
    });
    elements.tiles.append(button);
  }
  renderMessage();
}

elements.clear.addEventListener("click", () => {
  state.selectedId = null;
  renderMessage();
  // Return focus to the first available choice after disabling Clear.
  elements.tiles.querySelector("button")?.focus();
});

async function initialize() {
  try {
    const response = await fetch("data/mn.json");
    if (!response.ok) throw new Error("Content request failed");
    state.content = await response.json();
    renderCategories();
    renderTiles();
    elements.loading.hidden = true;
  } catch (error) {
    elements.loading.textContent = "Агуулга ачаалж чадсангүй. Local server ашиглан дахин нээнэ үү.";
    console.error("MediVoice initialization failed:", error);
  }
}

initialize();
