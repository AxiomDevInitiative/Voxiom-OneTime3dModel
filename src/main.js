import "./styles.css";
import { createEditor } from "./editor/editor.js";
import { createProjectStore } from "./storage/project-store.js";

const root = document.querySelector("#app");

root.innerHTML = `
  <main class="shell">
    <section class="welcome" id="welcome">
      <div class="welcome-brand"><span class="brand-mark">V</span> VOXIOM</div>
      <div class="eyebrow">ONE-TIME 3D WORKSPACE</div>
      <h1>Make something<br /><span>three-dimensional.</span></h1>
      <p>Create a fresh scene or open a Voxiom project. Your work is saved locally in this browser.</p>
      <div class="welcome-actions">
        <button class="button button-primary" id="new-project" type="button">＋ New project</button>
        <label class="button button-secondary" for="import-project">Import project</label>
        <input id="import-project" type="file" accept=".voxiom,.json" hidden />
      </div>
      <div class="privacy-note">No account · Local browser storage · Export when finished</div>
    </section>

    <section class="workspace hidden" id="editor-layout">
      <div id="viewport" class="viewport"></div>

      <button class="floating-button menu-button" id="menu-toggle" aria-label="Open menu">☰</button>
      <button class="floating-button undo-button" id="undo-button" aria-label="Undo" title="Undo coming soon">↶</button>

      <div class="position-hud">
        <strong>Pos. (cm)</strong>
        <div><b>X</b><span>0</span></div>
        <div><b>Y</b><span>0</span></div>
        <div><b>Z</b><span>0</span></div>
      </div>

      <button class="premium-tile" id="premium-button" type="button">
        <span class="premium-mark">◈</span>
        <small>Voxiom Plus</small>
      </button>

      <button class="library-tile" id="library-toggle" type="button">
        <span class="library-icon">▣＋</span>
        <small>Perpustakaan</small>
      </button>

      <nav class="bottom-tools" aria-label="3D tools">
        <button class="tool-button tool-label active" data-tool="tools" type="button"><span class="tool-symbol">⌃</span><small>Alat</small></button>
        <button class="tool-button" data-tool="point" type="button" aria-label="Point"><span class="tool-symbol point-symbol"></span></button>
        <button class="tool-button" data-tool="line" type="button" aria-label="Line"><span class="tool-symbol line-symbol"></span></button>
        <button class="tool-button" data-tool="plane" type="button" aria-label="Plane"><span class="tool-symbol plane-symbol"></span></button>
        <button class="tool-button cube-tool" data-tool="cube" type="button" aria-label="Add cube"><span class="cube-symbol">◇</span></button>
      </nav>

      <aside class="side-drawer" id="side-drawer" aria-hidden="true">
        <div class="drawer-heading"><strong id="drawer-title">Menu</strong><button id="close-drawer" type="button">×</button></div>
        <div class="drawer-actions">
          <button id="drawer-export" type="button">Export project</button>
          <label for="import-project">Import project</label>
          <button id="drawer-add-cube" type="button">＋ Add cube</button>
        </div>
        <div class="drawer-section">
          <div class="drawer-section-title">SCENE OBJECTS</div>
          <div id="object-list" class="object-list"></div>
        </div>
        <div class="drawer-section inspector-section">
          <div class="drawer-section-title">INSPECTOR</div>
          <div id="inspector-content" class="inspector-content"><p class="muted">Select an object to inspect its properties.</p></div>
        </div>
      </aside>
      <div class="drawer-backdrop" id="drawer-backdrop"></div>
      <div class="toast" id="toast" role="status"></div>
    </section>
  </main>
`;

const store = createProjectStore();
const $ = (selector) => document.querySelector(selector);
const editor = createEditor({
  viewport: $("#viewport"),
  objectList: $("#object-list"),
  inspector: $("#inspector-content"),
  onChange: (snapshot) => store.save(snapshot)
});

function openWorkspace() {
  $("#welcome").classList.add("hidden");
  $("#editor-layout").classList.remove("hidden");
}
function toggleDrawer(title = "Menu") {
  $("#drawer-title").textContent = title;
  $("#side-drawer").classList.toggle("open");
  $("#drawer-backdrop").classList.toggle("visible");
  $("#side-drawer").setAttribute("aria-hidden", String(!$("#side-drawer").classList.contains("open")));
}
function exportProject() {
  const data = JSON.stringify(editor.getSnapshot(), null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "voxiom-project.voxiom";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
let toastTimer;
function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 1900);
}

$("#new-project").addEventListener("click", () => {
  editor.newProject();
  openWorkspace();
});
$("#menu-toggle").addEventListener("click", () => toggleDrawer("Menu"));
$("#library-toggle").addEventListener("click", () => toggleDrawer("Perpustakaan"));
$("#close-drawer").addEventListener("click", () => toggleDrawer());
$("#drawer-backdrop").addEventListener("click", () => toggleDrawer());
$("#drawer-export").addEventListener("click", exportProject);
$("#drawer-add-cube").addEventListener("click", () => {
  editor.addCube();
  toggleDrawer();
});
$("#undo-button").addEventListener("click", () => showToast("Undo akan tersedia di update berikutnya."));
$("#premium-button").addEventListener("click", () => showToast("Voxiom Plus — coming soon."));
$("#import-project").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    editor.loadSnapshot(JSON.parse(await file.text()));
    openWorkspace();
    showToast("Project berhasil dibuka.");
  } catch {
    showToast("File project tidak dapat dibuka.");
  }
  event.target.value = "";
});

document.querySelectorAll(".tool-button").forEach((button) => {
  button.addEventListener("click", () => {
    const tool = button.dataset.tool;
    document.querySelectorAll(".tool-button").forEach((item) => item.classList.toggle("active", item === button));
    if (tool === "cube") {
      editor.addCube();
      return;
    }
    if (tool === "tools") {
      toggleDrawer("Alat");
      return;
    }
    showToast(`Mode ${tool} belum tersedia.`);
  });
});

const saved = await store.load();
if (saved) {
  editor.loadSnapshot(saved);
  openWorkspace();
}
