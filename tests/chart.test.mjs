// Run after `npm run build`: these read the package as an application would.
import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Odontogram, ToothArt, FaceMap, allTeeth, bridgeEntry, brushes, add, describeTooth, faceEntry, findings, looks, markEntry, readChart, remove, span } from "../dist/index.js";

const markup = (tooth, entries) => { const look = looks(entries).get(tooth); return renderToStaticMarkup(createElement("div", null, createElement(ToothArt, { tooth, look }), createElement(FaceMap, { tooth, look, letters: true }))); };
const sane = (html, what) => assert.doesNotMatch(html, /NaN|undefined|Infinity|\[object/, what);

test("every tooth of both sets is drawn, and no two kinds of tooth share a crown", () => {
  assert.equal(allTeeth.length, 52);
  const crowns = new Map();
  for (const tooth of allTeeth) {
    const html = markup(tooth, []);
    sane(html, tooth);
    const kind = `${"1256".includes(tooth[0]) ? "upper" : "lower"} ${Number(tooth[0]) > 4 ? "milk" : "adult"} ${tooth[1]}`, crown = html.match(/<clipPath id="[^"]*k"><path d="([^"]+)"/)[1];
    if (crowns.has(kind)) assert.equal(crowns.get(kind), crown, `${tooth} mirrors its pair`); else { assert.ok(![...crowns.values()].includes(crown), `${tooth} has a crown of its own`); crowns.set(kind, crown); }
  }
  assert.equal(crowns.size, 26);
});

test("every symbol changes the picture, in every form it can take, there or planned", () => {
  for (const tooth of ["16", "11", "34", "46", "55", "83"]) {
    const plain = markup(tooth, []), seen = new Map();
    for (const finding of findings) {
      if (finding.fits && !finding.fits(tooth)) continue;
      const forms = [{}, ...(finding.choices ?? []).flatMap(choice => choice.values.map(([value]) => ({ [choice.key]: value })))];
      for (const attributes of forms) for (const planned of finding.group === "treatment" && finding.id !== "extraction" ? [false, true] : [false]) for (const region of finding.regions ? ["crown", "root"] : [undefined]) {
        const entry = markEntry(tooth, finding.id, region, attributes, planned), html = markup(tooth, [entry]), name = `${tooth} ${finding.id} ${JSON.stringify(attributes)} ${planned} ${region}`;
        sane(html, name);
        assert.notEqual(html, plain, name);
        const same = seen.get(html);
        assert.ok(!same || same.startsWith(`${tooth} ${finding.id} `), `${name} looks like ${same}`);
        seen.set(html, name);
      }
    }
    for (const brush of brushes) for (const surface of ["M", "D", "B", "L", Number(tooth[1]) < 4 ? "I" : "O"]) for (const attributes of [{}, ...(brush.choices ?? []).flatMap(choice => choice.values.map(([value]) => ({ [choice.key]: value })))]) {
      const html = markup(tooth, [faceEntry(tooth, surface, brush.id, attributes)]);
      sane(html, `${tooth} ${surface} ${brush.id}`);
      assert.notEqual(html, plain, `${tooth} ${surface} ${brush.id}`);
    }
  }
});

test("charts saved by earlier versions keep every entry", () => {
  const second = { version: 2, generalAssessment: { both: { gingiva: "localized" }, upper: {}, lower: {}, notes: { both: "n", upper: "", lower: "" } }, entries: [
    { id: "surface:36:O", conceptId: "caries", kind: "condition", status: "observed", target: { scope: "surface", teeth: ["36"], surface: "O", dentition: "adult" }, attributes: { conditionId: "caries" } },
    { id: "surface:16:O", conceptId: "treatment", kind: "procedure", status: "planned", target: { scope: "surface", teeth: ["16"], surface: "O", dentition: "adult" }, attributes: { conditionId: "planned" } },
    { id: "marker:46:rootCanal", conceptId: "marker.rootCanal", kind: "procedure", status: "existing", target: { scope: "region", teeth: ["46"], region: "root", dentition: "adult" }, attributes: { markerId: "rootCanal" } },
    { id: "bridge:adult:14-15-16", conceptId: "bridge", kind: "prosthesis", status: "existing", target: { scope: "span", teeth: ["14", "15", "16"], dentition: "adult" } },
    { id: "clinic:own:1", conceptId: "clinic.own", kind: "condition", status: "observed", target: { scope: "tooth", teeth: ["21"] }, attributes: { any: 1 } },
  ] };
  assert.deepEqual(readChart(second), second);
  const first = readChart({ version: 1, surfaceState: { "36.O": "caries", "36.X": "caries" }, anatomyState: { "11.root": "caries" }, markerState: { "46.crown": true, "46.nothing": true }, bridges: [{ dentition: "adult", teeth: ["16", "14", "15"] }], quickDiagnosis: { both: { angle: "class-i" }, upper: {}, lower: {} } });
  assert.deepEqual(first.entries.map(entry => entry.id), ["surface:36:O", "region:11:root:condition", "marker:46:crown", "bridge:adult:16-15-14"]);
  assert.equal(first.generalAssessment.both.angle, "class-i");
  const html = renderToStaticMarkup(createElement(Odontogram, { embedded: true, defaultValue: second, onChange: () => assert.fail("Showing a chart is not an edit") }));
  sane(html, "whole chart");
});

test("a finding takes away what it contradicts; planned work contradicts nothing", () => {
  const ids = entries => entries.map(entry => entry.id).sort();
  let chart = add([], faceEntry("36", "O", "caries"), markEntry("36", "pulpitis"), markEntry("36", "boneLoss"), markEntry("37", "crown"));
  assert.deepEqual(ids(add(chart, markEntry("36", "rootCanal"))), ["marker:36:boneLoss", "marker:36:rootCanal", "marker:37:crown", "surface:36:O"]);
  assert.deepEqual(ids(add(chart, markEntry("36", "rootCanal", undefined, {}, true))), ["marker:36:boneLoss", "marker:36:pulpitis", "marker:36:rootCanal", "marker:37:crown", "surface:36:O"]);
  chart = add(chart, markEntry("36", "missing"));
  assert.deepEqual(ids(chart), ["marker:36:boneLoss", "marker:36:missing", "marker:37:crown"]);
  chart = add(chart, markEntry("36", "implant", undefined, {}, true));
  assert.ok(ids(chart).includes("marker:36:missing"), "An implant that is only planned leaves the gap");
  chart = add(chart, markEntry("36", "implant"));
  assert.ok(!ids(chart).includes("marker:36:missing"), "Once it is in, the gap is gone");
  assert.deepEqual(ids(add(add([], markEntry("18", "impacted")), markEntry("18", "extraction"))), ["marker:18:extraction", "marker:18:impacted"]);
  assert.deepEqual(ids(add([bridgeEntry(["14", "15", "16"])], bridgeEntry(["16", "17"]))), ["bridge:adult:16-17"]);
  assert.deepEqual(ids(remove(chart, "marker:37:crown")), ["marker:36:boneLoss", "marker:36:implant"]);
  assert.deepEqual(span(["16", "14", "15"]), ["16", "15", "14"]);
  assert.equal(span(["16", "14"]), null);
  assert.equal(span(["16", "46"]), null);
});

test("a chart can be read out in both languages", () => {
  const chart = [faceEntry("16", "O", "caries", { icdas: "5" }), markEntry("16", "crown", undefined, { material: "ceramic" }, true), markEntry("16", "caries", "root"), { ...bridgeEntry(["16", "15"]), attributes: { replace: true } }];
  assert.deepEqual(describeTooth(chart, "16"), ["Sâu răng · Mặt nhai · 5 · Lỗ sâu thấy ngà", "Mão răng · Toàn sứ · cần làm", "Sâu thân, chân răng · Chân răng", "Cầu răng · 16–15 · cần thay"]);
  assert.deepEqual(describeTooth(chart, "15", true), ["Bridge · 16–15 · needs replacing"]);
});

test("each of the five faces has its own closed place on every tooth, wide enough to press", () => {
  for (const tooth of allTeeth) {
    const paths = [...markup(tooth, []).matchAll(/<path d="([^"]+)" class="od-face" data-surface="\d\d-(\w)"/g)];
    assert.equal(paths.length, 5, tooth);
    for (const [, d, face] of paths) {
      // Curves end in their last pair of numbers, so the corner points are enough to measure by.
      const points = d.replace(/C[^C]*?(-?[\d.]+) (-?[\d.]+)(?=[CZ])/g, "L$1 $2").match(/-?[\d.]+ -?[\d.]+/g).map(pair => pair.split(" ").map(Number));
      const area = Math.abs(points.reduce((sum, [x, y], i) => { const [u, v] = points[(i + 1) % points.length]; return sum + x * v - u * y; }, 0)) / 2;
      assert.ok(area > 9, `${tooth} ${face}: ${area.toFixed(1)}`);
    }
  }
});
