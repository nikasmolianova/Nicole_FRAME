/**
 * Інтерактивний калькулятор вартості фотозйомки Nicole Frame (B2C / B2B).
 * Архітектура: Vanilla JS, ізольована область видимості, Defensive Programming.
 */
document.addEventListener('DOMContentLoaded', () => {
  const calcSection = document.querySelector('#calculator');
  if (!calcSection) return;

  // ================= 1. БІЗНЕС-ПРАВИЛА ТА ТАРИФИ =================
  // Нове: includedPeople (скільки учасників уже входить у ціну) і extraPersonPrice (доплата за кожного наступного)
  const MIN_PEOPLE = 1;
  const MAX_PEOPLE = 20;

  const CONFIG = Object.freeze({
    b2c: {
      hint: 'Особисте: портрет, сімейна, любовна історія або весільна зйомка для приватних клієнтів.',
      footnote: 'Усі фото проходять авторську кольорокорекцію.',
      includedPeople: 5,
      extraPersonPrice: 300,
      types: [
        { value: 'portrait', label: 'Портрет' },
        { value: 'family', label: 'Родина' },
        { value: 'love-story', label: 'Історія кохання' },
        { value: 'wedding', label: 'Весілля' },
      ],
      durations: [
        { value: '1', label: '1 година', price: 3000, photos: '35 оброблених фото', delivery: 'Онлайн-галерея високої якості', days: '7 днів' },
        { value: '2', label: '2 години', price: 5000, photos: '70 оброблених фото', delivery: 'Онлайн-галерея високої якості', days: '10 днів' },
        { value: '3', label: '3 години', price: 7000, photos: '110 оброблених фото', delivery: 'Онлайн-галерея високої якості', days: '14 днів' },
      ],
      addons: [
        { value: 'retouch', label: 'Додаткове ретушування · 5 зображень', shortLabel: 'Ретуш (5 фото)', price: 800 },
        { value: 'urgent', label: 'Термінова обробка · 24–48 годин', shortLabel: 'Термінова обробка', price: 1000, isUrgent: true },
        { value: 'second', label: 'Другий фотограф', shortLabel: 'Другий фотограф', price: 2000 },
        { value: 'studio', label: 'Бронювання студії', shortLabel: 'Студія', price: 1500 },
        { value: 'location', label: 'Додаткова локація', shortLabel: 'Додаткова локація', price: 600 },
      ],
    },

    b2b: {
      hint: 'Комерційне: контент для бренду, лукбук, предметна / каталожна або командна зйомка.',
      footnote: 'Для комерційних проєктів права використання та вимоги до виробництва перевіряються з вашим брифом перед остаточним розрахунком.',
      includedPeople: 10,
      extraPersonPrice: 200,
      types: [
        { value: 'brand', label: 'Бренд-зйомка (контент)' },
        { value: 'product', label: 'Продуктова / предметна' },
        { value: 'team', label: 'Командна / корпоративна' },
        { value: 'event', label: 'Бізнес-подія / репортаж' },
      ],
      durations: [
        { value: '2', label: '2 години (мінімальний пакет)', price: 6500, photos: '40 оброблених фото з комерційною ліцензією', delivery: 'Хмарне сховище (Web + Print)', days: '5 робочих днів' },
        { value: '4', label: '4 години (пів зміни)', price: 11500, photos: '90 оброблених фото з комерційною ліцензією', delivery: 'Хмарне сховище (Web + Print)', days: '7 робочих днів' },
        { value: '8', label: '8 годин (повний знімальний день)', price: 20000, photos: '180+ оброблених фото з розширеною ліцензією', delivery: 'Хмарне сховище (Web + Print)', days: '10 робочих днів' },
      ],
      addons: [
        { value: 'retouch-pro', label: 'Детальна предметна / б’юті ретуш · 10 фото', shortLabel: 'Pro-ретуш (10 фото)', price: 1500 },
        { value: 'urgent-b2b', label: 'Термінова здача · до 24 годин', shortLabel: 'Терміново (24 год)', price: 2000, isUrgent: true },
        { value: 'assistant', label: 'Асистент зі світлом / другий фотограф', shortLabel: 'Асистент / 2-й фотограф', price: 3000 },
        { value: 'cyclorama', label: 'Оренда студії з циклорамою', shortLabel: 'Студія з циклорамою', price: 2000 },
        { value: 'travel', label: 'Виїзд на локацію / виробництво клієнта', shortLabel: 'Виїзд на локацію', price: 1000 },
      ],
    },
  });

  // ================= 2. ЕЛЕМЕНТИ DOM ТА ЗАХИСНА ПЕРЕВІРКА =================
  const modeButtons       = calcSection.querySelectorAll('[data-calc-mode]');
  const typeSelect        = calcSection.querySelector('#shooting-type');
  const durationSelect    = calcSection.querySelector('#shooting-duration');
  const participantsInput = calcSection.querySelector('#participants');
  const participantsError = calcSection.querySelector('#participants-error');
  const participantsLabel = calcSection.querySelector('#participants-label');
  const modeHint          = calcSection.querySelector('#calc-mode-hint');
  const footnote          = calcSection.querySelector('#calc-footnote');
  const addonsFieldset    = calcSection.querySelector('#calc-addons');
  const summaryList       = calcSection.querySelector('#calc-summary-list');
  const totalPriceEl      = calcSection.querySelector('#calc-total-price');
  const includedList      = calcSection.querySelector('#calc-included-list');
  const payloadInput      = calcSection.querySelector('#calc-payload');

  // Без цих елементів віджет не працює: тихо виходимо, решта сайту не страждає
  if (!typeSelect || !durationSelect || !participantsInput || !participantsError ||
      !addonsFieldset || !summaryList || !totalPriceEl || !includedList) {
    console.warn('Калькулятор вимкнено: не знайдено обов’язкові елементи DOM.');
    return;
  }

  let currentMode = 'b2c';

  const formatPrice = (num) => {
    const safeNum = Number.isFinite(num) && num >= 0 ? Math.round(num) : 0;
    return `${safeNum.toLocaleString('uk-UA')}\u00A0₴`;
  };

  // ================= 3. ПЕРЕВІРКА ПОЛЯ «УЧАСНИКИ» =================
  /**
   * Повертає { ok: true, value } або { ok: false, message }.
   * Порядок перевірок: від найгрубішої до найтоншої.
   */
  function readParticipants() {
    const raw = participantsInput.value.trim();

    // type="number" віддає '' і для порожнього поля, і для сміття на кшталт "abc".
    // validity.badInput відрізняє «нічого не ввели» від «ввели не число».
    if (raw === '') {
      return {
        ok: false,
        message: participantsInput.validity.badInput
          ? 'Введіть число'
          : 'Введіть кількість учасників',
      };
    }

    const num = Number(raw);
    if (!Number.isFinite(num)) return { ok: false, message: 'Введіть число' };   // NaN, Infinity

    // Дробові значення (5.2) це помилка, а не округлення
    if (!Number.isInteger(num)) {
      return { ok: false, message: 'Кількість учасників має бути цілим числом' };
    }

    // 0, від'ємні (-5), надто великі (500, 9999999999999999)
    if (num < MIN_PEOPLE || num > MAX_PEOPLE) {
      return { ok: false, message: `Введіть кількість учасників від ${MIN_PEOPLE} до ${MAX_PEOPLE}` };
    }

    // Запис має збігатися зі стандартним: відсікає 09, 007, +5, 5.0, 1e1
    if (String(num) !== raw) {
      return { ok: false, message: 'Введіть число без нулів на початку та зайвих символів' };
    }

    return { ok: true, value: num };
  }

  function setParticipantsError(message) {
    if (message) {
      participantsError.textContent = message;                 // textContent, а не innerHTML
      participantsError.classList.remove('invisible');
      participantsInput.setAttribute('aria-invalid', 'true');
    } else {
      participantsError.textContent = '';
      participantsError.classList.add('invisible');
      participantsInput.setAttribute('aria-invalid', 'false');
    }
  }

  // ================= 4. РЕНДЕР РЕЖИМУ B2C / B2B =================
  function renderMode(mode) {
    if (!Object.prototype.hasOwnProperty.call(CONFIG, mode)) return;
    currentMode = mode;
    const data = CONFIG[mode];

    modeButtons.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.calcMode === mode));
    });

    if (modeHint) modeHint.textContent = data.hint;
    if (footnote) footnote.textContent = data.footnote;

    // Правило ціни показуємо в підписі, і воно змінюється разом із режимом
    if (participantsLabel) {
      participantsLabel.textContent =
        `Кількість учасників (${MIN_PEOPLE}–${MAX_PEOPLE}). До ${data.includedPeople} включено, далі +${formatPrice(data.extraPersonPrice)} за особу`;
    }
    participantsInput.value = String(data.includedPeople);     // скидаємо до значення режиму

    typeSelect.replaceChildren(
      ...data.types.map((t) => new Option(t.label, t.value))
    );

    durationSelect.replaceChildren(
      ...data.durations.map((d) => new Option(`${d.label} — ${formatPrice(d.price)}`, d.value))
    );

    const legend = addonsFieldset.querySelector('legend');
    addonsFieldset.replaceChildren();
    if (legend) addonsFieldset.appendChild(legend);

    data.addons.forEach((addon) => {
      const label = document.createElement('label');
      label.className = 'addon';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.name = 'addons';
      checkbox.value = addon.value;
      checkbox.className = 'size-5 md:size-[1.4rem] shrink-0 accent-primary';

      const titleSpan = document.createElement('span');
      titleSpan.className = 'flex-1 text-xs md:text-fs-base';
      titleSpan.textContent = addon.label;

      const priceSpan = document.createElement('span');
      priceSpan.className = 'addon-price';
      priceSpan.textContent = `+ ${formatPrice(addon.price)}`;

      label.append(checkbox, titleSpan, priceSpan);
      addonsFieldset.appendChild(label);
    });

    recalculate();
  }

  // ================= 5. ОБЧИСЛЕННЯ ТА ОНОВЛЕННЯ UI =================
  function recalculate() {
    const data = CONFIG[currentMode];

    // Спочатку перевіряємо поле. Якщо в ньому сміття, не рахуємо і не показуємо NaN
    const people = readParticipants();
    if (!people.ok) {
      setParticipantsError(people.message);
      totalPriceEl.textContent = 'Перевірте дані';
      if (payloadInput) payloadInput.value = '';               // у заявку не піде неправильна сума
      return;
    }
    setParticipantsError('');

    const selectedType = data.types.find((t) => t.value === typeSelect.value) || data.types[0];
    const selectedDuration = data.durations.find((d) => d.value === durationSelect.value) || data.durations[0];

    const checkedBoxes = Array.from(addonsFieldset.querySelectorAll('input[name="addons"]:checked'));
    const selectedAddons = checkedBoxes
      .map((box) => data.addons.find((a) => a.value === box.value))
      .filter(Boolean);

    const addonsTotal = selectedAddons.reduce((sum, item) => sum + (Number.isFinite(item.price) ? item.price : 0), 0);

    // Формула: платимо лише за учасників понад включену норму
    const extraPeople = Math.max(0, people.value - data.includedPeople);
    const peopleTotal = extraPeople * data.extraPersonPrice;

    const total = Math.max(0, selectedDuration.price + addonsTotal + peopleTotal);

    // Рядки чека формуємо безпечно через DOM API (textContent)
    const summaryNodes = [];

    const baseLi = document.createElement('li');
    baseLi.className = 'flex items-baseline justify-between gap-4';
    const baseName = document.createElement('span');
    baseName.textContent = `${selectedType.label} · ${selectedDuration.label}`;
    const basePrice = document.createElement('span');
    basePrice.className = 'font-heading font-semibold';
    basePrice.textContent = formatPrice(selectedDuration.price);
    baseLi.append(baseName, basePrice);
    summaryNodes.push(baseLi);

    if (extraPeople > 0) {
      const peopleLi = document.createElement('li');
      peopleLi.className = 'flex items-baseline justify-between gap-4 text-ink/90';
      const peopleName = document.createElement('span');
      peopleName.textContent = `+ Додаткові учасники × ${extraPeople}`;
      const peoplePrice = document.createElement('span');
      peoplePrice.className = 'font-heading font-semibold whitespace-nowrap';
      peoplePrice.textContent = `+ ${formatPrice(peopleTotal)}`;
      peopleLi.append(peopleName, peoplePrice);
      summaryNodes.push(peopleLi);
    }

    if (selectedAddons.length === 0) {
      const emptyLi = document.createElement('li');
      emptyLi.className = 'flex items-baseline justify-between gap-4 text-muted';
      const labelSpan = document.createElement('span');
      labelSpan.textContent = 'Додатки';
      const valSpan = document.createElement('span');
      valSpan.textContent = 'не обрано';
      emptyLi.append(labelSpan, valSpan);
      summaryNodes.push(emptyLi);
    } else {
      selectedAddons.forEach((addon) => {
        const addonLi = document.createElement('li');
        addonLi.className = 'flex items-baseline justify-between gap-4 text-ink/90';
        const nameSpan = document.createElement('span');
        nameSpan.textContent = `+ ${addon.shortLabel}`;
        const priceSpan = document.createElement('span');
        priceSpan.className = 'font-heading font-semibold whitespace-nowrap';
        priceSpan.textContent = `+ ${formatPrice(addon.price)}`;
        addonLi.append(nameSpan, priceSpan);
        summaryNodes.push(addonLi);
      });
    }

    summaryList.replaceChildren(...summaryNodes);
    totalPriceEl.textContent = `від ${formatPrice(total)}`;

    // Блок «У вартість входить»
    const hasUrgent = selectedAddons.some((a) => a.isUrgent);
    const deliveryTime = hasUrgent
      ? (currentMode === 'b2b' ? 'до 24 годин (терміново)' : '24–48 годин (терміново)')
      : selectedDuration.days;

    const includedItems = [
      `Зйомка тривалістю ${selectedDuration.label.toLowerCase()}`,
      selectedDuration.photos,
      `Формат передачі: ${selectedDuration.delivery}`,
      `Термін здачі: ${deliveryTime}`,
    ];

    includedList.replaceChildren(
      ...includedItems.map((text) => {
        const li = document.createElement('li');
        li.className = 'flex items-center gap-2';
        const span = document.createElement('span');
        span.textContent = text;
        li.append('✓ ', span);
        return li;
      })
    );

    // Готовий розрахунок для прихованого поля форми заявки
    if (payloadInput) {
      const addonsText = selectedAddons.length
        ? selectedAddons.map((a) => `${a.shortLabel} (+${a.price} грн)`).join(', ')
        : 'не обрано';

      payloadInput.value = [
        `Формат: ${currentMode.toUpperCase()}`,
        `Послуга: ${selectedType.label} (${selectedDuration.label} — ${selectedDuration.price} грн)`,
        `Учасників: ${people.value} (додатково: ${extraPeople}, +${peopleTotal} грн)`,
        `Додатки: ${addonsText}`,
        `Орієнтовна сума: від ${total} грн`,
      ].join(' | ');
    }
  }

  // ================= 6. ОБРОБНИКИ ПОДІЙ =================
  modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetMode = btn.dataset.calcMode;
      if (targetMode && targetMode !== currentMode) renderMode(targetMode);
    });
  });

  typeSelect.addEventListener('change', recalculate);
  durationSelect.addEventListener('change', recalculate);
  addonsFieldset.addEventListener('change', recalculate);

  // input: миттєвий перерахунок під час набору
  participantsInput.addEventListener('input', recalculate);

  renderMode('b2c');
});