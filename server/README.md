# Bubblotics Sim – lobby server

This tiny server lets Bubblotics Sim players find each other online.
It keeps the list of lobbies and passes messages between the players in a lobby.
The match itself runs in the lobby owner's browser.

## Put it on Render (free)

1. Make a GitHub repository (github.com → New repository, e.g. `bubblotics-lobby`).
   Upload `server.js` and `package.json` (Add file → Upload files → Commit).
2. On render.com: **New → Web Service**, connect your GitHub and pick that repository.
3. Settings:
   - Runtime: **Node**
   - Build command: `npm install`
   - Start command: `node server.js`
   - Instance type: **Free**
   - Environment: add `SUPABASE_URL` (your Supabase Project URL) and `SUPABASE_ANON_KEY` (the anon / publishable key,
     the same public one the site uses). Hosting a lobby or online event needs a signed-in account, and the server
     uses these to check the sign-in with Supabase.
4. Press **Create Web Service** and wait for "Live".
5. Open the address Render gives you (like `https://bubblotics-lobby.onrender.com`).
   You should see: *Bubblotics lobby server is running.*
6. In Bubblotics Sim: **Online**, type your name, paste that address, press **Connect**.

The free plan sleeps after 15 minutes with nobody connected; the first person to connect
afterwards waits up to about a minute while it wakes up.

## Run it on your own computer (for testing)

    npm install
    node server.js

Then use `localhost:8080` as the server address in the sim.
