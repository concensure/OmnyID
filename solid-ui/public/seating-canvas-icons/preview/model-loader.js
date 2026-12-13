// Reference loader for the models-3d recipes. Pass in the THREE namespace.
// Units are metres, y is up, the origin is the centre of the item's footprint.
window.createSeatModelBuilder = function createSeatModelBuilder(THREE, materialDefs) {
  const materials = {};
  for (const [name, def] of Object.entries(materialDefs)) {
    materials[name] = new THREE.MeshStandardMaterial({
      color: def.color,
      roughness: def.roughness ?? 0.85,
      metalness: def.metalness ?? 0,
      emissive: def.emissive ?? '#000000',
      transparent: def.opacity !== undefined,
      opacity: def.opacity ?? 1,
      depthWrite: def.opacity === undefined,
    });
  }
  const geometries = new Map();
  const geometry = (key, create) => {
    if (!geometries.has(key)) geometries.set(key, create());
    return geometries.get(key);
  };
  const radians = (degrees) => (degrees * Math.PI) / 180;

  function mesh([type, material, a, b, c]) {
    let shape;
    let rotation = c;
    if (type === 'box') {
      shape = geometry(`box${b}`, () => new THREE.BoxGeometry(...b));
    } else if (type === 'cyl') {
      const [bottom, height, top] = b;
      shape = geometry(`cyl${b}`, () => new THREE.CylinderGeometry(top, bottom, height, 24));
    } else if (type === 'sph') {
      shape = geometry(`sph${b[0]}`, () => new THREE.SphereGeometry(b[0], 10, 8));
    } else if (type === 'ring') {
      const [radius, tube, arc] = b;
      shape = geometry(`ring${b}`,
        () => new THREE.TorusGeometry(radius, tube, 8, 48, radians(arc)));
    } else if (type === 'rod') {
      const from = new THREE.Vector3(...a);
      const direction = new THREE.Vector3(...b).sub(from);
      const length = direction.length();
      const key = `rod${c},${length.toFixed(3)}`;
      shape = geometry(key, () => new THREE.CylinderGeometry(c, c, length, 8));
      const rod = new THREE.Mesh(shape, materials[material]);
      rod.position.copy(from).addScaledVector(direction, 0.5);
      rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
      return rod;
    } else {
      throw new Error(`Unknown shape "${type}". Use box, cyl, sph, ring or rod.`);
    }
    const object = new THREE.Mesh(shape, materials[material]);
    object.position.set(...a);
    if (type === 'sph') object.scale.set(b[1], b[2], b[3]);
    if (rotation) object.rotation.set(...rotation.map(radians));
    return object;
  }

  return {
    build(parts) {
      const group = new THREE.Group();
      for (const part of parts) group.add(mesh(part));
      return group;
    },
    dispose() {
      geometries.forEach((shape) => shape.dispose());
      Object.values(materials).forEach((material) => material.dispose());
    },
  };
};
