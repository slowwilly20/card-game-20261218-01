// Nine Lanterns — rules engine. Pure state transitions, no DOM: the same
// functions drive the browser game, the AI rival, and the headless tests.
//
// A duel lasts at most 8 rounds across 3 lanes. Both hands are open — the
// lanterns reveal them — so every placement is a readable, counterable
// decision. Cards stay in their lane; each round, every lane compares
// power and the loser takes damage. Reduce the rival to 0 life, or lead
// on life (then lanterns won) after round 8.

import { ELEMENTS, LANES, buildDeck } from "./cards.js";

export const MAX_ROUNDS = 8;
export const START_LIFE = 20;
export const MAX_PER_LANE = 3;

export function createDuel(random) {
  const duel = {
    round: 1,
    phase: "title", // title | play | rival | resolve | over
    winner: null,
    log: ["The nine lanterns are lit. Both hands lie open."],
    players: {
      you: freshPlayer(buildDeck(random)),
      rival: freshPlayer(buildDeck(random)),
    },
    lanes: LANES.map(() => ({ you: [], rival: [], hexedBy: null, guardedBy: null })),
    lanterns: { you: 0, rival: 0 },
    discardedThisRound: false,
    lastResolution: null,
  };
  for (const side of ["you", "rival"]) {
    drawCards(duel, side, 5);
    duel.players[side].ember = emberForRound(1);
  }
  return duel;
}

function freshPlayer(deck) {
  return { life: START_LIFE, ember: 0, hand: [], deck };
}

export function emberForRound(round) {
  return Math.min(2 + round, 7);
}

export function drawCards(duel, side, count) {
  const player = duel.players[side];
  for (let i = 0; i < count && player.deck.length && player.hand.length < 7; i++) {
    player.hand.push(player.deck.pop());
  }
}

export function otherSide(side) {
  return side === "you" ? "rival" : "you";
}

/** Majority element of a lane side, or null on a tie / empty lane. */
export function laneMajorityElement(cards) {
  const counts = {};
  for (const card of cards) counts[card.element] = (counts[card.element] || 0) + 1;
  let best = null;
  for (const [element, count] of Object.entries(counts)) {
    if (!best || count > counts[best]) best = element;
    else if (count === counts[best]) best = null;
  }
  return best;
}

/**
 * Effective power of one side of a lane: raw power, +1 for favored-element
 * cards in Harbor/Volcano, +2 synergy for a pair (or more) sharing an
 * element, +3 when your majority element beats the rival's majority,
 * −2 while hexed. The render shows this number; the forecast uses it too.
 */
export function lanePower(duel, laneIndex, side) {
  const lane = duel.lanes[laneIndex];
  const cards = lane[side];
  if (!cards.length) return 0;
  let total = 0;
  for (const card of cards) {
    total += card.power;
    if (LANES[laneIndex].favored === card.element) total += 1;
  }
  const counts = {};
  for (const card of cards) counts[card.element] = (counts[card.element] || 0) + 1;
  if (Object.values(counts).some((count) => count >= 2)) total += 2;
  const mine = laneMajorityElement(cards);
  const theirs = laneMajorityElement(lane[otherSide(side)]);
  if (mine && theirs && ELEMENTS[mine].beats === theirs) total += 3;
  if (lane.hexedBy === otherSide(side)) total = Math.max(0, total - 2);
  return total;
}

/** Damage each side would take if the round resolved right now. */
export function forecastDamage(duel) {
  const damage = { you: 0, rival: 0 };
  duel.lanes.forEach((lane, laneIndex) => {
    const yours = lanePower(duel, laneIndex, "you");
    const rivals = lanePower(duel, laneIndex, "rival");
    if (yours === rivals) return;
    const loser = yours > rivals ? "rival" : "you";
    let dealt = Math.min(6, Math.ceil(Math.abs(yours - rivals) / 2));
    if (lane.guardedBy === loser) dealt = Math.max(0, dealt - 2);
    damage[loser] += dealt;
  });
  return damage;
}

export function canPlay(duel, side, card, laneIndex) {
  return duel.players[side].ember >= card.cost
    && duel.lanes[laneIndex][side].length < MAX_PER_LANE;
}

/** Play a card from hand into a lane; fires its ability. Returns log lines. */
export function playCard(duel, side, cardId, laneIndex) {
  const player = duel.players[side];
  const index = player.hand.findIndex((card) => card.id === cardId);
  if (index === -1) return [];
  const card = player.hand[index];
  if (!canPlay(duel, side, card, laneIndex)) return [];
  player.hand.splice(index, 1);
  player.ember -= card.cost;
  duel.lanes[laneIndex][side].push(card);
  const who = side === "you" ? "You play" : "Rival plays";
  const lines = [`${who} ${card.name} (${card.power}) in ${LANES[laneIndex].name}.`];
  const rival = duel.players[otherSide(side)];
  if (card.ability === "spark") { rival.life -= 1; lines.push("Spark singes the rival for 1."); }
  if (card.ability === "mend") { player.life = Math.min(START_LIFE, player.life + 2); lines.push("Mend restores 2 life."); }
  if (card.ability === "draw") { drawCards(duel, side, 1); lines.push("A fresh card is drawn."); }
  if (card.ability === "surge") { player.ember += 1; lines.push("Surge: +1 ember."); }
  if (card.ability === "guard") { duel.lanes[laneIndex].guardedBy = side; lines.push(`${LANES[laneIndex].name} is guarded.`); }
  if (card.ability === "hex") { duel.lanes[laneIndex].hexedBy = side; lines.push(`Hex dims the rival in ${LANES[laneIndex].name}.`); }
  duel.log.push(...lines);
  checkForWinner(duel);
  return lines;
}

