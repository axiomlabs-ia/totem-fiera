// Tiene tutto in memoria sul totem: se la rete della fiera cade, l'esperienza continua.
const VERSIONE = 'totem-fiera-2026-12-04h';
const FILE = [
  './', 'index.html', 'css/totem.css', 'js/app.js', 'js/scena.js', 'js/testi.js', 'js/config.js', 'js/farmacia.js',
  'js/risorse.js', 'vendor/three.module.min.js', 'vendor/addons/RoomEnvironment.js', 'vendor/addons/RoundedBoxGeometry.js',
  'vendor/addons/GLTFLoader.js', 'vendor/addons/RGBELoader.js', 'vendor/addons/BufferGeometryUtils.js',
  'assets/hdr/studio.hdr', 'assets/mod/auto.glb.gz', 'assets/mod/dining_chair_02.glb', 'assets/mod/dining_table.glb', 'assets/mod/hanging_picture_frame_01.glb', 'assets/mod/mid_century_lounge_chair.glb', 'assets/mod/modern_ceiling_lamp_01.glb', 'assets/mod/modern_coffee_table_01.glb', 'assets/mod/outdoor_table_chair_set_01.glb', 'assets/mod/potted_plant_04.glb', 'assets/mod/shrub_04.glb', 'assets/mod/side_table_01.glb', 'assets/mod/sofa_02.glb', 'assets/mod/steel_frame_shelves_01.glb', 'assets/mod/throw_pillows_01.glb', 'assets/tex/brown_planks_05_diff.jpg', 'assets/tex/brown_planks_05_nor.jpg', 'assets/tex/brown_planks_05_rough.jpg', 'assets/tex/clay_roof_tiles_02_diff.jpg', 'assets/tex/clay_roof_tiles_02_nor.jpg', 'assets/tex/clay_roof_tiles_02_rough.jpg', 'assets/tex/concrete_tiles_diff.jpg', 'assets/tex/concrete_tiles_nor.jpg', 'assets/tex/concrete_tiles_rough.jpg', 'assets/tex/corrugated_iron_diff.jpg', 'assets/tex/corrugated_iron_nor.jpg', 'assets/tex/corrugated_iron_rough.jpg', 'assets/tex/curly_teddy_natural_diff.jpg', 'assets/tex/curly_teddy_natural_nor.jpg', 'assets/tex/curly_teddy_natural_rough.jpg', 'assets/tex/leafy_grass_diff.jpg', 'assets/tex/leafy_grass_nor.jpg', 'assets/tex/leafy_grass_rough.jpg', 'assets/tex/marble_01_diff.jpg', 'assets/tex/marble_01_nor.jpg', 'assets/tex/marble_01_rough.jpg', 'assets/tex/oak_wood_planks_diff.jpg', 'assets/tex/oak_wood_planks_nor.jpg', 'assets/tex/oak_wood_planks_rough.jpg', 'assets/tex/red_brick_03_diff.jpg', 'assets/tex/red_brick_03_nor.jpg', 'assets/tex/red_brick_03_rough.jpg', 'assets/tex/roof_slates_02_diff.jpg', 'assets/tex/roof_slates_02_nor.jpg', 'assets/tex/roof_slates_02_rough.jpg', 'assets/tex/smooth_concrete_floor_diff.jpg', 'assets/tex/smooth_concrete_floor_nor.jpg', 'assets/tex/smooth_concrete_floor_rough.jpg', 'assets/tex/terracotta_floor_tiles_diff.jpg', 'assets/tex/terracotta_floor_tiles_nor.jpg', 'assets/tex/terracotta_floor_tiles_rough.jpg', 'assets/tex/white_plaster_02_diff.jpg', 'assets/tex/white_plaster_02_nor.jpg', 'assets/tex/white_plaster_02_rough.jpg', 'assets/tex/wood_floor_diff.jpg', 'assets/tex/wood_floor_nor.jpg', 'assets/tex/wood_floor_rough.jpg',
  'vendor/qrcode.min.js', 'vendor/phosphor/regular/style.css', 'vendor/phosphor/regular/Phosphor.woff2',
  'fonts/jost-latin-wght-normal.woff2', 'fonts/jetbrains-mono-latin-400.woff2', 'img/axiom.png',
];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSIONE).then(c => c.addAll(FILE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('totem-fiera-') && n !== VERSIONE).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
