function formatPct(num) {
  return Math.round((Number(num) || 0) * 100) + "%";
}

function renderPredictionCard({ samplePred, feedSource, canAccess }) {
  const p = samplePred.probabilities;
  return `
    <section class="bf-card">
      <div class="bf-card-head">
        <span class="bf-tag">محرك التنبؤ والتعلّم المستمر</span>
        <span class="bf-muted">المصدر: ${feedSource}</span>
      </div>
      <div>
        <h2 class="bf-card-title">تحليل النتائج التاريخية والحديثة والمستقبلية</h2>
        <p class="bf-muted">النتيجة المرجحة حالياً: <strong>${samplePred.outcome}</strong></p>
      </div>
      <div class="bf-stats-row">
        <div class="bf-stat-box">
          <div class="bf-stat-val">${formatPct(p.home)}</div>
          <div class="bf-stat-lbl">صاحب الأرض</div>
        </div>
        <div class="bf-stat-box">
          <div class="bf-stat-val">${formatPct(p.draw)}</div>
          <div class="bf-stat-lbl">تعادل</div>
        </div>
        <div class="bf-stat-box">
          <div class="bf-stat-val">${formatPct(p.away)}</div>
          <div class="bf-stat-lbl">الضيف</div>
        </div>
      </div>
      <div class="bf-actions">
        <button type="button" class="bf-btn primary" id="runPredictionBtn">
          ${canAccess ? "تشغيل تحليل مباراة" : "الحد المجاني مكتمل — عرض الخطط"}
        </button>
      </div>
    </section>
  `;
}

module.exports = {
  formatPct,
  renderPredictionCard
};
