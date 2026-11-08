/* the shooting range stats in Settings show the real values */
setInterval(function(){if(!window.BBSIM||!BBSIM.getRange)return;var r=BBSIM.getRange();for(var i=0;i<3;i++){var e=document.getElementById('stR'+i);if(e&&r[i]!=null)e.textContent=(+r[i]).toFixed(1)+' m'}},1000);
