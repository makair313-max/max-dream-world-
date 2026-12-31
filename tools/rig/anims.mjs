// Every animation of Max, in sheet order.
import { ANIMS as idle } from './anims/idle.mjs';
import { ANIMS as ground } from './anims/ground.mjs';
import { ANIMS as air } from './anims/air.mjs';
import { ANIMS as water } from './anims/water.mjs';
import { ANIMS as action } from './anims/action.mjs';
import { ANIMS as powersA } from './anims/powers_a.mjs';
import { ANIMS as powersB } from './anims/powers_b.mjs';
export const ANIMS = { ...idle, ...ground, ...air, ...water, ...action, ...powersA, ...powersB };
