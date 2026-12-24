/* ============================================================
   MANGO'S · 3D DESSERT STUDIO
   Interactive customiser: guided steps, procedural Three.js
   dessert builder, undo/redo, saved builds, sharing & photos.
   Loaded as a classic script after the app script, so it shares
   the app's global helpers (store, money, esc, toast, show...).
   ============================================================ */

/* Every price here comes off the boards: the base waffles/sundaes, and the per-scoop prices
   from the "Scoops (per scoop)" and Kulfi groups. Extras use the shop's own price list. */
const SCOOPS = [
  ["Malai Kulfi",39,"#f3e3c2"], ["Pista Kulfi",39,"#cfe3a4"],
  ["Vanilla",49,"#f7e9c8"], ["Strawberry",49,"#f294a6"], ["Mango",59,"#f6ab2e"],
  ["Chocolate",59,"#5a2f1c"], ["Butterscotch",59,"#dc9a4c"], ["Black Currant",59,"#5e3f7c"],
  ["Pistachio",59,"#a9cf7f"], ["Fig n Honey",69,"#be8a42"], ["Kesar Pista",69,"#e4c468"]
];
const SCOOP_FLAVORS = SCOOPS.slice(2);
const BUILD_BASES = {
  waffle: ["Cream Waffle","Hazelnut Waffle","Biscoff Waffle","Nutella Waffle","Pistachio Waffle"],
  sundae: ["Cream Waffle Sundae","Oreo Waffle Sundae","Caramel Waffle Sundae","Hazelnut Waffle Sundae","Biscoff Waffle Sundae","Nutella Waffle Sundae"],
  burger: ["Veg Burger","Veg Cheese Burger"],
  sandwich: ["Corn Cheese","Veg Cheese"],
  fries: ["Classic French Fries","Peri Peri French Fries","Peri Peri Cheese Fries","Chilli Cheese Fries"],
  shake: ["Banana","Very Berry Strawberry","Banana Chocolate","Chickoo","Apple","Mango","Avocado","Peanut Banana","Natural Protein","Tender Coconut","Custard Apple","Dry Fruits Shake","Mango Avocado","Vanilla Shake","Butterscotch Shake"],
  kulfi: ["Malai Kulfi","Pista Kulfi"],
  scoop: ["Cup","Cone"]
};
const B3_KINDS = {
  waffle:  { label:"Waffle",   title:"Build your own waffle",   sub:"Choose a base, pile on up to 3 scoops, then finish with sauce & toppings.", noun:"waffle",   save:"Waffle" },
  sundae:  { label:"Sundae",   title:"Build your own sundae",   sub:"Layer a glass with up to 3 scoops, sauce and crunchy toppings.", noun:"sundae",   save:"Sundae" },
  burger:  { label:"Burger",   title:"Build your own burger",   sub:"Pick a patty, stack add-ons, then choose sauce, toppings & preferences.", noun:"burger",   save:"Burger" },
  sandwich:{ label:"Sandwich", title:"Build your own sandwich", sub:"Choose a filling, stack extras, then pick sauce, toppings & preferences.", noun:"sandwich", save:"Sandwich" },
  fries:   { label:"Fries",    title:"Build your own fries",    sub:"Pick your fries, load them up, then choose a dip, drizzle & toppings.", noun:"fries",    save:"Fries" },
  shake:   { label:"Shake",    title:"Build your own shake",    sub:"Choose a classic shake, blend in extras, then add a drizzle & toppings.", noun:"shake",    save:"Shake" },
  kulfi:   { label:"Kulfi",    title:"Build your own kulfi",    sub:"Malai or pista kulfi, coated, drizzled and topped your way.", noun:"kulfi",    save:"Kulfi" },
  scoop:   { label:"Scoops",   title:"Build your own scoops",   sub:"Serve one to three scoops in a cup or cone, with sauce & toppings.", noun:"scoops",   save:"Scoops" }
};
const B3_KIND_ORDER = ["waffle","sundae","burger","sandwich","fries","shake","kulfi","scoop"];
const B3_BASE_CAT = { waffle:"Waffles", sundae:"Waffles", burger:"Bites", sandwich:"Bites", fries:"Bites", shake:"Classic shakes", kulfi:"Kulfi & scoops", scoop:"Kulfi & scoops" };
const SAUCES = [["Chocolate",0x3f1d12],["White chocolate",0xf3e6cf],["Caramel",0xb5711f],["Strawberry",0xd23a5a]];
const FRIES_SAUCES = [["Cheese sauce",0xf0a41e],["Peri peri mayo",0xe0622a],["Tomato ketchup",0xb8201a],["Garlic mayo",0xf1e6cf]];
function b3saucesFor(kind){ return kind === "fries" ? FRIES_SAUCES : SAUCES; }
function b3sauceLabel(name){ if (!name) return ""; return /sauce|mayo|ketchup/i.test(name) ? name : name + " sauce"; }
const TOPPINGS = ["Sprinkles","Chocolate chips","Crushed nuts","Wafer roll","Brownie bits","Biscoff crumb","Cherry","Whipped cream","Honey drizzle","Choco sticks","Fresh strawberry","Mango cubes","Blueberry","Mini marshmallows","Caramel pearls","Pecan praline"];
const B3_KIND_TOPPINGS = {
  burger: ["Extra lettuce","Extra tomato","Extra onion","Extra pickles","Sweet corn","Coleslaw"],
  sandwich: ["Extra lettuce","Extra tomato","Extra onion","Cucumber","Pickles","Sweet corn"],
  fries: ["Cheese shreds","Jalapeños","Spring onion","Chilli flakes","Oregano","Sweet corn"]
};
function b3toppingsFor(kind){ return B3_KIND_TOPPINGS[kind] ? B3_KIND_TOPPINGS[kind].slice() : TOPPINGS.slice(); }
const B3_EXTRAS = {
  burger: ["Extra cheese","Extra patty","Hash brown","Jalapeños","Crispy onion"],
  sandwich: ["Extra cheese","Extra corn","Grilled paneer","Hash brown","Jalapeños"],
  fries: ["Extra cheese sauce","Crispy onion","Extra dip","Peri peri dust"],
  shake: ["Extra scoop","Dry fruits","Oreo crumble","Protein boost","Tender coconut bits"],
  kulfi: ["Chocolate shell","Pistachio crust","Crushed nut crust","Rabri drizzle","Kesar strands"]
};
const B3_EXTRA_COLORS = {
  "Extra cheese":"#f6c84c", "Extra patty":"#b06a35", "Hash brown":"#c8873a", "Crispy onion":"#c98a4b",
  "Extra corn":"#f2c53d", "Grilled paneer":"#f1e2c4", "Extra cheese sauce":"#f0a41e", "Extra dip":"#e8dcc2",
  "Peri peri dust":"#d9542b", "Extra scoop":"#f3e2c0", "Dry fruits":"#b98450", "Oreo crumble":"#3b2c25",
  "Protein boost":"#d9c49a", "Tender coconut bits":"#f3ecdc", "Chocolate shell":"#3a2014", "Pistachio crust":"#9bb65b",
  "Crushed nut crust":"#c99a5c", "Rabri drizzle":"#f3e6c8", "Kesar strands":"#e8a52c"
};
const SIZES = ["Half","Full"];
function b3hasSize(kind){ return kind === "waffle" || kind === "sundae"; }
function b3hasScoops(kind){ return kind === "waffle" || kind === "sundae" || kind === "scoop"; }
function b3scoopOk(kind, name){ return kind === "scoop" ? SCOOP_FLAVORS.some(x => x[0] === name) : !!b3findScoop(name); }
function b3scoopFlavors(kind){ return (kind || B.kind) === "scoop" ? SCOOP_FLAVORS : SCOOPS; }
function b3prefKey(kind){ return (kind === "burger" || kind === "sandwich" || kind === "fries") ? "bite" : kind === "shake" ? "drink" : null; }
function b3prefsFor(kind){ const k = b3prefKey(kind); return k && typeof FREE_PREF !== "undefined" && FREE_PREF[k] ? FREE_PREF[k].slice() : []; }
function b3serveFor(kind){ return kind === "kulfi" ? ["Stick","Matka"] : []; }
/* Toppings that are not on the printed boards. They stay out of the customiser
   until the shop switches them on in the owner screen. */
