// js/dashboard.js — populated in later tasks

// Storage keys
const KEYS = {
  TASKS: 'pd_tasks',
  LINKS: 'pd_links',
  NAME:  'pd_username',
  THEME: 'pd_theme'
};

// Storage module
const Storage = {
  available: false,

  init() {
    try {
      const probe = '__pd_probe__';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      Storage.available = true;
    } catch (e) {
      Storage.available = false;
      const banner = document.createElement('div');
      banner.id = 'storage-warning';
      banner.setAttribute('role', 'alert');
      banner.style.cssText =
        'background:#b00;color:#fff;padding:0.75rem 1rem;text-align:center;font-size:1rem;';
      banner.textContent =
        'Warning: Local Storage is unavailable in this browser context. Your data will not be saved.';
      document.body.insertBefore(banner, document.body.firstChild);
    }
  },

  save(key, value) {
    if (!Storage.available) return;
    localStorage.setItem(key, JSON.stringify(value));
  },

  load(key) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }
};

// Theme module
const Theme = {
  current: 'light',

  init() {
    const saved = Storage.load(KEYS.THEME);
    Theme.current = saved === 'dark' ? 'dark' : 'light';
    Theme.apply(Theme.current);
  },

  apply(theme) {
    document.documentElement.dataset.theme = theme;
  },

  toggle() {
    Theme.current = Theme.current === 'light' ? 'dark' : 'light';
    Theme.apply(Theme.current);
    Storage.save(KEYS.THEME, Theme.current);
  }
};

// Greeting pure helpers

/**
 * Returns a time-of-day greeting string for the given hour (0–23).
 * 5–11  → "Good morning"
 * 12–17 → "Good afternoon"
 * 18–21 → "Good evening"
 * 22–23, 0–4 → "Good night"
 */
function getGreeting(hour) {
  if (hour >= 5 && hour <= 11) return 'Good morning';
  if (hour >= 12 && hour <= 17) return 'Good afternoon';
  if (hour >= 18 && hour <= 21) return 'Good evening';
  return 'Good night';
}

/**
 * Composes a greeting with an optional user name.
 * If name is non-empty after trimming, appends ", {trimmedName}" (capped at 50 chars).
 */
function buildGreeting(hour, name) {
  const greeting = getGreeting(hour);
  if (!name) return greeting;
  const trimmed = String(name).trim().slice(0, 50);
  if (!trimmed) return greeting;
  return greeting + ', ' + trimmed;
}

// Greeting widget
const Greeting = {
  _name: '',

  /**
   * Returns zero-padded "HH:MM" string for the given Date.
   */
  formatTime(date) {
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    return hh + ':' + mm;
  },

  /**
   * Returns a long-format date string, e.g. "Monday, July 14 2025".
   */
  formatDate(date) {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
  },

  init() {
    const saved = Storage.load(KEYS.NAME);
    Greeting._name = (typeof saved === 'string') ? saved : '';
    Greeting.render();
    setInterval(function () { Greeting.render(); }, 60000);
  },

  render() {
    const now = new Date();
    const timeEl = document.getElementById('greeting-time');
    const dateEl = document.getElementById('greeting-date');
    const textEl = document.getElementById('greeting-text');
    const nameInput = document.getElementById('greeting-name-input');

    if (timeEl) timeEl.textContent = Greeting.formatTime(now);
    if (dateEl) dateEl.textContent = Greeting.formatDate(now);
    if (textEl) textEl.textContent = buildGreeting(now.getHours(), Greeting._name);
    if (nameInput && !nameInput.dataset.dirty) nameInput.value = Greeting._name;
  },

  saveName(name) {
    const trimmed = String(name).trim().slice(0, 50);
    Greeting._name = trimmed;
    Storage.save(KEYS.NAME, trimmed);
    Greeting.render();
  }
};

