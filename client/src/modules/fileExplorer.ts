import type { WorkspaceFile } from "../types";
import type { WorkspaceApi } from "./workspaceApi";

interface FileExplorerOptions {
  api: WorkspaceApi;
  onOpen: (file: WorkspaceFile) => void | Promise<void>;
  onNavigate: (directory: string) => void | Promise<void>;
}

export function createFileExplorer(
  container: HTMLElement,
  options: FileExplorerOptions
) {
  let activePath: string | null = null;
  let currentPath = "";

  function icon(type: WorkspaceFile["type"]): string {
    if (type === "directory") {
      return `<svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M1.75 2.5h4l1.5 1.75h7A1.75 1.75 0 0 1 16 6v6.25A1.75 1.75 0 0 1 14.25 14h-12.5A1.75 1.75 0 0 1 0 12.25v-8A1.75 1.75 0 0 1 1.75 2.5Z"/>
      </svg>`;
    }

    return `<svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 1.75A1.75 1.75 0 0 1 4.75 0h4.69L14 4.56v9.69A1.75 1.75 0 0 1 12.25 16h-7.5A1.75 1.75 0 0 1 3 14.25Zm6 .5V5h2.75Z"/>
    </svg>`;
  }

  function renderBreadcrumbs(): void {
    const breadcrumbs = document.createElement("div");
    breadcrumbs.className = "explorer-breadcrumbs";

    const rootButton = document.createElement("button");
    rootButton.textContent = "workspace";
    rootButton.addEventListener("click", () => {
      void options.onNavigate("");
    });

    breadcrumbs.append(rootButton);

    let accumulated = "";

    for (const part of currentPath ? currentPath.split("/") : []) {
      const separator = document.createElement("span");
      separator.textContent = "/";
      breadcrumbs.append(separator);

      accumulated = [accumulated, part]
        .filter(Boolean)
        .join("/");

      const target = accumulated;
      const button = document.createElement("button");

      button.textContent = part;
      button.addEventListener("click", () => {
        void options.onNavigate(target);
      });

      breadcrumbs.append(button);
    }

    container.append(breadcrumbs);
  }

  async function refresh(directory = currentPath): Promise<void> {
    currentPath = directory;

    const listing = await options.api.listFiles(directory);

    container.replaceChildren();
    renderBreadcrumbs();

    if (directory) {
      const parent = document.createElement("button");

      parent.className = "file-row directory-row";
      parent.innerHTML = `${icon("directory")}<span>..</span>`;

      parent.addEventListener("click", () => {
        const parentPath = directory.split("/")
          .slice(0, -1)
          .join("/");

        void options.onNavigate(parentPath);
      });

      container.append(parent);
    }

    if (listing.items.length === 0) {
      const empty = document.createElement("div");

      empty.className = "explorer-empty";
      empty.textContent = "No Markdown files here";

      container.append(empty);
    }

    for (const item of listing.items) {
      const row = document.createElement("button");

      row.className = `file-row ${
        item.type === "directory" ? "directory-row" : ""
      }`;

      row.dataset.path = item.path;
      row.innerHTML = `${icon(item.type)}<span></span>`;

      row.querySelector("span")!.textContent = item.name;
      row.classList.toggle("active", item.path === activePath);

      row.addEventListener("click", () => {
        if (item.type === "directory") {
          void options.onNavigate(item.path);
        } else {
          void options.onOpen(item);
        }
      });

      container.append(row);
    }
  }

  function setActive(filePath: string): void {
    activePath = filePath;

    container.querySelectorAll<HTMLButtonElement>(
      ".file-row[data-path]"
    ).forEach(row => {
      row.classList.toggle(
        "active",
        row.dataset.path === filePath
      );
    });
  }

  return {
    refresh,
    setActive,
    getCurrentDirectory: () => currentPath
  };
}
