import "@primer/css/dist/primer.css";
import "github-markdown-css/github-markdown.css";
import "./styles.css";

import { createEditor } from "./modules/editor";
import { createPreview } from "./modules/preview";
import { createFileExplorer } from "./modules/fileExplorer";
import { createThemeManager } from "./modules/themeManager";
import { createWorkspaceApi } from "./modules/workspaceApi";
import { createStatusBar } from "./modules/statusBar";

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error("Application root was not found.");
}

// Application shell
app.innerHTML = `
  <div class="app-shell">

    <header class="topbar">
      <div class="brand">
        <div class="brand-mark">M</div>
        <span>Markdown Workspace</span>
        <span class="repo-label">Local</span>
      </div>

      <div class="topbar-actions">
        <span id="save-indicator" class="save-indicator">
          All changes saved
        </span>

        <button id="theme-toggle" class="icon-button"
          type="button" aria-label="Toggle theme">
          <span>◐</span>
        </button>
      </div>
    </header>

    <main class="workspace">

      <aside class="sidebar">
        <div class="sidebar-heading">
          <span>EXPLORER</span>

          <div class="sidebar-actions">
            <button id="new-file" class="small-icon-button"
              type="button" title="New Markdown file">+</button>
          </div>
        </div>

        <div class="workspace-selector">
          <button id="open-workspace" class="workspace-selector-link"
            type="button">
            Select workspace
          </button>
        </div>

        <div id="file-explorer" class="file-explorer"></div>

        <div class="sidebar-footer">
          <span class="workspace-dot"></span>
          <span id="workspace-name">Loading workspace...</span>
        </div>
      </aside>

      <section class="main-panel">

        <div class="file-toolbar">
          <div id="breadcrumb" class="breadcrumb">
            No file selected
          </div>

          <div class="toolbar-actions">
            <button id="view-edit" class="toolbar-button">
              Edit
            </button>

            <button id="view-split" class="toolbar-button selected">
              Split
            </button>

            <button id="view-preview" class="toolbar-button">
              Preview
            </button>

            <span class="toolbar-divider"></span>

            <button id="save-file" class="primary-button" disabled>
              Save
            </button>
          </div>
        </div>

        <div id="document-area" class="document-area">

          <section id="editor-pane" class="editor-pane">
            <div class="pane-heading">
              <span>EDITOR</span>
              <span id="editor-language">Markdown</span>
            </div>

            <div id="editor-host" class="editor-host"></div>
          </section>

          <div class="pane-resizer"></div>

          <section id="preview-pane" class="preview-pane">
            <div class="pane-heading">
              <span>PREVIEW</span>
              <span>Rendered Markdown</span>
            </div>

            <article id="markdown-preview"
              class="markdown-body"></article>
          </section>

        </div>

        <div id="welcome" class="welcome-state">
          <div class="welcome-icon">M</div>
          <h1>Your Markdown workspace</h1>

          <p>
            Open a Markdown file from the explorer,
            or create one to get started.
          </p>

          <button id="welcome-new-file" class="primary-button">
            Create a file
          </button>
        </div>

        <footer id="status-bar" class="status-bar"></footer>

      </section>
    </main>
  </div>

  <dialog id="new-file-dialog" class="new-file-dialog">
    <form id="new-file-form">
      <div class="dialog-title">Create a Markdown file</div>

      <label for="new-file-name">File name</label>

      <input
        type="text"
        class="form-control"
        id="new-file-name"
        placeholder="notes.md"
        required
      >
      
      <p class="dialog-hint">
        Created inside the current workspace folder.
      </p>

      <div class="dialog-actions">
        <button type="button" class="toolbar-button" id="create-file-cancel">
          Cancel
        </button>

        <button id="create-file-confirm"
          class="primary-button"
          value="default"
          type="submit">
          Create file
        </button>
      </div>
    </form>
  </dialog>

  <div id="toast" class="toast" role="status"
    aria-live="polite"></div>
`;

// DOM access helper
function requiredElement<T extends HTMLElement>(
  selector: string
): T {
  const element = document.querySelector<T>(selector);

  if (!element) {
    throw new Error(`Missing UI element: ${selector}`);
  }

  return element;
}

// Instantiate application modules
const api = createWorkspaceApi();

