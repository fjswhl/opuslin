"""Browser walkthrough on the seeded Worker. Use PIANORA_URL, PIANORA_ARTIFACTS and PIANORA_BROWSER.
The MIDI input is a virtual port. The playback engine, timbre, MIDI downloads and notation are real.
"""
from pathlib import Path
import hashlib
import json
import os
from playwright.sync_api import sync_playwright, expect
from control_actions import choose_language, choose_option

url = os.getenv("PIANORA_URL", "http://127.0.0.1:8797").rstrip("/")
out = Path(os.getenv("PIANORA_ARTIFACTS", "artifacts/music-practice"))
out.mkdir(exist_ok=True, parents=True)
report = {"url": url, "errors": [], "layouts": [], "input": "Virtual Web MIDI input", "exports": {}}

observer = """() => {
 const port = Object.assign(new EventTarget(), {id:'test-keyboard', name:'Pianora test keys', state:'connected'});
 const access=Object.assign(new EventTarget(),{inputs:new Map([[port.id,port]])});
 window.evidence={requests:0,clicks:0,notes:[]};
 Object.defineProperty(navigator,'requestMIDIAccess',{value:async options=>{
   if(options.sysex)throw Error('Only musical note input should be requested');
   evidence.requests++;return access;
 }});
 window.strike=p=>port.dispatchEvent(Object.assign(new Event('midimessage'),{data:new Uint8Array([144,p,82])}));
 const osc=AudioContext.prototype.createOscillator;
 AudioContext.prototype.createOscillator=function(...args){evidence.clicks++;return osc.apply(this,args)};
 const send=MessagePort.prototype.postMessage;
 MessagePort.prototype.postMessage=function(...args){
   if(args[0]?.type==='noteOn')evidence.notes.push(args[0].midi);
   return send.apply(this,args);
 };
}"""

def capture(page, name):
    page.evaluate("document.fonts.ready")
    page.wait_for_timeout(120)
    size=page.evaluate("[innerWidth, document.documentElement.scrollWidth]")
    assert size[1]<=size[0]+1,(name,size)
    report["layouts"].append([name,size[0]])
    page.screenshot(path=out/(name+".png"),animations="disabled")
    print(name, flush=True)

def action(page, name):
    return page.get_by_role('button',name=name,exact=True)

def position(page):
    return page.locator('#seekSlider').evaluate('s=>Number(s.value)')

def export(page, name):
    with page.expect_download() as result:
        action(page,'下载 MIDI').click()
    path=out/(name+'.mid')
    result.value.save_as(path)
    content=path.read_bytes()
    assert content.startswith(b'MThd')
    report['exports'][name]=hashlib.sha256(content).hexdigest()

