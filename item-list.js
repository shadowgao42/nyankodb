// The account editor and the item search share display order, links and icons.
// The metadata builder also reads this JSON array. null collects unlisted IDs.
(() => {
  'use strict';
  const categories = [
    ["전투 아이템", [0, 1, 2, 3, 4, 5]],
    ["티켓", [20, 21, 157, 29, 145, 212, 155, 156]],
    ["파란 구슬", [60, 62, 63, 64, 65, 66, 67, 68, 69]],
    ["진화 재료", [30, 31, 32, 33, 34, 43, 160, 41, 164, 35, 36, 37, 38, 39, 40, 161, 42, 44, 167, 168, 169, 170, 171, 184, 179, 180, 181, 182, 183]],
    ["캣츠아이", [50, 51, 52, 53, 54, 58]],
    ["성 재료", [85, 86, 87, 88, 89, 90, 91, 140, 187, 188, 189, 190, 191, 192, 193, 194]],
    ["기타", null],
    ["(구) 아이템", [23, 196, 204, 231, 235]]
  ];
  function createCard(entry) {
    const link = document.createElement("a");
    link.className = "item-card";
    link.href = entry.href ? `../${entry.href}` : `../item/item${String(entry.id).padStart(3, "0")}.html`;
    link.setAttribute("aria-label", `${entry.name}, ITEM ${String(entry.id).padStart(3, "0")}`);
    if (entry.icon) {
      const image = document.createElement("img");
      image.src = `../${entry.icon}`;
      image.alt = "";
      image.width = 78;
      image.height = 60;
      image.loading = "lazy";
      image.decoding = "async";
      link.append(image);
    } else {
      const empty = document.createElement("span");
      empty.className = "item-image-empty";
      link.append(empty);
    }
    const copy = document.createElement("span");
    copy.className = "item-copy";
    const name = document.createElement("span");
    name.className = "item-name";
    name.textContent = entry.name;
    const identity = document.createElement("span");
    identity.className = "item-identity";
    identity.textContent = `ITEM ${String(entry.id).padStart(3, "0")}`;
    copy.append(name, identity);
    link.append(copy);
    return link;
  }
  const byId = new Map();
  for (const [label, ids] of categories) {
    ids?.forEach((id, index) => byId.set(id, {label, index}));
  }
  const other = categories.find(([,ids]) => ids === null)[0];
  const entries = (window.NYANKODB_SEARCH_CATALOG?.items || []).map(entry => ({
    ...entry, id: Number(entry.id), name: String(entry.name || `아이템 ${entry.id}`),
  }));
  function render(matches, decorate) {
    const groups = new Map(categories.map(([label]) => [label, []]));
    for (const match of matches) {
      groups.get(byId.get(match.entry.id)?.label ?? other).push(match);
    }
    const fragment = document.createDocumentFragment();
    for (const [category, items] of groups) {
      if (!items.length) continue;
      const position = item => byId.get(item.entry.id)?.index ?? item.entry.id;
      items.sort((a, b) => a.matchRank - b.matchRank || position(a) - position(b));
      const section = document.createElement('section');
      section.className = 'item-section';
      section.setAttribute('aria-label', category);
      const heading = document.createElement('div');
      heading.className = 'item-section-heading';
      const title = document.createElement('h3');
      title.textContent = category;
      const count = document.createElement('small');
      count.textContent = `${items.length}개`;
      heading.append(title, count);
      const grid = document.createElement('div');
      grid.className = 'item-grid';
      for (const {entry} of items) {
        const card = createCard(entry);
        if (decorate) decorate(card, entry);
        grid.append(card);
      }
      section.append(heading, grid);
      fragment.append(section);
    }
    return fragment;
  }
  window.NyankoItemList = Object.freeze({entries, render});
})();
