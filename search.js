/* Shared ordinary search. Catalogue data lives in catalog.js. */
(() => {
  "use strict";
  const script = document.currentScript;
  const siteRoot = new URL("./", script.src);
  const stageSearch = script.hasAttribute("data-stage-search");
  const compact = value => String(value ?? "").toLowerCase()
    .replace(/[\s\p{P}\p{S}_]/gu, "");

  function catalogSources(catalog) {
    return Array.isArray(catalog) ? [catalog]
      : [catalog?.entries, catalog?.items, catalog?.medals, catalog?.combos].filter(Array.isArray);
  }

  function entries() {
    return catalogSources(window.NYANKODB_SEARCH_CATALOG).flat()
      .filter(entry => entry && (entry.name || entry.label));
  }

  function prepareName(displayName) {
    const name = compact(displayName);
    const words = [...displayName.matchAll(/[\s\p{Ps}]+/gu)].map(boundary => {
      const suffix = displayName.slice(boundary.index + boundary[0].length);
      return { first: compact([...suffix][0] || ""), name: compact(suffix) };
    });
    const letters = new Map();
    for (const letter of name) letters.set(letter, (letters.get(letter) || 0) + 1);
    return { name, words, letters };
  }

  function nameRank(prepared, query, queryLetters, firstCharacter) {
    const { name, words, letters } = prepared;
    if (name === query) return 0;
    if (name.startsWith(query)) return 1;
    if (words.some(word => word.first === firstCharacter && word.name.startsWith(query))) return 2;
    if (name.includes(query)) return 3;
    let cursor = 0;
    for (const letter of name) if (letter === query[cursor]) cursor++;
    if (cursor === query.length) return 4;
    for (const [letter, count] of queryLetters) if ((letters.get(letter) || 0) < count) return 99;
    return 5;
  }

  // Edit this list to change BOTH the stage index and shared-search category order.
  const stageCategoryOrder = Object.freeze([
    "세계편",
    "미래편",
    "우주편",
    "세계편 좀비습격",
    "미래편 좀비습격",
    "우주편 좀비습격",
    "마계편",
    "레전드 스토리",
    "신 레전드 스토리",
    "레전드 스토리 0",
    "스페셜 스테이지",
    "챌린지 배틀",
    "기간한정 콜라보 스테이지",
    "기간한정 콜라보 강습",
    "발굴 스테이지",
    "고양이 드링크 스테이지",
    "초수 토벌 스테이지",
    "이차원 콜로세움",
    "냥코탑",
    "전설의 퀘스트",
    "강습",
    "포인트 이벤트 스테이지",
    "EX 스테이지",
    "지하 미궁",
    "냥코도장 스테이지",
    "냥코도 승단 시험",
    "랭킹 스테이지",
  ]);

  function stageCategoryForLocation(id) {
    if (/^C\d{3}$/i.test(id)) return "기간한정 콜라보 스테이지";
    if (/^CA\d{3}$/i.test(id)) return "기간한정 콜라보 강습";
    if (/^EoC$/i.test(id)) return "세계편";
    if (/^W\d+$/i.test(id)) return "미래편";
    if (/^Space\d+$/i.test(id)) return "우주편";
    if (/^N\d{3}$/i.test(id)) return "레전드 스토리";
    if (/^NA\d{3}$/i.test(id)) return "신 레전드 스토리";
    if (/^ND\d{3}$/i.test(id)) return "레전드 스토리 0";
    if (/^Z(?:000|001|002)$/i.test(id)) return "세계편 좀비습격";
    if (/^Z(?:004|005|006)$/i.test(id)) return "미래편 좀비습격";
    if (/^Z(?:007|008|009)$/i.test(id)) return "우주편 좀비습격";
    if (/^DM\d{3}$/i.test(id)) return "마계편";
    if (/^V\d{3}$/i.test(id)) return "냥코탑";
    if (/^Q\d{3}$/i.test(id)) return "초수 토벌 스테이지";
    if (/^L\d{3}$/i.test(id)) return "지하 미궁";
    if (/^B\d{3}$/i.test(id)) return "고양이 드링크 스테이지";
    if (/^PR\d{3}$/i.test(id)) return "포인트 이벤트 스테이지";
    if (/^G\d{3}$/i.test(id)) return "냥코도 승단 시험";
    if (/^T\d{3}$/i.test(id)) return "냥코도장 스테이지";
    if (/^R\d{3}$/i.test(id)) return "랭킹 스테이지";
    if (/^D\d{3}$/i.test(id)) return "전설의 퀘스트";
    if (/^S\d{3}$/i.test(id)) return "스페셜 스테이지";
    if (/^SR\d{3}$/i.test(id)) return "이차원 콜로세움";
    if (/^A\d{3}$/i.test(id)) return "강습";
    if (/^EX\d{3}$/i.test(id)) return "EX 스테이지";
    if (/^M\d{3}$/i.test(id)) return "챌린지 배틀";
    if (/^H\d{3}$/i.test(id)) return "발굴 스테이지";
    return "";
  }

  // Preserve existing name-matching aliases; the shared list above controls sorting.
  function stageCategory(entry) {
    const location = entry.locationId || String(entry.href || entry.url || "").match(/^stage\/([^/]+)\//i)?.[1] || "";
    if (/^C\d{3}$/i.test(location)) return "기간한정 콜라보 스테이지";
    if (/^CA\d{3}$/i.test(location)) return "기간한정 콜라보 강습";
    if (/^eoc$/i.test(location)) return "세계편";
    if (/^W\d+$/i.test(location)) return "미래편";
    if (/^Space\d+$/i.test(location)) return "우주편";
    if (/^N\d{3}$/i.test(location)) return "레전드 스토리";
    if (/^NA\d{3}$/i.test(location)) return "신 레전드 스토리";
    if (/^ND\d{3}$/i.test(location)) return "레전드 스토리 0";
    if (/^Z(?:000|001|002)$/i.test(location)) return "세계편 좀비습격";
    if (/^Z(?:004|005|006)$/i.test(location)) return "미래편 좀비습격";
    if (/^Z(?:007|008|009)$/i.test(location)) return "우주편 좀비습격";
    if (/^DM\d{3}$/i.test(location)) return "마계편";
    if (/^V\d{3}$/i.test(location)) return "냥코탑";
    if (/^Q\d{3}$/i.test(location)) return "초수 토벌 스테이지";
    if (/^L\d{3}$/i.test(location)) return "지하 미궁";
    if (/^B\d{3}$/i.test(location)) return "고양이 드링크 스테이지";
    if (/^PR\d{3}$/i.test(location)) return "포인트 이벤트 스테이지";
    if (/^G\d{3}$/i.test(location)) return "냥코도 승단 시험";
    if (/^T\d{3}$/i.test(location)) return "냥코도장 스테이지";
    if (/^R\d{3}$/i.test(location)) return "랭킹 스테이지";
    if (/^EX\d{3}$/i.test(location)) return "EX 스테이지";
    if (/^H\d{3}$/i.test(location)) return "발굴 스테이지";
    return "";
  }

  function prepareEntry(entry) {
    const displayName = String(entry.name || entry.label || "");
    const names = [displayName];
    let bareName = "";
    if (entry.kind === "stage") {
      bareName = displayName.replace(/\s+\([^()]*\)\s*$/, "");
      const category = stageCategory(entry);
      if (category) names.push(`${category} ${bareName}`, `${bareName} (${category})`, `${displayName} (${category})`);
    }
    return { entry, rank: 0, id: compact(entry.id), numericId: Number(entry.id),
      bareName: compact(bareName), names: [...new Set(names)].map(prepareName) };
  }

  function entryRank(prepared, query, numericQuery, queryLetters, firstCharacter) {
    const { entry } = prepared;
    if (prepared.id === query || (numericQuery !== null && prepared.numericId === numericQuery)) {
      return 0;
    }
    if (entry.kind === "stage" && prepared.id.startsWith(query)) return 1;
    if (entry.kind === "stage" && prepared.bareName === query) return 0;
    let rank = 99;
    for (const name of prepared.names) {
      rank = Math.min(rank, nameRank(name, query, queryLetters, firstCharacter));
      if (rank === 0) break;
    }
    return rank;
  }

  const kindOrder = Object.freeze({ unit: 0, enemy: 1, item: 2, stage: 3, combo: 4, medal: 5 });
  const ticketOrder = new Map([20, 21, 157, 29, 145, 212, 155, 156].map((id, index) => [id, index]));
  const legacyItemIds = new Set([23, 196, 204, 231, 235]);
  const evolutionOrder = new Map([
    30, 31, 32, 33, 34, 43, 160, 41, 164, 35, 36, 37, 38, 39, 40,
    161, 42, 44, 167, 168, 169, 170, 171, 184, 179, 180, 181, 182, 183,
  ].map((id, index) => [id, index]));
  const catseyeIds = new Set([50, 51, 52, 53, 54, 58]);
  const castleIds = new Set([85, 86, 87, 88, 89, 90, 91, 140, 187, 188, 189, 190, 191, 192, 193, 194]);

  function compareText(left, right) {
    return left < right ? -1 : left > right ? 1 : 0;
  }

  const stageSortKeys = new WeakMap();
  function stageSortKey(entry) {
    if (stageSortKeys.has(entry)) return stageSortKeys.get(entry);
    const path = String(entry.href || entry.url || "")
      .split(/[?#]/, 1)[0]
      .replace(/\\/g, "/");
    const segments = path.split("/").filter(Boolean);
    const stageIndex = segments.findIndex(segment => segment.toLocaleLowerCase("en-US") === "stage");
    let location = entry.locationId || (stageIndex >= 0 ? segments[stageIndex + 1] || "" : "");
    let page = stageIndex >= 0 ? segments[stageIndex + 2] || "" : "";

    // The catalogue normally supplies a stage URL. Keep ID parsing as a
    // deterministic fallback for any future entry that omits it.
    if (!location) {
      const id = String(entry.id ?? "");
      if (/^eoc$/i.test(id) || /^\d+$/.test(id)) {
        location = "eoc";
        page = /^\d+$/.test(id) ? `${id}.html` : "index.html";
      } else {
        const match = id.match(/^([a-z]+\d+)(?:-(.+))?$/i);
        location = match?.[1] || id;
        page = match?.[2] === undefined ? "index.html" : `${match[2]}.html`;
      }
    }

    const eoc = /^eoc$/i.test(location);
    const locationMatch = location.match(/^([a-z]+)(\d+)$/i);
    const prefix = eoc ? "" : (locationMatch?.[1] || location).toLocaleUpperCase("en-US");
    const locationNumber = eoc ? 0 : (locationMatch ? Number(locationMatch[2]) : Number.MAX_SAFE_INTEGER);
    const pageName = page.replace(/\.html$/i, "");
    const locationPage = !pageName || /^index$/i.test(pageName);
    const stageNumber = Number.isInteger(entry.stageOrder) ? entry.stageOrder
      : /^\d+$/.test(pageName) ? Number(pageName) : Number.MAX_SAFE_INTEGER;
    const categoryIndex = stageCategoryOrder.indexOf(stageCategoryForLocation(location));
    const familyOrder = categoryIndex < 0 ? Number.MAX_SAFE_INTEGER : categoryIndex;
    const key = { familyOrder, prefix, locationNumber, locationPage, stageNumber, pageName, id: String(entry.id ?? "") };
    stageSortKeys.set(entry, key);
    return key;
  }

  function compareStageEntries(left, right) {
    const a = stageSortKey(left);
    const b = stageSortKey(right);
    return a.familyOrder - b.familyOrder
      || compareText(a.prefix, b.prefix)
      || a.locationNumber - b.locationNumber
      || Number(b.locationPage) - Number(a.locationPage)
      || a.stageNumber - b.stageNumber
      || compareText(a.pageName, b.pageName)
      || compareText(a.id, b.id);
  }

  function itemSortKey(entry) {
    const id = Number(entry.id);
    if (legacyItemIds.has(id)) return { category: 6, position: id };
    if (id >= 0 && id <= 5) return { category: 0, position: id };
    if (ticketOrder.has(id)) return { category: 1, position: ticketOrder.get(id) };
    if (evolutionOrder.has(id)) return { category: 2, position: evolutionOrder.get(id) };
    if (catseyeIds.has(id)) return { category: 3, position: id };
    if (castleIds.has(id)) return { category: 4, position: id };
    return { category: 5, position: id };
  }

  function compareResults(left, right) {
    const rankDifference = left.rank - right.rank;
    if (rankDifference) return rankDifference;
    const leftKind = kindOrder[left.entry.kind] ?? Number.MAX_SAFE_INTEGER;
    const rightKind = kindOrder[right.entry.kind] ?? Number.MAX_SAFE_INTEGER;
    if (leftKind !== rightKind) return leftKind - rightKind;
    if (left.entry.kind === "stage" && right.entry.kind === "stage") {
      const categoryDifference = stageSortKey(left.entry).familyOrder - stageSortKey(right.entry).familyOrder;
      return categoryDifference || compareStageEntries(left.entry, right.entry);
    }
    if (left.entry.kind === "item" && right.entry.kind === "item") {
      const a = itemSortKey(left.entry);
      const b = itemSortKey(right.entry);
      return a.category - b.category || a.position - b.position;
    }
    const idDifference = Number(left.entry.id) - Number(right.entry.id);
    if (Number.isFinite(idDifference) && idDifference) return idDifference;
    const formDifference = Number(left.entry.form || 1) - Number(right.entry.form || 1);
    if (formDifference) return formDifference;
    return compareText(String(left.entry.id ?? ""), String(right.entry.id ?? ""));
  }

  const resultLimit = 200;
  let indexedCatalog, indexedSources = [], indexedCount = -1, preparedEntries = [];
  const resultCache = new Map();

  function searchIndex() {
    const catalog = window.NYANKODB_SEARCH_CATALOG;
    const sources = catalogSources(catalog);
    const count = sources.reduce((total, source) => total + source.length, 0);
    if (catalog !== indexedCatalog || sources.length !== indexedSources.length
        || sources.some((source, index) => source !== indexedSources[index]) || count !== indexedCount) {
      // Name normalization and tie-break ordering are independent of the query.
      preparedEntries = entries().map(prepareEntry).sort(compareResults);
      indexedCatalog = catalog;
      indexedSources = sources;
      indexedCount = count;
      resultCache.clear();
    }
    return preparedEntries;
  }

  function searchResults(value, { kind = null, offset = 0, all = false } = {}) {
    if (!compact(value)) return { matches: [], total: 0 };
    return searchPrepared(searchIndex(), resultCache, value, { kind, offset, all });
  }

  function searchPrepared(index, cache, value, { kind = null, offset = 0, all = false } = {}) {
    const query = compact(value);
    if (!query) return { matches: [], total: 0 };
    offset = Number.isSafeInteger(offset) && offset >= 0 ? offset : 0;
    const cacheKey = JSON.stringify([query, kind, offset, all]);
    if (cache.has(cacheKey)) return cache.get(cacheKey);
    const numericQuery = /^\d+$/.test(query) ? Number(query) : null;
    const queryLetters = new Map();
    for (const letter of query) queryLetters.set(letter, (queryLetters.get(letter) || 0) + 1);
    const firstCharacter = [...query][0];
    const buckets = Array.from({ length: 6 }, () => []);
    let total = 0;
    for (const prepared of index) {
      if (kind !== null && prepared.entry.kind !== kind) continue;
      const rank = entryRank(prepared, query, numericQuery, queryLetters, firstCharacter);
      if (rank >= 99) continue;
      total++;
      if (all || buckets[rank].length < offset + resultLimit) buckets[rank].push(prepared.entry);
    }
    const found = { matches: all ? buckets.flat().slice(offset) : buckets.flat().slice(offset, offset + resultLimit), total };
    if (cache.size >= 40) cache.delete(cache.keys().next().value);
    cache.set(cacheKey, found);
    return found;
  }

  function createIndex(source) {
    const index = source.map(prepareEntry).sort(compareResults), cache = new Map();
    return Object.freeze({ searchResults(value, options) {
      const found = searchPrepared(index, cache, value, options);
      return { matches: found.matches.slice(), total: found.total, limit: resultLimit };
    } });
  }

  function search(value) {
    return searchResults(value).matches.slice();
  }

  function identity(entry) {
    if (entry.kind === "stage") return entry.identity || `STAGE ${entry.id}`;
    const id = String(entry.id).padStart(3, "0");
    if (entry.kind === "enemy") return `ENEMY ${id}`;
    if (entry.kind === "item") return `ITEM ${id}`;
    if (entry.kind === "medal") return `MEDAL ${id}`;
    if (entry.kind === "combo") return `COMBO ${id}`;
    return `UNIT ${id}-${entry.form || 1}`;
  }

  function destination(entry) {
    const id = String(entry.id).padStart(3, "0");
    let path = entry.href || entry.url;
    if (entry.kind === "enemy") path = `enemy/enemy${id}.html${stageSearch ? "?health=100&attack=100" : ""}`;
    else if (!path) path = entry.kind === "item" ? `item/item${id}.html` : `unit/unit${id}.html?form=${entry.form || 1}`;
    return new URL(path, siteRoot).href;
  }

  function applyStageIconSize(image) {
    if (!/\/stage_PR\.png$/i.test(new URL(image.src, siteRoot).pathname)) return false;
    image.classList.add("stage-pr-icon");
    return true;
  }

  function rememberForm(entry) {
    if (entry.kind !== "unit") return;
    try {
      const key = `nyanko-db:unit:${entry.id}:display-state:v1`;
      const saved = JSON.parse(localStorage.getItem(key) || "{}");
      saved.form = Number(entry.form || 1);
      localStorage.setItem(key, JSON.stringify(saved));
    } catch (_) { /* Navigation also works without browser storage. */ }
  }

  function stageFallback(value) {
    if (!stageSearch) return "";
    if (/^\d{1,2}$/.test(value)) {
      const id = Number(value);
      return id < 48 || id === 49 || id === 50 ? `stage/eoc/${id}.html` : "";
    }
    const match = value.match(/^([a-z]+)(\d{1,3})-(\d+)$/i);
    if (!match) return "";
    const prefix = match[1].toUpperCase();
    const width = prefix === "W" || prefix === "SPACE" ? 2 : 3;
    const group = (prefix === "SPACE" ? "Space" : prefix) + match[2].padStart(width, "0");
    return `stage/${group}/${Number(match[3])}.html`;
  }

  function mountForm(input, form, results, home = false) {
    const status = home ? document.getElementById("search-status") : null;
    if (!input || !form || !results || form.dataset.sharedSearchMounted) return;
    form.dataset.sharedSearchMounted = "true";
    input.setAttribute("aria-controls", results.id);
    input.setAttribute("aria-autocomplete", "list");
    const portalSearch = home || form.classList.contains("gnb-search");
    if (portalSearch) input.setAttribute("enterkeyhint", "search");
    let visible = [], active = -1;
    let keyboardSelection = false;
    let pendingRender = 0, composing = false, renderedQuery = null;

    function cancelRender() {
      if (pendingRender) cancelAnimationFrame(pendingRender);
      pendingRender = 0;
    }

    function scheduleRender() {
      cancelRender();
      pendingRender = requestAnimationFrame(render);
    }

    function close() {
      cancelRender();
      if (!home) results.hidden = true;
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
      active = -1;
      keyboardSelection = false;
      results.querySelectorAll('[role="option"]').forEach(node => node.setAttribute("aria-selected", "false"));
    }

    function setActive(index) {
      if (!visible.length) return;
      const next = (index + visible.length) % visible.length;
      if (active === next && !results.hidden) return;
      active = next;
      results.hidden = false;
      input.setAttribute("aria-expanded", "true");
      [...results.querySelectorAll('[role="option"]')].forEach((node, i) => {
        node.setAttribute("aria-selected", String(i === active));
        if (i === active) {
          input.setAttribute("aria-activedescendant", node.id);
          node.scrollIntoView({ block: "nearest" });
        }
      });
    }

    function navigate(entry) {
      rememberForm(entry);
      const href = destination(entry), target = new URL(href);
      if ((entry.kind === "medal" || entry.kind === "combo")
          && target.origin === location.origin && target.pathname === location.pathname && target.search === location.search) {
        close();
        if (target.hash === location.hash) window.dispatchEvent(new Event("nyanko-search-target"));
        else window.location.href = href;
        return;
      }
      window.location.href = href;
    }

    function render() {
      cancelRender();
      const query = compact(input.value);
      if (query === renderedQuery) {
        if (query) {
          results.hidden = false;
          input.setAttribute("aria-expanded", "true");
        }
        return;
      }
      const found = searchResults(input.value);
      renderedQuery = query;
      visible = found.matches;
      results.replaceChildren();
      close();
      if (!query) {
        if (status) status.textContent = entries().length
          ? "이름 또는 ID를 입력해 검색하세요."
          : "검색 목록을 불러오지 못했습니다.";
        return;
      }
      const countText = found.total > resultLimit ? `${resultLimit}+개의 결과` : `${found.total}개의 결과`;
      if (status) status.textContent = visible.length ? countText : "일치하는 결과가 없습니다.";
      if (visible.length && !home) {
        const count = document.createElement("div");
        count.className = "unit-search-empty unit-search-count";
        count.setAttribute("role", "status");
        count.textContent = countText;
        results.append(count);
      }
      if (!visible.length && !home) {
        const empty = document.createElement("div");
        empty.className = "unit-search-empty";
        empty.textContent = "검색 결과가 없습니다.";
        results.append(empty);
      }
      const fragment = document.createDocumentFragment();
      visible.forEach((entry, index) => {
        const node = document.createElement(home ? "a" : "button");
        if (home) node.href = destination(entry);
        else node.type = "button";
        node.className = home ? "search-result" : "unit-search-result";
        node.id = `${results.id}Option${index}`;
        node.setAttribute("role", "option");
        node.setAttribute("aria-selected", "false");
        if (entry.icon || entry.image) {
          const icon = document.createElement("img");
          const source = entry.icon || entry.image;
          icon.src = source.startsWith("../") ? new URL(source, location.href).href : new URL(source, siteRoot).href;
          icon.alt = "";
          icon.loading = "lazy";
          if (/\/stage_(?:N|NA|ND|B|M|H|T|R|C|S)\.png$/.test(new URL(icon.src).pathname)) {
            icon.className = "stage-search-icon";
            icon.style.objectFit = "none";
            icon.style.objectPosition = "center";
            // Compact results use a 54x40 slot instead of the full 78x60 slot.
            if (!home) icon.style.transform = "scale(0.6666666667)";
          }
          applyStageIconSize(icon);
          node.append(icon);
        } else {
          const placeholder = document.createElement("span");
          placeholder.className = "unit-search-result-icon-empty";
          node.append(placeholder);
        }
        const copy = document.createElement("span");
        copy.className = home ? "search-result-copy" : "unit-search-result-copy";
        const name = document.createElement("span");
        name.className = home ? "result-name" : "unit-search-result-name";
        name.textContent = entry.name || entry.label;
        const label = document.createElement("span");
        label.className = home ? "result-form" : "unit-search-result-identity";
        label.textContent = identity(entry);
        copy.append(name, label);
        node.append(copy);
        let start = null, suppress = false;
        node.addEventListener("pointerdown", event => {
          suppress = false;
          start = event.pointerType === "mouse" ? null : { id: event.pointerId, x: event.clientX, y: event.clientY };
        });
        node.addEventListener("pointermove", event => {
          if (start && event.pointerId === start.id && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8) suppress = true;
        });
        node.addEventListener("pointercancel", () => { start = null; suppress = true; });
        node.addEventListener("click", event => {
          if (suppress) { event.preventDefault(); suppress = false; start = null; return; }
          start = null;
          if (home) rememberForm(entry);
          else navigate(entry);
        });
        node.addEventListener("mousemove", () => { keyboardSelection = false; setActive(index); });
        fragment.append(node);
      });
      results.append(fragment);
      results.hidden = false;
      input.setAttribute("aria-expanded", "true");
    }

    input.addEventListener("compositionstart", () => { composing = true; });
    input.addEventListener("compositionend", () => { composing = false; scheduleRender(); });
    // Korean IME keeps the last syllable composing while the user pauses.
    // Show those partial queries too; only navigation waits for composition.
    input.addEventListener("input", () => {
      // Even punctuation/spacing edits cancel an explicit keyboard choice.
      if (portalSearch) close();
      scheduleRender();
    });
    input.addEventListener("focus", scheduleRender);
    input.addEventListener("keydown", event => {
      if (composing || event.isComposing || event.keyCode === 229) return;
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        if (renderedQuery !== compact(input.value)) render();
        setActive(active + (event.key === "ArrowDown" ? 1 : -1));
        keyboardSelection = true;
      } else if (event.key === "Escape") close();
    });
    form.addEventListener("submit", event => {
      event.preventDefault();
      if (composing) return;
      // Enter may arrive before the queued frame. Never use stale matches.
      if (renderedQuery !== compact(input.value)) render();
      if (portalSearch && (form.classList.contains("gnb-search") || !(keyboardSelection && active >= 0))) {
        const query = input.value.trim();
        if (!query) return;
        const target = new URL("search", siteRoot);
        target.searchParams.set("q", query);
        window.location.href = target.href;
        return;
      }
      const entry = visible[active >= 0 ? active : 0];
      if (entry) navigate(entry);
      else {
        const path = stageFallback(input.value.trim());
        if (path) window.location.href = new URL(path, siteRoot).href;
      }
    });
    document.addEventListener("pointerdown", event => {
      if (form.closest(".gnb-search-sidebar")) return;
      if (!form.contains(event.target) && !results.contains(event.target)) close();
    });
    window.addEventListener("pageshow", render);
    render();
    if (window.requestIdleCallback) window.requestIdleCallback(searchIndex, { timeout: 1000 });
    else setTimeout(searchIndex, 0);
  }

  function mount() {
    mountForm(document.getElementById("unit-search-input"), document.getElementById("unit-search-form"), document.getElementById("search-results"), true);
    for (const form of document.querySelectorAll(".gnb-search")) {
      mountForm(form.querySelector("input"), form, form.querySelector('[role="listbox"]'));
    }
    for (const prefix of ["itemSearch", "unitSearch"]) {
      mountForm(document.getElementById(`${prefix}Input`), document.getElementById(`${prefix}Form`), document.getElementById(`${prefix}Results`));
    }
  }

  window.NyankoSearch = Object.freeze({ search, searchResults(value, options) {
    const found = searchResults(value, options);
    return { matches: found.matches.slice(), total: found.total, limit: resultLimit };
  }, createIndex, identity, destination, rememberForm, stageCategoryOrder, stageCategoryForLocation, applyStageIconSize });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, { once: true });
  else mount();
})();
