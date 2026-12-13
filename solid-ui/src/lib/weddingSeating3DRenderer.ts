import type { WeddingSeating3DEffect } from "@/lib/weddingSeating3DEffectState";
import type { WeddingSeating3DProjection } from "@/lib/weddingSeating3DProjectionState";

export type WeddingSeating3DSelection = {
  kind: "guest" | "table" | "dance_floor";
  id: string;
  label: string;
};

export type WeddingSeating3DRenderer = {
  rebuild: (projection: WeddingSeating3DProjection) => void;
  play: (effect: WeddingSeating3DEffect, options: { reducedMotion: boolean; loop: boolean }) => void;
  stop: () => void;
  resetCamera: (mode?: "overhead" | "diorama") => void;
  select: (selection: WeddingSeating3DSelection | null) => void;
  dispose: () => void;
};

export function createWeddingSeating3DRenderer(input: {
  THREE: any;
  host: HTMLElement;
  projection: WeddingSeating3DProjection;
  onSelect: (selection: WeddingSeating3DSelection | null) => void;
  onStatus: (status: "ready" | "playing" | "stopped" | "complete" | "context_lost") => void;
}): WeddingSeating3DRenderer {
  const { THREE, host } = input;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = false;
  renderer.domElement.setAttribute("aria-label", "Read-only three-dimensional seating preview");
  renderer.domElement.setAttribute("role", "img");
  renderer.domElement.className = "h-full w-full rounded-xl";
  host.replaceChildren(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf7f3ea);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
  const ambient = new THREE.HemisphereLight(0xfffbeb, 0x36534a, 2.2);
  const keyLight = new THREE.DirectionalLight(0xffe9c7, 2.4);
  keyLight.position.set(6, 14, 8);
  scene.add(ambient, keyLight);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(28, 20),
    new THREE.MeshStandardMaterial({ color: 0xe8dfcf, roughness: 0.95, metalness: 0 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.03;
  scene.add(ground);

  const root = new THREE.Group();
  scene.add(root);
  const tableMaterials = {
    top: new THREE.MeshStandardMaterial({ color: 0xfaf7f0, roughness: 0.84 }),
    edge: new THREE.MeshStandardMaterial({ color: 0x155e57, roughness: 0.7 }),
  };
  const chairMaterial = new THREE.MeshStandardMaterial({ color: 0xc6b79f, roughness: 0.9 });
  const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0x2f766f, roughness: 0.78 });
  const headMaterial = new THREE.MeshStandardMaterial({ color: 0xc99574, roughness: 0.9 });
  const floorMaterial = new THREE.MeshStandardMaterial({ color: 0xc9b4e8, roughness: 0.8, transparent: true, opacity: 0.78 });
  // Existing saved floor kinds get small, recognisable three-dimensional forms.
  // New icon-library IDs intentionally do not enter this path until the AFP
  // seating schema can persist them safely.
  const featureMaterials = {
    dance_floor: new THREE.MeshStandardMaterial({ color: 0x8e73c4, roughness: 0.68, transparent: true, opacity: 0.82 }),
    entertainment: new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.62 }),
    food: new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.76 }),
    welcome: new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.76 }),
    lounge: new THREE.MeshStandardMaterial({ color: 0x9f5f80, roughness: 0.78 }),
    custom: new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8, transparent: true, opacity: 0.74 }),
  };
  const constellationMaterial = new THREE.LineBasicMaterial({ color: 0x6d5aa6, transparent: true, opacity: 0 });
  const rippleMaterial = new THREE.MeshBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0, side: THREE.DoubleSide });
  const selectionMaterial = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.88, side: THREE.DoubleSide });
  const shared = {
    roundTable: new THREE.CylinderGeometry(1.45, 1.45, 0.18, 32),
    rectangleTable: new THREE.BoxGeometry(2.8, 0.18, 1.55),
    headTable: new THREE.BoxGeometry(4.2, 0.18, 1.1),
    chair: new THREE.BoxGeometry(0.44, 0.42, 0.44),
    body: new THREE.CylinderGeometry(0.22, 0.32, 0.72, 12),
    head: new THREE.SphereGeometry(0.21, 14, 10),
    danceFloor: new THREE.BoxGeometry(1, 0.08, 1),
    raisedFeature: new THREE.BoxGeometry(1, 0.42, 1),
    roundFeature: new THREE.CylinderGeometry(0.5, 0.5, 0.3, 24),
    ripple: new THREE.RingGeometry(0.7, 0.82, 48),
    selectionHalo: new THREE.RingGeometry(0.78, 0.94, 48),
  };
  const selectionHalo = new THREE.Mesh(shared.selectionHalo, selectionMaterial);
  selectionHalo.rotation.x = -Math.PI / 2;
  selectionHalo.position.y = 0.16;
  selectionHalo.visible = false;
  scene.add(selectionHalo);
  let revealables: any[] = [];
  let constellationLines: any[] = [];
  let rippleMeshes: any[] = [];
  let ownedGeometries: any[] = [];
  let guestPositions = new Map<string, any>();
  let selectionTargets = new Map<string, { position: any; radius: number }>();
  let frame = 0;
  let loopTimer: ReturnType<typeof globalThis.setTimeout> | undefined;
  let disposed = false;
  let selectedGuestId: string | null = null;
  let selectedSelection: WeddingSeating3DSelection | null = null;
  let activeEffect: WeddingSeating3DEffect = "miniature_reveal";
  let activeProgress = 1;

  const worldPosition = (x: number, y: number) => ({ x: (x - 45) * 0.22, z: (y - 42) * 0.16 });
  const render = () => { if (!disposed) renderer.render(scene, camera); };
  const clearRoot = () => {
    ownedGeometries.forEach((geometry) => geometry.dispose());
    ownedGeometries = [];
    while (root.children.length) root.remove(root.children[0]);
    revealables = [];
    constellationLines = [];
    rippleMeshes = [];
    guestPositions = new Map();
    selectionTargets = new Map();
    selectionHalo.visible = false;
    delete renderer.domElement.dataset.selectedKind;
    delete renderer.domElement.dataset.selectedId;
  };
  const selectable = (object: any, kind: WeddingSeating3DSelection["kind"], id: string, label: string) => {
    object.userData.selection = { kind, id, label };
    return object;
  };
  const selectionKey = (selection: Pick<WeddingSeating3DSelection, "kind" | "id">) => `${selection.kind}:${selection.id}`;
  const applySelectionFocus = (selection: WeddingSeating3DSelection | null) => {
    if (!selection) {
      selectionHalo.visible = false;
      delete renderer.domElement.dataset.selectedKind;
      delete renderer.domElement.dataset.selectedId;
      return;
    }
    const target = selectionTargets.get(selectionKey(selection));
    if (!target) {
      selectionHalo.visible = false;
      delete renderer.domElement.dataset.selectedKind;
      delete renderer.domElement.dataset.selectedId;
      return;
    }
    selectionHalo.visible = true;
    selectionHalo.position.set(target.position.x, 0.16, target.position.z);
    selectionHalo.scale.setScalar(target.radius);
    renderer.domElement.dataset.selectedKind = selection.kind;
    renderer.domElement.dataset.selectedId = selection.id;
  };

  function rebuild(projection: WeddingSeating3DProjection): void {
    cancelAnimationFrame(frame);
    if (loopTimer !== undefined) clearTimeout(loopTimer);
    clearRoot();
    for (const table of projection.tables) {
      const position = worldPosition(table.x, table.y);
      const group = selectable(new THREE.Group(), "table", table.id, table.label);
      group.position.set(position.x, 0, position.z);
      const geometry = (table.shape === "round" || table.shape === "oval") ? shared.roundTable : table.shape === "head" ? shared.headTable : shared.rectangleTable;
      const top = selectable(new THREE.Mesh(geometry, tableMaterials.top), "table", table.id, table.label);
      top.position.y = table.shape === "ceremony_row" ? 0.1 : 0.72;
      if (table.bodyPixels) {
        const round = table.shape === "round" || table.shape === "oval";
        top.scale.set(table.bodyPixels.width * 0.018 / (round ? 2.9 : table.shape === "head" ? 4.2 : 2.8), table.shape === "ceremony_row" ? 0.2 : 1, table.bodyPixels.height * 0.018 / (round ? 2.9 : table.shape === "head" ? 1.1 : 1.55));
      }
      top.rotation.y = -table.rotation * Math.PI / 180;
      group.add(top);
      root.add(group);
      revealables.push(group);
      selectionTargets.set(selectionKey({ kind: "table", id: table.id }), {
        position: new THREE.Vector3(position.x, 0.16, position.z),
        radius: table.shape === "head" ? 2.4 : table.shape === "round" ? 1.85 : 1.75,
      });
      for (const seat of table.seats) {
        const chairX = position.x + seat.x * 0.018;
        const chairZ = position.z + seat.y * 0.018;
        const chair = new THREE.Mesh(shared.chair, chairMaterial);
        chair.position.set(chairX, 0.23, chairZ);
        chair.lookAt(position.x, 0.23, position.z);
        root.add(chair);
        revealables.push(chair);
        if (!seat.guest) continue;
        const figure = selectable(new THREE.Group(), "guest", seat.guest.id, seat.guest.label);
        const body = selectable(new THREE.Mesh(shared.body, bodyMaterial), "guest", seat.guest.id, seat.guest.label);
        const head = selectable(new THREE.Mesh(shared.head, headMaterial), "guest", seat.guest.id, seat.guest.label);
        body.position.y = 0.72;
        head.position.y = 1.25;
        figure.add(body, head);
        figure.position.set(chairX, 0, chairZ);
        figure.lookAt(position.x, 0, position.z);
        root.add(figure);
        revealables.push(figure);
        guestPositions.set(seat.guest.id, new THREE.Vector3(chairX, 1.05, chairZ));
        selectionTargets.set(selectionKey({ kind: "guest", id: seat.guest.id }), {
          position: new THREE.Vector3(chairX, 0.16, chairZ), radius: 0.55,
        });
      }
    }
    for (const floor of projection.danceFloors) {
      const position = worldPosition(floor.x, floor.y);
      const floorGroup = selectable(new THREE.Group(), "dance_floor", floor.id, floor.label);
      floorGroup.position.set(position.x, 0, position.z);
      const kind = floor.kind;
      const elevated = kind === "dj_booth" || kind === "band_stage" || kind === "bar" || kind === "buffet" || kind === "photo_booth";
      const rounded = kind === "cake_table" || kind === "gift_table" || kind === "lounge";
      const material = kind === "dance_floor" ? featureMaterials.dance_floor
        : kind === "dj_booth" || kind === "band_stage" ? featureMaterials.entertainment
          : kind === "bar" || kind === "buffet" || kind === "cake_table" ? featureMaterials.food
            : kind === "entrance" || kind === "photo_booth" || kind === "gift_table" ? featureMaterials.welcome
              : kind === "lounge" ? featureMaterials.lounge : kind === "custom" ? featureMaterials.custom : floorMaterial;
      const geometry = rounded ? shared.roundFeature : elevated ? shared.raisedFeature : shared.danceFloor;
      const mesh = selectable(new THREE.Mesh(geometry, material), "dance_floor", floor.id, floor.label);
      mesh.position.set(0, elevated || rounded ? 0.21 : 0.06, 0);
      mesh.scale.set((floor.widthMeters ?? floor.width * 4.5 / 60) * (projection.pixelsPerMeter ?? 60) * 0.018, 1, (floor.depthMeters ?? floor.height * 3.4 / 60) * (projection.pixelsPerMeter ?? 60) * 0.018);
      mesh.rotation.y = -floor.rotation * Math.PI / 180;
      floorGroup.add(mesh);
      root.add(floorGroup);
      revealables.push(floorGroup);
      selectionTargets.set(selectionKey({ kind: "dance_floor", id: floor.id }), {
        position: new THREE.Vector3(position.x, 0.16, position.z),
        radius: Math.max(0.9, Math.max(floor.width * 0.09, floor.height * 0.075) + 0.22),
      });
      if (kind === "dance_floor") {
        const ripple = new THREE.Mesh(shared.ripple, rippleMaterial);
        ripple.rotation.x = -Math.PI / 2;
        ripple.position.set(position.x, 0.13, position.z);
        root.add(ripple);
        rippleMeshes.push(ripple);
      }
    }
    for (const edge of projection.constellationEdges) {
      const from = guestPositions.get(edge.fromGuestId);
      const to = guestPositions.get(edge.toGuestId);
      if (!from || !to) continue;
      const lineGeometry = new THREE.BufferGeometry().setFromPoints([from, to]);
      ownedGeometries.push(lineGeometry);
      const line = new THREE.Line(lineGeometry, constellationMaterial);
      line.userData.guestIds = [edge.fromGuestId, edge.toGuestId];
      line.visible = false;
      root.add(line);
      constellationLines.push(line);
    }
    applySelectionFocus(selectedSelection);
    resetCamera("diorama");
    input.onStatus("ready");
  }

  function resetCamera(mode: "overhead" | "diorama" = "diorama"): void {
    if (mode === "overhead") camera.position.set(0, 22, 0.01);
    else camera.position.set(12, 13, 16);
    camera.lookAt(0, 0, 0);
    render();
  }

  function applyProgress(effect: WeddingSeating3DEffect, progress: number): void {
    activeEffect = effect;
    activeProgress = progress;
    const eased = 1 - Math.pow(1 - progress, 3);
    constellationLines.forEach((line) => {
      line.visible = effect === "guest_constellations"
        && (!selectedGuestId || line.userData.guestIds?.includes(selectedGuestId));
      constellationMaterial.opacity = effect === "guest_constellations" ? eased * 0.7 : 0;
    });
    rippleMeshes.forEach((ripple, index) => {
      ripple.visible = effect === "dance_floor_ripple";
      const phase = (progress + index * 0.17) % 1;
      ripple.scale.setScalar(0.5 + phase * 4.5);
      rippleMaterial.opacity = effect === "dance_floor_ripple" ? (1 - phase) * 0.72 : 0;
    });
    revealables.forEach((object, index) => {
      const local = effect === "miniature_reveal" ? Math.max(0, Math.min(1, progress * 1.5 - index / Math.max(1, revealables.length) * 0.5)) : 1;
      object.scale.setScalar(0.05 + (1 - Math.pow(1 - local, 3)) * 0.95);
      object.visible = local > 0 || effect !== "miniature_reveal";
    });
    keyLight.intensity = effect === "miniature_reveal" ? 1.6 + Math.sin(eased * Math.PI) * 2.2 : 2.4;
    render();
  }

  function stop(): void {
    cancelAnimationFrame(frame);
    if (loopTimer !== undefined) clearTimeout(loopTimer);
    input.onStatus("stopped");
  }

  function play(effect: WeddingSeating3DEffect, options: { reducedMotion: boolean; loop: boolean }): void {
    stop();
    input.onStatus("playing");
    if (options.reducedMotion) {
      applyProgress(effect, 1);
      input.onStatus("complete");
      return;
    }
    const duration = effect === "miniature_reveal" ? 2200 : 1800;
    const startedAt = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      applyProgress(effect, progress);
      if (progress < 1) frame = requestAnimationFrame(tick);
      else {
        input.onStatus("complete");
        if (options.loop) loopTimer = globalThis.setTimeout(() => play(effect, options), 350);
      }
    };
    frame = requestAnimationFrame(tick);
  }

  const resize = () => {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    render();
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  resize();
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const selectFromPointer = (event: PointerEvent) => {
    const bounds = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
    pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(root.children, true)[0]?.object;
    let current = hit;
    while (current && !current.userData?.selection) current = current.parent;
    input.onSelect(current?.userData?.selection ?? null);
  };
  renderer.domElement.addEventListener("pointerup", selectFromPointer);
  const contextLost = (event: Event) => {
    event.preventDefault();
    stop();
    input.onStatus("context_lost");
  };
  renderer.domElement.addEventListener("webglcontextlost", contextLost);
  rebuild(input.projection);

  return {
    rebuild,
    play,
    stop,
    resetCamera,
    select: (selection) => {
      selectedSelection = selection;
      selectedGuestId = selection?.kind === "guest" ? selection.id : null;
      applySelectionFocus(selection);
      applyProgress(activeEffect, activeProgress);
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frame);
      if (loopTimer !== undefined) clearTimeout(loopTimer);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointerup", selectFromPointer);
      renderer.domElement.removeEventListener("webglcontextlost", contextLost);
      Object.values(shared).forEach((geometry: any) => geometry.dispose());
      Object.values(tableMaterials).forEach((material: any) => material.dispose());
      [chairMaterial, bodyMaterial, headMaterial, floorMaterial, constellationMaterial, rippleMaterial, selectionMaterial, ...Object.values(featureMaterials)].forEach((material: any) => material.dispose());
      ground.geometry.dispose();
      ground.material.dispose();
      renderer.dispose();
      renderer.forceContextLoss?.();
      host.replaceChildren();
    },
  };
}