// Focus Timer widget
const Timer = {
  remaining: 1500,
  intervalId: null,

  /**
   * Returns zero-padded "MM:SS" string for the given number of seconds (0–1500).
   */
  formatTime(seconds) {
    const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
    const ss = String(seconds % 60).padStart(2, '0');
    return mm + ':' + ss;
  },

  init() {
    Timer.remaining = 1500;
    Timer.intervalId = null;
    Timer.render();
  },

  render() {
    const display = document.getElementById('timer-display');
    const startBtn = document.getElementById('timer-start');
    const stopBtn  = document.getElementById('timer-stop');
    const resetBtn = document.getElementById('timer-reset');

    if (display) {
      display.textContent = Timer.formatTime(Timer.remaining);
      if (Timer.remaining === 0) {
        display.classList.add('timer-ended');
      } else {
        display.classList.remove('timer-ended');
      }
    }

    const running = Timer.intervalId !== null;
    if (startBtn) startBtn.disabled = running;
    if (stopBtn)  stopBtn.disabled  = !running;
    if (resetBtn) resetBtn.disabled = false;
  },

  start() {
    if (Timer.intervalId !== null) return;
    Timer.intervalId = setInterval(function () { Timer.tick(); }, 1000);
    Timer.render();
  },

  stop() {
    clearInterval(Timer.intervalId);
    Timer.intervalId = null;
    Timer.render();
  },

  reset() {
    clearInterval(Timer.intervalId);
    Timer.remaining = 1500;
    Timer.intervalId = null;
    Timer.render();
  },

  tick() {
    Timer.remaining = Math.max(0, Timer.remaining - 1);
    Timer.render();
    if (Timer.remaining === 0) {
      Timer.stop();
    }
  }
};

// To-Do List widget
const Todo = {
  tasks: [],

  /**
   * Returns true if text is non-empty and not whitespace-only, false otherwise.
   * Pure function — no side effects.
   */
  validate(text) {
    return typeof text === 'string' && text.trim().length > 0;
  },

  /**
   * Adds a new task with the given description.
   * Shows inline error in #todo-add-error if validation fails.
   */
  addTask(description) {
    const errorEl = document.getElementById('todo-add-error');
    if (!Todo.validate(description)) {
      if (errorEl) {
        errorEl.textContent = 'Please enter a task description.';
        errorEl.hidden = false;
      }
      return;
    }
    if (errorEl) {
      errorEl.textContent = '';
      errorEl.hidden = true;
    }
    const id = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : Date.now().toString();
    const task = {
      id,
      description: description.trim(),
      completed: false,
      createdAt: Date.now()
    };
    Todo.tasks.push(task);
    Todo.save();
    Todo.render();
  },

  /**
   * Flips the completed state of the task with the given id.
   */
  toggleComplete(id) {
    const task = Todo.tasks.find(function (t) { return t.id === id; });
    if (task) {
      task.completed = !task.completed;
      Todo.save();
      Todo.render();
    }
  },

  /**
   * Removes the task with the given id from the list.
   */
  deleteTask(id) {
    Todo.tasks = Todo.tasks.filter(function (t) { return t.id !== id; });
    Todo.save();
    Todo.render();
  },

  /**
   * Persists the current tasks array to Local Storage.
   */
  save() {
    Storage.save(KEYS.TASKS, Todo.tasks);
  },

  /**
   * Loads tasks from Local Storage, returning [] if nothing is saved.
   */
  load() {
    return Storage.load(KEYS.TASKS) || [];
  },

  /**
   * Replaces a task's display row with an editable input pre-populated with its description.
   */
  beginEdit(id) {
    const row = document.querySelector('[data-task-id="' + id + '"]');
    if (!row) return;
    const task = Todo.tasks.find(function (t) { return t.id === id; });
    if (!task) return;

    row.innerHTML = '';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'todo-edit-input';
    input.value = task.description;
    input.setAttribute('aria-label', 'Edit task description');

    const confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.className = 'todo-btn todo-btn-confirm';
    confirmBtn.textContent = 'Save';
    confirmBtn.addEventListener('click', function () {
      Todo.confirmEdit(id, input.value);
    });

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'todo-btn todo-btn-cancel';
    cancelBtn.textContent = 'Cancel';
    cancelBtn.addEventListener('click', function () {
      Todo.render();
    });

    const errorSpan = document.createElement('span');
    errorSpan.className = 'validation-error todo-edit-error';
    errorSpan.hidden = true;

    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { Todo.confirmEdit(id, input.value); }
      if (e.key === 'Escape') { Todo.render(); }
    });

    row.appendChild(input);
    row.appendChild(confirmBtn);
    row.appendChild(cancelBtn);
    row.appendChild(errorSpan);
    input.focus();
    input.select();
  },

  /**
   * Validates the edited description; updates task or shows inline error.
   */
  confirmEdit(id, description) {
    const row = document.querySelector('[data-task-id="' + id + '"]');
    if (!Todo.validate(description)) {
      if (row) {
        const errorSpan = row.querySelector('.todo-edit-error');
        if (errorSpan) {
          errorSpan.textContent = 'Description cannot be empty.';
          errorSpan.hidden = false;
        }
      }
      return;
    }
    const task = Todo.tasks.find(function (t) { return t.id === id; });
    if (task) {
      task.description = description.trim();
      Todo.save();
      Todo.render();
    }
  },

  /**
   * Rebuilds the task list DOM from tasks[]; wires controls; shows empty-state when empty.
   */
  render() {
    const container = document.getElementById('todo-list');
    if (!container) return;

    container.innerHTML = '';

    if (Todo.tasks.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'todo-empty';
      empty.textContent = 'No tasks yet.';
      container.appendChild(empty);
      return;
    }

    Todo.tasks.forEach(function (task) {
      const row = document.createElement('div');
      row.className = 'todo-row' + (task.completed ? ' task-completed' : '');
      row.dataset.taskId = task.id;

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'todo-checkbox';
      checkbox.checked = task.completed;
      checkbox.setAttribute('aria-label', 'Mark task complete');
      checkbox.addEventListener('change', function () {
        Todo.toggleComplete(task.id);
      });

      const label = document.createElement('span');
      label.className = 'todo-description';
      label.textContent = task.description;

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'todo-btn todo-btn-edit';
      editBtn.textContent = 'Edit';
      editBtn.setAttribute('aria-label', 'Edit task');
      editBtn.addEventListener('click', function () {
        Todo.beginEdit(task.id);
      });

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'todo-btn todo-btn-delete';
      deleteBtn.textContent = 'Delete';
      deleteBtn.setAttribute('aria-label', 'Delete task');
      deleteBtn.addEventListener('click', function () {
        Todo.deleteTask(task.id);
      });

      row.appendChild(checkbox);
      row.appendChild(label);
      row.appendChild(editBtn);
      row.appendChild(deleteBtn);
      container.appendChild(row);
    });
  },

  /**
   * Loads tasks from storage and renders the initial list.
   */
  init() {
    Todo.tasks = Todo.load();
    Todo.render();
  }
};

