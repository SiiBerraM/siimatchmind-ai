import { resolveSession, isOwnerAccount, sanitizeText } from "../src/security/access-guard.js";
import { importFromSiiFootball, DEFAULT_SII_FOOTBALL_URL } from "../src/api/sii-football-client.js";
import { createPredictor } from "../src/engine/predictor-engine.js";
import { SUBSCRIPTION_PLANS, PAYMENT_GATEWAYS_READY, buildUiState } from "../src/ui/news-and-plans.js";
import { renderPredictionCard } from "../src/ui/layout-shell.js";
import { FOOTBALL_SECTIONS, COUNTRY_VISUAL_ASSETS, OTHER_SPORTS_FILES, renderAssetThumb } from "../src/ui/sports-directory.js";

const USAGE_KEY = "berrafoot.free_usage.v1";
const ACCOUNT_KEY = "berrafoot.account.v1";

function loadUsage() {
  try {
    return Math.max(0, Number(localStorage.getItem(USAGE_KEY) || "0") || 0);
  } catch (e) {
    return 0;
  }
}

function incrementUsage() {
  try {
    const next = loadUsage() + 1;
    localStorage.setItem(USAGE_KEY, String(next));
    return next;
  } catch (e) {
    return 1;
  }
}

function loadAccount() {
  try {
    const raw = localStorage.getItem(ACCOUNT_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    return {};
  }
}

function saveAccount(acc) {
  try {
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(acc));
  } catch (e) {}
}

const predictor = createPredictor();
let activeTab = "predictions";
let importedFeed = { ok: false, source: "init", data: { matches: [], news: [], teams: [] } };

function renderSportsCards() {
  const footballCards = FOOTBALL_SECTIONS.map((sec) => `
    <div class="bf-card">
      <div class="bf-card-head">
        <span class="bf-tag">كرة القدم • ${sanitizeText(sec.gendersAr)}</span>
      </div>
      <div class="bf-card-row">
        ${renderAssetThumb(sec)}
        <div>
          <h3 class="bf-card-title">${sanitizeText(sec.titleAr)}</h3>
          <p class="bf-muted">${sanitizeText(sec.descAr)}</p>
        </div>
      </div>
    </div>
  `).join("");

  const moroccoCard = `
    <div class="bf-card">
      <div class="bf-card-head">
        <span class="bf-tag">الدوريات العالمية • المغرب</span>
      </div>
      <div class="bf-card-row">
        ${renderAssetThumb({ icon: "🇲🇦", ...COUNTRY_VISUAL_ASSETS.morocco })}
        <div>
          <h3 class="bf-card-title">دوري المغرب والمنتخبات</h3>
          <p class="bf-muted">ملف وصورة مخصصة لملف المغرب والدوريات والفرق.</p>
        </div>
      </div>
    </div>
  `;

  const otherCards = OTHER_SPORTS_FILES.map((sp) => `
    <div class="bf-card">
      <div class="bf-card-head">
        <span class="bf-tag">رياضة مستقلة</span>
      </div>
      <div class="bf-card-row">
        ${renderAssetThumb(sp)}
        <div>
          <h3 class="bf-card-title">${sanitizeText(sp.nameAr)}</h3>
          <p class="bf-muted">${sanitizeText(sp.descAr)}</p>
        </div>
      </div>
    </div>
  `).join("");

  return `<div class="bf-grid">${footballCards}${moroccoCard}${otherCards}</div>`;
}

