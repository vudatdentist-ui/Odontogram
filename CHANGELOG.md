# Changelog

## 1.0.2

- Crown and root of the tooth in hand can be chosen with the keyboard.

## 1.0.1

- Save "needs replacing" as the text `"true"`, like every other attribute, for servers that only take text.
  The earlier `true` is still read.
- Keep the general assessment in the middle of a page that clears the margins of every element, its choices
  at their own height, and the five groups of symbols on one line in a wider typeface.
- Pass stricter TypeScript settings when the sources are built into an application.

## 1.0.0

- Draw every kind of tooth on its own from average measurements in millimetres: 26 crowns
  with cusps, grooves and shading, true root counts, milk teeth and real biting faces, with
  gum and bone running along the arch. A sound tooth shows its outside; the nerve appears
  when something happens to it. Nothing is loaded; the asset
  folder, its generator and `codexdentist-odontogram-assets` are gone. `assetBaseUrl` is
  accepted and ignored.
- Redraw all symbols in one language and place them where they belong on the tooth. Add
  post, apicoectomy, denture, bracket, calculus, recession, mobility, furcation, erupting,
  unerupted, impacted, remnant, displaced, supernumerary, hypoplasia and discoloured, with
  grades, directions, stages and materials.
- Draw laboratory work in a group of its own and in its own material: inlay, onlay, overlay,
  table-top, vonlay, endocrown, crown over its stump, crown-retained and resin-bonded bridges
  with joined units, implant, and removable dentures that run on from tooth to tooth. Marks
  saved as `inlay-onlay` are still read and shown.
- Mark treatment as existing, planned or in need of replacement.
- Place a held symbol on tooth after tooth, or apply it to all selected teeth. Keep symbols
  beside the mouth on wide pages.
- Keep one list of entries as the only state. Reading a chart changes nothing in it and
  never calls `onChange`.
- Store mobility and furcation as marks of the tooth, shown on the chart and in the
  periodontal view. Zero stays with the measurements.
- Theme with `--odontogram-*` variables. Export `ToothArt`, `FaceMap`, `describeTooth` and
  the catalogue.

## 0.12.0

- Consolidate tooth and surface symbols below the chart. Review a single surface before applying an edit or select a tool for repeated marking.
- Align buccal and oral observations in one column per tooth across two arches in the overview and report. Keep both arches aligned on small screens.
- Test palette switching, cancellation, direct edits, keyboard navigation and six-site chart layout.

## 0.11.0

- Navigate full-mouth charts by quadrant and side. Show CEJ, margin and attachment level tracks with site-specific marks and recorded denominators.
- Include both sides in comparison reports. Test quadrant orientation, missing observations, focused selection and primary dentition on narrow screens.

## 0.10.0

- Add six-site natural tooth charting with signed gingival margins, probing depth, calculated attachment levels, tri-state flags, mobility and furcation grades.
- Plot probing depths and export a comparison component for versioned charts. Retain absent and explicitly negative observations separately.
- Require confirmation before removing periodontal measurements for missing teeth and implants. Test undo, arch switching and v2 persistence.

## 0.9.0

- Support mixed dentition, English labels and FDI, Universal and Palmer display with stable FDI identifiers.
- Add distinct surface and anatomical marks, tooth detail, manual caries scores, seven material choices and surface monitoring.
- Add redo, keyboard support and per-finding removal. Preserve full v2 entries alongside legacy JSON views.
- Isolate iframe storage from the standalone demo and let hosts disable JSON actions with `allowExport={false}`.
- Cover the demo with Chromium tests on desktop and mobile.

## 0.8.3

- Clear a tooth surface when its active condition is applied a second time,
  including mouse, touch and keyboard activation. Clearing remains undoable.

## 0.8.2

- Keep the general-assessment dialog inside the viewport at every supported
  screen size, with vertical scrolling only.
- Allow long headings, scope labels, and assessment options to shrink or wrap
  without forcing horizontal modal scrolling.

## 0.8.1

