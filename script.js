// Import translations
import { uiTranslations } from "./translations/uiTranslations.js";
import { changelogTranslations } from "./translations/changelog.js";

// Notes data structure
let notes = JSON.parse(localStorage.getItem('notes')) || [];
let currentNoteId;
let trash = JSON.parse(localStorage.getItem('trash')) || [];
const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;

// DOM elements
const noteTitle = document.getElementById('noteTitle');
const textArea = document.getElementById('textArea');
const charCounter = document.getElementById('charCounter');
const noteTitleInfo = document.getElementById('noteTitleInfo');

// Render all notes
function renderNotes() {
  const list = document.getElementById('notesList');
  list.innerHTML = "";

  notes.forEach(note => {
    const li = document.createElement('li');
    if (note.id === currentNoteId) {
      li.classList.add('active');
    }

    const titleSpan = document.createElement('span');
    titleSpan.textContent = note.title;
    titleSpan.onclick = () => openNote(note.id);

    li.appendChild(titleSpan);
    list.appendChild(li);
  });

  const delList = document.getElementById('deletedNotesList');
  delList.innerHTML = "";

  if (trash.length === 0) {
    const emptyMessage = document.createElement('p');
    emptyMessage.dataset.i18n = 'trashEmpty';
    emptyMessage.textContent = translate('trashEmpty');

    delList.appendChild(emptyMessage);
  } else {
    trash.forEach(note => {
      const li = document.createElement('li');
      if (note.id === currentNoteId) {
        li.classList.add('active');
      }

      const titleSpan = document.createElement('span');
      titleSpan.textContent = note.title;
      titleSpan.onclick = () => openNote(note.id, true);

      li.appendChild(titleSpan);
      delList.appendChild(li);
    });
  }
}

// Open a note
function openNote(id, fromTrash = false) {
  const source = fromTrash ? trash : notes;
  const note = source.find(n => n.id === id);
  if (note) {
    currentNoteId = id;
    localStorage.setItem('noteId', currentNoteId);

    noteTitle.value = note.title;
    textArea.value = note.content;
    noteTitleInfo.textContent = `Название: ${note.title}`;

    charCount();
    noteButtons();
  } if (source === trash) {
    trashButtons();
  }
}

function noteButtons() {
  saveButton.classList.remove('hidden');
  trashButton.classList.remove('hidden');
  restoreButton.classList.add('hidden');
  deleteButton.classList.add('hidden');
  closeButton.classList.remove('hidden');
}

function trashButtons() {
  saveButton.classList.add('hidden');
  trashButton.classList.add('hidden');
  restoreButton.classList.remove('hidden');
  deleteButton.classList.remove('hidden');
  closeButton.classList.remove('hidden');
}

function hideActionButtons() {
  saveButton.classList.add('hidden');
  trashButton.classList.add('hidden');
  restoreButton.classList.add('hidden');
  deleteButton.classList.add('hidden');
  closeButton.classList.add('hidden');
}

// Close note
const closeButton = document.getElementById('closeButton');
closeButton.addEventListener('click', closeNote);
function closeNote() {
  const title = noteTitle.value;
  const content = textArea.value;

  if (title || content) {
    showToast(translate('noteClosed'));
    hideActionButtons();
  } else {
    showToast(translate('nothingToClose'));
    return;
  }

  currentNoteId = null;
  localStorage.removeItem('noteId');

  noteTitle.value = "";
  textArea.value = "";
  noteTitleInfo.textContent = translate('untitledNote');
}

// Save note
const saveButton = document.getElementById('saveButton');
saveButton.addEventListener('click', saveNote);
function saveNote() {
  const title = noteTitle.value;
  const content = textArea.value;

  if (!title && !content) {
    showToast(translate('nothingToSave'));
    return;
  } else if (!title) {
    showToast(translate('noTitleToSave'));
    return;
  } else if (!content) {
    showToast(translate('noContentToSave'));
    return;
  }

  if (currentNoteId) {
    for (let i = 0; i < notes.length; i++) {
      if (notes[i].id === currentNoteId) {
        notes[i].title = title;
        notes[i].content = content;
      };
    }
  } else {
    const id = Date.now();
    notes.push({
      id,
      title,
      content
    });
  }

  localStorage.setItem('notes', JSON.stringify(notes));
  showToast(translate('noteSaved'));
  renderNotes();
  charCount();
}

