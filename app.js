// 칙칙폭폭 콘텐츠 공장 — 대시보드 렌더러
// data/index.json 과 data/reports/*.json 만 읽어서 화면을 그린다.

const $ = (sel, el = document) => el.querySelector(sel);

let allReports = []; // index.json 의 reports
let currentDate = null;

init();

async function init() {
  try {
    const idx = await fetchJSON("data/index.json");
    allReports = idx.reports || [];
    $("#updated").textContent = idx.updated_at ? fmtDateTime(idx.updated_at) : "—";
    renderArchive(allReports);
    if (allReports.length > 0) {
      selectReport(allReports[0].date);
    }
  } catch (e) {
    $("#empty-state").innerHTML =
      '<div class="empty-emoji">😴</div><p>아직 리서치 데이터가 없습니다.<br>매일 오전 9시에 자동으로 채워집니다.</p>';
  }

  $("#search").addEventListener("input", (e) => {
    const q = e.target.value.trim().toLowerCase();
    const filtered = allReports.filter(
      (r) =>
        (r.date || "").toLowerCase().includes(q) ||
        (r.title || "").toLowerCase().includes(q) ||
        (r.summary || "").toLowerCase().includes(q)
    );
    renderArchive(filtered);
  });
}

function renderArchive(reports) {
  const ul = $("#archive");
  ul.innerHTML = "";
  if (reports.length === 0) {
    ul.innerHTML = '<li style="cursor:default"><span class="a-sum">검색 결과 없음</span></li>';
    return;
  }
  for (const r of reports) {
    const li = document.createElement("li");
    li.dataset.date = r.date;
    if (r.date === currentDate) li.classList.add("active");
    li.innerHTML = `<div class="a-date">${r.date}</div><div class="a-sum">${escapeHTML(r.summary || r.title || "")}</div>`;
    li.addEventListener("click", () => selectReport(r.date));
    ul.appendChild(li);
  }
}

async function selectReport(date) {
  currentDate = date;
  document.querySelectorAll("#archive li").forEach((li) =>
    li.classList.toggle("active", li.dataset.date === date)
  );
  const meta = allReports.find((r) => r.date === date);
  if (!meta) return;
  try {
    const data = await fetchJSON("data/" + meta.file);
    renderReport(data);
  } catch (e) {
    $("#report").innerHTML = `<div class="empty"><div class="empty-emoji">⚠️</div><p>${date} 리포트를 불러오지 못했습니다.</p></div>`;
  }
}

function renderReport(d) {
  const blocks = [];

  // 헤더
  blocks.push(`
    <div class="report-head">
      <h2>${escapeHTML(d.date)} 뷰티·패션 트렌드 리서치</h2>
      ${d.summary ? `<p class="summary">${escapeHTML(d.summary)}</p>` : ""}
      <div class="meta">
        ${d.generated_at ? `<span class="pill">🕘 ${fmtDateTime(d.generated_at)}</span>` : ""}
        ${d.notion_url ? `<a class="pill notion" href="${attr(d.notion_url)}" target="_blank" rel="noopener">📝 Notion에서 보기</a>` : ""}
      </div>
    </div>
  `);

  // 1. 주간 트렌드
  blocks.push(sectionList("📈 이번 주 트렌드 (최근 7일)", d.weekly_trends));

  // 2. 향후 3개월 이슈 & 예측
  blocks.push(
    sectionCustom("🔮 향후 3개월 이슈 & 트렌드 예측", d.future_issues, (it) => `
      <div class="item">
        <div class="t">${escapeHTML(it.title)} ${it.period ? `<span class="tag x">${escapeHTML(it.period)}</span>` : ""} ${it.type ? `<span class="tag pin">${escapeHTML(it.type)}</span>` : ""}</div>
        ${it.detail ? `<div class="d">${escapeHTML(it.detail)}</div>` : ""}
        ${srcLinks(it.sources)}
      </div>`)
  );

  // 3. 유행어 & 밈
  blocks.push(
    sectionCustom("💬 요즘 유행어 & 밈 (Twitter·Pinterest)", d.memes, (it) => `
      <div class="item">
        <div class="t">${escapeHTML(it.term)} ${platformTag(it.platform)}</div>
        ${it.detail ? `<div class="d">${escapeHTML(it.detail)}</div>` : ""}
        ${it.source ? `<div class="src"><a href="${attr(it.source)}" target="_blank" rel="noopener">출처</a></div>` : ""}
      </div>`)
  );

  // 4. 한국 뷰티
  blocks.push(beautySection("🇰🇷 한국 뷰티 트렌드", d.korea_beauty, "kr"));
  // 5. 해외 뷰티
  blocks.push(beautySection("🌍 해외 뷰티 트렌드", d.global_beauty, "global"));

  $("#report").innerHTML = blocks.join("");
}

/* ---------- 렌더 헬퍼 ---------- */

function sectionList(title, items) {
  return sectionCustom(title, items, (it) => `
    <div class="item">
      <div class="t">${escapeHTML(it.title)}</div>
      ${it.detail ? `<div class="d">${escapeHTML(it.detail)}</div>` : ""}
      ${srcLinks(it.sources)}
    </div>`);
}

function sectionCustom(title, items, itemFn) {
  const body =
    items && items.length
      ? items.map(itemFn).join("")
      : `<p class="muted-note">데이터 없음</p>`;
  return `<div class="section"><h3>${title}</h3>${body}</div>`;
}

function beautySection(title, group, cls) {
  group = group || {};
  const subs = [
    ["트렌드", group.trends],
    ["신제품", group.new_products],
    ["성분·기술", group.ingredients],
    ["바이럴 콘텐츠", group.viral_content],
  ];
  const inner = subs
    .map(
      ([label, items]) => `
      <div class="subgroup">
        <div class="sub-h">${label}</div>
        ${
          items && items.length
            ? items
                .map(
                  (it) => `<div class="item"><div class="t">${escapeHTML(it.title)}</div>${it.detail ? `<div class="d">${escapeHTML(it.detail)}</div>` : ""}${srcLinks(it.sources)}</div>`
                )
                .join("")
            : `<p class="muted-note">—</p>`
        }
      </div>`
    )
    .join("");
  return `<div class="section ${cls}"><h3>${title}</h3><div class="subgrid">${inner}</div></div>`;
}

function srcLinks(sources) {
  if (!sources || !sources.length) return "";
  return `<div class="src">${sources
    .map((s, i) => `<a href="${attr(s)}" target="_blank" rel="noopener">출처 ${i + 1}</a>`)
    .join("")}</div>`;
}

function platformTag(p) {
  if (!p) return "";
  const low = p.toLowerCase();
  if (low.includes("pin")) return `<span class="tag pin">Pinterest</span>`;
  if (low.includes("twit") || low.includes("x")) return `<span class="tag x">Twitter(X)</span>`;
  return `<span class="tag x">${escapeHTML(p)}</span>`;
}

/* ---------- 유틸 ---------- */

async function fetchJSON(path) {
  const res = await fetch(path + "?t=" + Date.now()); // 캐시 우회
  if (!res.ok) throw new Error(res.status);
  return res.json();
}

function fmtDateTime(iso) {
  try {
    const d = new Date(iso);
    return d.toLocaleString("ko-KR", { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return iso;
  }
}

function escapeHTML(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function attr(s) {
  return escapeHTML(s);
}
