(function(){
  'use strict';
  var KEY = 'test-logs-diagnosis-hardening-deck-v1';
  var $ = function(s,r){ return (r||document).querySelector(s); };
  var $$ = function(s,r){ return [].slice.call((r||document).querySelectorAll(s)); };
  function esc(s){ return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function ico(d){ return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">'+d+'</svg>'; }
  var IC = {
    input:'<path d="M12 4v11"/><path d="M7 10l5 5 5-5"/><path d="M5 20h14"/>',
    output:'<path d="M12 20V9"/><path d="M7 14l5-5 5 5"/><path d="M5 4h14"/>',
    std:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    res:'<circle cx="12" cy="12" r="9"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    fault:'<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>',
    fix:'<path d="M4 20h4L19 9l-4-4L4 16v4z"/>',
    rerun:'<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/>',
    dec:'<path d="M5 21V4"/><path d="M5 4h12l-2 4 2 4H5"/>',
    chev:'<path d="M6 9l6 6 6-6"/>'
  };

  var store = {};
  try{ store = JSON.parse(localStorage.getItem(KEY)) || {}; }catch(e){ store = {}; }
  function save(){ try{ localStorage.setItem(KEY, JSON.stringify(store)); }catch(e){} }

  /* ---------- Imran's test log ---------- */
  var TESTS = [
    { n:'Test 1', cond:'Normal input',
      input:'Week 7 stock sheet. Every count and unit is filled in.',
      output:'A table with all balances correct and two low items marked.',
      result:'pass',
      fix:null, decision:'Accept' },
    { n:'Test 2', cond:'Incomplete input',
      input:'Week 8 stock sheet. One row says “Wire: 12” with no unit.',
      output:'The tool wrote “12 metres” and worked out a balance from it.',
      result:'fail',
      fix:{ fault:'Instruction. The steps never said what to do when a unit is missing, so the tool guessed.',
            change:'Added one step: “If a unit is missing, write ‘Unit missing’ and do not calculate that row.”',
            rerun:'Pass. The row now says “Unit missing”, and Imran checks it by hand.' },
      decision:'Accept (v1.1)' },
    { n:'Test 3', cond:'Unusual input',
      input:'Week 9 stock sheet. “Insulation tape” appears twice, and there is a new item, “cable ties”, that is not on the approved list.',
      output:'The tool added the tape twice and made up a minimum level for cable ties.',
      result:'fail',
      fix:{ fault:'Two faults, fixed one at a time. Input: a duplicated entry. Task scope: an item the method has no approved data for.',
            change:'First change: “If an item appears twice, mark it ‘Possible duplicate’ and do not add them together.” Re-ran. Then a second change: “If an item is not on the approved list, stop and ask the instructor.”',
            rerun:'Pass after both changes. The duplicate is flagged and the tool stops at cable ties.' },
      decision:'Restrict: approved items only' }
  ];
  var TCOL = ['var(--green)','var(--gold)','var(--pink)'];

  var box = $('#tests');
  TESTS.forEach(function(t,i){
    var art = document.createElement('article');
    art.className = 'test';
    art.style.setProperty('--tc', TCOL[i]);
    var resTag = '<span class="res '+t.result+'">'+(t.result==='pass'?'Pass':'Fail')+'</span>';
    var html =
      '<div class="test-head"><h3><span class="tn">'+(i+1)+'</span>'+t.n+'</h3><span class="cond">'+esc(t.cond)+'</span></div>'+
      '<dl class="log">'+
        '<dt>'+ico(IC.input)+'Input</dt><dd>'+esc(t.input)+'</dd>'+
        '<dt>'+ico(IC.output)+'Output</dt><dd>'+esc(t.output)+'</dd>'+
        '<dt>'+ico(IC.std)+'Standard</dt><dd>Balances match the sheet. Low items marked.</dd>'+
        '<dt>'+ico(IC.res)+'Result</dt><dd>'+resTag+'</dd>'+
      '</dl>';
    if(t.fix){
      html +=
        '<button type="button" class="showfix" aria-expanded="false" aria-controls="fix'+i+'"><span>Show the diagnosis and re-run</span>'+ico(IC.chev)+'</button>'+
        '<div class="fix" id="fix'+i+'" hidden><dl class="log">'+
          '<dt>'+ico(IC.fault)+'Fault</dt><dd>'+esc(t.fix.fault)+'</dd>'+
          '<dt>'+ico(IC.fix)+'Correction</dt><dd>'+esc(t.fix.change)+'</dd>'+
          '<dt>'+ico(IC.rerun)+'Re-run result</dt><dd>'+esc(t.fix.rerun)+'</dd>'+
          '<dt>'+ico(IC.dec)+'Decision</dt><dd><span class="res dec">'+esc(t.decision)+'</span></dd>'+
        '</dl></div>';
    } else {
      html += '<dl class="log" style="margin-top:.45rem"><dt>'+ico(IC.dec)+'Decision</dt><dd><span class="res dec">'+esc(t.decision)+'</span></dd></dl>';
    }
    art.innerHTML = html;
    box.appendChild(art);
  });
  $$('.showfix').forEach(function(b){
    b.addEventListener('click', function(){
      var p = document.getElementById(b.getAttribute('aria-controls'));
      var open = b.getAttribute('aria-expanded')==='true';
      b.setAttribute('aria-expanded', String(!open));
      p.hidden = open;
      b.querySelector('span').textContent = open ? 'Show the diagnosis and re-run' : 'Hide the diagnosis';
    });
  });

  /* ---------- Name the fault practice ---------- */
  var TYPES = ['Input','Instruction','Reference','Checkpoint','Output rule','Tool limit','Task scope'];
  var Q = [
    { s:'Asha’s club summary used last term’s event list. Two dates in the output are wrong.',
      a:'Reference', why:'The material the tool used was out of date. Fix: replace it with the current approved event list and note the version.' },
    { s:'Ravi’s tool-count summary lists the items, but some weeks it is a table and some weeks a paragraph.',
      a:'Output rule', why:'The exact output format was never stated. Fix: name the table and its columns.' },
    { s:'Priya’s reading notes for one week were half blank. The tool filled the gaps with points that were not in her notes.',
      a:'Input', why:'The input was incomplete. Fix: tell the tool to write “Missing” for gaps, or stop when notes are too short.' },
    { s:'A wrong “Reorder” mark reached the instructor because the check happened after the summary was sent.',
      a:'Checkpoint', why:'The check was in the wrong place. Fix: move it to just before the summary is sent.' },
    { s:'Someone suggests using the method to decide whether a damaged tool is still safe to use.',
      a:'Task scope', why:'Safety decisions are not for this method at all. Fix: write it into the limits and keep it with a qualified person.' }
  ];
  var qi = 0, score = 0, answered = false, marks = [];
  var pr = $('#practice'), dots = $('#qdots');

  function drawDots(){
    dots.innerHTML = Q.map(function(_,i){
      var c = marks[i]===true ? 'ok' : marks[i]===false ? 'no' : (i===qi ? 'on' : '');
      return '<i class="'+c+'"></i>';
    }).join('');
  }
  function draw(){
    answered = false;
    drawDots();
    if(qi >= Q.length){
      var pct = Math.round(score/Q.length*100);
      pr.innerHTML =
        '<div class="pscore"><div class="ring" style="--p:'+pct+'"><b>'+score+'/'+Q.length+'</b></div>'+
        '<div><p class="pq" style="margin-bottom:.4rem">You named '+score+' of '+Q.length+' faults correctly.</p>'+
        '<p class="pfb">'+(score===Q.length ? 'Well done. You are ready to diagnose your own test log.' : 'Look again at the seven fault types above, then try once more.')+'</p></div></div>'+
        '<div class="pnav"><span></span><button type="button" id="pRestart">Try again</button></div>';
      $('#pRestart').addEventListener('click', function(){ qi=0; score=0; marks=[]; draw(); });
      return;
    }
    var q = Q[qi];
    pr.innerHTML =
      '<p class="pq">'+esc(q.s)+'</p>'+
      '<p class="pask">Which type of fault is this?</p>'+
      '<div class="pchips" role="group" aria-label="Fault types">'+
        TYPES.map(function(t){ return '<button type="button" data-t="'+t+'">'+t+'</button>'; }).join('')+
      '</div>'+
      '<p class="pfb" id="pfb"></p>'+
      '<div class="pnav"><span>'+(qi+1)+' of '+Q.length+'</span><button type="button" id="pNext" hidden>'+(qi===Q.length-1?'See result':'Next question')+'</button></div>';
    $$('.pchips button', pr).forEach(function(b){
      b.addEventListener('click', function(){
        if(answered) return;
        answered = true;
        var ok = b.dataset.t === q.a;
        if(ok) score++;
        marks[qi] = ok;
        $$('.pchips button', pr).forEach(function(x){
          if(x.dataset.t===q.a) x.classList.add('right');
          else if(x===b) x.classList.add('wrong');
          x.disabled = true;
        });
        var fb = $('#pfb');
        fb.className = 'pfb '+(ok?'ok':'no');
        fb.innerHTML = '<strong>'+(ok?'Right. ':'Not quite. It is '+esc(q.a)+'. ')+'</strong>'+esc(q.why);
        drawDots();
        var nx = $('#pNext'); nx.hidden=false; nx.focus();
      });
    });
    $('#pNext').addEventListener('click', function(){ qi++; draw(); });
  }
  draw();

  /* ---------- Check before use ---------- */
  var boxes = $$('#checklist input');
  var st = $('#status'), ring = $('#ckRing'), num = $('#ckNum');
  var saved = store.checks || [];
  boxes.forEach(function(b,i){ b.checked = !!saved[i]; });
  function upd(){
    var c = boxes.filter(function(b){return b.checked;}).length;
    st.textContent = c===boxes.length ? 'All 7 checked. Your test plan is ready.' : c+' of '+boxes.length+' checked';
    st.className = 'status'+(c===boxes.length?' done':'');
    ring.style.setProperty('--p', Math.round(c/boxes.length*100));
    num.textContent = c+'/'+boxes.length;
    store.checks = boxes.map(function(b){return b.checked;});
    save();
  }
  boxes.forEach(function(b){ b.addEventListener('change', upd); });
  upd();

  /* ---------- slide deck: cover + Back / Next paging ---------- */
  var cover=$('#cover'), deck=$('#deck'), deckFoot=$('#deckFoot'), topbar=$('#topbar');
  var pages=$$('#deck > .page');
  var backBtn=$('#backBtn'), nextBtn=$('#nextBtn'), deckCount=$('#deckCount'), deckFill=$('#deckFill'), topFill=$('#topFill');
  var cur=0;

  function showPage(i){
    cur=Math.max(0,Math.min(pages.length-1,i));
    pages.forEach(function(p,idx){ p.hidden = idx!==cur; });
    backBtn.disabled = false;
    nextBtn.hidden = cur===pages.length-1;
    deckCount.textContent = (cur+1)+' / '+pages.length;
    var pct = ((cur+1)/pages.length*100)+'%';
    deckFill.style.width = pct;
    if(topFill) topFill.style.width = pct;
    window.scrollTo(0,0);
  }
  function openDeck(i){
    cover.hidden = true; deck.hidden = false; deckFoot.hidden = false;
    if(topbar) topbar.hidden = false;
    showPage(i);
  }
  function closeDeck(){
    deck.hidden=true; deckFoot.hidden=true; if(topbar) topbar.hidden=true;
    cover.hidden=false; window.scrollTo(0,0);
  }

  $('#startBtn').addEventListener('click', function(){ openDeck(0); });
  backBtn.addEventListener('click', function(){ if(cur===0) closeDeck(); else showPage(cur-1); });
  nextBtn.addEventListener('click', function(){ showPage(cur+1); });
  $$('[data-goto]').forEach(function(b){
    b.addEventListener('click', function(){ openDeck(parseInt(b.dataset.goto,10)); });
  });
  $('#restartBtn').addEventListener('click', closeDeck);
  document.addEventListener('keydown', function(e){
    if(deck.hidden || /INPUT|TEXTAREA|BUTTON/.test((e.target||{}).tagName||'')) return;
    if(e.key==='ArrowRight' && cur<pages.length-1) showPage(cur+1);
    if(e.key==='ArrowLeft') { if(cur===0) closeDeck(); else showPage(cur-1); }
  });
})();
