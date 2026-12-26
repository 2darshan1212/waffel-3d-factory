/* ============================================================
   MANGO'S · 3D DESSERT STUDIO: what is popular
   Ready-made combinations and recommended ingredients for every dish. Both are plain lists of things the
   studio already offers: a combination goes through the same state, prices and 3D engine as anything a
   customer puts together, so it can be changed afterwards. To change what is recommended, edit the lists.
   Loaded after studio-waffle.js.
   ============================================================ */

const B3_COMBOS = {
  waffle: [
    { name:"Classic Choco Waffle", note:"Chocolate all the way", base:"Nutella Waffle", scoops:["Chocolate","Vanilla"], sauce:"Chocolate", toppings:["Chocolate chips","Wafer roll"] },
    { name:"Berry Blast Waffle", note:"Round, loaded with berries", base:"Cream Waffle", shape:"Round", scoops:["Strawberry","Black Currant"], sauce:"Strawberry", toppings:["Fresh strawberry","Blueberry"], qty:{ "Blueberry":2 } },
    { name:"Brownie Fudge Waffle", note:"Brownie, cream & chocolate", base:"Nutella Waffle", scoops:["Vanilla"], sauce:"Chocolate", toppings:["Brownie bits","Whipped cream","Cherry"], qty:{ "Brownie bits":2 } },
    { name:"Double Layer Delight", note:"Two layers, caramel & cream", base:"Cream Waffle", layers:2, scoops:["Vanilla","Butterscotch"], sauce:"Caramel", toppings:["Whipped cream","Cherry","Crushed nuts"] },
    { name:"Oreo Chocolate Waffle", note:"Belgian with cookies", base:"Nutella Waffle", shape:"Belgian", scoops:["Vanilla","Chocolate"], sauce:"Chocolate", toppings:["Oreo pieces","Chocolate chunks"] },
    { name:"Triple Berry Waffle", note:"Three layers, cream & fruit", base:"Cream Waffle", layers:3, scoops:["Vanilla","Strawberry"], sauce:"Strawberry", toppings:["Fresh strawberry","Blueberry","Whipped cream"] },
    { name:"Mango Mania Waffle", note:"Mango twice over", base:"Cream Waffle", shape:"Heart", scoops:["Mango","Mango","Malai Kulfi"], sauce:"White chocolate", toppings:["Mango cubes","Crushed nuts"], qty:{ "Mango cubes":2 } }
  ],
  sundae: [
    { name:"Chocolate Overload Sundae", note:"Brownie, chips & two chocolate scoops", base:"Nutella Waffle Sundae", serve:"Glass", scoops:["Chocolate","Vanilla","Chocolate"], sauce:"Chocolate", toppings:["Brownie bits","Chocolate chips","Wafer roll"] },
    { name:"Oreo Sundae", note:"Cookies & cream in a bowl", base:"Oreo Waffle Sundae", serve:"Bowl", scoops:["Vanilla","Chocolate"], sauce:"Chocolate", toppings:["Oreo pieces","Whipped cream"] },
    { name:"Strawberry Delight", note:"Strawberry, fresh and frozen", base:"Cream Waffle Sundae", serve:"Glass", scoops:["Strawberry","Vanilla"], sauce:"Strawberry", toppings:["Fresh strawberry","Whipped cream"] },
    { name:"Caramel Nut Sundae", note:"Butterscotch with a crunch", base:"Caramel Waffle Sundae", serve:"Cup", scoops:["Butterscotch","Vanilla"], sauce:"Caramel", toppings:["Crushed nuts","Wafer roll"] }
  ],
  burger: [
    { name:"Classic Cheeseburger", note:"Cheese, lettuce, tomato, ketchup", base:"Veg Cheese Burger", sauce:"Tomato ketchup", toppings:["Extra lettuce","Extra tomato"] },
    { name:"Double Cheese Burger", note:"A second slice of cheese", base:"Veg Cheese Burger", sauce:"Garlic mayo", extras:["Extra cheese"], toppings:["Extra lettuce","Extra onion"] },
    { name:"Crunchy Veg Burger", note:"Hash brown & crispy onion", base:"Veg Burger", sauce:"Peri peri mayo", extras:["Hash brown","Crispy onion"], toppings:["Extra lettuce"] }
  ],
  sandwich: [
    { name:"Cheese Vegetable Sandwich", note:"Garden fresh on brown bread", base:"Veg Cheese", serve:"Brown", sauce:"Garlic mayo", toppings:["Extra lettuce","Extra tomato","Cucumber"] },
    { name:"Grilled Paneer Sandwich", note:"Paneer, onion & peri peri", base:"Veg Cheese", serve:"White", sauce:"Peri peri mayo", extras:["Grilled paneer"], toppings:["Extra onion"], prefs:["Grilled"] },
    { name:"Corn & Cheese Melt", note:"Double cheese, grilled", base:"Corn Cheese", serve:"White", extras:["Extra cheese"], toppings:["Sweet corn"], prefs:["Grilled"] }
  ],
  fries: [
    { name:"Peri-Peri Fries", note:"Hot, with peri peri mayo", base:"Peri Peri French Fries", serve:"House", sauce:"Peri peri mayo", toppings:["Chilli flakes"] },
    { name:"Loaded Cheese Fries", note:"Cheese sauce, shreds & jalape\u00f1os", base:"Classic French Fries", serve:"House", sauce:"Cheese sauce", toppings:["Cheese shreds","Jalape\u00f1os"] },
    { name:"Chilli Cheese Feast", note:"Crispy onion & spring onion", base:"Chilli Cheese Fries", serve:"House", sauce:"Garlic mayo", extras:["Crispy onion"], toppings:["Spring onion"] }
  ],
  shake: [
    { name:"Oreo Cream Shake", note:"Cookies, cream & chocolate", base:"Oreo Shake", sauce:"Chocolate", toppings:["Whipped cream","Oreo pieces"] },
    { name:"Double Chocolate Shake", note:"Chocolate inside and out", base:"Belgian Chocolate", sauce:"Chocolate", toppings:["Whipped cream","Chocolate chips"] },
    { name:"Strawberry Cream Shake", note:"Topped with fresh berries", base:"Very Berry Strawberry", sauce:"Strawberry", toppings:["Whipped cream","Fresh strawberry"] },
    { name:"Mango Cream Shake", note:"With mango cubes", base:"Mango", toppings:["Whipped cream","Mango cubes"] }
  ],
  kulfi: [
    { name:"Nutty Malai Kulfi", note:"On a stick, with nuts", base:"Malai Kulfi", serve:"Stick", toppings:["Crushed nuts"] },
    { name:"Pista Kulfi Rabri", note:"Sliced, with rabri", base:"Pista Kulfi", serve:"Sliced", extras:["Rabri drizzle"], toppings:["Crushed nuts"] },
    { name:"Mango Matka Kulfi", note:"In a clay matka, with mango", base:"Mango Kulfi", serve:"Matka", toppings:["Mango cubes"] }
  ],
  scoop: [
    { name:"Choco Vanilla Cone", note:"Chocolate sauce & a wafer", base:"Cone", scoops:["Chocolate","Vanilla"], sauce:"Chocolate", toppings:["Wafer roll"] },
    { name:"Berry Cup", note:"Strawberry & black currant", base:"Cup", scoops:["Strawberry","Black Currant"], sauce:"Strawberry", toppings:["Blueberry"] },
    { name:"Royal Pista Cup", note:"Kesar pista, pistachio & nuts", base:"Cup", scoops:["Kesar Pista","Pistachio"], toppings:["Crushed nuts"] }
  ]
};
function b3combos(kind){ return B3_COMBOS[kind || B.kind] || []; }
/* a full build from a combination, without anything the shop has switched off */
function b3comboState(c, kind){ return b3normalise(Object.assign({}, c, { kind:kind || B.kind, toppings:(c.toppings || []).filter(extraOn) })); }

