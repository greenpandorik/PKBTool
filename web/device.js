"use strict";
setupLanguage();
const $ = (id) => document.getElementById(id);
const paths = {
  keys: "M2 4H22V20H2Z M5 8h1m3 0h1m3 0h1m3 0h1M5 12h1m3 0h1m3 0h1m3 0h1M8 16h8",
  folder: "M2 6V4h7l3 3h9v3M2 6v14h17l3-10H5l-3 10",
  save: "M3 3h14l4 4v14H3ZM7 3v6h9V3M7 21v-8h10v8",
  table: "M3 4h18v16H3ZM3 9h18M3 14h18M9 4v16",
  moon: "M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z",
  sun: "M12 7a5 5 0 1 1 0 10 5 5 0 1 1 0-10M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1",
  refresh:
    "M20 10a8 8 0 0 0-14-4L3 9m0-5v5h5m-4 5a8 8 0 0 0 14 4l3-3m0 5v-5h-5",
  read: "M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4",
  help: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 1 1 5 2l-2 2v1m0 3h.01",
  exit: "M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5",
  copy: "M8 8h12v13H8ZM4 16V4h12",
  lock: "M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6",
};
function icon(name) {
  return (
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
    paths[name] +
    '"/></svg>'
  );
}
document
  .querySelectorAll("i[data-icon]")
  .forEach((x) => (x.outerHTML = icon(x.dataset.icon)));
const demo =
  location.protocol === "file:" || location.pathname.endsWith(".html");
const secret = location.hash.slice(1);
$("demo").hidden = !demo;
$("exit").hidden = demo;
let second = null,
  secondName = "",
  snap = null,
  source = "",
  sourceName = "",
  tab = "keys",
  devs = [],
  busy = false,
  dirty = false,
  logs = [],
  rows = new Map(),
  layers = [],
  picked = null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const spaced = (s) => (s ? s.match(/../g).join(" ") : "");
const hx = (n) => n.toString(16).padStart(2, "0").toUpperCase();
function switchTheme(dark) {
  document.documentElement.classList.toggle("dark", dark);
  $("theme").innerHTML = icon(dark ? "sun" : "moon");
  try {
    localStorage.setItem("pkb-theme", dark ? "dark" : "light");
  } catch {}
}
let dark = matchMedia("(prefers-color-scheme:dark)").matches;
try {
  const t = localStorage.getItem("pkb-theme");
  if (t) dark = t === "dark";
} catch {}
switchTheme(dark);
$("theme").onclick = () =>
  switchTheme(!document.documentElement.classList.contains("dark"));
function ask(title, desc, yes) {
  return new Promise((resolve) => {
    $("heading").textContent = title;
    $("description").textContent = desc;
    $("cancel").hidden = !yes;
    $("confirm").textContent = yes || tr("Понятно");
    $("dialog").returnValue = "";
    $("dialog").onclose = () => resolve($("dialog").returnValue === "yes");
    $("confirm").onclick = () => $("dialog").close("yes");
    $("cancel").onclick = () => $("dialog").close();
    $("dialog").showModal();
  });
}
$("help").onclick = () =>
  ask(
    "PKBTool 0.3 · PKB-60",
    (demo
      ? tr(
          "Это автономный просмотрщик. Кнопка «Считать» использует вымышленные данные. Для работы по USB запустите ./pkbtool gui на Ubuntu. ",
        )
      : tr(
          "Пробная версия. Используйте запасную клавиатуру вне смены. Выберите USB-интерфейс и нажмите «Считать». ",
        )) +
      tr(
        "В строках показаны внутренние ID, в столбцах — слои. Выберите ячейку, чтобы увидеть все байты. Тире означает пустое назначение, точка — нет данных. JSON содержит исходные ответы. CSV служит для анализа. Запись настроек и формат DAT недоступны.",
      ),
  );
