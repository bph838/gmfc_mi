// App bootstrap: let the user pick or drop a members CSV, build navigation,
// render the selected view.

import { loadMembersFile, REQUIRED_COLUMNS } from './data.js';
import { views } from './views.js';

const nav = document.getElementById('nav');
const main = document.getElementById('main');
const sourceInfo = document.getElementById('source-info');
const chooseBtn = document.getElementById('choose-file');
const fileInput = document.getElementById('file-input');
const dropOverlay = document.getElementById('drop-overlay');

let dataset = null;
let currentView = (location.hash.slice(1) || views[0].id);

function renderNav() {
  nav.replaceChildren(
    ...views.map((v) => {
      const a = document.createElement('a');
      a.href = `#${v.id}`;
      a.textContent = v.title;
      if (v.id === currentView) a.classList.add('active');
      return a;
    })
  );
  nav.hidden = !dataset;
}

/** Landing panel shown until a valid file is loaded. Optionally shows a rejection message. */
function renderDropZone(errorMessage) {
  const zone = document.createElement('button');
  zone.type = 'button';
  zone.className = 'dropzone';
  zone.innerHTML =
    '<strong>Drop a members CSV here</strong><span>or click to choose a file</span>';
  zone.addEventListener('click', () => fileInput.click());

  const hint = document.createElement('p');
  hint.className = 'muted';
  hint.textContent =
    `Use the membership export (.csv). It must include: ${REQUIRED_COLUMNS.join(', ')}. ` +
    'The file is read in your browser only and is not uploaded or saved.';

  const children = [];
  if (errorMessage) {
    const err = document.createElement('p');
    err.className = 'error';
    err.setAttribute('role', 'alert');
    err.textContent = errorMessage;
    children.push(err);
  }
  const landing = document.createElement('div');
  landing.className = 'landing';
  landing.append(...children, zone, hint);
  main.classList.add('is-landing');
  main.replaceChildren(landing);
}

function renderView() {
  renderNav();
  if (!dataset) return renderDropZone();
  const view = views.find((v) => v.id === currentView) || views[0];
  const heading = document.createElement('h2');
  heading.textContent = view.title;
  main.classList.remove('is-landing');
  main.replaceChildren(heading, view.render(dataset));
}

async function loadFile(file) {
  try {
    const next = await loadMembersFile(file);
    dataset = next;
    sourceInfo.textContent =
      `${dataset.file} · ${dataset.members.length} records · modified ${dataset.modified.toLocaleString('en-GB')}`;
    chooseBtn.textContent = 'Load another file';
    renderView();
  } catch (err) {
    // A rejected file never replaces data that is already loaded.
    if (dataset) {
      alert(`File rejected: ${err.message}`);
    } else {
      renderNav();
      renderDropZone(err.message);
    }
  }
}

chooseBtn.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => {
  const [file] = fileInput.files;
  fileInput.value = ''; // allow re-selecting the same file
  if (file) loadFile(file);
});

// Drag and drop anywhere on the page.
let dragDepth = 0;
const hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
window.addEventListener('dragenter', (e) => {
  if (!hasFiles(e)) return;
  e.preventDefault();
  dragDepth++;
  dropOverlay.hidden = false;
});
window.addEventListener('dragover', (e) => {
  if (!hasFiles(e)) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = 'copy';
});
window.addEventListener('dragleave', (e) => {
  if (!hasFiles(e)) return;
  dragDepth = Math.max(0, dragDepth - 1);
  if (!dragDepth) dropOverlay.hidden = true;
});
window.addEventListener('drop', (e) => {
  if (!hasFiles(e)) return;
  e.preventDefault();
  dragDepth = 0;
  dropOverlay.hidden = true;
  const files = [...e.dataTransfer.files];
  if (files.length > 1) {
    const msg = 'Please drop a single CSV file.';
    return dataset ? alert(msg) : renderDropZone(msg);
  }
  if (files[0]) loadFile(files[0]);
});

window.addEventListener('hashchange', () => {
  currentView = location.hash.slice(1) || views[0].id;
  renderView();
});

renderView();
