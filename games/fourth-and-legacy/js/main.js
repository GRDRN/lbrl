'use strict';
App.boot().catch(e=>{console.error(e);const l=document.querySelector('#ld');if(l)l.innerHTML='<span>This browser could not start the game. Try updating it, or open the page in Chrome or Safari.</span>'});
