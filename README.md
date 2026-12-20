# Atlas

A mobile-first geography quiz with 174 countries, Brazil’s 26 states and Federal District, 50 US states, offline play and progress stored in the browser. No account or API key is required.

## Run from PowerShell

Use Node.js 26 and npm. From a fresh checkout run `npm.cmd ci`, then `npm.cmd start`. Open http://localhost:4200/. The development server leaves service workers disabled.

For production behavior run these commands from the project root.

```powershell
npm.cmd run build
npm.cmd run preview
```

Visit http://127.0.0.1:4300/ and wait for “Ready to play offline” at the bottom of the page. Set Chrome DevTools Network to Offline, reload and try a different region. Use the browser's install option where available. The preview uses a separate origin from the dev server, so scores are separate. Stop the server with Ctrl+C.

For hosting, serve `dist/atlas/browser` at the root over HTTPS with navigation fallback to index.html. Rebuild after edits. After an update is cached, close existing Atlas tabs and reopen the app.

## Play

Select a game mode and region, or start today's worldwide challenge. Tap a country, state or district or use a mouse. Pinch, scroll or use + and − to zoom, drag to pan and use the corner brackets to reset. Dots enlarge small targets. Zoom in when targets overlap. Tab into the map, cycle with left/right, jump ten with up/down and press Enter or Space to select.

Atlas keeps your selected mode when you return to the maps during the session. Classic covers every location and advances automatically. Correct Classic answers stay white with a green border. On a miss, only the requested place turns pale coral. The green ring marks it during feedback. Settings → Questions per round applies only to Weakness Training. A skip counts as a miss. Each answer updates progress immediately. Leaving a quiz discards the unfinished round. Change training length, toggle sounds or reset progress in Settings. Clearing site data removes scores and offline assets.

## Back up or transfer progress

From Play or Progress, open Settings → Save backup. Download JSON works offline. On a supported device, share the backup and select Google Drive in the system sheet. If Drive for desktop is installed, choose its synced folder in the save picker. Otherwise download the file and use Google Drive → New → File upload. Verify the file arrived before tapping “I saved the backup”. Optional weekly or monthly reminders appear inside Atlas.

On the destination device, download the backup from Drive and use Settings → Restore backup. Select the JSON file (or the .json.txt copy used by some share sheets), compare the counts and confirm replacement. This replaces scores, streak and review history without merging. Settings and unfinished rounds stay out of the file. Keep a current copy outside the browser before clearing site data.

## Development

Run `npm.cmd test -- --watch=false` for the Vitest suite. Map generation is optional. See the [architecture](docs/architecture.md) for sources, licenses and rebuild instructions.

- [Modes and map coverage](docs/product.md)
- [Milestones and follow-up work](docs/roadmap.md)
- [Contributor instructions](AGENTS.md)
