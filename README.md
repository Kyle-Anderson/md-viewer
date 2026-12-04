
# Markdown Workspace

A locally hosted Markdown editor built with Node.js and TypeScript.

## Requirements

- Node.js 20+
- npm

## Installation

```bash
npm install
```

## Development

```bash
npm run dev
```

Open http://127.0.0.1:5173

## Production

```bash
npm start
```

Open http://127.0.0.1:3001

## Type checking

```bash
npm run typecheck
```

## Workspace

The default workspace is:

```text
./workspace/
```

The directory is part of the project repository and can be
tracked through Git.

For example:

```bash
git add workspace/
git commit -m "Update Markdown documentation"
```

To use another workspace:

Windows PowerShell:

```powershell
$env:MD_WORKSPACE = "D:\Documents\Markdown"
npm start
```

Linux/macOS:

```bash
MD_WORKSPACE="$HOME/Documents/Markdown" npm start
```

## Architecture

The backend owns filesystem access.

The frontend communicates with the backend through
workspaceApi.

Individual frontend modules handle:

- Editor
- Preview
- File navigation
- Theme management
- Document statistics

The application does not require a cloud service.
