// Nature: the things of land and water, trees and bushes, animals that wander about, the shapes they wear, the
// shapes of what else grows and lives, and makers of an island's land.

export { type Animal, type Roaming, chicken, cow, deer, fox, goat, horse, pig, rabbit, sheep, wandering } from './animals.ts';
export { fractal } from './land.ts';
export { heights, sea, smooth } from './island.ts';
export { isWater } from './water.ts';
export { apple as appleShape, bear as bearShape, berry as berryShape, bird as birdShape, bush as bushShape, cactus as cactusShape, chicken as chickenShape, cow as cowShape, crop as cropShape, deer as deerShape, fern as fernShape, fir as firShape, fish as fishShape, flames as flamesShape, flowers as flowersShape, fox as foxShape, goat as goatShape, horse as horseShape, leafTree as leafTreeShape, log as logShape, mushrooms as mushroomsShape, palm as palmShape, pig as pigShape, pumpkin as pumpkinShape, rabbit as rabbitShape, reedBed as reedBedShape, reeds as reedsShape, ripeCrop as ripeCropShape, rock as rockShape, sheaf as sheafShape, sheep as sheepShape, sown as sownShape, sprout as sproutShape, stone as stoneShape, stump as stumpShape, sunflower as sunflowerShape, tallGrass as tallGrassShape, treetop as treetopShape, trunk as trunkShape, waterLily as waterLilyShape, wheat as wheatShape, wolf as wolfShape } from './shapes/index.ts';
export { reeds, wheat } from './growth.ts';
export { leafTree, sheaf } from './scenery.ts';
export { STRENGTH, apple, berry, bush, crowded, dead, drying, flames, grass, grow, sand, sapling, soil, stone, tree, trunk, water, withered, wood } from './things.ts';
