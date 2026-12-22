const SAVE_KEY = "scoundrel-save-v1";
export const MAX_HEALTH = 20;
const SUIT_SYMBOLS = {
  "♣": { type: "monster", color: "black", name: "clubs" },
  "♠": { type: "monster", color: "black", name: "spades" },
  "♦": { type: "weapon", color: "red", name: "diamonds" },
  "♥": { type: "potion", color: "red", name: "hearts" }
} as const;
const RANKS: [string, number][] = [
  ["2", 2], ["3", 3], ["4", 4], ["5", 5], ["6", 6], ["7", 7], ["8", 8],
  ["9", 9], ["10", 10], ["J", 11], ["Q", 12], ["K", 13], ["A", 14]
];


type Suit = keyof typeof SUIT_SYMBOLS
export type Card = {
  id: string
  suit: Suit
  rank: string
  value: number
  type: typeof SUIT_SYMBOLS[Suit]['type']
}
export type Game = {
  health: number
  deck: Card[]
  initialDeck: Card[]
  room: Card[]
  discard: Card[]
  weapon: { card: Card, lastDefeated: number | null, monsters: Card[] } | null
  turn: number
  roomTarget: number
  resolvedThisRoom: number
  potionUsed: boolean
  avoidedLastRoom: boolean
  continuePending: boolean
  selectedCardIds: string[]
  log: { turn: number, message: string, tone: string }[]
  gameOver: {
    outcome: 'win' | 'loss'
    score: number
    defeatedBy?: Card | null
    damageTaken?: number | null
  } | null
}

function makeDeck() {
  const cards = [];
  for (const suit of Object.keys(SUIT_SYMBOLS) as Suit[]) {
    const { type } = SUIT_SYMBOLS[suit];
    const allowedRanks = type === "monster" ? RANKS : RANKS.slice(0, 9);
    for (const [rank, value] of allowedRanks) {
      cards.push({ id: `${suit}${rank}`, suit, rank, value, type });
    }
  }
  return cards;
}

function shuffle(cards: Card[]) {
  const shuffled = cards.slice();
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function createState(deck: Card[]): Game {
  const freshDeck = deck.map((card) => ({ ...card }));
  return {
    health: MAX_HEALTH,
    deck: freshDeck,
    initialDeck: freshDeck.map((card) => ({ ...card })),
    room: [],
    discard: [],
    weapon: null,
    turn: 1,
    roomTarget: 0,
    resolvedThisRoom: 0,
    potionUsed: false,
    avoidedLastRoom: false,
    continuePending: false,
    selectedCardIds: [],
    log: [],
    gameOver: null
  };
}

function isCard(card: Card) {
  return card && typeof card.id === "string" && SUIT_SYMBOLS[card.suit] &&
    Number.isInteger(card.value) && typeof card.rank === "string" &&
    card.type === SUIT_SYMBOLS[card.suit].type;
}

function isValidSave(saved: Game) {
  return saved && Number.isInteger(saved.health) && saved.health >= 0 &&
    saved.health <= MAX_HEALTH && Array.isArray(saved.deck) &&
    Array.isArray(saved.initialDeck) && Array.isArray(saved.room) &&
    Array.isArray(saved.discard) && Array.isArray(saved.log) &&
    saved.log.every(entry => entry && Number.isInteger(entry.turn) && typeof entry.message === "string" && typeof entry.tone === "string") &&
    [...saved.deck, ...saved.initialDeck, ...saved.room, ...saved.discard].every(isCard) &&
    Number.isInteger(saved.turn) && saved.turn >= 1 &&
    Number.isInteger(saved.roomTarget) && Number.isInteger(saved.resolvedThisRoom) &&
    typeof saved.potionUsed === "boolean" &&
    typeof saved.avoidedLastRoom === "boolean" &&
    typeof saved.continuePending === "boolean" &&
    Array.isArray(saved.selectedCardIds) &&
    saved.selectedCardIds.length <= 3 &&
    new Set(saved.selectedCardIds).size === saved.selectedCardIds.length &&
    saved.selectedCardIds.every((id) => typeof id === "string" && saved.room.some((card) => card.id === id)) &&
    (saved.weapon === null || (
      saved.weapon && isCard(saved.weapon.card) &&
      (saved.weapon.lastDefeated === null || Number.isInteger(saved.weapon.lastDefeated)) &&
      Array.isArray(saved.weapon.monsters) && saved.weapon.monsters.every(isCard)
    )) &&
    (saved.gameOver === null || (
      saved.gameOver && Number.isInteger(saved.gameOver.score) && ["win", "loss"].includes(saved.gameOver.outcome) &&
      (saved.gameOver.defeatedBy === undefined || saved.gameOver.defeatedBy === null ||
        (isCard(saved.gameOver.defeatedBy) && saved.gameOver.defeatedBy.type === "monster")) &&
      (saved.gameOver.damageTaken === undefined || saved.gameOver.damageTaken === null ||
        (Number.isInteger(saved.gameOver.damageTaken) && saved.gameOver.damageTaken >= 0))
    ));
}


export function loadGame() {
  let warning = ""
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (raw) {
      const saved = { continuePending: false, selectedCardIds: [], ...JSON.parse(raw) }
      if (isValidSave(saved)) return { game: saved as Game, warning }
      warning = "Saved game data was invalid, so a fresh run was started."
    }
  } catch {
    warning = "Autosave could not be read."
  }
  return { game: newGame(), warning }
}