// Move to trash
const trashButton = document.getElementById('trashButton');
trashButton.addEventListener('click', () => moveToTrash(currentNoteId));
function moveToTrash(id) {
  const noteToDelete = notes.find(n => n.id === id);
  if (!noteToDelete) {
    showToast(translate('nothingToDelete'));
    return;
  }

  notes = notes.filter(n => n.id !== id);
  localStorage.setItem('notes', JSON.stringify(notes));

  const now = Date.now();
  trash.push({
    ...noteToDelete,
    deleteAt: now,
    expiresAt: now + THIRTY_DAYS
  });
  localStorage.setItem('trash', JSON.stringify(trash));

  if (currentNoteId === id) {
    currentNoteId = null;
    localStorage.removeItem('noteId');
    noteTitle.value = "";
    textArea.value = "";

    hideActionButtons();
    charCount();
  }

  showToast(translate('noteMovedToTrash'));
  renderNotes();
}

// Restore note
const restoreButton = document.getElementById('restoreButton');
restoreButton.addEventListener('click', () => restoreNote(currentNoteId));
function restoreNote(id) {
  const noteToRestore = trash.find(n => n.id === id);
  if (!noteToRestore) {
    showToast(translate('nothingToRestore'));
    return;
  }

  notes.push({
    id: noteToRestore.id,
    title: noteToRestore.title,
    content: noteToRestore.content
  })

  trash = trash.filter(n => n.id !== id);
  localStorage.setItem('notes', JSON.stringify(notes));
  localStorage.setItem('trash', JSON.stringify(trash));

  noteButtons();
  showToast(translate('noteRestored'));
  renderNotes();
}

// Delete note
const deleteButton = document.getElementById('deleteButton');
deleteButton.addEventListener('click', () => deleteNote(currentNoteId));
function deleteNote(id) {
  const noteToDelete = trash.find(n => n.id === id);
  if (!noteToDelete) {
    showToast(translate('nothingToDelete'));
    return;
  }

  trash = trash.filter(n => n.id !== id);
  localStorage.setItem('trash', JSON.stringify(trash));

  noteTitle.value = "";
  textArea.value = "";

  hideActionButtons();
  showToast(translate('noteDeleted'));
  renderNotes();
}

// Purge expired trashed notes
function cleanTrash() {
  trash = trash.filter(note => {
    return Date.now() < note.expiresAt;
  });

  localStorage.setItem('trash', JSON.stringify(trash));
}

// Show a toast notification
function showToast(text) {
  const el = document.getElementById('toast');  
  el.textContent = text;
  el.classList.add('show');

  setTimeout(() => {
    el.classList.remove('show');
  }, 2000);
}

// Clipboard toasts (Ctrl + C/V/X)
document.addEventListener('copy', () => {
  showToast(translate('textCopy'));
});
document.addEventListener('paste', () => {
  showToast(translate('textPaste'));
});
document.addEventListener('cut', () => {
  showToast(translate('textCut'));
});

// Undo toast (Ctrl + Z)
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.code === 'KeyZ') {
    showToast(translate('undoAction'));
    e.preventDefault();
  }
});

// Search menu (under development)
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.code === 'KeyF') {
    showToast(translate('textFind'));
    e.preventDefault();
  }
});

// Highlight search matches (under development)
function highlight(query) {
  let text = textArea.innerText;
  const regex = new RexExp(query, "gi");

  if (!query) {
    editor.innerHTML = text;
    return;
  }

  textArea.innerHTML = text.replace(regex, match => {
    return `<mark>${match}</mark>`;
  });
}

// Settings overlay
const settingsButton = document.getElementById('settingsButton');
const settingsOverlay = document.getElementById('settingsOverlay');
settingsButton.addEventListener('click', () => {
  changelogOverlay.classList.remove('active');
  translateOverlay.classList.remove('active');
  infoOverlay.classList.remove('active');
  settingsOverlay.classList.toggle('active');
});

// Toggle dark theme
const themeButton = document.getElementById('themeButton');
themeButton.addEventListener('click', switchTheme);
function switchTheme() {
  document.documentElement.classList.toggle('dark');
  localStorage.setItem('theme', document.documentElement.classList.contains('dark') ? 'dark' : 'light');

  const icon = document.getElementById('themeIcon');
  icon.src = document.documentElement.classList.contains('dark')
    ? "images/sun.svg"
    : "images/moon.svg";
}

// Translate dropdown
const translateButton = document.getElementById('translateButton');
const translateOverlay = document.getElementById('translateOverlay');
translateButton.addEventListener('click', () => {
  translateOverlay.classList.toggle('active');
  changelogOverlay.classList.remove('active');
  infoOverlay.classList.remove('active');
});

