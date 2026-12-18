// Nine Lanterns — browser shell: input (mouse + keyboard), the rival's
// animated turn, tiny WebAudio chimes, and deterministic screenshot states
// (?shot=battle|title|victory|defeat) that render real mid-duel positions.

import { seededRandom } from "./cards.js";
import {
  chooseRivalMove, createDuel, discardForEmber, playCard, resolveRound,
} from "./engine.js";
import { renderDuel } from "./render.js";

const root = document.getElementById("game");
const ui = { selectedId: null, sound: true };
let duel = createDuel(Math.random);
let busy = false;

function paint() {
  renderDuel(root, duel, ui);
}

function chime(frequency, duration = 0.12) {
  if (!ui.sound) return;
  try {
    const context = chime.context || (chime.context = new AudioContext());
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = frequency;
    oscillator.type = "sine";
    gain.gain.setValueAtTime(0.08, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
  } catch { /* sound is decoration; never break the duel */ }
}

function startDuel() {
  duel = createDuel(Math.random);
  duel.phase = "play";
  ui.selectedId = null;
  busy = false;
  paint();
  chime(660, 0.2);
}

function tryPlaySelected(laneIndex) {
  if (duel.phase !== "play" || busy || ui.selectedId === null) return;
  const played = playCard(duel, "you", ui.selectedId, laneIndex);
  if (played.length) {
    ui.selectedId = null;
    chime(520);
    paint();
  } else {
    chime(180, 0.08);
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function endTurn() {
  if (duel.phase !== "play" || busy) return;
  busy = true;
  ui.selectedId = null;
  duel.phase = "rival";
  paint();
  await sleep(650);
  // The rival plays one card at a time so its reasoning is readable.
  for (let guard = 0; guard < 6; guard++) {
    const move = chooseRivalMove(duel);
    if (!move) break;
    playCard(duel, "rival", move.cardId, move.laneIndex);
    chime(340);
    paint();
    if (duel.phase === "over") { busy = false; return; }
    await sleep(750);
  }
  duel.phase = "resolve";
  paint();
  chime(880, 0.25);
  await sleep(900);
  resolveRound(duel);
  busy = false;
  paint();
}

root.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (button) {
    const action = button.dataset.action;
    if (action === "start" || action === "restart") startDuel();
    if (action === "end-turn") endTurn();
    if (action === "sound") { ui.sound = !ui.sound; paint(); }
    if (action === "help") { duel.phase = duel.phase === "over" ? "over" : "title"; paint(); }
    return;
  }
  const handCard = event.target.closest(".your-hand .card");
  if (handCard) {
    const id = Number(handCard.dataset.cardId);
    ui.selectedId = ui.selectedId === id ? null : id;
    chime(440, 0.06);
    paint();
    return;
  }
  const laneSide = event.target.closest("[data-play-lane]");
  if (laneSide) tryPlaySelected(Number(laneSide.dataset.playLane));
});

document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key >= "1" && key <= "7") {
    const card = duel.players.you.hand[Number(key) - 1];
    if (card) { ui.selectedId = card.id; paint(); }
  } else if (key === "q") tryPlaySelected(0);
  else if (key === "w") tryPlaySelected(1);
  else if (key === "e") tryPlaySelected(2);
  else if (key === "enter") {
    if (duel.phase === "title" || duel.phase === "over") startDuel();
    else endTurn();
  } else if (key === "d" && ui.selectedId !== null && duel.phase === "play") {
    if (discardForEmber(duel, ui.selectedId)) { ui.selectedId = null; chime(300); paint(); }
  } else if (key === "r") startDuel();
});

// ---- deterministic screenshot states (real positions, seeded decks) ----

function takeNamedCard(side, name) {
  const player = duel.players[side];
  for (const pile of [player.hand, player.deck]) {
    const index = pile.findIndex((card) => card.name === name);
    if (index !== -1) return pile.splice(index, 1)[0];
  }
  throw new Error(`card not found: ${name}`);
}

function stageMidDuel() {
  duel = createDuel(seededRandom(20261218));
  duel.phase = "play";
  duel.round = 4;
  duel.players.you.life = 14;
  duel.players.rival.life = 11;
  duel.players.you.ember = 3;
  duel.players.rival.ember = 2;
  duel.lanterns = { you: 5, rival: 4 };
  const place = (side, lane, name) => duel.lanes[lane][side].push(takeNamedCard(side, name));
  place("you", 0, "Moonlit Ferryman");
  place("you", 0, "Tidepool Oracle");
  place("rival", 0, "River Cartel");
  place("you", 1, "Old Bridge Troll");
  place("you", 1, "Cinder Sprite");
  place("rival", 1, "Kiln Brute");
  place("rival", 1, "Lantern Keeper");
  place("you", 2, "Ember Cartographer");
  place("you", 2, "Rooftop Acrobat");
  place("rival", 2, "Cyclone Auntie");
  place("rival", 2, "Zephyr Courier");
  duel.players.you.hand = ["Ash Phoenix", "Kite Runner", "Reef Sentinel", "Quarry Pup", "Monsoon Piper"]
    .map((name) => takeNamedCard("you", name));
  duel.players.rival.hand = ["Storm Herald", "Harbor Mender", "Coal Dancer", "Gate Warden"]
    .map((name) => takeNamedCard("rival", name));
  duel.log = [
    "Round 3: Harbor Lane 10–6, rival −2 life · Market Lane 8–12, you −2 life · Volcano Lane 10–11, you −1 life.",
    "Rival plays Zephyr Courier (3) in Volcano Lane.",
    "Both hands are open. Your move, Keeper.",
  ];
  ui.selectedId = duel.players.you.hand[1].id; // Kite Runner, affordable
}

const shot = new URLSearchParams(location.search).get("shot");
if (shot) document.body.classList.add("shot");
if (shot === "battle" || shot === "title" || shot === "victory" || shot === "defeat") {
  stageMidDuel();
  if (shot === "title") duel.phase = "title";
  if (shot === "victory") {
    duel.phase = "over"; duel.winner = "you";
    duel.players.you.life = 9; duel.players.rival.life = 0;
    duel.lanterns = { you: 11, rival: 7 };
  }
  if (shot === "defeat") {
    duel.phase = "over"; duel.winner = "rival";
    duel.players.you.life = 0; duel.players.rival.life = 6;
    duel.lanterns = { you: 6, rival: 12 };
  }
}
paint();
