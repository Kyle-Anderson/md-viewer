# Markdown Workspace

A locally hosted Markdown editor built with **Node.js, TypeScript, Express, and Vite**.

Markdown Workspace provides a browser-based interface for browsing, creating, editing, and previewing Markdown documents stored on your local machine. The application runs locally and accesses files through its own backend rather than relying on browser filesystem permissions.

## Features

- **Markdown editor** — CodeMirror 6 editor with Markdown language support, line numbers, editing history, and line wrapping.
- **Live preview** — Rendered Markdown preview using Marked and DOMPurify.
- **File explorer** — Browse directories and Markdown documents within the active workspace.
- **Workspace selection** — Select a directory on your machine to use as the active workspace.
- **File management** — Create, open, and save Markdown documents.
- **View modes** — Switch between editor, split-view, and preview layouts.
- **Theme support** — Light and dark themes, with system preference detection.
- **Document statistics** — Display line, word, and character counts.
- **Local operation** — No cloud service or external account is required.

## Technology Stack

| Component | Technology |
|---|---|
| Runtime | Node.js |
| Language | TypeScript |
| Backend | Express |
| Frontend build tool | Vite |
| Code editor | CodeMirror 6 |
| Markdown parser | Marked |
| HTML sanitization | DOMPurify |
| Styling | Primer CSS and GitHub Markdown CSS |

## Requirements

- Node.js 20 or later
- npm
- A supported desktop operating system:
  - Windows
  - macOS
  - Debian-based Linux distributions

### Directory picker dependencies

The application uses operating-system-specific tools to display native directory selection dialogs.

| Operating system | Implementation | Dependency |
|---|---|---|
| Windows | Windows Forms folder picker | Windows PowerShell |
| macOS | AppleScript folder picker | `osascript` |
| Debian Linux | GTK directory picker | `zenity` |

On Debian-based Linux systems, install Zenity if it is not already available:

```bash
sudo apt install zenity
```

Windows directory selection has been tested. The macOS and Debian Linux implementations have not yet been validated on their respective operating systems.

## Installation

Clone the repository:

```bash
git clone https://github.com/Kyle-Anderson/md-viewer.git
cd md-viewer
```

Install dependencies:

```bash
npm install
```

## Development

Start the development environment:

```bash
npm run dev
```

The development environment starts two processes:

| Service | Address | Purpose |
|---|---|---|
| Vite | http://127.0.0.1:5173 | Frontend development server |
| Express | http://127.0.0.1:3001 | Backend API |

Open the application in your browser:

http://127.0.0.1:5173

Vite proxies `/api` requests to the Express backend.

The development server uses `tsx` to execute and watch the TypeScript backend.

## Production

Build the application:

```bash
npm run build
```

This performs two operations:

1. Compiles the backend TypeScript into `server-dist/`.
2. Builds the frontend into `dist/`.

Start the production application:

```bash
npm start
```

The application will be available at:

http://127.0.0.1:3001

The Express server serves the compiled frontend and handles backend API requests.

Run the application from the project root directory so that the directory-selection scripts can be located correctly.

## Type Checking

Run TypeScript checks for both the backend and frontend:

```bash
npm run typecheck
```

The command checks:

- `tsconfig.server.json`
- `tsconfig.client.json`

## Workspace Management

### Default workspace

If no alternative workspace is configured, the application uses:

```text
./workspace/
```

This directory is created automatically when the application starts if it does not already exist.

The default workspace is located inside the project repository and can be tracked through Git if desired.

For example:

```bash
git add workspace/
git commit -m "Update Markdown documentation"
```

### Configuring the initial workspace

The initial workspace can be configured through the `MD_WORKSPACE` environment variable.

**Windows PowerShell:**

```powershell
$env:MD_WORKSPACE = "D:\Documents\Markdown"
npm start
```

**Linux/macOS:**

```bash
MD_WORKSPACE="$HOME/Documents/Markdown" npm start
```

The configured directory must exist or be creatable by the application.

### Changing workspaces

The application provides a **Select workspace** control in the file explorer.

Selecting it opens the native directory picker for the current operating system.

After a directory is selected:

- The backend validates the directory.
- The selected directory becomes the active workspace.
- The file explorer refreshes to display its contents.
- The currently open document is closed after confirmation if it contains unsaved changes.

Changing the active workspace does not move, copy, or delete files.

**Current limitation:** Only one workspace can be active at a time. Simultaneously displaying and managing multiple workspace roots is not currently implemented.

## File Management

The file explorer displays directories and supported Markdown documents within the active workspace.

Supported extensions:

- `.md`
- `.markdown`
- `.mdx`

