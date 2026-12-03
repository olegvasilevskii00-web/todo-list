(() => {
  'use strict';

  const STORAGE_KEY = 'todo-list.v1';

  const form = document.getElementById('add-form');
  const input = document.getElementById('task-input');
  const listEl = document.getElementById('list');
  const emptyEl = document.getElementById('empty');
  const countEl = document.getElementById('count');
  const noticeEl = document.getElementById('notice');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let tasks = load();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const data = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(data)) return [];
      return data
        .filter((t) => t && typeof t.id === 'string' && typeof t.text === 'string')
        .map((t) => ({ id: t.id, text: t.text, done: Boolean(t.done) }));
    } catch (e) {
      return [];
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
      noticeEl.hidden = true;
    } catch (e) {
      noticeEl.hidden = false;
    }
  }

  function uid() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }

  function createItem(task, isNew) {
    const li = document.createElement('li');
    li.className = 'item' + (isNew ? ' item--new' : '');
    li.dataset.id = task.id;

    const label = document.createElement('label');
    label.className = 'check';

    const box = document.createElement('input');
    box.type = 'checkbox';
    box.className = 'check__box';
    box.checked = task.done;

    const mark = document.createElement('span');
    mark.className = 'check__mark';
    mark.setAttribute('aria-hidden', 'true');
    mark.innerHTML = '<svg viewBox="0 0 24 24" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" pathLength="1"/></svg>';

    const text = document.createElement('span');
    text.className = 'check__text';
    text.textContent = task.text;

    label.append(box, mark, text);

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'del';
    del.textContent = '×';
    del.setAttribute('aria-label', 'Удалить задачу «' + task.text + '»');

    li.append(label, del);
    return li;
  }

  function update() {
    const total = tasks.length;
    const done = tasks.filter((t) => t.done).length;
    listEl.hidden = total === 0;
    emptyEl.hidden = total !== 0;
    countEl.textContent = total ? 'Выполнено ' + done + ' из ' + total : '';
  }

  function render() {
    listEl.replaceChildren(...tasks.map((t) => createItem(t, false)));
    update();
  }

  // Создание задачи
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value.trim().replace(/\s+/g, ' ');
    if (!text) {
      input.value = '';
      input.focus();
      return;
    }
    const task = { id: uid(), text, done: false };
    tasks.unshift(task);
    save();
    listEl.prepend(createItem(task, true));
    input.value = '';
    input.focus();
    update();
  });

  // Отметка «выполнено»
  listEl.addEventListener('change', (e) => {
    const box = e.target.closest('.check__box');
    if (!box) return;
    const id = box.closest('.item').dataset.id;
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    task.done = box.checked;
    save();
    update();
  });

  // Удаление
  listEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.del');
    if (!btn) return;
    const li = btn.closest('.item');
    if (li.classList.contains('item--leaving')) return;

    const fromKeyboard = e.detail === 0;
    const neighbour = li.nextElementSibling || li.previousElementSibling;

    tasks = tasks.filter((t) => t.id !== li.dataset.id);
    save();
    li.classList.add('item--leaving');
    update();

    if (fromKeyboard) {
      const target = neighbour ? neighbour.querySelector('.del') : input;
      if (target) target.focus({ preventScroll: true });
    }

    if (reduceMotion.matches) li.remove();
    else setTimeout(() => li.remove(), 180);
  });

  render();
})();
