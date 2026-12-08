// Low-poly "icon" models for each stage, built from primitives so there are no asset files.
// Every part remembers its colour, so a whole model can switch between colour and grayscale.
import * as THREE from "three";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { stepColors, type StepId } from "./journey-steps";

const INK = "#262a32";
const INK_MUTED = "#98a2b3";
const WHITE = "#ffffff";
const PAPER = "#f2f4f7";
const DARK = "#475467";

export const PLATFORM_SIZE = 3;

type Vec = [number, number, number];

/** Muted grey with the same relative lightness as `hex`. */
export function grayOf(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  const v = Math.round((0.5 + lum * 0.45) * 255);
  return new THREE.Color().setRGB(v / 255, v / 255, v / 255, THREE.SRGBColorSpace);
}

function part(parent: THREE.Object3D, geometry: THREE.BufferGeometry, color: string, position: Vec = [0, 0, 0], outline = true) {
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshLambertMaterial({ color, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
  );
  mesh.position.set(...position);
  mesh.userData.color = color;
  if (outline) {
    const edges = new THREE.EdgesGeometry(geometry, 30);
    const lines = new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(edges), new LineMaterial({ color: INK, linewidth: 1.4 }));
    lines.userData.outline = true;
    lines.raycast = () => {};
    edges.dispose();
    mesh.add(lines);
  }
  parent.add(mesh);
  return mesh;
}

function roundedRect(w: number, h: number, r: number) {
  const x = -w / 2;
  const y = -h / 2;
  const s = new THREE.Shape();
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function extrude(shape: THREE.Shape, depth: number) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 10 });
  g.translate(0, 0, -depth / 2);
  return g;
}

/** Upright rounded panel facing +z. */
const panel = (w: number, h: number, depth: number, r = 0.1) => extrude(roundedRect(w, h, r), depth);

/** Flat rounded slab lying on the ground. */
const slab = (w: number, height: number, d: number, r = 0.1) => extrude(roundedRect(w, d, r), height).rotateX(-Math.PI / 2);

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

function calendar(g: THREE.Group) {
  part(g, panel(2, 1.8, 0.34, 0.16), WHITE, [0, 1, 0]);
  part(g, panel(2, 0.45, 0.38, 0.1), stepColors.create, [0, 1.7, 0]);
  for (const x of [-0.55, 0.55]) part(g, new THREE.TorusGeometry(0.16, 0.05, 8, 20), DARK, [x, 1.98, 0], false).rotateY(Math.PI / 2);
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 4; col++) {
      const today = row === 1 && col === 2;
      part(g, box(0.28, 0.24, 0.08), today ? stepColors.create : PAPER, [-0.63 + col * 0.42, 1.24 - row * 0.36, 0.19]);
    }
}

function ticket(g: THREE.Group) {
  const w = 1.1;
  const h = 0.62;
  const notch = 0.18;
  const s = new THREE.Shape();
  s.moveTo(-w, -h);
  s.lineTo(w, -h);
  s.lineTo(w, -notch);
  s.absarc(w, 0, notch, -Math.PI / 2, Math.PI / 2, true);
  s.lineTo(w, h);
  s.lineTo(-w, h);
  s.lineTo(-w, notch);
  s.absarc(-w, 0, notch, Math.PI / 2, -Math.PI / 2, true);
  s.lineTo(-w, -h);

  const back = new THREE.Group();
  back.position.set(-0.12, 1.2, -0.3);
  back.rotation.z = 0.22;
  part(back, extrude(s, 0.16), "#e4574c");
  g.add(back);

  const front = new THREE.Group();
  front.position.set(0.08, 0.85, 0.15);
  front.rotation.z = -0.06;
  part(front, extrude(s, 0.18), stepColors.tickets);
  for (let i = 0; i < 6; i++) part(front, box(0.05, 0.11, 0.04), WHITE, [0.45, -0.45 + i * 0.18, 0.1], false);
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 ? 0.13 : 0.3;
    if (i === 0) star.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else star.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  part(front, extrude(star, 0.08), WHITE, [-0.35, 0, 0.12]);
  g.add(front);
}

function laptop(g: THREE.Group) {
  part(g, slab(2.1, 0.14, 1.4, 0.12), PAPER, [0, 0.09, 0.3]);
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 8; col++) part(g, box(0.17, 0.04, 0.17), WHITE, [-0.74 + col * 0.212, 0.18, -0.05 + row * 0.23]);
  part(g, slab(0.6, 0.02, 0.28, 0.06), WHITE, [0, 0.17, 0.77]);

  const lid = new THREE.Group();
  lid.position.set(0, 0.16, -0.38);
  lid.rotation.x = -0.18;
  part(lid, panel(2.1, 1.4, 0.12, 0.12), DARK, [0, 0.7, 0]);
  part(lid, panel(1.86, 1.16, 0.02, 0.05), WHITE, [0, 0.7, 0.07], false);
  part(lid, panel(1.6, 0.46, 0.02, 0.05), stepColors.publish, [0, 0.92, 0.09], false);
  part(lid, box(1.2, 0.08, 0.02), "#d0d5dd", [-0.2, 0.52, 0.09], false);
  part(lid, box(0.8, 0.08, 0.02), "#d0d5dd", [-0.4, 0.34, 0.09], false);
  part(lid, panel(0.44, 0.16, 0.02, 0.06), "#4cae5c", [0.55, 0.32, 0.09], false);
  g.add(lid);
}

