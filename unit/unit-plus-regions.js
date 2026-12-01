(() => {
  "use strict";

  const limits = {"82":{"kr":10,"jp":0},"213":{"kr":35,"jp":40},"474":{"kr":20,"jp":30},"475":{"kr":20,"jp":30},"476":{"kr":20,"jp":30},"477":{"kr":20,"jp":30},"557":{"kr":20,"jp":30},"831":{"kr":20,"jp":25}};
  const storageKey = "nyanko-db:unit-plus-regions:v1";
  const changeEvent = "nyanko-unit-plus-region-change";
  const unsavedRegions = new Map();
  const validRegion = (value) => value === "kr" || value === "jp";

  function limitsFor(unitId) {
    return Object.hasOwn(limits, unitId) ? limits[unitId] : null;
  }

  function storedRegions() {
    try {
      const state = JSON.parse(localStorage.getItem(storageKey) || "{}");
      return state && typeof state === "object" && !Array.isArray(state) ? state : {};
    } catch (_) {
      return {};
    }
  }

  function getStoredRegion(unitId) {
    if (!limitsFor(unitId)) return null;
    const region = unsavedRegions.get(Number(unitId)) ?? storedRegions()[unitId];
    return validRegion(region) ? region : null;
  }

  function setRegion(unitId, region) {
    if (!limitsFor(unitId) || !validRegion(region)) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ ...storedRegions(), [unitId]: region }));
      unsavedRegions.delete(Number(unitId));
    } catch (_) {
      unsavedRegions.set(Number(unitId), region);
    }
    window.dispatchEvent(new CustomEvent(changeEvent, { detail: { unitId: Number(unitId), region } }));
  }

  function createPicker(region, onSelect, className) {
    const element = document.createElement("div");
    element.className = className;
    element.setAttribute("role", "group");
    element.setAttribute("aria-label", "플러스 레벨 기준");
    const buttons = Object.entries({ kr: "한국판", jp: "일본판" }).map(([key, label]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.plusRegion = key;
      button.textContent = label;
      button.addEventListener("click", () => onSelect(key));
      element.append(button);
      return button;
    });
    const update = (selected) => {
      buttons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.plusRegion === selected)));
    };
    update(region);
    return { element, update };
  }

  function mountCalculator({ unitData, currentForm, updateStats, fixedPreset, requestedLevels, savedLevels }) {
    const pair = limitsFor(unitData.unitId);
    if (!pair || fixedPreset) return null;

    const urlRegion = new URLSearchParams(location.search).get("plusRegion");
    const remembered = getStoredRegion(unitData.unitId) ?? savedLevels?.plusRegion;
    let region = validRegion(urlRegion) ? urlRegion : validRegion(remembered) ? remembered : "kr";
    const requestedPlus = Number((requestedLevels || savedLevels)?.plusLevel);
    let desiredPlus = Number.isFinite(requestedPlus) ? Math.max(0, Math.trunc(requestedPlus)) : null;

    const plusRange = document.getElementById("plusLevelRange");
    const plusNumber = document.getElementById("plusLevelNumber");
    const maxBadge = document.getElementById("maxPlusBadge");
    const baseNumber = document.getElementById("baseLevelNumber");
    const maxLevel = maxBadge.closest(".max-level");
    const group = document.createElement("div");
    group.className = "plus-region-summary";
    const picker = createPicker(region, (selection) => {
      if (validRegion(urlRegion)) {
        const url = new URL(location.href);
        url.searchParams.set("plusRegion", selection);
        history.replaceState(history.state, "", url);
      }
      setRegion(unitData.unitId, selection);
    }, "time-toggle");
    maxLevel.before(group);
    group.append(maxLevel, picker.element);

    function applyLimits() {
      for (const form of Object.values(unitData.forms)) form.maxPlusLevel = pair[region];
      const cap = String(currentForm().maxPlusLevel);
      plusRange.max = cap;
      plusNumber.max = cap;
      maxBadge.textContent = cap;
      picker.update(region);
    }

    function applyRegion(next) {
      if (next === region) return;
      if (desiredPlus === null) desiredPlus = Number(plusNumber.value);
      region = next;
      applyLimits();
      updateStats(baseNumber.value, desiredPlus);
    }

    function rememberPlus(event) {
      const value = event.target.valueAsNumber;
      if (Number.isFinite(value)) {
        desiredPlus = Math.min(pair[region], Math.max(0, Math.trunc(value)));
      }
    }

    for (const input of [plusRange, plusNumber]) {
      input.addEventListener("input", rememberPlus, true);
    }
    window.addEventListener(changeEvent, (event) => {
      if (event.detail.unitId === unitData.unitId) applyRegion(event.detail.region);
    });
    const syncRegion = () => {
      const next = getStoredRegion(unitData.unitId);
      if (next) applyRegion(next);
    };
    window.addEventListener("storage", (event) => {
      if (event.key === storageKey) syncRegion();
    });
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) syncRegion();
    });
    applyLimits();
    return { requested: (visiblePlus) => desiredPlus ?? Number(visiblePlus) };
  }

  window.NyankoPlusLimits = {
    storageKey, changeEvent, limitsFor, getStoredRegion, setRegion, createPicker, mountCalculator,
    getRegion: (unitId) => getStoredRegion(unitId) ?? "kr",
  };
})();