const EXTRA_TOPPINGS = ["Fresh strawberry","Mango cubes","Blueberry","Mini marshmallows","Caramel pearls","Pecan praline"];
const EXTRA_PK = "mg_extra_on";
function extrasOn(){ try{ return JSON.parse(localStorage.getItem(EXTRA_PK) || "{}") || {}; }catch(e){ return {}; } }
function extraOn(name){ return EXTRA_TOPPINGS.indexOf(name) < 0 ? true : !!extrasOn()[name]; }
function setExtraOn(name, val){ const o = extrasOn(); if (val) o[name] = true; else delete o[name]; localStorage.setItem(EXTRA_PK, JSON.stringify(o)); }
const SHOP_PK = "mg_shop_prices";
const B3_DRAFT_PK = "mg_build_draft_v2";
const B3_SAVED_PK = "mg_saved_builds_v2";
const B3_MAX_SAVED = 12;

function shopPrices(){ try{ return JSON.parse(localStorage.getItem(SHOP_PK) || "{}") || {}; }catch(e){ return {}; } }
function shopPrice(kind, name){ const p = shopPrices(); const v = p[kind] && p[kind][name]; return (typeof v === "number" && v >= 0) ? v : null; }
function setShopPrice(kind, name, val){ const p = shopPrices(); p[kind] = p[kind] || {}; if (val === null) delete p[kind][name]; else p[kind][name] = val; localStorage.setItem(SHOP_PK, JSON.stringify(p)); }

const B3_STEPS = [
  { id:"base",     label:"Base",     n:1, heading:"Choose your base",        hint:"Pick the foundation of your dessert." },
  { id:"scoops",   label:"Scoops",   n:2, heading:"Add your scoops",         hint:"Up to three scoops — mix flavours or double up." },
  { id:"sauce",    label:"Sauce",    n:3, heading:"Pick a sauce",             hint:"One glossy drizzle, or keep it plain." },
  { id:"toppings", label:"Toppings", n:4, heading:"Pile on the toppings",     hint:"Tap to add or remove. The 3D view updates instantly." },
  { id:"review",   label:"Review",   n:5, heading:"Review your creation",     hint:"Check every layer, then add it to your cart." }
];
const B3_STEPS_BY_KIND = {
  burger: [
    { id:"base",     label:"Base",     n:1, heading:"Choose your burger",   hint:"Both burgers are veg and built fresh to order." },
    { id:"build",    label:"Stack",    n:2, heading:"Stack it up",         hint:"Add-ons are layered into the 3D burger. They are not on the printed board, so the shop sets their price." },
    { id:"sauce",    label:"Sauce",    n:3, heading:"Pick a sauce",         hint:"One sauce, spread inside and drizzled over the filling — or keep it plain." },
    { id:"toppings", label:"Toppings", n:4, heading:"Add fresh toppings",   hint:"Tap to add or remove. Every layer shows up in the 3D view." },
    { id:"review",   label:"Review",   n:5, heading:"Review your burger",   hint:"Check every layer, then add it to your cart." }
  ],
  sandwich: [
    { id:"base",     label:"Base",     n:1, heading:"Choose your sandwich", hint:"Corn cheese or veg cheese — toasted to order." },
    { id:"build",    label:"Stack",    n:2, heading:"Stack it up",         hint:"Add-ons are layered into the 3D sandwich. They are not on the printed board, so the shop sets their price." },
    { id:"sauce",    label:"Sauce",    n:3, heading:"Pick a sauce",         hint:"One sauce, spread inside and drizzled over the filling — or keep it plain." },
    { id:"toppings", label:"Toppings", n:4, heading:"Add fresh toppings",   hint:"Tap to add or remove. Every layer shows up in the 3D view." },
    { id:"review",   label:"Review",   n:5, heading:"Review your sandwich", hint:"Check every layer, then add it to your cart." }
  ],
  fries: [
    { id:"base",     label:"Base",     n:1, heading:"Choose your fries",    hint:"Classic, peri peri, or loaded with cheese — all fried to order." },
    { id:"build",    label:"Load",     n:2, heading:"Load them up",         hint:"Add-ons are piled onto the 3D fries. They are not on the printed board, so the shop sets their price." },
    { id:"sauce",    label:"Dips",     n:3, heading:"Pick a dip or drizzle", hint:"Choose one dip or drizzle on top, or keep them plain." },
    { id:"toppings", label:"Toppings", n:4, heading:"Add finishing touches", hint:"Tap to add or remove. Every topping lands on the 3D fries." },
    { id:"review",   label:"Review",   n:5, heading:"Review your fries",    hint:"Check every topping, then add it to your cart." }
  ],
  shake: [
    { id:"base",     label:"Base",     n:1, heading:"Choose your shake",    hint:"Fifteen classic shakes, each blended thick and chilled." },
    { id:"build",    label:"Blend",    n:2, heading:"Blend in extras",      hint:"Extras are mixed or piled onto the 3D shake. They are not on the printed board, so the shop sets their price." },
    { id:"sauce",    label:"Drizzle",  n:3, heading:"Pick a drizzle",       hint:"One drizzle over the top and down the glass, or keep it plain." },
    { id:"toppings", label:"Toppings", n:4, heading:"Pile on the toppings", hint:"Tap to add or remove. The 3D shake updates instantly." },
    { id:"review",   label:"Review",   n:5, heading:"Review your shake",    hint:"Check every layer, then add it to your cart." }
  ],
  kulfi: [
    { id:"base",     label:"Base",     n:1, heading:"Choose your kulfi",    hint:"Malai or pista kulfi, served on a stick or in a clay matka." },
    { id:"build",    label:"Coating",  n:2, heading:"Coat it your way",     hint:"Coatings are not on the printed board, so the shop sets their price." },
    { id:"sauce",    label:"Drizzle",  n:3, heading:"Pick a drizzle",       hint:"One drizzle over the kulfi, or keep it plain." },
    { id:"toppings", label:"Toppings", n:4, heading:"Pile on the toppings", hint:"Tap to add or remove. The 3D kulfi updates instantly." },
    { id:"review",   label:"Review",   n:5, heading:"Review your kulfi",    hint:"Check every layer, then add it to your cart." }
  ],
  scoop: [
    { id:"base",     label:"Serve",    n:1, heading:"Choose how to serve",  hint:"A paper cup or a crisp waffle cone — the scoops are priced per scoop from the board." },
    { id:"scoops",   label:"Scoops",   n:2, heading:"Add your scoops",      hint:"Up to three scoops — mix flavours or double up." },
    { id:"sauce",    label:"Sauce",    n:3, heading:"Pick a sauce",         hint:"One glossy drizzle over the scoops, or keep them plain." },
    { id:"toppings", label:"Toppings", n:4, heading:"Pile on the toppings", hint:"Tap to add or remove. The 3D view updates instantly." },
    { id:"review",   label:"Review",   n:5, heading:"Review your scoops",   hint:"Check every scoop, then add it to your cart." }
  ]
};
function b3stepsFor(kind){
  const k = kind && BUILD_BASES[kind] ? kind : B.kind;
  return (k === "waffle" || k === "sundae") ? B3_STEPS : (B3_STEPS_BY_KIND[k] || B3_STEPS);
}
const B = { kind:"waffle", base:"", scoops:[], sauce:"", toppings:[], size:"Full", step:"base", serve:"", extras:[], prefs:[] };
let b3 = null, b3raf = 0;
let b3history = [], b3future = [], b3lastAction = null;

const TOPPING_GROUPS = [
  { label:"Fruit & fresh", items:["Fresh strawberry","Mango cubes","Blueberry","Cherry"] },
  { label:"Crunch & chocolate", items:["Chocolate chips","Crushed nuts","Pecan praline","Brownie bits","Biscoff crumb","Wafer roll","Choco sticks"] },
  { label:"Sweet & creamy", items:["Whipped cream","Mini marshmallows","Caramel pearls","Honey drizzle","Sprinkles"] }
];
const TOPPING_COLORS = {
  "Sprinkles":"#ff7f93", "Chocolate chips":"#4a2a1c", "Crushed nuts":"#d2ad74", "Wafer roll":"#c58a52",
  "Brownie bits":"#4c2e24", "Biscoff crumb":"#b97940", "Cherry":"#c9203b", "Whipped cream":"#fff6e8",
  "Honey drizzle":"#e9a324", "Choco sticks":"#3a2118", "Fresh strawberry":"#e63654", "Mango cubes":"#f6ad26",
  "Blueberry":"#3f4f8f", "Mini marshmallows":"#ffd9e2", "Caramel pearls":"#c17a27", "Pecan praline":"#b57a49",
  "Extra lettuce":"#6fae4b", "Extra tomato":"#e04a3a", "Extra onion":"#a85b96", "Extra pickles":"#7b8f3a",
  "Sweet corn":"#f2c53d", "Coleslaw":"#f2e6cf", "Cucumber":"#7fb069", "Pickles":"#7b8f3a",
  "Cheese shreds":"#f3c64a", "Jalapeños":"#4c8f3a", "Spring onion":"#6bb05a", "Chilli flakes":"#c0392b", "Oregano":"#5e7a3a"
};

