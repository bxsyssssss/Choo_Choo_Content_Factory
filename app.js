// 칙칙폭폭 콘텐츠 공장 — 대시보드 렌더러
// data/index.json 과 data/reports/*.json 만 읽어서 화면을 그린다.

// ⚙️ 구글 로그인 설정 ────────────────────────────────────────────────
// Google Cloud Console에서 OAuth 클라이언트 ID를 만들어 아래에 붙여넣으세요.
// (만드는 방법은 CLAUDE.md의 "구글 로그인 연결하기" 참고)
// 비워두면 로그인 없이 "둘러보기" 버튼으로 입장합니다.
const GOOGLE_CLIENT_ID = ""; // 예: "1234567890-abcde.apps.googleusercontent.com"
// 특정 이메일만 허용하려면 여기에 적으세요. 비워두면 모든 구글 계정 허용.
const ALLOWED_EMAILS = []; // 예: ["teammate@gmail.com", "me@company.com"]
const AUTH_KEY = "ccf_user";

const $ = (sel, el = document) => el.querySelector(sel);

let allReports = [];
let currentDate = null;

bootAuth();

/* ===================== 로그인 게이트 ===================== */

function bootAuth() {
  const saved = loadUser();
  if (saved) {
    enterApp(saved);
    return;
  }
  showGate();
}

function showGate() {
  $("#login-gate").hidden = false;
  $("#app").hidden = true;

  if (GOOGLE_CLIENT_ID) {
    // 구글 라이브러리가 늦게 로드될 수 있어 잠깐 기다린다.
    waitFor(() => window.google && google.accounts && google.accounts.id, () => {
      google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: onGoogleCredential,
      });
      google.accounts.id.renderButton($("#g-signin"), {
        theme: "filled_blue",
        size: "large",
        shape: "pill",
        text: "signin_with",
        locale: "ko",
      });
    });
  } else {
    // Client ID 미설정 → 데모 입장 버튼 안내
    $("#login-setup").hidden = false;
    $("#demo-enter").addEventListener("click", () => {
      enterApp({ name: "둘러보기", email: "", picture: "" });
    });
  }
}

function onGoogleCredential(res) {
  const claims = decodeJWT(res.credential);
  if (!claims) return alert("로그인 정보를 읽지 못했습니다. 다시 시도해 주세요.");

  if (ALLOWED_EMAILS.length && !ALLOWED_EMAILS.includes(claims.email)) {
    return alert("이 사이트에 접근 권한이 없는 계정입니다.\n관리자에게 이메일 등록을 요청하세요.");
  }
  const user = { name: claims.name || claims.email, email: claims.email, picture: claims.picture || "" };
  saveUser(user);
  enterApp(user);
}

function enterApp(user) {
  $("#login-gate").hidden = true;
  $("#app").hidden = false;

  if (user && user.email) {
    $("#user-box").hidden = false;
    $("#user-name").textContent = user.name;
    if (user.picture) $("#user-pic").src = user.picture;
    else $("#user-pic").hidden = true;
  }
  $("#logout").addEventListener("click", logout);

  setupTabs();
  init();
}

function logout() {
  localStorage.removeItem(AUTH_KEY);
  if (window.google && google.accounts && google.accounts.id) google.accounts.id.disableAutoSelect();
  location.reload();
}

function saveUser(u) { try { localStorage.setItem(AUTH_KEY, JSON.stringify(u)); } catch {} }
function loadUser() { try { return JSON.parse(localStorage.getItem(AUTH_KEY)); } catch { return null; } }

function decodeJWT(token) {
  try {
    const b = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(atob(b).split("").map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2)).join(""));
    return JSON.parse(json);
  } catch { return null; }
}

function waitFor(cond, cb, tries = 50) {
  if (cond()) return cb();
  if (tries <= 0) return;
  setTimeout(() => waitFor(cond, cb, tries - 1), 100);
}

/* ===================== 탭 전환 ===================== */

let loadedTabs = {};

function setupTabs() {
  document.querySelectorAll(".nav-tab").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });
}

