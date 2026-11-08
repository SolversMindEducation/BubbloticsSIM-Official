# Bubblotics Sim

A browser simulator for the FIRST Tech Challenge 2026–27 game **BIOBUZZ**, by FTC team 35858 Bubblotics.

Open `index.html` in a browser to play (or use the GitHub Pages link).

## Project layout

| Folder / file | What's in it |
|---|---|
| `index.html` | The page: menus, screens and the game stage (markup only) |
| `css/simulator.css` | Styles for the game stage and scoreboard |
| `css/menu.css` | Styles for every menu screen |
| `css/*.css` | Styles for one part each (results, online, planner, events, season…) |
| `js/sim.js` | The simulator: field, robots, physics, AI, scoring, cameras, rendering |
| `js/data/field.js` | The field and hive 3D data |
| `js/data/robot-*.js` | Each robot's 3D model (35858, 35857, 118, 36077) |
| `js/menu.js` | Main menu, match settings, robot preview |
| `js/results.js` | End-of-match results board |
| `js/match-stats.js` | Match stats screen |
| `js/penalties.js` | Penalty banners |
| `js/controller.js` | Gamepad support |
| `js/keybinds.js` | Keyboard rebinding |
| `js/settings.js`, `js/settings-range.js` | Settings screen |
| `js/online.js` | Online lobbies, matches and online events |
| `js/planner.js` | Autonomous planner and autos library |
| `js/events.js` | Singleplayer events |
| `js/season.js` | Season mode |
| `js/robot-cards.js` | Robot picker cards |
| `js/config.js` | Page settings |
| `assets/` | Images (logos, robot pictures) |
| `server/` | The online lobby server (Node.js, runs on Render) |

The scripts are plain JavaScript loaded in order by `index.html`, so it works by just opening the file, with no build step.
