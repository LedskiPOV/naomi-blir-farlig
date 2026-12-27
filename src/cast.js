// Rollelisten: utseendet til alle dukkene i spillet. Navnene på hovedrollene endres her.
import { makePerson, makeBeast } from './puppets.js';
export const NAVN = { helt: 'Naomi', følge: 'Roger' };

export const naomi = () => makePerson({
  fem: true, skin: '#e6b48d', hair: '#17110f', style: 'bob', len: .19, strands: 220, eye: '#5f8f3a', sly: true, brow: .5, blush: '#cf5638', freckles: true, whiskers: true, catEars: true,
  top: '#1b181d', dress: '#1b181d', under: '#c8472b', under2: '#d99a2b', sleeve: '#1b181d', cuff: '#c8472b', legs: '#241f29', boots: '#5a2418', buttons: 4, button: '#d9ab45', bell: '#a62a1f', belt: '#5a3018', tail: true, girth: .97, head: [.14, .186, .152], scale: 1.09,
});
// Følgesvennen gjør ingenting. Tynt, fett, blondt hår og svart frakk.
export const roger = () => makePerson({
  skin: '#d3b08a', hair: '#c9ab52', greasy: true, style: 'long', len: .2, strands: 74, eye: '#8b9a94', sly: true, brow: -.9, browColor: '#a88c48', blush: '#b86a4c', cheek: .02, chin: .04, nose: 1.35, bags: '#a37b6e', stubble: '#8a7440',
  top: '#17171a', coat: true, lapel: '#232327', shirt: '#a39d86', stain: true, legs: '#3b3a35', boots: '#2b2622', buttons: 0, girth: .93, scale: 1.1, head: [.148, .212, .165],
});
const O = {
  pelsfrue: { fem: true, hair: '#d9d0c4', style: 'bob', len: .05, top: '#6d4a30', coat: true, collarFur: '#c9a77c', hat: 'pels', hatColor: '#8a5f3c', legs: '#3a2a30', boots: '#3b1420', girth: 1.25, nose: 1.4, brow: .8, blush: '#d14a4a', eye: '#4a6aa0', glove: '#5a1622' },
  turgaer: { hair: '#8a5a2c', style: 'short', beard: .06, top: '#b8352a', knit: '#1f2f55', hat: 'lue', hatColor: '#1f3f66', trim: '#efe4cc', legs: '#4a5238', boots: '#4a2f1a', nose: 1.7, eye: '#3d7ab8' },
  hipster: { hair: '#3a2416', style: 'short', beard: .17, stache: true, glasses: '#1a1512', top: '#7d5a24', shirt: '#d9cdb0', hat: 'lue', hatColor: '#c98a1e', trim: '#a8701a', legs: '#26304a', boots: '#7a4420', nose: 1.45, girth: .92, eye: '#6b4a2a' },
  jogger: { hair: '#c98a4a', style: 'short', top: '#d9541e', legs: '#1d2733', boots: '#dcd6c4', hat: 'pannebånd', hatColor: '#f0e6cf', nose: 1.5, girth: .88, vest: '#e8d24a', buttons: 0, cheek: .05 },
  morfar: { hair: '#e8e2d4', style: 'bald', strands: 90, stache: true, top: '#56602f', coat: true, shirt: '#c9b48a', scarf: '#8a2a22', hat: 'sixpence', hatColor: '#6b5a3c', trim: '#4a3e2a', legs: '#4a4238', girth: 1.15, nose: 2.1, ear: 1.4, brow: -.8, eye: '#5a8ac0', scale: .94 },
  influenser: { fem: true, hair: '#e9c46a', style: 'long', len: .24, top: '#d9778a', scarf: '#f2e6d8', legs: '#efe2d0', boots: '#b56a7a', nose: 1, eye: '#3d9ab0', blush: '#e0506a', button: '#f6ecd8' },
  blomsterdame: { fem: true, hair: '#9a5a34', style: 'bob', len: .09, top: '#2f6b4a', coat: true, scarf: '#e0a92e', hat: 'blomst', hatColor: '#e3cf9c', legs: '#6b2a3a', girth: 1.3, nose: 1.5, glasses: '#8a2a22', eye: '#4a7a4a' },
  konsulent: { hair: '#2a2220', style: 'short', top: '#2f3b57', coat: true, lapel: '#26304a', shirt: '#f0e8d8', scarf: '#8a93a8', legs: '#22283a', nose: 1.6, chin: .24, brow: .9, eye: '#4a5a70' },
};
const D = {
  pelsfrue: { color: '#f0e6d8', belly: '#fff6ea', curls: true, shag: 0, size: .85, leg: 1.1 }, turgaer: { color: '#a5502a', belly: '#d08a52', size: 1.35, leg: 1.3, len: 1.15, snout: .13 },
  hipster: { color: '#4a3d38', belly: '#e6d9c4', ears: 'spiss', size: .85, snout: .03, fat: 1.25, leg: .7, head: 1.15 }, jogger: { color: '#3a3530', belly: '#c98a4a', ears: 'spiss', size: 1.4, leg: 1.35, snout: .13 },
  morfar: { color: '#7a3f1e', belly: '#a8622e', len: 1.7, leg: .45, size: .95, snout: .12 }, influenser: { color: '#c98a4e', belly: '#f2dcb8', ears: 'spiss', size: .62, leg: .95, snout: .05 },
  blomsterdame: { color: '#e6dcc8', belly: '#b56a34', size: .95, shag: 170, leg: .75 }, konsulent: { color: '#8d9099', belly: '#c9ccd2', size: 1.3, leg: 1.4, snout: .12 },
};
export const ids = Object.keys(O);
export const owner = id => makePerson({ eye: '#3d74b8', ...O[id] });
export const dog = id => makeBeast(D[id]);
export const bossDogs = () => [makeBeast({ color: '#d9d2c4', belly: '#fff', ears: 'spiss', size: 1.35, leg: 1.2, shag: 170 }), makeBeast({ color: '#33302e', belly: '#b5753c', size: 1.4, leg: 1.25 }), makeBeast({ color: '#b98a4c', belly: '#ead2a4', size: 1.15, shag: 170 })];
export const boss = () => makePerson({ hair: '#7a6a5a', style: 'short', beard: .13, stache: true, top: '#4a2f22', coat: true, collarFur: '#8a6a48', shirt: '#b23a26', scarf: '#d29a2a', hat: 'pels', hatColor: '#4a3426', legs: '#33382c', boots: '#1e1510', girth: 1.45, nose: 2.3, brow: 1.2, ear: 1.25, eye: '#3a6ab0', scale: 1.22 });
export const guard = () => makePerson({ hair: '#3a2a20', style: 'short', stache: Math.random() < .6, hat: 'vakt', hatColor: '#1c2a48', top: '#1c2a48', vest: '#e3d64a', legs: '#161e30', nose: 1.9, brow: 1, belt: '#0e0e12', button: '#d8b04a', girth: 1.1, scale: 1.05 });
const pal = [['#6b3a3a', '#2c3040', '#5a3a22'], ['#3f5a5a', '#3a3230', '#c9a060'], ['#8a6a2c', '#26304a', '#2a1c14'], ['#5b4a6b', '#2a2a2e', '#8a4a24'], ['#2f4a35', '#4a3a2c', '#b8b0a4']];
export const commuter = i => { const [top, legs, hair] = pal[i % 5]; return makePerson({ fem: i % 2 === 0, hair, style: i % 2 ? 'short' : 'long', len: .12, strands: 60, top, legs, coat: i % 3 > 0, scarf: i % 2 ? '#a8842c' : '#93382c', nose: 1.2 + i % 3 * .3, girth: 1 + i % 3 * .1, hat: i % 4 === 1 ? 'lue' : null, hatColor: '#7a2c26', trim: '#e6d9bd' }); };
export const cat = k => { const c = makeBeast(k === 'mons' ? { cat: true, color: '#b8692c', belly: '#f0dcb8', stripes: '#6e3614', ears: 'spiss', size: 1.05, fat: 1.25, head: 1.12, collar: '#2f5a44' } : { cat: true, color: '#3a3836', belly: '#f3ecdf', ears: 'spiss', size: .92, head: 1.08, collar: '#c03a2a' }); c.isCat = true; return c; };
