#!/usr/bin/env python3
"""COMBAT-01 protocol v1 / content counting v1.0; supplemental protocol v1.1.
Install: python -m pip install beautifulsoup4 playwright
Install Chromium: python -m playwright install chromium
Run: python tests/combat-regression.py BUILD.zip [--chromium /usr/bin/chromium]
Obtain the GitHub Pages artifact ZIP from the specific Actions run.
Separately compare the ZIP SHA256 and relevant Git blob identities to GitHub.
Browser requests are blocked; external links are not fetched.
Optional --negative-control injects a bad row, broken anchor and JS exception.
Supplemental checks (reported separately): cross-document static fragments,
worksheet SHA-1 Git blob identity against optional --worksheet-sha PATH=SHA,
and offline request guard. Core/content counting stays v1.0.
The 25 fixed assertions per viewport match reconstructed Build 546/552.
Content checks: one per details, table, tbody row, anchor href, element ID,
two worksheet destinations and expanded containment. Counts grow with content.
No count inflation for setup guards. Any mismatch fails the process.
Simulates storage; not live HTTP navigation, downloads or session persistence.
"""
import argparse, zipfile, tarfile, posixpath, sys, hashlib
from importlib.metadata import version
from bs4 import BeautifulSoup as B
from playwright.sync_api import sync_playwright
from urllib.parse import urlsplit, unquote

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('archive')
parser.add_argument('--chromium')
parser.add_argument('--negative-control', action='store_true')
parser.add_argument('--worksheet-sha', action='append', default=[], metavar='PATH=SHA')
args = parser.parse_args()
paths = {'guides/combat-systems.html','assets/theme.js','assets/theme.css','assets/reference.css'}
data = {}
names = set()
html_files = {}
worksheets = {}
worksheet_paths = {'assets/combat-fieldwork-worksheet.txt','assets/combat-management-checklist.txt'}
expected_worksheets = dict(x.split('=',1) for x in args.worksheet_sha)
if not expected_worksheets.keys() <= worksheet_paths:
    parser.error('Unknown worksheet path')
with zipfile.ZipFile(args.archive) as z, tarfile.open(fileobj=z.open('artifact.tar'), mode='r|') as t:
    for m in t:
        name = m.name.removeprefix('./').rstrip('/')
        names.add(name)
        if m.isfile() and (name in paths or name.endswith('.html') or name in worksheet_paths):
            raw = t.extractfile(m).read()
            if name in paths: data[name] = raw.decode('utf-8')
            if name.endswith('.html'): html_files[name] = raw
            if name in worksheet_paths: worksheets[name] = raw
assert set(data) == paths, 'Required artifact files missing'
html = data['guides/combat-systems.html']
s = B(html, 'html.parser')
tag = '<script src="../assets/theme.js"></script>'
assert html.count(tag) == 1
inline = html.replace(tag, '<script>const store={};Object.defineProperty(window,"localStorage",{value:{getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=v,removeItem:k=>delete store[k]}});</script><script>'+data['assets/theme.js']+'</script>')
for f in ['theme.css','reference.css']:
    tag = '<link rel="stylesheet" href="../assets/'+f+'">'
    assert inline.count(tag) == 1
    inline = inline.replace(tag,'<style>'+data['assets/'+f]+'</style>')
normal = lambda x: ' '.join(x.split())
failed = False
supplemental = []
for a in s.select('a[href]'):
    u = urlsplit(a['href'])
    if u.scheme or u.netloc or not u.path or not u.fragment: continue
    path = posixpath.normpath(posixpath.join('guides',unquote(u.path)))
    target = html_files.get(path,html_files.get(posixpath.join(path,'index.html')))
    if target is None:
        supplemental.append(('cross-document '+a['href'],False))
    else:
        doc = B(target,'html.parser'); frag=unquote(u.fragment)
        supplemental.append(('cross-document '+a['href'],bool(doc.find(id=frag) or doc.find('a',attrs={'name':frag}))))
for path in sorted(worksheet_paths):
    raw = worksheets.get(path)
    if raw is not None:
        digest = hashlib.sha1(f'blob {len(raw)}\0'.encode()+raw).hexdigest()
        print('worksheet blob',path,digest,'expected',expected_worksheets.get(path,'not supplied'),flush=True)
    if path in expected_worksheets:
        supplemental.append(('worksheet content identity '+path,raw is not None and digest==expected_worksheets[path]))
