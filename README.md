# Scoundrel

A solo dungeon crawl played with 44 cards. Start with 20 health, choose which cards to face, and try to escape alive. Once the game is ready for offline play, you can close the server and keep playing, even after reopening the app.

Built with React, TypeScript, and Vite as an installable progressive web app (PWA). Based on the [original Scoundrel browser game](https://github.com/mitch7553-ctrl/scoundrel-game/tree/687a880c7cd5ad1d3f32ac6333024ad3cf3a66c5).

## Quick start

Use Node.js 22 and npm. From the repository folder, run the following commands.

```sh
npm install
npm run pwa
```

Open **[Scoundrel on port 4188](http://127.0.0.1:4188/)** on the same computer. Wait for **Ready to play offline** at the bottom of the page. The first visit saves the game, icons, and all card artwork, including cards you haven't drawn yet.

## Install and test offline play

1. Choose **Install Scoundrel** if it appears, or use your browser's **Install** or **Add to Home Screen** option. You can also play offline from a bookmark.
2. Select a card and leave it selected. Close the game, then press `Ctrl+C` in the terminal to stop the preview server.
3. Reopen the installed app or the same bookmarked address in the same browser profile. Your selection should still be there. Finish the room and choose **Continue** to check that new cards load offline.

Progress saves automatically on each device. The browser keeps separate saves for different addresses, including ports 4188 and 5188. Clearing site data removes both your saved run and the offline files.

## How to play

Choose three of the four cards in a room, then click **Face selected**. Cards resolve in the order you chose them, so picking a weapon before a monster can save health. Choose **Continue** to carry the fourth card into the next room. In the final partial room, face every remaining card.

You can also choose **Avoid room** to send all four cards to the bottom of the deck. You can't avoid two rooms in a row.

| Cards | Effect |
| --- | --- |
| ♣ Clubs and ♠ spades, 2–A | Monsters deal their full value in damage when fought bare-handed. Jacks, queens, kings, and aces are worth 11, 12, 13, and 14. |
| ♦ Diamonds, 2–10 | A weapon reduces damage by its value, down to zero. Equipping a new weapon discards the old one and resets its history. |
| ♥ Hearts, 2–10 | The first potion in a room restores health up to 20. Later potions in that room are discarded. |

When a weapon defeats a monster without taking damage, that monster's value becomes the weapon's limit. For example, after a ♦7 defeats a ♣5, the weapon can fight monsters worth 5 or less. You face stronger monsters bare-handed.

Clear the dungeon to score your remaining health. If your health reaches zero, your score is the negative total value of monsters left in the room and deck. **Restart** replays the same shuffle. **New game** deals a fresh one.

## Development

| Command | Purpose |
| --- | --- |
| `npm run pwa` | Build and serve the installable game at [127.0.0.1:4188](http://127.0.0.1:4188/). |
| `npm run dev` | Develop with live updates at [127.0.0.1:5188](http://127.0.0.1:5188/). Offline caching is disabled here. |
| `npm run lint` | Check the source with ESLint. |
| `npm run build` | Type-check the project and generate the game, manifest, and service worker in `dist/`. |
| `npm run preview` | Serve the existing build on port 4188 without rebuilding. |

Both servers use fixed ports. If a port is busy, stop the previous server before starting another one.

## Deploy and update

To play on a phone or another computer, run `npm run build` and publish the contents of `dist/` to an HTTPS static host. Keep the directory structure intact. The build uses relative paths so it can run at the site root or in a subfolder.

Open the published URL on each device while online and wait for **Ready to play offline**. To pick up an update, visit the same URL while online, allow the new files to download, then close all Scoundrel tabs and app windows and reopen the game.
