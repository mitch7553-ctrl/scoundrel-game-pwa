import { Fragment, useEffect, useRef, useState } from 'react'
import { loadGame, MAX_HEALTH, newGame, play, saveGame, type Card, type Game } from './game'
import { BookOpen, Plus, RotateCcw, Heart, Sword, Layers, Archive, Forward, ScrollText, Swords, SkipForward, Skull, FlaskConical, Spade } from 'lucide-react'
import '@fontsource-variable/dm-sans'
import './App.css'
import OfflineStatus from './OfflineStatus'

function cardLabel(card: Card) {
  return `${card.id} ${card.type}, value ${card.value}`
}

function artworkForCard(card: Card) {
  if (card.suit === "♥") return `${import.meta.env.BASE_URL}assets/heart.jpg`;

  const prefix = { "♣": "club", "♠": "spade", "♦": "diamond" }[card.suit];
  const tier = card.suit === "♦"
    ? (card.value <= 4 ? 1 : card.value <= 7 ? 2 : 3)
    : (card.value <= 5 ? 1 : card.value <= 10 ? 2 : 3);
  return `${import.meta.env.BASE_URL}assets/${prefix}-${tier}.jpg`;
}


function CardFace({ card }: { card: Card }) {
  const suit = card.suit === '♦' ? 'diamond' : card.suit === '♥' ? 'heart' : 'black'
  const Symbol = card.type === 'monster' ? Skull : card.type === 'weapon' ? Sword : FlaskConical
  return <>
    <img className="card-art" src={artworkForCard(card)} alt="" draggable={false} />
    <span className={`card-corner card-corner--${suit}`} aria-hidden>
      <span>{card.rank}</span><span className="card-suit">{card.suit}</span>
    </span>
    <span className="card-type"><Symbol size={16} />{card.type}</span>
  </>
}

function roomHint(state: Game) {
  if (state.gameOver) return state.gameOver.outcome === 'win'
    ? 'The dungeon is quiet. You made it out.'
    : 'Your run is over. Start again when you’re ready.'
  if (state.continuePending) return state.avoidedLastRoom
    ? 'Room avoided. Continue to deal the next room.'
    : 'Room complete. The last card carries forward.'
  const remaining = state.roomTarget - state.resolvedThisRoom - state.selectedCardIds.length
  if (!remaining) return 'Cards will resolve in the order shown.'
  if (!state.deck.length && state.room.length < 4) return 'Final room. Face all remaining cards to clear the dungeon.'
  if (!state.selectedCardIds.length) return 'Choose 3 cards in order. The fourth carries over.'
  return `Choose ${remaining} more card${remaining === 1 ? '' : 's'}.`
}

