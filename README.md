# MANGO'S QR Ordering — upgraded 3D Dessert Studio

This is the upgraded static project based on the source ZIP supplied in ChatGPT.

## Run locally
Because the app uses ES modules, serve it over HTTP rather than opening `index.html` directly.

Python:
```bash
python -m http.server 8000
```
Then open http://localhost:8000/mangos-qr-order-main/ (or serve from this directory).

## Deploy to GitHub Pages
1. Extract this project.
2. Copy the contents of `mangos-qr-order-main/` into the root of your GitHub repository.
3. Commit and push to the branch configured for GitHub Pages.
4. Keep `index.html`, `studio.css`, `studio.js`, `studio-food.js`, `studio-fruit.js`, `studio-waffle.js`, `studio-popular.js`, `studio-models.js`, `studio-burger.js`, `studio-sundae.js`, `studio-prep.js`, `studio-sandwich.js`, `studio-fries.js`, `studio-shake.js`, `studio-kulfi.js`, `studio-textures.js`, `studio-engine.js`, `thumbs/`, `photos/`, `fonts/`, `logo/` and `manifest.webmanifest` together.

## Warm studio redesign (25 Dec 2026)

This section replaces the older layout notes below where they differ (navy phone layout, row of cards, sauce card button, total on every step, saved builds on Review).

- Cream, chocolate and mango look on every screen. The studio looks the same in the light and dark theme; the other screens follow the theme.
- There is no Back / Next bar. The step bar is the way through; the next step has a mango ring.
- Every step shows its choices on one 3D carousel, on phones and wide screens (`b3carHTML` and the `b3car…` functions in `studio.js`, "the ingredient carousel" in `studio.css`). Swipe, drag, use the arrow keys, or tap a side card. The carousel has a first and a last card and stops at both; every choice is on it once.
  - Shape, flavour, portion, layers and sauce are "pick" carousels: the card that comes to rest in front is chosen. "No sauce" is a card of its own.
  - Scoops, toppings, add-ons, kitchen notes and popular builds are "tap" carousels: swiping only looks, and a tap on the front card adds or removes it. Popular builds work this way because they replace the whole dessert.
  - Spacing, spring and flick strength are in `B3_CAR`. A new item in the data appears on its carousel without extra work.
- The app opens in the 3D studio, so three.js (about 700 KB) loads straight away. To open on the QR welcome page again, set `START_VIEW` to `"scan"` in `index.html`.
- Header: menu drawer, logo, wishlist and cart. The wishlist is the list of builds saved on the device. Settings and the counter QR are in the drawer; a long press on the logo still opens the counter screen.
- The stage gets about 55% of a normal phone screen. Rows are sized from the screen height at the top of "THE STUDIO SCREEN" in `studio.css`.
- The total, with GST, is shown only on the Review step, next to Add to Cart, at the top of that step.
- `b3fitStage` in `studio-engine.js` frames the dish and `b3homeRx` sets each dish's camera angle. The table is `b3floorMesh`, the plate `b3plateMat` in `studio-waffle.js`.
- `fonts/` is new and must be uploaded with the other files: Anek Latin and Aleo, both under the SIL Open Font License.
- Pictures in `thumbs/` are now cropped to the food, and the waffles, burgers and sandwiches are shown without a plate.

## Everything on the card (26 Dec 2026)

This section replaces the older notes below where they differ: the row of picked badges and the white panel over the 3D stage are gone.

