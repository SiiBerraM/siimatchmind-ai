function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function createPredictor(initialWeights = {}) {
  const weights = {
    historicalWeight: initialWeights.historicalWeight ?? 0.45,
    recentFormWeight: initialWeights.recentFormWeight ?? 0.35,
    futureContextWeight: initialWeights.futureContextWeight ?? 0.20,
    learningRate: initialWeights.learningRate ?? 0.05
  };

  function predictMatch(homeStats = {}, awayStats = {}) {
    const hHist = clamp(Number(homeStats.historicalScore ?? 0.5), 0, 1);
    const aHist = clamp(Number(awayStats.historicalScore ?? 0.5), 0, 1);
    const hForm = clamp(Number(homeStats.recentForm ?? 0.5), 0, 1);
    const aForm = clamp(Number(awayStats.recentForm ?? 0.5), 0, 1);
    const hFut = clamp(Number(homeStats.futureMomentum ?? 0.5), 0, 1);
    const aFut = clamp(Number(awayStats.futureMomentum ?? 0.5), 0, 1);

    const homePower =
      hHist * weights.historicalWeight +
      hForm * weights.recentFormWeight +
      hFut * weights.futureContextWeight +
      0.04;

    const awayPower =
      aHist * weights.historicalWeight +
      aForm * weights.recentFormWeight +
      aFut * weights.futureContextWeight;

    const diff = homePower - awayPower;
    const drawProb = clamp(0.28 - Math.abs(diff) * 0.45, 0.10, 0.34);
    const homeWin = clamp((1 - drawProb) * (0.5 + diff * 1.15), 0.08, 0.85);
    const awayWin = clamp(1 - drawProb - homeWin, 0.05, 0.80);

    const total = homeWin + drawProb + awayWin;
    const probs = {
      home: Number((homeWin / total).toFixed(3)),
      draw: Number((drawProb / total).toFixed(3)),
      away: Number((awayWin / total).toFixed(3))
    };

    const outcome =
      probs.home >= probs.away && probs.home >= probs.draw
        ? "HOME_WIN"
        : probs.away >= probs.home && probs.away >= probs.draw
        ? "AWAY_WIN"
        : "DRAW";

    return {
      outcome,
      probabilities: probs,
      weights: { ...weights }
    };
  }

  function learnFromResult(prediction, actualOutcome) {
    const predictedHome = prediction.probabilities.home;
    const actualHome = actualOutcome === "HOME_WIN" ? 1 : actualOutcome === "DRAW" ? 0.5 : 0;
    const error = actualHome - predictedHome;

    weights.historicalWeight = clamp(weights.historicalWeight + error * weights.learningRate * 0.5, 0.2, 0.7);
    weights.recentFormWeight = clamp(weights.recentFormWeight + error * weights.learningRate * 0.4, 0.15, 0.6);
    const sum = weights.historicalWeight + weights.recentFormWeight + weights.futureContextWeight;
    weights.historicalWeight = Number((weights.historicalWeight / sum).toFixed(4));
    weights.recentFormWeight = Number((weights.recentFormWeight / sum).toFixed(4));
    weights.futureContextWeight = Number((1 - weights.historicalWeight - weights.recentFormWeight).toFixed(4));

    return { ...weights };
  }

  return {
    predictMatch,
    learnFromResult,
    getWeights: () => ({ ...weights })
  };
}

module.exports = {
  createPredictor
};
