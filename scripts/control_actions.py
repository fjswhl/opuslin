"""Interact with Pianora's visible controls in browser E2E flows."""
import json


def menu_option(trigger, value):
    return trigger.page.get_by_role("listbox").locator(
        '[role="option"][data-value=' + json.dumps(str(value), ensure_ascii=False) + ']'
    )


def choose_option(trigger, value):
    trigger.click()
    menu_option(trigger, value).click()


def choose_language(page, value):
    trigger = page.locator(".locale-select")
    trigger.wait_for(state="attached")
    if trigger.is_visible():
        choose_option(trigger, value)
    elif trigger.get_attribute("data-value") != value:
        page.locator(".menu-trigger").click()
        page.locator(".menu-language").click()