- An ingredient is managed on its own card and nowhere else: picture, name, price and gold tick.
- What can be added more than once (scoops, toppings on a waffle) also gets less / how many / more once it is chosen (`b3amtHTML` in `studio.js`). Less at one takes it off. Everything else is there or not: a tap adds it, a second tap takes it off, and there is no amount on the card (`b3hasAmount`).
- On a card with an amount, a tap when it is already chosen only brings it to the front, so a tap beside the buttons cannot clear it.
- `B3_AMOUNT` says how many there can be, and only allows what the 3D dish can show: three scoops in all, three portions of a topping on a waffle. At the most, + is dimmed.
- Dish, shape, flavour, sauce and the like are one choice, so their cards have the tick without an amount.
- Tapping a scoop or topping in 3D picks it up, to drag it, and brings its card to the front. The card then also has "Swap" (another flavour for that scoop) and "Put back" (after it was moved): `b3paintHeld`.
- Tabs and pouring styles share the line of the heading (`#b3opts`), which leaves the cards more room.
- Cards are dark chocolate with a warm light behind the food; gold marks what is chosen. All of it is under "the choices" in `studio.css`.

## The two rings (26 Dec 2026)

This section replaces the older notes below where they differ: the dish picker and the choices no longer stand in flat rows or a grid.

- The dishes at the top and the choices at the bottom stand on the same 3D ring: `b3ringHTML` and the `b3ring...` functions in `studio.js`, "the ring" in `studio.css`. No library is used. The cards are the same `b3card` buttons as before, made from the same data.
- The ring does not loop. It is cut open at the back, opposite the first item (`b3ringOrder`), so there is something on both sides of the start and one turn passes every item once. Layers, portions and glass sizes keep their order from first to last.
- A tap chooses a card and brings it to the front. On "pick" rings (dish, shape, flavour, bread, sauce and the like) swiping chooses too: what comes to rest in front is it. On "tap" rings (scoops, toppings, add-ons, popular builds) swiping only looks.
- Changing the dish clears the table, so that ring waits a moment after it stops (`hold`). Undo brings the last build back.
- Swipe, drag, mouse wheel and the arrow keys all turn it. Spacing, spring and flick are in `B3_RING`.
- Kitchen notes stay as plain buttons: they have no pictures.

## A calmer studio (26 Dec 2026)

This section replaces the older notes below where they differ: the 3D carousel, the mango ring on the next step, the "Live 3D" label and the total at the top of Review are gone. Every dish, step, choice and price is as it was.

- **One card for everything.** Every choice is made by `b3card` in `studio.js`. `B3_ON` says whether a choice is in the build. A new item in the data still appears by itself.
- **Next** beside the heading leads to the next step; the steps can still be tapped directly. A step carries the number of things picked there, or a tick for a single choice.
- Dessert toppings are in three tabs, from `TOPPING_GROUPS`; `short` is the name on the tab.
- **Controls appear when they can do something:** undo and redo after the first change, pouring styles once there is a sauce, the three camera dots after 3D View.
- **Review:** the list scrolls, the total and Add to Cart stay at the bottom. Subtotal and GST are under "Price details".
- Anything without a shop price says "Price at counter" (`B3_ASK`). A star on a card means Popular.

## One room behind the whole studio (26 Dec 2026)

This section replaces the older notes below where they differ.

- The dark table under the dish now runs on behind the dish picker, the steps and the ingredient cards. The backdrop belongs to `#v-build` in `studio.css`, not to the 3D stage. The stage has no background: the edges of its canvas fade out (`--melt`) into the backdrop. `--table` is the colour of the 3D table where the canvas ends; change it if the floor in `b3floorMesh` or its lights change.
- The header has one set of rules, in `index.html` and the dark theme part of `studio.css`. The studio does not style it, so it matches the menu in the light and the dark theme. The rest of the studio looks the same in both.

## Fruit, sandwich order, Reset and Popular (26 Dec 2026)