function status(s, record = true) {
  $("message").textContent = s;
  if (record) {
    logs.unshift([
      new Date().toLocaleTimeString(document.documentElement.lang),
      s,
    ]);
    logs.length = Math.min(300, logs.length);
    if (tab === "log") draw();
  }
}
function notice(s = "") {
  $("notice").hidden = !s;
  $("notice").textContent = s;
}
function fail(e) {
  let text = e.message || String(e);
  if (text.includes("Failed to fetch"))
    text = tr(
      "Нет связи с программой. Запустите ./pkbtool gui и откройте ссылку из терминала.",
    );
  if (text.includes("Permission denied"))
    text += tr(
      " Инструкция по доступу есть в README.md. Можно считать через sudo ./pkbtool read и открыть сохранённый JSON.",
    );
  notice(text);
  status(tr("Ошибка. ") + text);
}
async function api(path) {
  if (!/^[0-9A-F]{48}$/.test(secret))
    throw Error(tr("Откройте полную ссылку из терминала PKBTool."));
  const res = await fetch("/" + path, {
    method: "POST",
    headers: { "X-PKB": secret },
    cache: "no-store",
  });
  if (!res.ok) throw Error(await res.text());
  return res.json();
}
function controls() {
  for (const id of ["refresh", "open", "devices", "exit", "comparebtn"])
    $(id).disabled = busy;
  $("save").disabled = $("csv").disabled = busy || !snap;
  $("read").disabled = busy || !$("devices").value;
  $("readText").textContent = busy ? tr("Чтение…") : tr("Считать");
}
async function scan() {
  notice();
  $("read").disabled = true;
  $("refresh").disabled = true;
  const prev = $("devices").value;
  try {
    devs = demo
      ? [{ path: "/dev/hidraw2", ok: true, status: tr("IN 512 / OUT 512 бит") }]
      : await api("list");
    const good = devs.filter((d) => d.ok);
    $("devices").replaceChildren();
    if (good.length !== 1)
      $("devices").add(
        new Option(
          good.length
            ? tr("Выберите устройство")
            : tr("Нет доступных устройств"),
          "",
        ),
      );
    for (const d of devs) {
      const o = new Option(
        "PKB-60  ·  " + d.path + (d.ok ? "" : "  ·  " + d.status),
        d.ok ? d.path : "",
      );
      o.disabled = !d.ok;
      $("devices").add(o);
    }
    if (good.length === 1) $("devices").value = good[0].path;
    else if (good.some((d) => d.path === prev)) $("devices").value = prev;
    if (devs.length && !good.length)
      notice(
        tr(
          "Найден USB ID 0483:5017, но нет подходящего HID-интерфейса. Запустите ./pkbtool inspect.",
        ),
      );
    status(
      good.length
        ? tr("Доступно интерфейсов: ") + good.length
        : tr("Подключите PKB-60 по USB и обновите список."),
    );
  } catch (e) {
    devs = [];
    $("devices").replaceChildren();
    fail(e);
  }
  controls();
  draw();
}
$("refresh").onclick = scan;
$("devices").onchange = () => {
  controls();
  draw();
};
function grid(headers, list, cls) {
  const t = document.createElement("table");
  t.className = cls;
  const head = t.createTHead().insertRow();
  for (const h of headers) {
    const th = document.createElement("th");
    th.textContent = h;
    head.append(th);
  }
  const tbody = t.createTBody();
  for (const values of list) {
    let tr = tbody.insertRow();
    values.forEach((v, i) => {
      let c = tr.insertCell();
      c.textContent = v;
      if (cls === "other" && i === 1 && /^[A-F0-9 ]+$/.test(v))
        c.className = "code";
    });
  }
  $("view").append(t);
  return tbody;
}
function blank(title, body, button, action) {
  const el = document.createElement("div");
  el.id = "blank";
  el.innerHTML = icon("keys") + "<h2></h2><p></p>";
  el.querySelector("h2").textContent = title;
  el.querySelector("p").textContent = body;
  if (button) {
    const b = document.createElement("button");
    b.textContent = button;
    b.onclick = action;
    el.append(b);
  }
  $("view").append(el);
}
function pick(c) {
  $("view").querySelector(".selected")?.classList.remove("selected");
  c.classList.add("selected");
  const k = +c.dataset.key,
    l = +c.dataset.layer,
    v = rows.get(k).get(l);
  picked = [k, l];
  $("active").textContent = "ID " + k + tr("  /  Слой ") + l;
  $("raw").textContent =
    v === undefined
      ? tr("Запись не получена")
      : v
        ? spaced(v)
        : tr("Нет назначения");
  $("copy").disabled = !v;
  $("detail").hidden = false;
}
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText($("raw").textContent);
    status(tr("Байты скопированы"), false);
  } catch {
    status(tr("Выделите байты и нажмите Ctrl+C"), false);
  }
};
function diff() {
  $("othername").textContent = secondName;
  $("comparebtn").disabled = !snap || busy;
  if (!snap) {
    blank(
      tr("Откройте первый снимок"),
      tr("Считайте клавиатуру или выберите сохранённый JSON."),
      tr("Открыть…"),
      () => $("open").click(),
    );
    return;
  }
  if (!second) {
    blank(
      tr("Сравнение двух снимков"),
      tr(
        "Выберите ещё один файл PKBTool. Здесь появятся различия в назначениях клавиш и в настройках клавиатуры и считывателя.",
      ),
    );
    return;
  }
  const index = (s) => new Map(s.keys.map((k) => [k.id * 10 + k.layer, k.hex])),
    a = index(snap),
    b = index(second);
  const changes = [],
    fmt = (v) =>
      v == null ? tr("Нет данных") : v === "" ? tr("Пусто") : spaced(v);
  const compare = (label, x, y) => {
    if (x !== y) changes.push([label, fmt(x), fmt(y)]);
  };
  for (const n of [...new Set([...a.keys(), ...b.keys()])].sort(
    (a, b) => a - b,
  ))
    compare(
      "ID " + Math.floor(n / 10) + tr(" · Слой ") + (n % 10),
      a.get(n),
      b.get(n),
    );
  for (const [label, field] of [
    [tr("Клавиатура"), "keyboard_variants"],
    [tr("Считыватель"), "reader_variants"],
  ]) {
    const x = snap[field], y = second[field];
    for (let i = 0; i < Math.max(x.length, y.length); i++)
      compare(label + " #" + (i + 1), x[i], y[i]);
  }
  if (changes.length) {
    $("othername").textContent += tr(" · различий: ") + changes.length;
    grid(
      [tr("Параметр"), tr("Текущий снимок"), tr("Второй снимок")],
      changes,
      "other",
    );
    return;
  }
  const incomplete = [snap, second].some(
    (s) => !["60x6", "84x6"].includes(s.shape),
  );
  blank(
    incomplete
      ? tr("Доступные записи совпадают")
      : tr("Различий в настройках нет"),
    tr("Сравнены назначения и параметры F4 и F9. ") +
      (incomplete ? tr("Полнота данных не подтверждена. ") : "") +
      tr("Порядок пакетов и служебные байты не сравниваются."),
  );
}
function draw() {
  const view = $("view");
  view.replaceChildren();
  $("filters").hidden = tab !== "keys" || !snap;
  $("detail").hidden = true;
  document
    .querySelectorAll("[data-tab]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.tab === tab)),
    );
  $("context").textContent = source + (dirty ? " •" : "");
  $("context").title = source;
  $("compare").hidden = tab !== "diff";
  if (tab === "diff") {
    diff();
    return;
  }
  if (tab === "log") {
    grid([tr("Время"), tr("Событие")], logs, "other");
    return;
  }
  if (tab === "settings") {
    let data = [
      [tr("Модель"), "PKB-60  /  USB HID"],
      ["VID / PID", "0483:5017"],
      ...devs.map((d) => [d.path, d.status]),
    ];
    if (snap)
      data.push(
        [tr("Источник снимка"), source],
        [tr("Записей"), String(snap.keys.length)],
        [tr("Пакетов"), String(snap.reports_hex.length)],
        [tr("Повторов"), String(snap.repeats)],
        ...[
          [tr("Клавиатура · F4"), snap.keyboard_variants],
          [tr("Считыватель · F9"), snap.reader_variants],
        ].flatMap(([label, values]) => values.length
          ? values.map((v, i) => [label + " #" + (i + 1), spaced(v)])
          : [[label, tr("Нет ответа")]]),
        [tr("Конец передачи · F6"), tr("Получен")],
      );
    grid([tr("Параметр"), tr("Значение")], data, "other");
    return;
  }
  if (!snap) {
    if (busy)
      blank(
        tr("Идёт чтение"),
        tr(
          "Не отключайте клавиатуру, не нажимайте клавиши и не проводите карты.",
        ),
      );
    else if ($("devices").value)
      blank(
        tr("Клавиатура выбрана"),
        demo
          ? tr(
              "Нажмите «Считать», чтобы посмотреть пример. Для просмотра своего снимка откройте файл JSON.",
            )
          : tr(
              "Нажмите «Считать», чтобы получить раскладку и параметры. Дождитесь окончания операции.",
            ),
      );
    else if (devs.filter((d) => d.ok).length > 1)
      blank(
        tr("Выберите клавиатуру"),
        tr(
          "Найдено несколько подходящих интерфейсов. Укажите нужное устройство в списке сверху.",
        ),
      );
    else
      blank(
        tr("Подключите клавиатуру"),
        tr(
          "Выберите USB-устройство в списке сверху. Для просмотра сохранённой конфигурации подключение не требуется.",
        ),
        tr("Открыть снимок…"),
        () => $("open").click(),
      );
    return;
  }
  const q = $("query").value.toUpperCase().replace(/\s/g, "");
  const list = [...rows]
    .sort((a, b) => a[0] - b[0])
    .filter(([k, m]) => {
      const vals = [...m.values()];
      return (
        (!$("nonempty").checked || vals.some(Boolean)) &&
        (!q || String(k).includes(q) || vals.some((v) => v.includes(q)))
      );
    });
  $("totals").textContent =
    tr("Показано ") + list.length + tr(" из ") + rows.size;
  if (!list.length) {
    blank(
      tr("Нет совпадений"),
      tr("Измените запрос или верните пустые строки."),
      tr("Сбросить фильтры"),
      () => {
        $("query").value = "";
        $("nonempty").checked = false;
        draw();
      },
    );
    return;
  }
  const tbody = grid(
    ["ID", ...layers.map((l) => tr("Слой ") + l)],
    list.map(([k, m]) => [
      k,
      ...layers.map((l) => (m.has(l) ? spaced(m.get(l)) || "—" : "·")),
    ]),
    "matrix",
  );
  let target;
  Array.from(tbody.rows).forEach((r, i) => {
    Array.from(r.cells)
      .slice(1)
      .forEach((c, j) => {
        const k = list[i][0],
          l = layers[j];
        c.dataset.key = k;
        c.dataset.layer = l;
        if (!rows.get(k).get(l)) c.className = "empty";
        c.tabIndex = -1;
        c.title = c.textContent;
        c.onclick = () => {
          pick(c);
          c.focus();
        };
        if (picked && picked[0] === k && picked[1] === l) target = c;
        c.onkeydown = (e) => {
          const delta = {
            ArrowDown: [1, 0],
            ArrowUp: [-1, 0],
            ArrowLeft: [0, -1],
            ArrowRight: [0, 1],
          }[e.key];
          if (!delta) return;
          e.preventDefault();
          const n = tbody.rows[i + delta[0]]?.cells[j + 1 + delta[1]];
          if (n?.dataset.layer) n.click();
        };
      });
  });
  target = target || tbody.rows[0].cells[1];
  target.tabIndex = 0;
  pick(target);
  target.onfocus = () => pick(target);
}
document.querySelectorAll("[data-tab]").forEach(
  (b) =>
    (b.onclick = () => {
      tab = b.dataset.tab;
      draw();
    }),
);
$("query").oninput = draw;
$("nonempty").onchange = draw;
function decode(reports, isDemo) {
  const invalid = () => {
    throw Error(tr("Повреждённый или неподдерживаемый снимок PKBTool."));
  };
  if (!Array.isArray(reports) || reports.length < 2 || reports.length > 1024)
    invalid();
  const all = new Map();
  const reader = [], keyboard = [];
  let repeats = 0;
  reports.forEach((f, i) => {
    if (typeof f !== "string" || !/^[0-9A-F]{128}$/.test(f)) invalid();
    const b = f.match(/../g).map((s) => parseInt(s, 16)),
      op = b[1];
    if (i === reports.length - 1) {
      if (op !== 246) invalid();
      return;
    }
    if (op === 240) {
      const [, , layer, id, n] = b;
      if (layer > 6 || n > 55) invalid();
      const hex = f.slice(10, 10 + n * 2);
      let index = id * 10 + layer;
      if (all.has(index)) {
        if (all.get(index).hex !== hex) invalid();
        repeats++;
      }
      all.set(index, { id, layer, hex });
    } else if (op === 244 || op === 249) {
      const v = f.slice(4, op === 244 ? 12 : 34);
      const dest = op === 244 ? keyboard : reader;
      if (dest.includes(v)) repeats++;
      else dest.push(v);
    } else invalid();
  });
  if (!all.size) invalid();
  let shape = keyboard.length > 1 || reader.length > 1
    ? "multiple-settings"
    : !keyboard.length || !reader.length ? "missing-settings" : "unexpected-grid";
  if (shape === "unexpected-grid")
    for (const n of [60, 84])
      if (
        all.size === n * 6 &&
        [...all.values()].every((v) => v.layer > 0 && v.id < n)
      )
        shape = n + "x6";
  return {
    format: "pkbtool/1",
    usb: "0483:5017",
    end_f6: true,
    opcode_offset: 1,
    shape,
    repeats,
    keyboard_hex: keyboard.length === 1 ? keyboard[0] : null,
    reader_hex: reader.length === 1 ? reader[0] : null,
    keyboard_variants: keyboard,
    reader_variants: reader,
    keys: [...all.values()].sort((a, b) => a.id - b.id || a.layer - b.layer),
    reports_hex: reports,
    ...(isDemo ? { demo: true } : {}),
  };
}
function example() {
  const reports = [];
  function add(a) {
    reports.push([0, ...a].map(hx).join("").padEnd(128, "0"));
  }
  for (let l = 1; l <= 6; l++)
    for (let k = 0; k < 60; k++) {
      const v =
        (l > 1 && (k + l) % 4 === 1) || k === 13 || k === 48
          ? []
          : k % 7 === 0
            ? [2, 4 + (k % 22)]
            : [k < 12 ? 58 + k : 4 + ((k * 5 + l) % 52)];
      add([240, l, k, v.length, ...v]);
    }
  add([249, 1, 1, 0, 0, 0]);
  add([244, 0, 1, 1, 0]);
  add([246]);
  return decode(reports, true);
}
function load(data, name, changed) {
  if (
    data.format !== "pkbtool/1" ||
    data.usb !== "0483:5017" ||
    data.opcode_offset !== 1 ||
    data.end_f6 !== true
  )
    throw Error(tr("Ожидается файл .pkb.json, созданный PKBTool 0.3."));
  const parsed = decode(data.reports_hex, !!data.demo);
  second = null;
  secondName = "";
  snap = parsed;
  sourceName = name;
  source = (snap.demo ? tr("Пример · ") : "") + name;
  dirty = changed;
  const gridInfo = snap.keys.length === 504 && snap.keys.every(k => k.id >= 1 && k.id <= 84 && k.layer >= 1) ? " · F0 84 × 6 (ID 1–84)" : "";
  const counts = gridInfo + " · F4 ×" + snap.keyboard_variants.length + " · F9 ×" + snap.reader_variants.length;
  notice(
    ["60x6", "84x6"].includes(snap.shape)
      ? ""
      : tr(
          "Получен F6, но состав данных отличается от ожидаемого. Сохраните JSON для диагностики.",
        ) + counts,
  );
  rows = new Map();
  const ls = new Set();
  for (const k of snap.keys) {
    if (!rows.has(k.id)) rows.set(k.id, new Map());
    rows.get(k.id).set(k.layer, k.hex);
    ls.add(k.layer);
  }
  layers = [...ls].sort((a, b) => a - b);
  picked = null;
  tab = "keys";
  $("query").value = "";
  $("nonempty").checked = false;
  draw();
  $("view").scrollTop = 0;
  controls();
  status(
    (changed ? tr("Чтение завершено") : tr("Снимок открыт")) +
      " · " +
      rows.size +
      tr(" ID · записей: ") +
      snap.keys.length +
      (changed ? tr(" · Сохраните JSON") : ""),
  );
}
$("comparebtn").onclick = () => $("second").click();
$("second").onchange = async () => {
  const file = $("second").files[0];
  $("second").value = "";
  if (!file) return;
  try {
    if (file.size > 1024 * 1024) throw Error(tr("Файл больше 1 МБ."));
    const input = JSON.parse(await file.text());
    if (
      input.format !== "pkbtool/1" ||
      input.usb !== "0483:5017" ||
      input.opcode_offset !== 1 ||
      input.end_f6 !== true
    )
      throw Error(tr("Нужен снимок PKBTool 0.3."));
    const parsed = decode(input.reports_hex, !!input.demo);
    if (!!parsed.demo !== !!snap.demo)
      throw Error(tr("Демонстрационные и реальные снимки сравнивать нельзя."));
    second = parsed;
    secondName = file.name;
    notice();
    status(tr("Второй снимок · ") + secondName);
    draw();
  } catch (e) {
    fail(
      e instanceof SyntaxError
        ? Error(tr("Файл не является JSON PKBTool."))
        : e,
    );
  }
};
async function mayReplace() {
  return (
    !dirty ||
    (await ask(
      tr("Заменить текущий снимок?"),
      tr(
        "Снимок ещё не сохранён. Чтобы оставить его, нажмите «Отмена», затем «Сохранить».",
      ),
      tr("Заменить"),
    ))
  );
}
$("open").onclick = async () => {
  if (await mayReplace()) $("file").click();
};
$("file").onchange = async () => {
  let file = $("file").files[0];
  $("file").value = "";
  if (!file) return;
  try {
    if (file.size > 1024 * 1024)
      throw Error(tr("Файл больше 1 МБ. Проверьте формат."));
    load(JSON.parse(await file.text()), file.name, false);
  } catch (e) {
    fail(
      e instanceof SyntaxError
        ? Error(tr("Файл не является JSON PKBTool."))
        : e,
    );
  }
};
$("read").onclick = async () => {
  if (!(await mayReplace())) return;
  const path = $("devices").value;
  if (!path) return;
  if (
    demo &&
    snap &&
    !snap.demo &&
    !(await ask(
      tr("Открыть пример?"),
      tr(
        "Автономный просмотрщик не работает с USB. Текущий снимок заменят демонстрационные данные.",
      ),
      tr("Открыть пример"),
    ))
  )
    return;
  if (
    !demo &&
    !(await ask(
      tr("Считать конфигурацию?"),
      tr("Проверьте устройство ") +
        path +
        tr(
          ". Это экспериментальная версия для стенда. Во время чтения не нажимайте клавиши и не проводите карты.",
        ),
      tr("Считать"),
    ))
  )
    return;
  busy = true;
  notice();
  controls();
  draw();
  status(tr("Чтение ") + path + tr(" · не отключайте клавиатуру"));
  let timer,
    progress = 0;
  try {
    timer = setInterval(async () => {
      try {
        const n = demo ? (progress += 33) : await api("progress");
        if (busy)
          status(
            tr("Чтение · получено пакетов: ") +
              n +
              tr(" · не отключайте клавиатуру"),
            false,
          );
      } catch {}
    }, 220);
    const data = demo
      ? (await sleep(2350), example())
      : await api("read/" + path.split("/").pop());
    if (demo) load(data, path, true);
    else {
      load(data.snapshot, path, !data.backup);
      if (data.backup) {
        const folder = navigator.userAgent.includes("Windows")
          ? "%LOCALAPPDATA%/PKBTool/backups/"
          : "~/.local/share/pkbtool/backups/";
        status(tr("Резервная копия") + " · " + folder + data.backup);
      } else if (snap.shape !== "multiple-settings")
        notice(
          tr(
            "Нет резервной копии. Проверьте полноту данных и сохраните JSON вручную.",
          ),
        );
    }
  } catch (e) {
    fail(e);
  } finally {
    clearInterval(timer);
    busy = false;
    controls();
    draw();
  }
};
function download(raw, ext, type) {
  const url = URL.createObjectURL(new Blob([raw], { type })),
    a = document.createElement("a");
  a.href = url;
  a.download =
    (snap.demo ? "DEMO-" : "") +
    "PKB60-" +
    new Date().toISOString().slice(0, 19).replace(/:/g, "-") +
    "Z." +
    ext;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 20000);
  status(tr("Передано браузеру для сохранения · ") + a.download);
}
$("save").onclick = () => {
  download(JSON.stringify(snap, null, 2), "pkb.json", "application/json");
  dirty = false;
  $("context").textContent = source;
};
$("csv").onclick = () =>
  download(
    "\uFEFFID;Layer;Hex\r\n" +
      snap.keys
        .map((k) => [k.id, k.layer, spaced(k.hex)].join(";"))
        .join("\r\n"),
    "csv",
    "text/csv;charset=utf-8",
  );