// Quick Links widget
const Links = {
  links: [],

  /**
   * Returns true if url starts with "http://" or "https://", false otherwise.
   * Pure function — no side effects.
   */
  validateUrl(url) {
    return typeof url === 'string' &&
      (url.startsWith('http://') || url.startsWith('https://'));
  },

  /**
   * Adds a new link with the given label and url.
   * Shows inline errors in #links-label-error / #links-url-error on rejection.
   */
  addLink(label, url) {
    const labelError = document.getElementById('links-label-error');
    const urlError   = document.getElementById('links-url-error');
    let valid = true;

    if (!label || !label.trim()) {
      if (labelError) { labelError.textContent = 'Please enter a label.'; labelError.hidden = false; }
      valid = false;
    } else {
      if (labelError) { labelError.textContent = ''; labelError.hidden = true; }
    }

    if (!Links.validateUrl(url)) {
      if (urlError) { urlError.textContent = 'URL must start with http:// or https://'; urlError.hidden = false; }
      valid = false;
    } else {
      if (urlError) { urlError.textContent = ''; urlError.hidden = true; }
    }

    if (!valid) return;

    const id = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : Date.now().toString();

    Links.links.push({ id, label: label.trim(), url });
    Links.save();
    Links.render();
  },

  /**
   * Removes the link with the given id from the list.
   */
  deleteLink(id) {
    Links.links = Links.links.filter(function (l) { return l.id !== id; });
    Links.save();
    Links.render();
  },

  /**
   * Persists the current links array to Local Storage.
   */
  save() {
    Storage.save(KEYS.LINKS, Links.links);
  },

  /**
   * Loads links from Local Storage, returning [] if nothing is saved.
   */
  load() {
    return Storage.load(KEYS.LINKS) || [];
  },

  /**
   * Rebuilds the links panel DOM from links[]; wires controls; shows empty-state when empty.
   */
  render() {
    const panel = document.getElementById('links-panel');
    if (!panel) return;

    panel.innerHTML = '';

    if (Links.links.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'links-empty';
      empty.textContent = 'No links yet.';
      panel.appendChild(empty);
      return;
    }

    Links.links.forEach(function (link) {
      const row = document.createElement('div');
      row.className = 'links-row';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'links-btn';
      btn.textContent = link.label;
      btn.setAttribute('aria-label', 'Open ' + link.label);
      btn.addEventListener('click', function () {
        window.open(link.url, '_blank');
      });

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'todo-btn todo-btn-delete links-delete-btn';
      deleteBtn.textContent = 'Delete';
      deleteBtn.setAttribute('aria-label', 'Delete link ' + link.label);
      deleteBtn.addEventListener('click', function () {
        Links.deleteLink(link.id);
      });

      row.appendChild(btn);
      row.appendChild(deleteBtn);
      panel.appendChild(row);
    });
  },

  /**
   * Loads links from storage and renders the initial panel.
   */
  init() {
    Links.links = Links.load();
    Links.render();
  }
};

