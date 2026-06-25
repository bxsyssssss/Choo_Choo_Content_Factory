// 칙칙폭폭 콘텐츠 공장 — 대시보드 렌더러
// data/index.json 과 data/reports/*.json 만 읽어서 화면을 그린다.

const $ = (sel, el = document) => el.querySelector(sel);

let allReports = [];
let currentDate = null;

init();

async function init() {
  try {
    const idx = await fetchJSON("data/index.json");
    allReports = idx.reports || [];
    $("#updated").textContent = idx.updated_at ? fmtDateTime(idx.updated_at) : "—";
    renderArchive(allReports);
    if (allReports.length > 0) selectReport(allReports[0].date);
  } catch (e) {
    $("#empty-state").innerHTML =
      '<div class="empty-emoji">😴</div><p>아직 리서치 데이터가 없습니다.<br>주기(매일·매주·매월)에 맞춰 자동으로 채워집니다.</p>';
  }

  $("#search").addEventListener("input", (e) => {
    const q = e.target.value.trim().toLowerCase();
    renderArchive(
      allReports.filter(
        (r) =>
          (r.date || "").toLowerCase().includes(q) ||
          (r.title || "").toLowerCase().includes(q) ||
          (r.summary || "").toLowerCase().includes(q)
      )
    );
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
    li.innerHTML = `<div class="a-date">${r.date} ${cadenceBadge(r.cadence)}</div><div class="a-sum">${escapeHTML(r.summary || r.title || "")}</div>`;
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
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (e) {
    $("#report").innerHTML = `<div class="empty"><div class="empty-emoji">⚠️</div><p>${date} 리포트를 불러오지 못했습니다.</p></div>`;
  }
}

function renderReport(d) {
  const blocks = [];

  blocks.push(`
    <div class="report-head">
      <h2>${escapeHTML(d.date)} 뷰티·패션 트렌드 리서치 ${cadenceBadge(d.cadence)}</h2>
      ${d.summary ? `<p class="summary">${escapeHTML(d.summary)}</p>` : ""}
      <div class="meta">
        ${d.generated_at ? `<span class="pill">🕘 ${fmtDateTime(d.generated_at)}</span>` : ""}
        ${d.notion_url ? `<a class="pill notion" href="${attr(d.notion_url)}" target="_blank" rel="noopener">📝 Notion에서 보기</a>` : ""}
      </div>
    </div>
  `);

  blocks.push(sectionList("📈 이번 주 트렌드 (최근 7일)", d.weekly_trends));

  blocks.push(
    sectionCustom("🔮 향후 3개월 이슈 & 트렌드 예측", d.future_issues, (it) => `
      <div class="item">
        ${thumb(it.image)}
        <div class="item-body">
          <div class="t">${escapeHTML(it.title)} ${it.period ? `<span class="tag x">${escapeHTML(it.period)}</span>` : ""} ${it.type ? `<span class="tag pin">${escapeHTML(it.type)}</span>` : ""}</div>
          ${it.detail ? `<div class="d">${escapeHTML(it.detail)}</div>` : ""}
          ${srcLinks(it.sources)}
        </div>
      </div>`)
  );

  blocks.push(
    sectionCustom("💬 요즘 유행어 & 밈 (Twitter·Pinterest)", d.memes, (it) => `
      <div class="item">
        ${thumb(it.image)}
        <div class="item-body">
          <div class="t">${escapeHTML(it.term)} ${platformTag(it.platform)}</div>
          ${it.detail ? `<div class="d">${escapeHTML(it.detail)}</div>` : ""}
          ${it.source ? `<div class="src"><a href="${attr(it.source)}" target="_blank" rel="noopener">출처</a></div>` : ""}
        </div>
      </div>`)
  );

  blocks.push(beautySection("🇰🇷 한국 뷰티 트렌드", d.korea_beauty, "kr"));
  blocks.push(beautySection("🌍 해외 뷰티 트렌드", d.global_beauty, "global"));

  // 바이럴 콘텐츠 (한국 / 해외)
  blocks.push(viralSection(d.viral_content));

  $("#report").innerHTML = blocks.join("");
}

/* ---------- 섹션 렌더 ---------- */

function sectionList(title, items) {
  return sectionCustom(title, items, (it) => `
    <div class="item">
      ${thumb(it.image)}
      <div class="item-body">
        <div class="t">${escapeHTML(it.title)}</div>
        ${it.detail ? `<div class="d">${escapeHTML(it.detail)}</div>` : ""}
        ${srcLinks(it.sources)}
      </div>
    </div>`);
}

function sectionCustom(title, items, itemFn) {
  const body = items && items.length ? items.map(itemFn).join("") : `<p class="muted-note">데이터 없음</p>`;
  return `<div class="section"><h3>${title}</h3>${body}</div>`;
}

function beautySection(title, group, cls) {
  group = group || {};
  const subs = [
    ["트렌드", group.trends],
    ["신제품", group.new_products],
    ["성분·기술", group.ingredients],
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
                  (it) => `<div class="item"><div class="item-body"><div class="t">${escapeHTML(it.title)}</div>${it.detail ? `<div class="d">${escapeHTML(it.detail)}</div>` : ""}${it.image ? `<a href="${attr(it.image)}" target="_blank" rel="noopener"><img class="sub-img" src="${attr(it.image)}" loading="lazy" alt=""></a>` : ""}${srcLinks(it.sources)}</div></div>`
                )
                .join("")
            : `<p class="muted-note">—</p>`
        }
      </div>`
    )
    .join("");
  return `<div class="section ${cls}"><h3>${title}</h3><div class="subgrid">${inner}</div></div>`;
}

function viralSection(viral) {
  viral = viral || {};
  const col = (label, flag, items) => `
    <div class="viral-col">
      <div class="viral-col-h">${flag} ${label}</div>
      ${
        items && items.length
          ? items.map(viralCard).join("")
          : `<p class="muted-note">데이터 없음</p>`
      }
    </div>`;
  return `
    <div class="section viral">
      <h3>🔥 바이럴 콘텐츠 (한국 / 해외)</h3>
      <div class="viral-grid">
        ${col("한국", "🇰🇷", viral.korea)}
        ${col("해외", "🌍", viral.global)}
      </div>
    </div>`;
}

function viralCard(v) {
  let media = "";
  if (v.youtube_id) {
    media = `<div class="embed"><iframe src="https://www.youtube.com/embed/${attr(v.youtube_id)}" title="" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`;
  } else if (v.thumbnail) {
    media = `<a class="vthumb" href="${attr(v.video_url || "#")}" target="_blank" rel="noopener"><img src="${attr(v.thumbnail)}" loading="lazy" alt=""><span class="play">▶</span></a>`;
  }
  return `
    <div class="vcard">
      ${media}
      ${v.hook ? `<div class="vhook">“${escapeHTML(v.hook)}”</div>` : ""}
      ${v.content ? `<div class="d">${escapeHTML(v.content)}</div>` : ""}
      <div class="vmeta">
        ${v.platform ? `<span class="tag x">${escapeHTML(v.platform)}</span>` : ""}
        ${v.video_url ? `<a href="${attr(v.video_url)}" target="_blank" rel="noopener">영상 열기 ↗</a>` : ""}
      </div>
    </div>`;
}