- Enlarge and reposition the contour-clipped caries marker for clearer clinical
  visibility.
- Tighten the spacing above embedded chart footer workflows.

## 0.8.0

- Render the clinical caries marker as a black, contour-adjacent lesion while
  keeping surface-condition colors unchanged.
- Replace the duplicated surface detail list with compact labels inside the
  large five-surface map.
- Add the `chartFooter` integration slot directly below both dental arches.

## 0.7.0

- Reorder the treatment workflow to initial condition, current condition, then
  expected result.
- Add compact multi-selection actions to deselect all teeth or clear every
  condition attached to the selected teeth.
- Add explicit, confirmed actions to clear the active stage or all three
  treatment stages.
- Keep clear operations undoable inside an active chart and include preserved
  extension entries in clear and undo behavior.

## 0.6.0

- Restrict the surface color toolbar to caries, fillings, and inlay/onlay.
- Make direct crown/root interaction select a clinical target without painting
  the anatomical illustration.
- Add a crown/root-aware caries clinical marker rendered on the current tooth
  contour.
- Continue accepting legacy planned, watch, and anatomical color entries
  without exposing those retired controls.

## 0.5.1

- Restore pointer interaction on the SVG crown/root map so direct mouse and
  touch selection reaches the anatomically clipped regions.

## 0.5.0

- Add the extensible `version: 2` entry model with automatic migration from
  legacy surface, anatomy, marker, bridge, and quick-diagnosis snapshots.
- Turn crown/root selection into a clinical target that filters compatible
  symbols and records root versus crown fractures independently.
- Replace the occlusion-only dialog with a general assessment for gingiva,
  calculus, plaque, oral hygiene, occlusion, arch findings, and short notes.
- Preserve unknown structurally valid entries for forward-compatible
  integrations.

## 0.4.0

- Add the standalone treatment stages `Hiện trạng ban đầu`,
  `Kết quả kỳ vọng`, and `Tiến độ hiện tại`.
- Persist the three snapshots independently and migrate the previous
  single-chart browser data into the initial and current stages.
- Extend iframe events with `stage` and `stages` while preserving the legacy
  active snapshot in `data`.

## 0.3.3

- Rename the quick inter-arch diagnosis control to `Khớp cắn` so the label
  matches the occlusal relationship data it records.

## 0.3.2

- Allow an empty tooth selection on initial load, after switching dentition,
  and when the last selected tooth is clicked again.
- Disable tooth-specific clinical markers and bridges until at least one tooth
  is selected instead of silently targeting a fallback tooth.

## 0.3.1

- Align crown/root fills, hover targets, and outlines to the exact source tooth
  contour and SVG viewBox for every supported tooth template.
- Use the dedicated primary-tooth contour instead of reusing the permanent
  tooth silhouette.

## 0.3.0

- Add direct crown/root interaction zones to the existing anatomical tooth
  artwork without rendering a second tooth image.
- Persist crown/root conditions in `anatomyState` while accepting older
  snapshots that omit the field.
- Include anatomy state in undo, reset, JSON export, missing-tooth and implant
  conflict handling.

## 0.2.4

- Make multi-tooth selection the default interaction and remove the separate
  multi-select mode control.
- Preserve the current tooth group when editing an individual surface.

## 0.2.3

- Make embedded layouts respond to their host container width so the chart and
  inspector do not overlap inside sidebars or constrained application shells.

## 0.2.2

- Emit `onChange` only when the clinical snapshot actually changes, including
  under React Strict Mode.

## 0.2.1

- Add `embedded` mode for use inside an existing application shell.
- Avoid emitting `onChange` before the user changes the chart.

## 0.2.0

- Add controlled and uncontrolled tooth selection APIs.
- Add `readOnly` mode for clinical records and consultation views.
- Document the integration props used by host applications.

## 0.1.0

- Initial standalone React component and Vite demo.
- Add clinical markers, five surfaces, bridges, bone loss, quick diagnosis,
  local demo persistence, JSON export, and iframe messaging.