const theme = createThemeManager(
  document.documentElement,
  requiredElement<HTMLButtonElement>("#theme-toggle")
);

const preview = createPreview(
  requiredElement("#markdown-preview")
);

const statusBar = createStatusBar(
  requiredElement("#status-bar")
);

// Application state
let currentFilePath: string | null = null;
let isDirty = false;
let suppressEditorChanges = false;
let currentWorkspaceName = "";

const saveIndicator = requiredElement("#save-indicator");
const saveButton = requiredElement<HTMLButtonElement>("#save-file");
const documentArea = requiredElement("#document-area");
const welcome = requiredElement("#welcome");
const breadcrumb = requiredElement("#breadcrumb");

const newFileDialog = requiredElement<HTMLDialogElement>(
  "#new-file-dialog"
);

const newFileForm = requiredElement<HTMLFormElement>(
  "#new-file-form"
)

const newFileName = requiredElement<HTMLInputElement>(
  "#new-file-name"
);

const workspaceName = requiredElement("#workspace-name");

const openWorkspaceButton = requiredElement<HTMLButtonElement>("#open-workspace");

const toastElement = requiredElement("#toast");

let toastTimer: number | undefined;

// Notifications
function showToast(message: string): void {
  toastElement.textContent = message;
  toastElement.classList.add("visible");

  window.clearTimeout(toastTimer);

  toastTimer = window.setTimeout(() => {
    toastElement.classList.remove("visible");
  }, 10000);
}

// Save state
function updateSaveState(): void {
  saveIndicator.textContent = isDirty
    ? "Unsaved changes"
    : "All changes saved";

  saveIndicator.classList.toggle("dirty", isDirty);

  saveButton.disabled = !currentFilePath || !isDirty;
}

// Initialize editor
const editor = createEditor(
  requiredElement("#editor-host"),
  {
    onChange(value) {
      if (suppressEditorChanges) return;

      isDirty = true;

      updateSaveState();
      preview.render(value);
      statusBar.update(value);
    }
  }
);

// Initialize file explorer
const explorer = createFileExplorer(
  requiredElement("#file-explorer"),
  {
    api,

    onOpen: file => openFile(file.path),

    onNavigate: directory => explorer.refresh(directory)
  }
);

// Open a document
async function openFile(filePath: string): Promise<void> {
  if (
    isDirty &&
    !window.confirm(
      "You have unsaved changes. Discard them and open another file?"
    )
  ) {
    return;
  }

  try {
    const file = await api.readFile(filePath);

    currentFilePath = file.path;
    isDirty = false;

    suppressEditorChanges = true;

    editor.setValue(file.content);

    suppressEditorChanges = false;

    preview.render(file.content);
    statusBar.update(file.content);

    breadcrumb.textContent = file.path;

    requiredElement("#editor-language").textContent =
      file.path.split(".").pop()?.toUpperCase() ?? "Markdown";

    welcome.hidden = true;
    documentArea.hidden = false;

    explorer.setActive(file.path);

    updateSaveState();

  } catch (error) {
    suppressEditorChanges = false;

    showToast(
      error instanceof Error
        ? error.message
        : "Unable to open file."
    );
  }
}

// Select and activate a different workspace
async function openWorkspace(): Promise<void> {
  try {
    const selection = await api.selectDirectory();

    if (selection.cancelled) {
      return;
    }

    // Protect the current document from accidental data loss.
    if (
      isDirty &&
      !window.confirm(
        "You have unsaved changes. Discard them and switch workspaces?"
      )
    ) {
      return;
    }

    // Activate the selected workspace.
    const workspace = await api.activateWorkspace(selection.path);

    // Update the UI only after successful activation.
    updateWorkspaceDisplay(workspace.name);

    currentFilePath = null;
    isDirty = false;

    suppressEditorChanges = true;

    try {
      editor.setValue("");
    } finally {
      suppressEditorChanges = false;
    }

    preview.render("");
    statusBar.update("");

    breadcrumb.textContent = "No file selected";

    requiredElement("#editor-language").textContent = "Markdown";

    documentArea.hidden = true;
    welcome.hidden = false;

    updateSaveState();

    await explorer.refresh("");

    showToast(`Workspace opened: ${workspace.name}`);

  } catch (error) {
    showToast(
      error instanceof Error
        ? error.message
        : "Unable to open workspace."
    );
  }
}

