"""Run with Python 3 and Markdown 3.9 after adding or editing posts/*.md."""
from pathlib import Path
from datetime import date
from html import escape as e
import json, math, re
import markdown

root=Path(__file__).resolve().parents[1]
site='https://adityamitra.vercel.app'
home=(root/'index.html').read_text()
nav=home[home.index('<header>'):home.index('</header>')+9]
nav=re.sub(r'<button id="term-open".*?</button>', '',nav,flags=re.S).replace('href="#','href="/#').replace('href="/blog/"','href="/blog/" aria-current="page"')
nav="\n".join(line.rstrip() for line in nav.splitlines())
base=home[home.index('<meta name="google-site-verification"'):home.index('<link rel="canonical"')]
icons='\n'.join(re.findall(r'<link rel="(?:icon|apple-touch-icon)"[^>]*>',home))
footer=home[home.index('<footer class="wrap bottom">'):home.index('</footer>',home.index('<footer class="wrap bottom">'))+9]
footer=re.sub('<button id="footer-term">.*?</button>','',footer)
entries=[]
for path in sorted((root/'posts').glob('*.md')):
    slug=path.stem
    assert re.fullmatch('[a-z0-9-]+',slug)
    meta,body=path.read_text().split('\n',1)
    p=json.loads(meta)
    md=markdown.Markdown(extensions=['fenced_code','toc','tables'])
    text=md.convert(body)
    text=text.replace('<!-- interactive -->',f'<div class="experiment" data-experiment="{slug}"></div>')
    published=date.fromisoformat(p['date'])
    p.update(slug=slug,url='/blog/'+slug+'/',html=text,toc=md.toc_tokens,stamp=published.strftime('%b %d, %Y'),minutes=math.ceil(len(body.split())/200))
    entries.append(p)
entries.sort(key=lambda p:p['date'],reverse=True)
def shell(title,summary,url,inner,meta=''):
    path=root/url.strip('/')/'index.html'
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(f'''<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)} | Aditya Mitra</title><meta name="description" content="{e(summary)}">
<link rel="canonical" href="{site}{url}">
<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(summary)}">
<meta property="og:image" content="{site}/images/boston.webp"><meta property="og:url" content="{site}{url}">
<meta name="theme-color" content="#0e0e16">
{icons}
{base}{meta}
<link rel="stylesheet" href="/portfolio.css"><link rel="stylesheet" href="/journal.css">
</head><body id="home"><div id="progress-bar" aria-hidden="true"></div><a class="skip" href="#reading">Skip to content</a>
{nav}
<main id="reading">{inner}</main>
{footer}
<script src="/shared.js"></script><script src="/journal.js"></script></body></html>''')
def row(p,small=False):
    return f'''<a class="entry {p['slug']}" href="{p['url']}"><span class="illustration" aria-hidden="true"></span>
    <div><small>{e(p['project'])} <span>· {p['minutes']} min read</span></small><h3>{e(p['title'])}</h3>{'' if small else '<p>'+e(p['summary'])+'</p>'}</div><span class="go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"/></svg></span></a>'''
short=''.join(row(p,True) for p in entries[:3])
home=re.sub(r'<!-- posts-start -->.*?<!-- posts-end -->','<!-- posts-start -->'+short+'<!-- posts-end -->',home,flags=re.S)
(root/'index.html').write_text(home)
summary='Project write-ups on learning software, AI evaluation and workflow automation by Aditya Mitra.'
shell('Engineering blog',summary,'/blog/',f'''<div class="wrap journal">
<section class="banner"><small>ADITYA MITRA / BLOG</small><h1>Engineering notes<span>.</span></h1><p>Decisions, bugs and open questions from the software I build.</p></section>
<div class="article-list"><div class="heading"><h2>All articles</h2><label class="find"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input type="search" aria-label="Search articles" placeholder="Search articles"></label></div>
{''.join(row(p) for p in entries)}<p id="empty" role="status" hidden>No matching posts. Try a project name or clear the search.</p></div></div>''')
for i,p in enumerate(entries):
    url=p['url']
    toc=''.join(f'<a href="#{item["id"]}">{e(item["name"])}</a>' for item in p['toc'])
    repo=f'https://github.com/{p["source"]}'
    sources=''.join(f'<li><a target="_blank" rel="noopener" href="{repo}/blob/{p["revision"]}/{link}">{e(name)}</a></li>' for name,link in p['files'])
    ld=json.dumps(dict({"@context":"https://schema.org","@type":"BlogPosting"},headline=p['title'],datePublished=p['date'],description=p['summary'],author={"@type":"Person","name":"Aditya Mitra","url":site},url=site+url))
    shell(p['title'],p['summary'],url,f'''<div class="wrap journal article">
    <a href="/blog/" class="back">← All articles</a>
    <div class="article-head {p['slug']}"><div><small>{e(p['project'])} / {e(p['category'])}</small>
    <h1>{e(p['title'])}</h1><div class="byline"><img width="36" height="36" alt="" src="/images/aditya.jpg">Aditya Mitra <span>·</span> {p['stamp']} <span>·</span> {p['minutes']} min read</div></div>
    <span class="illustration" aria-hidden="true"></span></div>
    <div class="reading-grid">
     <aside><details class="contents" open><summary>On this page</summary>{toc}<a href="#sources">Source code</a></details><button class="share">Copy article link</button></aside>
     <article class="prose">{p['html']}
      <section id="sources"><h2>Source code</h2><p>Explore the version discussed here on <a href="{repo}/tree/{p['revision']}" target="_blank" rel="noopener">GitHub at {p['revision'][:7]}</a>.</p><ul>{sources}</ul></section>
      <div class="read-next"><small>READ NEXT</small>{row(entries[(i+1)%len(entries)],True)}</div>
     </article>
    </div></div>''',f'<meta property="og:type" content="article"><script type="application/ld+json">{ld}</script>')
urls=['/','/blog/']+[p['url'] for p in entries]
(root/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join('  <url><loc>'+site+url+'</loc></url>\n' for url in urls)+'</urlset>\n')
