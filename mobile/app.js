const STORE_KEY = "todo-checklist-v1";

// 오늘 날짜 (YYYY-MM-DD, 한국 시간 기준)
function today() {
  return new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
// 제목 + 날짜 + 항목들을 묶은 한 덩어리(페이지)
function makePage(title) {
  return { title: title || "", date: today(), sections: [{ title: "", items: [{ text: "", done: false }] }] };
}
// 처음 열었을 때 들어갈 기본 내용
function defaultData() {
  return { hideDone: false, pages: [makePage("할 일 목록")] };
}
// 예전 형식({title, date, sections})으로 저장된 데이터는 페이지 1개짜리로 바꿔서 그대로 살림
function normalize(d) {
  if (!d || typeof d !== "object") return defaultData();
  if (Array.isArray(d.pages)) return d;
  return {
    hideDone: !!d.hideDone,
    pages: [{ title: d.title || "", date: d.date || "", sections: d.sections || [] }]
  };
}

let data = defaultData();
const $pages = document.getElementById("pages");

/* ---------- 저장 / 불러오기 ---------- */
// 모바일(아이폰 홈 화면 앱) 버전: 서버 없이 폰 안 localStorage 에만 저장
// (GitHub Pages 에는 /api/data 가 없어서 서버 저장을 끔)
const USE_SERVER = false;

function loadLocal() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return null;
}
async function load() {
  if (USE_SERVER) {
    try {
      const res = await fetch("/api/data", { cache: "no-store" });
      if (res.ok) return await res.json();
      if (res.status === 404) return normalize(loadLocal());
    } catch (e) {
      toast("서버에 연결하지 못해 브라우저 저장본을 불러왔어요");
    }
  }
  return normalize(loadLocal());
}

let saveTimer;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, 300);
  updateProgress();
}
async function flushSave() {
  saveTimer = null;
  const json = JSON.stringify(data, (k, v) => (k.startsWith("_") ? undefined : v));
  try { localStorage.setItem(STORE_KEY, json); } catch (e) {}
  if (!USE_SERVER) return;
  try {
    const res = await fetch("/api/data", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: json
    });
    if (!res.ok) throw new Error(res.status);
  } catch (e) {
    toast("파일 저장 실패: run.bat 으로 다시 실행해 주세요");
  }
}
// 창을 닫기 직전 남은 저장 처리
window.addEventListener("pagehide", () => {
  if (!saveTimer) return;
  clearTimeout(saveTimer);
  const json = JSON.stringify(data, (k, v) => (k.startsWith("_") ? undefined : v));
  try { localStorage.setItem(STORE_KEY, json); } catch (e) {}
  if (USE_SERVER) {
    try { fetch("/api/data", { method: "PUT", headers: { "Content-Type": "application/json" }, body: json, keepalive: true }); } catch (e) {}
  }
});

/* ---------- 화면 그리기 ---------- */
const CHECK_SVG = '<svg viewBox="0 0 12 12"><path d="M2 6.5l2.5 2.5L10 3.5" fill="none" stroke="#1e1e1e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function render() {
  $pages.innerHTML = "";
  data.pages.forEach((page, pi) => $pages.appendChild(renderPage(page, pi)));
  document.getElementById("hideDone").textContent = data.hideDone ? "완료 보이기" : "완료 숨기기";
  updateProgress();
}

// 제목 + 날짜 + 섹션들 한 묶음
function renderPage(page, pi) {
  const el = document.createElement("div");
  el.className = "page";

  const head = document.createElement("div");
  head.className = "page-head";
  const h = document.createElement("h1");
  h.className = "title";
  h.contentEditable = "true";
  h.spellcheck = false;
  h.textContent = page.title;
  h.addEventListener("input", () => { page.title = h.innerText.trim(); save(); });
  h.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); h.blur(); } });
  h.addEventListener("beforeinput", e => { if (e.inputType === "insertParagraph") { e.preventDefault(); h.blur(); } });
  const del = document.createElement("button");
  del.className = "btn del-section";
  del.textContent = "삭제";
  del.addEventListener("click", () => {
    if (!confirmDeletePage(page)) return;
    data.pages.splice(pi, 1);
    if (data.pages.length === 0) data.pages.push(makePage("할 일 목록"));
    save(); render();
  });
  head.append(h, del);

  const dateRow = document.createElement("div");
  dateRow.className = "date";
  const dateInput = document.createElement("input");
  dateInput.type = "date";
  dateInput.value = page.date || "";
  dateInput.addEventListener("change", () => { page.date = dateInput.value; save(); });
  const prog = document.createElement("span");
  prog.className = "progress";
  page._prog = prog;
  dateRow.append("📅 ", dateInput, prog);

  const secs = document.createElement("div");
  page.sections.forEach((sec, si) => secs.appendChild(renderSection(page, sec, si)));

  const addSub = document.createElement("button");
  addSub.className = "add-item";
  addSub.textContent = "+ 소제목 추가";
  addSub.addEventListener("click", () => {
    page.sections.push({ title: "", items: [{ text: "", done: false }] });
    save(); render();
    const heads = $pages.querySelectorAll(".page")[pi].querySelectorAll(".section-title");
    heads[heads.length - 1].focus();
  });

  el.append(head, dateRow, secs, addSub);
  return el;
}

