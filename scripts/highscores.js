import { getScores } from "./storage.js";

const listElement = document.getElementById("highscore-list");
const emptyElement = document.getElementById("highscore-empty");

function renderHighscores() {
  const topScores = getScores().slice(0, 3);
  listElement.innerHTML = "";

  if (topScores.length === 0) {
    emptyElement.hidden = false;
    return;
  }

  emptyElement.hidden = true;
  topScores.forEach((score) => {
    const item = document.createElement("li");
    item.textContent = `${score} pts`;
    listElement.appendChild(item);
  });
}

renderHighscores();
