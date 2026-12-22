# Растения: источники и лицензии

Все исходники - CC0 (Poly Haven: https://polyhaven.com/license, ambientCG: https://docs.ambientcg.com/license/).
Автор всех наборов ambientCG - Lennart Demes (ambientCG).
Изменения: упрощение геометрии, сборка кучек, цветокоррекция, запекание атласов (`tools/veg/`).

## Исходники

| Исходник | Автор | Ссылка | Лицензия |
|---|---|---|---|
| grass_medium_01 | Rob Tuytel, Rico Cilliers | https://polyhaven.com/a/grass_medium_01 | CC0 |
| grass_medium_02 | Rico Cilliers | https://polyhaven.com/a/grass_medium_02 | CC0 |
| nettle_plant | Rob Tuytel, Rico Cilliers | https://polyhaven.com/a/nettle_plant | CC0 |
| weed_plant_02 | Rob Tuytel, Rico Cilliers | https://polyhaven.com/a/weed_plant_02 | CC0 |
| dandelion_01 | Rob Tuytel, Rico Cilliers | https://polyhaven.com/a/dandelion_01 | CC0 |
| fern_02 | Rob Tuytel, Rico Cilliers | https://polyhaven.com/a/fern_02 | CC0 |
| flower_heliophila (лепестки зонтиков) | Jenelle van Heerden | https://polyhaven.com/a/flower_heliophila | CC0 |
| shrub_01 | Rico Cilliers | https://polyhaven.com/a/shrub_01 | CC0 |
| shrub_02 | Rico Cilliers | https://polyhaven.com/a/shrub_02 | CC0 |
| shrub_03 | Rico Cilliers | https://polyhaven.com/a/shrub_03 | CC0 |
| shrub_04 | Rico Cilliers | https://polyhaven.com/a/shrub_04 | CC0 |
| tree_small_02 | Rico Cilliers | https://polyhaven.com/a/tree_small_02 | CC0 |
| fir_sapling (хвоя и веточки) | Rob Tuytel, Rico Cilliers | https://polyhaven.com/a/fir_sapling | CC0 |
| fir_sapling_medium | Rob Tuytel, Rico Cilliers | https://polyhaven.com/a/fir_sapling_medium | CC0 |
| Foliage002 (сухие метёлки) | ambientCG | https://ambientcg.com/a/Foliage002 | CC0 |
| LeafSet001 | ambientCG | https://ambientcg.com/a/LeafSet001 | CC0 |
| LeafSet004 | ambientCG | https://ambientcg.com/a/LeafSet004 | CC0 |
| LeafSet010 | ambientCG | https://ambientcg.com/a/LeafSet010 | CC0 |
| LeafSet014 | ambientCG | https://ambientcg.com/a/LeafSet014 | CC0 |
| LeafSet023 | ambientCG | https://ambientcg.com/a/LeafSet023 | CC0 |
| LeafSet024 | ambientCG | https://ambientcg.com/a/LeafSet024 | CC0 |
| LeafSet025 | ambientCG | https://ambientcg.com/a/LeafSet025 | CC0 |

## Что из чего сделано

| Файл в `assets/veg/` | Исходники |
|---|---|
| grass_1..4.glb, tex/grass*.webp | grass_medium_01 |
| grass_tall_1.glb | grass_medium_02, Foliage002 |
| grass_tall_2.glb | grass_medium_02, grass_medium_01, Foliage002 |
| grass_tall_3.glb | grass_medium_01, Foliage002 |
| tex/grass_dry*.webp | grass_medium_01, grass_medium_02, Foliage002 |
| weed_1.glb, tex/nettle*.webp | nettle_plant |
| weed_2.glb | shrub_03, nettle_plant |
| weed_3.glb | shrub_04 |
| weed_4.glb | shrub_01, shrub_03 |
| bush_1.glb, tex/willow*.webp | shrub_02 |
| bush_2.glb | shrub_01 |
| bush_3.glb | веточки twig_lilac |
| tex/herb*.webp | shrub_01, shrub_03, shrub_04, nettle_plant |
| flower_white_1..3.glb, tex/white*.webp | flower_heliophila, fern_02, LeafSet025, nettle_plant |
| ground_leafy_1..2.glb, tex/dock*.webp | weed_plant_02 |
| ground_leafy_3..4.glb, tex/dandelion*.webp | dandelion_01 |
| vine_1.glb, vine_3.glb | LeafSet023, shrub_01 |
| vine_2.glb | LeafSet010, shrub_01 |
| tex/vine*.webp | LeafSet004, LeafSet010, LeafSet023, shrub_01 |
| twig_apple*.webp | LeafSet001, LeafSet024, shrub_01 (кора) |
| twig_birch*.webp | LeafSet014, shrub_01 |
| twig_maple*.webp | LeafSet010, shrub_01 (кора) |
| twig_lilac*.webp | LeafSet004, shrub_01 (кора) |
| twig_spruce*.webp, twig_spruce_dry*.webp | fir_sapling |
| tree_1.glb, tex/bark_tree_small_02*.webp | tree_small_02, веточки twig_apple |
| tree_2.glb, tree_3.glb, tex/bark_fir_sapling_medium*.webp | fir_sapling_medium, веточки twig_spruce |