function switchTab(name) {
  document.querySelectorAll(".nav-tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
  document.querySelectorAll(".tabpane").forEach((p) => p.classList.toggle("active", p.id === "tab-" + name));

  // md 기반 탭은 처음 열 때 한 번만 불러온다.
  if (name === "create" && !loadedTabs.create) {
    loadedTabs.create = true;
    loadMarkdownInto("content-factory-create.md", "#md-create");
  }
  if (name === "analytics" && !loadedTabs.analytics) {
    loadedTabs.analytics = true;
    loadMarkdownInto("content-factory-analytics.md", "#md-analytics");
    loadAnalyticsKPIs();
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function loadMarkdownInto(file, sel) {
  try {
    const res = await fetch(file + "?t=" + Date.now());
    if (!res.ok) throw new Error(res.status);
    const text = await res.text();
    $(sel).innerHTML = renderMarkdown(text);
  } catch (e) {
    $(sel).innerHTML = `<p class="muted-note">${escapeHTML(file)} 문서를 불러오지 못했습니다.</p>`;
  }
}

async function loadAnalyticsKPIs() {
  try {
    const res = await fetch("data/analytics.json?t=" + Date.now());
    if (!res.ok) throw new Error(res.status);
    const d = await res.json();
    if (d.total != null) $("#kpi-total").textContent = d.total;
    if (d.views != null) $("#kpi-views").textContent = Number(d.views).toLocaleString("ko-KR");
    if (d.engagement != null) $("#kpi-eng").textContent = d.engagement;
    if (d.conversions != null) $("#kpi-conv").textContent = d.conversions;
  } catch {
    // 아직 성과 데이터가 없으면 "—" 그대로 둔다.
  }
}

/* ===================== 리서치 대시보드 ===================== */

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

/* ---------- 아주 작은 마크다운 렌더러 (탭 문서용) ---------- */
// 표준 라이브러리 없이 자주 쓰는 문법만 처리한다:
// 제목(#~######), 굵게(**), 기울임(*), 인라인 코드(`), 코드블록(```),
// 링크([t](u)), 목록(-, *, 1.), 인용(>), 구분선(---), 표(| a | b |)
function renderMarkdown(md) {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let i = 0;

  const inline = (s) =>
    escapeHTML(s)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>")
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

  while (i < lines.length) {
    let line = lines[i];

    // 코드블록
    if (/^```/.test(line)) {
      const buf = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
      i++;
      out.push(`<pre><code>${escapeHTML(buf.join("\n"))}</code></pre>`);
      continue;
    }
    // 구분선
    if (/^---+\s*$/.test(line)) { out.push("<hr />"); i++; continue; }
    // 제목
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) { const n = h[1].length; out.push(`<h${n}>${inline(h[2])}</h${n}>`); i++; continue; }
    // 인용
    if (/^>\s?/.test(line)) {
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ""));
      out.push(`<blockquote>${inline(buf.join(" "))}</blockquote>`);
      continue;
    }
    // 표
    if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|[-:\s|]+\|\s*$/.test(lines[i + 1])) {
      const cells = (r) => r.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const head = cells(line);
      i += 2;
      const rows = [];
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) rows.push(cells(lines[i++]));
      out.push(
        `<table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead>` +
        `<tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`
      );
      continue;
    }
    // 순서 목록
    if (/^\s*\d+\.\s+/.test(line)) {
      const buf = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) buf.push(lines[i++].replace(/^\s*\d+\.\s+/, ""));
      out.push(`<ol>${buf.map((t) => `<li>${inline(t)}</li>`).join("")}</ol>`);
      continue;
    }
    // 비순서 목록
    if (/^\s*[-*]\s+/.test(line)) {
      const buf = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) buf.push(lines[i++].replace(/^\s*[-*]\s+/, ""));
      out.push(`<ul>${buf.map((t) => `<li>${inline(t)}</li>`).join("")}</ul>`);
      continue;
    }
    // 빈 줄
    if (/^\s*$/.test(line)) { i++; continue; }
    // 문단 (연속된 비어있지 않은 줄)
    const buf = [];
    while (i < lines.length && !/^\s*$/.test(lines[i]) && !/^(#{1,6}\s|```|>|\s*[-*]\s|\s*\d+\.\s|---+\s*$|\s*\|)/.test(lines[i])) buf.push(lines[i++]);
    out.push(`<p>${inline(buf.join(" "))}</p>`);
  }
  return out.join("\n");
}
