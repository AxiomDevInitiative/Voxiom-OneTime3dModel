import "./styles.css";
import { createEditor } from "./editor/editor.js";
import { createProjectStore } from "./storage/project-store.js";

const root = document.querySelector("#app");

root.innerHTML = `
  <main class="shell">
    <header class="topbar">
      <a class="brand" href="/" aria-label="Voxiom home">
        <span class="brand-mark">V</span>
        <span>VOXIOM</span>
      </a>
      <div class="topbar-meta">
        <span class="status-dot"></span>
        <span>LOCAL WORKSPACE</span>
      </div>
      <button class="button button-quiet" id="export-project" type="button">Export project</button>
    </header>

    <section class="welcome" id="welcome">
      <div class="eyebrow">ONE-TIME 3D WORKSPACE</div>
      <h1>Make something<br /><span>three-dimensional.</span></h1>
      <p>Create a fresh scene or import a project file. Your working project stays in this browser.</p>
      <div class="welcome-actions">
        <button class="button button-primary" id="new-project" type="button">＋ New project</button>
        <label class="button button-secondary" for="import-project">Import project</label>
        <input id="import-project" type="file" accept=".voxiom,.json,.glb,.gltf,.obj" hidden />
      </div>
      <div class="privacy-note">No account · Local browser storage · Export when finished</div>
    </section>

    <section class="editor-layout hidden" id="editor-layout">
      <aside class="panel hierarchy-panel">
        <div class="panel-heading"><span>SCENE</span><button id="add-cube" class="icon-button" title="Add cube">＋</button></div>
        <div id="object-list" class="object-list"></div>
        <div class="panel-foot">OBJECT HIERARCHY</div>
      </aside>

      <section class="viewport-panel">
        <div class="viewport-toolbar">
          <span id="project-name">Untitled Project</span>
          <span class="viewport-hint">Drag to orbit · Scroll to zoom</span>
        </div>
        <div id="viewport" class="viewport"></div>
        <div class="viewport-footer"><span>PERSP</span><span id="object-count">0 OBJECTS</span></div>
      </section>

      <aside class="panel inspector-panel">
        <div class="panel-heading">INSPECTOR</div>
        <div id="inspector-content" class="inspector-content">
          <p class="muted">Select an object to inspect its properties.</p>
        </div>
      </aside>
    </section>
  </main>
`;

const store = createProjectStore();
const editor = createEditor({
  viewport: document.querySelector("#viewport"),
  objectList: document.querySelector("#object-list"),
  inspector: document.querySelector("#inspector-content"),
  onChange: (snapshot) => {
    document.querySelector("#object-count").textContent = `${snapshot.objects.length} OBJECTS`;
    store.save(snapshot);
  }
});

document.querySelector("#new-project").addEventListener("click", async () => {
  editor.newProject();
  document.querySelector("#welcome").classList.add("hidden");
  document.querySelector("#editor-layout").classList.remove("hidden");
});

document.querySelector("#add-cube").addEventListener("click", () => editor.addCube());

document.querySelector("#export-project").addEventListener("click", () => {
  const data = JSON.stringify(editor.getSnapshot(), null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "voxiom-project.voxiom";
  link.click();
  URL.revokeObjectURL(link.href);
});

document.querySelector("#import-project").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    editor.loadSnapshot(JSON.parse(text));
    document.querySelector("#welcome").classList.add("hidden");
    document.querySelector("#editor-layout").classList.remove("hidden");
  } catch {
    alert("That project file could not be opened.");
  }
});

const saved = await store.load();
if (saved) {
  editor.loadSnapshot(saved);
  document.querySelector("#welcome").classList.add("hidden");
  document.querySelector("#editor-layout").classList.remove("hidden");
}