- New files, both in `index.html`: `studio-fruit.js` and `studio-popular.js`. Upload them with every other `studio*.js` file, `studio.css`, `index.html` and the changed pictures in `thumbs/`.
- Strawberries and blueberries are modelled in `studio-fruit.js`: seeds, leafy crown, cut faces and slices; blueberries with a crown dent and bloom. The same fruit is used on the waffle, between its layers, on the other desserts and in the pictures on the cards.
- A sandwich is built in this order: bottom slice, sauce spread with a knife, vegetables one by one, cheese, paneer and other fillings, sauce over the filling, top slice. When something is added or removed low down, everything above it is lifted as one pile and put back. The order is in `b3swPlan` and the thickness of each filling in `B3_SW_H`, both in `studio-sandwich.js`.
- **Reset** (3D preview) takes the dish back to its start: the chosen flavour stays, with a waffle's shape, a sundae's cup and a sandwich's bread; everything added goes, and glasses, cups and baskets are empty again. It asks first on the Review step, or when three or more things have been chosen. Undo brings the build back. The R key only straightens the camera.
- **Popular** is a tab on the first step of every dish. The ready-made builds are `B3_COMBOS` in `studio-popular.js`, and the badges on single choices are `B3_POPULAR` in the same file. Both only name things the studio already offers, and prices come from the same place as every other build. A new build needs a picture named `thumbs/combo-<name>.webp`.

## Sandwich, fries, shake and kulfi made in front of the customer (26 Dec 2026)

- New files, all of which must be uploaded together with the changed pictures in `thumbs/`: `studio-prep.js`, `studio-sandwich.js`, `studio-fries.js`, `studio-shake.js`, `studio-kulfi.js`. The four dish files are not in `index.html`; the studio fetches each one when it is needed.
- Every dish has its own way of being made. Sandwich: slice, spread, fillings, top slice, then the grill plate if "Grilled" is chosen. Fries: empty basket, fries drop and settle, seasoning, sauce, toppings. Shake: empty glass, the shake pours in and rises, then cream, sauce, cherry and straw. Kulfi: out of the mould on a stick, cut into rounds, or in a clay matka.
- A dish file describes its pieces and how each one arrives (`B3_DISH.<dish>.plan()`). `studio-prep.js` compares that list with what is on the table and plays only the difference, so every change shows at once.
- The sundae cups are filled higher, and the tall glass has six layers.
- New choices: bread (sandwich), seasoning (fries), glass size (shake) and way of serving (kulfi). They are listed in `B3_SERVES` and `b3sizesFor` in `studio.js`.
- No price was made up. New choices show "Shop sets price" until the shop enters one. Mango, Chocolate and Kesar kulfi are not on the price board: they can be viewed, but not ordered until they have a price.

## Waffle and sundae engine (26 Dec 2026)

This section replaces the older notes below where they differ.

- `studio-sundae.js` is new and must be uploaded with the other files, together with the changed pictures in `thumbs/`. It holds everything about the sundae; `studio-waffle.js` holds everything about the waffle. The two have their own models, assembly and movement.
- The waffle starts as a ready, plain waffle on its plate. The sundae starts as an empty cup. The spread or the filling goes in when a flavour is tapped, or when anything else is added.
- A new visit, or a switch to waffle or sundae, starts clean on the Base step. Undo brings the last build back. Reloading the page during a visit keeps the build.
- Waffle shapes are in `B3_SHAPES`: Classic, Belgian, Round, Heart and Chocolate batter. To stop offering one, take its entry out.
- Sundae cups are in `B3_CUPS`: Tall glass, Sundae bowl and MANGO'S cup. They are free. Each cup lists its outline, fill height and the places where scoops sit.
- Entering Review, or pressing Serve, shows the finished dessert: a low sweep for the waffle, a full turn for the sundae (`b3present` in `studio-engine.js`). Touching the stage stops it.

## Burger and ice cream realism (26 Dec 2026)

