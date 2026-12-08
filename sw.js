// Tiene tutto in memoria sul totem: se la rete della fiera cade, l'esperienza continua.
const VERSIONE = 'totem-fiera-2026-12-08r';
const FILE = [
  './', 'index.html', 'css/totem.css', 'js/app.js', 'js/scena.js', 'js/testi.js', 'js/config.js', 'js/ristorante.js', 'js/espositore.js', 'js/pizza.js', 'js/pizza3d.js',
  'js/risorse.js', 'vendor/three.module.min.js', 'vendor/addons/RoomEnvironment.js', 'vendor/addons/RoundedBoxGeometry.js',
  'vendor/addons/GLTFLoader.js', 'vendor/addons/RGBELoader.js', 'vendor/addons/BufferGeometryUtils.js',
  'assets/hdr/studio.hdr', 'assets/mod/auto.glb.gz', 'assets/mod/dining_chair_02.glb', 'assets/mod/dining_table.glb', 'assets/mod/hanging_picture_frame_01.glb', 'assets/mod/mid_century_lounge_chair.glb', 'assets/mod/modern_ceiling_lamp_01.glb', 'assets/mod/modern_coffee_table_01.glb', 'assets/mod/outdoor_table_chair_set_01.glb', 'assets/mod/potted_plant_04.glb', 'assets/mod/shrub_04.glb', 'assets/mod/side_table_01.glb', 'assets/mod/sofa_02.glb', 'assets/mod/steel_frame_shelves_01.glb', 'assets/mod/throw_pillows_01.glb', 'assets/mod/round_wooden_table_01.glb', 'assets/mod/painted_wooden_chair_01.glb', 'assets/mod/croissant.glb', 'assets/mod/hamburger_buns.glb', 'assets/mod/carrot_cake.glb', 'assets/mod/strawberry_chocolate_cake.glb', 'assets/mod/wine_bottles_01.glb', 'assets/mod/tea_set_01.glb', 'assets/mod/wooden_cutting_board.glb', 'assets/mod/food_apple_01.glb', 'assets/mod/lemon.glb', 'assets/tex/oak_veneer_01_diff.jpg', 'assets/tex/oak_veneer_01_nor.jpg', 'assets/tex/oak_veneer_01_rough.jpg', 'assets/tex/oak_veneer_01_disp.jpg', 'assets/tex/rusty_metal_sheet_diff.jpg', 'assets/tex/rusty_metal_sheet_nor.jpg', 'assets/tex/rusty_metal_sheet_rough.jpg', 'assets/tex/rusty_metal_sheet_disp.jpg', 'assets/tex/plaster_grey_04_diff.jpg', 'assets/tex/plaster_grey_04_nor.jpg', 'assets/tex/plaster_grey_04_rough.jpg', 'assets/tex/plaster_grey_04_disp.jpg', 'assets/tex/concrete_wall_004_diff.jpg', 'assets/tex/concrete_wall_004_nor.jpg', 'assets/tex/concrete_wall_004_rough.jpg', 'assets/tex/concrete_wall_004_disp.jpg', 'assets/tex/brick_wall_001_diff.jpg', 'assets/tex/brick_wall_001_nor.jpg', 'assets/tex/brick_wall_001_rough.jpg', 'assets/tex/brick_wall_001_disp.jpg', 'assets/tex/brown_planks_05_diff.jpg', 'assets/tex/brown_planks_05_nor.jpg', 'assets/tex/brown_planks_05_rough.jpg', 'assets/tex/clay_roof_tiles_02_diff.jpg', 'assets/tex/clay_roof_tiles_02_nor.jpg', 'assets/tex/clay_roof_tiles_02_rough.jpg', 'assets/tex/concrete_tiles_diff.jpg', 'assets/tex/concrete_tiles_nor.jpg', 'assets/tex/concrete_tiles_rough.jpg', 'assets/tex/corrugated_iron_diff.jpg', 'assets/tex/corrugated_iron_nor.jpg', 'assets/tex/corrugated_iron_rough.jpg', 'assets/tex/curly_teddy_natural_diff.jpg', 'assets/tex/curly_teddy_natural_nor.jpg', 'assets/tex/curly_teddy_natural_rough.jpg', 'assets/tex/leafy_grass_diff.jpg', 'assets/tex/leafy_grass_nor.jpg', 'assets/tex/leafy_grass_rough.jpg', 'assets/tex/marble_01_diff.jpg', 'assets/tex/marble_01_nor.jpg', 'assets/tex/marble_01_rough.jpg', 'assets/tex/oak_wood_planks_diff.jpg', 'assets/tex/oak_wood_planks_nor.jpg', 'assets/tex/oak_wood_planks_rough.jpg', 'assets/tex/red_brick_03_diff.jpg', 'assets/tex/red_brick_03_nor.jpg', 'assets/tex/red_brick_03_rough.jpg', 'assets/tex/roof_slates_02_diff.jpg', 'assets/tex/roof_slates_02_nor.jpg', 'assets/tex/roof_slates_02_rough.jpg', 'assets/tex/smooth_concrete_floor_diff.jpg', 'assets/tex/smooth_concrete_floor_nor.jpg', 'assets/tex/smooth_concrete_floor_rough.jpg', 'assets/tex/terracotta_floor_tiles_diff.jpg', 'assets/tex/terracotta_floor_tiles_nor.jpg', 'assets/tex/terracotta_floor_tiles_rough.jpg', 'assets/tex/white_plaster_02_diff.jpg', 'assets/tex/white_plaster_02_nor.jpg', 'assets/tex/white_plaster_02_rough.jpg', 'assets/tex/wood_floor_diff.jpg', 'assets/tex/wood_floor_nor.jpg', 'assets/tex/wood_floor_rough.jpg',
  'vendor/qrcode.min.js', 'vendor/phosphor/regular/style.css', 'vendor/phosphor/regular/Phosphor.woff2',
  'fonts/jost-latin-wght-normal.woff2', 'fonts/jetbrains-mono-latin-400.woff2', 'img/axiom.png',
];
// essenziali (pagina, stili, programmi, caratteri): devono esserci tutti, o la nuova versione non si attiva
// e resta quella vecchia; i modelli e le foto (assets/) si salvano uno per uno, chi manca si recupera dopo
const essenziale = f => !f.startsWith('assets/');
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSIONE).then(c => c.addAll(FILE.filter(essenziale))
    .then(() => Promise.allSettled(FILE.filter(f => !essenziale(f)).map(f => c.add(f)))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('totem-fiera-') && n !== VERSIONE).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
// pagina, stili e programmi: prima dalla rete (così un aggiornamento si vede subito), senza rete dalla memoria.
// Modelli e foto (assets/): prima dalla memoria, sono grandi e non cambiano. Ogni risposta buona si salva per dopo.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const chiave = e.request.url.split('?')[0];
  const salva = res => { if (res.ok) { const copia = res.clone(); e.waitUntil(caches.open(VERSIONE).then(c => c.put(chiave, copia)).catch(() => {})); } return res; };
  const percorso = new URL(chiave).pathname;
  if (percorso.includes('/assets/')) {
    e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(salva)));
  } else {
    e.respondWith(fetch(e.request).then(salva).catch(() => caches.match(e.request, { ignoreSearch: true })));
  }
});
