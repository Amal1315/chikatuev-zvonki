// Вариант 5. Разговоры междугородней АТС.
// Условие: для заданного города вывести общее время разговоров и сумму.
//
// В приложении два экрана. Какой из них открыт, видно по адресу страницы:
//   без решётки   список разговоров
//   #new          новый разговор
//   #edit-3       разговор с номером 3

const phoneBook = {
  storage: 'chikatuev.calls',
  calls: [],

  open() {
    const saved = localStorage.getItem(this.storage);
    if (saved) this.calls = JSON.parse(saved);
    else this.fill();
  },

  fill() {
    //        дата         код    город           минут тариф телефон
    const rows = [
      ['2026-12-21', '8652', 'Ставрополь',      12, 3.5, '555-01-12'],
      ['2026-12-21', '495',  'Москва',          34, 4.2, '555-01-47'],
      ['2026-12-20', '863',  'Ростов-на-Дону',   7, 3.8, '555-01-90'],
      ['2026-12-20', '812',  'Санкт-Петербург', 21, 4.5, '555-01-33'],
      ['2026-12-20', '495',  'Москва',           5, 4.2, '555-01-08'],
      ['2026-12-18', '861',  'Краснодар',       18, 3.8, '555-01-64'],
      ['2026-12-18', '8652', 'Ставрополь',      46, 3.5, '555-01-12'],
      ['2026-12-17', '843',  'Казань',          15, 4.0, '555-01-71'],
      ['2026-12-15', '863',  'Ростов-на-Дону',  52, 3.8, '555-01-25'],
      ['2026-12-15', '495',  'Москва',          11, 4.2, '555-01-47'],
      ['2026-12-12', '861',  'Краснодар',        9, 3.8, '555-01-03'],
      ['2026-12-12', '8652', 'Ставрополь',       8, 3.5, '555-01-56']
    ];
    this.calls = rows.map(([date, code, city, minutes, tariff, phone], i) =>
      ({ id: i + 1, date, code, city, minutes, tariff, phone }));
    this.save();
  },

  save() { localStorage.setItem(this.storage, JSON.stringify(this.calls)); },
  one(id) { return this.calls.find(c => c.id === id); },

  // Города для кнопок: от самых частых к редким
  cities() {
    const map = new Map();
    for (const c of this.calls) {
      const city = map.get(c.city) || { name: c.city, code: c.code, count: 0 };
      city.count++;
      map.set(c.city, city);
    }
    return [...map.values()].sort((a, b) => b.count - a.count);
  }
};

const callSum = c => c.minutes * c.tariff;

/* Главный расчёт варианта: время и сумма для выбранного города */
function totalFor(city) {
  let minutes = 0, sum = 0, count = 0;
  for (const call of phoneBook.calls) {
    if (city && call.city !== city) continue;
    minutes += call.minutes;
    sum += callSum(call);
    count++;
  }
  return { minutes, sum, count };
}