/* ---------- 헬퍼 ---------- */

function thumb(url) {
  if (!url) return "";
  return `<a class="thumb" href="${attr(url)}" target="_blank" rel="noopener"><img src="${attr(url)}" loading="lazy" alt=""></a>`;
}

function srcLinks(sources) {
  if (!sources || !sources.length) return "";
  return `<div class="src">${sources.map((s, i) => `<a href="${attr(s)}" target="_blank" rel="noopener">출처 ${i + 1}</a>`).join("")}</div>`;
}

function platformTag(p) {
  if (!p) return "";
  const low = p.toLowerCase();
  if (low.includes("pin")) return `<span class="tag pin">Pinterest</span>`;
  if (low.includes("twit") || low.includes("x")) return `<span class="tag x">Twitter(X)</span>`;
  return `<span class="tag x">${escapeHTML(p)}</span>`;
}

function cadenceBadge(c) {
  if (!c) return "";
  const map = { daily: ["매일", "c-d"], weekly: ["매주", "c-w"], monthly: ["매월", "c-m"] };
  const [label, cls] = map[c] || [c, "c-d"];
  return `<span class="cadence ${cls}">${label}</span>`;
}

async function fetchJSON(path) {
  const res = await fetch(path + "?t=" + Date.now());
  if (!res.ok) throw new Error(res.status);
  return res.json();
}

function fmtDateTime(iso) {
  try {
    return new Date(iso).toLocaleString("ko-KR", { dateStyle: "medium", timeStyle: "short" });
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