// Save current document
async function saveCurrentFile(): Promise<void> {
  if (!currentFilePath || !isDirty) return;

  try {
    await api.saveFile(
      currentFilePath,
      editor.getValue()
    );

    isDirty = false;

    updateSaveState();

    await explorer.refresh();

    explorer.setActive(currentFilePath);

    showToast("File saved");

  } catch (error) {
    showToast(
      error instanceof Error
        ? error.message
        : "Unable to save file."
    );
  }
}

function updateWorkspaceDisplay(name: string): void {
  currentWorkspaceName = name;
  workspaceName.textContent = name;
  workspaceName.title = name;
}

// Change editor/preview layout
function setView(
  mode: "edit" | "split" | "preview"
): void {
  documentArea.dataset.view = mode;

  for (const view of ["edit", "split", "preview"] as const) {
    requiredElement<HTMLButtonElement>(
      `#view-${view}`
    ).classList.toggle("selected", mode === view);
  }

  editor.refresh();
}

// Create file dialog
function showNewFileDialog(): void {
  newFileName.value = "";
  newFileDialog.showModal();
  newFileName.focus();
}

// Hide file dialog
function hideNewFileDialog(): void {
  newFileName.value = "";
  newFileDialog.close();
  newFileForm.reset();
}

// Create new document
async function createNewFile(): Promise<void> {
  const rawName = newFileName.value.trim();

  if (!rawName) return;

  const filename = /\.(md|markdown|mdx)$/i.test(rawName)
    ? rawName
    : `${rawName}.md`;

  if (
    filename.includes("/") ||
    filename.includes("\\") ||
    filename === "." ||
    filename === ".."
  ) {
    showToast("Enter a file name, not a path.");
    return;
  }

  const directory = explorer.getCurrentDirectory();

  const newPath = [directory, filename]
    .filter(Boolean)
    .join("/");

  const title = filename.replace(
    /\.(md|markdown|mdx)$/i,
    ""
  );

  try {
    await api.createFile(
      newPath,
      `# ${title}\n\n`
    );

    newFileDialog.close();

    await explorer.refresh(directory);

    await openFile(newPath);

    showToast("File created");

  } catch (error) {
    showToast(
      error instanceof Error
        ? error.message
        : "Unable to create file."
    );
  }
}

// UI event wiring
requiredElement("#open-workspace").addEventListener(
  "click",
  () => void openWorkspace()
);

requiredElement("#save-file").addEventListener(
  "click",
  () => void saveCurrentFile()
);

requiredElement("#view-edit").addEventListener(
  "click",
  () => setView("edit")
);

requiredElement("#view-split").addEventListener(
  "click",
  () => setView("split")
);

requiredElement("#view-preview").addEventListener(
  "click",
  () => setView("preview")
);

requiredElement("#new-file").addEventListener(
  "click",
  showNewFileDialog
);

requiredElement("#welcome-new-file").addEventListener(
  "click",
  showNewFileDialog
);

requiredElement("#theme-toggle").addEventListener(
  "click",
  () => theme.toggle()
);

requiredElement("#create-file-confirm").addEventListener(
  "click",
  event => {
    event.preventDefault();
    void createNewFile();
  }
);

requiredElement("#create-file-cancel").addEventListener(
  "click",
  hideNewFileDialog
);

// Keyboard shortcuts
document.addEventListener("keydown", event => {
  if (
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === "s"
  ) {
    event.preventDefault();
    void saveCurrentFile();
  }

  if (
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === "n"
  ) {
    event.preventDefault();
    showNewFileDialog();
  }
});

// Warn before closing with unsaved changes
window.addEventListener("beforeunload", event => {
  if (isDirty) {
    event.preventDefault();
    event.returnValue = "";
  }
});

async function initializeApplication(): Promise<void> {
  const workspace = await api.getWorkspace();

  updateWorkspaceDisplay(workspace.name);

  await explorer.refresh("");

  documentArea.hidden = true;
  statusBar.update("");
}

initializeApplication().catch(error => {
    console.error("Application initialization failed:", error);
});

updateSaveState();
