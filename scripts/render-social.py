"""Render share cards from the real record sleeves. Use a running Vite server.
python scripts/render-social.py http://127.0.0.1:5173 public/social
"""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

origin = sys.argv[1].rstrip('/')
out = Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={'width':1200,'height':630}, locale='zh-CN',
                            reduced_motion='reduce', service_workers='block')
    page.set_default_timeout(9000)

    page.goto(origin + '/#picks', wait_until='domcontentloaded')
    page.locator('.picks li').first.wait_for()
    scores = page.locator('.picks button[data-recording]').evaluate_all('(buttons) => buttons.map(b => b.dataset.recording)')
    for i, score in enumerate(scores + ['opuslin']):
        home = score == 'opuslin'
        page.goto(origin + '/?poster='+str(i)+'#listen/' + (scores[0] if home else score) + '/v1')
        page.locator('.listening-record .vinyl').wait_for(state='attached')
        page.evaluate('''([number,home]) => {
          const root = document.createElement('article');
          root.className = 'poster featured-record';
          root.innerHTML = '<div class="intro"><img src="/icons/opuslin-signature.svg" width="217" alt="Opuslin">' +
            '<div class="line"><i></i><span></span></div><h1></h1><p></p><footer>OPUSLIN.UK　 /　 LISTEN &amp; FOLLOW</footer></div>';
          const vinyl = document.querySelector('.listening-record .vinyl').cloneNode(true);
          root.append(vinyl);
          root.querySelector('.line span').textContent = home ? 'THE PIANO COLLECTION' : '№ 0' + number + '　 /　 ' +
            document.querySelector('.record-info p').innerText.split('·')[0].trim();
          root.querySelector('h1').textContent = home ? '看见音乐' : document.querySelector('.record-info h1').innerText;
          root.querySelector('p').textContent = home ? '六首钢琴曲，六种听法' :
            document.querySelector('.record-info .kicker').innerText.split('/')[1].trim();
          document.body.append(root);
        }''', [i+1,home])
        page.add_style_tag(content="""
          article.poster {position:fixed;inset:0;width:1200px;height:630px;border-radius:0;
            padding:0 0 0 72px;z-index:9999;background:linear-gradient(112deg,#fbefdb 2%,#f5dfbf 54%,#e8986b)}
          .poster .intro {width:530px;z-index:2}
          .poster .vinyl {position:absolute;width:628px;height:439px;right:-17px;top:93px;transform:rotate(-7deg)}
          .poster .intro img {height:54px;object-fit:contain;object-position:left}
          .poster .line {display:flex;align-items:center;gap:15px;margin-top:107px;
            font:600 20px/1.4 var(--font);letter-spacing:1px;color:#6b4032}
          .poster .line i {width:13px;height:13px;border-radius:50%;background:var(--needle)}
          .poster h1 {font:700 72px/1.32 var(--book);letter-spacing:-.05em;margin:20px 0 15px}
          .poster p {font:500 30px/1.4 var(--book);color:var(--ink-2)}
          .poster footer {font:600 16px var(--font);letter-spacing:2.5px;color:#704432;margin-top:94px}
        """)
        page.evaluate("""async () => {await Promise.all([...document.querySelectorAll('.poster img')].map(i=>i.decode())); await document.fonts.ready}""")
        page.locator('.poster').screenshot(path=out/(score+'.jpg'), quality=92, animations='disabled')
        page.evaluate("document.querySelector('.poster').remove()")
    browser.close()