export function saveGame(game: Game) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(game))
    return ""
  } catch {
    return "Autosave unavailable. Your progress may be lost on reload."
  }
}

export function newGame(deck = shuffle(makeDeck())) {
  const state = createState(deck)
  beginRoom(state)
  log(state, "You enter the dungeon. Four cards wait in the dark.", "note")
  return state
}

type Action = { type: 'select', id: string } | { type: 'face' | 'avoid' | 'continue' }

// Apply the original game rules to a private copy so React keeps the previous snapshot.
export function play(game: Game, action: Action) {
  const state = structuredClone(game)
  switch (action.type) {
    case 'select': toggleCardSelection(state, action.id); break
    case 'face': faceSelectedCards(state); break
    case 'avoid': avoidRoom(state); break
    case 'continue': continueToNextRoom(state); break
  }
  return state
}

function log(state: Game, message: string, tone = "") {
  state.log.unshift({ turn: state.turn, message, tone });
  state.log = state.log.slice(0, 80);
}

function beginRoom(state: Game) {
  while (state.room.length < 4 && state.deck.length > 0) {
    state.room.push(state.deck.shift()!);
  }
  if (state.room.length === 0) {
    finishGame(state, "win");
    return;
  }
  // On the final partial room, resolve every remaining card instead of waiting for a fourth.
  state.roomTarget = Math.min(3, state.room.length);
  state.resolvedThisRoom = 0;
  state.potionUsed = false;
  state.selectedCardIds = [];
}

function finishGame(state: Game, outcome: "win" | "loss", defeatedBy: Card | null = null, damageTaken: number | null = null) {
  if (state.gameOver) return;
  let score = state.health;
  if (outcome === "loss") {
    // Cards still in the room are undefeated too, so count them with the undrawn monsters.
    score = -state.deck.concat(state.room)
      .filter((card) => card.type === "monster")
      .reduce((sum, card) => sum + card.value, 0);
  }
  state.gameOver = { outcome, score, defeatedBy, damageTaken };
  log(state, outcome === "win"
    ? `Dungeon cleared. You escape with ${state.health} health.`
    : `You fall. Monsters left in the dungeon are worth ${Math.abs(score)}.`, outcome === "win" ? "good" : "bad");
}

function finishRoom(state: Game) {
  if (state.gameOver) return;
  state.continuePending = true;
}

function continueToNextRoom(state: Game) {
  if (state.gameOver || !state.continuePending) return;
  state.continuePending = false;
  state.turn += 1;
  beginRoom(state);
}

function takeDamage(state: Game, amount: number, reason: string, monster: Card) {
  state.health = Math.max(0, state.health - amount);
  log(state, `${reason} Took ${amount} damage. Health: ${state.health}/${MAX_HEALTH}.`, "bad");
  if (state.health <= 0) finishGame(state, "loss", monster, amount);
}

