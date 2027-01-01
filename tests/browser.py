"""Run with Python Playwright and Chromium after npm run build:demo."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
import re
from pathlib import Path
import tempfile
from threading import Thread

from playwright.sync_api import expect, sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


root = Path(__file__).resolve().parents[1]
assert (root / "demo-dist/index.html").exists()
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=root / "demo-dist"))
Thread(target=server.serve_forever, daemon=True).start()
out = Path(os.environ.get("TEST_ARTIFACTS", tempfile.gettempdir()))
origin = f"http://127.0.0.1:{server.server_port}"

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
    page = browser.new_page(viewport={"width":1280,"height":950})
    page.set_default_timeout(5000)
    errors=[]
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(origin)
    def click(name):
        page.get_by_role("button",name=name,exact=True).click()
    def tooth(n):
        return page.locator(f'[data-fdi="{n}"]')
    def surface(n,s):
        return page.locator(f'[data-surface="{n}-{s}"]').first
    def symbol(name):
        # On a wide or narrow page one group of symbols is open at a time.
        button=page.locator(f'[data-marker="{name}"]')
        for group in ("disease","gum","place","treatment","prosthetic"):
            if button.is_visible(): break
            page.locator(f'[data-group="{group}"]').click()
        return button
    def mark(name):
        symbol(name).click()
    def brush(name):
        page.locator(f'button[data-condition="{name}"]').click()
    def none():
        click("Bỏ chọn tất cả")
    def capture(name):
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"),name
        assert page.locator("[data-fdi]").evaluate_all("""buttons=>buttons.every(b=>{
          const r=document.createRange(); r.selectNodeContents(b.firstChild);
          return r.getClientRects().length===1 && r.getBoundingClientRect().width<=b.clientWidth+1
        })"""),name
        page.screenshot(path=out/("odonto-"+name+".png"),full_page=True)
    expect(page.locator("[data-fdi]")).to_have_count(32)
    click("Hỗn hợp")
    expect(page.locator("[data-fdi]")).to_have_count(52)
    click("Răng vĩnh viễn")
    expect(page.locator("[data-marker]")).to_have_count(32)
    capture("palette")
    # One press marks a face, a second press with the same symbol takes it off, another symbol replaces it.
    surface(16,"M").press("Enter")
    expect(surface(16,"M")).to_have_attribute("aria-label",re.compile("Sâu răng"))
    expect(surface(16,"M")).to_have_attribute("aria-pressed","true")
    surface(16,"M").press("Space")
    expect(surface(16,"M")).to_have_attribute("fill","transparent")
    surface(16,"M").click()
    click("Mối hàn")
    page.locator("[name=material]").first.select_option("ceramic")
    capture("face")
    surface(16,"M").click()
    expect(surface(16,"M")).to_have_attribute("aria-label",re.compile("Sứ"))
    surface(16,"M").press("Delete")
    expect(surface(16,"M")).to_have_attribute("fill","transparent")
    click("Hoàn tác")
    expect(surface(16,"M")).to_have_attribute("aria-label",re.compile("Sứ"))
    click("Làm lại")
    expect(surface(16,"M")).to_have_attribute("fill","transparent")
    click("Răng sữa")
    expect(page.locator("[data-fdi]")).to_have_count(20)
    page.get_by_label("Hệ đánh số").select_option("Universal")
    expect(tooth(55)).to_have_text("A")
    page.get_by_label("Hệ đánh số").select_option("Palmer")
    expect(tooth(85)).to_have_text("E┐")
    page.get_by_label("Hệ đánh số").select_option("FDI")
    brush("caries")
    page.locator("[name=icdas]").first.select_option("3")
    surface(55,"O").press("Enter")
    expect(surface(55,"O")).to_have_attribute("aria-label",re.compile("3 · Vỡ men"))
    page.locator("[data-finding=caries] [name=monitor]").check()
    expect(surface(55,"O")).to_have_attribute("aria-label",re.compile("theo dõi"))
    surface(55,"O").press("Delete")
    expect(surface(55,"O")).to_have_attribute("fill","transparent")
    click("Hoàn tác")
    click("Làm lại")
    click("Hoàn tác")
    expect(surface(55,"O")).to_have_attribute("aria-label",re.compile("theo dõi"))
    click("Hỗn hợp")
    tooth(11).click()
    tooth(21).click()
    mark("bridge")
    none()
    page.get_by_role("button",name="Chân răng 12",exact=True).first.click(position={"x":14,"y":30})
    # The tooth in hand offers crown and root to the keyboard too; on the mouth they are no stops of their own.
    held=page.locator("aside").get_by_role("button",name="Thân răng 12",exact=True)
    held.focus()
    page.keyboard.press("Enter")
    expect(held).to_have_attribute("aria-pressed","true")
    page.locator("aside").get_by_role("button",name="Chân răng 12",exact=True).press("Space")
    expect(held).to_have_attribute("aria-pressed","false")
    mark("fracture")
    click("Bỏ Nứt / gãy")
    expect(symbol("fracture")).to_have_attribute("aria-pressed","false")
    click("Hoàn tác")
    none()
    page.get_by_role("button",name="Thân răng 13",exact=True).first.click()
    mark("caries")
    none()
    tooth(36).click()
    mark("missing")
    mark("boneLoss")
    expect(surface(36,"O")).to_have_attribute("aria-disabled","true")
    none()
    tooth(47).click()
    mark("implant")
    mark("crown")
    none()
    # A symbol taken with nothing selected goes on every tooth pressed next, until Esc.
    mark("crown")
    tooth(26).click()
    tooth(27).click()
    page.keyboard.press("Escape")
    tooth(27).click()
    page.locator("[data-finding=crown] [name=status]").select_option("planned")
    page.locator("[data-finding=crown] [name=material]").select_option("ceramic")
    none()
    for n,code in [(14,"sound"),(15,"sealant"),(16,"wear"),(23,"veneer"),(24,"existing")]:
        brush(code)
        if code=="existing":
            page.locator("[name=material]").first.select_option("composite")
        surface(n,"B").press("Enter")
        none()
    # A tooth carries one of inlay, onlay, overlay, endocrown and crown at a time; front teeth take none but the crown.
    tooth(17).click()
    mark("inlay")
    page.locator("[data-finding=inlay] [name=faces]").select_option("DO")
    mark("onlay")
    expect(page.locator("[data-finding=inlay]")).to_have_count(0)
    page.locator("[data-finding=onlay] [name=cusps]").select_option("lingual")
    mark("overlay")
    page.locator("[data-finding=overlay] [name=form]").select_option("vonlay")
    expect(page.locator("[data-finding=onlay]")).to_have_count(0)
    mark("endocrown")
    expect(page.locator("[data-finding=overlay]")).to_have_count(0)
    page.locator("[data-finding=endocrown] [name=material]").select_option("zirconia")
    none()
    tooth(21).click()
    expect(symbol("endocrown")).to_be_disabled()
    expect(symbol("crown")).to_be_enabled()
    none()
    click("Nha chu")
    picker=page.locator("[name=perioTooth]")
    assert not picker.locator("option[value='36'],option[value='47']").count()
    picker.select_option("16")
    def metric(k):
        return page.locator(f'[data-metric="{k}"]')
    for i,site in enumerate(["MB","B","DB","ML","L","DL"]):
        metric(site+".pd").select_option(str(i+1))
        expect(metric(site+".cal")).to_have_text("·")
        metric(site+".gm").select_option(str(i-1))
        expect(metric(site+".cal")).to_have_text(str(2*i))
    metric("MB.bop").click()
    metric("DB.plaque").click()
    metric("DL.pus").click()
    metric("DL.pus").click()
    metric("mobility").select_option("1")
    metric("furcation").select_option("2")
    click("Hoàn tác")
    expect(metric("furcation")).to_have_value("")
    click("Làm lại")
    expect(metric("furcation")).to_have_value("2")
    click("Toàn hàm")
    expect(page.locator("[data-perio-fdi]")).to_have_count(50)
    cell=page.locator('[data-perio-fdi="16"]')
    expect(cell).to_have_attribute("aria-pressed","true")
    expect(cell.locator("g[data-site]").first).to_have_attribute("data-site","DB")
    expect(cell.locator('[data-indicator="bop"]')).to_have_attribute("data-positive","1")
    capture("overview")
    jaws=page.locator("[data-jaws]").first
    expect(jaws.locator("[data-jaw]")).to_have_count(2)
    expect(jaws.locator("[data-jaw=upper] [data-perio-fdi]")).to_have_count(26)
    expect(jaws.locator("[data-jaw=lower] [data-perio-fdi]")).to_have_count(24)
    expect(cell.locator('[data-side=oral] g[data-site]').first).to_have_attribute("data-site","DL")
    expect(cell.locator('g[data-site]')).to_have_count(6)
    expect(jaws.locator('[data-perio-fdi="42"] [data-side]').first).to_have_attribute("data-side","oral")
    expect(jaws.locator('[data-perio-fdi="42"] [data-side=buccal] g[data-site]').first).to_have_attribute("data-site","DB")
    for width in (1280,850,390,320):
        page.set_viewport_size({"width":width,"height":844})
        assert jaws.locator("[data-set]").evaluate_all("""rows=>rows.every(row=>{
            const tops=Array.from(row.querySelectorAll('strong'),b=>b.getBoundingClientRect().top)
            return tops.length>0 && Math.max(...tops)-Math.min(...tops)<1
        })""")
        if width<400:
            assert jaws.evaluate("j=>j.scrollWidth>j.clientWidth")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    expect(cell.locator('[data-indicator="pus"]')).to_have_attribute("data-positive","0")
    page.set_viewport_size({"width":320,"height":844})
    capture("overview-320")
    page.locator('[data-perio-fdi="21"]').click()
    expect(picker).to_have_value("21")
    expect(metric("DL.cal")).to_have_text("·")
    picker.select_option("16")
    page.set_viewport_size({"width":1280,"height":950})
    page.locator("summary").click()
    expect(page.locator("[data-perio-report] [data-jaw]")).to_have_count(2)
    page.emulate_media(media="print")
    assert page.locator("[data-perio-report] [data-jaws]").evaluate("el=>el.scrollWidth<=el.clientWidth")
    page.emulate_media(media="screen")
    capture("perio")
    page.set_viewport_size({"width":320,"height":844})
    capture("perio-320")
    page.set_viewport_size({"width":1280,"height":950})
    click("Về sơ đồ răng")
    click("Đánh giá tổng quát")
    dialog=page.get_by_role("dialog")
    dialog.locator("textarea").fill("Synthetic assessment")
    dialog.get_by_role("button",name="Đóng",exact=True).click()
    page.reload()
    expect(surface(55,"O")).to_have_attribute("aria-label",re.compile("3 · Vỡ men"))
    click("Nha chu")
    expect(picker).to_have_value("16")
    expect(metric("DL.cal")).to_have_text("10")
    click("Về sơ đồ răng")
    expect(page.locator("[data-fdi]")).to_have_count(52)
    tooth(55).click()
    capture("desktop")
    for width in (390,320):
        page.set_viewport_size({"width":width,"height":844})
        capture(str(width))
    with page.expect_download() as event:
        click("Tải JSON")
    data=json.loads(Path(event.value.path()).read_text(encoding="utf-8"))
    rows={row["id"]:row for row in data["entries"]}
    assert data["version"]==2 and data["generalAssessment"]["notes"]["both"]=="Synthetic assessment"
    assert rows["surface:55:O"]["attributes"]=={"conditionId":"caries","icdas":"3","followUp":"monitor"}
    assert rows["surface:24:B"]["attributes"]["material"]=="composite"
    pd=rows["perio:16"]["attributes"]
    assert pd["MB.bop"]=="1" and pd["DB.plaque"]=="1" and pd["DL.pus"]=="0"
    assert pd["MB.gm"]=="-1" and pd["DL.pd"]=="6" and "DL.cal" not in pd
    assert "mobility" not in pd and rows["marker:16:mobility"]["attributes"]["grade"]=="1" and rows["marker:16:furcation"]["attributes"]["grade"]=="2"
    assert rows["marker:27:crown"]["status"]=="planned" and rows["marker:27:crown"]["attributes"]=={"markerId":"crown","material":"ceramic"} and rows["marker:26:crown"]["status"]=="existing"
    assert rows["marker:12:fracture"]["target"]["region"]=="root"
    assert rows["marker:13:caries"]["target"]["region"]=="crown"
    assert {"marker:36:missing","marker:36:boneLoss","marker:47:implant","marker:47:crown","bridge:adult:11-21"}<=rows.keys()
    none()
    tooth(16).click()
    page.once("dialog",lambda dialog:dialog.dismiss())
    mark("missing")
    click("Nha chu")
    expect(picker).to_have_value("16")
    expect(metric("DL.cal")).to_have_text("10")
    click("Về sơ đồ răng")
    page.once("dialog",lambda dialog:dialog.accept())
    mark("missing")
    click("Nha chu")
    assert not picker.locator("option[value='16']").count()
    click("Hoàn tác")
    picker.select_option("16")
    expect(metric("DL.cal")).to_have_text("10")
    click("Răng sữa")
    picker.select_option("55")
    expect(metric("DL.cal")).to_have_text("·")
    metric("B.gm").select_option("0")
    click("Răng vĩnh viễn")
    picker.select_option("16")
    expect(metric("DL.cal")).to_have_text("10")
    click("Hỗn hợp")
    click("Về sơ đồ răng")
    # Same-origin iframe must not inherit or overwrite the standalone chart.
    page.evaluate("""() => {
        const frame = document.createElement('iframe');
        frame.src = '/?parentOrigin='+encodeURIComponent(location.origin);
        document.body.appendChild(frame);
    }""")
    frame = page.frame_locator("iframe")
    expect(frame.locator('[data-surface="16-O"]').first).to_have_attribute("fill","transparent")
    expect(frame.get_by_role("button",name="Tải JSON")).to_have_count(0)
    frame.locator('[data-surface="11-I"]').first.press("Enter")
    expect(frame.locator('[data-surface="11-I"]').first).to_have_attribute("aria-label",re.compile("Sâu răng"))
    page.reload()
    expect(surface(55,"O")).to_have_attribute("aria-label",re.compile("3 · Vỡ men"))
    expect(surface(11,"I")).to_have_attribute("fill","transparent")
    assert not errors, errors
    browser.close()
server.shutdown()
print("PASS: symbols by group, direct marking, repeated placing, planned work, erase, numbers, surface marks, monitoring, materials, six-site chart, tooth conflicts, regions, bridges, assessment, undo/redo, persistence, export, mobile")