/* what carries the Popular badge on its card */
const B3_POPULAR = {
  waffle:  { shape:["Belgian"], base:["Nutella Waffle"], scoop:["Vanilla","Chocolate","Mango"], sauce:["Chocolate"], topping:["Fresh strawberry","Brownie bits","Oreo pieces"] },
  sundae:  { serve:["Glass"], base:["Oreo Waffle Sundae","Nutella Waffle Sundae"], scoop:["Vanilla","Chocolate","Strawberry"], sauce:["Chocolate"], topping:["Fresh strawberry","Whipped cream","Oreo pieces"] },
  burger:  { base:["Veg Cheese Burger"], extra:["Extra cheese"], sauce:["Garlic mayo"], topping:["Extra lettuce","Extra tomato"] },
  sandwich:{ serve:["Brown"], base:["Veg Cheese"], extra:["Grilled paneer","Extra cheese"], pref:["Grilled"], sauce:["Garlic mayo"], topping:["Extra tomato","Cucumber"] },
  fries:   { base:["Peri Peri French Fries"], extra:["Extra cheese sauce"], sauce:["Cheese sauce","Peri peri mayo"], topping:["Jalape\u00f1os"] },
  shake:   { base:["Oreo Shake","Belgian Chocolate","Very Berry Strawberry"], extra:["Extra scoop"], sauce:["Chocolate"], topping:["Whipped cream"] },
  kulfi:   { serve:["Stick"], base:["Malai Kulfi","Pista Kulfi"], extra:["Rabri drizzle"], topping:["Crushed nuts"] },
  scoop:   { base:["Cone"], scoop:["Vanilla","Chocolate","Mango"], sauce:["Chocolate"], topping:["Wafer roll"] }
};
function b3popBadge(attr, name){ const L = (B3_POPULAR[B.kind] || {})[attr]; return L && L.includes(name) ? '<span class="b3pop" role="img" aria-label="Popular">\u2605</span>' : ""; }