function resolveMonster(state: Game, card: Card) {
  if (!state.weapon) {
    takeDamage(state, card.value, `Faced ${card.suit}${card.rank} bare-handed.`, card);
    state.discard.push(card);
    return;
  }

  const { value: weaponValue } = state.weapon.card;
  const canUseWeapon = state.weapon.lastDefeated === null ||
    card.value <= state.weapon.lastDefeated;

  if (!canUseWeapon) {
    log(state, `${card.suit}${card.rank} is stronger than your weapon’s last defeated monster (${state.weapon.lastDefeated}); fought bare-handed.`, "note");
    takeDamage(state, card.value, `Faced ${card.suit}${card.rank} bare-handed.`, card);
    state.discard.push(card);
    return;
  }

  const damage = Math.max(0, card.value - weaponValue);
  if (damage === 0) {
    // Example: a ♦7 defeats a ♣5 without damage; the weapon's next target must be 5 or less.
    state.weapon.monsters.push(card);
    state.weapon.lastDefeated = card.value;
    log(state, `Defeated ${card.suit}${card.rank} with ♦${weaponValue}. Last defeated is now ${card.value}.`, "good");
    return;
  }

  takeDamage(state, damage, `Fought ${card.suit}${card.rank} with ♦${weaponValue}.`, card);
  state.discard.push(card);
}

function resolveCard(state: Game, cardId: string) {
  if (state.gameOver || state.continuePending) return;
  const index = state.room.findIndex((card) => card.id === cardId);
  if (index < 0) return;

  const [card] = state.room.splice(index, 1);
  state.selectedCardIds = state.selectedCardIds.filter((id) => id !== cardId);
  state.resolvedThisRoom += 1;
  state.avoidedLastRoom = false;

  if (card.type === "monster") {
    resolveMonster(state, card);
  } else if (card.type === "weapon") {
    if (state.weapon) {
      state.discard.push(state.weapon.card, ...state.weapon.monsters);
    }
    state.weapon = { card, lastDefeated: null, monsters: [] };
    log(state, `Equipped ♦${card.value}. Your weapon history resets.`, "good");
  } else if (!state.potionUsed) {
    state.potionUsed = true;
    const healed = Math.min(card.value, MAX_HEALTH - state.health);
    state.health += healed;
    state.discard.push(card);
    log(state, healed > 0
      ? `Drank ♥${card.value}. Restored ${healed} health (${state.health}/${MAX_HEALTH}).`
      : `Drank ♥${card.value}, but your health is already full.`, healed > 0 ? "good" : "");
  } else {
    // Example: the first potion resolved in a room heals; later potions are discarded unused.
    state.discard.push(card);
    log(state, `♥${card.value} discarded. Only one potion can be used per room.`, "note");
  }

  if (!state.gameOver && state.resolvedThisRoom >= state.roomTarget) {
    if (state.room.length === 0 && state.deck.length === 0) {
      finishGame(state, "win");
    } else {
      finishRoom(state);
    }
  }
}

function toggleCardSelection(state: Game, cardId: string) {
  if (state.gameOver || state.continuePending) return;
  const alreadySelected = state.selectedCardIds.includes(cardId);
  if (alreadySelected) {
    state.selectedCardIds = state.selectedCardIds.filter((id) => id !== cardId);
  } else if (state.selectedCardIds.length < state.roomTarget - state.resolvedThisRoom) {
    state.selectedCardIds.push(cardId);
  } else {
    return;
  }
}

function faceSelectedCards(state: Game) {
  if (state.gameOver || state.continuePending || state.selectedCardIds.length !== state.roomTarget - state.resolvedThisRoom) return;
  const selectedCards = [...state.selectedCardIds];
  state.selectedCardIds = [];
  for (const cardId of selectedCards) {
    if (state.gameOver || state.continuePending) break;
    resolveCard(state, cardId);
  }
}

function avoidRoom(state: Game) {
  if (state.gameOver || state.continuePending || state.avoidedLastRoom || state.room.length === 0) return;
  state.deck.push(...state.room);
  const avoidedCount = state.room.length;
  state.room = [];
  state.selectedCardIds = [];
  state.avoidedLastRoom = true;
  log(state, `Avoided the room. ${avoidedCount} card${avoidedCount === 1 ? "" : "s"} moved to the bottom of the dungeon.`, "note");
  finishRoom(state);
}
