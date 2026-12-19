"""Interact with Pianora's visible controls in browser E2E flows."""
import json
from pathlib import Path


def menu_option(trigger, value):
    return trigger.page.get_by_role("listbox").locator(
        '[role="option"][data-value=' + json.dumps(str(value), ensure_ascii=False) + ']'
    )


def reveal(trigger):
    trigger.wait_for(state="attached")
    panel = trigger.locator("xpath=ancestor::details[1]")
    if panel.count() and panel.get_attribute("open") is None:
        panel.locator("summary").first.click()


def download_score(page):
    """Check the actual file offered in the score credits, without rendering source."""
    page.locator(".music-desk:not(.piece-pending) .piece-options, #renderBtn:enabled").first.wait_for(state="visible", timeout=120000)
    link = page.locator("#sourceDownload")
    reveal(link)
    with page.expect_download() as download:
        link.click()
    return Path(download.value.path()).read_text()


def upload_score(page, source):
    page.locator("#fileInput").set_input_files({
        "name": "custom.ly", "mimeType": "text/plain", "buffer": source.encode()
    })
    page.locator('#presetSelect[data-value="custom"]').wait_for(state="attached")
    page.locator(".music-desk:not(.piece-pending) .piece-options, #renderBtn:enabled").first.wait_for(state="visible", timeout=120000)


def choose_option(trigger, value):
    reveal(trigger)
    trigger.click()
    menu_option(trigger, value).click()


def choose_language(page, value):
    trigger = page.locator(".locale-select")
    if trigger.count() and trigger.first.is_visible():
        choose_option(trigger.first, value)
        return
    if trigger.count() and trigger.first.get_attribute("data-value") == value:
        return
    page.locator(".menu-trigger").click()
    page.locator(f'.menu-language [data-locale={json.dumps(str(value))}]').click()


def midi_download(page):
    """Reach the active track from the score's export menu or standalone MIDI player."""
    menu = page.locator('.piece-options .key-export')
    if menu.count() and not page.locator('.key-panel').count():
        menu.click()
    return page.get_by_role('button', name='下载 MIDI', exact=True)
