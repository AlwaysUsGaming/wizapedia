"""Actual Chromium regression against the full checkout, not a synthetic DOM."""
import json, pathlib, functools, threading, http.server, os
from playwright.sync_api import sync_playwright, expect
ROOT=pathlib.Path(__file__).resolve().parents[1]
data=json.loads((ROOT/"assets/equipment-canonical.json").read_text())
fixture=json.loads((ROOT/"assets/equipment-evidence/baleful-form-pilot-2026-12-05.json").read_text())
records={r["id"]:r for r in data["records"]}
assert len(records)==len(data["records"])
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/guides/equipment-encyclopedia.html"
def assert_layout(page):
    metrics=page.evaluate("""() => ({width: innerWidth, scroll:document.documentElement.scrollWidth,
      outside:[...document.querySelectorAll('.filters select,.filters input,.item')].filter(x=>x.getBoundingClientRect().right>innerWidth+1).map(x=>x.id||x.className),
      font:parseFloat(getComputedStyle(document.querySelector('.item')||document.querySelector('main')).fontSize)})""")
    assert metrics["scroll"]<=metrics["width"]+1 and not metrics["outside"] and metrics["font"]>=12, metrics
def test_view(browser,width,theme):
    ctx=browser.new_context(viewport={"width":width,"height":850},color_scheme=theme)
    page=ctx.new_page(); errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(url,wait_until="domcontentloaded")
    expect(page.locator("#count")).to_have_text(f"{len(records)} matching / {len(records)} equipment records")
    page.select_option("#site-theme",theme);expect(page.locator("html")).to_have_attribute("data-theme",theme)
    expect(page.locator(".item")).to_have_count(36)
    assert_layout(page)
    page.click("#next");expect(page.locator("#page")).to_contain_text("2 /")
    page.click("#prev");expect(page.locator("#page")).to_contain_text("1 /")
    for e in fixture["records"]:
        r=records[e["canonicalId"]]
        page.fill("#q",r["name"])
        page.select_option("#school",r["school"]);page.select_option("#level",str(r["level"]))
        page.select_option("#slot",r["slot"]);page.select_option("#set",r["set"])
        expect(page.locator("#count")).to_have_text(f"1 matching / {len(records)} equipment records")
        card=page.locator(".item");expect(card.locator("h2")).to_have_text(r["name"])
        for d in card.locator("details").all():
            if not d.evaluate("(d)=>d.open"):d.locator("summary").click()
        txt=card.inner_text()
        for stat in r["verification"]["baseStats"]:assert stat in txt,(r["name"],stat)
        for c in r["cards"]:assert c["name"] in txt
        for s in r["sockets"]:
            assert s["shape"] in txt
            if s["kind"]=="pin":assert "(no unlocking required)" in txt and "(lock status unknown)" not in txt
            if s["kind"]=="jewel":assert "(locked)" in txt
        assert "Crowns Only: Yes" in txt and "Published source" in txt
        assert "Historical" in txt and "Management submission" in txt and "399 Crowns" in txt and "Published drop" in txt
        if r["slot"]=="Deck":
            for label in ["Maximum spells: 64","Maximum copies: 4","Maximum school copies: 6","Maximum treasure cards: 36"]:assert label in txt
        assert_layout(page)
    page.click("#reset");expect(page.locator("#count")).to_have_text(f"{len(records)} matching / {len(records)} equipment records")
    page.fill("#q","nonexistent equipment xyz987");expect(page.locator("#cards")).to_contain_text("No matching equipment.")
    assert not errors,errors
    for response in [{"status":503,"body":"unavailable"},{"status":200,"body":"invalid JSON"},{"status":200,"body":'{"records":[{}]}' }]:
        route="**/equipment-canonical.json*"
        def unavailable(route_obj):
            route_obj.fulfill(status=response["status"],content_type="application/json",body=response["body"])
        page.route(route,unavailable)
        page.reload(wait_until="domcontentloaded");expect(page.locator("#count")).to_contain_text("Equipment could not load")
        expect(page.locator("#q")).to_be_disabled()
        page.unroute(route)
    assert not errors,errors
    ctx.close();print(f"PASS {width}px {theme}: eight items, all filters/details, layout, pagination and three error paths",flush=True)
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(**({"executable_path":os.environ["WIZAPEDIA_CHROMIUM"]} if os.environ.get("WIZAPEDIA_CHROMIUM") else {}))
        print("Chromium version:",browser.version,flush=True)
        for width in [1280,768,390,320]:
            for theme in ["light","dark"]:test_view(browser,width,theme)
        browser.close()
    print("Chromium: 8/8 viewport-theme combinations passed")
finally:server.shutdown()