/* ---------- small helpers ---------- */
function b3clamp(v, lo, hi){ return Math.max(lo, Math.min(hi, v)); }
function b3hex(n){ return "#" + Number(n).toString(16).padStart(6, "0"); }
function b3findScoop(name){ return SCOOPS.find(x => x[0] === name) || null; }
function b3baseItem(kind, base){
  /* a cup or cone carries no base charge: scoops are priced per scoop on the board */
  if (kind === "scoop") return (base === "Cup" || base === "Cone") ? { n: base, p: 0, cat: "Kulfi & scoops", cat3: true, v: true } : null;
  const cat = B3_BASE_CAT[kind];
  if (cat){ for (const k in ITEMS) if (ITEMS[k].n === base && ITEMS[k].cat === cat) return ITEMS[k]; }
  return itemByName(base);
}
function b3shakeColor(name){
  const n = String(name || "");
  if (/^Banana Chocolate$/i.test(n)) return "#b9835a";
  if (/Strawberry/i.test(n)) return "#f08fa3";
  if (/Peanut Banana/i.test(n)) return "#d9b27c";
  if (/Banana/i.test(n)) return "#f4dfa0";
  if (/Chickoo/i.test(n)) return "#b98a62";
  if (/Apple/i.test(n)) return "#d7e3a8";
  if (/Mango Avocado/i.test(n)) return "#cdd36a";
  if (/Mango/i.test(n)) return "#f7b52e";
  if (/Avocado/i.test(n)) return "#b7cf86";
  if (/Tender Coconut/i.test(n)) return "#f7f1e4";
  if (/Custard Apple/i.test(n)) return "#ece2c4";
  if (/Dry Fruits/i.test(n)) return "#c69c6d";
  if (/Natural Protein/i.test(n)) return "#e2cda4";
  if (/Vanilla/i.test(n)) return "#f7ecd2";
  if (/Butterscotch/i.test(n)) return "#dfa352";
  return "#f1d9ae";
}
function b3baseColor(name, kind){
  const n = String(name || "");
  if (kind === "burger") return /Cheese/i.test(n) ? "#e9a23b" : "#c58a4e";
  if (kind === "sandwich") return /Corn/i.test(n) ? "#f2cf5e" : "#d9b06c";
  if (kind === "fries") return /Chilli/i.test(n) ? "#d6472b" : /Cheese/i.test(n) ? "#e8a33a" : /Peri Peri/i.test(n) ? "#d96a2e" : "#f2c14b";
  if (kind === "kulfi") return /Pista/i.test(n) ? "#bfd88e" : "#f3e4c3";
  if (kind === "shake") return b3shakeColor(n);
  if (kind === "scoop") return n === "Cone" ? "#d9a25a" : "#f3e6d2";
  if (/Oreo/i.test(n)) return "#5a463d";
  if (/Caramel/i.test(n)) return "#d79a49";
  if (/Hazelnut/i.test(n)) return "#c58e5b";
  if (/Biscoff/i.test(n)) return "#b9763d";
  if (/Nutella/i.test(n)) return "#8f5b3d";
  if (/Pistachio/i.test(n)) return "#b8bd7d";
  return "#f1cf95";
}
function b3baseShort(name){
  return String(name || "").replace(" Waffle Sundae","").replace(" Waffle","").replace(" Sundae","");
}
function b3baseSub(kind, name){
  if (name === undefined){ name = kind; kind = ""; }
  const n = String(name || "");
  if (!kind || kind === "waffle" || kind === "sundae") return /Sundae/i.test(n) ? "Waffle sundae" : "Waffle";
  if (kind === "burger") return /Cheese/i.test(n) ? "Veg patty & cheese" : "Veg patty";
  if (kind === "sandwich") return /Corn/i.test(n) ? "Corn & cheese toastie" : "Veg & cheese toastie";
  if (kind === "fries") return /Chilli/i.test(n) ? "Chilli & cheese" : /Peri Peri Cheese/i.test(n) ? "Peri peri & cheese" : /Peri Peri/i.test(n) ? "Peri peri spiced" : "Classic salted";
  if (kind === "shake") return "Thick classic shake";
  if (kind === "kulfi") return /Pista/i.test(n) ? "Pista kulfi" : "Malai kulfi";
  if (kind === "scoop") return n === "Cone" ? "Crisp waffle cone" : "Paper cup";
  return "";
}
function b3basePriceLabel(it){ return it ? money0(it.p) : "Included"; }
function b3isSundaeBase(name){ return /Sundae/i.test(name || ""); }

function itemByName(n){
  for (const k in ITEMS) if (ITEMS[k].n === n) return ITEMS[k];
  return null;
}

/* ---------- pricing ---------- */
function buildPrice(){
  const it = b3baseItem(B.kind, B.base);
  let t = it ? it.p : 0;
  B.scoops.forEach(s => { const f = b3findScoop(s); if (f) t += f[1]; });
  if (B.sauce){ const v = shopPrice("sauce", B.sauce); if (v !== null) t += v; }
  B.extras.forEach(n => { const v = shopPrice("extra", n); if (v !== null) t += v; });
  B.toppings.forEach(n => { const v = shopPrice("topping", n); if (v !== null) t += v; });
  if (b3hasSize(B.kind) && B.size !== "Full"){ const v = shopPrice("size", B.size); if (v !== null) t += v; }
  return t;
}
function buildUnpriced(){
  const out = [];
  if (B.sauce && shopPrice("sauce", B.sauce) === null) out.push("sauce");
  const ex = B.extras.filter(n => shopPrice("extra", n) === null);
  if (ex.length) out.push(ex.length === 1 ? "add-on" : ex.length + " add-ons");
  const t = B.toppings.filter(n => shopPrice("topping", n) === null);
  if (t.length) out.push(t.length === 1 ? "topping" : t.length + " toppings");
  if (b3hasSize(B.kind) && B.size !== "Full" && shopPrice("size", B.size) === null) out.push(B.size.toLowerCase() + " size");
  return out;
}
function buildBreakdown(){
  const baseIt = b3baseItem(B.kind, B.base);
  const basePrice = baseIt ? baseIt.p : 0;
  const counts = {};
  B.scoops.forEach(n => { counts[n] = (counts[n] || 0) + 1; });
  const scoopLines = Object.keys(counts).map(n => {
    const f = b3findScoop(n) || [n, 0];
    return { name:n, count:counts[n], unit:f[1], price:f[1] * counts[n] };
  });
  const saucePrice = B.sauce ? shopPrice("sauce", B.sauce) : null;
  const hasSize = b3hasSize(B.kind);
  const sizePrice = hasSize && B.size !== "Full" ? shopPrice("size", B.size) : null;
  const extras = B.extras.map(n => { const p = shopPrice("extra", n); return { name:n, price:p, pending:p === null }; });
  const toppings = B.toppings.map(n => { const p = shopPrice("topping", n); return { name:n, price:p, pending:p === null }; });
  const pending = [];
  if (B.sauce && saucePrice === null) pending.push(b3sauceLabel(B.sauce));
  extras.forEach(t => { if (t.pending) pending.push(t.name); });
  toppings.forEach(t => { if (t.pending) pending.push(t.name); });
  if (hasSize && B.size !== "Full" && sizePrice === null) pending.push(B.size + " portion");
  return {
    base:{ name:B.base, sub:b3baseSub(B.kind, B.base), price:basePrice },
    scoops:scoopLines, scoopTotal:scoopLines.reduce((s, x) => s + x.price, 0),
    extras:extras, extrasTotal:extras.reduce((s, x) => s + (x.price || 0), 0),
    sauce: B.sauce ? { name:B.sauce, price:saucePrice, pending:saucePrice === null } : null,
    toppings:toppings, toppingsTotal:toppings.reduce((s, x) => s + (x.price || 0), 0),
    size:{ name:B.size, price:sizePrice, pending:hasSize && B.size !== "Full" && sizePrice === null },
    serve:B.serve || "", prefs:B.prefs.slice(), hasSize:hasSize,
    extrasTotalAll: (B.sauce && saucePrice !== null ? saucePrice : 0) + toppings.reduce((s, x) => s + (x.price || 0), 0) + (hasSize && B.size !== "Full" && sizePrice !== null ? sizePrice : 0),
    unpricedTotal: extras.reduce((s, x) => s + (x.price || 0), 0) + (B.sauce && saucePrice !== null ? saucePrice : 0) + toppings.reduce((s, x) => s + (x.price || 0), 0) + (hasSize && B.size !== "Full" && sizePrice !== null ? sizePrice : 0),
    pending:pending, total:buildPrice()
  };
}
function buildShortLine(build){
  const s = build || B;
  const kind = s.kind || "waffle";
  const bits = [b3baseShort(s.base) || "Dessert"];
  if (s.scoops && s.scoops.length){
    const names = [];
    s.scoops.forEach(n => { if (!names.includes(n)) names.push(n); });
    bits.push(s.scoops.length + (s.scoops.length > 1 ? " scoops" : " scoop") + " (" + names.map(n => b3baseShort(n) || n).join(", ") + ")");
  }
  if (kind === "kulfi" && s.serve) bits.push(s.serve === "Matka" ? "in a matka" : "on a stick");
  if (kind !== "waffle" && kind !== "sundae" && s.extras && s.extras.length) bits.push(s.extras.join(", "));
  if (s.sauce) bits.push(b3sauceLabel(s.sauce));
  if (s.toppings && s.toppings.length) bits.push(s.toppings.length + (s.toppings.length > 1 ? " toppings" : " topping"));
  if (b3hasSize(kind) && s.size !== "Full") bits.push(s.size.toLowerCase() + " portion");
  if (s.prefs && s.prefs.length) bits.push(s.prefs.join(", "));
  return bits.join(" · ");
}
function buildCartTitle(build){
  const s = build || B;
  const k = s.kind || "waffle";
  if (k === "scoop") return "Build your own scoops";
  if (k === "fries") return "Build your own fries";
  return "Build your own " + ((B3_KINDS[k] && B3_KINDS[k].noun) || "sundae").replace(/s$/, "");
}

