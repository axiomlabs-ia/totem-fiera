# Materiali, arredi e luce: da dove vengono

Tutto (tranne l'auto, vedi sotto) da [Poly Haven](https://polyhaven.com), licenza **CC0** (pubblico dominio: uso commerciale libero, nessuna attribuzione obbligatoria).
Scaricati il 4/12/2026, ridotti per il totem Android (texture 512 px, modelli convertiti in GLB con Blender).

- **Luce da studio (HDRI):** studio_small_09 → `hdr/studio.hdr`
- **Pavimenti:** wood_floor (rovere), smooth_concrete_floor (cemento), marble_01 (marmo), terracotta_floor_tiles (cotto)
- **Facciate:** white_plaster_02 (intonaco), red_brick_03 (mattoni), brown_planks_05 (legno)
- **Tetti:** clay_roof_tiles_02 (coppi), roof_slates_02 (ardesia), corrugated_iron (lamiera)
- **Arredi:** sofa_02, throw_pillows_01, modern_coffee_table_01, mid_century_lounge_chair, potted_plant_04,
  hanging_picture_frame_01, modern_ceiling_lamp_01, dining_table, dining_chair_02 (semplificata al 30%),
  steel_frame_shelves_01, side_table_01, outdoor_table_chair_set_01
- **Vernici, materiali da verniciare (scaricati l'8/12/2026, 1k con mappa di altezza):** oak_veneer_01 (legno), rusty_metal_sheet (acciaio),
  plaster_grey_04 (intonaco), concrete_wall_004 (blocchi di cemento), brick_wall_001 (mattoni)
- **Esterno della casa:** leafy_grass (prato), oak_wood_planks (terrazza e isola), concrete_tiles (vialetto),
  curly_teddy_natural (tappeto), shrub_04 (siepe, con le foglie trasparenti in PNG)

Armadietto, flangia, ingranaggi, muri e cucina della casa restano costruiti in codice (js/scena.js).
Se un file manca o non si carica, la scena usa la versione disegnata in codice.

## Auto (settore Automotive)
- `mod/auto.glb.gz`: «CarConcept» di Eric Chadwick, © 2024 Darmstadt Graphics Group GmbH, licenza **CC BY 4.0**
  (https://creativecommons.org/licenses/by/4.0/), da glTF Sample Assets di Khronos
  (https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept). Base: «Free Concept Car 004» di Unity Fan (CC0).
- Modifiche nostre: tolti i loghi Khronos e 3D Commerce (targa, spalla delle gomme, emblema del volante), texture ricompresse,
  normali quantizzate, file compresso con gzip. CC BY chiede di citare l'autore: questa nota va tenuta insieme al progetto.

## Aggiunti il 7/12/2026 (Poly Haven, CC0, texture 512 px, convertiti in GLB con Blender)
- Metallurgico: drill_press_01 (ridotto al 35%)
- Vernici: painted_wooden_chair_01 (la vernice sostituisce il legno)
- Ristorazione: round_wooden_table_01, painted_wooden_chair_01, croissant, hamburger_buns, carrot_cake, strawberry_chocolate_cake,
  wine_bottles_01 (se ne mostra una), tea_set_01, wooden_cutting_board, food_apple_01, lemon
Espositore farmaceutico, pannello fotovoltaico, turbina eolica, cancello, cerchione e ali della casa sono costruiti in codice.
