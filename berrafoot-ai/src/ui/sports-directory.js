const ASSET_BASE = "./assets";

const FOOTBALL_SECTIONS = Object.freeze([
  {
    id: "worldcup",
    icon: "🏆",
    imageUrl: `${ASSET_BASE}/leagues/wc.webp`,
    fallbackImageUrl: `${ASSET_BASE}/leagues/wc.png`,
    titleAr: "بطولة العالم",
    gendersAr: "الرجال والنساء",
    descAr: "ملف وصورة مستقلة لبطولات العالم والمنتخبات."
  },
  {
    id: "world_leagues",
    icon: "🌍",
    imageUrl: `${ASSET_BASE}/leagues/men.webp`,
    fallbackImageUrl: `${ASSET_BASE}/leagues/men.png`,
    titleAr: "الدوريات العالمية",
    gendersAr: "الرجال والنساء",
    descAr: "كل دولة في ملف وصورة مستقلة لاختيار دوريها وفرقها."
  }
]);

const COUNTRY_VISUAL_ASSETS = Object.freeze({
  morocco: {
    imageUrl: `${ASSET_BASE}/sports/morocco.webp`,
    fallbackImageUrl: `${ASSET_BASE}/leagues/men.png`
  },
  women: {
    imageUrl: `${ASSET_BASE}/leagues/women.webp`,
    fallbackImageUrl: `${ASSET_BASE}/leagues/women.png`
  },
  defaultLeague: {
    imageUrl: `${ASSET_BASE}/leagues/other.webp`,
    fallbackImageUrl: `${ASSET_BASE}/leagues/other.png`
  }
});

const OTHER_SPORTS_FILES = Object.freeze([
  {
    id: "basketball",
    icon: "🏀",
    imageUrl: `${ASSET_BASE}/sports/logo.jpg`,
    nameAr: "كرة السلة",
    descAr: "ملف وصورة مستقلة لكرة السلة."
  },
  {
    id: "volleyball",
    icon: "🏐",
    imageUrl: `${ASSET_BASE}/leagues/other.webp`,
    nameAr: "الكرة الطائرة",
    descAr: "ملف وصورة مستقلة للكرة الطائرة."
  },
  {
    id: "handball",
    icon: "🤾",
    imageUrl: `${ASSET_BASE}/leagues/other.webp`,
    nameAr: "كرة اليد",
    descAr: "ملف وصورة مستقلة لكرة اليد."
  },
  {
    id: "tennis",
    icon: "🎾",
    imageUrl: `${ASSET_BASE}/leagues/other.webp`,
    nameAr: "التنس",
    descAr: "ملف وصورة مستقلة للتنس."
  },
  {
    id: "hockey",
    icon: "🏒",
    imageUrl: `${ASSET_BASE}/leagues/other.webp`,
    nameAr: "الهوكي",
    descAr: "ملف وصورة مستقلة للهوكي."
  }
]);

function renderAssetThumb(item) {
  const imgSrc = item && item.imageUrl ? item.imageUrl : "";
  const fbSrc = item && item.fallbackImageUrl ? item.fallbackImageUrl : "";
  const icon = item && item.icon ? item.icon : "🏅";
  if (!imgSrc) {
    return `<span class="bf-thumb-emoji" aria-hidden="true">${icon}</span>`;
  }
  const onErr = fbSrc
    ? `this.onerror=null;this.src='${fbSrc}';`
    : `this.style.display='none';`;
  return `
    <span class="bf-thumb-wrap">
      <img src="${imgSrc}" alt="" class="bf-thumb-img" loading="lazy" onerror="${onErr}" />
      <span class="bf-thumb-emoji bf-thumb-badge" aria-hidden="true">${icon}</span>
    </span>
  `;
}

module.exports = {
  ASSET_BASE,
  FOOTBALL_SECTIONS,
  COUNTRY_VISUAL_ASSETS,
  OTHER_SPORTS_FILES,
  renderAssetThumb
};