/* ---------- state: normalise, history, draft, share, saved ---------- */
function b3snapshot(){
  return { kind:B.kind, base:B.base, scoops:B.scoops.slice(), sauce:B.sauce, toppings:B.toppings.slice(), size:B.size,
    serve:B.serve || "", extras:B.extras.slice(), prefs:B.prefs.slice() };
}
function b3normalise(raw, fallbackKind){
  const src = raw && typeof raw === "object" ? raw : {};
  const kind = BUILD_BASES[src.kind] ? src.kind : (fallbackKind === "sundae" ? "sundae" : "waffle");
  const bases = BUILD_BASES[kind];
  const base = bases.indexOf(src.base) >= 0 ? src.base : bases[0];
  const scoops = b3hasScoops(kind) && Array.isArray(src.scoops) ? src.scoops.filter(n => typeof n === "string" && b3scoopOk(kind, n)).slice(0, 3) : [];
  const sauces = b3saucesFor(kind);
  const sauce = typeof src.sauce === "string" && sauces.some(x => x[0] === src.sauce) ? src.sauce : "";
  const allowedTops = b3toppingsFor(kind);
  const seen = {};
  const toppings = Array.isArray(src.toppings) ? src.toppings.filter(n => {
    if (typeof n !== "string" || allowedTops.indexOf(n) < 0 || seen[n]) return false;
    seen[n] = true; return true;
  }) : [];
  const size = b3hasSize(kind) ? (src.size === "Half" || src.size === "Full" ? src.size : "Full") : "Full";
  const serves = b3serveFor(kind);
  const serve = serves.length ? (serves.indexOf(src.serve) >= 0 ? src.serve : serves[0]) : "";
  const allowedExtras = B3_EXTRAS[kind] || [];
  const seenE = {};
  const extras = Array.isArray(src.extras) ? src.extras.filter(n => {
    if (typeof n !== "string" || allowedExtras.indexOf(n) < 0 || seenE[n]) return false;
    seenE[n] = true; return true;
  }) : [];
  const allowedPrefs = b3prefsFor(kind);
  const seenP = {};
  const prefs = Array.isArray(src.prefs) ? src.prefs.filter(n => {
    if (typeof n !== "string" || allowedPrefs.indexOf(n) < 0 || seenP[n]) return false;
    seenP[n] = true; return true;
  }) : [];
  return { kind, base, scoops, sauce, toppings, size, serve, extras, prefs };
}
function b3stepValid(step, kind){ return b3stepsFor(kind || B.kind).some(s => s.id === step) ? step : "base"; }
function b3saveDraft(){
  try{ store.set(B3_DRAFT_PK, JSON.stringify(Object.assign(b3snapshot(), { step:B.step }))); }catch(e){}
}
function b3loadDraft(){
  try{
    const raw = JSON.parse(store.get(B3_DRAFT_PK) || "null");
    if (raw && typeof raw === "object"){
      const n = b3normalise(raw);
      Object.assign(B, n);
      B.step = b3stepValid(raw.step, B.kind);
    }
  }catch(e){}
  if (!B.base) B.base = BUILD_BASES[B.kind][0];
}
function b3pushHistory(){
  b3history.push(b3snapshot());
  if (b3history.length > 40) b3history.shift();
  b3future = [];
  b3lastAction = null;
}
function b3undo(){
  if (!b3history.length) return;
  const current = b3snapshot();
  const prev = b3history.pop();
  b3future.push(current);
  Object.assign(B, b3normalise(prev));
  if (b3lastAction && b3lastAction.undo) b3lastAction.undo();
  b3lastAction = null;
  B.step = b3stepValid(B.step);
  b3refresh({ toastMsg:"Undone" });
}
function b3redo(){
  if (!b3future.length) return;
  b3history.push(b3snapshot());
  const next = b3future.pop();
  Object.assign(B, b3normalise(next));
  if (b3lastAction && b3lastAction.redo) b3lastAction.redo();
  b3lastAction = null;
  B.step = b3stepValid(B.step);
  b3refresh({ toastMsg:"Redone" });
}
function b3mutate(fn, opts){
  const o = opts || {};
  b3pushHistory();
  const res = fn();
  if (res === false){ b3history.pop(); return false; }
  if (o.step) B.step = o.step;
  b3lastAction = o.lastAction || null;
  b3refresh({ toastMsg:o.toastMsg || "", focusSel:o.focusSel, full:o.full });
  return true;
}

