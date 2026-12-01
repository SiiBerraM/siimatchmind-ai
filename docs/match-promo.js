(function () {
  const SHOW_EVERY_MS = 25000;
  const FIRST_DELAY_MS = 3000;
  const AUTO_HIDE_MS = 9000;
  let hideTimer = null;

  function ensureStyles() {
    if (document.getElementById("smmMatchPromoStyle")) return;
    const st = document.createElement("style");
    st.id = "smmMatchPromoStyle";
    st.textContent = `
.smm-promo-backdrop {
  position: fixed;
  inset: 0;
  z-index: 9998;
  display: none;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(3, 10, 22, 0.62);
  backdrop-filter: blur(4px);
}
.smm-promo-backdrop.open {
  display: flex;
  animation: smmPromoFadeIn 0.28s ease;
}
@keyframes smmPromoFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
.smm-promo-card {
  position: relative;
  width: 100%;
  max-width: 440px;
  border-radius: 22px;
  padding: 20px 18px 18px;
  color: #f8fafc;
  background:
    radial-gradient(circle at top right, rgba(250, 204, 21, 0.22), transparent 48%),
    radial-gradient(circle at bottom left, rgba(34, 197, 94, 0.20), transparent 52%),
    linear-gradient(155deg, #0b192c 0%, #071220 65%, #050d18 100%);
  border: 1px solid rgba(250, 204, 21, 0.42);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.06) inset;
  direction: rtl;
  text-align: center;
}
.smm-promo-close {
  position: absolute;
  top: 12px;
  left: 12px;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.08);
  color: #f8fafc;
  font-size: 16px;
  line-height: 1;
  cursor: pointer;
}
.smm-promo-close:hover {
  background: rgba(239, 68, 68, 0.25);
  border-color: rgba(239, 68, 68, 0.6);
}
.smm-promo-kicker {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 800;
  color: #fde047;
  background: rgba(250, 204, 21, 0.12);
  border: 1px solid rgba(250, 204, 21, 0.32);
  margin-bottom: 10px;
}
.smm-promo-title {
  margin: 0 0 4px;
  font-size: 1.18rem;
  font-weight: 900;
  letter-spacing: 0.2px;
}
.smm-promo-time {
  font-size: 0.85rem;
  color: #86efac;
  font-weight: 700;
  margin-bottom: 14px;
}
.smm-promo-matchup {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 10px;
  padding: 12px 10px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.1);
  margin-bottom: 12px;
}
.smm-promo-team {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}
.smm-promo-team img {
  width: 50px;
  height: 50px;
  object-fit: contain;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.06);
  padding: 4px;
}
.smm-promo-tname {
  font-size: 0.92rem;
  font-weight: 800;
  line-height: 1.25;
}
.smm-promo-vs {
  font-size: 0.82rem;
  font-weight: 900;
  color: #facc15;
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(250, 204, 21, 0.14);
  border: 1px solid rgba(250, 204, 21, 0.35);
}
.smm-promo-figures {
  display: grid;
  gap: 8px;
  text-align: right;
  margin-bottom: 14px;
}
.smm-promo-fig {
  padding: 9px 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.035);
  border: 1px solid rgba(255, 255, 255, 0.09);
  font-size: 0.82rem;
  line-height: 1.45;
}
.smm-promo-fig strong {
  color: #fde047;
}
.smm-promo-actions {
  display: flex;
  gap: 10px;
  justify-content: center;
}
.smm-promo-btn {
  flex: 1;
  padding: 10px 14px;
  border-radius: 12px;
  font-size: 0.88rem;
  font-weight: 800;
  cursor: pointer;
  border: none;
}
.smm-promo-btn.primary {
  background: linear-gradient(135deg, #22c55e, #16a34a);
  color: #051109;
}
.smm-promo-btn.secondary {
  background: rgba(255, 255, 255, 0.09);
  color: #f8fafc;
  border: 1px solid rgba(255, 255, 255, 0.16);
}
`;
    document.head.appendChild(st);
  }

  function buildModal() {
    let el = document.getElementById("smmMatchPromoModal");
    if (el) return el;
    el = document.createElement("div");
    el.id = "smmMatchPromoModal";
    el.className = "smm-promo-backdrop";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.innerHTML = `
      <div class="smm-promo-card">
        <button type="button" class="smm-promo-close" id="smmPromoCloseBtn" aria-label="إغلاق">×</button>
        <div class="smm-promo-kicker">👑 تذكير بلقاء قمة • البطولة المغربية الدرجة 10</div>
        <h3 class="smm-promo-title">موعد مرتقب لا يُفوَّت</h3>
        <div class="smm-promo-time">الثلاثاء، 1 ديسمبر • 16:30 • الجولة 2 • لعبوا بلا تهراس 😉😎</div>

        <div class="smm-promo-matchup">
          <div class="smm-promo-team">
            <img src="logos/ac-ifriquia-04.webp" alt="AC Ifriquia 04" onerror="this.src='icons/logo.jpg'">
            <div class="smm-promo-tname">AC Ifriquia 04</div>
          </div>
          <div class="smm-promo-vs">ضد</div>
          <div class="smm-promo-team">
            <img src="icons/logo.jpg" alt="نادي الرعب" onerror="this.style.display='none'">
            <div class="smm-promo-tname">نادي الرعب</div>
          </div>
        </div>

        <div class="smm-promo-figures">
          <div class="smm-promo-fig">
            <strong>AC Ifriquia 04:</strong> المدرب واللاعب والفريق التقني هو <strong>السيد كاريمي</strong>.
          </div>
          <div class="smm-promo-fig">
            <strong>نادي الرعب:</strong> القائد والراعي والأب الروحي هو <strong>السيد ناصر</strong>.
          </div>
        </div>

        <div class="smm-promo-actions">
          <button type="button" class="smm-promo-btn primary" id="smmPromoGoBtn">الذهاب إلى التحليل</button>
          <button type="button" class="smm-promo-btn secondary" id="smmPromoLaterBtn">حسناً</button>
        </div>
      </div>
    `;
    document.body.appendChild(el);

    const closeModal = () => {
      el.classList.remove("open");
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = null;
      }
    };

    el.addEventListener("click", (ev) => {
      if (ev.target === el) closeModal();
    });
    document.getElementById("smmPromoCloseBtn").onclick = closeModal;
    document.getElementById("smmPromoLaterBtn").onclick = closeModal;
    document.getElementById("smmPromoGoBtn").onclick = () => {
      closeModal();
      location.hash = "#/analyze";
    };

    return el;
  }

  function showPromo() {
    ensureStyles();
    const modal = buildModal();
    modal.classList.add("open");
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      modal.classList.remove("open");
    }, AUTO_HIDE_MS);
  }

  function startSchedule() {
    setTimeout(() => {
      showPromo();
      setInterval(showPromo, SHOW_EVERY_MS);
    }, FIRST_DELAY_MS);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startSchedule);
  } else {
    startSchedule();
  }
})();