def open_bach(page):
    page.set_default_timeout(18000)
    page.on("pageerror",lambda error:report["errors"].append(str(error)))
    page.goto(url)
    page.locator('.score-card').filter(has_text='WTC I').first.click()
    expect(page.locator('.piece-name h1')).to_have_text('C 大调前奏曲')
    expect(page.locator('.piece-name')).to_contain_text('35 小节')
    expect(page.locator('textarea,#lyEditor')).to_have_count(0)
    assert '\\version' not in page.locator('body').inner_text()
    expect(page.locator('#performanceModel')).to_be_hidden()
    expect(page.locator('#playBtn')).to_be_enabled(timeout=90000)
    expect(page.locator('.follow-system').first).to_be_visible(timeout=90000)

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel=os.getenv('PIANORA_BROWSER','chrome'))
    report["browser"]=browser.version
    p=browser.new_page(viewport={'width':1440,'height':940},accept_downloads=True)
    p.add_init_script('('+observer+')()')
    resources=[]
    p.on('request',lambda r: resources.append(r.url))
    open_bach(p)
    capture(p,'listen')
    assert not any('pianoflow_score_context' in r for r in resources)
    assert any('bach_wtc1_prelude1-' in r and '.mid' in r for r in resources)
    export(p,'original')
    action(p,'播放全曲').click()
    p.wait_for_function("Number(document.querySelector('#seekSlider').value)>.5")
    p.locator('#playBtn').click()
    hit=p.locator('[data-seek-bar="2"]').first
    hit.focus()
    hit.press('Enter')
    expect(p.locator('.follow-highlight')).to_have_attribute('data-bar','2')
    expect(p.locator("#seekSlider")).to_have_value("4")
    p.reload()
    expect(p.locator('.piece-name h1')).to_have_text('C 大调前奏曲')
    expect(p.locator('.follow-highlight')).to_have_attribute('data-bar','2',timeout=60000)
    expect(p.locator("#seekSlider")).to_have_value("4")
    action(p,'练琴').click()
    expect(p.locator('.practice-tools')).to_be_visible()
    p.get_by_label('结束小节',exact=True).fill('1')
    p.get_by_label('结束小节',exact=True).press('Enter')
    action(p,'左手').click()
    action(p,'节拍器').click()
    action(p,'每轮提速 5%').click()
    assert p.evaluate('evidence.requests')==0
    action(p,'连接 MIDI 键盘').click()
    expect(p.locator('.midi-response')).to_contain_text('Pianora test keys')
    assert p.evaluate('evidence.requests')==1
    p.evaluate('evidence.notes=[];evidence.clicks=0')
    action(p,'开始练习').click()
    p.wait_for_function("Number(document.querySelector('#seekSlider').value)>.015")
    p.evaluate("strike(60);strike(99)")
    expect(p.locator('.midi-stats')).to_contain_text('弹对 1 · 弹错 1')
    capture(p,'keyboard-feedback')
    expect(p.get_by_label('练习速度')).to_have_value('85',timeout=9500)
    p.wait_for_timeout(240)
    p.locator('#playBtn').click()
    report['left']=p.evaluate('evidence')
    assert report['left']['clicks']>=4, report
    assert set(report['left']['notes'])=={60,64},report['left']
    assert position(p)<1.6
    action(p,'右手').click()
    p.locator('#stopBtn').click()
    p.evaluate('evidence.notes=[]')
    action(p,'开始练习').click()
    p.wait_for_timeout(2150)
    p.locator('#playBtn').click()
    report['right']=p.evaluate('evidence.notes')
    assert set(report['right'])=={67,72,76},report['right']
    capture(p,'practice')
    action(p,'选择小节').click()
    p.locator('[data-occurrence="1"]').press('Enter')
    p.locator('[data-occurrence="2"]').press('Space')
    action(p,'使用这段').click()
    expect(p.get_by_label('起始小节',exact=True)).to_have_value('2')
    expect(p.get_by_label('结束小节',exact=True)).to_have_value('3')
    expect(p.locator("#seekSlider")).to_have_value("4")
    action(p,'断开键盘').click()
    action(p,'跟谱听').click()
    previous=position(p)
    action(p,'盲听对比').click()
    expect(p.locator('#timeTxt')).to_have_text('盲听对比')
    expect(p.locator('.pencil')).to_have_count(0)
    expect(p.locator('.ab-choices button').last).to_be_disabled()
    # Keep the altered performance for the replay check regardless of the randomized order.
    # Timing data is hidden in the UI, but the audio transport retains its actual duration.
    expect(p.locator('#seekSlider')).to_be_hidden()
    p.wait_for_function("Number(document.querySelector('#seekSlider').value)>4.25")
    length_a=p.locator('#seekSlider').evaluate('s=>Number(s.max)')
    p.locator('#hear-b').click()
    p.wait_for_function("old=>Number(document.querySelector('#seekSlider').max)!==old",arg=length_a)
    p.wait_for_function("Number(document.querySelector('#seekSlider').value)>4.25")
    length_b=p.locator('#seekSlider').evaluate('s=>Number(s.max)')
    assert abs(length_b-length_a)>1
    report['blind_seconds']=[length_a,length_b]
    if length_a > length_b:
        p.locator('#hear-a').click()
    expect(p.locator('.ab-choices button').last).to_be_enabled()
    capture(p,'blind')
    p.locator('.ab-choices button').last.click()
    expect(p.locator('.kept-version')).to_contain_text('已存入我的音乐')
    assert abs(position(p)-previous)<.3
    export(p,'chosen')
    assert report['exports']['chosen']!=report['exports']['original']
    expect(p.locator('.kept-version')).to_contain_text('渐慢')
    p.locator('.piece-play .favorite').click()
    p.locator('.record-header a[href="#records"]').first.click()
    expect(p.locator('.music-group')).to_have_count(1)
    expect(p.locator('.music-group .disc-row')).to_have_count(1)
    capture(p,'collection')
    p.reload()
    p.locator('.music-group .disc-row button').first.click()
    expect(p.locator('.session-head')).to_be_visible()
    expect(p.locator('.follow-system').first).to_be_visible(timeout=60000)
    # A saved version should reopen with its original engraving and hand assignments.
    expect(p.locator('.page-turn')).to_contain_text('1 / 35')
    action(p,'练琴').click()
    action(p,'左手').click()
    expect(p.get_by_text('缺少分手标记',exact=False)).to_have_count(0)
    capture(p,'practice-saved')
    action(p,'音色与导出').click()
    with p.expect_download() as saved:
        p.locator('#dlMidiBtn').click()
    assert hashlib.sha256(Path(saved.value.path()).read_bytes()).hexdigest()==report['exports']['chosen']
    p.close()
    for w,h in [(390,844),(320,720),(768,1024)]:
        p=browser.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=True)
        open_bach(p)
        capture(p,'listen-'+str(w))
        action(p,'练琴').tap()
        action(p,'右手').tap()
        action(p,'加速').tap()
        expect(p.get_by_label('练习速度')).to_have_value('85')
        action(p,'节拍器').tap()
        expect(action(p,'节拍器')).to_have_attribute("aria-pressed","true")
        p.locator('.practice-tools').scroll_into_view_if_needed()
        capture(p,'practice-'+str(w))
        choose_language(p,'en')
        expect(action(p,'Metronome')).to_have_attribute("aria-pressed","true")
        capture(p,'practice-en-'+str(w))
        p.close()
    browser.close()
    assert not report['errors'],report['errors']
    (out/'practice.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
