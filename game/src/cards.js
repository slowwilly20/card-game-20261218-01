// Nine Lanterns — the card pool. Four elements in a readable cycle:
// Ember burns Gale, Gale scatters Tide, Tide douses Ember; Stone beats none
// and loses to none, but carries the biggest bodies. Every card has a cost
// in ember, a power for its lane, and one small ability that fires on play.

export const ELEMENTS = {
  ember: { name: "Ember", glyph: "▲", beats: "gale", color: "#ff7a3c", deep: "#7a1e05" },
  gale:  { name: "Gale",  glyph: "◆", beats: "tide", color: "#39d0a5", deep: "#064e3b" },
  tide:  { name: "Tide",  glyph: "●", beats: "ember", color: "#3aa0ff", deep: "#0b2a5b" },
  stone: { name: "Stone", glyph: "■", beats: null,   color: "#c9a86a", deep: "#4a3517" },
};

export const LANES = [
  { id: "harbor", name: "Harbor Lane", hint: "Tide cards here gain +1 power", favored: "tide" },
  { id: "market", name: "Market Lane", hint: "The winner draws a card", favored: null },
  { id: "volcano", name: "Volcano Lane", hint: "Ember cards here gain +1 power", favored: "ember" },
];

// ability: spark = 1 damage to the rival, mend = heal 2, draw = draw a card,
// surge = +1 ember now, guard = your lane takes 2 less damage this round,
// hex = rival's cards in this lane lose 2 power this round.
export const CARD_POOL = [
  { name: "Cinder Sprite", element: "ember", cost: 1, power: 2, ability: "spark", text: "Spark: deal 1 to the rival." },
  { name: "Lantern Keeper", element: "ember", cost: 2, power: 3, ability: "surge", text: "Surge: gain 1 ember." },
  { name: "Coal Dancer", element: "ember", cost: 2, power: 4, ability: null, text: "She dances where the coals are hottest." },
  { name: "Kiln Brute", element: "ember", cost: 4, power: 7, ability: null, text: "The kiln door opens. Something walks out." },
  { name: "Ash Phoenix", element: "ember", cost: 5, power: 8, ability: "spark", text: "Spark: deal 1 to the rival." },
  { name: "Ember Cartographer", element: "ember", cost: 3, power: 4, ability: "draw", text: "Draw a card." },
  { name: "Kite Runner", element: "gale", cost: 1, power: 2, ability: "draw", text: "Draw a card." },
  { name: "Monsoon Piper", element: "gale", cost: 2, power: 3, ability: "hex", text: "Hex: rival cards here −2 power this round." },
  { name: "Rooftop Acrobat", element: "gale", cost: 3, power: 5, ability: null, text: "Never touches the ground twice." },
  { name: "Cyclone Auntie", element: "gale", cost: 4, power: 6, ability: "hex", text: "Hex: rival cards here −2 power this round." },
  { name: "Zephyr Courier", element: "gale", cost: 2, power: 3, ability: "surge", text: "Surge: gain 1 ember." },
  { name: "Storm Herald", element: "gale", cost: 5, power: 9, ability: null, text: "The banners turn before she arrives." },
  { name: "Tidepool Oracle", element: "tide", cost: 1, power: 2, ability: "draw", text: "Draw a card." },
  { name: "Harbor Mender", element: "tide", cost: 2, power: 3, ability: "mend", text: "Mend: heal 2 life." },
  { name: "Reef Sentinel", element: "tide", cost: 3, power: 5, ability: "guard", text: "Guard: this lane deals you 2 less." },
  { name: "River Cartel", element: "tide", cost: 3, power: 5, ability: null, text: "Every toll on the river, collected twice." },
  { name: "Deepwater Leviathan", element: "tide", cost: 6, power: 10, ability: null, text: "The harbor bells ring themselves." },
  { name: "Moonlit Ferryman", element: "tide", cost: 2, power: 4, ability: null, text: "He rows the last lantern home." },
  { name: "Quarry Pup", element: "stone", cost: 1, power: 3, ability: null, text: "Loyal. Mostly rock." },
  { name: "Gate Warden", element: "stone", cost: 2, power: 4, ability: "guard", text: "Guard: this lane deals you 2 less." },
  { name: "Old Bridge Troll", element: "stone", cost: 3, power: 6, ability: null, text: "The toll is one story, told well." },
  { name: "Temple Golem", element: "stone", cost: 5, power: 9, ability: "guard", text: "Guard: this lane deals you 2 less." },
  { name: "Granite Matriarch", element: "stone", cost: 4, power: 7, ability: "mend", text: "Mend: heal 2 life." },
  { name: "Sleeping Mountain", element: "stone", cost: 6, power: 11, ability: null, text: "Please do not wake the mountain." },
];

let nextCardId = 1;

/** Build one shuffled 24-card deck (the full pool, one copy each). */
export function buildDeck(random) {
  const deck = CARD_POOL.map((card) => ({ ...card, id: nextCardId++ }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/** Deterministic random source so screenshot states and tests repeat. */
export function seededRandom(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
