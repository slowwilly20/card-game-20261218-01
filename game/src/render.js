// Nine Lanterns — rendering. One function paints the whole table from duel
// state: rival strip with its open hand, three lanes with live power totals,
// your hand, the damage forecast, and the duel log. Title, victory and
// defeat are overlays on the same table, so screenshots show one game.

import { ELEMENTS, LANES } from "./cards.js";
import { MAX_ROUNDS, forecastDamage, lanePower } from "./engine.js";

export function cardHtml(card, size, extra = "") {
  const element = ELEMENTS[card.element];
  return `<article class="card ${size} el-${card.element} ${extra}" data-card-id="${card.id}"
      style="--el:${element.color};--deep:${element.deep}" title="${card.name} — ${card.text}">
    <header><span class="cost" aria-label="cost ${card.cost}">${card.cost}</span>
      <span class="card-name">${card.name}</span></header>
    <div class="card-art"><span class="glyph">${element.glyph}</span>
      <span class="art-ring"></span><span class="art-ring r2"></span></div>
    <div class="card-meta"><span class="element-name">${element.name}</span>
      <span class="power" aria-label="power ${card.power}">${card.power}</span></div>
    ${size === "hand" ? `<p class="card-text">${card.text}</p>` : ""}
  </article>`;
}

function playerStrip(duel, side, label) {
  const player = duel.players[side];
  const hearts = "♥".repeat(Math.max(0, Math.min(10, Math.ceil(player.life / 2))));
  return `<div class="player-strip ${side}">
    <div class="avatar">${side === "you" ? "YOU" : "RIVAL"}</div>
    <div class="player-facts">
      <strong>${label}</strong>
      <span class="life">♥ ${player.life} life</span>
      <span class="hearts">${hearts}</span>
      <span class="ember">◆ ${player.ember} ember</span>
      <span class="deck">▦ ${player.deck.length} in deck</span>
      <span class="lantern-score">✦ ${duel.lanterns[side]} lanterns won</span>
    </div>
  </div>`;
}

function laneHtml(duel, laneIndex, selectedCard) {
  const lane = duel.lanes[laneIndex];
  const yours = lanePower(duel, laneIndex, "you");
  const rivals = lanePower(duel, laneIndex, "rival");
  const verdict = yours === rivals ? "tied" : yours > rivals ? "you lead" : "rival leads";
  const playable = selectedCard && duel.phase === "play" && lane.you.length < 3
    && duel.players.you.ember >= selectedCard.cost;
  const slots = (side) => {
    const cards = lane[side].map((card) => cardHtml(card, "board")).join("");
    const empty = Array.from({ length: 3 - lane[side].length },
      () => `<div class="slot-empty"></div>`).join("");
    return cards + empty;
  };
  return `<section class="lane ${playable ? "playable" : ""}" data-lane="${laneIndex}">
    <header class="lane-head">
      <div><h2>${LANES[laneIndex].name}</h2><p>${LANES[laneIndex].hint}</p></div>
      <div class="lane-totals"><span class="total rival-total">${rivals}</span>
        <span class="vs">vs</span><span class="total your-total">${yours}</span></div>
    </header>
    <div class="lane-side rival-side">${slots("rival")}</div>
    <div class="lane-divider"><span>${verdict}</span>
      ${lane.hexedBy ? `<em>hexed by ${lane.hexedBy}</em>` : ""}
      ${lane.guardedBy ? `<em>guarded by ${lane.guardedBy}</em>` : ""}</div>
    <div class="lane-side your-side" data-play-lane="${laneIndex}">${slots("you")}</div>
  </section>`;
}

