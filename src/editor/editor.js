import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export function createEditor({ viewport, objectList, inspector, onChange }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#171b22");

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
  camera.position.set(5, 4, 6);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  viewport.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;

  scene.add(new THREE.HemisphereLight(0xffffff, 0x566070, 2));
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
  keyLight.position.set(4, 8, 5);
  scene.add(keyLight);

  const grid = new THREE.GridHelper(20, 20, 0x536071, 0x303844);
  scene.add(grid);

  const objects = new Map();
  let selectedId = null;
  let projectName = "Untitled Project";

  function resize() {
    const width = Math.max(viewport.clientWidth, 1);
    const height = Math.max(viewport.clientHeight, 1);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(viewport);
  resize();

  function serialize() {
    return {
      format: "voxiom-project",
      version: 1,
      name: projectName,
      objects: [...objects.entries()].map(([id, mesh]) => ({
        id,
        name: mesh.name,
        type: mesh.userData.primitive || "box",
        position: mesh.position.toArray(),
        rotation: mesh.rotation.toArray().slice(0, 3),
        scale: mesh.scale.toArray(),
        color: "#" + mesh.material.color.getHexString()
      }))
    };
  }

  function notify() {
    renderObjectList();
    renderInspector();
    onChange(serialize());
  }

  function addCube(data = {}) {
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshStandardMaterial({ color: data.color || "#8b9cff", roughness: 0.55 });
    const mesh = new THREE.Mesh(geometry, material);
    const id = data.id || crypto.randomUUID();
    mesh.name = data.name || `Cube ${objects.size + 1}`;
    mesh.userData.primitive = "box";
    mesh.position.fromArray(data.position || [0, 0.5, 0]);
    if (data.rotation) mesh.rotation.set(...data.rotation);
    mesh.scale.fromArray(data.scale || [1, 1, 1]);
    mesh.userData.voxiomId = id;
    objects.set(id, mesh);
    scene.add(mesh);
    selectedId = id;
    notify();
  }

  function renderObjectList() {
    objectList.innerHTML = "";
    for (const [id, mesh] of objects) {
      const button = document.createElement("button");
      button.className = "object-row" + (id === selectedId ? " active" : "");
      button.textContent = "◇  " + mesh.name;
      button.addEventListener("click", () => {
        selectedId = id;
        renderObjectList();
        renderInspector();
      });
      objectList.appendChild(button);
    }
  }

  function renderInspector() {
    inspector.innerHTML = "";
    const mesh = objects.get(selectedId);
    if (!mesh) {
      inspector.innerHTML = '<p class="muted">Select an object to inspect its properties.</p>';
      return;
    }

    const fields = [
      ["Position X", "position", 0], ["Position Y", "position", 1], ["Position Z", "position", 2],
      ["Scale X", "scale", 0], ["Scale Y", "scale", 1], ["Scale Z", "scale", 2]
    ];
    const title = document.createElement("div");
    title.className = "inspector-object-name";
    title.textContent = mesh.name;
    inspector.appendChild(title);

    for (const [label, property, axis] of fields) {
      const wrap = document.createElement("label");
      wrap.className = "property-field";
      const text = document.createElement("span");
      text.textContent = label;
      const input = document.createElement("input");
      input.type = "number";
      input.step = "0.1";
      input.value = mesh[property].toArray()[axis];
      input.addEventListener("change", () => {
        const values = mesh[property].toArray();
        values[axis] = Number(input.value);
        mesh[property].fromArray(values);
        onChange(serialize());
      });
      wrap.append(text, input);
      inspector.appendChild(wrap);
    }

    const colorWrap = document.createElement("label");
    colorWrap.className = "property-field";
    colorWrap.innerHTML = "<span>Material color</span>";
    const color = document.createElement("input");
    color.type = "color";
    color.value = "#" + mesh.material.color.getHexString();
    color.addEventListener("input", () => {
      mesh.material.color.set(color.value);
      onChange(serialize());
    });
    colorWrap.appendChild(color);
    inspector.appendChild(colorWrap);
  }

  function newProject() {
    for (const mesh of objects.values()) {
      scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    objects.clear();
    projectName = "Untitled Project";
    addCube();
  }

  function loadSnapshot(snapshot) {
    if (!snapshot || snapshot.format !== "voxiom-project" || !Array.isArray(snapshot.objects)) {
      throw new Error("Invalid Voxiom project");
    }
    for (const mesh of objects.values()) {
      scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    objects.clear();
    projectName = snapshot.name || "Imported Project";
    for (const item of snapshot.objects) addCube(item);
    if (snapshot.objects.length === 0) notify();
    document.querySelector("#project-name").textContent = projectName;
  }

  function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  }
  animate();

  return {
    newProject,
    addCube,
    getSnapshot: serialize,
    loadSnapshot
  };
}
