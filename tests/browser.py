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
    browser = p.chromium.launch()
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
    def mark(name):
        page.locator(f'[data-marker="{name}"]').click()
    def capture(name):
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"),name
        assert page.locator("[data-fdi]").evaluate_all("""buttons=>buttons.every(b=>{
          const r=document.createRange(); r.selectNodeContents(b.firstChild);
          return r.getClientRects().length===1 && r.getBoundingClientRect().width<=b.clientWidth+1
        })"""),name
        page.screenshot(path=out/("odonto-"+name+".png"),full_page=True)
    expect(page.locator("[data-fdi]")).to_have_count(52)
    click("Răng vĩnh viễn")
    expect(page.locator("[data-fdi]")).to_have_count(32)
    expect(page.locator("[data-palette=tooth]")).to_have_count(1)
    expect(page.locator("[data-condition], [name=monitorSurface]")).to_have_count(0)
    expect(page.get_by_role("button",name="Sâu răng",exact=True)).to_have_count(1)
    capture("palette")
    surface(16,"M").press("Enter")
    expect(surface(16,"M")).to_have_attribute("fill","#ffffff")
    expect(surface(16,"M")).to_have_attribute("aria-pressed","true")
    expect(page.locator("[data-palette=surface] [data-condition]")).to_have_count(8)
    expect(page.locator("[data-marker]")).to_have_count(0)
    expect(page.get_by_role("button",name="Sâu răng",exact=True)).to_have_count(1)
    click("Mối hàn")
    page.locator("[name=restorativeMaterial]").select_option("ceramic")
    capture("face")
    click("Ghi · FDI 16 · M")
    expect(surface(16,"M")).to_have_attribute("aria-label",re.compile("Sứ"))
    surface(16,"M").click()
    expect(page.locator("[name=restorativeMaterial]")).to_have_value("ceramic")
    click("Răng")
    expect(surface(16,"M")).to_have_attribute("aria-label",re.compile("Sứ"))
    click("Mặt răng")
    click("Xóa mặt")
    surface(16,"M").press("Space")
    expect(surface(16,"M")).to_have_attribute("fill","#ffffff")
    click("Hoàn tác")
    expect(surface(16,"M")).to_have_attribute("aria-label",re.compile("Sứ"))
    click("Làm lại")
    click("Răng sữa")
    expect(page.locator("[data-fdi]")).to_have_count(20)
    page.get_by_label("Hệ đánh số").select_option("Universal")
    expect(tooth(55)).to_have_text("A")
    page.get_by_label("Hệ đánh số").select_option("Palmer")
    expect(tooth(85)).to_have_text("E┐")
    page.get_by_label("Hệ đánh số").select_option("FDI")
    click("Mặt răng")
    page.get_by_label("ICDAS").select_option("3")
    page.locator("[name=monitorSurface]").check()
    surface(55,"O").press("Enter")
    expect(surface(55,"O")).to_have_attribute("fill","#d64045")
    surface(55,"O").press("Space")
    expect(surface(55,"O")).to_have_attribute("fill","#ffffff")
    click("Hoàn tác")
    click("Làm lại")
    click("Hoàn tác")
    expect(surface(55,"O")).to_have_attribute("fill","#d64045")
    click("Hỗn hợp")
    tooth(11).click()
    tooth(21).click()
    click("Cầu răng")
    click("Bỏ chọn tất cả")
    page.locator('[data-region="12-root"]').press("Enter")
    mark("fracture")
    click("Bỏ 12 Nứt / gãy")
    expect(page.locator('[data-marker="fracture"]')).to_have_attribute("aria-pressed","false")
    click("Hoàn tác")
    tooth(12).click()
    page.locator('[data-region="13-crown"]').press("Enter")
    mark("caries")
    tooth(13).click()
    tooth(36).click()
    mark("missing")
    mark("boneLoss")
    expect(surface(36,"O")).to_have_attribute("aria-disabled","true")
    tooth(36).click()
    tooth(47).click()
    mark("implant")
    mark("crown")
    tooth(47).click()
    click("Mặt răng")
    for n,code in [(14,"sound"),(15,"sealant"),(16,"wear"),(17,"inlayOnlay"),(23,"veneer"),(24,"existing")]:
        page.locator(f'[data-condition="{code}"]').click()
        if code=="existing":
            page.locator("[name=restorativeMaterial]").select_option("composite")
        surface(n,"B").press("Enter")
        tooth(n).click()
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
    expect(surface(55,"O")).to_have_attribute("aria-label", re.compile("ICDAS 3"))
    click("Nha chu")
    expect(picker).to_have_value("16")
    expect(metric("DL.cal")).to_have_text("10")
    click("Về sơ đồ răng")
    tooth(55).click()
    page.wait_for_function("Array.from(document.images).every(i=>i.complete && i.naturalWidth>0)")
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
    assert pd["mobility"]=="1" and pd["furcation"]=="2"
    assert rows["marker:12:fracture"]["target"]["region"]=="root"
    assert rows["marker:13:caries"]["target"]["region"]=="crown"
    assert {"marker:36:missing","marker:36:boneLoss","marker:47:implant","marker:47:crown","bridge:adult:11-21"}<=rows.keys()
    tooth(55).click()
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
    expect(frame.locator('[data-surface="55-O"]').first).to_have_attribute("fill","#ffffff")
    expect(frame.get_by_role("button",name="Tải JSON")).to_have_count(0)
    frame.get_by_role("button",name="Mặt răng",exact=True).click()
    frame.locator('[data-surface="11-I"]').first.press("Enter")
    expect(frame.locator('[data-surface="11-I"]').first).to_have_attribute("fill","#d64045")
    page.reload()
    expect(surface(55,"O")).to_have_attribute("aria-label", re.compile("ICDAS 3"))
    expect(surface(11,"I")).to_have_attribute("fill","#ffffff")
    assert not errors, errors
    browser.close()
server.shutdown()
print("PASS: unified palette, direct edit, continuous painting, erase, numbers, surface marks, monitoring, materials, six-site chart, tooth conflicts, regions, bridges, assessment, undo/redo, persistence, export, mobile")
