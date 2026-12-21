const $ = (selector, root = document) => root.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];

const theme = $('#theme');
function toggleTheme(night) {
  document.documentElement.dataset.theme = night ? 'night' : 'day';
  theme.setAttribute('aria-pressed', night);
  try { localStorage.theme = document.documentElement.dataset.theme; } catch {}
}
toggleTheme(document.documentElement.dataset.theme === 'night');
theme.onclick = () => toggleTheme(theme.getAttribute('aria-pressed') !== 'true');

const menu = $('#menu');
const nav = $('nav');
function toggleMenu(open) {
  nav.classList.toggle('open',open);
  menu.setAttribute('aria-expanded',open);
}
menu.onclick = () => toggleMenu(!nav.classList.contains('open'));
document.addEventListener('click',e => {
  if(!menu.contains(e.target)) toggleMenu(false);
});
document.addEventListener('keydown',e => {
  if(e.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
const sections = all('main section');
const tabs = all('nav a');
function setSection() {
  const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
  const linked = sections.find(s => '#'+s.id === location.hash);
  const lastVisible = linked && linked.getBoundingClientRect().top >= 0 ? linked : sections.at(-1);
  const active = end ? lastVisible : sections.filter(s => s.getBoundingClientRect().top < 165).at(-1);
  tabs.forEach(a => {
    if (a.hash === '#'+active?.id) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll',setSection,{passive:true});
const more = $('.more');
more.onclick = () => {
  const earlier = $('#earlier');
  earlier.hidden = !earlier.hidden;
  more.textContent = earlier.hidden ? 'More news' : 'Less news';
  more.setAttribute('aria-expanded', !earlier.hidden);
};

const viewer = $('#viewer');
const content = $('.dialog-content');
function openViewer(title,html) {
  $('#viewer-title').textContent = title;
  content.innerHTML = html;
  viewer.showModal();
  viewer.scrollTop = 0;
}
$('.close').onclick = () => viewer.close();
viewer.onclick = event => {
  if(event.target === viewer) viewer.close();
};
$('#photo').onclick = () => openViewer('Siqi Luo · 罗思琪', $('#photo').innerHTML);

const venues = {
  NeurIPS: 'Advances in Neural Information Processing Systems',
  CVPR: 'Proceedings of the IEEE/CVF Conference on Computer Vision and Pattern Recognition',
  ICCV: 'Proceedings of the IEEE/CVF International Conference on Computer Vision',
  ICML: 'Proceedings of the 43rd International Conference on Machine Learning',
  IJCV: 'International Journal of Computer Vision',
  DASFAA: 'Database Systems for Advanced Applications'
};
function bibtex(p) {
  const type = p.venue === 'arXiv' ? 'misc' : p.venue === 'IJCV' ? 'article' : 'inproceedings';
  const key = p.authors.split(',')[0].split(' ').at(-1).toLowerCase() + p.year + p.id;
  const fields = {title:'{'+p.title+'}', author:p.authors.split(', ').join(' and '), year:p.year};
  if (type === 'misc') {
    fields.eprint = p.url.split('/').at(-1);
    fields.archivePrefix = 'arXiv';
  } else if (type === 'article') {
    Object.assign(fields,{journal:venues[p.venue],volume:134,number:6,pages:304});
  } else {
    fields.booktitle = venues[p.venue];
    if(p.pages) fields.pages = p.pages;
  }
  if(p.url.startsWith('https://doi.org/')) fields.doi = p.url.slice(16);
  fields.url = p.conference || p.url;
  return '@'+type+'{'+key+',\n'+Object.entries(fields).map(([name,value])=>'  '+name+' = {'+value+'}').join(',\n')+'\n}';
}
function cite(p) {
  const text = bibtex(p);
  openViewer('BibTeX · '+p.short, '<pre></pre><button class="pixel" aria-live="polite">Copy BibTeX</button>');
  $('pre',content).textContent = text;
  const copy = $('button',content);
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(text);
      copy.textContent = 'Copied!';
    } catch {
      const range = document.createRange();
      range.selectNodeContents($('pre',content));
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
      copy.textContent = 'Selected · press Ctrl/Cmd+C';
    }
  };
}
const icons = {
  Paper:'M5 2h9l5 5v15H5z M14 2v6h5 M9 12h6 M9 16h6',
  Code:'m7 6-6 6 6 6 M17 6l6 6-6 6 M14 3l-4 18',
  Project:'M13 3h8v8 M21 3 10 14 M17 14v7H3V7h7',
  Cite:'M3 6h7v7l-4 5H3l3-5H3z M14 6h7v7l-4 5h-3l3-5h-3z',
  Zoom:'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0 M16 16l6 6 M6 10h8 M10 6v8',
  PDF:'M12 2v13 M7 10l5 5 5-5 M4 16v5h16v-5'
};
function icon(key) {
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" d="'+(icons[key] || icons.Project)+'"/></svg>';
}
function buildPaper(p) {
  const article = document.createElement('article');
  const figure = 'assets/papers/' + p.id + (p.id==='st'?'.svg':'.webp') + '?v=method';
  const category = p.venue==='IJCV' ? 'Journal' : p.venue==='arXiv' ? 'Preprint' : 'Conference';
  article.id = p.id;
  article.dataset.type = category;
  const authors = p.authors.split(', ').map((name,i) => {
    const label = name + (i<p.equal ? '*' : '');
    return name==='Siqi Luo' ? '<strong>'+label+'</strong>' : label;
  });
  const links = {Paper:p.url, PDF:p.pdf, Project:p.project, Code:p.code, Preprint:p.preprint, Conference:p.conference};
  const resources = Object.entries(links).filter(([,url]) => url).map(([name,url]) => '<a href="'+url+'">'+icon(name)+name+'</a>').join('');
  article.innerHTML = `
    <button class="preview" aria-label="Preview ${p.short}">
      <img loading="lazy" src="${figure}" alt="${p.figureLabel}">${icon('Zoom')}
    </button>
    <div>
      <span class="venue ${category}">${p.venue} ${p.year}</span>${p.badge ? '<span class="venue highlight">'+p.badge+'</span>' : ''}
      <h3><a href="${p.url}">${p.title}</a></h3>
      <div class="authors"></div>
      <div class="resources">${resources}<button class="cite" aria-label="Cite ${p.short}">${icon('Cite')}Cite</button></div>
    </div>`;
  function showAuthors(expand) {
    const row = $('.authors',article);
    const limit = authors.length>7 ? 5 : authors.length;
    row.innerHTML = authors.slice(0,expand ? authors.length : limit).join(', ');
    if(limit < authors.length) {
      const toggle = document.createElement('button');
      toggle.textContent = expand ? 'Show fewer' : '+'+(authors.length-limit)+' authors';
      toggle.setAttribute('aria-expanded',expand);
      row.append(' ',toggle);
      toggle.onclick = () => {
        showAuthors(!expand);
        $('button',row).focus({preventScroll:true});
      };
    }
  }
  showAuthors(false);
  $('.preview',article).onclick = () => openViewer(p.short+' · '+p.venue+' '+p.year,
    `<figure><a href="${figure}" target="_blank" rel="noopener" aria-label="Open full size method diagram"><img src="${figure}" alt="${p.figureLabel}"></a>
      <figcaption>${p.figureLabel} <a href="${figure}" target="_blank" rel="noopener">Full size ↗</a></figcaption></figure>
      <p>${p.summary}</p><a href="${p.url}">Read paper ↗</a>`);
  $('.cite',article).onclick = () => cite(p);
  $('#papers').append(article);
}
papers.forEach(buildPaper);
const filters = all('#filters button');
function filter(type) {
  filters.forEach(b => b.setAttribute('aria-pressed', b.dataset.type===type));
  all('article').forEach(a => a.hidden = type!=='All' && a.dataset.type!==type);
}
filters.forEach(button => button.onclick = () => filter(button.dataset.type));
all('.news-list a[href^="#"]').forEach(a => a.onclick = () => filter('All'));
function revealPaper() {
  const target = document.getElementById(location.hash.slice(1));
  if (target?.matches('article')) {
    if(target.hidden) filter('All');
    target.scrollIntoView();
  }
}
window.addEventListener('hashchange',revealPaper);
window.addEventListener('hashchange',setSection);
window.addEventListener('load',revealPaper);
setSection();
