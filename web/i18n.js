"use strict";
// Catalogs are embedded by build.rs for offline use.
const catalogs = {};
const picker = document.getElementById("language");
const supported = [...picker.options].map((o) => o.value);
function tr(source) {
  const translated = catalogs[picker.value]?.[source.trim()];
  return translated ? source.replace(source.trim(), () => translated) : source;
}
function setupLanguage() {
  const bindings = [];
  // Bind only original UI nodes. User data is never looked up in the catalogs.
  const walker = document.createTreeWalker(
    document.documentElement,
    NodeFilter.SHOW_TEXT,
  );
  while (walker.nextNode()) {
    const node = walker.currentNode,
      value = node.nodeValue;
    if (
      !node.parentElement.closest("script,style,option") &&
      /[а-яё]/i.test(value)
    )
      bindings.push(() => (node.nodeValue = tr(value)));
  }
  for (const attr of ["aria-label", "title", "placeholder"]) {
    for (const elem of document.querySelectorAll("[" + attr + "]")) {
      const value = elem.getAttribute(attr);
      bindings.push(() => elem.setAttribute(attr, tr(value)));
    }
  }
  let saved;
  try {
    saved = localStorage.getItem("pkb-language");
  } catch {}
  const preferred =
    navigator.languages
      .map((l) => l.split("-")[0])
      .find((l) => supported.includes(l)) || "en";
  picker.value = supported.includes(saved) ? saved : preferred;
  function apply() {
    document.documentElement.lang =
      picker.value === "zh" ? "zh-Hans" : picker.value;
    document.getElementById("langCode").textContent =
      picker.value.toUpperCase();
    bindings.forEach((update) => update());
  }
  apply();
  picker.onchange = () => {
    try {
      localStorage.setItem("pkb-language", picker.value);
    } catch {}
    apply();
    document.dispatchEvent(new Event("languagechange-pkb"));
  };
}