// Define note title
noteTitle.addEventListener('input', defineNoteTitle);
function defineNoteTitle() {
  const title = noteTitle.value.trim();
  if (title) {
    noteTitleInfo.textContent = `${translate('titleLabel')}${title}`;
  } else {
    noteTitleInfo.textContent = translate('noTitleLabel');
  }
}

// Character counter
textArea.addEventListener('input', charCount);
function charCount() {
  const count = textArea.value.length;
  charCounter.textContent = translate('charCounter') + count;
}

// Changelog overlay
const changelogButton = document.getElementById('changelogButton');
const changelogOverlay = document.getElementById('changelogOverlay');
changelogButton.addEventListener('click', () => {
  changelogOverlay.classList.toggle('active');
  translateOverlay.classList.remove('active');
  infoOverlay.classList.remove('active');
});

// Versions in changelog overlay
function updateChangelogVersion() {
  document.querySelectorAll('.changelogVersion').forEach(el => {
    el.dataset.version ??= el.textContent.trim();
    el.textContent = `${translate('changelogVersion')} ${el.dataset.version}`;
  });
}

// Trash overlay
const trashPanelButton = document.getElementById('trashPanelButton');
const trashOverlay = document.getElementById('trashOverlay');
trashPanelButton.addEventListener('click', () => {
  trashOverlay.classList.toggle('active');
});

// Info overlay
const infoButton = document.getElementById('infoButton');
const infoOverlay = document.getElementById('infoOverlay');
infoButton.addEventListener('click', () => {
  infoOverlay.classList.toggle('active');
  trashOverlay.classList.remove('active');
  changelogOverlay.classList.remove('active');
  translateOverlay.classList.remove('active');
});

// Hide overlays on textarea focus
const overlays = [
  trashOverlay,
  changelogOverlay,
  translateOverlay,
  settingsOverlay,
  infoOverlay
];

function closeOverlays() {
  for (const overlay of overlays) {
    overlay.classList.remove('active')
  }
}

textArea.addEventListener('focus', closeOverlays);
noteTitle.addEventListener('focus', closeOverlays);

// Default language
let currentLang = localStorage.getItem('lang') || 'en';
function translate(key) {
  return uiTranslations[currentLang][key] || key;
}
function translateChangelog(key) {
  return changelogTranslations[currentLang][key] || key;
}

// Language selection
document.querySelectorAll('button[name="language"]').forEach(button => {
  button.addEventListener('click', (e) => {
    const lang = e.target.value;
    changeLanguage(lang);
  });
});

// Update text content for selected language
function updateTexts() {
  // Simple text content
  document.querySelectorAll('[data-i18n]').forEach(el => {
    el.textContent = translate(el.dataset.i18n);
  });

  // Placeholder text content
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    el.placeholder = translate(el.dataset.i18nPlaceholder);
  });

  // Changelog entries
  document.querySelectorAll('.changelog li').forEach(el => {
    const key = el.dataset.i18n;
    el.textContent = translateChangelog(key);
  });
}

// Change language and save the preference
function changeLanguage(lang) {
  currentLang = lang;
  localStorage.setItem('lang', lang);

  updateTexts();
  charCount();
  updateChangelogVersion()
  defineNoteTitle();
}

// Load saved data on page load
document.addEventListener('DOMContentLoaded', () => {
  const theme = localStorage.getItem('theme');
  const icon = document.getElementById('themeIcon');
  icon.src = theme === 'dark'
    ? "images/sun.svg"
    : "images/moon.svg"

  // Icons preloading
  const preload = (src) => {
    const img = new Image();
    img.src = src;
  };

  // Load current note
  const savedId = localStorage.getItem('noteId');
  notes = JSON.parse(localStorage.getItem('notes')) || [];
  if (savedId) {
    const savedNoteId = Number(savedId);
    const note = notes.find(n => n.id === savedNoteId);
    const trashedNote = trash.find(n => n.id === savedNoteId);

    if (note) {
      currentNoteId = note.id;
      noteTitle.value = note.title;
      textArea.value = note.content;
      noteTitleInfo.textContent = `${translate('titleLabel')}${title}`;
      noteButtons();
    } else if (trashedNote) {
      currentNoteId = trashedNote.id;
      noteTitle.value = trashedNote.title;
      textArea.value = trashedNote.content;
      noteTitleInfo.textContent = `${translate('titleLabel')}${title}`;
      trashButtons();
    } else {
      localStorage.removeItem('noteId');
      hideActionButtons();
    }
  } else {
    hideActionButtons();
  }

  renderNotes();
  charCount();
  preload("images/sun.svg");
  preload("images/moon.svg");
});

// Initialize UI translations
updateTexts();
updateChangelogVersion();
defineNoteTitle();
cleanTrash();