- `studio-burger.js` is new and must be uploaded with the other files, together with the changed pictures in `thumbs/`.
- Everything is generated in code. There are no downloaded models, so there are no model licences to keep track of. Movement uses the studio's own render loop, not an animation library.
- The burger is a stack of separate pieces, one per ingredient (`b3burgerPart`). `B3_STACK` is the order from bottom to top and `B3_STACK_H` the height of each piece. A new ingredient needs an entry in both and a `case` in `b3burgerPart`.
- Adding or removing something changes only that piece: the stack opens, the piece slides in or out, and the layers close (`b3stkSync`, `b3stkUpdate`). Cheese melts over the patty, and sauce spreads and runs over the edge. Distances and springs are in `B3_STK`.
- The burger comes apart and closes again when it is opened, when Serve is pressed, and when the burger is tapped (`b3stkExplode`).
- `b3surface` in `studio-textures.js` gives bread, patty, leaf, cheese and ice cream their fine texture. Flavour colours are in `B3_FLAV` in `studio-food.js`.
- Scoops fall and settle, sauce pours in a thread, small toppings rain down one by one, cream winds up, wafers slide in, and removed pieces lift away. Phones set to "reduce motion" get the finished result at once.
- Animations run on real time, so a slow device shows fewer frames, never slow motion. `b3draw` in `studio-engine.js` lowers the sharpness a little while things move on a device that cannot keep up, and draws the resting picture in full.
- `b3lite` recognises a computer without a working graphics driver. It gets lighter models, and the automatic turning starts paused.

## What changed
- Replaced the oversized rotating wood tabletop with a plain studio floor that fades into the backdrop.
- Increased the 3D stage size and improved mobile/desktop framing.
- Improved studio lighting, plate finish, stage depth, and interaction hints.
- Preserved the existing menu, cart, order, owner settings, pricing, and original GLB model.

## Notes
- Three.js is loaded from jsDelivr when somebody first opens the 3D studio, so that first opening needs an internet connection.
- The sundae is generated procedurally with Three.js; it does not require a downloaded GLB model.
- This is a front-end static demo. Existing localStorage-based order/cart data is browser-local; it is not a shared production backend.


## Advanced 3D Dessert Studio update
- Ingredient-specific garnish geometry for fruit, cookie/brownie chunks, nuts and colourful sprinkles.
- Glossy poured-sauce ribbons and a small edge drip on waffle builds.
- In-stage 360-degree auto-rotation toggle, animated "Serve it" presentation, and a reset button.
- Mouse-wheel zoom and two-finger pinch zoom on touch devices.
- Drag to rotate.
- Improved scoop material response for a softer, creamier finish.

### Visual realism note
The scene combines the project's existing 3D assets with procedural Three.js geometry and materials. It is an enhanced real-time 3D customization experience, not a scan-based photorealistic food simulator. For the next fidelity level, commission or source optimized, licensed GLB models for individual waffle varieties, scoop flavours, toppings and sauce meshes, with matching PBR texture sets.


## Fully procedural sundae builder
- Replaced the downloaded sundae GLB dependency with a custom Three.js sundae assembly.
- Procedural transparent dessert glass, foot, rim, internal filling, crunchy bottom layer and sauce bands.
- Up to three selectable ice-cream flavours are placed as individual scoops in the cup.
- Sauce colour and topping choices visibly affect the sundae.
- Expanded garnish choices: fresh strawberry, mango cubes, blueberry, marshmallows, caramel pearls and pecan praline.
- Tapping a scoop in the 3D scene selects it, with a Remove button; price and cart customisation data remain connected to the same builder state.


## Two versions kept here

- `index.html` — the build currently in this repository, the ChatGPT version described above.
- `index-chatgpt-version.html` — an exact copy of that same file, added on 20 December 2026 so it survives whichever version is chosen later. Its bytes are identical to the `index.html` above at the time of copying.

## Realism and customisation pass

- Every studio item (waffle, sundae, burger, sandwich, fries, shake, kulfi, scoop) has a reworked model. Burgers and sandwiches are built from real layers, and each sauce, topping, extra, size and preference changes the model.
- Food stays level: dragging up or down moves the camera instead of tipping the plate.
- The scene only redraws when something changes, static parts are merged into fewer draw calls, and sharpness adapts to slower phones.
- Menu items that have a 3D model show "Customise it in 3D" in their item sheet, and the chosen preference carries over.
- Burgers and sandwiches offer the savoury dips list (`FRIES_SAUCES` in `studio.js`) instead of dessert sauces.
- An empty cup or cone cannot be added to the cart.
- Chocolate shakes, cold coffee, ice cream shakes, juices, boba, kunafa and the menu sundaes have no 3D model yet and use the normal item sheet.

