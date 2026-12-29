const form = document.querySelector('#editor');
const result = document.querySelector('#result');
const draft = JSON.parse(JSON.stringify(portfolio));
const idFields = new Map();

function element(parent, tag, text = '', className = '') {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = className;
  parent.append(el);
  return el;
}

function action(parent, text, run, className) {
  const button = element(parent, 'button', text, className);
  button.type = 'button';
  button.onclick = () => {
    result.textContent = '';
    run();
  };
}

function field(parent, label, record, key, type = 'text', required = false) {
  const wrapper = element(parent, 'label', label);
  const input = element(wrapper, type === 'textarea' ? 'textarea' : type === 'status' ? 'select' : 'input');
  if (type === 'status') {
    for (const name of ['', 'Full game', 'In development', 'Jam game']) {
      input.add(new Option(name || 'No label', name));
    }
  } else if (type === 'textarea') {
    input.rows = key === 'about' ? 5 : 2;
  } else {
    input.type = type;
    if (type === 'url') {
      input.pattern = 'https?://.+';
      input.placeholder = 'https://';
    }
  }
  input.required = required;
  input.value = record[key] ?? '';
  input.oninput = () => {
    record[key] = input.value.trim();
    result.textContent = '';
  };
  return input;
}

const profile = document.querySelector('#profile');
field(profile, 'Name', draft, 'name', 'text', true);
field(profile, 'Public contact email (optional)', draft, 'email', 'email');
field(profile, 'Profile image', draft, 'profile', 'text', true);
draft.about = [draft.about].flat().join('\n\n');
field(profile, 'About me (leave a blank line between paragraphs)', draft, 'about', 'textarea', true);

function items(parent, entries, title, addLabel, fields) {
  element(parent, 'h3', title);
  const rows = element(parent, 'div');
  function append(entry) {
    const row = element(rows, 'div', '', 'row');
    for (const [label, key, type, required] of fields) field(row, label, entry, key, type, required);
    action(row, 'Remove', () => {
      entries.splice(entries.indexOf(entry), 1);
      row.remove();
    }, 'remove');
  }
  entries.forEach(append);
  action(parent, addLabel, () => {
    const entry = {};
    entries.push(entry);
    append(entry);
    rows.lastElementChild.querySelector('input').focus();
  });
}

function addGame(game) {
  const panel = element(document.querySelector('#games'), 'details');
  const summary = element(panel, 'summary', game.title || 'New game');
  const row = element(panel, 'div', '', 'row');
  const title = field(row, 'Title', game, 'title', 'text', true);
  title.addEventListener('input', () => { summary.textContent = title.value || 'New game'; });
  const id = field(row, 'Page ID (unique, like sprout-run)', game, 'id', 'text', true);
  id.pattern = '[a-z0-9]+(-[a-z0-9]+)*';
  id.title = 'Use lowercase letters, digits and single hyphens.';
  idFields.set(game, id);
  const meta = element(panel, 'div', '', 'row');
  field(meta, 'Genre', game, 'genre');
  field(meta, 'Status', game, 'status', 'status');
  field(panel, 'Short description', game, 'description', 'textarea');
  field(panel, 'Banner image', game, 'banner', 'text', true);
  field(panel, 'Separate cover image (optional)', game, 'cover');
  game.screenshots = (game.screenshots || []).map(shot => typeof shot === 'string' ? {src:shot} : shot);
  items(panel, game.screenshots, 'Screenshots', '+ Add screenshot', [
    ['Image path', 'src', 'text', true], ['Image description', 'alt', 'text', false]
  ]);
  items(panel, game.links ??= [], 'Store links', '+ Add store link', [
    ['Store name', 'label', 'text', true], ['Game URL', 'url', 'url', true]
  ]);
  const actions = element(panel, 'div', '', 'actions');
  action(actions, 'Move to first', () => {
    draft.games.splice(draft.games.indexOf(game), 1);
    draft.games.unshift(game);
    panel.parentNode.prepend(panel);
    summary.focus();
  });
  action(actions, 'Remove game', () => {
    if (!confirm('Remove this game from your draft?')) return;
    draft.games.splice(draft.games.indexOf(game), 1);
    idFields.delete(game);
    panel.remove();
  }, 'remove');
  return panel;
}

draft.games.forEach(addGame);
document.querySelector('#add').onclick = () => {
  const game = {};
  draft.games.push(game);
  const panel = addGame(game);
  panel.open = true;
  panel.querySelector('input').focus();
  result.textContent = '';
};

function check() {
  const ids = new Set();
  for (const [game, field] of idFields) {
    field.setCustomValidity(ids.has(game.id) ? 'Choose a unique ID for this game.' : '');
    ids.add(game.id);
  }
  const first = form.querySelector(':invalid');
  if (first) {
    const panel = first.closest('details');
    if (panel) panel.open = true;
    first.reportValidity();
    return false;
  }
  return true;
}
form.noValidate = true;
function source() {
  const content = {...draft, about: draft.about.split(/\n\s*\n/).filter(Boolean)};
  return 'const portfolio = ' + JSON.stringify(content, null, 2) + ';\n';
}
form.onsubmit = event => {
  event.preventDefault();
  if (!check()) return;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([source()], {type:'text/javascript'}));
  link.download = 'portfolio.js';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  result.textContent = 'Replace portfolio.js with the downloaded file. Keep the exact filename.';
};
document.querySelector('#copy').onclick = async () => {
  if (!check()) return;
  try {
    await navigator.clipboard.writeText(source());
    result.textContent = 'Copied. Open portfolio.js on GitHub, click the pencil, replace all the text and commit.';
  } catch {
    result.textContent = 'Clipboard unavailable. Use Download portfolio.js instead.';
  }
};
