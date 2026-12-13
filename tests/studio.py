"""Run with Python and Playwright Chromium installed. No USB or server needed."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (1440, 390):
        page = browser.new_page(locale="ru-RU", viewport={"width": width, "height": 900}, has_touch=width == 390)
        page.set_default_timeout(3000)
        page.goto((root / "web/index.html").as_uri())
        press = page.tap if width == 390 else page.click
        find = page.locator
        assert find("#board button").count() == 60
        assert find("#banks button").count() == 6
        if width == 390:
            press("#parts button:last-child")
            assert find("#board button:visible").count() == 60
            press("#parts button:nth-child(2)")
            assert find("#board button:visible").count() == 30
            press("#parts button:first-child")
        press("#board button:nth-child(29)")
        if width == 390:
            press("#mods button:first-child")
            press("#pad button:nth-child(5)")
            press("#apply")
        else:
            press("#record")
            page.keyboard.press("Control+F5")
            press("#content .ink")
        assert "F5" in find("#comboout").inner_text()
        press("#undo")
        assert "F8" in find("#comboout").inner_text()
        for action in ("#closebox", "#content .ink"):
            press("#templates")
            press("#content .option:nth-of-type(4)")
            press(".changes details:first-child summary")
            assert find(".changes details:first-child p").first.is_visible()
            press(action)
            if action == "#content .ink":
                assert "Назначено 0" in find("#used").inner_text()
                press("#undo")
            assert "F8" in find("#comboout").inner_text()
        assert page.evaluate("document.documentElement.scrollWidth") <= width
        print(width, "OK")
        page.close()
    browser.close()
