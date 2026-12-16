const clock = new Intl.DateTimeFormat('en-US', {timeZone:'America/New_York', hour:'numeric',minute:'2-digit'});
function showTime(){ $('#boston').textContent=clock.format(new Date()); }
showTime(); setInterval(showTime,15000);
$('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('.email').textContent);
    $('#copied').textContent = 'Email address copied.';
  } catch { $('#copied').textContent = 'Select the email address to copy it manually.'; }
};

const demos = {
  bytescroll: {
    action:'Try a lesson', title:'ByteScroll', tech:['Next.js','TypeScript','Supabase'],
    copy:'A study feed that turns spare minutes into short lessons on Python and system design.',
    run:lesson
  },
  somethingai: {
    action:'Run a sample', title:'SomethingAI', tech:['Go','PostgreSQL','MCP'],
    copy:'Turn a plain-English request into a workflow you can inspect, edit and run on a schedule.',
    run:workflow
  },
  algosensei: {
    action:'Try a hint', title:'AlgoSensei', tech:['Python','FastAPI','Qdrant'],
    copy:'A coding tutor that guides you through a problem one question at a time, keeping the solution hidden.',
    run:tutor
  }
};
const dialog=$('#demo'), stage=$('#playground');
const play='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4v16l13-8Z"/></svg>';
function featured(p) {
  const d=demos[p.id];
  return `<article class="feature ${p.id}">
    <button class="cover" data-try="${p.id}" aria-label="${d.action} in ${d.title}"><span>${play} ${d.action}</span></button>
    <div class="desc">
      <div class="line"><h3>${d.title}</h3><a class="source" aria-label="${d.title} source on GitHub" target="_blank" rel="noopener" href="${esc(p.repo)}">${GITHUB_ICON}</a></div>
      <p>${d.copy}</p><ul class="stack">${d.tech.map(t=>'<li>'+t+'</li>').join('')}</ul>
      <div class="links"><button data-case="${p.id}">Case study</button><a class="deep" href="${offlineRoute('/blog/'+p.id+'/')}">Blog →</a>${p.demo?'<a href="'+esc(p.demo)+'" target="_blank" rel="noopener">Live app '+ARROW_ICON+'</a>':''}</div>
    </div>
  </article>`;
}
async function renderProjects() {
  try {
    const response=await fetch('/data/projects.json');
    if(!response.ok) throw Error('Project data unavailable');
    PROJECTS=(await response.json()).sort((a,b)=>a.order-b.order);
    $('#features').innerHTML=PROJECTS.filter(p=>Object.hasOwn(demos,p.id)).map(featured).join('');
    $('#older').innerHTML=PROJECTS.filter(p=>!Object.hasOwn(demos,p.id)).map(p=>
      `<div class="row"><div><h3>${esc(p.title)}</h3><small>${esc(p.period)}</small></div>${projectLinks(p,false)}</div>`).join('');
  } catch {
    $('#features').innerHTML='<p>Project details could not load. <a href="https://github.com/adityaamitra">Explore the repositories on GitHub ↗</a></p>';
  }
}
renderProjects();
$('#projects').addEventListener('click', e=>{
  const control=e.target.closest('button');
  if(!control)return;
  if(control.dataset.case)openCase(control.dataset.case);
  if(control.dataset.try){
    const d=demos[control.dataset.try];
    $('#demo-title').textContent=d.title+' / Interactive sample';
    d.run(); dialog.showModal();
  }
});
$('#close-demo').onclick=()=>dialog.close();
dialog.onclick=e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
};

