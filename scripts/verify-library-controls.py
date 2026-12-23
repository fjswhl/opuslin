"""Exercise the real library UI and local Worker with synthetic signed sessions only."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

base = 'http://127.0.0.1:8791'
temp = Path(os.environ['PIANORA_TEST_DIR'])
tokens = json.loads((temp/'sessions.json').read_text())
out = Path('artifacts/release')
out.mkdir(parents=True, exist_ok=True)
screens = []
def frontend(route):
    path = urlsplit(route.request.url).path
    if path.startswith('/assets/'):
        file = temp/'frontend'/path[1:]
        if file.is_file():
            return route.fulfill(path=file)
    elif path in ('/', '/profile', '/transcribe', '/editor', '/studio', '/records', '/browse') or path.startswith('/editor/'):
        file = temp/'frontend'/'index.html'
        if file.is_file():
            return route.fulfill(path=file)
    return route.continue_()

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.environ.get('PIANORA_BROWSER') or None)
    for mobile, lang in [(False, 'en'), (True, 'zh-CN')]:
        page = browser.new_page(viewport={'width': 320 if mobile else 1260, 'height': 810},
                                is_mobile=mobile, has_touch=mobile, locale=lang,
                                reduced_motion='reduce',service_workers='block')
        page.route(base+'/**', frontend)
        page.add_init_script("if(location.origin==='"+base+"'){window.fixtureToken="+json.dumps(tokens['owner'])+
                             "; localStorage.setItem('pianora.locale','"+lang+"')}")
        page.goto(base+'/profile',wait_until='domcontentloaded')
        def button(label):
            return page.get_by_role('button',name=label,exact=True)
        def activate(control):
            # After a deletion the list updates before the usage refresh
            # finishes. A keyboard press does not wait for a disabled trigger.
            expect(control).to_be_enabled()
            control.tap() if mobile else control.press('Enter')
        def snap(name):
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.screenshot(path=out/(name+'-'+lang+'.png'),animations='disabled')
        usage = page.locator('.cloud-usage')
        expect(usage).to_contain_text('512 MiB')
        cards = page.locator('.collection-list li')
        before = cards.count()
        activate(cards.first.locator('summary'))
        delete = cards.first.get_by_role('button',name='删除云端作品' if mobile else 'Delete cloud item')
        activate(delete)
        dialog = page.get_by_role('alertdialog')
        expect(dialog).to_be_visible()
        snap('confirm')
        page.keyboard.press('Escape')
        expect(dialog).not_to_be_visible()
        expect(cards).to_have_count(before)
        activate(delete)
        activate(button('永久删除' if mobile else 'Delete permanently'))
        expect(cards).to_have_count(before-1)
        request = button('申请注销账号' if mobile else 'Request account deletion')
        activate(request)
        expect(dialog).to_be_visible()
        activate(dialog.get_by_role('button', name='提交注销申请' if mobile else 'Submit request', exact=True))
        cancel = button('撤回注销申请' if mobile else 'Withdraw request')
        expect(cancel).to_be_visible()
        cancel.scroll_into_view_if_needed()
        snap('request')
        activate(cancel)
        expect(request).to_be_visible()
        request.scroll_into_view_if_needed()
        snap('usage')
        screens.append({'language':lang, 'remaining':before-1, 'deleted':True, 'withdrawn':True})
        page.context.close()

    guest = browser.new_page(service_workers='block',locale='zh-CN')
    guest.route(base+'/**',frontend)
    guest.add_init_script("""localStorage.setItem('opuslin.guest.transcribe', Math.floor(Date.now()/86400000)+'/3');
        window.micOpened=false;
        navigator.mediaDevices.getUserMedia=async()=>{window.micOpened=true;throw Error('Unexpected capture')};""")
    guest.goto(base+'/transcribe',wait_until='domcontentloaded')
    guest.get_by_text('游客每天可开始 3 次扒谱。录音在本机处理。',exact=True).wait_for()
    guest.get_by_role('tab',name='现场录音 / 内录').click()
    guest.get_by_role('button',name='开始麦克风录音').click()
    expect(guest.get_by_role('dialog')).to_contain_text('今日的游客体验已用完')
    assert not guest.evaluate('window.micOpened')
    guest.screenshot(path=out/'guest-limit.png')
    guest.keyboard.press('Escape')
    expect(guest.get_by_role('dialog')).to_have_count(0)
    # Guest limits are independent. A spent render allowance must still
    # permit normal playback and cannot cause a verification email.
    guest.evaluate("""localStorage.setItem('opuslin.guest.render', Math.floor(Date.now()/86400000)+'/3')""")
    guest.goto(base+'/editor',wait_until='domcontentloaded')
    studio_link = guest.locator('.piece-options a[href="/studio"]')
    expect(studio_link).to_be_visible(timeout=90000)
    studio_link.click()
    guest.locator('.studio-advanced summary').click()
    render = guest.locator('#renderBtn')
    expect(render).to_be_enabled(timeout=90000)
    render.click()
    expect(guest.get_by_role('dialog')).to_contain_text('UTC 零时后重试')
    guest.keyboard.press('Escape')
    guest.locator('.wordmark').click()
    guest.locator('.featured-intro [data-recording]').click()
    guest.wait_for_function("document.querySelector('audio').currentTime>.3")
    assert guest.evaluate("localStorage.getItem('opuslin.guest.render').endsWith('/3')")
    guest.context.close()
    page = browser.new_page(service_workers='block')
    page.goto(base,wait_until='domcontentloaded')
    quota = page.evaluate("""async token=>{
      const path='/api/library',headers={authorization:'Bearer '+token};
      const save=title=>{
        const form=new FormData();
        form.set('source',new File(['123456789'],'small.ly'));
        form.set('title',title);
        return fetch(path,{method:'POST',headers,body:form});
      };
      const res=await Promise.all([save('first'),save('second')]);
      const file=await res.find(r=>r.status===201).json();
      const usage=async()=> (await fetch(path+'/usage',{headers})).json();
      const atLimit=await usage();
      const deleted=(await fetch(path+'/'+file.id,{method:'DELETE',headers})).status;
      const after=await usage();
      const daily=(await save('third')).status;
      const report={concurrent:res.map(r=>r.status).sort(),storage:atLimit.used===atLimit.capacity,
        daily,deleted,freed:after.used===after.capacity-9&&after.today===50};
      for(let i=0;i<32;i++){
        const attempt=await save('retry');
        if (attempt.status===429) {
          report.retry=attempt.headers.get('retry-after');break;
        }
      }
      report.stillReadable=(await fetch(path,{headers})).status;
      return report;
    }""", tokens['quota'])
    assert quota==dict(concurrent=[201,409],storage=True,daily=409,deleted=204,freed=True,retry='60',stillReadable=200),quota
    browser.close()
(out/'library.json').write_text(json.dumps({'synthetic_sessions':True,'guest_gate_before_capture':True,'render_gate_and_public_playback':True,'screens':screens,'quota':quota},indent=2)+'\n')
print('Library controls and quota checks passed')