function overlayHtml(duel) {
  if (duel.phase === "title") {
    return `<div class="overlay title-overlay">
      <div class="title-card">
        <p class="kicker">A DUEL OF OPEN HANDS · 3 LANES · 8 ROUNDS</p>
        <h1>NINE<br>LANTERNS</h1>
        <p class="tagline">Both hands lie open under the lanterns. Read the rival,
          counter the lane, and put their lights out.</p>
        <div class="rules-grid">
          <div><strong>Play</strong><span>Click a card, then a lane. Keys 1–7 + Q/W/E work too.</span></div>
          <div><strong>Elements</strong><span>▲ Ember burns ◆ Gale · ◆ Gale scatters ● Tide · ● Tide douses ▲ Ember. Majority element in a lane: +3.</span></div>
          <div><strong>Synergy</strong><span>Two cards sharing an element in one lane: +2. Harbor favors Tide, Volcano favors Ember: +1 each.</span></div>
          <div><strong>Win</strong><span>Each round, losing a lane costs life. Rival at 0 — or ahead after round 8 — wins.</span></div>
        </div>
        <button class="big-button" data-action="start">Light the lanterns — play</button>
        <p class="tiny">Discard once per round for +1 ember (select a card, press D). Enter ends your turn.</p>
      </div>
    </div>`;
  }
  if (duel.phase === "over") {
    const won = duel.winner === "you";
    return `<div class="overlay end-overlay ${won ? "won" : "lost"}">
      <div class="title-card end-card">
        <p class="kicker">${won ? "THE RIVAL'S LIGHTS GO DARK" : "YOUR LIGHTS GO DARK"}</p>
        <h1>${won ? "VICTORY" : "DEFEAT"}</h1>
        <p class="tagline">Final life — You ♥ ${duel.players.you.life} · Rival ♥ ${duel.players.rival.life}
          &nbsp;|&nbsp; Lanterns won — You ${duel.lanterns.you} · Rival ${duel.lanterns.rival}</p>
        <p class="tagline">${won
          ? "Nine lanterns still burn on your side of the river."
          : "The ferryman rows the last lantern home. Shuffle up and counter better."}</p>
        <button class="big-button" data-action="restart">Play again</button>
      </div>
    </div>`;
  }
  return "";
}

export function renderDuel(root, duel, ui) {
  const forecast = forecastDamage(duel);
  const selected = duel.players.you.hand.find((card) => card.id === ui.selectedId) || null;
  const rivalHand = duel.players.rival.hand.map((card) => cardHtml(card, "mini")).join("");
  const yourHand = duel.players.you.hand.map((card, index) => {
    const classes = [
      card.id === ui.selectedId ? "selected" : "",
      duel.players.you.ember < card.cost ? "unaffordable" : "",
    ].join(" ");
    return `<div class="hand-slot" data-hand-index="${index}">${cardHtml(card, "hand", classes)}
      <span class="key-hint">${index + 1}</span></div>`;
  }).join("");
  const logLines = duel.log.slice(-5).map((line) => `<li>${line}</li>`).join("");
  const phaseText = duel.phase === "play" ? "Your move — pick a card, then a lane"
    : duel.phase === "rival" ? "The rival is thinking…"
    : duel.phase === "resolve" ? "Lanterns flare — lanes resolve!"
    : duel.phase === "over" ? "Duel over" : "Welcome";

  root.innerHTML = `
  <div class="table">
    <header class="topbar">
      <div class="brand"><span class="brand-lantern">✦</span>
        <div><strong>NINE LANTERNS</strong><span>duel of open hands</span></div></div>
      <div class="round-pill">ROUND ${duel.round} / ${MAX_ROUNDS}</div>
      <div class="forecast" title="Damage if the round resolved now">
        Forecast&nbsp; <b class="bad">You −${forecast.you}</b> · <b class="good">Rival −${forecast.rival}</b>
      </div>
      <div class="top-actions">
        <button data-action="help">How to play</button>
        <button data-action="sound">${ui.sound ? "Sound on" : "Sound off"}</button>
        <button data-action="restart">Restart</button>
      </div>
    </header>

    <section class="rival-zone">
      ${playerStrip(duel, "rival", "The Lantern Rival")}
      <div class="rival-hand" aria-label="Rival hand, revealed">${rivalHand}</div>
    </section>

    <main class="lanes">${[0, 1, 2].map((i) => laneHtml(duel, i, selected)).join("")}</main>

    <section class="your-zone">
      <div class="your-left">
        ${playerStrip(duel, "you", "You, Keeper of Lanterns")}
        <p class="phase">${phaseText}</p>
        <button class="end-turn" data-action="end-turn" ${duel.phase !== "play" ? "disabled" : ""}>
          End turn ⏎</button>
        <p class="tiny">Select a card, click your side of a lane (or Q/W/E).
          D discards for +1 ember${duel.discardedThisRound ? " (used)" : ""}.</p>
      </div>
      <div class="your-hand">${yourHand || '<p class="empty-hand">Hand empty — end the turn.</p>'}</div>
      <aside class="log"><h3>Duel log</h3><ul>${logLines}</ul></aside>
    </section>
    ${overlayHtml(duel)}
  </div>`;
}
