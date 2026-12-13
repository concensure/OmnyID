# Seating canvas icon library

Design assets for the wedding seating canvas: 105 items, each with a 2D icon, a 3D model recipe
and a label. Nothing here is wired into the app yet.

Open [preview/index.html](preview/index.html) in a browser to see every item. The 3D previews load
three.js from a CDN, so they need an internet connection; the 2D icons do not.

## Contents

| Path | What it is |
|---|---|
| `catalog.json` | Source of truth for ids, labels, descriptions, aliases, categories and sizes |
| `icons/<category>/<id>.svg` | One 2D icon per item |
| `icons/sprite.svg` | All icons as `<symbol id="seat-icon-<id>">` for inline use |
| `models-3d/<category>.json` | 3D recipes keyed by item id |
| `models-3d/materials.json` | Shared materials used by the recipes |
| `preview/model-loader.js` | Reference code that turns a recipe into a three.js group |

## Catalogue fields

- `id`: stable key. Use it for lookups; never infer meaning from the icon shape.
- `label`, `description`: the text to show. Always pair an icon with its label or an
  `aria-label` and tooltip.
- `aliases`: other names people search for (for example "esky", "pew end", "portaloo").
- `canvas.status`: `existing` items are already in the canvas add menus, mapped by `tableShape`
  or `areaKind`. `new` items are not.
- `view`: `plan` icons are top-down and may rotate with the object. `elevation` icons are
  side-on and must stay upright when the object rotates.
- `mount`: `floor`, `tabletop` (origin is the table surface) or `hanging`.
- `sizeM`: approximate `[width, height, depth]` in metres, taken from the 3D recipe. For hanging
  items the height is the span of the piece and its cable, not the height above the floor.

The id `table_banquet` maps to the existing shape `rectangle`, and `table_head` covers both
"head table" and "king's table".

## Showing items by context

Show a short "Suggested" group first and keep the full list behind search and categories.

| Category id | Label | Suggest when |
|---|---|---|
| `tables` | Tables | Adding to the room, or planning the reception layout |
| `seating` | Chairs & lounge | Planning the ceremony, or a table is selected |
| `ceremony` | Ceremony | Planning the ceremony, or an aisle or arch is on the plan |
| `florals_table` | Table flowers & candles | A table is selected |
| `florals_feature` | Feature & hanging flowers | Styling, or a wall, arch or stage is selected |
| `food_drink` | Food & drink | Planning the reception |
| `entertainment` | Music, AV & dancing | A dance floor or stage is on the plan |
| `lighting` | Lighting | Styling, or a dance floor or marquee is on the plan |
| `structures` | Room & structures | Setting up the room, or the venue is outdoors |
| `signage_extras` | Signs, keepsakes & moments | An entrance is on the plan |
| `venue_access` | Venue, access & comfort | Setting up the room, or a guest has access needs |

Offer `chuppah` and `mandap` to everyone in the ceremony list. Do not guess a couple's religion
or culture from guest names or other data.

## 2D icons on desktop and mobile

- Icons use a 48 × 48 grid and `currentColor`. Set the colour with CSS. The brand primary is
  `#0F5F5A` (`wedding-primary`).
- Recommended sizes: 48px on desktop menus, 32px on toolbars, 24px on phones.
- Elements with class `detail` are fine detail. Hide them below 32px. Standalone SVG files do
  this themselves; for the sprite or inline SVG, add your own CSS rule.
- Keep touch targets at 44px or larger, even when the icon is 24px.
- A standalone file loaded through `<img>` renders black. Use inline SVG or the sprite when you
  need the brand colour.
- Table icons include chair dots for menus. Do not place them over canvas tables, which already
  draw their own chairs.

## 3D recipes

Units are metres, y is up, and the origin is the centre of the footprint.

```text
["box",  material, [x,y,z], [width,height,depth], [rx,ry,rz]?]
["cyl",  material, [x,y,z], [bottomRadius,height,topRadius], [rx,ry,rz]?]
["sph",  material, [x,y,z], [radius,scaleX,scaleY,scaleZ]]
["ring", material, [x,y,z], [radius,tubeRadius,arcDegrees], [rx,ry,rz]?]
["rod",  material, [fromX,fromY,fromZ], [toX,toY,toZ], radius]
```

`preview/model-loader.js` builds these and shares geometry between parts. It creates one mesh per
part and some flower pieces have over 40 parts, so merge or instance meshes if a plan holds many
copies. Check the frame rate on a phone.

To fit the existing renderer (`weddingSeating3DRenderer.ts`):

- Its scale is about 1.6 units per metre: its round table has radius 1.45 against 0.9 m here.
  Scale each group by 1.6.
- It already draws tables, chairs and guests. Use the table recipes only if you are replacing
  those meshes.
- It only draws dance floors from the floor features. Other items need adding to
  `weddingSeating3DProjectionState.ts` and the renderer.

## What the current canvas will not accept

Checked in the WED-429 worktree at `8abb9548`. Adding a `new` item needs more than a menu entry.

- `src/server/wedding_seating_projection_routes.rs` accepts only the 12 existing area kinds and
  5 table shapes. Anything else fails validation.
- The same check allows at most **8 floor features** per plan, each 8 to 60 percent of the canvas
  in width and height. A real plan with lights, signs and flowers will exceed this, and small
  items such as a microphone would be drawn far too large.
- The client repeats the kind list in `weddingSeatingCanvasLayoutState.ts` and
  `weddingSeatingOptimizationState.ts`. The add menus are in `SeatingCanvasWorkspace.tsx`.

Suggested approach: keep the current kinds for large areas, and add a separate optional list of
small decor items (`itemId`, position, optional `tableId`) with its own higher limit. That keeps
saved plans readable, in line with the AFP rule that new fields are optional. New cocktail,
barrel and kids tables should stay decor until someone decides they seat guests.

## Coverage of the requested list

Merged into one item, with the other names kept as aliases:

- hanging amaranthus → `hanging_installation`
- suspended orbs and floating hoops → `floating_hoops`
- gazebo and pergola → `arbour`
- trestle → `table_banquet`
- lapel and podium microphones → `microphone`, `lectern`
- personal flowers (bouquet styles, boutonnière, corsage, flower crown, pomander) →
  `flower_prep`, because they are worn or carried and are not placed on a floor plan

Added beyond the request for Australian weddings: signing table, ice tub or esky, BBQ or spit,
coffee cart, marquee, market umbrella, patio heater, fan, generator, power point, lawn games,
wishing well, and access and safety markers.
