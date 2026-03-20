const SCORES_KEY = "blockdrop_scores";

export function getScores() {
  const raw = localStorage.getItem(SCORES_KEY);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .map((value) => Number(value))
      .filter((value) => Number.isFinite(value) && value >= 0)
      .sort((a, b) => b - a);
  } catch (_error) {
    return [];
  }
}

export function saveScore(score) {
  const normalizedScore = Number(score);
  if (!Number.isFinite(normalizedScore) || normalizedScore < 0) {
    return;
  }

  const scores = getScores();
  scores.push(normalizedScore);
  scores.sort((a, b) => b - a);
  localStorage.setItem(SCORES_KEY, JSON.stringify(scores));
}
