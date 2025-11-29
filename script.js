(() => {
  const TASKS_KEY = 'tasks-v1';

  const form = document.getElementById('task-form');
  const input = document.getElementById('task-input');
  const list = document.getElementById('task-list');
  const emptyState = document.getElementById('empty-state');
  const announcer = document.getElementById('announcer');
  const yearEl = document.getElementById('year');
  const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));

  const FILTER_KEY = 'tasks-v1-filter';
  let filter = 'all';
  const THEME_KEY = 'tasks-v1-theme';
  const themeButton = document.getElementById('theme-toggle');
  let theme = 'dark';

  let tasks = [];

  function loadTasks() {
    try {
      const raw = localStorage.getItem(TASKS_KEY);
      tasks = raw ? JSON.parse(raw) : [];
      const f = localStorage.getItem(FILTER_KEY);
      if (f === 'all' || f === 'active' || f === 'completed') filter = f;
      const t = localStorage.getItem(THEME_KEY);
      if (t === 'dark' || t === 'light') theme = t;
    } catch (e) {
      tasks = [];
    }
  }

  function saveTasks() {
    localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
  }

  function announce(message) {
    if (!announcer) return;
    announcer.textContent = message;
    // clear after a short period to keep ARIA live clean
    setTimeout(() => (announcer.textContent = ''), 2000);
  }

  function applyTheme() {
    try {
      const body = document.body;
      if (!body) return;
      if (theme === 'light') {
        body.classList.add('light-theme');
        if (themeButton) themeButton.setAttribute('aria-pressed', 'true');
        if (themeButton) themeButton.title = 'Switch to dark theme';
      } else {
        body.classList.remove('light-theme');
        if (themeButton) themeButton.setAttribute('aria-pressed', 'false');
        if (themeButton) themeButton.title = 'Switch to light theme';
      }
    } catch (e) {
      // ignore
    }
  }

  function toggleTheme() {
    theme = theme === 'light' ? 'dark' : 'light';
    localStorage.setItem(THEME_KEY, theme);
    applyTheme();
    announce(theme === 'light' ? 'Light theme enabled' : 'Dark theme enabled');
  }

  function createTaskElement(task) {
    const li = document.createElement('li');
    li.className = 'task-item' + (task.completed ? ' completed' : '');
    li.dataset.id = task.id;

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.id = `task-${task.id}`;
    checkbox.checked = !!task.completed;
    checkbox.setAttribute('aria-label', task.text + (task.completed ? ' completed' : ' not completed'));

    const label = document.createElement('label');
    label.htmlFor = checkbox.id;
    label.className = 'task-label' + (task.completed ? ' completed' : '');
    label.textContent = task.text;

    const meta = document.createElement('div');
    meta.className = 'task-meta';

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'task-btn';
    deleteBtn.title = `Delete ${task.text}`;
    deleteBtn.setAttribute('aria-label', `Delete ${task.text}`);
    deleteBtn.textContent = 'Delete';

    meta.appendChild(deleteBtn);

    li.appendChild(checkbox);
    li.appendChild(label);
    li.appendChild(meta);

    return li;
  }

  function renderTasks() {
    list.innerHTML = '';

    // Determine visible tasks based on filter
    const visible = tasks.filter((t) => {
      if (filter === 'active') return !t.completed;
      if (filter === 'completed') return !!t.completed;
      return true;
    });

    if (!visible.length) {
      emptyState.style.display = '';
    } else {
      emptyState.style.display = 'none';
    }

    visible.forEach((task) => {
      const el = createTaskElement(task);
      list.appendChild(el);
    });

    // update filter button pressed states
    filterButtons.forEach((btn) => {
      const f = btn.dataset.filter;
      btn.setAttribute('aria-pressed', f === filter ? 'true' : 'false');
    });
  }

  function addTask(text) {
    const trimmed = text.trim();
    if (!trimmed) {
      announce('Please enter a non-empty task');
      return false;
    }
    const task = {
      id: String(Date.now()) + Math.random().toString(36).slice(2,6),
      text: trimmed,
      completed: false,
      createdAt: Date.now(),
    };
    tasks.unshift(task);
    saveTasks();
    renderTasks();
    announce('Task added');
    return true;
  }

  function findTaskIndex(id) {
    return tasks.findIndex((t) => t.id === id);
  }

  function toggleComplete(id, completed) {
    const idx = findTaskIndex(id);
    if (idx === -1) return;
    tasks[idx].completed = !!completed;
    saveTasks();
    renderTasks();
    announce(tasks[idx].completed ? 'Task marked completed' : 'Task marked incomplete');
  }

  function deleteTask(id) {
    const idx = findTaskIndex(id);
    if (idx === -1) return;
    const removed = tasks.splice(idx, 1)[0];
    saveTasks();
    renderTasks();
    announce('Task removed');
  }

// Event handlers
form.addEventListener('submit', (e) => {
    e.preventDefault();
    const value = input.value.trim(); // Trim whitespace from input
    if (!value) {
        announce('Please enter a non-empty task'); // Prevent adding empty tasks
        return;
    }
    const ok = addTask(value);
    if (ok) {
        input.value = '';
        input.focus();
    }
});

  // Filter button handling
  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const f = btn.dataset.filter;
      if (!f) return;
      filter = f;
      localStorage.setItem(FILTER_KEY, filter);
      renderTasks();
      announce(`${btn.textContent} tasks shown`);
    });
  });

  // Theme toggle handling
  if (themeButton) {
    themeButton.addEventListener('click', () => {
      toggleTheme();
    });
  }

  // Delegated events for list (clicks and changes)
  list.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (btn && btn.closest('.task-item')) {
      const li = btn.closest('.task-item');
      const id = li.dataset.id;
      deleteTask(id);
      return;
    }
  });

  list.addEventListener('change', (e) => {
    const inputEl = e.target;
    if (inputEl && inputEl.type === 'checkbox') {
      const li = inputEl.closest('.task-item');
      if (!li) return;
      const id = li.dataset.id;
      toggleComplete(id, inputEl.checked);
    }
  });

  // Small keyboard helper: Esc clears input
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      input.value = '';
      input.blur();
      announce('Input cleared');
    }
  });

  // Initialize
  function init() {
    loadTasks();
    renderTasks();
    applyTheme();
    if (yearEl) yearEl.textContent = new Date().getFullYear();
    // focus main for keyboard users on load
    const main = document.getElementById('main');
    if (main) main.focus();
  }

  init();

})();
