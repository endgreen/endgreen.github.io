const $ = selector => document.querySelector(selector);
const root = document.documentElement;

document.title = portfolio.name;
$('#name').textContent = portfolio.name;
$('.profile').src = portfolio.profile || 'profile.svg';
$('.profile').alt = portfolio.name + '’s profile picture';
$('#copyright').textContent = '© ' + new Date().getFullYear() + ' ' + portfolio.name;

// Keep a continuous reading of the line while scaling the visible letters individually.
const taper = $('#taper');
const letters = Array.from(taper.textContent);
const credit = $('.credit');
credit.title = credit.textContent;
const original = taper.cloneNode(true);
original.removeAttribute('id');
original.className = 'sr-only';
taper.before(original);
taper.setAttribute('aria-hidden', 'true');
taper.replaceChildren(...letters.map((letter, index) => {
  const span = document.createElement('span');
  span.style.fontSize = (1 - .84 * (index + 1) / letters.length) + 'em';
  span.textContent = letter;
  return span;
}));

if (portfolio.email) {
  $('#contact').hidden = false;
  $('#contact').href = 'mailto:' + portfolio.email;
}

function theme(dark) {
  root.classList.toggle('dark', dark);
  $('#theme').setAttribute('aria-pressed', String(dark));
}
try { theme(localStorage.getItem('greenend.dark') === 'true'); } catch {}
$('#theme').onclick = () => {
  theme(!root.classList.contains('dark'));
  try { localStorage.setItem('greenend.dark', root.classList.contains('dark')); } catch {}
};

function showInfo(container, game) {
  const metadata = document.createElement('span');
  metadata.className = 'metadata';
  for (const field of ['status', 'genre']) {
    if (!game[field]) continue;
    const label = document.createElement('span');
    label.className = field;
    label.textContent = game[field];
    metadata.append(label);
  }
  if (metadata.childElementCount) container.append(metadata);
  if (game.description) {
    const description = document.createElement('span');
    description.className = 'description';
    description.textContent = game.description;
    container.append(description);
  }
}

function showHome() {
  for (const text of [portfolio.about].flat()) {
    const p = document.createElement('p');
    p.textContent = text;
    $('#bio').append(p);
  }

  const views = document.querySelectorAll('[data-view]');
  function setView(view) {
    for (const button of views) {
      button.setAttribute('aria-pressed', button.dataset.view === view);
    }
    $('#collection').className = view;
  }
  try { if (sessionStorage.getItem('greenend.view') === 'list') setView('list'); } catch {}
  for (const button of views) {
    button.onclick = () => {
      setView(button.dataset.view);
      try { sessionStorage.setItem('greenend.view', button.dataset.view); } catch {}
    };
  }

  for (const game of portfolio.games) {
    const project = document.createElement('a');
    project.className = 'project';
    project.href = '?game=' + encodeURIComponent(game.id);
    project.innerHTML = `
      <span class="cover"><img alt=""></span>
      <span class="summary">
        <span class="title"></span>
        <svg class="open" viewBox="0 0 20 20" aria-hidden="true">
          <path d="M2 10h16m-7-7 7 7-7 7" stroke="currentColor" stroke-width="1.8" fill="none"/>
        </svg>
      </span>
      <span class="game-info"></span>`;
    project.querySelector('img').src = game.cover || game.banner;
    project.querySelector('.title').textContent = game.title;
    showInfo(project.querySelector('.game-info'), game);
    $('#collection').append(project);
  }
}

function showGame(game) {
  $('#home').hidden = true;
  $('#detail').hidden = false;
  document.title = game.title + ' • ' + portfolio.name;
  $('.back').href = location.pathname + '#games';
  $('#game-title').textContent = game.title;
  showInfo($('#detail .game-info'), game);
  $('#banner').src = game.banner;

  for (const {label, url} of game.links ?? []) {
    if (!label || !/^https?:\/\//i.test(url)) continue;
    const link = document.createElement('a');
    link.textContent = label + ' ↗';
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    $('#stores').append(link);
  }

  const shots = (game.screenshots ?? []).map((shot, i) => ({
    src: typeof shot === 'string' ? shot : shot.src,
    alt: shot.alt || game.title + ' screenshot ' + (i + 1)
  }));
  if (!shots.length) {
    $('#screenshots').hidden = true;
    return;
  }

  const viewer = $('#viewer');
  let current = 0;
  function select(index) {
    current = (index + shots.length) % shots.length;
    $('#full-shot').src = shots[current].src;
    $('#full-shot').alt = shots[current].alt;
    $('#counter').textContent = (current + 1) + ' / ' + shots.length;
  }
  shots.forEach((shot, i) => {
    const button = document.createElement('button');
    button.className = 'cover';
    const img = new Image();
    img.src = shot.src;
    img.alt = shot.alt;
    button.append(img);
    button.setAttribute('aria-label', 'Enlarge screenshot ' + (i + 1) + ' — ' + shot.alt);
    button.onclick = () => {
      select(i);
      viewer.showModal();
    };
    $('#gallery').append(button);
  });
  $('#prev').hidden = $('#next').hidden = shots.length === 1;
  $('#prev').onclick = () => select(current - 1);
  $('#next').onclick = () => select(current + 1);
  $('#close').onclick = () => viewer.close();
  viewer.onkeydown = event => {
    if (event.key === 'ArrowLeft') select(current - 1);
    if (event.key === 'ArrowRight') select(current + 1);
  };
  viewer.onclick = event => {
    if (event.target === viewer) viewer.close();
  };
}

const id = new URLSearchParams(location.search).get('game');
const selected = portfolio.games.find(game => game.id === id);
if (selected) showGame(selected);
else showHome();
