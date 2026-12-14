"""Offline UI regression checks. Requires Playwright and Chromium."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = Path(os.getenv("PKB_HTML", root / "web/index.html")).resolve().as_uri()
labels = dict(ru="Устройство", en="Device", de="Gerät", es="Equipo", zh="设备")
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (1440,390):
        page = browser.new_page(locale="fr-FR",viewport={"width":width,"height":900})
        page.set_default_timeout(3000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(url)
        assert page.locator("#language").input_value() == "en"
        for code, label in labels.items():
            page.select_option("#language",code)
            assert page.locator("#todevice").inner_text() == label
            assert page.evaluate("document.documentElement.scrollWidth") <= width
            assert page.locator("#board button").count() == 60
            page.click("#templates")
            page.click("#content .option:nth-of-type(4)")
            page.click("#content .ink")
            page.click("#undo")
            page.click("#todevice")
            page.click('[data-tab="settings"]')
            page.click("#back")
        page.click("details summary")
        page.fill("#caption","Открыть")
        page.select_option("#language","de")
        assert page.input_value("#caption") == "Открыть"
        page.click("#undo")
        page.reload()
        assert page.locator("#language").input_value()=="de"
        page.click("#todevice")
        page.evaluate("""() => {
            const frames = example().reports_hex.slice();
            frames.splice(-1, 0, "00F4FFFFFFFF".padEnd(128, "0"),
                          "00F400000001".padEnd(128, "0"));
            const d = decode(frames, false);
            if (d.shape !== "multiple-settings" || d.keyboard_hex !== null)
                throw Error("Ambiguous F4 accepted as a backup");
            load(d, "diagnostic.json", false);
        }""")
        page.click('[data-tab="settings"]')
        assert "F4 #2" in page.locator("#view").inner_text()
        assert not errors,errors
        print(width, "OK")
        page.close()
    browser.close()
