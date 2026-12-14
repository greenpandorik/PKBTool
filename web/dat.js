// HomeCare V0.4. Keep the original ASCII document, including unused IDs,
// card settings, whitespace and line endings. Only replace edited key rows.
const Dat = (() => {
  const ids = Array.from(
    { length: 60 },
    (_, i) => 6 * (11 - (i % 12)) + [1, 2, 5, 4, 3][Math.floor(i / 12)],
  );
  const keyNames = [
    null,
    "Escape",
    ...Array.from({ length: 12 }, (_, i) => "F" + (i + 1)),
    "Backquote",
    ...[..."1234567890"].map((x) => "Digit" + x),
    "Minus",
    "Equal",
    "Backspace",
    "Tab",
    ...[..."QWERTYUIOP"].map((x) => "Key" + x),
    "BracketLeft",
    "BracketRight",
    "Backslash",
    "CapsLock",
    ...[..."ASDFGHJKL"].map((x) => "Key" + x),
    "Semicolon",
    "Quote",
    "Enter",
    "Shift",
    ...[..."ZXCVBNM"].map((x) => "Key" + x),
    "Comma",
    "Period",
    "Slash",
    null,
    "Ctrl",
    "Meta",
    "Alt",
    "Space",
  ];
  const mods = ["Ctrl", "Shift", "Alt", "Meta"];
  const raw = (s) =>
    typeof s === "string" &&
    /^DAT:(?:[0-9]{1,3},){0,54}[0-9]{1,3}$/.test(s) &&
    s
      .slice(4)
      .split(",")
      .every((x) => Number(x) <= 255);
  const invalid = () => {
    throw Error(tr("Ожидается DAT V0.4 с 84 ID и 6 слоями."));
  };
  const index = (id, l) => (l - 1) * 84 + id - 1;
  function parse(source) {
    if (
      typeof source !== "string" ||
      source.length > 180000 ||
      /[^\t\r\n\x20-\x7e]/.test(source)
    )
      invalid();
    const lines = source.split(/(\r?\n)/);
    const rows = new Map();
    let section = 0,
      settings = 0;
    const markers = [
      "END OF KEY FILE",
      "START OF CARD FILE",
      "END OF CARD FILE",
      "START OF KEY BOARD SET FILE",
      "END OF KEY BOARD SET FILE",
      "END OF FILE",
    ];
    if (!/^\*[^\r\n]*Version\s*:\s*V0\.4\s*$/im.test(source)) invalid();
    for (let i = 0; i < lines.length; i += 2) {
      const line = lines[i].trim();
      if (!line) continue;
      if (line.startsWith("*")) {
        const label = line.replace(/^\*+|\*+$/g, "").trim();
        if (markers.includes(label)) {
          if (markers[section] !== label) invalid();
          section++;
        } else if (section !== 0) invalid();
        continue;
      }
      if (!/^<\s*\d+(?:[ \t]+\d+)*\s*>$/.test(line)) invalid();
      const values = line.slice(1, -1).trim().split(/\s+/).map(Number);
      if (values.some((x) => x > 255)) invalid();
      if (section === 2 || section === 4) {
        if (
          section === 2 &&
          (values.length !== 7 || values[0] !== settings || settings >= 3)
        )
          invalid();
        if (section === 4 && (values.length !== 4 || settings !== 3)) invalid();
        settings++;
        continue;
      }
      const [id, l, ...codes] = values;
      if (section !== 0 || !id || id > 84 || !l || l > 6 || codes.length > 55)
        invalid();
      const k = index(id, l);
      if (rows.has(k)) invalid();
      rows.set(k, { id, l, codes, i });
    }
    if (section !== 6 || rows.size !== 504 || settings !== 4) invalid();
    return { rows, lines };
  }
  function decodeKey(v) {
    const steps = [];
    let held = [];
    for (const n of v) {
      const name = keyNames[n];
      if (!name || held.includes(name))
        return { combo: ["DAT:" + v.join(",")] };
      if (mods.includes(name)) held.push(name);
      else {
        steps.push([...held, name]);
        held = [];
      }
    }
    if (held.length === 1 && !steps.length) return { combo: held };
    if (held.length || steps.length > 32)
      return { combo: ["DAT:" + v.join(",")] };
    return steps.length > 1
      ? { type: "macro", steps }
      : { combo: steps[0] || [] };
  }
  function project(source, title) {
    const { rows } = parse(source);
    const layers = Array.from({ length: 6 }, (_, l) =>
      ids.map((id) => ({
        name: "",
        color: 0,
        type: "combo",
        combo: [],
        steps: [],
        text: "",
        ...decodeKey(rows.get(index(id, l + 1)).codes),
      })),
    );
    return {
      format: "pkbtool-layout/1",
      model: "PKB-60",
      title: title.slice(0, 46).trim() || "DAT",
      layers,
      dat: source,
    };
  }
  function encodeKey(key) {
    if (key.type === "combo" && key.combo.length === 1 && raw(key.combo[0]))
      return key.combo[0].slice(4).split(",").map(Number);
    if (
      key.type === "text" ||
      (key.type === "macro" && key.steps.includes(500))
    )
      return null;
    const a = (key.type === "combo" ? key.combo : key.steps.flat()).map((x) =>
      keyNames.indexOf(x),
    );
    if (a.some((n) => n < 1) || a.length > 55) return null;
    return a;
  }
  function exportFile(p) {
    const { lines, rows } = parse(p.dat);
    p.layers.forEach((layer, l) =>
      layer.forEach((key, j) => {
        const row = rows.get(index(ids[j], l + 1)),
          v = encodeKey(key);
        if (!v)
          throw Error(
            tr("Нет представления в DAT. Сохраните проект в JSON.") +
              " " +
              tr("Слой") +
              " " +
              (l + 1) +
              " · ID " +
              ids[j],
          );
        if (String(row.codes) !== String(v))
          lines[row.i] = "<" + [row.id, row.l, ...v].join(" ") + " >";
      }),
    );
    return lines.join("");
  }
  // Comparison is conditional on explicit protocol assumptions, not a
  // conversion of device settings. Never substitute empty for absent records.
  function mapping(other) {
    if (other.rows || other.keys.length !== 504) return "zero";
    const pairs = new Set();
    for (const { id, layer } of other.keys) {
      if (!Number.isInteger(id) || id < 1 || id > 84 ||
          !Number.isInteger(layer) || layer < 1 || layer > 6) return "zero";
      pairs.add(index(id, layer));
    }
    return pairs.size === 504 ? "one" : "zero";
  }
  function compare(reference, other, mode = mapping(other)) {
    const diffs = [];
    let checked = 0,
      missing = 0;
    const keys =
      other.rows ||
      new Map(other.keys.map((k) => [k.layer + ":" + k.id, k.hex]));
    for (const [k, row] of reference.rows) {
      const { id, l, codes } = row;
      const hw =
        mode === "packed" ? ids.indexOf(id) : mode === "one" ? id : id - 1;
      const bytes = keys.get(l + ":" + hw);
      const value = other.rows
        ? keys.get(k).codes
        : bytes === undefined
          ? null
          : (bytes.match(/../g) || []).map((s) => parseInt(s, 16));
      if (value === null) missing++;
      else checked++;
      if (value === null || String(value) !== String(codes))
        diffs.push({
          id,
          l,
          hw,
          expected: codes,
          actual: value,
          pos: ids.indexOf(id),
        });
    }
    return { diffs, checked, missing };
  }
  return {
    ids,
    parse,
    project,
    raw,
    exportFile,
    compare,
    mapping,
    encodeKey,
    decodeKey,
  };
})();