print('Python',sys.version.split()[0],'Playwright',version('playwright'),'BeautifulSoup',version('beautifulsoup4'),flush=True)
print('supplemental static',supplemental,flush=True)
failed = any(not v for _,v in supplemental)
with sync_playwright() as p:
    opts = {'args':['--no-sandbox']}
    if args.chromium: opts['executable_path'] = args.chromium
    browser = p.chromium.launch(**opts)
    print('Chromium',browser.version,flush=True)
    for w,h in [(1280,800),(390,844)]:
        ctx=browser.new_context(viewport={'width':w,'height':h},color_scheme='light',offline=True,service_workers='block')
        requests=[]
        def block(route):
            requests.append(route.request.url)
            route.abort()
        ctx.route('**/*',block)
        page=ctx.new_page(); errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(inline); page.wait_for_load_state('load')
        core=[]; content=[]
        def ck(k,v,arr=core): arr.append((k,bool(v)))
        q=page.locator('#combat-search'); cat=page.locator('#combat-category'); reset=page.locator('#combat-reset')
        shown=lambda:page.locator('.combat-entry:visible').count()
        idx=lambda:page.locator('[data-topic]:visible').count()
        ck('initial topics',shown()==10)
        ck('initial index',idx()==10)
        ck('initial count',page.locator('#combat-count').inner_text()=='10 of 10 topics')
        ck('empty hidden',not page.locator('#combat-empty').is_visible())
        ck('search visible',q.is_visible())
        ck('category visible',cat.is_visible())
        ck('reset visible',reset.is_visible())
        q.fill('Frostblight'); ck('search matches',shown()==1); ck('search index',idx()==1)
        cat.select_option('Resources'); ck('combined zero',shown()==0); ck('combined empty',page.locator('#combat-empty').is_visible())
        reset.click(); ck('reset all',shown()==10); ck('reset values',q.input_value()==cat.input_value()==''); ck('reset focus',q.evaluate('(e)=>e===document.activeElement'))
        q.fill('zzzz-no-match-546'); ck('empty query',shown()==0 and page.locator('#combat-empty').is_visible())
        reset.click(); cat.select_option('Schools'); ck('category only',shown()==2 and idx()==2); reset.click()
        theme=page.locator('#site-theme'); theme.select_option('dark')
        ck('dark',page.locator('html').get_attribute('data-theme')=='dark')
        ck('stored dark',page.evaluate("localStorage.getItem('wizapedia-theme')")=='dark')
        page.evaluate("window.dispatchEvent(new Event('DOMContentLoaded'))")
        ck('simulated reinitialization persistence',theme.input_value()=='dark')
        theme.select_option('light'); ck('light',page.locator('html').get_attribute('data-theme')=='light')
        theme.select_option('system'); ck('system storage',page.evaluate("localStorage.getItem('wizapedia-theme')") is None)
        ck('system light',page.locator('html').get_attribute('data-theme')=='light')
        ck('document containment',page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        ck('header nav',page.locator('header a').count()==2)
        for i,d in enumerate(page.locator('details').all()):
            if not d.get_attribute('open'):
                d.locator('summary').click()
                ck(f'details {i}',d.evaluate('(e)=>e.open'),content)
        if args.negative_control:
            page.evaluate('''() => {document.querySelector('tbody tr td').textContent='DELIBERATE BAD ROW';document.querySelector('a[href]').setAttribute('href','#deliberate-missing-anchor');setTimeout(()=>{throw Error('DELIBERATE JS ERROR')},0)}''')
            page.wait_for_timeout(100)
        ck('no js errors',not errors)
        assert len(core)==25
        for t in s.select('table'):
            tid=t['id']; loc=page.locator('table[id="'+tid+'"]')
            ck('table '+tid,loc.count()==1 and loc.locator('tbody tr').count()==len(t.select('tbody tr')),content)
            rows=loc.locator('tbody tr').evaluate_all('(rs)=>rs.map(r=>({text:r.textContent,links:[...r.querySelectorAll("a[href]")].map(a=>a.getAttribute("href"))}))')
            for i,(a,b) in enumerate(zip(t.select('tbody tr'),rows)):
                ck(f'{tid} row {i}',normal(a.get_text())==normal(b['text']) and [x['href'] for x in a.select('a[href]')]==b['links'],content)
        links=page.locator('a[href]').evaluate_all('(as)=>as.map(a=>a.getAttribute("href"))')
        expected=[a['href'] for a in s.select('a[href]')]
        assert len(links)==len(expected), 'Anchor count mismatch'
        for i,(a,b) in enumerate(zip(expected,links)):
            ok=a==b; u=urlsplit(a)
            if not u.scheme:
                if not u.path: ok=ok and (not u.fragment or s.find(id=unquote(u.fragment)) is not None)
                else:
                    path=posixpath.normpath(posixpath.join('guides',unquote(u.path)))
                    ok=ok and (path in names or posixpath.join(path,'index.html') in names or (path=='.' and 'index.html' in names))
            ck(f'link {i} {a}',ok,content)
        for a in s.select('[id]'):
            ck('anchor '+a['id'],page.locator('[id="'+a['id']+'"]').count()==1,content)
        for f in ['combat-fieldwork-worksheet.txt','combat-management-checklist.txt']:
            ck('worksheet '+f,('assets/'+f) in names and any(a.endswith(f) for a in links),content)
        ck('expanded containment',page.evaluate('document.documentElement.scrollWidth<=innerWidth'),content)
        # Existing open details do not receive a separate content check in v1.0.
        # For current artifacts all 12 start closed; future count-rule changes need a version.
        bad=[k for k,v in core+content if not v]
        print(w,h,'supplemental network attempts',len(requests),requests,flush=True)
        failed=failed or bool(bad) or bool(errors) or bool(requests)
        print(w,h,'core',sum(v for k,v in core),len(core),'content',sum(v for k,v in content),len(content),'failed',bad,'page errors',errors,flush=True)
        ctx.close()
    browser.close()
sys.exit(int(failed))
