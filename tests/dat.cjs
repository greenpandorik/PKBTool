// Synthetic records only. Never commit a real cash register layout.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const dat = vm.runInNewContext(fs.readFileSync("web/dat.js", "utf8") + ";Dat", {
  tr: (s) => s,
});
const lines = ["* Version : V0.4"];
for (let layer = 1; layer <= 6; layer++)
  for (let i = 1; i <= 84; i++)
    lines.push(
      "<" +
        [
          i,
          layer,
          ...(i === 84 ? [222] : i === 1 ? [67, 2] : i === 4 ? [24, 24] : []),
        ].join(" ") +
        " >",
    );
lines.push(
  "***END OF KEY FILE***",
  "***START OF CARD FILE***",
  ...[0, 1, 2].map((n) => "<" + n + " 0 0 0 0 0 0 >"),
  "***END OF CARD FILE***",
  "***START OF KEY BOARD SET FILE***",
  "<0 0 0 0 >",
  "***END OF KEY BOARD SET FILE***",
  "***END OF FILE***",
  "",
);
const source = lines.join("\r\n");
const p = dat.project(source, "example");
assert.equal(new Set(dat.ids).size, 60);
assert.equal(dat.exportFile(p), source);
assert.equal(p.layers[0][11].combo.join("+"), "Ctrl+F1");
for (let code = 0; code < 256; code++) {
  const k = { type: "combo", ...dat.decodeKey([code]) };
  assert.equal(String(dat.encodeKey(k)), String(code));
}
p.layers[0][11].combo = ["Shift", "KeyA"];
const changed = dat.exportFile(p);
assert.equal(changed, source.replace("<1 1 67 2 >", "<1 1 55 43 >"));
const ref = dat.parse(source);
assert.equal(dat.compare(ref, dat.parse(changed)).diffs.length, 1);
for (const mode of ["zero", "one", "packed"]) {
  const keys = [];
  for (const { id, l, codes } of ref.rows.values()) {
    const key =
      mode === "zero" ? id - 1 : mode === "one" ? id : dat.ids.indexOf(id);
    if (key >= 0)
      keys.push({ id: key, layer: l, hex: Buffer.from(codes).toString("hex") });
  }
  if (mode !== "packed") {
    assert.equal(dat.mapping({ keys }), mode);
    assert.equal(dat.compare(ref, { keys }).diffs.length, 0);
    assert.equal(dat.mapping({ keys: [keys[1], ...keys.slice(1)] }), "zero");
  }
  const match = dat.compare(ref, { keys }, mode);
  assert.equal(match.checked, keys.length);
  assert.equal(match.missing, 504 - keys.length);
  assert.ok(match.diffs.every((d) => d.actual === null));
  keys[0].hex = "FF";
  assert.equal(
    dat.compare(ref, { keys }, mode).diffs.filter((d) => d.actual !== null)
      .length,
    1,
  );
}
assert.throws(() => dat.parse(source.replace("<2 1 >", "<1 1 >")));
assert.throws(() => dat.parse(source.slice(0, -80)));
assert.throws(() => dat.parse(source.replace("<2 1 >", "<2 1 256 >")));
p.layers[0][11].type = "text";
assert.throws(() => dat.exportFile(p));
console.log("DAT: round trip, IDs, snapshots, partial data, invalid files OK");
