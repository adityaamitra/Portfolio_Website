// Keep authored case studies independent of GitHub availability.
(() => {
  const archive = document.querySelector('.archive');
  const owner = 'adityaamitra';
  const selected = new Map([
    ['bedtime-story-generator', ['Bedtime Story Generator', 'A storyteller drafts a story, a second model reviews it, and a revision loop uses that feedback.']],
    ['greenhouse-job-agent', ['Greenhouse Job Agent', 'Matches job postings to résumés and tracks applications in one dashboard.']],
    ['career_tracker', ['Career Tracker', 'A single-page dashboard for applications, study plans and upcoming events.']]
  ]);
  const status = document.querySelector('#freshness');
  function render(repos, live) {
    const rows = repos.filter(r => !r.fork && !r.archived && !r.private &&
      /^[\w.-]+$/.test(r.name) && !['.', '..'].includes(r.name) &&
      (selected.has(r.name.toLowerCase()) || r.topics?.includes('portfolio')) &&
      !['portfolio_website',owner].includes(r.name.toLowerCase()) &&
      !PROJECTS.some(p => p.repo.toLowerCase().endsWith('/'+r.name.toLowerCase())))
      .sort((a,b) => Date.parse(b.pushed_at)-Date.parse(a.pushed_at))
      .map(r => {
        const [title, description] = selected.get(r.name.toLowerCase()) || [r.name, r.description];
        const link = document.createElement('a');
        link.className = 'repo';
        link.href = 'https://github.com/' + owner + '/' + r.name;
        link.target = '_blank';
        link.rel = 'noopener';
        const copy = document.createElement('div');
        const heading = document.createElement('strong');
        heading.textContent = title + ' ↗';
        const body = document.createElement('small');
        body.textContent = description || r.language || 'GitHub repository';
        const date = document.createElement('time');
        date.dateTime = r.pushed_at;
        date.textContent = 'Pushed ' + new Date(r.pushed_at).toLocaleDateString('en-US', {month:'short',year:'numeric',timeZone:'UTC'});
        copy.append(heading,body);
        link.append(copy,date);
        return link;
      });
    document.querySelector('#recent').replaceChildren(...rows);
    status.textContent = !rows.length ? 'No additional repositories to show.' :
      live ? 'Updated from public GitHub repositories.' : 'Showing saved GitHub projects.';
  }
  async function load(url) {
    const res = await fetch(url,{signal:AbortSignal.timeout(5000),credentials:'omit'});
    if (!res.ok) throw Error(res.status);
    const data = await res.json();
    if (!Array.isArray(data)) throw Error('Invalid repository list');
    return data;
  }
  archive.addEventListener('toggle',async () => {
    if (!archive.open || archive.dataset.loaded) return;
    archive.dataset.loaded = 'true';
    status.textContent = 'Loading projects…';
    try {render(await load('/data/github.json'),false);}
    catch {status.textContent = 'Checking GitHub…';}
    try {
      const repos = [];
      for (let page=1; page<=5;page++) {
        const batch = await load('https://api.github.com/users/'+owner+'/repos?type=owner&sort=pushed&per_page=100&page='+page);
        repos.push(...batch);
        if(batch.length < 100) break;
      }
      render(repos,true);
    } catch {
      if(!document.querySelector('.repo')) status.textContent='GitHub unavailable. Use the View GitHub link above.';
    }
  });
})();
