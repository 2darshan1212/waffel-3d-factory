# MANGO'S QR Ordering — upgraded 3D Dessert Studio

This is the upgraded static project based on the source ZIP supplied in ChatGPT.

## Run locally
Because the app uses ES modules and a GLB model, serve it over HTTP rather than opening `index.html` directly.

Python:
```bash
python -m http.server 8000
```
Then open http://localhost:8000/mangos-qr-order-main/ (or serve from this directory).

## Deploy to GitHub Pages
1. Extract this project.
2. Copy the contents of `mangos-qr-order-main/` into the root of your GitHub repository.
3. Commit and push to the branch configured for GitHub Pages.
4. Keep `ice-cream-sundae-50k.glb`, `photos/`, `logo/`, `manifest.webmanifest`, and `index.html` together.

## What changed
- Replaced the oversized rotating wood tabletop with a warm, neutral dessert-studio floor and stationary display plinth.
- Increased the 3D stage size and improved mobile/desktop framing.
- Improved studio lighting, plate finish, stage depth, and interaction hints.
- Preserved the existing menu, cart, order, owner settings, pricing, and original GLB model.

## Notes
- The 3D renderer loads Three.js from jsDelivr, so the first load requires an internet connection.
- The sundae is generated procedurally with Three.js; it does not require a downloaded GLB model.
- This is a front-end static demo. Existing localStorage-based order/cart data is browser-local; it is not a shared production backend.


## Advanced 3D Dessert Studio update
- Ingredient-specific garnish geometry for fruit, cookie/brownie chunks, nuts and colourful sprinkles.
- Glossy poured-sauce ribbons and a small edge drip on waffle builds.
- In-stage 360-degree auto-rotation toggle, animated "Serve it" presentation, and camera reset.
- Mouse-wheel zoom and two-finger pinch zoom on touch devices.
- Existing drag rotation and tap-to-remove-scoop behavior retained.
- Improved scoop material response for a softer, creamier finish.

### Visual realism note
The scene combines the project's existing 3D assets with procedural Three.js geometry and materials. It is an enhanced real-time 3D customization experience, not a scan-based photorealistic food simulator. For the next fidelity level, commission or source optimized, licensed GLB models for individual waffle varieties, scoop flavours, toppings and sauce meshes, with matching PBR texture sets.


## Fully procedural sundae builder
- Replaced the downloaded sundae GLB dependency with a custom Three.js sundae assembly.
- Procedural transparent dessert glass, foot, rim, internal filling, crunchy bottom layer and sauce bands.
- Up to three selectable ice-cream flavours are placed as individual scoops in the cup.
- Sauce colour and topping choices visibly affect the sundae.
- Expanded garnish choices: fresh strawberry, mango cubes, blueberry, marshmallows, caramel pearls and pecan praline.
- Scoops can be tapped in the 3D scene to remove them; price and cart customisation data remain connected to the same builder state.


## Two versions kept here

- `index.html` — the build currently in this repository, the ChatGPT version described above.
- `index-chatgpt-version.html` — an exact copy of that same file, added on 20 December 2026 so it survives whichever version is chosen later. Its bytes are identical to the `index.html` above at the time of copying.
