/* PLAY COUNTER: how many games have been played and how many people have played, shown on the main menu.
   The numbers are stored in your Supabase project (set it up once with supabase/play-counter.sql), shared by everyone who plays.
   - players: each browser is counted once, the first time it opens the game
   - games:   +1 every time a match starts (sim.js sends 'bb-match-start')
   Until SUPABASE_URL and SUPABASE_KEY are filled in, or if Supabase can't be reached, the line on the menu just stays hidden;
   the game never waits for it. */
(function(){
 /* Supabase Dashboard -> Project Settings -> API (or "Connect"): the Project URL and the anon / publishable key.
    The anon key is meant to be public: visitors can only read the counts and add 1, nothing else (see the SQL file). */
 var SUPABASE_URL='';  /* e.g. 'https://abcdefghijklmnop.supabase.co' */
 var SUPABASE_KEY='';  /* the anon public key (starts with 'eyJ') or the publishable key (starts with 'sb_publishable_') */
 var box=document.getElementById('bbStats'),G=document.getElementById('bbStatGames'),P=document.getElementById('bbStatPlayers'),val={games:null,players:null};
 if(!box||!SUPABASE_URL||!SUPABASE_KEY||!window.fetch)return;
 var BASE=SUPABASE_URL.replace(/\/+$/,'')+'/rest/v1',H={apikey:SUPABASE_KEY,Authorization:'Bearer '+SUPABASE_KEY,'Content-Type':'application/json'};
 function show(){if(val.games==null||val.players==null)return;G.textContent=val.games.toLocaleString();P.textContent=val.players.toLocaleString();box.hidden=false}
 /* read both counts */
 function load(){return fetch(BASE+'/play_counts?select=name,value',{headers:H,cache:'no-store'}).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(function(rows){rows.forEach(function(x){if(x.name in val)val[x.name]=+x.value});show()}).catch(function(){})}
 /* add 1 to a count; the answer is the new value */
 function bump(name){return fetch(BASE+'/rpc/bump_counter',{method:'POST',headers:H,body:JSON.stringify({counter_name:name})}).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(function(v){v=+v;if(isFinite(v)){val[name]=v;show()}return v})}
 var counted=false;try{counted=localStorage.getItem('bb_counted')==='1'}catch(x){}
 load().then(function(){if(!counted)bump('players').then(function(){try{localStorage.setItem('bb_counted','1')}catch(x){}}).catch(function(){})});
 addEventListener('bb-match-start',function(){bump('games').catch(function(){})});
 /* refresh the numbers whenever the main menu comes back into view */
 if(window.MutationObserver){var scr=box.closest('.bbscr');if(scr)new MutationObserver(function(){if(scr.classList.contains('on'))load()}).observe(scr,{attributes:true,attributeFilter:['class']})}
})();