/** Once per round, discard a card from your hand to gain 1 ember. */
export function discardForEmber(duel, cardId) {
  if (duel.discardedThisRound) return false;
  const hand = duel.players.you.hand;
  const index = hand.findIndex((card) => card.id === cardId);
  if (index === -1) return false;
  const [card] = hand.splice(index, 1);
  duel.players.you.ember += 1;
  duel.discardedThisRound = true;
  duel.log.push(`You feed ${card.name} to the lantern: +1 ember.`);
  return true;
}

/**
 * The rival AI: greedy over every affordable placement, scoring the swing
 * in forecast damage plus lane control, with a small bonus for synergy and
 * elemental advantage. It reads your open hand the same way you read its.
 */
export function chooseRivalMove(duel) {
  let best = null;
  for (const card of duel.players.rival.hand) {
    for (let laneIndex = 0; laneIndex < 3; laneIndex++) {
      if (!canPlay(duel, "rival", card, laneIndex)) continue;
      const before = forecastDamage(duel);
      const snapshot = snapshotDuel(duel);
      playCard(duel, "rival", card.id, laneIndex);
      const after = forecastDamage(duel);
      let score = (after.you - before.you) * 3 - (after.rival - before.rival) * 3;
      score += lanePower(duel, laneIndex, "rival") - lanePower(duel, laneIndex, "you") > 0 ? 2 : 0;
      score += card.power * 0.1 - card.cost * 0.15;
      restoreDuel(duel, snapshot);
      if (!best || score > best.score) best = { cardId: card.id, laneIndex, score };
    }
  }
  return best && best.score > -1 ? best : null;
}

function snapshotDuel(duel) {
  return JSON.stringify(duel);
}

function restoreDuel(duel, snapshot) {
  const parsed = JSON.parse(snapshot);
  for (const key of Object.keys(duel)) delete duel[key];
  Object.assign(duel, parsed);
}

/** Resolve all three lanes, apply damage, advance or end the duel. */
export function resolveRound(duel) {
  const results = [];
  duel.lanes.forEach((lane, laneIndex) => {
    const yours = lanePower(duel, laneIndex, "you");
    const rivals = lanePower(duel, laneIndex, "rival");
    let winner = null;
    let dealt = 0;
    if (yours !== rivals) {
      winner = yours > rivals ? "you" : "rival";
      const loser = otherSide(winner);
      dealt = Math.min(6, Math.ceil(Math.abs(yours - rivals) / 2));
      if (lane.guardedBy === loser) dealt = Math.max(0, dealt - 2);
      duel.players[loser].life -= dealt;
      duel.lanterns[winner] += 1;
      if (LANES[laneIndex].id === "market") drawCards(duel, winner, 1);
    }
    results.push({ laneIndex, yours, rivals, winner, dealt });
    lane.hexedBy = null;
    lane.guardedBy = null;
  });
  duel.lastResolution = results;
  const summary = results.map((r) =>
    `${LANES[r.laneIndex].name} ${r.yours}–${r.rivals}` +
    (r.winner ? `, ${r.winner === "you" ? "rival" : "you"} −${r.dealt} life` : ", tied")).join(" · ");
  duel.log.push(`Round ${duel.round}: ${summary}.`);
  if (checkForWinner(duel)) return results;
  if (duel.round >= MAX_ROUNDS) {
    const { you, rival } = duel.players;
    duel.winner = you.life !== rival.life
      ? (you.life > rival.life ? "you" : "rival")
      : (duel.lanterns.you >= duel.lanterns.rival ? "you" : "rival");
    duel.phase = "over";
    duel.log.push("The eighth lantern gutters out. The duel is decided.");
    return results;
  }
  duel.round += 1;
  duel.discardedThisRound = false;
  for (const side of ["you", "rival"]) {
    duel.players[side].ember = emberForRound(duel.round);
    drawCards(duel, side, 1);
  }
  duel.phase = "play";
  return results;
}

export function checkForWinner(duel) {
  const { you, rival } = duel.players;
  if (rival.life <= 0 && you.life > 0) duel.winner = "you";
  else if (you.life <= 0 && rival.life > 0) duel.winner = "rival";
  else if (you.life <= 0 && rival.life <= 0) duel.winner = you.life >= rival.life ? "you" : "rival";
  if (duel.winner) {
    duel.phase = "over";
    duel.log.push(duel.winner === "you" ? "The rival's lanterns go dark. You win." : "Your lanterns go dark. The rival wins.");
    return true;
  }
  return false;
}