$("exit").onclick = async () => {
  if (!(await mayReplace())) return;
  try {
    if (
      window.projectDirty &&
      !(await ask(
        tr("Есть несохранённые правки"),
        tr(
          "Сначала сохраните раскладку в редакторе или подтвердите остановку программы.",
        ),
        tr("Выйти"),
      ))
    )
      return;
    await api("quit");
    document.querySelector("main").textContent = tr(
      "PKBTool остановлен. Вкладку можно закрыть.",
    );
  } catch (e) {
    fail(e);
  }
};
window.onbeforeunload = (e) => {
  if (dirty || busy) {
    e.preventDefault();
    e.returnValue = "";
  }
};
(async () => {
  await scan();
  if (demo) load(example(), "PKB-60", false);
})();

document.addEventListener("languagechange-pkb", () => {
  if (snap) source = (snap.demo ? tr("Пример · ") : "") + sourceName;
  const good = devs.filter((d) => d.ok);
  if (good.length !== 1 && $("devices").options.length)
    $("devices").options[0].text = tr(
      good.length ? "Выберите устройство" : "Нет доступных устройств",
    );
  controls();
  draw();
  if (!busy)
    status(
      snap
        ? tr("Снимок открыт") +
            " · " +
            rows.size +
            tr(" ID · записей: ") +
            snap.keys.length +
            (dirty ? tr(" · Сохраните JSON") : "")
        : good.length
          ? tr("Доступно интерфейсов: ") + good.length
          : tr("Подключите PKB-60 по USB и обновите список."),
      false,
    );
});