function b3encodeBuild(state){
  try{
    const json = JSON.stringify(b3normalise(state || b3snapshot()));
    return btoa(unescape(encodeURIComponent(json))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }catch(e){ return ""; }
}
function b3decodeBuild(code){
  try{
    const b64 = String(code || "").replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(escape(atob(b64 + "===".slice((b64.length + 3) % 4))));
    const obj = JSON.parse(json);
    if (!obj || typeof obj !== "object") return null;
    return b3normalise(obj);
  }catch(e){ return null; }
}
function b3sharedFromURL(){
  try{
    const q = new URLSearchParams(location.search || "");
    const code = q.get("build");
    if (code) return b3decodeBuild(code);
    const m = String(location.hash || "").match(/[#&?]build=([^&]+)/);
    if (m) return b3decodeBuild(decodeURIComponent(m[1]));
  }catch(e){}
  return null;
}
function b3savedBuilds(){
  try{ const a = JSON.parse(store.get(B3_SAVED_PK) || "[]"); return Array.isArray(a) ? a.filter(x => x && x.state) : []; }catch(e){ return []; }
}
function b3writeSaved(list){ try{ store.set(B3_SAVED_PK, JSON.stringify(list.slice(0, B3_MAX_SAVED))); }catch(e){} }

/* ---------- UI: skeleton & step content ---------- */
const B3_ICON = {
  undo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 7L4 12l5 5"/><path d="M4 12h9a6 6 0 0 1 6 6v1"/></svg>',
  redo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 7l5 5-5 5"/><path d="M20 12h-9a6 6 0 0 0-6 6v1"/></svg>',
  spin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/></svg>',
  pause:'<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><rect x="6.5" y="5" width="3.8" height="14" rx="1.4"/><rect x="13.7" y="5" width="3.8" height="14" rx="1.4"/></svg>',
  play:'<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M8 5.2v13.6a1 1 0 0 0 1.53.85l10.6-6.8a1 1 0 0 0 0-1.7L9.53 4.35A1 1 0 0 0 8 5.2z"/></svg>',
  serve:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3l1.7 4.6L18.5 9l-4.8 1.4L12 15l-1.7-4.6L5.5 9l4.8-1.4L12 3z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z"/></svg>',
  reset:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v5h5"/><circle cx="12" cy="12" r="2.2"/></svg>',
  photo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.6l1.2-2h5.4l1.2 2h1.6A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.2"/></svg>',
  check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.2 4.2L19 7"/></svg>',
  view:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/></svg>',
  dice:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="9" cy="9" r="1.2" fill="currentColor" stroke="none"/><circle cx="15" cy="15" r="1.2" fill="currentColor" stroke="none"/><circle cx="15" cy="9" r="1.2" fill="currentColor" stroke="none"/><circle cx="9" cy="15" r="1.2" fill="currentColor" stroke="none"/></svg>',
  heart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 20s-7-4.35-7-9.5A4.1 4.1 0 0 1 12 7.6 4.1 4.1 0 0 1 19 10.5C19 15.65 12 20 12 20z"/></svg>',
  link:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  bag:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M5.5 8h13l-1 11.2a1.6 1.6 0 0 1-1.6 1.4H8.1a1.6 1.6 0 0 1-1.6-1.4z"/><path d="M9 8V6.3a3 3 0 0 1 6 0V8"/></svg>'
};

/* Test hooks: set or read the customiser state in one call. */
window.mgSetBuild = function(patch, skipRender){
  const next = Object.assign({}, B, patch || {});
  const n = b3normalise(next);
  n.step = b3stepValid(next.step);
  Object.assign(B, n);
  const el = document.getElementById("v-build");
  const shown = el && el.offsetParent !== null;
  if (!skipRender && shown) renderBuild();
  return JSON.parse(JSON.stringify(B));
};
window.mgGetBuild = function(){ return JSON.parse(JSON.stringify(B)); };
window.mgInfo = function(){
  if (!b3) return { noB3:true };
  const names = [];
  b3.group.traverse(o => { if (o.isMesh && o.visible) names.push(o.name || o.type); });
  return { kids:b3.group.children.length, meshes:names.slice(0, 25), scoopMeshes:b3.scoopMeshes.length, slots:(b3.slots || []).filter(Boolean).length, pops:b3.pops.length };
};

function buildSkeleton(){
  return '<div class="b3top">' +
      '<div class="b3titlebar"><div class="b3titlewrap">' +
        '<span class="b3eyebrow"><i></i>Live 3D dessert studio</span>' +
        '<b id="b3title">Build your own waffle</b></div>' +
        '<div class="b3switch" role="group" aria-label="What are you building?">' +
          B3_KIND_ORDER.map(k => '<button type="button" data-kind="' + k + '" aria-pressed="' + (k === B.kind) + '"' + (k === B.kind ? ' class="on"' : '') + '>' + esc(B3_KINDS[k].label) + '</button>').join("") +
        '</div></div>' +
      '<div class="b3subrow"><p class="b3sub" id="b3sub"></p>' +
        '<div class="b3hist" aria-label="Build history">' +
          '<button type="button" class="b3histbtn" data-b3action="undo" aria-label="Undo last change" title="Undo">' + B3_ICON.undo + '</button>' +
          '<button type="button" class="b3histbtn" data-b3action="redo" aria-label="Redo change" title="Redo">' + B3_ICON.redo + '</button>' +
        '</div></div></div>' +
    '<div class="b3stage" id="b3stagehost">' +
      '<div class="b3base" id="b3badge"></div>' +
      '<div class="b3tools" role="toolbar" aria-label="3D view controls">' +
        '<button type="button" data-b3action="spin" aria-pressed="true" aria-label="Pause auto-spin" title="Pause auto-spin">' + B3_ICON.pause + '</button>' +
        '<button type="button" data-b3action="serve" aria-label="Present your dessert" title="Present your dessert">' + B3_ICON.serve + '<span>Serve</span></button>' +
        '<button type="button" data-b3action="view" aria-label="Change camera angle" title="Camera angle 1 of 3">' + B3_ICON.view + '</button>' +
        '<button type="button" data-b3action="reset" aria-label="Reset camera view" title="Reset view">' + B3_ICON.reset + '</button>' +
        '<button type="button" data-b3action="photo" aria-label="Save a photo of your build" title="Save photo">' + B3_ICON.photo + '</button></div>' +
      '<div class="b3hint" id="b3hint"><b>Drag</b> to spin · <b>Pinch</b> to zoom · <b>Tap a scoop</b> to remove</div>' +
    '</div>' +
    '<div class="b3panel">' +
      '<div class="b3steps" role="tablist" aria-label="Customise steps" id="b3steps"></div>' +
      '<div class="b3stepscroll" id="b3stepscroll"><div id="b3stepbody" role="tabpanel"></div>' +
        '<p class="b3note" id="b3note"></p></div>' +
      '<div class="b3stepnav" id="b3stepnav">' +
        '<button type="button" class="b3navbtn" id="b3prev">Back</button>' +
        '<button type="button" class="b3navbtn next" id="b3next">Next: Scoops →</button></div>' +
    '</div>' +
    '<div class="b3foot">' +
      '<div class="b3price"><span class="b3plabel">Your total</span><b id="b3total">₹0</b><span id="b3line"></span></div>' +
      '<button type="button" class="b3addbtn" id="b3add">' + B3_ICON.bag + '<span>Add to cart</span></button>' +
    '</div>';
}

function b3stepIndex(step){ const i = b3stepsFor(B.kind).findIndex(s => s.id === step); return i < 0 ? 0 : i; }
function b3stepHead(stepId, subOverride){
  const steps = b3stepsFor(B.kind);
  const s = steps[b3stepIndex(stepId)];
  return '<div class="b3stephead"><div><h4>' + esc(s.heading) + '</h4><p>' + esc(subOverride || s.hint) + '</p></div>' +
    '<span class="b3stepkicker">Step ' + s.n + ' of ' + steps.length + '</span></div>';
}

const B3_BASE_HINT = {
  waffle: "Choose your waffle base. Each one changes the colour and crumb of the 3D waffle.",
  sundae: "Choose your sundae base. Each one builds a different layered filling inside the glass.",
  burger: "Choose your burger. Both are veg and built fresh to order.",
  sandwich: "Choose your sandwich. Both are toasted to order with a proper filling.",
  fries: "Choose your fries. Every plate is fried fresh, then loaded or dusted your way.",
  shake: "Pick a classic shake. The 3D glass takes on its real colour and thick, chilled body.",
  kulfi: "Malai or pista kulfi, served on a stick or set in a clay matka.",
  scoop: "Choose a paper cup or a crisp waffle cone. The scoops are priced per scoop on the board."
};
function b3stepBaseHTML(){
  const bases = BUILD_BASES[B.kind];
  let html = b3stepHead("base", B3_BASE_HINT[B.kind] || B3_BASE_HINT.waffle);
  html += '<div class="b3bases">' + bases.map(n => {
    const it = b3baseItem(B.kind, n);
    return '<button type="button" class="b3basecard' + (n === B.base ? " on" : "") + '" data-base="' + esc(n) + '" aria-pressed="' + (n === B.base) + '">' +
      '<span class="dot" style="--dot:' + b3baseColor(n, B.kind) + '">' + B3_ICON.check + '</span>' +
      '<span class="tx"><b>' + esc(b3baseShort(n)) + '</b><small>' + esc(b3baseSub(B.kind, n)) + ' · ' + (it ? money0(it.p) : "—") + '</small></span></button>';
  }).join("") + '</div>';
  if (b3hasSize(B.kind)){
    html += '<div class="b3sect">Portion size</div><div class="b3sizes">';
    SIZES.slice().reverse().forEach(n => {
      const p = n === "Full" ? null : shopPrice("size", n);
      const note = n === "Full" ? "Regular serve" : (p === null ? "Smaller serve · shop price" : "Smaller serve · +" + money0(p));
      html += '<button type="button" class="b3sizecard' + (B.size === n ? " on" : "") + '" data-size="' + esc(n) + '" aria-pressed="' + (B.size === n) + '">' +
        '<span class="szi">' + (n === "Full" ? "F" : "½") + '</span><span class="tx"><b>' + esc(n) + ' portion</b><small>' + esc(note) + '</small></span></button>';
    });
    html += '</div>';
    html += '<p class="b3mininote" data-b3halfnote' + (B.size === "Half" && shopPrice("size", "Half") === null ? "" : " hidden") + '>Half portions are a smaller serve. The shop confirms the half-portion price at the counter.</p>';
  }
  const serves = b3serveFor(B.kind);
  if (serves.length){
    const serveCopy = { Stick:{ label:"On a stick", sub:"Classic kulfi on a wooden stick" }, Matka:{ label:"In a matka", sub:"Set in a clay pot, ready to scoop" } };
    html += '<div class="b3sect">How should we serve it?</div><div class="b3sizes">';
    serves.forEach(n => {
      const c = serveCopy[n] || { label:n, sub:"" };
      html += '<button type="button" class="b3sizecard' + (B.serve === n ? " on" : "") + '" data-serve="' + esc(n) + '" aria-pressed="' + (B.serve === n) + '">' +
        '<span class="szi">' + (n === "Stick" ? "S" : "M") + '</span><span class="tx"><b>' + esc(c.label) + '</b><small>' + esc(c.sub) + '</small></span></button>';
    });
    html += '</div><p class="b3mininote">Both serves use the same kulfi price. The matka is a clay pot you can scrape clean; the stick keeps things neat.</p>';
  }
  html += '<p class="b3mininote">' + (B.kind === "waffle" || B.kind === "sundae"
    ? "Switching between waffle and sundae keeps your sauce and toppings but clears the scoops, so you get a clean start."
    : "Switching to another type keeps your sauce and toppings only where they still apply.") + '</p>';
  return html;
}

function b3slotsHTML(){
  let html = '<div class="b3slots" aria-label="Selected scoops">';
  for (let i = 0; i < 3; i++){
    const n = B.scoops[i];
    if (!n) html += '<span class="b3slot empty" aria-hidden="true">+</span>';
    else {
      const f = b3findScoop(n) || ["", 0, "#f6c454"];
      html += '<button type="button" class="b3slot" data-scoop-slot="' + i + '" style="--sc:' + f[2] + '" aria-label="Remove ' + esc(n) + ' scoop" title="Remove ' + esc(n) + '">' +
        '<span class="slotx">\u00d7</span></button>';
    }
  }
  html += '<div class="b3slotinfo"><b>' + B.scoops.length + ' of 3 scoops</b><small>' +
    (B.scoops.length ? (B.scoops.length >= 3 ? "Full house \u2014 tap a scoop to swap it out" : "Tap a scoop here or in 3D to remove it") : "Use + below to add your first scoop") +
    '</small></div></div>';
  return html;
}

function b3stepScoopsHTML(){
  const counts = {};
  B.scoops.forEach(n => { counts[n] = (counts[n] || 0) + 1; });
  const atMax = B.scoops.length >= 3;
  let html = b3stepHead("scoops");
  html += b3slotsHTML();
  html += '<div class="b3flavors">' + b3scoopFlavors(B.kind).map(s => {
    const c = counts[s[0]] || 0;
    return '<div class="b3flavor' + (c ? " has" : "") + '">' +
      '<span class="sw" style="--fc:' + s[2] + '" aria-hidden="true"></span>' +
      '<span class="fi"><b class="fn">' + esc(s[0]) + '</b><span class="fp">+' + money0(s[1]) + '</span></span>' +
      '<span class="stp">' +
        '<button type="button" class="b3stpbtn" data-scoop-remove="' + esc(s[0]) + '"' + (c ? "" : " disabled") + ' aria-label="Remove one ' + esc(s[0]) + ' scoop">\u2212</button>' +
        '<b class="cnt" aria-label="' + c + ' selected">' + c + '</b>' +
        '<button type="button" class="b3stpbtn add" data-scoop-add="' + esc(s[0]) + '"' + (atMax ? " disabled" : "") + ' aria-label="Add one ' + esc(s[0]) + ' scoop">+</button>' +
      '</span></div>';
  }).join("") + '</div>';
  html += '<p class="b3maxmsg">' + (atMax ? "3 scoops is the limit. Remove one to try another flavour." : "Prices are per scoop. Tap + to add up to three.") + '</p>';
  return html;
}

/* In-place sync helpers: changing scoops/toppings/sauce updates only the
   affected controls so buttons keep focus and never flicker or lose :active. */
function b3syncBaseInPlace(){
  const box = $("b3stepbody"); if (!box) return false;
  const cards = Array.from(box.querySelectorAll("[data-base]"));
  const bases = BUILD_BASES[B.kind] || [];
  if (cards.length !== bases.length) return false;
  for (let i = 0; i < cards.length; i++) if (cards[i].dataset.base !== bases[i]) return false;
  cards.forEach(btn => {
    const on = btn.dataset.base === B.base;
    btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", String(on));
  });
  box.querySelectorAll("[data-size]").forEach(btn => {
    const on = btn.dataset.size === B.size;
    btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", String(on));
  });
  box.querySelectorAll("[data-serve]").forEach(btn => {
    const on = btn.dataset.serve === B.serve;
    btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", String(on));
  });
  const hn = box.querySelector("[data-b3halfnote]");
  if (hn) hn.hidden = !(B.size === "Half" && shopPrice("size", "Half") === null);
  return true;
}
function b3syncScoopsInPlace(){
  const box = $("b3stepbody"); if (!box) return false;
  const slotsWrap = box.querySelector(".b3slots"); if (!slotsWrap) return false;
  const wrap = document.createElement("div"); wrap.innerHTML = b3slotsHTML();
  const fresh = wrap.firstElementChild; if (!fresh) return false;
  slotsWrap.replaceWith(fresh);
  const counts = {};
  B.scoops.forEach(n => { counts[n] = (counts[n] || 0) + 1; });
  const atMax = B.scoops.length >= 3;
  box.querySelectorAll(".b3flavor").forEach(row => {
    const nm = row.querySelector(".fn");
    const c = nm ? (counts[nm.textContent] || 0) : 0;
    row.classList.toggle("has", c > 0);
    const cnt = row.querySelector(".cnt");
    if (cnt){ cnt.textContent = String(c); cnt.setAttribute("aria-label", c + " selected"); }
    const add = row.querySelector("[data-scoop-add]"); if (add) add.disabled = atMax;
    const rem = row.querySelector("[data-scoop-remove]"); if (rem) rem.disabled = c === 0;
  });
  const msg = box.querySelector(".b3maxmsg");
  if (msg) msg.textContent = atMax ? "3 scoops is the limit. Remove one to try another flavour." : "Prices are per scoop. Tap + to add up to three.";
  return true;
}
function b3syncToppingsInPlace(){
  const box = $("b3stepbody"); if (!box) return false;
  const btns = box.querySelectorAll("[data-topping]"); if (!btns.length) return false;
  btns.forEach(btn => {
    const on = B.toppings.includes(btn.dataset.topping);
    btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", String(on));
    const tick = btn.querySelector(".tick");
    if (on && !tick){
      const sp = document.createElement("span"); sp.className = "tick"; sp.textContent = "\u2713"; btn.appendChild(sp);
    } else if (!on && tick) tick.remove();
  });
  return true;
}
function b3syncSauceInPlace(){
  const box = $("b3stepbody"); if (!box) return false;
  const btns = box.querySelectorAll("[data-sauce]"); if (!btns.length) return false;
  btns.forEach(btn => {
    const on = (btn.dataset.sauce || "") === (B.sauce || "");
    btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", String(on));
  });
  return true;
}
function b3syncBuildInPlace(){
  const box = $("b3stepbody"); if (!box) return false;
  const btns = box.querySelectorAll("[data-extra],[data-pref]"); if (!btns.length) return false;
  btns.forEach(btn => {
    const on = btn.dataset.extra ? B.extras.includes(btn.dataset.extra) : B.prefs.includes(btn.dataset.pref);
    btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", String(on));
    const tick = btn.querySelector(".tick");
    if (on && !tick){
      const sp = document.createElement("span"); sp.className = "tick"; sp.textContent = "\u2713"; btn.appendChild(sp);
    } else if (!on && tick) tick.remove();
  });
  return true;
}

function b3stepBuildHTML(){
  const kind = B.kind;
  const extras = B3_EXTRAS[kind] || [];
  const prefs = b3prefsFor(kind);
  let html = b3stepHead("build");
  if (extras.length){
    html += '<div class="b3sect">Add-ons</div><div class="b3tops">' + extras.map(n => {
      const on = B.extras.includes(n);
      const col = B3_EXTRA_COLORS[n] || "#d9b382";
      return '<button type="button" class="b3topping' + (on ? " on" : "") + '" data-extra="' + esc(n) + '" aria-pressed="' + on + '">' +
        '<span class="sw" style="--tc:' + col + '" aria-hidden="true"></span>' + esc(n) + (on ? '<span class="tick">✓</span>' : '') + '</button>';
    }).join("") + '</div>';
  }
  if (prefs.length){
    html += '<div class="b3sect">' + (b3prefKey(kind) === "drink" ? "Make it your way" : "Kitchen preferences") + '</div><div class="b3tops">' + prefs.map(n => {
      const on = B.prefs.includes(n);
      return '<button type="button" class="b3topping' + (on ? " on" : "") + '" data-pref="' + esc(n) + '" aria-pressed="' + on + '">' +
        '<span class="sw" style="--tc:#e0a93b" aria-hidden="true"></span>' + esc(n) + (on ? '<span class="tick">✓</span>' : '') + '</button>';
    }).join("") + '</div>';
  }
  html += '<p class="b3mininote">' +
    (extras.length ? "Add-ons are not on the printed price board, so the shop sets their price — anything without a price is flagged in your review. " : "") +
    (prefs.length ? "Kitchen preferences are passed on with your order and cost nothing extra." : "") + '</p>';
  return html;
}

function b3stepSauceHTML(){
  const kind = B.kind;
  const isFries = kind === "fries";
  let hint = "Choose one sauce, or leave it plain. It pours over the waffle and drizzles over the scoops.";
  if (kind === "burger" || kind === "sandwich") hint = "Choose one sauce, or leave it plain. It is spread inside and drizzled over the filling.";
  else if (isFries) hint = "Choose one dip or drizzle for the top, or keep them plain.";
  else if (kind === "shake") hint = "Choose one drizzle, or leave it plain. It streaks the cream and runs down the glass.";
  else if (kind === "kulfi") hint = "Choose one drizzle over the kulfi, or keep it plain.";
  else if (kind === "scoop") hint = "Choose one sauce over the scoops, or keep them plain.";
  let html = b3stepHead("sauce", hint);
  const opts = [{ name:"", label:isFries ? "No dip" : "No sauce", sub:isFries ? "Keep them plain" : "Keep it clean" }].concat(b3saucesFor(kind).map(x => {
    const p = shopPrice("sauce", x[0]);
    return { name:x[0], label:x[0], sub:p === null ? "Shop sets price" : "+" + money0(p), hex:b3hex(x[1]) };
  }));
  html += '<div class="b3sauces">' + opts.map(o => {
    const on = B.sauce === o.name;
    return '<button type="button" class="b3sauce' + (on ? " on" : "") + '" data-sauce="' + esc(o.name) + '" aria-pressed="' + on + '">' +
      '<span class="sw' + (o.name ? "" : " none") + '"' + (o.name ? ' style="--sc:' + o.hex + '"' : "") + ' aria-hidden="true"></span>' +
      '<span class="tx"><b>' + esc(o.label) + '</b><small>' + esc(o.sub) + '</small></span>' +
      '<span class="chk">' + B3_ICON.check + '</span></button>';
  }).join("") + '</div>';
  html += '<p class="b3mininote">' + (isFries ? "Dips" : "Sauces") + ' without a listed price are flagged in your review and confirmed by the shop at the counter.</p>';
  return html;
}

function b3stepToppingsHTML(){
  const kind = B.kind;
  const oldHint = "Tap to add or remove. Everything you pick is placed in 3D and listed in your review.";
  let html = b3stepHead("toppings", B3_KIND_TOPPINGS[kind] ? null : oldHint);
  const biteTops = B3_KIND_TOPPINGS[kind];
  if (biteTops){
    html += '<div class="b3topgroup"><p class="b3toplabel">' + (kind === "fries" ? "Finishing touches" : "Fresh toppings") + '</p><div class="b3tops">';
    biteTops.forEach(n => {
      const on = B.toppings.includes(n);
      const col = TOPPING_COLORS[n] || "#d9b382";
      html += '<button type="button" class="b3topping' + (on ? " on" : "") + '" data-topping="' + esc(n) + '" aria-pressed="' + on + '">' +
        '<span class="sw" style="--tc:' + col + '" aria-hidden="true"></span>' + esc(n) + (on ? '<span class="tick">✓</span>' : '') + '</button>';
    });
    html += '</div></div>';
    return html;
  }
  TOPPING_GROUPS.forEach(g => {
    const items = g.items.filter(extraOn);
    if (!items.length) return;
    html += '<div class="b3topgroup"><p class="b3toplabel">' + esc(g.label) + '</p><div class="b3tops">';
    items.forEach(n => {
      const on = B.toppings.includes(n);
      const col = TOPPING_COLORS[n] || "#d9b382";
      html += '<button type="button" class="b3topping' + (on ? " on" : "") + '" data-topping="' + esc(n) + '" aria-pressed="' + on + '">' +
        '<span class="sw" style="--tc:' + col + '" aria-hidden="true"></span>' + esc(n) + (on ? '<span class="tick">✓</span>' : '') + '</button>';
    });
    html += '</div></div>';
  });
  return html;
}

function b3stepReviewHTML(){
  const d = buildBreakdown();
  const kind = B.kind;
  const isDessert = kind === "waffle" || kind === "sundae";
  const isFries = kind === "fries";
  let html = b3stepHead("review", "Check every layer. You can still go back and tweak anything.");
  html += '<div class="b3review">';
  html += '<div class="b3rline"><span class="rl"><small>Base</small>' + esc(d.base.name) + '</span><span class="rp">' + money0(d.base.price) + '</span></div>';
  if (d.serve)
    html += '<div class="b3rline"><span class="rl"><small>Serve</small>' + (d.serve === "Matka" ? "In a clay matka" : "On a stick") + '</span><span class="rp">Included</span></div>';
  if (d.hasSize && d.size.name !== "Full")
    html += '<div class="b3rline"><span class="rl"><small>Portion</small>Half portion</span>' +
      (d.size.pending ? '<span class="rp pending">Shop sets price</span>' : '<span class="rp">' + money0(d.size.price) + '</span>') + '</div>';
  if (b3hasScoops(kind)){
    d.scoops.forEach(s => {
      html += '<div class="b3rline"><span class="rl"><small>' + (s.count > 1 ? "Scoop × " + s.count : "Scoop") + '</small>' + esc(s.name) + '</span><span class="rp">' + money0(s.price) + '</span></div>';
    });
    if (!d.scoops.length) html += '<div class="b3rline"><span class="rl"><small>Scoops</small>No scoops yet</span><span class="rp">—</span></div>';
  }
  d.extras.forEach(t => {
    html += '<div class="b3rline"><span class="rl"><small>Add-on</small>' + esc(t.name) + '</span>' +
      (t.pending ? '<span class="rp pending">Shop sets price</span>' : '<span class="rp">' + money0(t.price) + '</span>') + '</div>';
  });
  if (d.sauce) html += '<div class="b3rline"><span class="rl"><small>' + (isFries ? "Dip" : "Sauce") + '</small>' + esc(isFries ? d.sauce.name : b3sauceLabel(d.sauce.name)) + '</span>' +
    (d.sauce.pending ? '<span class="rp pending">Shop sets price</span>' : '<span class="rp">' + money0(d.sauce.price) + '</span>') + '</div>';
  d.toppings.forEach(t => {
    html += '<div class="b3rline"><span class="rl"><small>Topping</small>' + esc(t.name) + '</span>' +
      (t.pending ? '<span class="rp pending">Shop sets price</span>' : '<span class="rp">' + money0(t.price) + '</span>') + '</div>';
  });
  if (!d.toppings.length) html += '<div class="b3rline"><span class="rl"><small>Toppings</small>' + (isDessert ? "Plain & simple" : "No extra toppings") + '</span><span class="rp">—</span></div>';
  if (d.prefs.length)
    html += '<div class="b3rline"><span class="rl"><small>Kitchen notes</small>' + esc(d.prefs.join(" · ")) + '</span><span class="rp">—</span></div>';
  html += '<div class="b3rline top"><span class="rl">Total before tax</span><span class="rp">' + money0(d.total) + '</span></div>';
  if (d.pending.length)
    html += '<div class="b3pending">' + esc(d.pending.join(", ")) + (d.pending.length > 1 ? " need" : " needs") + ' a shop price. They are not included in the total yet and will be confirmed at the counter.</div>';
  html += '</div>';
  html += '<div class="b3reviewbtns">' +
    '<button type="button" class="b3actbtn warm" data-b3action="surprise" title="Randomly build a dessert">' + B3_ICON.dice + '<span>Surprise me</span></button>' +
    '<button type="button" class="b3actbtn" data-b3action="save" title="Save this build on this device">' + B3_ICON.heart + '<span>Save build</span></button>' +
    '<button type="button" class="b3actbtn" data-b3action="share" title="Copy a link to this build">' + B3_ICON.link + '<span>Share build</span></button>' +
    '</div>';
  html += '<button type="button" class="b3linkbtn" data-b3action="clearall">Start over with a plain base</button>';
  const saved = b3savedBuilds();
  if (saved.length){
    html += '<div class="b3savedwrap"><div class="b3sect">Saved builds <span>' + saved.length + ' of ' + B3_MAX_SAVED + '</span></div><div class="b3savedlist">';
    saved.forEach(s => {
      html += '<div class="b3savedrow"><button type="button" class="b3savedload" data-saved-load="' + esc(s.id) + '">' +
        '<b>' + esc(s.title || "Saved build") + '</b><small>' + esc(s.summary || "") + ' · ' + money0(s.price || 0) + '</small></button>' +
        '<button type="button" class="b3saveddel" data-saved-del="' + esc(s.id) + '" aria-label="Delete saved build">×</button></div>';
    });
    html += '</div></div>';
  }
  return html;
}

function b3paintStepBody(){
  const box = $("b3stepbody"); if (!box) return;
  if (B.step === "build") box.innerHTML = b3stepBuildHTML();
  else if (B.step === "scoops" && b3hasScoops(B.kind)) box.innerHTML = b3stepScoopsHTML();
  else if (B.step === "sauce") box.innerHTML = b3stepSauceHTML();
  else if (B.step === "toppings") box.innerHTML = b3stepToppingsHTML();
  else if (B.step === "review") box.innerHTML = b3stepReviewHTML();
  else { B.step = "base"; box.innerHTML = b3stepBaseHTML(); }
}

function b3paintSteps(){
  const box = $("b3steps"); if (!box) return;
  const steps = b3stepsFor(B.kind);
  /* a tick means the step is done: only steps before the current one qualify */
  const cur = steps.findIndex(s => s.id === B.step);
  const has = {};
  steps.forEach((s, i) => { has[s.id] = i < cur; });
  const sig = B.kind + "|" + steps.map(s => s.id + ":" + s.label).join("|");
  let btns = box.querySelectorAll("[data-step]");
  if (btns.length !== steps.length || box._b3sig !== sig){
    box._b3sig = sig;
    box.innerHTML = steps.map(s => '<button type="button" role="tab" data-step="' + s.id + '" aria-selected="' + (s.id === B.step) + '"' +
      ' class="' + (s.id === B.step ? "on " : "") + (has[s.id] ? "has" : "") + '"><span class="n">' + s.n + '</span><span class="l">' + esc(s.label) + '</span></button>').join("");
    btns = box.querySelectorAll("[data-step]");
  }
  btns.forEach(btn => {
    const id = btn.dataset.step;
    const on = id === B.step;
    btn.classList.toggle("on", on);
    btn.classList.toggle("has", !!has[id]);
    btn.setAttribute("aria-selected", String(on));
  });
}

function b3paintTop(){
  const meta = B3_KINDS[B.kind] || B3_KINDS.waffle;
  $("b3title").textContent = meta.title;
  $("b3sub").textContent = meta.sub;
  document.querySelectorAll("#v-build [data-kind]").forEach(b => {
    const on = b.dataset.kind === B.kind;
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", String(on));
  });
  const baseIt = b3baseItem(B.kind, B.base);
  $("b3badge").textContent = "3D · " + (b3baseShort(B.base) || B.base) + (baseIt ? " · " + money0(baseIt.p) : "");
  const hint = $("b3hint");
  if (hint) hint.innerHTML = b3hasScoops(B.kind)
    ? "<b>Drag</b> to spin · <b>Pinch</b> to zoom · <b>Tap a scoop</b> to remove"
    : "<b>Drag</b> to spin · <b>Pinch</b> to zoom";
  const prof = buildBreakdown();
  $("b3total").textContent = money0(prof.total);
  $("b3line").textContent = buildShortLine();
  $("b3add").setAttribute("aria-label", "Add " + buildCartTitle() + " to cart for " + money0(prof.total));
  const undoBtn = document.querySelector('#v-build [data-b3action="undo"]');
  const redoBtn = document.querySelector('#v-build [data-b3action="redo"]');
  if (undoBtn) undoBtn.disabled = !b3history.length;
  if (redoBtn) redoBtn.disabled = !b3future.length;
  const note = $("b3note");
  if (note) note.textContent = (B.kind === "waffle" || B.kind === "sundae")
    ? "Scoop prices are the shop's own per-scoop prices. Items marked “shop sets price” are confirmed at the counter. Tax is added on the bill the same way as everything else."
    : "Base prices come from the menu board. Items marked “shop sets price” are confirmed at the counter. Tax is added on the bill the same way as everything else.";
}

function b3paintNav(){
  const steps = b3stepsFor(B.kind);
  const idx = b3stepIndex(B.step);
  const prev = $("b3prev"), next = $("b3next");
  if (prev){ prev.hidden = idx === 0; prev.textContent = "← " + steps[Math.max(0, idx - 1)].label; }
  if (next){
    next.hidden = idx === steps.length - 1;
    next.textContent = idx < steps.length - 1 ? "Next: " + steps[idx + 1].label + " →" : "Review →";
  }
  const sc = $("b3stepscroll"); const body = $("b3stepbody");
  const vb = $("v-build"); if (vb) vb.classList.toggle("b3-review", B.step === "review");
  if (body) body.setAttribute("aria-label", steps[idx].heading);
  if (sc && sc._b3step !== B.step){ sc.scrollTop = 0; sc._b3step = B.step; }
}

function paintBuild(opts){
  if (!$("b3title")) return;
  if (!BUILD_BASES[B.kind]) B.kind = "waffle";
  if (!B.base || !BUILD_BASES[B.kind].includes(B.base)) B.base = BUILD_BASES[B.kind][0];
  B.step = b3stepValid(B.step);
  b3paintTop();
  b3paintSteps();
  b3paintStepBody();
  b3paintNav();
  b3syncTools();
}

function b3refresh(opts){
  const o = opts || {};
  b3saveDraft();
  const sc = $("b3stepscroll");
  const sameStep = !o.full && sc && sc._b3step === B.step && $("b3stepbody");
  let partial = false;
  if (sameStep){
    if (B.step === "base") partial = b3syncBaseInPlace();
    else if (B.step === "build") partial = b3syncBuildInPlace();
    else if (B.step === "scoops") partial = b3syncScoopsInPlace();
    else if (B.step === "toppings") partial = b3syncToppingsInPlace();
    else if (B.step === "sauce") partial = b3syncSauceInPlace();
  }
  if (partial){
    b3paintTop(); b3paintSteps(); b3paintNav();
  } else {
    paintBuild();
  }
  if (b3){ b3build(); }
  if (o.toastMsg) toast(o.toastMsg);
  if (o.focusSel){
    requestAnimationFrame(() => {
      try{ const el = document.querySelector(o.focusSel); if (el){ el.focus({preventScroll:true}); } }catch(e){}
    });
  }
}

/* ---------- cart ---------- */
function addCustomToCart(){
  const it = b3baseItem(B.kind, B.base); if (!it) return;
  const scoops = B.scoops.map(n => { const f = b3findScoop(n); return [n, f ? f[1] : 0]; });
  CART.push({
    key:"custom-" + Date.now(), id:"custom",
    name:buildCartTitle(), p:buildPrice(), prefs:[], qty:1,
    custom:{
      kind:B.kind, base:B.base, basePrice:it.p, scoops:scoops,
      sauce:B.sauce, toppings:B.toppings.slice(), size:B.size, unpriced:buildUnpriced(),
      extras:B.extras.slice(), serve:B.serve || "", prefs:B.prefs.slice()
    }
  });
  saveCart(); paintCartCount(); if (typeof pulseCart === "function") pulseCart();
  toast("Added to cart · " + money0(buildPrice()));
  show("cart");
}