function renderView() {
  const account = loadAccount();
  const usage = loadUsage();
  const session = resolveSession(account, usage);
  const state = buildUiState({
    session,
    newsItems: importedFeed.data?.news || [],
    activeTab
  });

  const badge = document.getElementById("bfAccessBadge");
  if (badge) {
    badge.textContent = session.role === "owner"
      ? `المالك الأعلى: ${session.ownerName} (${session.ownerEmail})`
      : session.unlimited
      ? `اشتراك نشط (${session.plan})`
      : `الحد المجاني المتبقي: ${session.remainingFreeQuota}`;
  }

  const ownerBtn = document.getElementById("bfOwnerBtn");
  if (ownerBtn) {
    ownerBtn.hidden = !session.canManagePlatform;
  }

  document.querySelectorAll(".bf-nav .bf-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === activeTab);
  });

  const main = document.getElementById("bfMainView");
  if (!main) return;

  if (activeTab === "predictions") {
    const samplePred = predictor.predictMatch(
      { historicalScore: 0.72, recentForm: 0.68, futureMomentum: 0.65 },
      { historicalScore: 0.58, recentForm: 0.61, futureMomentum: 0.54 }
    );
    main.innerHTML = renderPredictionCard({
      samplePred,
      feedSource: sanitizeText(importedFeed.source),
      canAccess: session.canAccessPredictions
    });
    const btn = document.getElementById("runPredictionBtn");
    if (btn) {
      btn.onclick = () => {
        if (!session.canAccessPredictions) {
          activeTab = "plans";
          renderView();
          return;
        }
        if (!session.unlimited) incrementUsage();
        renderView();
      };
    }
  } else if (activeTab === "news") {
    const items = state.news.length ? state.news : [
      { id: "n1", title: "تغطية أخبار كرة القدم العالمية والمحلية", summary: "يتم مزامنة الأخبار تلقائياً عند توفر تغذية Sii-Football.", category: "أخبار كرة القدم", publishedAt: "اليوم", source: "Sii-Football" }
    ];
    main.innerHTML = `<div class="bf-grid">` + items.map((n) => `
      <article class="bf-card">
        <span class="bf-tag">${sanitizeText(n.category)}</span>
        <h3 class="bf-card-title">${sanitizeText(n.title)}</h3>
        <p class="bf-muted">${sanitizeText(n.summary)}</p>
        <p class="bf-muted">${sanitizeText(n.source)} • ${sanitizeText(n.publishedAt)}</p>
      </article>
    `).join("") + `</div>`;
  } else if (activeTab === "sports") {
    main.innerHTML = renderSportsCards();
  } else if (activeTab === "plans") {
    main.innerHTML = `
      <div class="bf-grid">` + SUBSCRIPTION_PLANS.map((p) => `
        <div class="bf-card">
          <span class="bf-tag">${p.billing}</span>
          <h3 class="bf-card-title">${p.nameAr}</h3>
          <p class="bf-muted">السعر: ${p.price === 0 ? "مجاني (حدود محددة)" : "$" + p.price}</p>
          <button type="button" class="bf-btn" data-plan="${p.id}">اختيار الخطة</button>
        </div>
      `).join("") + `</div>
      <div class="bf-card">
        <h3 class="bf-card-title">بوابات الدفع الجاهزة للربط المستقبلي</h3>
        <p class="bf-muted">${PAYMENT_GATEWAYS_READY.map((g) => g.labelAr).join(" • ")}</p>
      </div>
    `;
    main.querySelectorAll("[data-plan]").forEach((el) => {
      el.onclick = () => {
        const chosen = el.getAttribute("data-plan");
        const nextAcc = { ...loadAccount(), plan: chosen };
        if (isOwnerAccount(nextAcc)) nextAcc.plan = "lifetime_owner";
        saveAccount(nextAcc);
        renderView();
      };
    });
  } else if (activeTab === "owner" && session.canManagePlatform) {
    main.innerHTML = `
      <div class="bf-card">
        <span class="bf-tag">صلاحية المالك الأعلى</span>
        <h2 class="bf-card-title">لوحة المالك: ${session.ownerName}</h2>
        <p class="bf-muted">البريد المعتمد: ${session.ownerEmail} • مصدر الاستيراد المجاني: ${DEFAULT_SII_FOOTBALL_URL}</p>
      </div>
    `;
  }
}

document.querySelectorAll(".bf-nav .bf-btn").forEach((btn) => {
  btn.onclick = () => {
    activeTab = btn.dataset.tab;
    renderView();
  };
});

(async () => {
  importedFeed = await importFromSiiFootball();
  renderView();
})();