function people(g: THREE.Group) {
  const crowd: [number, number, string, number][] = [
    [-0.55, -0.55, "#8b6fd6", 1],
    [0.35, -0.65, "#f0a53a", 1],
    [-0.8, 0.35, "#4cae5c", 0.95],
    [0.8, 0.1, "#e4574c", 0.95],
    [0.05, 0.45, stepColors.registrations, 1.25],
  ];
  for (const [x, z, color, scale] of crowd) {
    const person = new THREE.Group();
    person.position.set(x, 0, z);
    person.scale.setScalar(scale);
    part(person, new THREE.CylinderGeometry(0.19, 0.28, 0.66, 20), color, [0, 0.33, 0]);
    part(person, new THREE.SphereGeometry(0.22, 20, 16), "#f4d3b0", [0, 0.92, 0], false);
    g.add(person);
  }
}

function envelope(g: THREE.Group) {
  const body = new THREE.Group();
  body.position.set(0, 0.95, 0);
  part(body, panel(2.1, 1.35, 0.3, 0.1), WHITE);
  const flap = new THREE.Shape();
  flap.moveTo(-1, 0.62);
  flap.lineTo(1, 0.62);
  flap.lineTo(0, -0.12);
  flap.closePath();
  part(body, extrude(flap, 0.06), stepColors.announce, [0, 0, 0.18]);
  part(body, new THREE.CylinderGeometry(0.2, 0.2, 0.08, 24).rotateX(Math.PI / 2), "#e4574c", [0, -0.08, 0.24]);
  // notification dot
  part(body, new THREE.SphereGeometry(0.24, 20, 16), "#f0a53a", [1.02, 0.7, 0.15], false);
  g.add(body);
}

function scanner(g: THREE.Group) {
  const phone = new THREE.Group();
  phone.position.set(0, 1.12, 0);
  phone.rotation.x = -0.1;
  part(phone, panel(1.3, 2.1, 0.2, 0.2), DARK);
  part(phone, panel(1.12, 1.8, 0.02, 0.08), WHITE, [0, 0, 0.12], false);
  // A fixed pseudo-QR pattern.
  const qr = ["1110111", "1010101", "1110111", "0001000", "1110101", "1010011", "1110110"];
  qr.forEach((line, row) => {
    for (let col = 0; col < line.length; col++)
      if (line[col] === "1") part(phone, box(0.12, 0.12, 0.03), INK, [-0.39 + col * 0.13, 0.48 - row * 0.13, 0.13], false);
  });
  part(phone, box(1, 0.05, 0.05), "#e4574c", [0, 0.09, 0.17], false);
  part(phone, panel(0.7, 0.2, 0.03, 0.08), stepColors["check-in"], [0, -0.62, 0.14]);
  g.add(phone);

  part(g, new THREE.CylinderGeometry(0.4, 0.4, 0.14, 28).rotateX(Math.PI / 2), stepColors["check-in"], [0.75, 1.9, 0.35]);
  part(g, box(0.1, 0.22, 0.06), WHITE, [0.65, 1.86, 0.45], false).rotateZ(Math.PI / 4);
  part(g, box(0.1, 0.4, 0.06), WHITE, [0.83, 1.92, 0.45], false).rotateZ(-Math.PI / 4);
}

function trophy(g: THREE.Group) {
  const gold = stepColors["wrap-up"];
  part(g, slab(1.1, 0.34, 1.1, 0.12), DARK, [0, 0.17, 0]);
  part(g, new THREE.CylinderGeometry(0.42, 0.5, 0.16, 28), gold, [0, 0.42, 0]);
  part(g, new THREE.CylinderGeometry(0.13, 0.17, 0.45, 20), gold, [0, 0.72, 0]);
  const profile = [
    [0.01, 0],
    [0.34, 0.08],
    [0.56, 0.34],
    [0.66, 0.9],
    [0.72, 1],
    [0.58, 1],
    [0.01, 0.96],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  part(g, new THREE.LatheGeometry(profile, 32), gold, [0, 0.92, 0]);
  for (const side of [-1, 1]) part(g, new THREE.TorusGeometry(0.26, 0.07, 10, 28), gold, [side * 0.7, 1.52, 0], false);
}

const builders: Record<StepId, (g: THREE.Group) => void> = {
  create: calendar,
  tickets: ticket,
  publish: laptop,
  registrations: people,
  announce: envelope,
  "check-in": scanner,
  "wrap-up": trophy,
};

export function buildStation(id: StepId) {
  const station = new THREE.Group();
  const platform = new THREE.Group();
  part(platform, slab(PLATFORM_SIZE, 0.45, PLATFORM_SIZE, 0.4), PAPER, [0, -0.225, 0]);
  part(platform, slab(PLATFORM_SIZE - 0.4, 0.04, PLATFORM_SIZE - 0.4, 0.3), WHITE, [0, 0.02, 0], false);
  const model = new THREE.Group();
  builders[id](model);
  // Turn the fronts toward the camera and let the models fill their platforms.
  model.rotation.y = 0.32;
  model.scale.setScalar(1.12);
  station.add(platform, model);
  return { station, model };
}

export function setStationDone(station: THREE.Object3D, done: boolean) {
  station.traverse((o) => {
    if (o.userData.outline) {
      ((o as LineSegments2).material as LineMaterial).color.set(done ? INK : INK_MUTED);
    } else if (o.userData.color) {
      const material = (o as THREE.Mesh).material as THREE.MeshLambertMaterial;
      if (done) material.color.set(o.userData.color as string);
      else material.color.copy(grayOf(o.userData.color as string));
    }
  });
}
