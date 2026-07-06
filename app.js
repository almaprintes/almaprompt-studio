/* ============================================================
   ALMAPROMPT STUDIO — APP CONTROLLER
   Wires UI events to PromptEngine (pure logic) and AlmaDB (storage).
   ============================================================ */

(() => {
  "use strict";

  // ---- State -------------------------------------------------------
  let currentPrompt = null; // { text, blocks, meta } for the not-yet-saved result
  let currentSavedId = null; // id once saved / matched to a history record

  // ---- DOM refs ------------------------------------------------------
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const tabs = $$(".tab");
  const views = {
    generator: $("#view-generator"),
    history: $("#view-history"),
    favorites: $("#view-favorites")
  };

  const inputSubject = $("#inputSubject");
  const inputDetails = $("#inputDetails");
  const selectProduct = $("#selectProduct");
  const selectStyle = $("#selectStyle");
  const selectAI = $("#selectAI");

  const btnGenerate = $("#btnGenerate");
  const btnCopy = $("#btnCopy");
  const btnFavorite = $("#btnFavorite");
  const btnSave = $("#btnSave");
  const promptOutput = $("#promptOutput");
  const blockTrace = $("#blockTrace");

  const historyList = $("#historyList");
  const favoritesList = $("#favoritesList");
  const historyEmpty = $("#historyEmpty");
  const favoritesEmpty = $("#favoritesEmpty");
  const searchHistory = $("#searchHistory");
  const searchFavorites = $("#searchFavorites");

  const btnExport = $("#btnExport");
  const btnImport = $("#btnImport");
  const fileImport = $("#fileImport");

  const toast = $("#toast");
  const cardTemplate = $("#promptCardTemplate");

  // ---- Toast -----------------------------------------------------
  let toastTimer = null;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2200);
  }

  // ---- Tabs --------------------------------------------------------
  function activateTab(name) {
    tabs.forEach(t => {
      const active = t.dataset.tab === name;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", active ? "true" : "false");
    });
    Object.entries(views).forEach(([key, el]) => el.classList.toggle("is-active", key === name));
    if (name === "history") renderList(historyList, historyEmpty, searchHistory.value, false);
    if (name === "favorites") renderList(favoritesList, favoritesEmpty, searchFavorites.value, true);
  }
  tabs.forEach(t => t.addEventListener("click", () => activateTab(t.dataset.tab)));

  // ---- Generate ------------------------------------------------------
  function handleGenerate() {
    const selection = {
      subject: inputSubject.value,
      details: inputDetails.value,
      product: selectProduct.value,
      style: selectStyle.value,
      ai: selectAI.value
    };

    if (!selection.subject.trim()) {
      showToast("Escribe primero el sujeto del prompt");
      inputSubject.focus();
      return;
    }

    const result = PromptEngine.assemble(selection);
    currentPrompt = { ...result, meta: selection };
    currentSavedId = null;

    renderTrace(result.blocks);
    promptOutput.textContent = result.text;
    btnFavorite.classList.remove("is-on");
    btnFavorite.textContent = "☆";
  }

  function renderTrace(blocks) {
    blockTrace.innerHTML = "";
    blocks.forEach((b, i) => {
      const span = document.createElement("span");
      span.className = "tag";
      span.style.animationDelay = (i * 40) + "ms";
      span.textContent = b.label;
      blockTrace.appendChild(span);
    });
  }

  btnGenerate.addEventListener("click", handleGenerate);

  // ---- Copy ------------------------------------------------------
  async function copyText(text) {
    if (!text) { showToast("No hay ningún prompt para copiar"); return; }
    try {
      await navigator.clipboard.writeText(text);
      showToast("Prompt copiado ✓");
    } catch {
      // fallback for contexts without Clipboard API permission
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      showToast("Prompt copiado ✓");
    }
  }
  btnCopy.addEventListener("click", () => copyText(currentPrompt?.text));

  // ---- Save / Favorite --------------------------------------------
  async function handleSave() {
    if (!currentPrompt) { showToast("Genera un prompt antes de guardarlo"); return; }
    const record = await AlmaDB.create({
      subject: currentPrompt.meta.subject,
      details: currentPrompt.meta.details,
      product: currentPrompt.meta.product,
      style: currentPrompt.meta.style,
      ai: currentPrompt.meta.ai,
      prompt: currentPrompt.text
    });
    currentSavedId = record.id;
    showToast("Guardado en historial ✓");
  }
  btnSave.addEventListener("click", handleSave);

  async function handleFavoriteToggle() {
    if (!currentPrompt) { showToast("Genera un prompt primero"); return; }
    if (!currentSavedId) {
      await handleSave();
    }
    const nowFav = !btnFavorite.classList.contains("is-on");
    await AlmaDB.update(currentSavedId, { isFavorite: nowFav });
    btnFavorite.classList.toggle("is-on", nowFav);
    btnFavorite.textContent = nowFav ? "★" : "☆";
    showToast(nowFav ? "Añadido a favoritos ✓" : "Quitado de favoritos");
  }
  btnFavorite.addEventListener("click", handleFavoriteToggle);

  // ---- History / Favorites rendering --------------------------------
  function matchesQuery(record, query) {
    if (!query) return true;
    const q = query.toLowerCase();
    return (record.subject || "").toLowerCase().includes(q) ||
           (record.details || "").toLowerCase().includes(q) ||
           (record.prompt || "").toLowerCase().includes(q);
  }

  function formatDate(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString("es-ES", { day: "2-digit", month: "short" }) +
           " · " + d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
  }

  function buildCard(record) {
    const node = cardTemplate.content.firstElementChild.cloneNode(true);
    node.querySelector(".pill-product").textContent = PromptEngine.PRODUCTS[record.product]?.label || record.product;
    node.querySelector(".pill-style").textContent = PromptEngine.STYLES[record.style]?.label || record.style;
    node.querySelector(".pill-ai").textContent = PromptEngine.AI_MODELS[record.ai]?.label || record.ai;
    node.querySelector(".prompt-card-text").textContent = record.prompt;
    node.querySelector(".prompt-card-date").textContent = formatDate(record.createdAt);

    const favBtn = node.querySelector(".btn-fav");
    favBtn.textContent = record.isFavorite ? "★" : "☆";
    favBtn.classList.toggle("is-on", !!record.isFavorite);

    node.querySelector(".btn-copy").addEventListener("click", () => copyText(record.prompt));
    favBtn.addEventListener("click", async () => {
      const updated = await AlmaDB.update(record.id, { isFavorite: !record.isFavorite });
      record.isFavorite = updated.isFavorite;
      favBtn.textContent = updated.isFavorite ? "★" : "☆";
      favBtn.classList.toggle("is-on", updated.isFavorite);
      showToast(updated.isFavorite ? "Añadido a favoritos ✓" : "Quitado de favoritos");
      // refresh whichever list is currently visible
      renderList(historyList, historyEmpty, searchHistory.value, false);
      renderList(favoritesList, favoritesEmpty, searchFavorites.value, true);
    });
    node.querySelector(".btn-del").addEventListener("click", async () => {
      await AlmaDB.remove(record.id);
      showToast("Prompt eliminado");
      renderList(historyList, historyEmpty, searchHistory.value, false);
      renderList(favoritesList, favoritesEmpty, searchFavorites.value, true);
    });

    return node;
  }

  async function renderList(container, emptyEl, query, favoritesOnly) {
    const all = await AlmaDB.getAll();
    const filtered = all
      .filter(r => (favoritesOnly ? r.isFavorite : true))
      .filter(r => matchesQuery(r, query));

    container.innerHTML = "";
    filtered.forEach(record => container.appendChild(buildCard(record)));
    emptyEl.classList.toggle("is-visible", filtered.length === 0);
  }

  searchHistory.addEventListener("input", () => renderList(historyList, historyEmpty, searchHistory.value, false));
  searchFavorites.addEventListener("input", () => renderList(favoritesList, favoritesEmpty, searchFavorites.value, true));

  // ---- Import / Export ------------------------------------------------
  btnExport.addEventListener("click", async () => {
    const data = await AlmaDB.exportAll();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `almaprompt-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Copia de seguridad exportada ✓");
  });

  btnImport.addEventListener("click", () => fileImport.click());
  fileImport.addEventListener("change", async () => {
    const file = fileImport.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const count = await AlmaDB.importAll(data);
      showToast(`${count} prompts importados ✓`);
      renderList(historyList, historyEmpty, searchHistory.value, false);
      renderList(favoritesList, favoritesEmpty, searchFavorites.value, true);
    } catch (err) {
      showToast("Error al importar: archivo no válido");
    } finally {
      fileImport.value = "";
    }
  });

  // ---- Service worker registration ------------------------------------
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {
        /* offline registration failures are non-fatal */
      });
    });
  }

  // ---- Init ------------------------------------------------------
  activateTab("generator");
})();
