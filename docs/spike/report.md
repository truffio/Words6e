# T02 accuracy spike: test kitchen boxes

Task T02 ([#41](https://github.com/truffio/Words6e/issues/41)). This spike measures how accurately Claude Code places **boxes** on a kitchen photo using prepare, zoom and overlay helpers (Option A, [architecture-options.md](../architecture-options.md) §4). The result feeds the A vs B decision (D-35).

> **Status: preliminary.** Every result below is **Claude Code's own assessment**. The parent scores the overlay ([overlay-final.jpg](overlay-final.jpg)) himself, and his scores decide. The second test, on one of the parent's own photos, has not been done yet.

## 1. Photo

![Final overlay](overlay-final.jpg)

- **Photo:** "Mid-1920s House, Downtown Fort Lauderdale Florida, January 2018 - Interior - Kitchen 02" by Infrogmation of New Orleans, from Wikimedia Commons. Licence: **CC BY 2.0**. The source, licence and attribution text are in [docs/spike/kitchen/SOURCE.md](../../docs/spike/kitchen/SOURCE.md).
- **File:** the original was downloaded unchanged to `docs/spike/kitchen/photo.jpg` (5184 × 3888 px, 5.8 MB). Its EXIF orientation is 1 (no rotation). The JPEG is a Canon "MPO" file (a multi-picture container); Pillow opens it without problems.
- **Why this photo:** it is a real, lived-in home kitchen, not a showroom. The view is frontal and well lit, about 14 list words are clearly visible, and the resolution is high. Other candidates were either showrooms or showed fewer list words.

## 2. Word list

**Present (14):** dish rack / dish drainer / drying rack · sink · refrigerator / fridge · cabinet · coffee maker / coffee machine · toaster · blender · saucepan / sauce pan · cutting board / chopping board · counter / countertop / worktop · table · chair · dish towel / tea towel · wall

**Absent, to test honest "not found" (2):** microwave oven / microwave · rolling pin

**Seen but not included,** because the object's identity was not clear enough:

| Word | Why it was left out |
|---|---|
| frying pan | A large fourth pan hangs mostly hidden behind the coffee maker. |
| pot | One is only partly visible in the right sink basin. |
| canister set | The jars on top of the fridge are mixed storage jars, not a set. |
| pot holder | The fabric flowers on the side of the red cabinet might be pot holders. |
| scouring pad / sponge | There is an unidentifiable blue item in the corner of the sink. |
| tea kettle | The yellow object on the red cabinet is a **teapot**, not a kettle. A parent might still call it one. |

## 3. Per-word results

The final boxes are in [boxes.json](boxes.json), in original-photo pixels. A word can have several boxes. There are 29 boxes for 14 words.

| # | Word | Boxes | Self-assessed result | Correction rounds | Notes |
|---|---|---|---|---|---|
| 1 | dish rack | 1 | right | 0 | The zoom before the first overlay moved the top edge by about 50 px. |
| 2 | sink | 2 | right | 1 | The whole-image estimate had the top about 130 px too high; the zoom fixed it. The overlay check showed that one box included a large diagonal strip of counter, so it was split into one box per basin. |
| 3 | refrigerator | 3 | right | 2 | Round 1: one box covered the counter, cabinet and towel standing in front of the fridge's lower part, so it was split into an upper part and a lower part. Round 2: the zoomed overlay showed floor under the curved door handle (the fridge is narrower at the bottom), so the lower part was split again. |
| 4 | cabinet | 5 | **loose** | 1 | Upper-left and lower-left boxes are tight. The under-sink box includes the counter edge, and the box above the fridge includes the jars in front. Round 1 added the red free-standing unit as a cabinet; that is a judgement call. |
| 5 | coffee maker | 1 | right (?) | 0 | Two machines stand side by side, and the box covers both. The right one has a carafe and is clearly a coffee maker. If the left one is a grinder, this box is loose. |
| 6 | toaster | 1 | right | 1 | Minor: the bottom was trimmed by 8 px. |
| 7 | blender | 1 | right | 0 | The base is partly hidden behind a bag. |
| 8 | saucepan | 3 | right | 1 | The whole-image estimate was one box over three hanging pans; the zoom split it into three. Identity is a slight caveat: they could be called pans or frying pans. |
| 9 | cutting board | 1 | right | 1 | Minor: the left edge moved by 15 px. The board is partly under the toaster. |
| 10 | counter | 5 | **loose** | 1 | The counter on the right runs diagonally. One huge box became a 4-box staircase. The left counter box includes the items standing on it. |
| 11 | table | 1 | right | 0 | |
| 12 | chair | 1 | right | 0 | The chair is partly hidden by the table and the red cabinet. |
| 13 | dish towel | 2 | right | 1 | Round 1 added the yellow towel hanging on the lower-left cabinet. |
| 14 | wall | 2 | **loose** | 0 | Only the wallpaper band above the cabinets and above the arch is boxed. A box for a background surface is loose by nature. |
| 15 | microwave oven | – | correctly not found | – | The white dome on top of the fridge was checked: it is a rice cooker or bread maker, not a microwave. |
| 16 | rolling pin | – | correctly not found | – | |

**Overall (16 words):**

| Result | Words |
|---|---|
| right | 11, including coffee maker with its caveat |
| loose | 3 (cabinet, counter, wall) |
| wrong | 0 |
| missed | 0 |
| correctly not found | 2 |
| false find | 0 |

**Share of words visibly off** (wrong + missed + false find): **0 of 16 (0%)**. The D-35 threshold is about 1 in 10.

All 3 loose words are large, oblique or background surfaces, where a rectangle cannot fit the shape. No small object was loose.

The main risks a human reviewer might score differently:

- coffee maker (two devices in one box)
- the red unit counted as a cabinet
- saucepan vs frying pan for the hanging pans

## 4. Process and time

**Iteration log:**

1. **Whole image with grid.** I read a 1200 × 900 working image whose grid labels are in original-photo pixels, every 250 px. From it I made first estimates for every word. Most were later confirmed within about 50 px, which is 1% of the width.
2. **Zooms, by area rather than by word:** the left counter twice, the far left, the hanging pans and coffee maker, the sink area, the faucet corner, the table and chair, the top of the fridge, and the upper-left cabinets. There were 9 zoom views, each 1000–1400 px with grid labels every 50–100 px.
   - The zooms corrected the top of the sink, split the saucepans into three, and gave tighter edges to the dish rack, cutting board and toaster.
   - They also settled the identity checks: the teapot is not a kettle, the blue item is unclear, and the dome is not a microwave.
3. **Overlay v1** on the whole image ([overlay-pass1.jpg](overlay-pass1.jpg)), plus a zoomed overlay of the left counter. The small objects were all fine.
   - **Problems found:** the fridge box spilled over the objects in front of it, the right counter was one huge box, and the second towel was missing.
4. **Overlay v2,** zoomed on the right side ([overlay-pass2-zoom-right.jpg](overlay-pass2-zoom-right.jpg)).
   - **Problems found:** floor showed under the fridge handle, so the fridge was split again. The sink box covered the counter diagonal, so the sink was split into its two basins.
5. **Overlay v3,** zoomed on the fridge and sink, then on the table and chair. Fridge, sink, table and chair were confirmed, and the red cabinet was added.
6. **Overlay v4 / final,** checked on the whole image. I was satisfied.

**Totals:**

| What | Count |
|---|---|
| Image reads to locate the words | 17 (1 whole image with grid, 10 zooms, 6 overlays) |
| Overlay rounds | 4 |
| Corrections after the first overlay | 8, on 7 words |

**Time:**

- About 6 minutes of wall-clock time to locate and check all the words.
- About 4 minutes to find the photo and check its licence.
- A few minutes for the helper scripts.
- Writing this report took longer than the spike itself.

The architecture estimate of 5–15 minutes per room looks realistic, even with more careful checking.

## 5. Helpers used (throwaway, not committed)

All of this was done with **one Python script, using Pillow** (`view.py`, about 90 lines). It was kept in a scratch folder outside the repository.

```
view.py PHOTO OUT [--region x,y,w,h] [--margin px] [--size N] [--grid STEP|auto|0]
                  [--boxes FILE] [--only word1,word2|numbers] [--quality Q] [--width px]
```

What it does:

- It applies the EXIF orientation, then crops a region (given in **original-photo pixels**, with an optional margin) or uses the whole photo.
- It resizes the result to `--size` px on the long edge.
- Optionally, it draws a light grid. **The grid labels are in original-photo pixels**, at the top, bottom, left and right edges.
- Optionally, it draws the boxes from a JSON file in distinct colours. Each box gets a numbered label with its word, and `--only` filters which boxes are drawn.
- It prints the mapping (`orig = x0 + out_x / scale`) and the list of boxes.

The same script did all four jobs: prepare (whole image at 1200 px), grid, zoom (region with grid) and overlay (boxes, whole image or a region).

## 6. Findings

### What helped most

1. **Grid labels in original-photo pixels.** I read coordinates straight off the grid, in every view, with **no arithmetic**. That removed the whole class of mapping mistakes: no correction was caused by coordinate conversion. It also makes it irrelevant how much the Read tool downscales an image, which I could not measure: 1200 × 900, 1400 × 700 and 2000 × 1500 images were all legible. This was the single most useful choice.
2. **Zoomed overlays,** meaning the boxes drawn on a crop with `--only`. Every substantive error was found this way: the floor under the fridge handle, the counter inside the sink box. On the whole-image overlay, the right side is too crowded to judge edges, and the labels overlap.
3. **Zooming by area** (4–9 crops cover a room), not by word. One crop resolves several words and their neighbours.
4. **The whole-image grid** was already good for big, frontal objects (within about 1%). The zoom mostly confirmed edges and settled identity questions (teapot vs kettle, microwave vs rice cooker).

### Pitfalls

- **Occlusion.** A box around an object that is partly hidden (the fridge behind the counter) also covers whatever hides it. Fix: split the object into boxes around its visible parts.
- **Oblique or thin objects** (the diagonal counter edge, the sink rim). One rectangle takes in a lot of unrelated area. Fix: a staircase of 2–4 boxes. This is where outlines (Option B) would clearly be better.
- **Background and surface words** (wall, counter, and floor later) are loose by nature. Agree a convention: box only the main visible surface.
- **Identity, not position, is the real uncertainty.** It came up for the coffee maker and grinder, saucepan and frying pan, the red cabinet, possible pot holders, and the teapot as a "kettle". Positions were easy.
- **Parts inside wholes** (oven, stove, burner, oven drawer) were **not tested**: this kitchen has no stove. That is the most important gap for the second test.
- **Dark areas.** The zoom of the lower cabinets was too dark to read. Auto-contrast in the zoom helper would help.
- **EXIF.** This photo has orientation 1, so there was no rotation. The file is MPO. Phone photos usually do carry a rotation, so the helpers must always apply `exif_transpose` before anything else, and the tests must cover rotated files.
- **Crowded full overlays.** Labels collide. Use zoomed overlays for checking, and the full view only for gross errors.

## 7. Recommendations

### For T05 helpers

- **`prepare`:** apply the EXIF orientation. Write a working image of **1200 px on the long edge**, and a **grid variant labelled in original-photo pixels**, every 250 px for a typical 4–5k photo (about 12–20 lines). Record the scale. Handle MPO and other multi-frame JPEGs by taking the first frame.
- **`zoom --box x,y,w,h`:** take the box in original pixels, with a margin of about 10–20% of the box (minimum 100 px). Output 1000–1400 px on the long edge, with grid labels in original pixels and an automatic step (about 12 lines, at "nice" steps of 25, 50, 100 or 250). Print the mapping anyway. Add an optional `--enhance` (auto-contrast) for dark areas.
- **`overlay`:** use the same renderer. Options: `--region` (a zoomed overlay), `--only` (words or box numbers), numbered labels with the word, distinct colours, and line width scaled to the output size. A full view should be at most about 2000 px.
- **Data:** allow several boxes per word (this room needed up to 5). Validate that every box is inside the photo.
- **Tests:** round trip through the mapping (crop, then label, then original). The key property is that the **grid labels equal the original coordinates**, within 1 px, for both portrait and EXIF-rotated photos.

### For the T10 `/room` skill procedure

1. **Whole image with the grid:** list each word as *seen (sure)*, *seen (identity unsure)* or *not seen*, with a rough box.
2. **Zoom by area:** cover the room with 4–9 crops that group neighbouring words. Settle identity and edges there, and read coordinates from the grid labels only.
3. **Box rules:**
   - one box per visible instance;
   - an occluded object is split around its visible parts;
   - an oblique object gets a staircase of 2–4 boxes;
   - a surface word (wall, counter, floor) gets its main visible area;
   - a part inside a whole (burner, oven) gets its own box, which may overlap the whole's box.
4. **Check on zoomed overlays per area,** not on the whole view. For each box, ask: *"Does any edge cut the object? Does any edge include a large area that is not the object? Is there another instance that is not boxed?"* Fix and redraw until nothing changes. Finish with one whole-image overlay to catch gross errors.
5. **Before "not found":** scan the whole image and zoom on the likely places. Record what was checked (for example "white dome on fridge = rice cooker, not microwave").
6. **Report identity doubts** in the status comment, so the parent looks at those words first (here: coffee maker, red cabinet, saucepan).

## 8. Preliminary recommendation: A or B

**Option A (boxes) looks sufficient on this photo.**

- **0 of 16 words were visibly off,** well under the threshold of about 1 in 10.
- **The 3 loose words** (cabinet, counter, wall) are large, oblique or background surfaces.
  - For those, boxes still keep taps fair: a tap on the object always counts.
  - They only make the highlight look cruder, and they accept some taps next to the object.
  - Option B would mainly improve the look of the counter, sink and fridge highlights. It would not change which words are found.

**Caveats.** This kitchen is an easy case:

- frontal view, good light, large objects;
- no stove, oven or burner, so no parts inside wholes;
- no small items scattered on surfaces.

The scores are self-assessed. **The parent scores [overlay-final.jpg](overlay-final.jpg) himself, and his review decides.** A **second test on one of the parent's own photos is still to do**, ideally a kitchen with a stove and oven, to test parts inside wholes. If either test shows more than about 1 word in 10 visibly off, or if the parent finds the counter, sink and fridge boxes too crude as highlights, switch to B.

## Files

| File | What it is |
|---|---|
| `docs/spike/kitchen/photo.jpg` | The photo (original) |
| `docs/spike/kitchen/SOURCE.md` | Source, licence and attribution |
| `docs/spike/boxes.json` | Final boxes in original-photo pixels, word list with alternatives, and `notFound` |
| `docs/spike/overlay-final.jpg` | Final overlay, 2000 × 1500 |
| `docs/spike/overlay-pass1.jpg` | First-pass overlay (whole image) |
| `docs/spike/overlay-pass2-zoom-right.jpg` | Zoomed overlay that revealed the fridge, sink and counter corrections (v2 boxes) |