Available operations:

- Browse directories.
- Navigate through directory breadcrumbs.
- Open Markdown documents.
- Create new Markdown documents.
- Edit and save existing documents.

New documents are created in the currently selected directory.

### File size limit

The backend enforces a maximum document size of **5 MB** for reading and writing.

Other file types are not displayed or supported by the document API.

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl + S` | Save current document |
| `Ctrl + N` | Create a new document |

On macOS, the application also recognizes the corresponding `Command` key combinations.

## Backend API

The frontend communicates with the Express backend through the `workspaceApi` module.

The API provides the following endpoints:

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Backend health check |
| GET | `/api/workspace` | Retrieve active workspace information |
| POST | `/api/workspace/activate` | Activate a different workspace |
| POST | `/api/select-directory` | Open the native directory picker |
| GET | `/api/files` | List files and directories |
| GET | `/api/file` | Read a Markdown document |
| PUT | `/api/file` | Save an existing document |
| POST | `/api/file` | Create a new document |

File and directory paths are relative to the active workspace.

### API behavior

- Directory listings include directories and supported Markdown documents.
- Hidden entries and symbolic links are excluded from directory listings.
- File operations validate workspace-relative paths.
- Operations reject paths that escape the active workspace.
- Symbolic-link checks help prevent access outside the workspace.
- File creation does not overwrite existing files.

## Architecture

The application separates its frontend presentation from backend filesystem operations.

### Backend

The backend is responsible for:

- HTTP API endpoints.
- Workspace initialization and activation.
- Directory selection.
- Filesystem access.
- File validation and size restrictions.
- Workspace path validation and security checks.

The `WorkspaceManager` maintains the active workspace and validates directory changes.

The directory selector uses separate operating-system implementations behind a common `selectDirectory()` interface.

### Frontend

The frontend is organized into independent modules.

| Module | Responsibility |
|---|---|
| `main.ts` | Application initialization and coordination |
| `editor.ts` | CodeMirror editor |
| `preview.ts` | Markdown rendering and HTML sanitization |
| `fileExplorer.ts` | Directory navigation and file selection |
| `workspaceApi.ts` | Backend communication |
| `themeManager.ts` | Theme selection and persistence |
| `statusBar.ts` | Document statistics and status information |

The static application structure is defined in `client/index.html`, while application styling is maintained in `client/src/styles.css`.

### Application communication

The general communication flow is:

```text
Browser
  |
  v
Frontend application
  |
  v
Workspace API module
  |
  v
Express backend
  |
  +---- WorkspaceManager
  |
  +---- DirectorySelector
  |
  v
Local filesystem
```

The frontend does not access workspace files directly. Filesystem operations are handled by the backend.

## Security and Local Access

The Express server binds to:

```text
127.0.0.1
```

This restricts the server to the local machine by default.

The backend also:

- Rejects absolute paths supplied as workspace-relative file paths.
- Rejects paths that resolve outside the active workspace.
- Checks canonical filesystem paths to help prevent symbolic-link escapes.
- Rejects symbolic links as file-save targets.
- Limits document sizes.
- Restricts document operations to supported Markdown extensions.

The application is designed for local use. It does not currently provide user authentication or a multi-user access model. Do not expose the server to an untrusted network without adding appropriate access controls.

## Project Structure

```text
md-viewer/
├── client/
│   ├── index.html
│   └── src/
│       ├── main.ts
│       ├── styles.css
│       ├── types.ts
│       └── modules/
│           ├── editor.ts
│           ├── preview.ts
│           ├── fileExplorer.ts
│           ├── workspaceApi.ts
│           ├── themeManager.ts
│           └── statusBar.ts
│
├── server/
│   ├── index.ts
│   └── services/
│       ├── workspaceManager.ts
│       └── directorySelector/
│           ├── index.ts
│           ├── types.ts
│           ├── systemCommandRunner.ts
│           ├── windows.ts
│           ├── macOs.ts
│           ├── debianLinux.ts
│           └── scripts/
│               ├── windowsDirectorySearch.ps1
│               └── macos.applescript
│
├── workspace/
├── package.json
├── package-lock.json
├── tsconfig.client.json
├── tsconfig.server.json
├── vite.config.ts
└── README.md
```

## Current Limitations

- Only one active workspace is supported at a time.
- macOS and Debian Linux directory selection have not yet been validated.
- Only Markdown documents with supported extensions can be edited.
- The maximum document size is 5 MB.
- There is no built-in authentication or remote access management.
- The application does not currently provide multi-user collaboration.

## License

No license has currently been specified in this repository. Unless a license is added, standard copyright restrictions apply.