function confirmDeletePage(page) {
  const hasText = page.title.trim() || page.sections.some(s => s.title.trim() || s.items.some(i => i.text.trim()));
  if (!hasText || page._armed) return true;
  page._armed = true;
  toast("한 번 더 누르면 제목·날짜까지 통째로 삭제돼요");
  setTimeout(() => { page._armed = false; }, 2500);
  return false;
}

function renderSection(page, sec, si) {
  const el = document.createElement("div");
  el.className = "section";

  const head = document.createElement("div");
  head.className = "section-head";
  const h = document.createElement("h2");
  h.className = "section-title";
  h.contentEditable = "true";
  h.spellcheck = false;
  h.textContent = sec.title;
  h.addEventListener("input", () => { sec.title = h.innerText.trim(); save(); });
  const goFirstItem = () => {
    if (sec.items.length === 0) { sec.items.push({ text: "", done: false }); rerenderSection(el, page, sec, si); }
    focusItem(el, 0);
  };
  h.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); goFirstItem(); }
  });
  h.addEventListener("beforeinput", e => {
    if (e.inputType === "insertParagraph") { e.preventDefault(); goFirstItem(); }
  });
  const del = document.createElement("button");
  del.className = "btn del-section";
  del.textContent = "소제목 삭제";
  del.addEventListener("click", () => {
    if (!confirmDelete(sec)) return;
    page.sections.splice(si, 1); save(); render();
  });
  head.append(h, del);

  const ul = document.createElement("ul");
  ul.className = "items";
  sec.items.forEach((it, ii) => ul.appendChild(renderItem(page, sec, it, ii, el, si)));

  const add = document.createElement("button");
  add.className = "add-item";
  add.textContent = "+ 항목 추가";
  add.addEventListener("click", () => {
    sec.items.push({ text: "", done: false }); save();
    rerenderSection(el, page, sec, si);
    focusItem(el, sec.items.length - 1);
  });

  el.append(head, ul, add);
  return el;
}

function confirmDelete(sec) {
  // 브라우저 확인창 대신: 항목이 있으면 한 번 더 누르게
  if (sec.items.length === 0 || sec._armed) return true;
  sec._armed = true;
  toast("한 번 더 누르면 섹션이 삭제돼요");
  setTimeout(() => { sec._armed = false; }, 2500);
  return false;
}

function renderItem(page, sec, it, ii, secEl, si) {
  const li = document.createElement("li");
  li.className = "item" + (it.done ? " done" : "");
  if (data.hideDone && it.done) li.style.display = "none";

  const dash = document.createElement("span");
  dash.className = "dash";
  dash.textContent = "-";

  const box = document.createElement("button");
  box.className = "box";
  box.title = "완료 체크";
  box.innerHTML = CHECK_SVG;
  box.addEventListener("click", () => toggle(li, it));

  const tx = document.createElement("div");
  tx.className = "text";
  tx.contentEditable = "true";
  tx.spellcheck = false;
  tx.textContent = it.text;
  tx.addEventListener("input", () => { it.text = tx.innerText.replace(/\n$/, ""); save(); });
  tx.addEventListener("paste", e => {
    e.preventDefault();
    const t = (e.clipboardData || window.clipboardData).getData("text/plain");
    document.execCommand("insertText", false, t);
  });
  tx.addEventListener("keydown", e => onItemKey(e, page, sec, ii, secEl, si, li, it, tx));
  // 아이폰 키보드: 한글 입력 중 Return 은 keydown 으로 안 잡힐 때가 있어서 여기서도 처리
  tx.addEventListener("beforeinput", e => {
    if (e.inputType === "insertParagraph") {
      e.preventDefault();
      enterNewItem(page, sec, ii, secEl, si, tx, it);
    }
  });

  li.append(dash, box, tx);
  return li;
}

function toggle(li, it) {
  it.done = !it.done;
  li.classList.toggle("done", it.done);
  if (data.hideDone && it.done) li.style.display = "none";
  save();
}

function onItemKey(e, page, sec, ii, secEl, si, li, it, tx) {
  if (e.isComposing) return; // 한글 조합 중 Enter 무시
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
    e.preventDefault(); toggle(li, it); return;
  }
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    enterNewItem(page, sec, ii, secEl, si, tx, it);
    return;
  }
  if (e.key === "Backspace" && caretAtStart(tx)) {
    e.preventDefault();
    if (ii === 0 && tx.innerText.trim() !== "") return;
    const prevLen = ii > 0 ? sec.items[ii - 1].text.length : 0;
    if (ii > 0) {
      // 앞 항목과 합치기
      sec.items[ii - 1].text += it.text;
      sec.items.splice(ii, 1);
      save(); rerenderSection(secEl, page, sec, si);
      focusItem(secEl, ii - 1, prevLen);
    } else {
      sec.items.splice(0, 1);
      save(); rerenderSection(secEl, page, sec, si);
      if (sec.items.length) focusItem(secEl, 0, 0);
    }
    return;
  }
  if (e.key === "ArrowUp" && caretOnFirstLine(tx) && ii > 0) {
    e.preventDefault(); focusItem(secEl, ii - 1);
  }
  if (e.key === "ArrowDown" && caretOnLastLine(tx) && ii < sec.items.length - 1) {
    e.preventDefault(); focusItem(secEl, ii + 1, 0);
  }
}

