// Isometric Three.js scene: one station per stage, joined by dotted paths.
import * as THREE from "three";
import { buildStation, PLATFORM_SIZE, setStationDone } from "./journey-models";
import type { StepId } from "./journey-steps";

export interface SceneStep {
  id: StepId;
  done: boolean;
  color: string;
}

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface JourneySceneOptions {
  ids: StepId[];
  /** Called with the pixel position under each station whenever the layout changes. */
  onLayout: (labels: ScreenPoint[]) => void;
  onSelect: (index: number) => void;
}

const PENDING = "#c3cad5";
const ELEVATION = Math.atan(1 / Math.SQRT2); // true isometric
// Unit vectors on the ground that point right and down on screen.
const RIGHT = new THREE.Vector3(1, 0, -1).normalize();
const DOWN = new THREE.Vector3(1, 0, 1).normalize();

/** Snake layout: left to right, then back, so the path never crosses itself. */
function layout(count: number, columns: number) {
  const gapU = columns > 2 ? 5.4 : 4.8;
  const gapV = 9.6;
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / columns);
    const inRow = i % columns;
    const col = row % 2 ? columns - 1 - inRow : inRow;
    const zig = columns > 2 ? (col % 2 ? 0.9 : -0.9) : 0;
    return new THREE.Vector3().addScaledVector(RIGHT, col * gapU).addScaledVector(DOWN, row * gapV + zig);
  });
}

function buildGrid(center: THREE.Vector3) {
  const half = 40;
  const step = 1.2;
  const base = new THREE.Color("#dde1e8");
  const fade = new THREE.Color("#ffffff");
  const positions: number[] = [];
  const colors: number[] = [];
  const push = (x: number, z: number) => {
    const t = Math.min(1, Math.hypot(x, z) / (half * 0.62));
    const c = base.clone().lerp(fade, t * t);
    positions.push(x + center.x, -0.5, z + center.z);
    colors.push(c.r, c.g, c.b);
  };
  const segments = 24;
  for (let a = -half; a <= half; a += step) {
    for (let s = 0; s < segments; s++) {
      const from = -half + (s / segments) * half * 2;
      const to = -half + ((s + 1) / segments) * half * 2;
      push(a, from);
      push(a, to);
      push(from, a);
      push(to, a);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ vertexColors: true }));
}

function disposeTree(root: THREE.Object3D) {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    mesh.geometry?.dispose();
    if (mesh.material) for (const m of [mesh.material].flat()) m.dispose();
  });
}

