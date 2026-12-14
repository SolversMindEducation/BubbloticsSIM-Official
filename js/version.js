/* VERSION: the build number shown in the corner of the menu, and the "New version" notice.
   How the number goes up (keep js/version.js and version.json the same):
     every update            +0.1  (1.0 -> 1.1 -> 1.2 ...)
     a new robot is added    next whole number  (1.4 -> 2.0)
   The game checks version.json every minute (and when the tab comes back into view). When the site has a newer
   number than the one this page was loaded with, it shows a notice with a Restart button that reloads the page.
   If a match is being played, the notice waits until the match is over or the menu is opened. */
(function(){
 var V='2.3';window.BB_VERSION=V;
 var tag=document.createElement('div');tag.id='bbver';tag.textContent='v'+V;tag.title='Bubblotics Sim version '+V;
 var menu=document.getElementById('bbmenu');(menu||document.body).appendChild(tag);
 if(!/^https?:$/.test(location.protocol))return;/* opened as a file: nothing to check */
 var NEW=null,shown=false;
/* any different number counts (not just a higher one): the numbering was reset to 1.0 at the 12808 release */
 function newer(a,b){var x=String(a).split('.').map(Number),y=String(b).split('.').map(Number);for(var i=0;i<Math.max(x.length,y.length);i++){var d=(x[i]||0)-(y[i]||0);if(d)return d>0}return false}
 function check(){fetch('/version.json?t='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(j){if(j&&j.version&&String(j.version)!==V){NEW=j.version;maybeShow()}}).catch(function(){})}
 function busy(){try{var s=window.BBSIM&&BBSIM.net&&BBSIM.net.state?BBSIM.net.state():null;return !!(s&&s.run&&s.t<153&&!window.BBMENU_OPEN&&!(BBSIM.replay&&BBSIM.replay.state().on))}catch(e){return false}}
 function maybeShow(){if(!NEW||shown)return;if(busy()){setTimeout(maybeShow,3000);return}shown=true;
  var o=document.createElement('div');o.id='bbupd';o.setAttribute('role','alertdialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-labelledby','bbupdT');
  o.innerHTML='<div class="bbupdc"><div class="bbupdh"><span class="bbupdi"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4"/></svg></span><span>Update</span><b>v'+V+' &rarr; v'+NEW+'</b></div>'+
   '<h2 id="bbupdT">New version</h2><p>A newer build of Bubblotics Sim is out. Restart to load it; the game is paused until you do.</p><button type="button" id="bbupdGo">Restart</button></div>';
  document.body.appendChild(o);window.BBMENU_OPEN=true;try{if(window.BBSIM)BBSIM.pause(true)}catch(e){}
  var b=document.getElementById('bbupdGo');b.focus();b.addEventListener('click',function(){b.disabled=true;b.textContent='Loading…';location.reload()});
  /* nothing behind the notice can be used */
  ['keydown','keyup'].forEach(function(t){addEventListener(t,function(e){if(document.getElementById('bbupd')&&e.target!==b){e.stopImmediatePropagation();if(e.key==='Enter'||e.key===' ')b.click();e.preventDefault()}},true)})}
 setTimeout(check,4000);setInterval(check,60000);document.addEventListener('visibilitychange',function(){if(!document.hidden)check()});
})();