// 커서 뒤 글자는 새 항목으로 넘김 (메모장처럼)
function enterNewItem(page, sec, ii, secEl, si, tx, it) {
  const { before, after } = splitAtCaret(tx);
  it.text = before;
  sec.items.splice(ii + 1, 0, { text: after, done: false });
  save();
  rerenderSection(secEl, page, sec, si);
  focusItem(secEl, ii + 1, 0);
}

function rerenderSection(secEl, page, sec, si) {
  const fresh = renderSection(page, sec, si);
  secEl.replaceWith(fresh);
  // 같은 객체를 계속 가리키도록 secEl 참조 갱신
  secEl.__fresh = fresh;
}
function currentSecEl(secEl) { while (secEl.__fresh) secEl = secEl.__fresh; return secEl; }

function focusItem(secEl, idx, caretPos) {
  secEl = currentSecEl(secEl);
  const items = secEl.querySelectorAll("li.item .text");
  const tx = items[idx];
  if (!tx) return;
  tx.closest("li").style.display = "";
  tx.focus();
  setCaret(tx, caretPos === undefined ? tx.innerText.length : caretPos);
}

/* ---------- 커서 유틸 ---------- */
function caretOffset(el) {
  const sel = window.getSelection();
  if (!sel.rangeCount) return 0;
  const r = sel.getRangeAt(0).cloneRange();
  r.selectNodeContents(el);
  r.setEnd(sel.getRangeAt(0).endContainer, sel.getRangeAt(0).endOffset);
  return r.toString().length;
}
function caretAtStart(el) {
  const sel = window.getSelection();
  return sel.isCollapsed && caretOffset(el) === 0;
}
function splitAtCaret(el) {
  const full = el.innerText.replace(/\n$/, "");
  const pos = Math.min(caretOffset(el), full.length);
  return { before: full.slice(0, pos), after: full.slice(pos) };
}
function setCaret(el, pos) {
  const range = document.createRange();
  const sel = window.getSelection();
  let remaining = pos, node = null;
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const n = walker.currentNode;
    if (remaining <= n.length) { node = n; break; }
    remaining -= n.length;
  }
  if (node) range.setStart(node, remaining);
  else { range.selectNodeContents(el); range.collapse(false); }
  range.collapse(true);
  sel.removeAllRanges(); sel.addRange(range);
}
function lineInfo(el) {
  const sel = window.getSelection();
  if (!sel.rangeCount) return null;
  const rects = sel.getRangeAt(0).getClientRects();
  const caret = rects.length ? rects[0] : el.getBoundingClientRect();
  return { caret, box: el.getBoundingClientRect() };
}
function caretOnFirstLine(el) {
  const i = lineInfo(el); if (!i) return true;
  return i.caret.top - i.box.top < parseFloat(getComputedStyle(el).lineHeight) * 0.9;
}
function caretOnLastLine(el) {
  const i = lineInfo(el); if (!i) return true;
  return i.box.bottom - i.caret.bottom < parseFloat(getComputedStyle(el).lineHeight) * 0.9;
}

/* ---------- 진행률 / 기타 ---------- */
function updateProgress() {
  data.pages.forEach(page => {
    if (!page._prog) return;
    const all = page.sections.flatMap(s => s.items).filter(i => i.text.trim());
    const done = all.filter(i => i.done).length;
    page._prog.textContent = all.length ? `완료 ${done} / ${all.length}` : "";
  });
}
function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 1600);
}

// 섹션 추가 = 제목 + 날짜(오늘) + 항목을 통째로 새로 추가
document.getElementById("addSection").addEventListener("click", () => {
  data.pages.push(makePage(""));
  save(); render();
  const titles = $pages.querySelectorAll(".page-head .title");
  const t = titles[titles.length - 1];
  t.scrollIntoView({ block: "center" });
  t.focus();
});

document.getElementById("hideDone").addEventListener("click", () => {
  data.hideDone = !data.hideDone; save(); render();
});

document.getElementById("copyMd").addEventListener("click", async () => {
  let md = "";
  data.pages.forEach(p => {
    md += `# ${p.title}\n\n📅 ${p.date || ""}\n\n`;
    p.sections.forEach(s => {
      md += `## ${s.title}\n\n`;
      s.items.filter(i => i.text.trim()).forEach(i => { md += `- [${i.done ? "x" : " "}] ${i.text}\n`; });
      md += "\n";
    });
  });
  try { await navigator.clipboard.writeText(md.trim() + "\n"); toast("마크다운으로 복사했어요"); }
  catch (e) {
    const ta = document.createElement("textarea"); ta.value = md; document.body.appendChild(ta);
    ta.select(); document.execCommand("copy"); ta.remove(); toast("마크다운으로 복사했어요");
  }
});

load().then(d => { data = d; render(); });