/** Mounts the scene into `host`. Throws if WebGL is not available. */
export function createJourneyScene(host: HTMLElement, { ids, onLayout, onSelect }: JourneySceneOptions) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const canvas = renderer.domElement;
  canvas.style.display = "block";
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 400);
  scene.add(new THREE.AmbientLight("#ffffff", 2.1));
  const sun = new THREE.DirectionalLight("#ffffff", 1.35);
  sun.position.set(2, 8, 5);
  scene.add(sun);

  const stations = ids.map((id) => buildStation(id));
  stations.forEach(({ station }, i) => {
    station.userData.index = i;
    setStationDone(station, false);
    scene.add(station);
  });

  const dotGeometry = new THREE.CylinderGeometry(0.13, 0.13, 0.08, 16);
  const paths = new THREE.Group();
  scene.add(paths);

  const ring = (opacity: number) => {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(2.3, 2.46, 4, 1).rotateZ(Math.PI / 4).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false }),
    );
    // A 4-segment ring rotated 45 degrees is a square frame around the platform.
    mesh.scale.setScalar((PLATFORM_SIZE / 3) * 1.02);
    mesh.position.y = -0.44;
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  };
  const selectedRing = ring(1);
  const currentRing = ring(0.6);

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let steps: SceneStep[] = [];
  let selected = 0;
  let current = -1;
  let hovered = -1;
  let columns = 0;
  let positions: THREE.Vector3[] = [];
  let grid: THREE.LineSegments | undefined;
  let curves: THREE.QuadraticBezierCurve3[] = [];
  const travellers: THREE.Mesh[] = [];

  function buildPaths() {
    disposeTree(paths);
    paths.clear();
    travellers.length = 0;
    curves = positions.slice(1).map((to, i) => {
      const from = positions[i];
      const dir = to.clone().sub(from).normalize();
      const start = from.clone().addScaledVector(dir, 2.15).setY(-0.35);
      const end = to.clone().addScaledVector(dir, -2.15).setY(-0.35);
      const mid = start.clone().lerp(end, 0.5);
      mid.addScaledVector(new THREE.Vector3(-dir.z, 0, dir.x), 0.45);
      return new THREE.QuadraticBezierCurve3(start, mid, end);
    });
    curves.forEach((curve, i) => {
      const reached = !!steps[i]?.done && !!steps[i + 1]?.done;
      const material = new THREE.MeshBasicMaterial({ color: reached ? steps[i + 1].color : PENDING });
      const count = Math.max(3, Math.round(curve.getLength() / 0.48));
      for (let d = 0; d <= count; d++) {
        const dot = new THREE.Mesh(dotGeometry.clone(), material);
        dot.position.copy(curve.getPoint(d / count));
        paths.add(dot);
      }
    });
    // Moving dots lead into the next stage to be done.
    if (current > 0 && !reducedMotion) {
      for (let k = 0; k < 3; k++) {
        const dot = new THREE.Mesh(dotGeometry.clone(), new THREE.MeshBasicMaterial({ color: steps[current].color }));
        dot.scale.set(1.5, 1.6, 1.5);
        dot.userData.offset = k / 3;
        travellers.push(dot);
        paths.add(dot);
      }
    }
  }

  function placeRings() {
    selectedRing.visible = !!positions[selected];
    if (positions[selected]) {
      selectedRing.position.set(positions[selected].x, -0.46, positions[selected].z);
      selectedRing.material.color.set(steps[selected]?.done ? steps[selected].color : "#667085");
    }
    currentRing.visible = current >= 0 && current !== selected;
    if (positions[current]) {
      currentRing.position.set(positions[current].x, -0.47, positions[current].z);
      currentRing.material.color.set(steps[current].color);
    }
  }

  function resize() {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height);

    const nextColumns = width >= 640 ? 4 : 2;
    if (nextColumns !== columns) {
      columns = nextColumns;
      positions = layout(ids.length, columns);
      stations.forEach(({ station }, i) => station.position.copy(positions[i]));
      buildPaths();
      placeRings();
    }

    const box = new THREE.Box3().setFromPoints(positions);
    const center = box.getCenter(new THREE.Vector3());
    if (grid) {
      scene.remove(grid);
      disposeTree(grid);
    }
    grid = buildGrid(center);
    scene.add(grid);

    camera.position.set(1, 0, 1).normalize().multiplyScalar(Math.cos(ELEVATION));
    camera.position.y = Math.sin(ELEVATION);
    camera.position.multiplyScalar(100).add(center);
    camera.lookAt(center);
    camera.updateMatrixWorld();

    // Fit every station (platform, model and label room) inside the view.
    const view = new THREE.Box2();
    const half = PLATFORM_SIZE / 2;
    for (const p of positions) {
      for (const [dx, dy, dz] of [
        [-half, 0, half],
        [half, 0, -half],
        [half, -0.45, half],
        [-half, 2.8, -half],
      ]) {
        const v = new THREE.Vector3(p.x + dx, dy, p.z + dz).applyMatrix4(camera.matrixWorldInverse);
        view.expandByPoint(new THREE.Vector2(v.x, v.y));
      }
    }
    view.min.y -= 1.4; // labels sit under the platforms
    const size = view.getSize(new THREE.Vector2()).addScalar(1.2);
    const mid = view.getCenter(new THREE.Vector2());
    const unit = Math.max(size.x / width, size.y / height);
    camera.left = mid.x - (width * unit) / 2;
    camera.right = mid.x + (width * unit) / 2;
    camera.top = mid.y + (height * unit) / 2;
    camera.bottom = mid.y - (height * unit) / 2;
    camera.updateProjectionMatrix();

    onLayout(
      positions.map((p) => {
        const v = new THREE.Vector3(p.x + half, -0.45, p.z + half).project(camera);
        return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height };
      }),
    );
    render(performance.now());
  }

  function render(time: number) {
    const t = time / 1000;
    stations.forEach(({ model }, i) => {
      const lift = i === hovered || i === selected ? 0.25 : 0;
      const bob = !reducedMotion && i === selected ? Math.sin(t * 2.4) * 0.09 : 0;
      model.position.y += (lift + bob - model.position.y) * (reducedMotion ? 1 : 0.18);
    });
    const curve = curves[current - 1];
    if (curve) for (const dot of travellers) dot.position.copy(curve.getPoint((t * 0.45 + (dot.userData.offset as number)) % 1));
    if (currentRing.visible && !reducedMotion) currentRing.material.opacity = 0.45 + Math.sin(t * 3) * 0.3;
    renderer.render(scene, camera);
  }

  const raycaster = new THREE.Raycaster();
  function stationAt(event: PointerEvent | MouseEvent) {
    const r = canvas.getBoundingClientRect();
    const pointer = new THREE.Vector2(((event.clientX - r.left) / r.width) * 2 - 1, -((event.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    let hit: THREE.Object3D | null = raycaster.intersectObjects(
      stations.map((s) => s.station),
      true,
    )[0]?.object;
    while (hit && hit.userData.index === undefined) hit = hit.parent;
    return hit ? (hit.userData.index as number) : -1;
  }
  const onMove = (e: PointerEvent) => {
    hovered = stationAt(e);
    canvas.style.cursor = hovered >= 0 ? "pointer" : "default";
    if (reducedMotion) render(0);
  };
  const onLeave = () => {
    hovered = -1;
    if (reducedMotion) render(0);
  };
  const onClick = (e: MouseEvent) => {
    const index = stationAt(e);
    if (index >= 0) onSelect(index);
  };
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerleave", onLeave);
  canvas.addEventListener("click", onClick);

  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  if (!reducedMotion) renderer.setAnimationLoop(render);

  return {
    update(nextSteps: SceneStep[], nextSelected: number) {
      const progressChanged = nextSteps.some((s, i) => s.done !== steps[i]?.done);
      steps = nextSteps;
      selected = nextSelected;
      if (progressChanged) {
        current = steps.findIndex((s) => !s.done);
        stations.forEach(({ station }, i) => setStationDone(station, steps[i].done));
        buildPaths();
      }
      placeRings();
      if (reducedMotion) render(0);
    },
    dispose() {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("click", onClick);
      disposeTree(scene);
      dotGeometry.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}

export type JourneyScene = ReturnType<typeof createJourneyScene>;
