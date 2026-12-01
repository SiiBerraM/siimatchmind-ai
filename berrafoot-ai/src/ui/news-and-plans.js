const SUBSCRIPTION_PLANS = Object.freeze([
  { id: "free", nameAr: "مجاني محدود", price: 0, billing: "guest", quotaPerDay: 5 },
  { id: "monthly", nameAr: "اشتراك شهري", price: 9.99, billing: "monthly", quotaPerDay: "unlimited" },
  { id: "yearly", nameAr: "اشتراك سنوي", price: 79.99, billing: "yearly", quotaPerDay: "unlimited" }
]);

const PAYMENT_GATEWAYS_READY = Object.freeze([
  { id: "paypal", labelAr: "PayPal", enabled: false, readyHook: true },
  { id: "card", labelAr: "بطاقة بنكية", enabled: false, readyHook: true },
  { id: "other_account", labelAr: "حسابات أخرى", enabled: false, readyHook: true }
]);

function normalizeNewsFeed(rawItems = []) {
  if (!Array.isArray(rawItems)) return [];
  return rawItems.slice(0, 50).map((item, idx) => ({
    id: String(item.id || "news-" + (idx + 1)),
    title: String(item.title || "خبر كرة قدم").trim(),
    summary: String(item.summary || item.description || "").trim(),
    category: String(item.category || "football").trim(),
    publishedAt: String(item.publishedAt || item.date || new Date().toISOString().slice(0, 10)).trim(),
    source: String(item.source || "Sii-Football").trim()
  }));
}

function buildUiState({ session, newsItems = [], activeTab = "predictions" }) {
  return {
    brand: "BerraFoot AI",
    lang: "ar",
    dir: "rtl",
    activeTab,
    owner: {
      username: "berra",
      email: "berramouhcine13@gmail.com",
      highestRank: session && session.role === "owner"
    },
    access: {
      role: session ? session.role : "guest",
      plan: session ? session.plan : "free",
      remainingFreeQuota: session ? session.remainingFreeQuota : 0,
      canManagePlatform: Boolean(session && session.canManagePlatform)
    },
    news: normalizeNewsFeed(newsItems),
    plans: SUBSCRIPTION_PLANS,
    paymentGateways: PAYMENT_GATEWAYS_READY
  };
}

module.exports = {
  SUBSCRIPTION_PLANS,
  PAYMENT_GATEWAYS_READY,
  normalizeNewsFeed,
  buildUiState
};
