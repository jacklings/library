// The cover of a JackPack, drawn in the page covers.ts opens, `?pack=<name>`: one big motif, from the pack's own
// shapes, a jackling or the player's bubble, filling the frame, on one plain colour.

import * as THREE from 'three';
import { box, shape, type Shape } from '@jacklings/looks';
import { campfire } from '@jacklings/camping';
import { door } from '@jacklings/home';
import { axe } from '@jacklings/jacktions';
import { signPost } from '@jacklings/orientation';
import type { JacklingLook } from '@jacklings/scene';
import { apple, treetop } from '../jackpacks/nature/shapes/index.ts';
import { jack } from '../../jacklings/player/src/stage/jack.ts';
import { Rig } from '../../jacklings/player/src/stage/rig.ts';
import { daylight } from '../../jacklings/player/src/stage/space.ts';

/** `from`: degrees the motif is seen from, to its right and from above. `fills`: how much of the frame its longer side takes; over 1, it is cut
 * at the side away from its top. */
interface Motif { on: string; from?: [right: number, above: number]; fills?: number; draw(): THREE.Object3D | HTMLElement }

const worn = ({ shape }: { shape: Shape }, colour?: string): THREE.Object3D => new Rig({ ...shape, gives: [] }, { colour }).object;
const together = (...things: THREE.Object3D[]): THREE.Object3D => new THREE.Group().add(...things);

function placed(thing: THREE.Object3D, at: [number, number, number], size = 1): THREE.Object3D {
  thing.position.set(...at);
  thing.scale.setScalar(size);
  return thing;
}

function leaning(thing: THREE.Object3D, degrees: number): THREE.Object3D {
  thing.rotation.z = degrees * Math.PI / 180;
  return thing;
}

function face(look: Omit<JacklingLook, 'body'>, ...worn: THREE.Object3D[]): THREE.Object3D {
  const head = jack({ body: 'slim', ...look }).object.getObjectByName('Head')!;
  head.removeFromParent();
  return head.add(...worn);
}

function bubble(text: string, who: string): HTMLElement {
  const made = document.createElement('div');
  made.className = 'bubble';
  made.style.setProperty('--who', who);
  made.textContent = text;
  return made;
}

const MASK = shape([box([8.8, 3.4, 3], [0, 0, 0], { round: 1.2 }), ...[-2, 2].map(x => box([2.4, 1.5, 0.6], [x, 0, 1.5], { colour: '#ffffff', glows: true, round: 0.6 }))]);

const MOTIFS: Record<string, Motif> = {
  social: { on: '#2f9c8f', draw: () => bubble('Hi!', '#e8553a') },
  body: { on: '#f2b63d', from: [8, 4], draw: () => face({ head: 'round', glasses: 'round', hat: 'beanie', colour: '#d9482b' }) },
  orientation: { on: '#5aa5d6', from: [18, 10], draw: () => worn(signPost(), '#b98652') },
  jacktions: { on: '#dd6650', from: [12, 8], fills: 1.25, draw: () => leaning(worn(axe()), 35) },
  sins: { on: '#6a4a9c', from: [12, 4], draw: () => face({ head: 'round', hat: 'beanie', colour: '#b23a48' }, placed(new Rig(MASK, { colour: '#2b3038' }).object, [0, 0.255, 0.2])) },
  nature: { on: '#f3dc92', from: [15, 24], draw: () => together(worn(treetop(), '#5b9a45'), placed(worn(apple(), '#d3362d'), [0.16, 0.22, 0.75], 2)) },
  home: { on: '#8dbb9b', from: [22, 6], draw: () => worn(door(), '#b5472f') },
  camping: { on: '#24395f', from: [25, 22], draw: () => worn(campfire(), '#e2702a') },
};

const FILLS = 0.88, SIDE = innerWidth;

function shown(motif: THREE.Object3D, [right, above]: [number, number], fills: number): HTMLElement {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }), scene = new THREE.Scene(), camera = new THREE.OrthographicCamera();
  renderer.setSize(SIDE, SIDE);
  scene.add(...daylight(), motif);
  scene.updateMatrixWorld(true);
  camera.position.setFromSphericalCoords(20, (90 - above) * Math.PI / 180, right * Math.PI / 180);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld(true);
  const seen = new THREE.Box3(), corner = new THREE.Vector3();
  motif.traverse(part => {
    if (!(part instanceof THREE.Mesh)) return;
    const points = part.geometry.getAttribute('position');
    for (let at = 0; at < points.count; at++) seen.expandByPoint(corner.fromBufferAttribute(points, at).applyMatrix4(part.matrixWorld).applyMatrix4(camera.matrixWorldInverse));
  });
  const middle = seen.getCenter(new THREE.Vector3()), size = seen.getSize(new THREE.Vector3()), half = Math.max(size.x, size.y) / 2 / fills;
  if (fills > 1) middle.y = seen.max.y - half * (2 * FILLS - 1);
  Object.assign(camera, { left: middle.x - half, right: middle.x + half, top: middle.y + half, bottom: middle.y - half, near: 0.1, far: 100 });
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  return renderer.domElement;
}

const { on, from = [0, 0], fills = FILLS, draw } = MOTIFS[new URLSearchParams(location.search).get('pack')!]!, drawn = draw();
document.body.style.background = on;
if (drawn instanceof HTMLElement) {
  document.body.append(drawn);
  drawn.style.scale = String(FILLS * SIDE / Math.max(drawn.offsetWidth, drawn.offsetHeight));
} else document.body.append(shown(drawn, from, fills));
