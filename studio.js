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
/* savoury bites get the savoury sauces; chocolate and strawberry stay with the desserts */
function b3saucesFor(kind){ return kind === "fries" || kind === "burger" || kind === "sandwich" ? FRIES_SAUCES : SAUCES; }
function b3sauceLabel(name){ if (!name) return ""; return /sauce|mayo|ketchup/i.test(name) ? name : name + " sauce"; }
const TOPPINGS = ["Sprinkles","Chocolate chips","Crushed nuts","Wafer roll","Brownie bits","Biscoff crumb","Cherry","Whipped cream","Honey drizzle","Choco sticks","Fresh strawberry","Mango cubes","Blueberry","Mini marshmallows","Caramel pearls","Pecan praline","Oreo pieces","Chocolate chunks"];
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
/* Toppings that are not on the printed boards. The first group is offered until the shop
   switches it off, the rest stays out of the customiser until the shop switches it on. */
const EXTRA_OFFERED = ["Fresh strawberry","Mango cubes","Blueberry","Oreo pieces","Chocolate chunks"];
const EXTRA_TOPPINGS = EXTRA_OFFERED.concat(["Mini marshmallows","Caramel pearls","Pecan praline"]);
const EXTRA_PK = "mg_extra_on";
function extrasOn(){ try{ return JSON.parse(localStorage.getItem(EXTRA_PK) || "{}") || {}; }catch(e){ return {}; } }
function extraOn(name){ if (EXTRA_TOPPINGS.indexOf(name) < 0) return true; const v = extrasOn()[name]; return v === undefined ? EXTRA_OFFERED.includes(name) : !!v; }
function setExtraOn(name, val){ const o = extrasOn(); o[name] = !!val; localStorage.setItem(EXTRA_PK, JSON.stringify(o)); }
const SHOP_PK = "mg_shop_prices";
const B3_DRAFT_PK = "mg_build_draft_v2";
const B3_SAVED_PK = "mg_saved_builds_v2";
const B3_MAX_SAVED = 12;

/* Prices for things that are not on the printed boards, for EVERY customer's phone. Prices typed
   in the owner screen are kept on the owner's own device only and win over these.
   Fill in real shop prices, e.g. layer:{ "2 layers":40 }. Anything missing shows "Shop sets price". */
const SHOP_PRICE_LIST = { shape:{}, layer:{}, sauce:{}, topping:{}, extra:{}, size:{} };
function shopPrices(){ try{ return JSON.parse(localStorage.getItem(SHOP_PK) || "{}") || {}; }catch(e){ return {}; } }
function shopPrice(kind, name){ const p = shopPrices(); const own = p[kind] && p[kind][name], v = typeof own === "number" ? own : (SHOP_PRICE_LIST[kind] || {})[name]; return (typeof v === "number" && v >= 0) ? v : null; }
function setShopPrice(kind, name, val){ const p = shopPrices(); p[kind] = p[kind] || {}; if (val === null) delete p[kind][name]; else p[kind][name] = val; localStorage.setItem(SHOP_PK, JSON.stringify(p)); }

const B3_STEPS = [
  { id:"base",     label:"Base",     n:1, heading:"Choose Your Base",        hint:"Pick the foundation of your dessert." },
  { id:"scoops",   label:"Scoops",   n:2, heading:"Add Your Scoops",         hint:"Up to three scoops — mix flavours or double up." },
  { id:"sauce",    label:"Sauce",    n:3, heading:"Pick a Sauce",             hint:"One glossy drizzle, or keep it plain." },
  { id:"toppings", label:"Toppings", n:4, heading:"Pile On the Toppings",     hint:"Tap to add or remove. The 3D view updates instantly." },
  { id:"review",   label:"Review",   n:5, heading:"Review Your Creation",     hint:"Check every layer, then add it to your cart." }
];
const B3_STEPS_BY_KIND = {
  waffle: [
    { id:"base",     label:"Base",     n:1, heading:"Choose Your Waffle Base",      hint:"Pick a shape, then the flavour it is baked with." },
    { id:"layers",   label:"Layers",   n:2, heading:"Stack Your Layers",      hint:"Up to three waffles. Everything on top moves up with the stack." },
    { id:"scoops",   label:"Scoops",   n:3, heading:"Add Your Scoops",         hint:"Up to three scoops \u2014 mix flavours or double up." },
    { id:"sauce",    label:"Sauce",    n:4, heading:"Pick a Sauce",            hint:"One glossy drizzle, or keep it plain." },
    { id:"toppings", label:"Toppings", n:5, heading:"Pile On the Toppings",    hint:"Tap to add, then choose how much. The 3D view updates instantly." },
    { id:"review",   label:"Review",   n:6, heading:"Review Your Creation",    hint:"Check every layer, then add it to your cart." }
  ],
  burger: [
    { id:"base",     label:"Base",     n:1, heading:"Choose Your Burger",   hint:"Both burgers are veg and built fresh to order." },
    { id:"build",    label:"Stack",    n:2, heading:"Stack It Up",         hint:"Add-ons are layered into the 3D burger. They are not on the printed board, so the shop sets their price." },
    { id:"sauce",    label:"Sauce",    n:3, heading:"Pick a Sauce",         hint:"One sauce, spread inside and drizzled over the filling — or keep it plain." },
    { id:"toppings", label:"Toppings", n:4, heading:"Add Fresh Toppings",   hint:"Tap to add or remove. Every layer shows up in the 3D view." },
    { id:"review",   label:"Review",   n:5, heading:"Review Your Burger",   hint:"Check every layer, then add it to your cart." }
  ],
  sandwich: [
    { id:"base",     label:"Base",     n:1, heading:"Choose Your Sandwich", hint:"Corn cheese or veg cheese — toasted to order." },
    { id:"build",    label:"Stack",    n:2, heading:"Stack It Up",         hint:"Add-ons are layered into the 3D sandwich. They are not on the printed board, so the shop sets their price." },
    { id:"sauce",    label:"Sauce",    n:3, heading:"Pick a Sauce",         hint:"One sauce, spread inside and drizzled over the filling — or keep it plain." },
    { id:"toppings", label:"Toppings", n:4, heading:"Add Fresh Toppings",   hint:"Tap to add or remove. Every layer shows up in the 3D view." },
    { id:"review",   label:"Review",   n:5, heading:"Review Your Sandwich", hint:"Check every layer, then add it to your cart." }
  ],
  fries: [
    { id:"base",     label:"Base",     n:1, heading:"Choose Your Fries",    hint:"Classic, peri peri, or loaded with cheese — all fried to order." },
    { id:"build",    label:"Load",     n:2, heading:"Load Them Up",         hint:"Add-ons are piled onto the 3D fries. They are not on the printed board, so the shop sets their price." },
    { id:"sauce",    label:"Dips",     n:3, heading:"Pick a Dip or Drizzle", hint:"Choose one dip or drizzle on top, or keep them plain." },
    { id:"toppings", label:"Toppings", n:4, heading:"Add Finishing Touches", hint:"Tap to add or remove. Every topping lands on the 3D fries." },
    { id:"review",   label:"Review",   n:5, heading:"Review Your Fries",    hint:"Check every topping, then add it to your cart." }
  ],
  shake: [
    { id:"base",     label:"Base",     n:1, heading:"Choose Your Shake",    hint:"Fifteen classic shakes, each blended thick and chilled." },
    { id:"build",    label:"Blend",    n:2, heading:"Blend In Extras",      hint:"Extras are mixed or piled onto the 3D shake. They are not on the printed board, so the shop sets their price." },
    { id:"sauce",    label:"Drizzle",  n:3, heading:"Pick a Drizzle",       hint:"One drizzle over the top and down the glass, or keep it plain." },
    { id:"toppings", label:"Toppings", n:4, heading:"Pile On the Toppings", hint:"Tap to add or remove. The 3D shake updates instantly." },
    { id:"review",   label:"Review",   n:5, heading:"Review Your Shake",    hint:"Check every layer, then add it to your cart." }
  ],
  kulfi: [
    { id:"base",     label:"Base",     n:1, heading:"Choose Your Kulfi",    hint:"Malai or pista kulfi, served on a stick or in a clay matka." },
    { id:"build",    label:"Coating",  n:2, heading:"Coat It Your Way",     hint:"Coatings are not on the printed board, so the shop sets their price." },
    { id:"sauce",    label:"Drizzle",  n:3, heading:"Pick a Drizzle",       hint:"One drizzle over the kulfi, or keep it plain." },
    { id:"toppings", label:"Toppings", n:4, heading:"Pile On the Toppings", hint:"Tap to add or remove. The 3D kulfi updates instantly." },
    { id:"review",   label:"Review",   n:5, heading:"Review Your Kulfi",    hint:"Check every layer, then add it to your cart." }
  ],
  scoop: [
    { id:"base",     label:"Serve",    n:1, heading:"Choose How to Serve",  hint:"A paper cup or a crisp waffle cone — the scoops are priced per scoop from the board." },
    { id:"scoops",   label:"Scoops",   n:2, heading:"Add Your Scoops",      hint:"Up to three scoops — mix flavours or double up." },
    { id:"sauce",    label:"Sauce",    n:3, heading:"Pick a Sauce",         hint:"One glossy drizzle over the scoops, or keep them plain." },
    { id:"toppings", label:"Toppings", n:4, heading:"Pile On the Toppings", hint:"Tap to add or remove. The 3D view updates instantly." },
    { id:"review",   label:"Review",   n:5, heading:"Review Your Scoops",   hint:"Check every scoop, then add it to your cart." }
  ]
};
function b3stepsFor(kind){
  const k = kind && BUILD_BASES[kind] ? kind : B.kind;
  return B3_STEPS_BY_KIND[k] || B3_STEPS;
}
const B = { kind:"waffle", base:"", scoops:[], sauce:"", toppings:[], size:"Full", step:"base", serve:"", extras:[], prefs:[],
  /* waffles only: outline, how many are stacked, and portions of a topping when more than one */
  shape:"Classic", layers:1, qty:{},
  /* free choices about the look: how the sauce is poured, and where pieces were moved to */
  pour:"Classic", drips:true, place:{ s:[], t:{} } };