/* ---------- Запись чисел и дат словами ---------- */
function timeText(minutes) {
  const h = Math.floor(minutes / 60), m = minutes % 60;
  if (!h) return `${m} мин`;
  return m ? `${h} ч ${m} мин` : `${h} ч`;
}
const rubText = n => n.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₽';
const dayText = iso => new Date(iso + 'T12:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'long' });

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/* ---------- Экран со списком ---------- */
let chosenCity = '';      // пустая строка = все города
const el = {};
for (const node of document.querySelectorAll('[id]')) el[node.id] = node;

function drawDial() {
  el.dial.innerHTML = '';
  for (const city of phoneBook.cities()) {
    const key = make('button');
    key.type = 'button';
    key.append(make('strong', '', city.code), make('small', '', city.name));
    key.setAttribute('aria-pressed', city.name === chosenCity);
    key.onclick = () => {
      chosenCity = chosenCity === city.name ? '' : city.name;   // второе нажатие снимает выбор
      drawListScreen();
    };
    el.dial.append(key);
  }
}

function drawResult() {
  const t = totalFor(chosenCity);
  el.resultCity.textContent = `${chosenCity || 'Все города'}, разговоров: ${t.count}`;
  el.resultTime.textContent = timeText(t.minutes);
  el.resultSum.textContent = rubText(t.sum);
}

function drawCalls() {
  const text = el.search.value.trim().toLowerCase();
  const by = el.sort.value;

  const list = phoneBook.calls.filter(c =>
    (!chosenCity || c.city === chosenCity) &&
    `${c.city} ${c.code} ${c.phone}`.toLowerCase().includes(text));

  if (by === 'date') list.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  if (by === 'minutes') list.sort((a, b) => b.minutes - a.minutes);
  if (by === 'sum') list.sort((a, b) => callSum(b) - callSum(a));

  el.calls.innerHTML = '';
  let lastDay = '';
  for (const c of list) {
    // Заголовок с датой нужен, только когда список идёт по дням
    if (by === 'date' && c.date !== lastDay) {
      el.calls.append(make('h3', 'day', dayText(c.date)));
      lastDay = c.date;
    }
    const link = make('a', 'call');
    link.href = '#edit-' + c.id;
    link.append(
      make('b', '', c.city),
      make('span', 'money', rubText(callSum(c))),
      make('span', '', `(${c.code}) ${c.phone}`),
      make('span', '', timeText(c.minutes))
    );
    el.calls.append(link);
  }
  if (!list.length) el.calls.append(make('p', 'nothing', 'Разговоров не нашлось. Выберите другой город или очистите поиск.'));
}

function drawListScreen() {
  if (chosenCity && !phoneBook.cities().some(c => c.name === chosenCity)) chosenCity = '';
  drawDial();
  drawResult();
  drawCalls();
}

/* ---------- Экран одного разговора ---------- */
let current = null;

function drawFormScreen(call) {
  current = call;
  const f = el.form.elements;
  el.form.reset();
  el.formTitle.textContent = call ? 'Изменить разговор' : 'Новый разговор';
  el.erase.hidden = !call;
  el.cities.replaceChildren(...phoneBook.cities().map(c => new Option(c.name)));
  if (call) {
    for (const key of ['city', 'code', 'phone', 'date', 'minutes', 'tariff']) f[key].value = call[key];
  } else {
    f.date.value = new Date().toLocaleDateString('sv');
  }
  drawPrice();
}

function drawPrice() {
  const f = el.form.elements;
  const sum = f.minutes.value * f.tariff.value;
  el.price.textContent = sum ? `Стоимость разговора ${rubText(sum)}` : '';
}

el.form.addEventListener('input', e => {
  const f = el.form.elements;
  if (e.target === f.city) {
    // Если город уже был, код подставится сам
    const known = phoneBook.cities().find(c => c.name === f.city.value);
    if (known) f.code.value = known.code;
  }
  drawPrice();
});

el.form.addEventListener('submit', e => {
  e.preventDefault();
  const f = el.form.elements;
  const data = {
    date: f.date.value,
    code: f.code.value,
    city: f.city.value.trim(),
    minutes: Number(f.minutes.value),
    tariff: Number(f.tariff.value),
    phone: f.phone.value.trim()
  };
  if (current) Object.assign(current, data);
  else phoneBook.calls.push({ id: Math.max(0, ...phoneBook.calls.map(c => c.id)) + 1, ...data });
  phoneBook.save();
  location.hash = '';
});

el.erase.onclick = () => {
  if (!confirm(`Удалить разговор с городом ${current.city}?`)) return;
  phoneBook.calls = phoneBook.calls.filter(c => c !== current);
  phoneBook.save();
  location.hash = '';
};

/* ---------- Переход между экранами ---------- */
let listScroll = 0;

function route() {
  const hash = location.hash;
  const call = hash.startsWith('#edit-') ? phoneBook.one(Number(hash.slice(6))) : null;
  const isForm = hash === '#new' || Boolean(call);

  if (isForm && el.screenForm.hidden) listScroll = scrollY;
  el.screenList.hidden = isForm;
  el.screenForm.hidden = !isForm;

  if (isForm) { drawFormScreen(call); scrollTo(0, 0); }
  else { drawListScreen(); scrollTo(0, listScroll); }
}

window.addEventListener('hashchange', route);
el.search.addEventListener('input', drawCalls);
el.sort.addEventListener('change', drawCalls);
el.restore.addEventListener('click', () => {
  if (confirm('Вернуть разговоры из примера? Ваши записи сотрутся.')) { phoneBook.fill(); drawListScreen(); }
});

phoneBook.open();
route();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