export default function App() {
  const [initial] = useState(loadGame)
  const [game, setGame] = useState(initial.game)
  const [saveError, setSaveError] = useState('')
  const { health, weapon, room, turn, selectedCardIds, continuePending, gameOver } = game
  const warning = saveError || (game === initial.game && initial.warning)
  const needed = game.roomTarget - game.resolvedThisRoom
  const carry = continuePending && room.length === 1 ? room[0].id : '—'
  const loss = gameOver?.outcome === 'loss'
  const monster = gameOver?.defeatedBy
  const rules = useRef<HTMLDialogElement>(null)
  const defeat = useRef<HTMLDialogElement>(null)
  const fresh = useRef<HTMLButtonElement>(null)
  const firstCard = useRef<HTMLButtonElement>(null)
  const next = useRef<HTMLButtonElement>(null)
  const restart = () => setGame(newGame(game.initialDeck))

  useEffect(() => {
    setSaveError(saveGame(game))
  }, [game])

  useEffect(() => {
    if (loss) defeat.current?.showModal()
    else defeat.current?.close()
    if (continuePending) next.current?.focus()
    else if (turn > 1 && !gameOver) firstCard.current?.focus()
  }, [loss, continuePending, turn, gameOver])

  return <>
    <div className="page-shell">
      <header className="topbar">
        <a className="wordmark" href="#" aria-label="Scoundrel home">
          <Spade size={30} fill="currentColor" /><span>Scoundrel</span>
        </a>
        <div className="topbar-right">
          <button className="button button-primary topbar-button" id="new-game-button" ref={fresh} onClick={() => setGame(newGame())} type="button"><Plus size={17} />New game</button>
          <button className="button button-outline topbar-button" id="restart-button" onClick={restart} type="button"><RotateCcw size={16} />Restart</button>
          <button className="button button-outline topbar-button" id="help-button" onClick={() => rules.current?.showModal()} type="button" aria-haspopup="dialog">
            <BookOpen size={16} />How to play
          </button>
        </div>
      </header>

      <main>
        <section className="dashboard" aria-label="Game status">
          <div className="stat health-stat">
            <div className="stat-topline">
              <span className="stat-label"><Heart size={15} />Health</span>
              <span className="health-reading" aria-hidden="true"><span id="health-value">{health}</span><span className="health-max"> / 20</span></span>
            </div>
            <div className="health-track" role="progressbar" aria-label="Health" aria-valuemin={0} aria-valuemax={MAX_HEALTH} aria-valuenow={health} id="health-bar">
              <span className="health-fill" id="health-fill" style={{ width: `${health / MAX_HEALTH * 100}%`, background: health <= 6 ? 'var(--red)' : 'var(--health)' }}></span>
            </div>
          </div>
          <div className="stat weapon-stat">
            <span className="stat-label"><Sword size={15} />Weapon</span>
            <div className="weapon-reading" id="weapon-reading">
              {weapon ? <>
                <span className="weapon-symbol" id="weapon-value" aria-label={`Diamond ${weapon.card.value}`}>
                  <span className="weapon-suit">♦</span><span>{weapon.card.value}</span>
                </span>
                <span className="weapon-history" id="weapon-history">
                  {weapon.lastDefeated === null ? 'Any monster' : `Limit ${weapon.lastDefeated}`}
                </span>
              </> : <>
                <span className="weapon-history" id="weapon-history">Bare hands</span>
              </>}
            </div>
          </div>
          <div className="stat deck-stat">
            <span className="stat-label"><Layers size={15} />Deck</span>
            <div className="stat-reading"><span id="deck-count">{game.deck.length}</span></div>
          </div>
          <div className="stat discard-stat">
            <span className="stat-label"><Archive size={15} />Discard</span>
            <div className="stat-reading"><span id="discard-count">{game.discard.length}</span></div>
          </div>
          <div className="stat carry-stat">
            <span className="stat-label"><Forward size={15} />Carry</span>
            <div className="stat-reading" id="carry-value">{carry}</div>
          </div>
        </section>

        <section className="game-panel" aria-labelledby="room-heading">
          <div className="room-heading">
            <h2 id="room-heading">Turn <span id="turn-value">{String(turn).padStart(2, '0')}</span></h2>
            <p className="room-hint" id="room-hint" aria-live="polite">{roomHint(game)}</p>
          </div>
          <div className="room-grid" id="room-grid" aria-label="Cards in the current room">
            {room.map((card, index) => {
              const order = selectedCardIds.indexOf(card.id) + 1
              const selected = order > 0
              return (
                <button key={card.id} type="button" data-card-id={card.id}
                  ref={index === 0 ? firstCard : undefined}
                  className={`room-card ${card.type}${selected ? ' is-selected' : ''}`}
                  style={{ animationDelay: `${index * 55}ms` }}
                  aria-label={`${selected ? `Selected ${order},` : 'Select'} ${cardLabel(card)}`}
                  aria-pressed={selected}
                  disabled={!!gameOver || continuePending}
                  onClick={() => setGame(play(game, { type: 'select', id: card.id }))}>
                  <CardFace card={card} />
                  {selected && <span className="selection-order" aria-hidden>{order}</span>}
                </button>
              )
            })}
            {Array.from({ length: 4 - room.length }, (_, i) =>
              <div className="empty-slot" aria-hidden key={i} />)}
          </div>
          <div className={continuePending ? 'room-footer is-continuing' : 'room-footer'}>
            {!gameOver && !continuePending && (
              <div className="room-actions">
                <button className="button button-primary" id="face-button" type="button"
                  disabled={selectedCardIds.length !== needed} onClick={() => setGame(play(game, { type: 'face' }))}>
                  <Swords size={17} />Face selected <span id="selection-count">{selectedCardIds.length}/{needed}</span>
                </button>
                <button className="button button-danger" id="avoid-button" type="button"
                  disabled={game.avoidedLastRoom || !room.length} onClick={() => setGame(play(game, { type: 'avoid' }))}>
                  <SkipForward size={16} />Avoid room
                </button>
              </div>
            )}
            {continuePending && (
              <button className="button button-primary" id="continue-button" type="button" ref={next}
                onClick={() => setGame(play(game, { type: 'continue' }))}>
                Continue <span aria-hidden="true">→</span>
              </button>
            )}
          </div>
          {gameOver && (
            <div className={loss ? 'game-result is-loss' : 'game-result'} id="game-result" role="status">
              {loss ? 'Run ended · Loss score' : 'Dungeon cleared · Final score'}: {gameOver.score > 0 && '+'}{gameOver.score}
            </div>
          )}
          {warning && <p className="storage-note" id="storage-note" role="status">{warning}</p>}
        </section>

        <section className="log-section" aria-label="Action log">
          <h2><ScrollText size={19} />Action log</h2>
          <ol className="action-log" id="action-log" aria-live="polite" aria-relevant="additions" aria-label="Action log">
            {game.log.map((entry, i) => (
              <Fragment key={i}>
                {entry.turn !== game.log[i - 1]?.turn &&
                  <li className="log-turn-divider">Turn {String(entry.turn).padStart(2, '0')}</li>}
                <li className={entry.tone ? `log-entry is-${entry.tone}` : 'log-entry'}>
                  <span className="log-message">{entry.message}</span>
                </li>
              </Fragment>
            ))}
          </ol>
        </section>
      </main>

      <footer className="footer">
        <span>{saveError ? 'Autosave unavailable' : 'Autosave on this device'}</span>
        {import.meta.env.PROD ? <OfflineStatus /> : (
          <span role="status">Development mode · Run <code>npm run pwa</code> for offline play</span>
        )}
      </footer>
    </div>

    <dialog className="rules-dialog" id="rules-dialog" ref={rules} onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close() }} aria-labelledby="rules-title">
      <div className="dialog-header">
        <div>
          <div className="eyebrow"><span className="eyebrow-line"></span> THE FIELD GUIDE</div>
          <h2 id="rules-title">How to play</h2>
        </div>
        <button className="icon-button close-button" id="close-help-button" onClick={() => rules.current?.close()} type="button" aria-label="Close rules">×</button>
      </div>
      <div className="rules-content">
        <p className="rules-lead">Start with 20 health. Clear the dungeon to win.</p>
        <div className="rule-block">
          <h3>Room choices</h3>
          <p>Pick three cards in the order you want to play them, then choose <strong>Face selected</strong>. The unchosen card carries forward. Or avoid the room and put all four cards on the bottom of the deck. You can’t avoid twice in a row.</p>
        </div>
        <div className="rule-block">
          <h3>Fight &amp; heal</h3>
          <p>Bare-handed, you take the full hit. A weapon reduces damage by its value. If it blocks all damage, it can only fight monsters of that strength or lower. A new weapon replaces the old one.</p>
          <p>Potions restore health up to 20. Only the first potion used in a room heals you.</p>
        </div>
        <div className="rule-block">
          <h3>Scoring</h3>
          <p>Clear the dungeon to win. Your score is your remaining health. If your health reaches zero, your score is the negative value of monsters left in the dungeon.</p>
        </div>
      </div>
      <div className="dialog-footer">
        <span>Good luck. You’ll need it.</span>
        <button className="button button-primary" id="got-it-button" onClick={() => rules.current?.close()} type="button">Got it</button>
      </div>
    </dialog>

    <dialog className="game-over-dialog" id="game-over-dialog" ref={defeat} aria-labelledby="game-over-title" aria-describedby="game-over-message">
      <div className="game-over-content">
        <div className="eyebrow"><span className="eyebrow-line"></span> RUN OVER <span className="eyebrow-line"></span></div>
        <h2 id="game-over-title">The dungeon claimed you</h2>
        <p className="game-over-message" id="game-over-message">
          {monster ? `The ${monster.id} dealt the final blow.` : 'The fatal monster was not recorded in this saved game.'}
        </p>
        {monster && (
          <div className="defeat-display" id="defeat-display">
            <div className="defeat-card" id="defeat-card" role="img" aria-label={`Defeating monster ${cardLabel(monster)}`}>
              <CardFace card={monster} />
            </div>
            <div className="defeat-card-details">
              <span className="defeat-label">FINAL BLOW</span>
              <strong id="defeat-card-name">{monster.id} · value {monster.value}</strong>
              <span id="defeat-damage">{gameOver?.damageTaken != null && `${gameOver.damageTaken} damage`}</span>
            </div>
          </div>
        )}
        <p className="game-over-score" id="game-over-score">Loss score: {gameOver?.score}</p>
        <div className="game-over-actions">
          <button className="button button-primary" id="game-over-restart-button" onClick={restart} type="button" autoFocus>
            Restart run
          </button>
          <button className="button button-outline" id="game-over-quit-button" onClick={() => { defeat.current?.close(); fresh.current?.focus() }} type="button">Quit</button>
        </div>
      </div>
    </dialog>
  </>
}