document.addEventListener('DOMContentLoaded', function () {
  Storage.init();
  Theme.init();
  Greeting.init();
  Timer.init();
  Todo.init();
  Links.init();

  const themeToggleBtn = document.getElementById('theme-toggle');
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', function () {
      Theme.toggle();
    });
  }

  // Timer button wiring
  const startBtn = document.getElementById('timer-start');
  const stopBtn  = document.getElementById('timer-stop');
  const resetBtn = document.getElementById('timer-reset');
  if (startBtn) startBtn.addEventListener('click', function () { Timer.start(); });
  if (stopBtn)  stopBtn.addEventListener('click',  function () { Timer.stop(); });
  if (resetBtn) resetBtn.addEventListener('click', function () { Timer.reset(); });

  // Name editor wiring
  const nameForm = document.getElementById('greeting-name-form');
  const nameInput = document.getElementById('greeting-name-input');
  const nameError = document.getElementById('greeting-name-error');

  if (nameForm && nameInput && nameError) {
    nameForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const val = nameInput.value;
      if (!val.trim()) {
        nameError.textContent = 'Please enter a name.';
        nameError.hidden = false;
        return;
      }
      nameError.hidden = true;
      nameError.textContent = '';
      delete nameInput.dataset.dirty;
      Greeting.saveName(val);
    });

    nameInput.addEventListener('input', function () {
      nameInput.dataset.dirty = '1';
      if (nameInput.value.trim()) {
        nameError.hidden = true;
        nameError.textContent = '';
      }
    });
  }

  // Todo add-task form wiring
  const todoForm  = document.getElementById('todo-add-form');
  const todoInput = document.getElementById('todo-add-input');
  const todoError = document.getElementById('todo-add-error');

  if (todoForm && todoInput) {
    todoForm.addEventListener('submit', function (e) {
      e.preventDefault();
      Todo.addTask(todoInput.value);
      if (Todo.validate(todoInput.value)) {
        todoInput.value = '';
        if (todoError) { todoError.textContent = ''; todoError.hidden = true; }
      }
    });
    if (todoInput) {
      todoInput.addEventListener('input', function () {
        if (todoError && todoInput.value.trim()) {
          todoError.textContent = '';
          todoError.hidden = true;
        }
      });
    }
  }

  // Links add-link form wiring
  const linksForm       = document.getElementById('links-add-form');
  const linksLabelInput = document.getElementById('links-label-input');
  const linksUrlInput   = document.getElementById('links-url-input');
  const linksLabelError = document.getElementById('links-label-error');
  const linksUrlError   = document.getElementById('links-url-error');

  if (linksForm && linksLabelInput && linksUrlInput) {
    linksForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const label = linksLabelInput.value;
      const url   = linksUrlInput.value;
      Links.addLink(label, url);
      // Clear inputs only on success (errors remain visible if invalid)
      if (label.trim() && Links.validateUrl(url)) {
        linksLabelInput.value = '';
        linksUrlInput.value   = '';
      }
    });

    linksLabelInput.addEventListener('input', function () {
      if (linksLabelError && linksLabelInput.value.trim()) {
        linksLabelError.textContent = '';
        linksLabelError.hidden = true;
      }
    });

    linksUrlInput.addEventListener('input', function () {
      if (linksUrlError && Links.validateUrl(linksUrlInput.value)) {
        linksUrlError.textContent = '';
        linksUrlError.hidden = true;
      }
    });
  }
});
