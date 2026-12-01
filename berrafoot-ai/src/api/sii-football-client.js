const DEFAULT_SII_FOOTBALL_URL = "https://siiberram.github.io/Sii-Football/";

function normalizeBaseUrl(rawUrl) {
  const clean = String(rawUrl || DEFAULT_SII_FOOTBALL_URL).trim();
  return clean.endsWith("/") ? clean : clean + "/";
}

async function fetchJsonWithTimeout(url, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" }
    });
    if (!res.ok) throw new Error("HTTP_" + res.status);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function importFromSiiFootball(options = {}) {
  const baseUrl = normalizeBaseUrl(options.baseUrl);
  const endpoints = [
    baseUrl + "data/static.json",
    baseUrl + "api/matches.json",
    baseUrl + "static.json"
  ];

  for (const ep of endpoints) {
    try {
      const payload = await fetchJsonWithTimeout(ep);
      if (payload && typeof payload === "object") {
        return {
          ok: true,
          source: "sii-football-free-api",
          endpoint: ep,
          fetchedAt: new Date().toISOString(),
          data: payload
        };
      }
    } catch (e) {
      // Try next free endpoint fallback
    }
  }

  return {
    ok: false,
    source: "fallback-cache",
    endpoint: baseUrl,
    fetchedAt: new Date().toISOString(),
    data: {
      teams: [],
      matches: [],
      news: []
    }
  };
}

module.exports = {
  DEFAULT_SII_FOOTBALL_URL,
  normalizeBaseUrl,
  importFromSiiFootball
};