// Small standalone examples. No API calls or external actions are made.
function lesson(){
  const lessons=[
    ['A last look','In Python, a negative index counts back from the end of a list. The last item is at −1.','scores = [8, 11, 5]\nprint(scores[-1])',['8','11','5'],2,'The final value in the list is 5.'],
    ['One step back','Try the same list, but take one more step back from the end.','scores = [8, 11, 5]\nprint(scores[-2])',['8','11','5'],1,'−2 selects the second item from the right, which is 11.'],
    ['Change the input','What happens if the list grows before you read its final item?','scores = [8, 11, 5]\nscores.append(13)\nprint(scores[-1])',['13','5','8'],0,'Appending 13 makes it the new last item.']
  ];
  function page(i){
    const [title,body,code,opts,correct,explain]=lessons[i];
    stage.innerHTML=`<small>PYTHON / ${i+1} OF 3</small><h2>${title}</h2><p>${body}</p><pre>${code}</pre><p>What does this print?</p><div class="answers">${opts.map(x=>'<button>'+x+'</button>').join('')}</div><p role="status"></p><button class="primary" hidden>${i===2?'Start over':'Next lesson →'}</button>`;
    const next=stage.querySelector('.primary');
    stage.querySelectorAll('.answers button').forEach((b,j)=>b.onclick=()=>{
      const match=j===correct;
      b.classList.add(match?'yes':'no');
      stage.querySelector('[role=status]').textContent=match?'Correct. '+explain:'Try again. Count from the right, starting at −1.';
      if(match){next.hidden=false;stage.querySelectorAll('.answers button').forEach(el=>el.disabled=true);next.focus();}
    });
    next.onclick=()=>{page((i+1)%3);stage.querySelector('button').focus();};
  }
  page(0);
}
function workflow(){
  stage.innerHTML='<small>LOCAL SIMULATION</small><h2>Route a customer request</h2><p>“Log every cleaning request. If it’s urgent, alert the team. Otherwise, schedule a follow-up.”</p><label>Sample email<select><option>Move-out cleaning next week</option><option>Urgent water cleanup today</option></select></label><ol class="steps"></ol><p role="status"></p><button class="primary">Run next step →</button><button class="secondary">Reset</button>';
  const select=stage.querySelector('select'), go=stage.querySelector('.primary');
  let step;
  function reset(){
    step=0;go.disabled=false;go.textContent='Run next step →';
    stage.querySelector('ol').innerHTML='<li>Read email</li><li>Log request</li><li>Check urgency</li><li>Choose action</li>';
    stage.querySelector('[role=status]').textContent='This example uses sample data. No messages are sent.';
  }
  reset();
  select.onchange=reset;stage.querySelector('.secondary').onclick=reset;
  go.onclick=()=>{
    const urgent=select.selectedIndex===1;
    const result=['Read “'+select.value+'”','Added one sample lead',urgent?'Urgency detected':'Standard request',urgent?'Team alert prepared':'Follow-up scheduled'];
    const row=stage.querySelectorAll('li')[step];
    row.textContent=result[step];row.classList.add('done');step++;
    stage.querySelector('[role=status]').textContent=step===4?'Simulation complete. Change the email to try the other branch.':row.textContent;
    if(step===4){go.textContent='Complete ✓';go.disabled=true;}
  };
}
function tutor(){
  stage.innerHTML='<small>ARRAYS / FIND A PAIR</small><h2>Which two numbers add up to 9?</h2><p>Select two different positions. Ask for a hint if you get stuck.</p><div class="answers"></div><p role="status">Select your first number.</p><div class="tip" aria-live="polite"></div><button class="primary">Give me a hint</button><button class="secondary">Start over</button>';
  const answers=stage.querySelector('.answers'),help=stage.querySelector('.primary'),status=stage.querySelector('[role=status]');
  const tips=['Pick one value. How much is still missing from 9?','Try subtracting each value from 9. Does the difference also appear in the list?','Imagine reading from left to right. Which values would you want to remember as you go?'];
  let hint=0;
  for(const value of [2,11,7,15]){
    const b=document.createElement('button');b.textContent=value;b.setAttribute('aria-pressed','false');answers.append(b);
    b.onclick=()=>{
      if(answers.querySelectorAll('[aria-pressed=true]').length===2)answers.querySelectorAll('button').forEach(k=>k.setAttribute('aria-pressed','false'));
      b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));
      const pair=[...answers.querySelectorAll('[aria-pressed=true]')].map(el=>Number(el.textContent));
      const sum=pair.reduce((s,x)=>s+x,0);
      status.textContent=pair.length===2?(sum===9?'Exactly. Now how would you find this pair in a list of 10,000 numbers?':'That adds up to '+sum+'. Select another pair.'):(pair.length===1?'What can you add to '+sum+' to reach 9?':'Select your first number.');
    };
  }
  help.onclick=()=>{
    stage.querySelector('.tip').textContent=tips[hint++];
    help.textContent=hint===tips.length?'All hints shown':'Next hint →';help.disabled=hint===tips.length;
  };
  stage.querySelector('.secondary').onclick=()=>{tutor();stage.querySelector('button').focus();};
}

// Select a skill for a concrete example and a route to the relevant work.
const toolsList=[...document.querySelectorAll('.tool')];
const fieldButtons=[...document.querySelectorAll('.filters button')];
function showTool(b) {
  toolsList.forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
  const key=b.dataset.target;
  const topic=demos[key];
  const routes={projects:['Try the demos','#projects'],tcs:['See my work at TCS','#tcs'],ipser:['See my work at Ipser Labs','#ipser'],about:['About me','#about'],multi:['View project','https://github.com/adityaamitra/Multi-Agent-Personal-Productivity-Assistant'],atari:['View project','https://github.com/adityaamitra/LLM-Agents-Deep-Q-Learning-with-Atari-Game-Freeway-']};
  const [label,url]=topic?['Read about '+topic.title,'/blog/'+key+'/']:routes[key];
  const example=$('#example');
  example.style.setProperty('--ink',b.style.getPropertyValue('--color'));
  example.innerHTML='<div class="skill-label">IN PRACTICE</div><div class="tool-title">'+b.innerHTML+'</div><p>'+esc(b.dataset.example)+'</p><a href="'+offlineRoute(url)+'">'+esc(label)+' →</a>';
}
toolsList.forEach(b=>b.onclick=()=>showTool(b));
fieldButtons.forEach(b=>b.onclick=()=>{
  fieldButtons.forEach(el=>el.setAttribute('aria-pressed',String(b===el)));
  toolsList.forEach(el=>el.hidden=b!==fieldButtons[0] && el.dataset.field!==b.textContent);
  showTool(toolsList.find(el=>!el.hidden));
});
showTool(toolsList[0]);
