(() => {
  const st = $("studio"),
    box = $("edbox"),
    body = $("content"),
    main = document.querySelector("main");
  Object.assign(paths, {
    layers: "M12 3 2 8l10 5 10-5ZM2 12l10 5 10-5M2 16l10 5 10-5",
    down: "m6 9 6 6 6-6",
    trash: "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15m-9 4v7m4-7v7",
    pencil: "M4 16 16 4q2-2 4 0t0 4L8 20l-5 1zM14 6l4 4",
    paste: "M8 5H4v16h16V5h-4M8 3h8v5H8z",
    undo: "M9 5 3 11l6 6M3 11h11q7 0 7 8",
    redo: "M15 5l6 6-6 6m6-6H10q-7 0-7 8",
    mouse: "M5 10a7 7 0 0 1 14 0v5a7 7 0 0 1-14 0ZM12 7v3",
    file: "M5 2h9l5 5v15H5ZM14 2v6h5M9 13h6m-6 4h4",
    eye: "M2 12q10-16 20 0-10 16-20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
    rec: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
    check: "m5 12 5 5L20 6",
    close: "M6 6l12 12M6 18 18 6",
    plus: "M12 4v16M4 12h16",
  });
  document
    .querySelectorAll("[data-s]")
    .forEach((e) => (e.outerHTML = icon(e.dataset.s)));
  const E = (tag, cls = "", txt = "") => {
      let e = document.createElement(tag);
      e.className = cls;
      e.textContent = txt;
      return e;
    },
    btn = (label, fn, cls = "") => {
      let b = E("button", cls, label);
      b.onclick = fn;
      return b;
    },
    on = (id, fn) => ($(id).onclick = fn);
  const names = () => [
      tr("Основная касса"),
      tr("Экспресс-касса"),
      tr("Функциональные клавиши"),
      tr("Пустая раскладка"),
    ],
    colors = () => [
      tr("Молочный"),
      tr("Серый"),
      tr("Графит"),
      tr("Жёлтый"),
      tr("Голубой"),
      tr("Мятный"),
      tr("Коралловый"),
    ];
  const addr = (n) => "ABCDE"[Math.floor(n / 12)] + ((n % 12) + 1),
    fresh = () => ({
      name: "",
      color: 0,
      type: "combo",
      combo: [],
      text: "",
      steps: [],
    }),
    clone = (x) => JSON.parse(JSON.stringify(x));
  const mods = ["Ctrl", "Alt", "Shift", "Meta"],
    codes = [
      ...Array.from({ length: 24 }, (_, i) => "F" + (i + 1)),
      ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    ]
      .map((x) => (x.length === 1 ? "Key" + x : x))
      .concat(
        [..."1234567890"].map((x) => "Digit" + x),
        [
          "Enter",
          "Escape",
          "Tab",
          "Space",
          "Backspace",
          "Delete",
          "Insert",
          "Home",
          "End",
          "PageUp",
          "PageDown",
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
          "PrintScreen",
          "ScrollLock",
          "Pause",
          "CapsLock",
          "NumLock",
          "ContextMenu",
          "Backquote",
          "Minus",
          "Equal",
          "Backslash",
          "BracketLeft",
          "BracketRight",
          "Semicolon",
          "Quote",
          "Comma",
          "Period",
          "Slash",
          "IntlBackslash",
        ],
        [..."0123456789"].map((x) => "Numpad" + x),
        [
          "NumpadAdd",
          "NumpadSubtract",
          "NumpadMultiply",
          "NumpadDivide",
          "NumpadDecimal",
          "NumpadEnter",
        ],
      );
  const pretty = (x) =>
    ({
      Escape: "Esc",
      ArrowLeft: "←",
      ArrowRight: "→",
      ArrowUp: "↑",
      ArrowDown: "↓",
      NumpadAdd: "Num +",
      NumpadSubtract: "Num −",
      NumpadMultiply: "Num ×",
      NumpadDivide: "Num ÷",
      NumpadDecimal: "Num .",
      NumpadEnter: "Num ↵",
      Minus: "−",
      Equal: "=",
      Slash: "/",
      Backslash: "\\",
      Period: ".",
      Comma: ",",
      Semicolon: ";",
      Quote: "'",
      BracketLeft: "[",
      BracketRight: "]",
      Backquote: "`",
    })[x] || x.replace(/^(Key|Digit)/, "").replace("Numpad", "Num ");
  function template(t) {
    const layers = Array.from({ length: 6 }, () =>
        Array.from({ length: 60 }, fresh),
      ),
      a = layers[0];
    function bind(n, label, code, tone) {
      Object.assign(a[n], {
        name: label,
        color: tone,
        combo: code.split("+"),
      });
    }
    if (t === 2)
      for (let i = 0; i < 60; i++)
        bind(
          i,
          "",
          [...["", "Ctrl+", "Alt+", "Shift+", "Ctrl+Shift+"]][
            Math.floor(i / 12)
          ] +
            "F" +
            ((i % 12) + 1),
          [0, 4, 1, 5, 3][Math.floor(i / 12)],
        );
    if (t < 2) {
      const labels = [
        tr("Esc|Поиск|Товар|Цена|Кол-во|Вес|Код|Карта|7|8|9|⌫"),
        tr("Чек|Копия|Отмена|Повтор|Удалить|Ввод|Марка|Бонусы|4|5|6|×"),
        tr("Меню|Клиент|Купон|Баллы|Скидка|Сумма|Промо|Итог|1|2|3|−"),
        tr("Смена|Отчёт|Внести|Выдать|Возврат|Корр.|Чек X|Чек Z|0|00|,|+"),
        tr("Помощь|Кассир|Ящик|Печать|←|↑|↓|→|Нал.|Карта|СБП|Ввод"),
      ]
        .join("|")
        .split("|");
      const special = {
        0: "Escape",
        11: "Backspace",
        23: "NumpadMultiply",
        28: "Ctrl+F8",
        35: "NumpadSubtract",
        45: "KeyZ",
        46: "NumpadDecimal",
        47: "NumpadAdd",
        52: "ArrowLeft",
        53: "ArrowUp",
        54: "ArrowDown",
        55: "ArrowRight",
        59: "NumpadEnter",
      };
      labels.forEach((x, i) => {
        if (t === 1 && i % 12 < 7 && ![0, 1, 16, 28, 40, 51].includes(i))
          return;
        const tone = [0, 59].includes(i)
          ? 2
          : [16, 40].includes(i)
            ? 3
            : i === 28
              ? 6
              : [56, 57, 58].includes(i)
                ? 5
                : [7, 19, 30, 31].includes(i)
                  ? 4
                  : i < 8 || i % 12 === 11 || i >= 48 || i === 45
                    ? 1
                    : 0;
        bind(
          i,
          x,
          special[i] ||
            (/^\d$/.test(x)
              ? "Numpad" + x
              : ["", "Ctrl+", "Shift+", "Alt+", "Ctrl+Shift+"][
                  Math.floor(i / 12)
                ] +
                "F" +
                ((i % 12) + 1)),
          tone > 2 ? 0 : tone,
        );
      });
      a[45].type = "macro";
      a[45].steps = [["Numpad0"], ["Numpad0"]];
      a[45].combo = [];
      a[31].combo = ["Shift", "F10"];
      a[17].name = tr("Штрихкод");
      a[19].combo = ["Ctrl", "Shift", "F8"];
      a[7].name = tr("Лоял.");
    }
    return {
      format: "pkbtool-layout/1",
      model: "PKB-60",
      title: names()[t],
      layers,
    };
  }
  let p = template(0),
    bank = 0,
    pos = 28,
    clip = null,
    past = [],
    future = [],
    legend = false,
    drag = null,
    baseline = JSON.stringify(p),
    modified = false,
    opened = false,
    rec = null;
  const cur = () => p.layers[bank][pos],
    act = (k) =>
      k.type === "combo"
        ? k.combo.map(pretty).join("+")
        : k.type === "text"
          ? k.text
          : k.steps.length
            ? "×" + k.steps.length
            : "";
  const snapshot = () => ({ p: clone(p), pos, bank });
  function history() {
    past.push(snapshot());
    if (past.length > 80) past.shift();
    future = [];
  }
  function edit(fn) {
    history();
    fn(cur());
    render();
  }
  function travel(from, to) {
    if (!from.length) return;
    to.push(snapshot());
    ({ p, pos, bank } = from.pop());
    render();
  }
  on("undo", () => travel(past, future));
  on("redo", () => travel(future, past));
  const state = () => {
    modified = JSON.stringify(p) !== baseline;
    window.projectDirty = modified;
    $("state").textContent = modified
      ? tr("Есть несохранённые изменения")
      : opened
        ? tr("Проект сохранён в файле")
        : tr("Пример раскладки");
    $("undo").disabled = !past.length;
    $("redo").disabled = !future.length;
  };
  window.addEventListener("beforeunload", (e) => {
    if (modified) {
      e.preventDefault();
      e.returnValue = "";
    }
  });

  const smallScreen = matchMedia("(max-width:660px)");
  let overview = false,
    held = new Set(),
    keyCode = "";
  const groups = () => [
    ["F1 – F12", codes.slice(0, 12)],
    ["F13 – F24", codes.slice(12, 24)],
    [tr("Буквы"), codes.slice(24, 50)],
    [tr("Цифры"), codes.slice(50, 60)],
    [tr("Служебные"), codes.slice(60, 81)],
    [tr("Знаки"), codes.slice(81, 93)],
    [tr("Цифровой блок"), codes.slice(93)],
  ];
  function updateZoom() {
    const half = smallScreen.matches && !overview,
      side = Math.floor((pos % 12) / 6);
    $("board").classList.toggle("half", half);
    [...$("board").children].forEach(
      (b, i) => (b.hidden = half && Math.floor((i % 12) / 6) !== side),
    );
    [...$("parts").children].forEach((b, i) =>
      mark(b, i === (overview ? 2 : side)),
    );
  }
  smallScreen.addEventListener("change", updateZoom);
  [tr("Левая"), tr("Правая"), tr("Обзор")].forEach((x, i) =>
    $("parts").append(
      btn(x, () => {
        overview = i === 2;
        if (i < 2 && Math.floor((pos % 12) / 6) !== i) pos += i ? 6 : -6;
        render();
      }),
    ),
  );
  function syncPad() {
    const seq = mods.filter((m) => held.has(m));
    if (keyCode) seq.push(keyCode);
    keycaps($("pending"), seq, tr("Не выбрано"));
    [...$("mods").children].forEach((b) => mark(b, held.has(b.textContent)));
    [...$("pad").children].forEach((b) => mark(b, b.dataset.code === keyCode));
    $("apply").disabled =
      !keyCode || JSON.stringify(seq) === JSON.stringify(cur().combo);
  }
  mods.forEach((m) =>
    $("mods").append(
      btn(m, () => {
        if (held.has(m)) held.delete(m);
        else held.add(m);
        syncPad();
      }),
    ),
  );
  groups().forEach(([name], i) => $("group").add(new Option(name, String(i))));
  $("group").onchange = () => {
    const items = groups()[Number($("group").value)][1];
    $("pad").replaceChildren();
    $("pad").style.gridTemplateColumns =
      "repeat(" +
      (items.some((c) => pretty(c).length > 4) ? 3 : 4) +
      ",minmax(0,1fr))";
    items.forEach((c) => {
      const b = btn(pretty(c), () => {
        keyCode = c;
        syncPad();
      });
      b.dataset.code = c;
      $("pad").append(b);
    });
    syncPad();
  };
  function resetPad() {
    held.clear();
    keyCode = "";
    $("group").selectedIndex = Math.max(
      0,
      groups().findIndex((g) => g[1].includes(cur().combo.at(-1))),
    );
    $("group").onchange();
    updateZoom();
  }
  on("apply", () => {
    if (keyCode)
      edit((k) => (k.combo = [...mods.filter((m) => held.has(m)), keyCode]));
  });
  function previewTemplate(i) {
    const t = template(i),
      diff = [];
    t.layers.forEach((l, n) =>
      l.forEach((k, j) => {
        const old = p.layers[n][j];
        if (JSON.stringify(old) !== JSON.stringify(k))
          diff.push([n, j, old, k]);
      }),
    );
    pop(t.title);
    body.append(
      E(
        "p",
        "",
        diff.length
          ? tr("Изменений во всех слоях — ") + diff.length
          : tr("Все клавиши уже совпадают."),
      ),
    );
    const list = E("div", "changes");
    const desc = (k) =>
      [
        k.name,
        k.type === "macro"
          ? k.steps
              .map((x) => (x === 500 ? tr("0,5 с") : x.map(pretty).join("+")))
              .join(" / ")
          : act(k),
      ]
        .filter(Boolean)
        .join(" · ") || tr("Пусто");
    for (const [n, j, a, b] of diff) {
      const row = E("details"),
        sum = E(
          "summary",
          "",
          tr("Слой ") +
            (n + 1) +
            " · " +
            addr(j) +
            " · " +
            (a.name || b.name || tr("Без подписи")),
        );
      row.append(
        sum,
        E("p", "", tr("Сейчас — ") + desc(a) + " (" + colors()[a.color] + ")"),
        E("p", "", tr("Станет — ") + desc(b) + " (" + colors()[b.color] + ")"),
      );
      list.append(row);
    }
    body.append(list);
    buttons(tr("Применить"), () => {
      close();
      edit(() => {
        p = t;
        bank = 0;
        pos = i === 3 ? 0 : 28;
      });
    });
  }

  function select(n) {
    pos = n;
    render();
  }
  function paint() {
    updateDat();
    const items = p.layers[bank];
    $("used").textContent =
      tr("Назначено ") + items.filter((k) => act(k)).length + tr(" из 60");
    items.forEach((k, i) => {
      const b = $("board").children[i],
        v = act(k),
        s = legend ? v : k.name || v;
      const face =
        p.dat &&
        k.type === "macro" &&
        JSON.stringify(k.steps) === '[["Digit0"],["Digit0"]]'
          ? "00"
          : p.dat && s === "Backspace"
            ? "Bksp"
            : s;
      b.className =
        "key" +
        (i === pos ? " sel" : "") +
        (s.length <= 2 ? " short" : s.length > 6 ? " long" : "");
      const delta = comparison?.marks.get(bank + 1 + ":" + i);
      b.classList.toggle("datdiff", !!delta);
      b.dataset.tone = k.color;
      b.firstChild.textContent = face || (p.dat ? "—" : addr(i));
      b.lastChild.textContent =
        !legend && k.name.length > 1 && v.length < 13 && k.type === "combo"
          ? v
          : "";

      b.title =
        addr(i) +
        " · " +
        (k.name || tr("Без названия")) +
        " · " +
        (v || tr("Нет назначения"));
      if (p.dat) {
        b.lastChild.textContent = "ID " + Dat.ids[i];
        b.title +=
          datId(i) +
          (delta
            ? " · " + datName(delta.expected) + " → " + datName(delta.actual)
            : "");
      }
      b.setAttribute("aria-label", b.title);
      b.setAttribute("aria-pressed", i === pos);
      b.tabIndex = i === pos ? 0 : -1;
    });
    state();
  }
  for (let i = 0; i < 60; i++) {
    let b = btn("", () => select(i));
    b.append(E("span"), E("small"));
    b.draggable = true;
    b.ondragstart = (e) => {
      drag = i;
      e.dataTransfer.setData("text/plain", addr(i));
      e.dataTransfer.effectAllowed = "move";
    };
    b.ondragover = (e) => {
      if (drag !== null) {
        e.preventDefault();
        b.classList.add("over");
      }
    };
    b.ondragleave = () => b.classList.remove("over");
    b.ondragend = () => {
      drag = null;
      document
        .querySelectorAll(".over")
        .forEach((x) => x.classList.remove("over"));
    };
    b.ondrop = (e) => {
      e.preventDefault();
      if (drag !== null && drag !== i)
        edit(() => {
          let a = p.layers[bank];
          [a[i], a[drag]] = [a[drag], a[i]];
          pos = i;
        });
      drag = null;
    };
    b.ondblclick = () => {
      if (cur().type === "combo") capture(false);
      else if (cur().type === "text") $("phrase").focus();
      else capture(true);
    };
    b.onkeydown = (e) => {
      const delta = {
        ArrowUp: -12,
        ArrowDown: 12,
        ArrowRight: 1,
        ArrowLeft: -1,
      }[e.key];
      if (delta) {
        e.preventDefault();
        select(Math.max(0, Math.min(59, i + delta)));
        $("board").children[pos].focus();
      }
    };
    $("board").append(b);
  }
  for (let i = 0; i < 6; i++)
    $("banks").append(
      btn(String(i + 1), () => {
        bank = i;
        render();
      }),
    );
  colors().forEach((c, i) => {
    const b = btn("", () => edit((k) => (k.color = i)));
    b.dataset.tone = i;
    b.title = c;
    b.setAttribute("aria-label", c);
    $("swatches").append(b);
  });
  const mark = (b, is) => b.setAttribute("aria-pressed", is);
  function keycaps(el, v, msg) {
    el.replaceChildren();
    if (!v.length) {
      el.textContent = msg;
      return;
    }
    v.forEach((x, i) => {
      if (i) el.append(E("span", "", "+"));
      el.append(E("kbd", "", pretty(x)));
    });
  }
  function render(keepPad = false) {
    if (!keepPad) resetPad();
    else syncPad();
    let k = cur();
    $("pname").textContent = p.title;
    $("rotor").style.transform = "rotate(" + (bank * 36 - 30) + "deg)";
    [...$("banks").children].forEach((b, i) => mark(b, i === bank));
    $("address").textContent =
      (k.name || tr("Клавиша")) + " · " + addr(pos) + datId(pos);
    $("caption").value = k.name;
    $("phrase").value = k.text;
    $("pastekey").disabled = !clip;
    [...$("swatches").children].forEach((b, i) => {
      mark(b, k.color === i);
      b.innerHTML = k.color === i ? icon("check") : "";
    });
    for (let b of $("actions").children) {
      const a = b.dataset.act;
      mark(b, a === k.type);
      $(a + "area").hidden = a !== k.type;
    }
    keycaps($("comboout"), k.combo, tr("Нет назначения"));
    if (p.dat) $("datcodes").textContent = "DAT · " + datName(Dat.encodeKey(k));
    $("datcodes").hidden = !p.dat;
    const duplicates = p.layers[bank].flatMap((a, i) =>
      i !== pos &&
      k.combo.length &&
      a.type === "combo" &&
      act(a) === k.combo.map(pretty).join("+")
        ? [addr(i)]
        : [],
    );
    $("clash").hidden = !duplicates.length;
    $("clash").textContent =
      tr("То же сочетание назначено на ") + duplicates.join(", ");
    $("steps").replaceChildren();
    k.steps.forEach((v, i) => {
      const row = E("div", "row");
      row.append(
        E(
          "span",
          "",
          v === 500 ? tr("Пауза 0,5 с") : v.map(pretty).join(" + "),
        ),
        E("div", "sp"),
      );
      const del = btn("", () => edit((k) => k.steps.splice(i, 1)), "ib");
      del.innerHTML = icon("close");
      del.title = tr("Убрать шаг");
      row.append(del);
      $("steps").append(row);
    });
    $("append").disabled = $("delay").disabled = k.steps.length >= 32;
    paint();
  }
  for (const b of $("actions").children)
    b.onclick = () => {
      if (b.dataset.act !== cur().type) edit((k) => (k.type = b.dataset.act));
    };
  for (const [id, key] of [
    ["caption", "name"],
    ["phrase", "text"],
  ]) {
    let start = true;
    $(id).onfocus = () => (start = true);
    $(id).oninput = (e) => {
      if (start) history();
      start = false;
      cur()[key] = e.target.value;
      $("address").textContent =
        (cur().name || tr("Клавиша")) + " · " + addr(pos) + datId(pos);
      paint();
    };
  }
  on("legend", () => {
    legend = !legend;
    $("legend").lastElementChild.textContent = legend
      ? tr("Показать названия")
      : tr("Показать сочетания");
    paint();
  });
  function pop(title) {
    $("boxtitle").textContent = title;
    body.replaceChildren();
    if (!box.open) box.showModal();
  }
  function close() {
    rec = null;
    box.close();
  }
  on("closebox", close);
  box.onclose = () => (rec = null);
  function buttons(label, fn) {
    let r = E("div", "row");
    r.style.marginTop = "18px";
    r.append(E("div", "sp"), btn(tr("Отмена"), close), btn(label, fn, "ink"));
    body.append(r);
    return r.lastChild;
  }
  function option(label, sub, ico, fn) {
    let b = btn("", fn, "option");
    b.innerHTML = icon(ico);
    let d = E("div");
    d.append(E("strong", "", label), E("small", "", sub));
    b.append(d);
    body.append(b);
  }
  function confirmIt(label, text, verb, fn) {
    pop(label);
    body.append(E("p", "", text));
    buttons(verb, () => {
      close();
      fn();
    });
  }
  on("projectname", () => {
    pop(tr("Название проекта"));
    const f = E("input");
    f.maxLength = 46;
    f.value = p.title;
    body.append(f);
    const ok = buttons(tr("Готово"), () => {
      if (f.value.trim()) {
        edit(() => (p.title = f.value.trim()));
        close();
      }
    });
    f.onkeydown = (e) => {
      if (e.key === "Enter") ok.click();
    };
    f.focus();
    f.select();
  });
  on("templates", () => {
    pop(tr("Шаблоны раскладки"));
    body.append(
      E(
        "p",
        "",
        tr(
          "Готовые примеры для редактирования. Сочетания условные, проверьте их перед использованием в кассовой программе.",
        ),
      ),
    );
    names().forEach((n, i) =>
      option(
        n,
        [
          tr("Продажа, возврат, оплата и цифровой блок"),
          tr("Только основные операции и ввод суммы"),
          tr("F1–F12 с разными модификаторами"),
          tr("Все 60 клавиш свободны на каждом слое"),
        ][i],
        i === 3 ? "plus" : "keys",
        () => previewTemplate(i),
      ),
    );
    option(tr("Из файла…"), "PKBTool JSON / DAT V0.4", "folder", () => {
      close();
      $("importer").click();
    });
  });
  on("bankcopy", () => {
    pop(tr("Копировать слой ") + (bank + 1));
    body.append(
      E(
        "p",
        "",
        tr("Выберите слой, в который нужно перенести копию всех 60 клавиш."),
      ),
    );
    for (let i = 0; i < 6; i++)
      if (i !== bank)
        option(
          tr("Слой ") + (i + 1),
          tr("Назначено ") + p.layers[i].filter((k) => act(k)).length,
          "layers",
          () =>
            confirmIt(
              tr("Заменить слой ") + (i + 1) + "?",
              tr("Исходный слой останется без изменений."),
              tr("Копировать"),
              () =>
                edit(() => {
                  p.layers[i] = clone(p.layers[bank]);
                  bank = i;
                }),
            ),
        );
  });
  on("copykey", () => {
    clip = clone(cur());
    $("pastekey").disabled = false;
    $("note").textContent =
      tr("Скопировано ") +
      addr(pos) +
      tr(" · Выберите другую клавишу и нажмите Ctrl+V");
  });
  on("pastekey", () => {
    if (clip) edit(() => (p.layers[bank][pos] = clone(clip)));
  });
  on("clear", () => edit(() => (p.layers[bank][pos] = fresh())));
  function assign(v, append) {
    edit((k) => {
      if (append) {
        k.type = "macro";
        k.steps.push(v);
      } else {
        k.type = "combo";
        k.combo = v;
      }
    });
    close();
  }
  function manual(append) {
    rec = null;
    pop(tr("Выбрать сочетание"));
    body.append(E("p", "", tr("Выберите модификаторы и основную клавишу.")));
    let toggles = E("div", "row"),
      select = E("select"),
      v = append ? [] : cur().combo;
    select.setAttribute("aria-label", tr("Основная клавиша"));
    codes.forEach((x) => select.add(new Option(pretty(x), x)));
    select.value = v.at(-1) || "F1";
    select.style.marginTop = "16px";
    mods.forEach((m) => {
      const b = btn(
        m,
        () => mark(b, b.getAttribute("aria-pressed") !== "true"),
        "mod",
      );
      mark(b, v.includes(m));
      toggles.append(b);
    });
    body.append(toggles, select);
    buttons(tr("Назначить"), () =>
      assign(
        [
          ...mods.filter(
            (m, i) =>
              toggles.children[i].getAttribute("aria-pressed") === "true",
          ),
          select.value,
        ],
        append,
      ),
    );
  }
  function capture(append) {
    if (matchMedia("(pointer:coarse)").matches) return manual(append);
    if (append && cur().steps.length >= 32) return;
    pop(
      tr("Клавиша ") +
        addr(pos) +
        " · " +
        (append ? tr("Шаг макроса") : tr("Запись сочетания")),
    );
    body.append(
      E(
        "p",
        "",
        tr(
          "Зажмите модификаторы и нажмите клавишу. Для системных сочетаний используйте ручной выбор.",
        ),
      ),
    );
    let preview = E("div", "capture", tr("Ожидаю нажатие…"));
    body.append(preview);
    const r = E("div", "row");
    r.style.marginTop = "16px";
    let save = btn(tr("Назначить"), () => assign(rec.keys, append), "ink");
    save.disabled = true;
    r.append(
      btn(tr("Выбрать вручную"), () => manual(append)),
      E("div", "sp"),
      save,
    );
    body.append(r);
    rec = { save, preview, keys: [] };
  }
  on("record", () => capture(false));
  on("manual", () => manual(false));
  on("append", () => capture(true));
  on("delay", () => edit((k) => k.steps.push(500)));
  document.addEventListener(
    "keydown",
    (e) => {
      if (st.hidden) return;
      if (rec && box.open) {
        if (e.key === "Tab") return;
        if (e.key === "Escape") {
          e.preventDefault();
          close();
          return;
        }
        if (
          e.code === "Enter" &&
          rec.keys.length &&
          !e.repeat &&
          !e.ctrlKey &&
          !e.altKey &&
          !e.shiftKey &&
          !e.metaKey
        ) {
          e.preventDefault();
          rec.save.click();
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        if (e.repeat) return;
        const held = mods.filter((m) => e[m.toLowerCase() + "Key"]);
        if (codes.includes(e.code)) {
          rec.keys = [...held, e.code];
          rec.save.disabled = false;
          keycaps(rec.preview, rec.keys);
        } else {
          rec.keys = [];
          rec.save.disabled = true;
          keycaps(rec.preview, held, tr("Используйте ручной выбор"));
        }
        return;
      }
      if (box.open || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      const id =
        e.ctrlKey || e.metaKey
          ? {
              KeyZ: e.shiftKey ? "redo" : "undo",
              KeyY: "redo",
              KeyS: "exporter",
              KeyO: "importer",
              KeyC: "copykey",
              KeyV: "pastekey",
            }[e.code]
          : e.key === "Delete"
            ? "clear"
            : null;
      if (id) {
        e.preventDefault();
        $(id).click();
      }
    },
    true,
  );
  let comparison = null;
  const filename = () => p.title.replace(/[^\p{L}\p{N} _-]/gu, "_");
  const datId = (i) => (p.dat ? " · ID " + Dat.ids[i] : "");
  const datName = (v) =>
    v === null ? tr("Нет данных") : v.length ? v.join(" ") : "—";
  function datDescription(v) {
    const decoded = Dat.decodeKey(v);
    if (!v.length || Dat.raw(decoded.combo?.[0])) return datName(v);
    return (
      (decoded.steps || [decoded.combo])
        .map((c) => c.map(pretty).join("+"))
        .join(" → ") +
      " [" +
      datName(v) +
      "]"
    );
  }
  function saveDAT(text, suffix) {
    const link = E("a");
    link.href = URL.createObjectURL(
      new Blob([text], { type: "application/octet-stream" }),
    );
    link.download = filename() + suffix + ".dat";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 20000);
  }
  function datError(err) {
    pop(tr("Ошибка.") + " DAT");
    body.append(
      E(
        "p",
        "",
        err instanceof SyntaxError
          ? tr("Выберите файл JSON проекта.")
          : err.message,
      ),
    );
  }
  on("exportDat", () => {
    pop(tr("Экспорт DAT"));
    body.append(
      E(
        "p",
        "",
        tr(
          "Сохраняются коды и исходные настройки. Подписи и цвета доступны только в JSON.",
        ),
      ),
    );
    option(tr("Копия оригинала"), p.title + ".dat", "copy", () =>
      saveDAT(p.dat, "-original"),
    );
    try {
      const text = Dat.exportFile(p);
      const a = Dat.parse(p.dat).rows,
        b = Dat.parse(text).rows;
      const list = E("div", "changes");
      for (const [k, row] of a) {
        const v = b.get(k).codes;
        if (String(row.codes) !== String(v))
          list.append(
            E(
              "p",
              "",
              tr("Слой") +
                " " +
                row.l +
                " · ID " +
                row.id +
                "   " +
                datName(row.codes) +
                " → " +
                datName(v),
            ),
          );
      }
      body.append(
        E("p", "", tr("Изменений во всех слоях — ") + list.childElementCount),
        list,
      );
      buttons(tr("Экспорт DAT"), () => {
        saveDAT(text, "-edited");
        close();
      });
    } catch (err) {
      body.append(E("p", "", err.message));
    }
  });
  function compareTo(other, label, mode = Dat.mapping(other)) {
    try {
      const result = Dat.compare(Dat.parse(p.dat), other, mode);
      const changed = result.diffs.filter((d) => d.actual !== null);
      comparison = {
        ref: p.dat,
        other,
        label,
        mode,
        changed,
        marks: new Map(changed.map((d) => [d.l + ":" + d.pos, d])),
      };
      paint();
      pop(tr("Сравнение") + " · " + changed.length);
      body.append(E("p", "", tr("Оригинал DAT") + " → " + label));
      if (!other.rows) {
        body.append(
          E(
            "p",
            "",
            tr(
              "Проверка гипотезы: байты F0 — коды DAT. Нумерация и кодировка не подтверждены.",
            ),
          ),
        );
        const map = E("select");
        map.id = "idmap";
        map.setAttribute("aria-label", "ID");
        for (const [id, title] of [
          ["zero", "DAT ID = F0 ID + 1"],
          ["one", "DAT ID = F0 ID"],
          ["packed", "F0 0–59 → A1–E12"],
        ])
          map.add(new Option(title, id));
        map.value = mode;
        map.onchange = () => compareTo(other, label, map.value);
        body.append(map);
      }
      const extra = other.rows ? 0 : other.keys.length - result.checked;
      body.append(
        E(
          "p",
          "",
          tr("Проверено") +
            ": " +
            result.checked +
            " / 504 · " +
            tr("Нет данных") +
            ": " +
            result.missing +
            (extra ? " · F0 +" + extra : ""),
        ),
      );
      const list = E("div", "changes datlist");
      for (const d of changed) {
        const row = btn("", () => {
          close();
          bank = d.l - 1;
          select(d.pos);
          $("board").children[pos].focus();
        });
        row.disabled = d.pos < 0;
        row.append(
          E(
            "strong",
            "",
            tr("Слой") +
              " " +
              d.l +
              " · " +
              (d.pos < 0 ? "" : addr(d.pos) + " · ") +
              "ID " +
              d.id +
              (other.rows ? "" : " / F0 " + d.hw),
          ),
          E(
            "span",
            "",
            datDescription(d.expected) + " → " + datDescription(d.actual),
          ),
        );
        list.append(row);
      }
      body.append(list);
      if (!changed.length)
        body.append(
          E(
            "p",
            "",
            result.checked
              ? tr("Доступные записи совпадают")
              : tr("Нет данных"),
          ),
        );
      buttons(tr("Готово"), close);
    } catch (err) {
      datError(err);
    }
  }
  on("compareDat", () => {
    pop(tr("Сравнение"));
    body.append(
      E(
        "p",
        "",
        tr("Эталон — исходный DAT без правок. Сравниваются только назначения."),
      ),
    );
    if (comparison)
      option(
        tr("Сравнение") + " · " + comparison.changed.length,
        comparison.label,
        "eye",
        () => compareTo(comparison.other, comparison.label, comparison.mode),
      );
    if (snap && !snap.demo)
      option(tr("Текущий снимок"), source, "keys", () =>
        compareTo(snap, source),
      );
    option(tr("Из файла…"), "*.pkb.json / *.dat", "folder", () =>
      $("datOther").click(),
    );
  });
  $("datOther").onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      if (file.size > 1024 * 1024) throw Error(tr("Файл больше 1 МБ."));
      if (/\.dat$/i.test(file.name))
        return compareTo(Dat.parse(await file.text()), file.name);
      const d = JSON.parse(await file.text());
      if (
        d.demo ||
        d.format !== "pkbtool/1" ||
        d.usb !== "0483:5017" ||
        d.opcode_offset !== 1 ||
        d.end_f6 !== true
      )
        throw Error(tr("Нужен снимок PKBTool 0.3."));
      compareTo(decode(d.reports_hex, false), file.name);
    } catch (err) {
      datError(err);
    }
  };
  on("endDiff", () => {
    comparison = null;
    paint();
  });
  let lastSource = null,
    hiddenKeys = [];
  function extraCount(src) {
    if (src !== lastSource) {
      lastSource = src;
      hiddenKeys = [...Dat.parse(src).rows.values()].filter(
        (r) => r.codes.length && !Dat.ids.includes(r.id),
      );
    }
    return hiddenKeys.length;
  }
  on("extras", () => {
    pop(tr("Вне схемы"));
    for (const r of hiddenKeys)
      body.append(
        E(
          "p",
          "",
          tr("Слой") +
            " " +
            r.l +
            " · ID " +
            r.id +
            " · " +
            datDescription(r.codes),
        ),
      );
  });
  function updateDat() {
    if (comparison && comparison.ref !== p.dat) comparison = null;
    $("datbar").hidden = !p.dat;
    $("endDiff").hidden = !comparison;
    $("extras").hidden = !p.dat || !extraCount(p.dat);
    $("extras").textContent = tr("Вне схемы") + " · " + hiddenKeys.length;
    $("datnotice").hidden = !p.dat;
    if (!p.dat) {
      for (const b of $("banks").children) b.classList.remove("hasdiff");
      return;
    }

    $("datstatus").textContent = comparison
      ? tr("Сравнение") +
        " · " +
        comparison.changed.length +
        " · " +
        comparison.label
      : tr("DAT · Позиции предварительные");
    [...$("banks").children].forEach((b, i) =>
      b.classList.toggle(
        "hasdiff",
        !!comparison?.changed.some((d) => d.l === i + 1),
      ),
    );
  }

  on("exporter", () => {
    const blob = new Blob([JSON.stringify(p, null, 2)], {
        type: "application/json",
      }),
      a = E("a");
    a.href = URL.createObjectURL(blob);
    a.download =
      p.title.replace(/[^\p{L}\p{N} _-]/gu, "_") + ".pkb-layout.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 20000);
    baseline = JSON.stringify(p);
    opened = true;
    state();
    $("state").textContent = tr("Файл передан браузеру");
  });
  function validate(d) {
    const check = (ok) => {
      if (!ok)
        throw Error(
          tr(
            "Неверный формат шаблона. Нужен проект PKBTool .pkb-layout.json с шестью слоями.",
          ),
        );
    };
    if (d?.format === "pkbtool/1")
      throw Error(
        tr("Это снимок устройства. Откройте его на вкладке «Устройство»."),
      );
    const valid = (s, n) => typeof s === "string" && s.length <= n;
    const combo = (v) =>
      Array.isArray(v) &&
      v.length <= 5 &&
      codes.includes(v.at(-1)) &&
      v.slice(0, -1).every((m, i) => mods.includes(m) && v.indexOf(m) === i);
    check(
      d?.format === "pkbtool-layout/1" &&
        d.model === "PKB-60" &&
        valid(d.title, 46) &&
        d.title.trim() &&
        Array.isArray(d.layers) &&
        d.layers.length === 6,
    );
    for (let a of d.layers) {
      check(Array.isArray(a) && a.length === 60);
      for (let k of a) {
        check(
          k &&
            valid(k.name, 22) &&
            Number.isInteger(k.color) &&
            k.color >= 0 &&
            k.color < 7 &&
            ["combo", "macro", "text"].includes(k.type) &&
            valid(k.text, 160) &&
            Array.isArray(k.combo) &&
            (!k.combo.length ||
              combo(k.combo) ||
              (k.combo.length === 1 &&
                (mods.includes(k.combo[0]) || Dat.raw(k.combo[0])))) &&
            Array.isArray(k.steps) &&
            k.steps.length <= 32 &&
            k.steps.every((v) => v === 500 || combo(v)),
        );
      }
    }
    if (d.dat !== undefined) Dat.parse(d.dat);
    return d;
  }
  on("importer", () => $("projectfile").click());
  $("projectfile").onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      if (file.size > 4000000)
        throw Error(tr("Допустимый размер проекта — 4 МБ."));
      const text = await file.text();
      let next = validate(
        /\.dat$/i.test(file.name)
          ? Dat.project(text, file.name.slice(0, -4))
          : JSON.parse(text),
      );
      const use = () => {
        comparison = null;
        history();
        p = next;
        baseline = JSON.stringify(p);
        opened = true;
        bank = pos = 0;
        render();
      };
      if (modified)
        confirmIt(
          tr("Открыть проект?"),
          tr("Текущий проект будет заменён. Замена доступна в истории отмены."),
          tr("Открыть"),
          use,
        );
      else use();
    } catch (err) {
      pop(tr("Не удалось открыть файл"));
      body.append(
        E(
          "p",
          "",
          err instanceof SyntaxError
            ? tr("Выберите файл JSON проекта.")
            : err.message,
        ),
      );
    }
  };
  on("tips", () => {
    pop(tr("Редактор раскладок"));
    for (let s of [
      tr(
        "Выберите кнопку на схеме. Двойной щелчок открывает запись. Нажмите сочетание на обычной клавиатуре и подтвердите его. Esc отменяет запись.",
      ),
      tr(
        "Если браузер перехватывает сочетание, нажмите «Выбрать вручную». Буквы соответствуют физическим клавишам US.",
      ),
      tr(
        "Перетаскивание меняет две клавиши местами. Ctrl+C и Ctrl+V копируют назначение вместе с цветом и подписью. Ctrl+Z отменяет правку.",
      ),
      tr(
        "Шаблоны содержат вымышленные примеры. A1–E12 — координаты на схеме. Соответствие аппаратным ID ещё не проверено. Сохранение создаёт JSON на компьютере. Записи в клавиатуру нет.",
      ),
    ])
      body.append(E("p", "", s));
  });
  const themeIcon = () =>
    ($("edtheme").innerHTML = icon(
      document.documentElement.classList.contains("dark") ? "sun" : "moon",
    ));
  on("edtheme", () => {
    $("theme").click();
    themeIcon();
  });
  themeIcon();
  const back = btn(tr("← Редактор"), () => {
    main.hidden = true;
    st.hidden = false;
    themeIcon();
  });
  back.id = "back";
  main.querySelector("header").prepend(back);
  on("todevice", () => {
    st.hidden = true;
    main.hidden = false;
    draw();
  });
  main.hidden = true;
  document.addEventListener("languagechange-pkb", () => {
    if (!opened && !modified && !past.length && !future.length) {
      p = template(0);
      baseline = JSON.stringify(p);
    }
    groups().forEach(([name], i) => ($("group").options[i].text = name));
    ["Левая", "Правая", "Обзор"].forEach(
      (key, i) => ($("parts").children[i].textContent = tr(key)),
    );
    colors().forEach((c, i) => {
      const b = $("swatches").children[i];
      b.title = c;
      b.setAttribute("aria-label", c);
    });
    back.textContent = tr("← Редактор");
    $("legend").lastElementChild.textContent = tr(
      legend ? "Показать названия" : "Показать сочетания",
    );
    render(true);
  });
  render();
})();