let b3 = null, b3raf = 0;
let b3history = [], b3future = [], b3lastAction = null;

const TOPPING_GROUPS = [
  { label:"Fruit & fresh", items:["Fresh strawberry","Mango cubes","Blueberry","Cherry"] },
  { label:"Crunch & chocolate", items:["Oreo pieces","Chocolate chunks","Chocolate chips","Crushed nuts","Pecan praline","Brownie bits","Biscoff crumb","Wafer roll","Choco sticks"] },
  { label:"Sweet & creamy", items:["Whipped cream","Mini marshmallows","Caramel pearls","Honey drizzle","Sprinkles"] }
];
const TOPPING_COLORS = {
  "Sprinkles":"#ff7f93", "Chocolate chips":"#4a2a1c", "Crushed nuts":"#d2ad74", "Wafer roll":"#c58a52",
  "Brownie bits":"#4c2e24", "Biscoff crumb":"#b97940", "Cherry":"#c9203b", "Whipped cream":"#fff6e8",
  "Honey drizzle":"#e9a324", "Choco sticks":"#3a2118", "Fresh strawberry":"#e63654", "Mango cubes":"#f6ad26",
  "Blueberry":"#3f4f8f", "Mini marshmallows":"#ffd9e2", "Caramel pearls":"#c17a27", "Pecan praline":"#b57a49", "Oreo pieces":"#2c211d", "Chocolate chunks":"#4a2716",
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
  if (/^Apple/i.test(n)) return "#d7e3a8";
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
/* what a build costs; without an argument, the one on the plate */
function buildPrice(build){
  const s = build || B, it = b3baseItem(s.kind, s.base);
  let t = it ? it.p : 0; const add = (k, n, c) => { const v = shopPrice(k, n); if (v !== null) t += v * (c || 1); };
  s.scoops.forEach(n => { const f = b3findScoop(n); if (f) t += f[1]; });
  if (s.kind === "waffle"){ if (s.shape !== "Classic") add("shape", s.shape); if (s.layers > 1) add("layer", b3layerName(s.layers)); }
  if (s.sauce) add("sauce", s.sauce);
  s.extras.forEach(n => add("extra", n));
  s.toppings.forEach(n => add("topping", n, b3qty(n, s)));
  if (b3hasSize(s.kind) && s.size !== "Full") add("size", s.size);
  return t;
}
function b3layerName(n){ return n === 1 ? "1 layer" : n + " layers"; }
/* portions of a topping: only waffles have room to choose, everything else has one */
function b3hasQty(kind){ return kind === "waffle"; }
function b3qty(name, s){ s = s || B; const v = b3hasQty(s.kind) && s.qty ? s.qty[name] : 1; return v > 1 ? Math.min(B3_MAX_QTY, Math.floor(v)) : 1; }
function b3cleanQty(raw, kind, toppings){
  const out = {}; if (b3hasQty(kind) && raw && typeof raw === "object") toppings.forEach(n => { const v = Number(raw[n]); if (v > 1) out[n] = Math.min(B3_MAX_QTY, Math.floor(v)); }); return out;
}
function buildUnpriced(){
  const out = [];
  if (B.kind === "waffle" && B.shape !== "Classic" && shopPrice("shape", B.shape) === null) out.push("shape");
  if (B.kind === "waffle" && B.layers > 1 && shopPrice("layer", b3layerName(B.layers)) === null) out.push("layers");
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
  const toppings = B.toppings.map(n => { const p = shopPrice("topping", n), c = b3qty(n); return { name:n, count:c, price:p === null ? null : p * c, pending:p === null }; });
  const pending = [], waffle = B.kind === "waffle";
  const shape = waffle ? { name:B.shape, included:B.shape === "Classic", price:B.shape === "Classic" ? 0 : shopPrice("shape", B.shape) } : null;
  const layers = waffle ? { count:B.layers, included:B.layers < 2, price:B.layers < 2 ? 0 : shopPrice("layer", b3layerName(B.layers)) } : null;
  if (shape && shape.price === null) pending.push(shape.name + " shape");
  if (layers && layers.price === null) pending.push(b3layerName(B.layers));
  if (B.sauce && saucePrice === null) pending.push(b3sauceLabel(B.sauce));
  extras.forEach(t => { if (t.pending) pending.push(t.name); });
  toppings.forEach(t => { if (t.pending) pending.push(t.name); });
  if (hasSize && B.size !== "Full" && sizePrice === null) pending.push(B.size + " portion");
  return {
    base:{ name:B.base, sub:b3baseSub(B.kind, B.base), price:basePrice }, shape:shape, layers:layers,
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
/* the kitchen sees the pour too, when it is not the usual one */
function b3pourNote(s){ return s.sauce && b3hasPour(s.kind) && s.pour && s.pour !== "Classic" ? " (" + s.pour.toLowerCase() + ")" : ""; }
function buildShortLine(build){
  const s = build || B;
  const kind = s.kind || "waffle";
  const bits = [b3baseShort(s.base) || "Dessert"];
  if (kind === "waffle" && s.shape && s.shape !== "Classic") bits.push(s.shape.toLowerCase());
  if (kind === "waffle" && s.layers > 1) bits.push(b3layerName(s.layers));
  if (s.scoops && s.scoops.length){
    const names = [];
    s.scoops.forEach(n => { if (!names.includes(n)) names.push(n); });
    bits.push(s.scoops.length + (s.scoops.length > 1 ? " scoops" : " scoop") + " (" + names.map(n => b3baseShort(n) || n).join(", ") + ")");
  }
  if (kind === "kulfi" && s.serve) bits.push(s.serve === "Matka" ? "in a matka" : "on a stick");
  if (kind !== "waffle" && kind !== "sundae" && s.extras && s.extras.length) bits.push(s.extras.join(", "));
  if (s.sauce) bits.push(b3sauceLabel(s.sauce) + b3pourNote(s));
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
    serve:B.serve || "", extras:B.extras.slice(), prefs:B.prefs.slice(),
    shape:B.shape, layers:B.layers, qty:b3cleanQty(B.qty, B.kind, B.toppings),
    pour:B.pour || "Classic", drips:B.drips !== false, place:b3cleanPlace(B.place, B.kind, B.scoops, B.toppings) };
}
function b3hasPour(kind){ return b3hasScoops(kind); }
/* positions only ever refer to pieces that are really on the plate */
function b3cleanPlace(raw, kind, scoops, toppings){
  const ok = q => Array.isArray(q) && q.length === 2 && q.every(v => typeof v === "number" && isFinite(v)) ? q.map(v => Math.round(b3clamp(v, -1.3, 1.3) * 100) / 100) : null;
  const out = { s:[], t:{} }, src = raw && typeof raw === "object" ? raw : {};
  if (kind === "waffle" && Array.isArray(src.s)) out.s = scoops.map((n, i) => ok(src.s[i]));
  if (!out.s.some(Boolean)) out.s = [];
  if (b3hasScoops(kind) && src.t && typeof src.t === "object") toppings.forEach(n => { const q = ok(src.t[n]); if (q) out.t[n] = q; });
  return out;
}
function b3cutScoop(i){ B.scoops.splice(i, 1); if (B.place && B.place.s) B.place.s.splice(i, 1); }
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
  /* builds saved or shared before shapes existed are one classic waffle */
  const shape = kind === "waffle" && B3_SHAPE_NAMES.includes(src.shape) ? src.shape : "Classic";
  const layers = kind === "waffle" ? b3clamp(Math.floor(Number(src.layers)) || 1, 1, B3_MAX_LAYERS) : 1;
  return { kind, base, scoops, sauce, toppings, size, serve, extras, prefs, shape, layers, qty:b3cleanQty(src.qty, kind, toppings),
    pour:b3hasPour(kind) && B3_POURS.includes(src.pour) ? src.pour : "Classic", drips:src.drips !== false, place:b3cleanPlace(src.place, kind, scoops, toppings) };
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
  B.place = b3cleanPlace(B.place, B.kind, B.scoops, B.toppings); B.qty = b3cleanQty(B.qty, B.kind, B.toppings);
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
const B3_POUR_ICON = (() => { const w = d => '<svg viewBox="0 0 32 24" aria-hidden="true"><path d="' + d + '"/></svg>'; return {
  Classic:w("M6 13c0-6 4-9 10-9s10 3 10 9c0 3-3 3-3 0 0-2-3-2-3 1v5c0 2-3 2-3 0v-4c0-2-3-2-3 0s-3 2-3 0-2-2-2 0-3 1-3-2z"),
  Zigzag:w("M4 19 8 5l4 14 4-14 4 14 4-14 4 14"), Swirl:w("M16 12c0-2 3-2 3 0 0 4-7 4-7 0 0-6 11-6 11 0 0 8-15 8-15 0 0-5 4-8 8-8"), Lattice:w("M5 6l12 14M12 4l13 16M21 4l6 7M27 6 15 20M20 4 7 20M11 4 5 11") }; })();
const B3_ICON = {
  back:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg>',
  go:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13M12.5 6l6 6-6 6"/></svg>',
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
  hand:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12.5V5.2a1.6 1.6 0 0 1 3.2 0v5.3l5 .9a2.4 2.4 0 0 1 2 2.8l-.7 4a3.6 3.6 0 0 1-3.6 3h-2.6a4 4 0 0 1-3.2-1.6L5.6 15a1.5 1.5 0 0 1 2.3-1.9z"/><path d="M5.2 6.8a5.6 5.6 0 0 1 10.8 0"/></svg>',
  dice:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="9" cy="9" r="1.2" fill="currentColor" stroke="none"/><circle cx="15" cy="15" r="1.2" fill="currentColor" stroke="none"/><circle cx="15" cy="9" r="1.2" fill="currentColor" stroke="none"/><circle cx="9" cy="15" r="1.2" fill="currentColor" stroke="none"/></svg>',
  heart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 20s-7-4.35-7-9.5A4.1 4.1 0 0 1 12 7.6 4.1 4.1 0 0 1 19 10.5C19 15.65 12 20 12 20z"/></svg>',
  link:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  expand:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V6a2 2 0 0 1 2-2h3M15 4h3a2 2 0 0 1 2 2v3M20 15v3a2 2 0 0 1-2 2h-3M9 20H6a2 2 0 0 1-2-2v-3"/></svg>',
  shrink:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4v3a2 2 0 0 1-2 2H4M20 9h-3a2 2 0 0 1-2-2V4M15 20v-3a2 2 0 0 1 2-2h3M4 15h3a2 2 0 0 1 2 2v3"/></svg>',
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

/* header (index.html) > dish picker > 3D stage > steps > the ingredient carousel. Review has the total and Add to Cart. */
function buildSkeleton(){
  const tool = (act, icon, label, title) => '<button type="button" data-b3action="' + act + '" aria-label="' + title + '" title="' + title + '">' + icon + '<span>' + label + '</span></button>';
  const mini = (act, icon, title) => '<button type="button" class="b3mini" data-b3action="' + act + '" aria-label="' + title + '" title="' + title + '">' + icon + '</button>';
  return '<div class="b3switch" role="group" aria-label="What are you building?">' +
      B3_KIND_ORDER.map(k => '<button type="button" data-kind="' + k + '" aria-pressed="' + (k === B.kind) + '"' + (k === B.kind ? ' class="on"' : '') + '>' + b3th(b3baseThumb(k, BUILD_BASES[k][0])) + '<span>' + esc(B3_KINDS[k].label) + '</span></button>').join("") +
    '</div>' +
    '<div class="b3stage" id="b3stagehost">' +
      '<span class="b3live">' + B3_ICON.view + 'Live 3D Dessert Studio</span>' +
      '<div class="b3tools" role="toolbar" aria-label="3D view controls">' +
        tool("serve", B3_ICON.play, "Serve", "Present your dessert") + tool("photo", B3_ICON.photo, "Photo", "Save a photo of your build") +
        tool("view", B3_ICON.view, "3D View", "Camera angle 1 of 3") + tool("reset", B3_ICON.reset, "Reset", "Reset camera view") + '</div>' +
      '<div class="b3corner l">' + mini("expand", B3_ICON.expand, "Full view") + mini("spin", B3_ICON.pause, "Pause auto-spin") + '</div>' +
      '<div class="b3dots" role="group" aria-label="Camera angle">' + ["Classic view", "Closer look", "Low angle"].map((n, i) => '<button type="button" data-view="' + i + '" aria-label="' + n + '" aria-pressed="' + !i + '"' + (i ? "" : ' class="on"') + '></button>').join("") + '</div>' +
      '<div class="b3corner r" role="group" aria-label="Build history">' + mini("undo", B3_ICON.undo, "Undo last change") + mini("redo", B3_ICON.redo, "Redo change") + '</div>' +
      '<div class="b3hint" id="b3hint"></div>' +
      '<div class="b3sel" id="b3sel" role="group" aria-label="Selected piece" hidden></div>' +
      '<div class="b3load" role="status"><i></i>Warming up the waffle iron</div>' +
    '</div>' +
    '<div class="b3panel">' +
      '<div class="b3steps" role="tablist" aria-label="Customise steps" id="b3steps"></div>' +
      '<div class="b3head"><h2 id="b3title"></h2><span id="b3count"></span></div>' +
      '<div class="b3order" id="b3order" hidden><div class="b3price"><small>Total incl. taxes</small><b id="b3total"></b></div>' +
        '<button type="button" class="b3addbtn" id="b3add">' + B3_ICON.bag + '<span>Add to Cart</span></button></div>' +
      '<div class="b3stepscroll" id="b3stepscroll"><div id="b3stepbody" role="tabpanel"></div>' +
        '<p class="b3note" id="b3note"></p></div>' +
    '</div>';
}

/* Card pictures: rendered from the studio's own 3D models, so a card shows what lands on the
   dish. If a file is missing the colour chip stays. */
function b3slug(n){ return String(n || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
function b3th(file){ return '<img class="b3th" src="thumbs/' + file + '.webp" alt="" loading="lazy" decoding="async" onerror="this.remove()">'; }
/* fetch the pictures of the next steps while he is still choosing, so no card opens empty */
let b3thKind = "";
function b3warmThumbs(){
  if (b3thKind === B.kind) return;
  const kind = b3thKind = B.kind;
  setTimeout(() => {
    if (B.kind !== kind) return;
    const tops = B3_KIND_TOPPINGS[kind] || [].concat(...TOPPING_GROUPS.map(g => g.items)).filter(extraOn);
    const files = BUILD_BASES[kind].map(n => b3baseThumb(kind, n)).concat(
      b3hasScoops(kind) ? b3scoopFlavors(kind).map(x => "scoop-" + b3slug(x[0])) : [], (B3_EXTRAS[kind] || []).map(b3extraThumb),
      b3saucesFor(kind).map(x => "sauce-" + b3slug(x[0])), tops.map(n => "top-" + b3slug(n)),
      kind === "waffle" ? B3_SHAPE_NAMES.map(n => "shape-" + b3slug(n)).concat([1, 2, 3].map(n => "layers-" + n), B3_COMBOS.map(c => "combo-" + b3slug(c.name))) : []);
    files.forEach(f => { new Image().src = "thumbs/" + f + ".webp"; });
  }, 900);
}
function b3baseThumb(kind, name){ return "base-" + kind + "-" + b3slug(name); }
function b3extraThumb(name){ return (/^(Jalape|Crispy onion)/.test(name) ? "top-" : "extra-") + b3slug(name); }
function b3tileHTML(attr, name, on, col, file, price){
  return '<button type="button" class="b3topping' + (file ? "" : " plain") + (on ? " on" : "") + '" data-' + attr + '="' + esc(name) + '" aria-pressed="' + on + '">' + (file ? b3th(file) : "") +
    '<span class="sw" style="--tc:' + col + '" aria-hidden="true"></span><span class="tn">' + esc(name) + '</span>' +
    (price === undefined ? "" : '<small class="tp">' + (price === null ? "Shop sets price" : "+" + money0(price)) + '</small>') + (on ? '<span class="tick">\u2713</span>' : '') + '</button>';
}

function b3stepIndex(step){ const i = b3stepsFor(B.kind).findIndex(s => s.id === step); return i < 0 ? 0 : i; }
/* the heading of a step sits above the choices (b3paintTop); this is the line of help under it */
function b3stepHead(stepId, subOverride){
  return '<p class="b3lead">' + esc(subOverride || b3stepsFor(B.kind)[b3stepIndex(stepId)].hint) + '</p>';
}

const B3_BASE_HINT = {
  waffle: "Pick a shape, then the flavour it is baked and filled with. The 3D waffle is rebuilt as you tap.",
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
  const tabs = [], cars = [], notes = [], add = (id, tab, label, mode, cards) => { tabs.push([id, tab]); cars.push(b3carHTML(id, label, mode, cards)); };
  if (B.kind === "waffle")
    add("shape", "Shape", "Waffle shape", "pick", B3_SHAPE_NAMES.map(n => b3optCard("shape", n, n, B.shape === n, "shape-" + b3slug(n), n === "Classic" ? 0 : shopPrice("shape", n), B3_SHAPE_NOTE[n])));
  add("base", B.kind === "waffle" ? "Flavour" : B.kind === "scoop" ? "Cup or cone" : B3_KINDS[B.kind].label, B.kind === "waffle" ? "Waffle flavour" : "Base", "pick", bases.map(n => {
    const it = b3baseItem(B.kind, n);
    return '<button type="button" class="b3basecard' + (n === B.base ? " on" : "") + '" data-base="' + esc(n) + '" aria-pressed="' + (n === B.base) + '">' + b3th(b3baseThumb(B.kind, n)) +
      '<span class="tx"><b>' + esc(b3baseShort(n)) + '</b><small><span class="bp">' + (it ? money0(it.p) : "\u2014") + '</span></small></span></button>';
  }));
  if (b3hasSize(B.kind)){
    add("size", "Portion", "Portion size", "pick", SIZES.slice().reverse().map(n => {
      const p = n === "Full" ? null : shopPrice("size", n);
      const note = n === "Full" ? "Regular serve" : p === null ? "Shop sets price" : "+" + money0(p);
      return '<button type="button" class="b3sizecard' + (B.size === n ? " on" : "") + '" data-size="' + esc(n) + '" aria-pressed="' + (B.size === n) + '">' + b3th(b3baseThumb(B.kind, B.base)) +
        '<span class="tx"><b>' + esc(n) + ' portion</b><small>' + esc(note) + '</small></span></button>';
    }));
    notes.push('<p class="b3mininote" data-b3halfnote' + (B.size === "Half" && shopPrice("size", "Half") === null ? "" : " hidden") + '>Half portions are a smaller serve. The shop confirms the half-portion price at the counter.</p>');
  }
  const serves = b3serveFor(B.kind);
  if (serves.length){
    const serveCopy = { Stick:{ label:"On a stick", sub:"Wooden stick" }, Matka:{ label:"In a matka", sub:"Clay pot" } };
    add("serve", "Served", "How should we serve it?", "pick", serves.map(n => {
      const c = serveCopy[n] || { label:n, sub:"" };
      return '<button type="button" class="b3sizecard' + (B.serve === n ? " on" : "") + '" data-serve="' + esc(n) + '" aria-pressed="' + (B.serve === n) + '">' + b3th(n === "Matka" ? "serve-matka" : b3baseThumb(B.kind, B.base)) +
        '<span class="tx"><b>' + esc(c.label) + '</b><small>' + esc(c.sub) + '</small></span></button>';
    }));
    notes.push('<p class="b3mininote">Both serves use the same kulfi price. The matka is a clay pot you can scrape clean; the stick keeps things neat.</p>');
  }
  /* a popular build replaces the whole dessert, so it is never picked by swiping past it, only by a tap */
  if (B.kind === "waffle") add("combo", "\u2605 Popular", "Popular builds", "tap", B3_COMBOS.map((c, i) => { const st = b3comboState(c);
    return b3optCard("combo", String(i), c.name, b3isBuild(st), "combo-" + b3slug(c.name), "from " + money0(buildPrice(st)), c.note); }));
  html += b3tabsHTML(tabs) + cars.join("") + notes.join("");
  html += '<p class="b3mininote">' + (B.kind === "waffle" || B.kind === "sundae"
    ? "Switching between waffle and sundae keeps your sauce and toppings but clears the scoops, so you get a clean start."
    : "Switching to another type keeps your sauce and toppings only where they still apply.") + '</p>';
  return html;
}

const B3_SHAPE_NOTE = { Classic:"Square, crisp ridges", Belgian:"Thick, deep pockets", Round:"Full round iron", Heart:"Baked in a heart" };
/* a picture card for one choice. price: 0 = included, null = not set by the shop, text = shown as is */
function b3optCard(attr, val, name, on, file, price, note){
  return '<button type="button" class="b3basecard b3opt' + (on ? " on" : "") + '" data-' + attr + '="' + esc(val) + '" aria-pressed="' + on + '"' + (note ? ' title="' + esc(note) + '"' : "") + '>' + b3th(file) +
    '<span class="tx"><b>' + esc(name) + '</b><small><span class="bp">' + (typeof price === "string" ? price : price === null ? "Shop sets price" : price ? "+" + money0(price) : "Included") + '</span></small></span></button>';
}
function b3stepLayersHTML(){
  const note = ["One waffle on the plate", "Two waffles, filled in between", "Three waffles, a proper tower"];
  const cards = [];
  for (let n = 1; n <= B3_MAX_LAYERS; n++) cards.push(b3optCard("layers", String(n), n === 1 ? "1 Layer" : n + " Layers", B.layers === n, "layers-" + n, n === 1 ? 0 : shopPrice("layer", b3layerName(n)), note[n - 1]));
  return b3stepHead("layers") + b3carHTML("layers", "Layers", "pick", cards) + '<p class="b3mininote b3show">Filled with your waffle\u2019s own spread. Whipped cream, strawberries and blueberries you add as toppings also go between the layers.</p>';
}
/* one tap back and forth between two builds must light the right card */
function b3isBuild(st){ const a = b3snapshot(); return ["kind","base","shape","layers","scoops","sauce","toppings","qty","size"].every(k => JSON.stringify(a[k]) === JSON.stringify(st[k])); }

/* flavour chip in the same two colours, and the same bits, as the 3D scoop */
function b3swatch(name, hex){
  const f = b3flavour(name), q = f.inc[0][1][0];
  return "--fc:" + hex + ";--fa:" + b3hex(f.a) + ";--fb:" + b3hex(f.b) + ";--fi:" + b3hex(q);
}
function b3slotsHTML(){
  let html = '<div class="b3slots" aria-label="Selected scoops">';
  for (let i = 0; i < 3; i++){
    const n = B.scoops[i];
    if (!n) html += '<span class="b3slot empty" aria-hidden="true">+</span>';
    else {
      const f = b3findScoop(n) || ["", 0, "#f6c454"];
      html += '<button type="button" class="b3slot" data-scoop-slot="' + i + '" style="' + b3swatch(n, f[2]) + '" aria-label="Remove ' + esc(n) + ' scoop" title="Remove ' + esc(n) + '">' +
        '<span class="slotx">\u00d7</span></button>';
    }
  }
  html += '<div class="b3slotinfo"><b>' + B.scoops.length + ' of 3 scoops</b><small>' +
    (B.scoops.length ? (B.scoops.length >= 3 ? "Full house \u2014 tap one to swap it out" : "Tap here to remove. Tap in 3D to move") : "Use + below to add your first scoop") +
    '</small></div></div>';
  return html;
}

function b3stepScoopsHTML(){
  const counts = {};
  B.scoops.forEach(n => { counts[n] = (counts[n] || 0) + 1; });
  const atMax = B.scoops.length >= 3;
  let html = b3stepHead("scoops") + b3slotsHTML();
  html += b3carHTML("scoops", "Scoop flavours", "tap", b3scoopFlavors(B.kind).map(s => {
    const c = counts[s[0]] || 0;
    return '<div class="b3flavor' + (c ? " has" : "") + '" style="' + b3swatch(s[0], s[2]) + '">' + b3th("scoop-" + b3slug(s[0])) +
      '<span class="sw" style="' + b3swatch(s[0], s[2]) + '" aria-hidden="true"></span>' +
      '<span class="fi"><b class="fn">' + esc(s[0]) + '</b><span class="fp">+' + money0(s[1]) + '</span></span>' +
      '<span class="stp">' +
        '<button type="button" class="b3stpbtn" data-scoop-remove="' + esc(s[0]) + '"' + (c ? "" : " disabled") + ' aria-label="Remove one ' + esc(s[0]) + ' scoop">\u2212</button>' +
        '<b class="cnt' + (c > 1 ? "" : " one") + '" aria-label="' + c + ' selected">' + c + '</b>' +
        '<button type="button" class="b3stpbtn add" data-scoop-add="' + esc(s[0]) + '"' + (atMax ? ' aria-disabled="true"' : "") + ' aria-label="Add one ' + esc(s[0]) + ' scoop">+</button>' +
      '</span></div>';
  }));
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
  const mark = (btn, on) => { btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", String(on)); };
  box.querySelectorAll("[data-shape]").forEach(btn => mark(btn, btn.dataset.shape === B.shape));
  box.querySelectorAll("[data-combo]").forEach(btn => mark(btn, b3isBuild(b3comboState(B3_COMBOS[+btn.dataset.combo]))));
  box.querySelectorAll("[data-size]").forEach(btn => {
    const on = btn.dataset.size === B.size;
    btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", String(on));
  });
  box.querySelectorAll("[data-serve]").forEach(btn => {
    const on = btn.dataset.serve === B.serve;
    btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", String(on));
  });
  box.querySelectorAll('[data-size] .b3th,[data-serve="Stick"] .b3th').forEach(img => {
    const src = "thumbs/" + b3baseThumb(B.kind, B.base) + ".webp"; if (img.getAttribute("src") !== src) img.src = src;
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
    if (cnt){ cnt.textContent = String(c); cnt.classList.toggle("one", c < 2); cnt.setAttribute("aria-label", c + " selected"); }
    const add = row.querySelector("[data-scoop-add]"); if (add){ if (atMax) add.setAttribute("aria-disabled", "true"); else add.removeAttribute("aria-disabled"); }
    const rem = row.querySelector("[data-scoop-remove]"); if (rem) rem.disabled = c === 0;
  });
  const msg = box.querySelector(".b3maxmsg");
  if (msg) msg.textContent = atMax ? "3 scoops is the limit. Remove one to try another flavour." : "Prices are per scoop. Tap + to add up to three.";
  return true;
}
function b3syncLayersInPlace(){
  const L = $("b3stepbody") ? $("b3stepbody").querySelectorAll("[data-layers]") : []; L.forEach(btn => { const on = +btn.dataset.layers === B.layers; btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", String(on)); }); return L.length > 0;
}
function b3syncToppingsInPlace(){
  const box = $("b3stepbody"); if (!box) return false;
  box.querySelectorAll(".b3qty").forEach(el => { const n = el.dataset.for; el.hidden = !B.toppings.includes(n); el.innerHTML = b3qtyHTML(n); });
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
  const pw = box.querySelector(".b3pours");
  if (pw){
    pw.classList.toggle("off", !B.sauce);
    pw.querySelectorAll("[data-pour]").forEach(btn => { const on = btn.dataset.pour === B.pour; btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", String(on)); });
    const sw = pw.querySelector("[data-drips]"); if (sw) sw.setAttribute("aria-checked", String(B.drips !== false));
  }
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
  const drink = b3prefKey(kind) === "drink", tabs = [], cars = [];
  if (extras.length){
    tabs.push(["extra", "Add-ons"]);
    cars.push(b3carHTML("extra", "Add-ons", "tap", extras.map(n => b3tileHTML("extra", n, B.extras.includes(n), B3_EXTRA_COLORS[n] || "#d9b382", b3extraThumb(n), shopPrice("extra", n)))));
  }
  if (prefs.length){
    tabs.push(["pref", drink ? "Make it your way" : "Kitchen notes"]);
    cars.push(b3carHTML("pref", drink ? "Make it your way" : "Kitchen preferences", "tap", prefs.map(n => b3tileHTML("pref", n, B.prefs.includes(n), "#e0a93b", ""))));
  }
  html += b3tabsHTML(tabs) + cars.join("");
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
  /* how it is poured, and whether it drips; free, and only once there is a sauce */
  if (b3hasPour(kind))
    html += '<div class="b3opts b3pours' + (B.sauce ? "" : " off") + '" role="group" aria-label="How should it be poured?">' + B3_POURS.map(n =>
      '<button type="button" class="b3pour' + (B.pour === n ? " on" : "") + '" data-pour="' + n + '" aria-pressed="' + (B.pour === n) + '">' + B3_POUR_ICON[n] + '<span>' + n + '</span></button>').join("") +
      (kind === "scoop" ? "" : '<button type="button" class="b3switchrow" data-drips="1" role="switch" aria-checked="' + (B.drips !== false) + '" aria-label="' + (kind === "waffle" ? "Let it drip over the edge" : "Let it run down the glass") + '"><span>Drips</span><i></i></button>') + '</div>';
  html += b3carHTML("sauce", isFries ? "Dips" : "Sauces", "pick", opts.map(o => {
    const on = B.sauce === o.name;
    return '<button type="button" class="b3sauce' + (on ? " on" : "") + '" data-sauce="' + esc(o.name) + '" aria-pressed="' + on + '">' + (o.name ? b3th("sauce-" + b3slug(o.name)) : "") +
      '<span class="sw' + (o.name ? "" : " none") + '"' + (o.name ? ' style="--sc:' + o.hex + '"' : "") + ' aria-hidden="true"></span>' +
      '<span class="tx"><b>' + esc(o.label) + '</b><small>' + esc(o.sub) + '</small></span>' +
      '</button>';
  }));
  html += '<p class="b3mininote">' + (isFries ? "Dips" : "Sauces") + ' without a listed price are flagged in your review and confirmed by the shop at the counter.</p>';
  return html;
}

function b3qtyHTML(n){
  const c = b3qty(n);
  return '<button type="button" data-top-less="' + esc(n) + '" aria-label="' + (c > 1 ? "Less " : "Remove ") + esc(n) + '">\u2212</button><b' + (c > 1 ? "" : ' class="one"') + ' aria-label="' + c + (c > 1 ? " portions" : " portion") + '">' + c + '</b><button type="button" data-top-more="' + esc(n) + '"' + (c >= B3_MAX_QTY ? ' aria-disabled="true"' : "") + ' aria-label="More ' + esc(n) + '">+</button>';
}
function b3stepToppingsHTML(){
  const kind = B.kind;
  const oldHint = "Tap to add or remove. Everything you pick is placed in 3D and listed in your review.";
  let html = b3stepHead("toppings", B3_KIND_TOPPINGS[kind] ? null : oldHint);
  const biteTops = B3_KIND_TOPPINGS[kind];
  if (biteTops){
    return html + b3carHTML("toppings", kind === "fries" ? "Finishing touches" : "Fresh toppings", "tap",
      biteTops.map(n => b3tileHTML("topping", n, B.toppings.includes(n), TOPPING_COLORS[n] || "#d9b382", "top-" + b3slug(n), shopPrice("topping", n))));
  }
  const cards = [], jumps = [];
  TOPPING_GROUPS.forEach(g => {
    const items = g.items.filter(extraOn);
    if (!items.length) return;
    jumps.push([cards.length, g.label]);
    items.forEach(n => { const on = B.toppings.includes(n), tile = b3tileHTML("topping", n, on, TOPPING_COLORS[n] || "#d9b382", "top-" + b3slug(n), shopPrice("topping", n));
      cards.push(b3hasQty(kind) ? '<div class="b3cell">' + tile + '<span class="b3qty" data-for="' + esc(n) + '"' + (on ? "" : " hidden") + '>' + b3qtyHTML(n) + '</span></div>' : tile); });
  });
  html += '<div class="b3opts b3jumps" role="group" aria-label="Topping groups">' + jumps.map(j => '<button type="button" data-jump="' + j[0] + '">' + esc(j[1]) + '</button>').join("") + '</div>';
  html += b3carHTML("toppings", "Toppings", "tap", cards);
  return html;
}

function b3stepReviewHTML(){
  const d = buildBreakdown(), kind = B.kind, isFries = kind === "fries";
  /* price: number, null = the shop has not set it, text = shown as is */
  const line = (file, label, name, price) => '<div class="b3rline">' + (file ? b3th(file) : '<span class="b3th"></span>') + '<span class="rl"><small>' + label + '</small>' + esc(name) + '</span>' +
    (price === null ? '<span class="rp pending">Shop sets price</span>' : '<span class="rp">' + (typeof price === "string" ? price : money0(price)) + '</span>') + '</div>';
  const times = n => n > 1 ? " \u00d7 " + n : "";
  let html = '<div class="b3review">';
  html += line(b3baseThumb(kind, B.base), "Base", d.base.name, kind === "scoop" ? "Included" : d.base.price);
  if (d.shape) html += line("shape-" + b3slug(d.shape.name), "Shape", d.shape.name, d.shape.included ? "Included" : d.shape.price);
  if (d.layers) html += line("layers-" + d.layers.count, "Layers", ["", "Single waffle", "Double layer", "Triple layer"][d.layers.count], d.layers.included ? "Included" : d.layers.price);
  if (d.serve) html += line(d.serve === "Matka" ? "serve-matka" : b3baseThumb(kind, B.base), "Serve", d.serve === "Matka" ? "In a clay matka" : "On a stick", "Included");
  if (d.hasSize && d.size.name !== "Full") html += line("", "Portion", "Half portion", d.size.price);
  d.scoops.forEach(s => { html += line("scoop-" + b3slug(s.name), "Scoop" + times(s.count), s.name, s.price); });
  d.extras.forEach(t => { html += line(b3extraThumb(t.name), "Add-on", t.name, t.price); });
  if (d.sauce) html += line("sauce-" + b3slug(d.sauce.name), isFries ? "Dip" : "Sauce", isFries ? d.sauce.name : b3sauceLabel(d.sauce.name), d.sauce.price);
  d.toppings.forEach(t => { html += line("top-" + b3slug(t.name), "Topping" + times(t.count), t.name, t.price); });
  const none = []; if (b3hasScoops(kind) && !d.scoops.length) none.push("scoops"); if (!d.sauce) none.push(isFries ? "dip" : "sauce"); if (!d.toppings.length) none.push("toppings");
  if (none.length) html += '<p class="b3none">No ' + none.join(", ").replace(/, ([^,]*)$/, " or $1") + ' added</p>';
  if (d.prefs.length) html += line("", "Kitchen notes", d.prefs.join(" \u00b7 "), "Free");
  /* the same bill the cart and the counter work out; the total itself stands beside Add to Cart */
  const b = bill([{ price:d.total, qty:1 }]), sum = (n, v) => '<div class="b3bill"><span>' + n + '</span><span>' + v + '</span></div>';
  html += '<div class="b3bills">' + sum("Subtotal", money(b.sub)) + sum("CGST 2.5%", money(b.cgst)) + sum("SGST 2.5%", money(b.sgst)) + (b.roundoff ? sum("Round off", (b.roundoff > 0 ? "+" : "\u2212") + money(Math.abs(b.roundoff))) : "") + '</div>';
  if (d.pending.length)
    html += '<div class="b3pending">' + esc(d.pending.join(", ")) + (d.pending.length > 1 ? " need" : " needs") + ' a shop price. They are not included in the total yet and will be confirmed at the counter.</div>';
  html += '</div>';
  html += '<div class="b3reviewbtns">' +
    '<button type="button" class="b3actbtn" data-b3action="save" title="Save this build on this device">' + B3_ICON.heart + '<span>Save</span></button>' +
    '<button type="button" class="b3actbtn" data-b3action="share" title="Copy a link to this build">' + B3_ICON.link + '<span>Share</span></button>' +
    '<button type="button" class="b3actbtn" data-b3action="surprise" title="Randomly build a dessert">' + B3_ICON.dice + '<span>Surprise me</span></button>' +
    '</div>';
  return html + '<button type="button" class="b3linkbtn" data-b3action="clearall">Start over with a plain base</button>';
}

function b3paintStepBody(){
  const box = $("b3stepbody"); if (!box) return;
  if (B.step === "build") box.innerHTML = b3stepBuildHTML();
  else if (B.step === "layers") box.innerHTML = b3stepLayersHTML();
  else if (B.step === "scoops" && b3hasScoops(B.kind)) box.innerHTML = b3stepScoopsHTML();
  else if (B.step === "sauce") box.innerHTML = b3stepSauceHTML();
  else if (B.step === "toppings") box.innerHTML = b3stepToppingsHTML();
  else if (B.step === "review") box.innerHTML = b3stepReviewHTML();
  else { B.step = "base"; box.innerHTML = b3stepBaseHTML(); }
  b3carSetup();
}

/* ============================================================
   The ingredient carousel
   Cards stand on a drum that is turned by swiping, dragging, the arrow keys or a tap on a side card.
   mode "pick": one choice, and the card in front is it. It is chosen when the drum comes to rest, through
                the same button a tap uses, so 3D, price, undo and cart follow as they always did.
   mode "tap":  any number of choices. Turning only looks; a tap on the front card adds or removes.
   ============================================================ */
const b3carLeft = {}, b3tabLeft = {};   /* where each drum and tab was left, by dish */
const B3_CAR = { side:.96, pull:190, damp:23, flick:.17, reach:5 };   /* first neighbour's distance in card widths, spring, throw of a flick, most cards per flick */
const b3carRO = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(L => L.forEach(e => { if (e.target._c) b3carMeasure(e.target._c); }));
const b3mod = (a, n) => ((a % n) + n) % n;

function b3carHTML(group, label, mode, cards){
  const turn = (d, name, path) => '<button type="button" class="b3turn" data-turn="' + d + '" aria-label="' + name + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg></button>';
  return '<div class="b3carwrap" data-group="' + group + '"><div class="b3car" data-mode="' + mode + '" role="group" aria-roledescription="carousel" aria-label="' + esc(label) + '">' +
    cards.map(c => '<div class="b3c">' + c + '</div>').join("") + '</div>' +
    '<div class="b3cdots">' + turn(-1, "Previous", "M15 5l-7 7 7 7") + cards.map(() => '<i></i>').join("") + turn(1, "Next", "M9 5l7 7-7 7") + '</div></div>';
}
/* a step with more than one kind of choice shows one drum at a time */
function b3tabsHTML(tabs){
  return tabs.length < 2 ? "" : '<div class="b3opts b3tabs" role="group" aria-label="What to choose">' + tabs.map(t => '<button type="button" data-tab="' + t[0] + '">' + esc(t[1]) + '</button>').join("") + '</div>';
}
function b3tabShow(group){
  const box = $("b3stepbody"), key = B.kind + "/" + B.step, tabs = Array.from(box.querySelectorAll("[data-tab]"));
  if (!tabs.length) return;
  if (!tabs.some(t => t.dataset.tab === group)) group = tabs[0].dataset.tab;
  b3tabLeft[key] = group;
  tabs.forEach(t => { const on = t.dataset.tab === group; t.classList.toggle("on", on); t.setAttribute("aria-pressed", String(on)); });
  box.querySelectorAll(".b3carwrap").forEach(w => { w.hidden = w.dataset.group !== group; if (!w.hidden) b3carMeasure(w.firstChild._c); });
}

const b3carChosen = c => c.cards.findIndex(x => x.querySelector(".on,.has"));
function b3carSetup(){
  const box = $("b3stepbody");
  box.querySelectorAll(".b3car").forEach(el => {
    const cards = Array.from(el.children), n = cards.length, key = B.kind + "/" + el.parentNode.dataset.group;
    const c = el._c = { el, cards, n, key, pick:el.dataset.mode === "pick", loop:n > 2, dots:el.nextSibling.querySelectorAll("i"), pos:0, to:0, v:0, raf:0, mid:-1, w:0, drag:null, ended:-1e4, wait:false };
    const on = b3carChosen(c), left = b3carLeft[key];
    c.pos = c.to = !c.pick && left < n ? left : Math.max(0, on);
    b3carWire(c); b3carMeasure(c);
    if (b3carRO) b3carRO.observe(el);
  });
  b3tabShow(b3tabLeft[B.kind + "/" + B.step]);
}
function b3carMeasure(c){
  c.w = c.cards[0].offsetWidth; if (!c.w) return;
  /* wide panels spread the far cards out, narrow ones tuck them behind */
  c.far = Math.max(.5, Math.min(.8, (c.el.clientWidth / 2 - c.w * 1.15) / (c.w * 1.4)));
  b3carPaint(c);
}
function b3carPaint(c){
  const W = c.w;
  c.cards.forEach((card, i) => {
    let d = i - c.pos; if (c.loop) d -= Math.round(d / c.n) * c.n;
    const a = Math.abs(d), near = Math.min(a, 1), out = Math.max(0, a - 1);
    /* cards come round the back of the drum, so they fade before they change sides */
    const show = Math.min(1, c.loop ? (c.n / 2 - a) / .45 : 1, (3.6 - a) / .5);
    card.style.visibility = show > .02 ? "visible" : "hidden";
    if (show <= .02) return;
    const x = Math.sign(d) * W * (B3_CAR.side * near + c.far * out), z = -W * (.95 * near + .55 * out), r = Math.sign(d) * (30 * near + 9 * Math.min(out, 2));
    card.style.transform = "translate(-50%,-50%) translate3d(" + x.toFixed(1) + "px,0," + z.toFixed(1) + "px) rotateY(" + r.toFixed(1) + "deg)";
    card.style.zIndex = 100 - Math.round(a * 10);
    card.style.opacity = show.toFixed(2);
    card.style.setProperty("--back", Math.min(1, near * .6 + out * .4).toFixed(2));
  });
  const mid = b3mod(Math.round(c.pos), c.n);
  if (mid === c.mid) return;
  c.mid = mid;
  c.cards.forEach((card, i) => { card.classList.toggle("mid", i === mid); card.querySelectorAll("button").forEach(b => { b.tabIndex = i === mid ? 0 : -1; }); });
  c.dots.forEach((d, i) => d.classList.toggle("on", i === mid));
  const jumps = Array.from(c.el.closest("#b3stepbody").querySelectorAll("[data-jump]")), at = jumps.filter(j => +j.dataset.jump <= mid).pop();
  jumps.forEach(j => j.classList.toggle("on", j === at));
}
/* turn to a place on the drum. choose: a "pick" drum takes the card it stops at */
function b3carGo(c, to, choose){
  c.to = c.loop ? to : Math.max(0, Math.min(c.n - 1, to));
  c.wait = !!choose && c.pick;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches){ c.pos = c.to; c.v = 0; }
  if (!c.raf){ c.last = 0; c.raf = requestAnimationFrame(t => b3carStep(c, t)); }
}
function b3carStep(c, t){
  c.raf = 0;
  if (!c.el.isConnected) return;
  let dt = c.last ? Math.min(.05, (t - c.last) / 1000) : 1 / 60; c.last = t;
  for (; dt > 0; dt -= 1 / 120){ const h = Math.min(dt, 1 / 120); c.v += ((c.to - c.pos) * B3_CAR.pull - c.v * B3_CAR.damp) * h; c.pos += c.v * h; }
  const rest = Math.abs(c.to - c.pos) < .003 && Math.abs(c.v) < .03;
  if (rest){ c.pos = c.to = c.loop ? b3mod(c.to, c.n) : c.to; c.v = 0; b3carLeft[c.key] = c.pos; }
  b3carPaint(c);
  if (!rest) c.raf = requestAnimationFrame(q => b3carStep(c, q));
  if (c.wait && Math.abs(c.to - c.pos) < .03 && Math.abs(c.v) < .5) b3carTake(c);
}
/* choose the card in front, through its own button */
function b3carTake(c){
  c.wait = false;
  const btn = c.cards[b3mod(c.to, c.n)].querySelector("button");
  if (!btn.classList.contains("on")) btn.click();
}
/* another button was pressed while a drum was still turning: its choice counts first */
function b3carFlush(){ document.querySelectorAll("#b3stepbody .b3car").forEach(el => { if (el._c && el._c.wait) b3carTake(el._c); }); }
/* undo, popular builds and saved builds change the choice from outside: turn to it */
function b3carSync(){
  $("b3stepbody").querySelectorAll(".b3car").forEach(el => {
    const c = el._c; if (!c || !c.pick || c.drag) return;
    const on = b3carChosen(c), at = b3mod(c.to, c.n);
    if (on >= 0 && on !== at) b3carGo(c, c.to + b3carGap(c, on - at));
  });
}
const b3carGap = (c, d) => c.loop ? d - Math.round(d / c.n) * c.n : d;
function b3carTo(group, i){
  const w = document.querySelector('#b3stepbody [data-group="' + group + '"]'), c = w && w.firstChild._c;
  if (c && i >= 0) b3carGo(c, c.to + b3carGap(c, i - b3mod(c.to, c.n)), true);
}
/* the arrows under the drum, and the topping groups on wide screens */
function b3carButton(btn){
  if (btn.dataset.jump !== undefined){ b3carTo("toppings", +btn.dataset.jump); return; }
  const c = btn.closest(".b3carwrap").firstChild._c; b3carGo(c, c.to + +btn.dataset.turn, true);
}
function b3carWire(c){
  const el = c.el, stop = e => { e.stopPropagation(); e.preventDefault(); };
  el.addEventListener("pointerdown", e => { if (e.isPrimary && e.button === 0) c.drag = { id:e.pointerId, x:e.clientX, y:e.clientY, t:e.timeStamp, on:false }; });
  el.addEventListener("pointermove", e => {
    const g = c.drag; if (!g || e.pointerId !== g.id) return;
    if (!g.on){
      if (Math.abs(e.clientX - g.x) < 7 || Math.abs(e.clientX - g.x) < Math.abs(e.clientY - g.y)) return;
      g.on = true; g.x += Math.sign(e.clientX - g.x) * 7; g.from = c.pos; g.log = [[g.t, c.pos]]; c.wait = false; c.v = 0;
      cancelAnimationFrame(c.raf); c.raf = 0; el.classList.add("drag");
      try{ el.setPointerCapture(e.pointerId); }catch(err){}
    }
    let p = g.from - (e.clientX - g.x) / (c.w * B3_CAR.side);
    if (!c.loop){ const q = Math.max(0, Math.min(c.n - 1, p)); p = q + (p - q) * .3; }   /* the ends give a little */
    c.pos = p; g.log.push([e.timeStamp, p]); if (g.log.length > 12) g.log.shift();
    b3carPaint(c);
  });
  const up = e => {
    const g = c.drag; if (!g || e.pointerId !== g.id) return;
    c.drag = null; if (!g.on) return;
    el.classList.remove("drag"); c.ended = e.timeStamp;
    /* speed over the last 90ms, or over the last two samples when the phone drops frames; none if he stopped first */
    const n = g.log.length, b = g.log[n - 1], a = g.log.find((s, i) => i === n - 2 || b[0] - s[0] < 90);
    c.v = e.timeStamp - b[0] < 90 && b[0] > a[0] ? (b[1] - a[1]) / (b[0] - a[0]) * 1000 : 0;
    const start = Math.round(g.from), to = Math.round(c.pos + c.v * B3_CAR.flick);
    c.v = Math.max(-14, Math.min(14, c.v));
    b3carGo(c, Math.max(start - B3_CAR.reach, Math.min(start + B3_CAR.reach, to)), true);
  };
  el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  /* without this the browser sees a flick as a scroll of its own, and spends the next tap on stopping it */
  el.addEventListener("touchmove", e => { if (c.drag && c.drag.on && e.cancelable) e.preventDefault(); }, { passive:false });
  el.addEventListener("dragstart", e => e.preventDefault());
  el.addEventListener("click", e => {
    if (e.detail && e.timeStamp - c.ended < 150){ stop(e); return; }   /* the click that ends a drag */
    const i = c.cards.findIndex(x => x.contains(e.target)); if (i < 0) return;
    const at = b3mod(c.to, c.n), btn = e.target.closest("button");
    if (i !== at){ stop(e); b3carGo(c, c.to + b3carGap(c, i - at), true); }
    else if (c.pick && btn && btn.classList.contains("on")) stop(e);   /* already chosen; "No sauce" is a card of its own */
  }, true);
  el.addEventListener("keydown", e => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return;
    stop(e); b3carGo(c, c.to + d, true);
    const b = c.cards[b3mod(c.to, c.n)].querySelector("button:not([disabled])"); if (b) b.focus({ preventScroll:true });
  });
  /* a trackpad swiped sideways */
  let sum = 0, quiet = 0;
  el.addEventListener("wheel", e => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault(); if (e.timeStamp - quiet < 170) return;
    sum += e.deltaX; if (Math.abs(sum) < 40) return;
    quiet = e.timeStamp; b3carGo(c, c.to + Math.sign(sum), true); sum = 0;
  }, { passive:false });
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
    btn.classList.toggle("nx", steps[cur + 1] !== undefined && id === steps[cur + 1].id);   /* points at the way on */
    btn.setAttribute("aria-selected", String(on));
    const l = btn.querySelector(".l");
    if (id === "scoops" && B.scoops.length) l.dataset.c = B.scoops.length + "/3"; else delete l.dataset.c;
  });
}

function b3paintTop(){
  const step = b3stepsFor(B.kind)[b3stepIndex(B.step)];
  $("b3title").textContent = step.heading;
  document.querySelectorAll("#v-build [data-kind]").forEach(b => {
    const on = b.dataset.kind === B.kind;
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", String(on));
    const row = b.parentNode;
    if (on && row._b3kind !== B.kind){ row._b3kind = B.kind; row.scrollTo({ left:b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior:"smooth" }); }
  });
  const tops = B.toppings.reduce((n, t) => n + b3qty(t), 0);
  $("b3count").textContent = step.id === "scoops" ? B.scoops.length + " of 3" : step.id === "toppings" && tops ? tops + " added" : "";
  const hint = $("b3hint");
  if (hint && hint.dataset.k !== B.kind){ hint.dataset.k = B.kind; hint.innerHTML = "<span><b>Drag</b> to rotate</span><i> \u00b7 </i><span><b>Pinch</b> to zoom</span>" + (b3hasScoops(B.kind) ? "<span class='mv'><i> \u00b7 </i><b>Tap</b> a piece to move it</span>" : ""); }
  if (b3history.length) $("b3stagehost").classList.add("touched");   /* the gesture tip has done its job */
  /* the price is only told once, on the Review step */
  const total = money0(bill([{ price:buildPrice(), qty:1 }]).total);
  $("b3total").textContent = total;
  $("b3add").setAttribute("aria-label", "Add " + buildCartTitle() + " to cart for " + total);
  paintWish();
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
  $("b3order").hidden = B.step !== "review";
  const sc = $("b3stepscroll"); const body = $("b3stepbody");
  const vb = $("v-build"); if (vb) vb.classList.toggle("b3-review", B.step === "review");
  if (body) body.setAttribute("aria-label", steps[idx].heading);
  if (sc && (sc._b3step !== B.step || sc._b3kind !== B.kind)){
    sc.scrollTop = 0; sc._b3step = B.step; sc._b3kind = B.kind;
  }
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
  b3warmThumbs();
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
    else if (B.step === "layers") partial = b3syncLayersInPlace();
    else if (B.step === "scoops") partial = b3syncScoopsInPlace();
    else if (B.step === "toppings") partial = b3syncToppingsInPlace();
    else if (B.step === "sauce") partial = b3syncSauceInPlace();
  }
  if (partial){
    b3paintTop(); b3paintSteps(); b3paintNav(); b3carSync();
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

/* ---------- from a menu item straight into the studio ---------- */
function b3kindForItem(it){
  if (!it) return null;
  for (const kind of B3_KIND_ORDER){
    if (kind !== "scoop" && BUILD_BASES[kind].includes(it.n) && b3baseItem(kind, it.n) === it) return { kind, base:it.n, scoops:[] };
  }
  if (/^Scoops/.test(it.group) && SCOOP_FLAVORS.some(x => x[0] === it.n)) return { kind:"scoop", base:"Cup", scoops:[it.n] };
  return null;
}
function b3openItem(it, prefs){
  const k = b3kindForItem(it); if (!k) return;
  if (!b3inited) b3hydrate();
  b3pushHistory();
  Object.assign(B, b3normalise(Object.assign(k, { prefs:prefs || [] })));
  B.step = b3stepsFor(B.kind)[1].id;
  show("build");
}

/* ---------- cart ---------- */
function addCustomToCart(){
  const it = b3baseItem(B.kind, B.base); if (!it) return;
  /* a cup or cone has no price of its own, so an empty one must not reach the counter */
  if (B.kind === "scoop" && !B.scoops.length){ b3setStep("scoops"); toast("Add at least one scoop first"); return; }
  const scoops = B.scoops.map(n => { const f = b3findScoop(n); return [n, f ? f[1] : 0]; });
  CART.push({
    key:"custom-" + Date.now(), id:"custom",
    name:buildCartTitle(), p:buildPrice(), prefs:[], qty:1,
    custom:{
      kind:B.kind, base:B.base, basePrice:it.p, scoops:scoops,
      sauce:B.sauce, toppings:B.toppings.slice(), size:B.size, unpriced:buildUnpriced(),
      extras:B.extras.slice(), serve:B.serve || "", prefs:B.prefs.slice(), pour:B.pour || "Classic",
      shape:B.shape, layers:B.layers, qty:Object.assign({}, B.qty)
    }
  });
  saveCart(); paintCartCount(); if (typeof pulseCart === "function") pulseCart();
  toast("Added to cart");
  show("cart");
}
