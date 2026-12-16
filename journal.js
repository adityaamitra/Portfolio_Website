// Each post includes a small, local illustration of the behavior it discusses.
function mountArticle(root){
  const contents=root.querySelector(".contents");
  if(contents)contents.open=!matchMedia("(max-width:850px)").matches;
  const find=root.querySelector('input[type=search]');
  if(find)find.oninput=()=>{
    const query=find.value.trim().toLowerCase();
    const rows=[...root.querySelectorAll('.entry')];
    rows.forEach(link=>link.hidden=!link.textContent.toLowerCase().includes(query));
    root.querySelector('#empty').hidden=rows.some(link=>!link.hidden);
  };
  const share=root.querySelector('.share');
  if(share){
    if(window.IS_PREVIEW)share.hidden=true;
    share.onclick=async()=>{
      try { await navigator.clipboard.writeText(location.origin+location.pathname); share.textContent='Link copied ✓'; }
      catch { share.textContent='Copy the URL in your address bar'; }
    };
  }
  const el=root.querySelector('.experiment');
  if(!el)return;
  if(el.dataset.experiment==='bytescroll'){
    el.innerHTML='<small>TRY IT / REVIEW SCHEDULE</small><div class="schedule" aria-live="polite"></div><div class="choices"><button>Got it right</button><button>Missed it</button><button>Reset</button></div>';
    let gap=0,day=0,n=0;
    function show(){
      el.querySelector('.schedule').innerHTML='<strong>Day '+day+'</strong>'+(n?'Next review in '+gap+' day'+(gap===1?'':'s')+' · Day '+(day+gap):'First attempt. How did it go?');
    }
    show();
    el.querySelectorAll('button').forEach((button,i)=>button.onclick=()=>{
      if(i===2){gap=day=n=0;}
      else {day+=gap;gap=i===1?1:Math.max(3,Math.min(30,gap*2));n++;}
      show();
    });
  }
  if(el.dataset.experiment==='somethingai'){
    el.innerHTML='<small>TRY IT / FOLLOW THE PATH</small><div class="choices"><button>Object</button><button>Text</button><button>Nested</button><button>Empty list</button></div><div aria-live="polite"><pre></pre><p></p></div>';
    const options=[
      ['{"location":"Allston"}','output.location','The field resolves to Allston.'],
      ['"{\\"location\\":\\"Allston\\"}"','output.location','The output is text. Parse the JSON before accessing a field.'],
      ['{"lead":{"location":"Allston"}}','output.location','Missing key. The value is under output.lead.location.'],
      ['{"messages":[]}','output.messages.0.id','The array is empty. Check its length before reading the first ID.']
    ];
    selectExample(el,options,([value,path,msg])=>{
      el.querySelector('pre').textContent=value+'\n→ '+path;
      el.querySelector('p').textContent=msg;
    });
  }
  if(el.dataset.experiment==='algosensei'){
    el.innerHTML='<small>TRY IT / REVIEW A HINT</small><div class="choices"><button>Hint A</button><button>Hint B</button><button>Hint C</button></div><div aria-live="polite"><blockquote></blockquote><p></p></div>';
    selectExample(el,[
      ['Use a hash map.','Gives away the choice of data structure. The rule check flags this phrasing.'],
      ['What would have to go with a two to make nine?','A good first question. It helps the student find a relationship while leaving storage and lookup open.'],
      ['Record each value and its position. Before recording the next number, look up its complement.','Almost the entire method is here. Keyword checks alone could miss this kind of giveaway.']
    ],([hint,why])=>{
      el.querySelector('blockquote').textContent='“'+hint+'”';
      el.querySelector('p').textContent=why;
    });
  }
}
function selectExample(el,examples,render){
  const buttons=el.querySelectorAll('button');
  buttons.forEach((b,i)=>b.onclick=()=>{
    buttons.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    render(examples[i]);
  });
  buttons[0].click();
}
if(document.querySelector('#reading'))mountArticle(document.querySelector('#reading'));

// Follow the current section as the reader moves through the post.
function markSection(){
  const links=document.querySelectorAll('#reading .contents a');
  let current=null;
  for(const link of links){
    const section=document.getElementById(link.hash.slice(1));
    if(section && section.getBoundingClientRect().top<=125)current=link;
  }
  for(const link of links){
    if(link===current)link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
}
addEventListener('scroll',markSection,{passive:true});
markSection();
