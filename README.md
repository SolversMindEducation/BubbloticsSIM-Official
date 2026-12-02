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
| `js/stats.js`, `supabase/play-counter.sql` | Games-played / players counter on the main menu, stored in Supabase |
| `js/modifiers.js` | Match modifiers: number of balls, penalties off, modded robot stats |
| `js/leaderboard.js`, `supabase/leaderboard.sql` | Top-10 leaderboard per match mode and robot, stored in Supabase |

The scripts are plain JavaScript loaded in order by `index.html`, so it works by just opening the file, with no build step.

## Play counter (Supabase)

The main menu shows how many games have been played and how many people have played.

1. In your Supabase project open **SQL Editor → New query**, paste `supabase/play-counter.sql` and press **Run** (once).
2. Connect Supabase to the Vercel project (Supabase → Integrations → Vercel). That puts the project URL and public key into Vercel's environment variables, and `api/supabase-config.js` hands them to the game. Redeploy after connecting.

Not on Vercel? Fill in `SUPABASE_URL` and `SUPABASE_KEY` at the top of `js/stats.js` instead (Project URL and the anon / publishable key). The anon key is meant to be public: visitors can only read the two counts and add 1 to them. Until it is set up, the counter simply doesn't show.

## Leaderboard (Supabase)

Main menu → **Leaderboard** shows the top 10 singleplayer scores for each match mode (Solo and 2v0) and robot.
After a singleplayer match started from the menu, if your alliance's score makes that top 10 the game asks for your name.
Each name appears once per board with its best score; a lower score never replaces a higher one. Event, season and online matches, and matches with modifiers on, don't count.

Set it up: in Supabase open **SQL Editor → New query**, paste `supabase/leaderboard.sql` and press **Run** (safe to run again after an update). It uses the same Supabase connection as the play counter.

**Name filter:** names with rude words are refused, and any already on the board are removed. It sees through tricks like `sh1t`, `f.u.c.k` and `fuuuck`.
To block another word, run in the SQL Editor: `insert into public.banned_words (word, whole_word) values ('word', false);`
(`whole_word` true = only when it is a word on its own, for short words hidden inside normal ones). Names already on the board with that word are removed at once.
The game has a copy of the list in `js/leaderboard.js` (`BADC`, `BADW`) for an instant message; add the word there too if you like.

## Modifiers

Match settings (and **New lobby** online) → **Modifiers**:
- **Balls on the field**: fewer or more yellow pollen (the real field has 40).
- **Penalties**: off = no fouls, warnings or cards.
- **Modded robot**: your own robot's drive speed (up to 1500 rpm), turn speed, fire rate (balls per second) and shoot-on-the-move % (how often a shot taken while moving still goes where it's aimed). Each robot keeps its own stats.

A match with any modifier on doesn't go on the leaderboard. Online, the host's balls and penalties settings apply to the whole match; the modded robot is singleplayer only.

## 2D version (`2d/`)

A top-down, 4-players-on-1-keyboard version of BIOBUZZ. Play it at https://kyleli73.github.io/biobuzz-2d/ (the Games menu links there), or open `2d/index.html`. No build step.

Every robot has the same drivetrain (312 RPM, 104 mm wheels, 18 in square). Players pick one of three mechanisms: **Pollen Bot** (POLLEN only), **Nectar Bot** (own NECTAR only) or **Hybrid Bot** (both, but shoots at half speed).

| Seat | Drive | Fire |
|---|---|---|
| Red 1 | W A S D | Q |
| Red 2 | T F G H | R |
| Blue 1 | I J K L | U |
| Blue 2 | Arrow keys | Enter |

Gamepads also work (left stick drives, right stick turns, A or RT fires); pad 1 takes Red 1, and so on.

| File | What's in it |
|---|---|
| `2d/js/rules.js` | The field, scoring and robot types as data, from the TU02 manual |
| `2d/js/world.js` | The game itself: physics, HIVE tipping, FLOWERS, NECTAR entry, scoring. No drawing |
| `2d/js/input.js` | Keyboard and gamepad |
| `2d/js/render.js` | Draws one frame on the canvas |
| `2d/js/main.js` | Setup screen, scoreboard, results, the game loop |
| `2d/test/world.test.js` | Rule tests: run `node 2d/test/world.test.js` |

The HIVE tips the way FIRST calibrates real ones (Event Field Setup Guide section 12.3): at 8 POLLEN alone, or 3 NECTAR + 3 POLLEN. Other mixes are our fit. A FLOWER fills by height (section 9.7), which gives 8 POLLEN or 5 NECTAR, and its bottom POLLEN sits below the scoring volume, so it earns nothing. The middle ring height that both depend on is our reading of Figure 9-12, since the manual does not print it.

## Versions

The version is shown in the corner of the menu (`v1.0`). It lives in two places that must match: `js/version.js` and `version.json`.

- Every update: add 0.1 (1.0 → 1.1 → 1.2 …)
- A new robot: go to the next whole number (1.4 → 2.0)

Players with the game open see a "New version" notice with a Restart button within about a minute of a new version going live.