## Second realism stage

- `studio-food.js` is new and must be uploaded with the other files. It holds the waffle, scoops, sauces, toppings and sundae, and describes the finished surface that everything rests on.
- The waffle is one continuous surface with deep pockets, browned ridges and rough edges. Each ice cream flavour has its own colours, texture and pieces.
- Sauce has four free pouring styles (Classic, Zigzag, Swirl, Lattice) and an edge-drip switch, set by `B3_POURS`. It is drawn on as it pours.
- Tap a scoop or topping to select it. On a waffle, drag it to a new place; in a cup, cone or sundae glass, drop a scoop on another to swap them. "Put back" and undo both work. Positions, pouring style and drips are saved, shared and undone with the rest of the build.
- The large MANGO'S lettering behind the dessert is gone.
- Phones held sideways show the dish beside the choices.
- `ice-cream-sundae-50k.glb` is not loaded by the app.

## Phone layout

- Below 900px wide the studio has its own navy layout, in both themes: header, dish picker, 3D stage, step bar, one ingredient carousel, total panel, tabs. The stage takes all the height the other rows leave. Wider screens keep the earlier layout.
- The carousel is the normal step content (`b3step…HTML()` in `studio.js`) laid out in one row, so a new flavour, sauce or topping in the data appears in it without extra work.
- On phones the chosen sauce card has a button that steps through the pouring styles; the drip switch is the last card of the Sauce step.
- `thumbs/` is new and must be uploaded with the other files. The pictures were rendered from the studio's own 3D models.
- Picture names follow the item name: `scoop-black-currant.webp`, `sauce-caramel.webp`, `top-cherry.webp`, `extra-dry-fruits.webp`, `base-waffle-hazelnut-waffle.webp` (240 x 240, clear background). An item without a picture shows its colour chip instead.
- The total, the total with GST and Add to cart are visible on every step. "Unpriced" counts the picks whose price the shop has not set. Prices still come from the menu data and the owner's settings.
- All phone styles are in the "PHONE LAYOUT" part of `studio.css`. The stage colours for phones and wide screens are `B3_LOOK` in `studio-engine.js`.

## Modular waffle builder

- `studio-waffle.js` is new and must be uploaded with the other files, together with the new pictures in `thumbs/` (`shape-…`, `layers-…`, `combo-…`, `top-oreo-pieces`, `top-chocolate-chunks`).
- A waffle is put together from separate parts: shape (`B3_SHAPES`), 1 to 3 layers, filling, scoops, sauce and toppings. There is no model per recipe. `B3_W` describes the waffle on the plate, and everything that lies on it reads its height and outline from there.
- To add a shape, add one entry to `B3_SHAPES`: the outline (`D`), size, pocket pitch and thickness.
- All choices live in the one build state `B` in `studio.js`. The new fields are `shape`, `layers` and `qty` (portions of a topping, 1 to 3). Undo, saved builds, share links, the cart and the kitchen ticket all carry them. Older links and saved builds open as one classic waffle.
- Popular combinations are the lists `B3_COMBOS` in `studio-popular.js`, one for each dish. They are ordinary builds, so customers can change anything after picking one. Their price is worked out from the same prices as every other build.
- Shapes other than Classic, extra layers, sauces and toppings are not on the printed boards, so they show "Shop sets price" until you set one.
- Prices typed into the owner screen stay on that device. To give every customer the same price, fill in `SHOP_PRICE_LIST` in `studio.js`, for example `layer:{ "2 layers":40, "3 layers":70 }` with your own amounts.
- Strawberries, mango cubes, blueberries, Oreo pieces and chocolate chunks are offered by default. The switch in the owner screen also works per device; to stop offering one everywhere, take it out of `EXTRA_OFFERED` in `studio.js`.
