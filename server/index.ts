import express, {
  type NextFunction,
  type Request,
  type Response
} from "express";

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { selectDirectory } from "./services/workspaceDirectorySelector.js";
import { WorkspaceManager } from "./services/workspaceManager.js";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(currentDirectory, "..");

const app = express();
const port = Number(process.env.PORT ?? 3001);

const initialWorkspace = path.resolve(
    process.env.MD_WORKSPACE ??
    path.join(projectRoot, "workspace")
);

const workspaceManager = await WorkspaceManager.create(
    initialWorkspace
);


const supportedExtensions = new Set([
  ".md",
  ".markdown",
  ".mdx"
]);

const maximumFileSize = 5 * 1024 * 1024;

type ApiError = Error & {
  status?: number;
};

app.use(express.json({
  limit: `${maximumFileSize}b`
}));

function createError(message: string, status: number): ApiError {
  return Object.assign(new Error(message), { status });
}

function isPathInside(parent: string, candidate: string): boolean {
  const relative = path.relative(parent, candidate);

  return relative === "" ||
    (!relative.startsWith("..") && !path.isAbsolute(relative));
}

function resolveWorkspacePath(value: unknown, workspaceRoot: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw createError("A workspace path is required.", 400);
  }

  if (path.isAbsolute(value) || value.includes("\0")) {
    throw createError("Invalid workspace path.", 400);
  }

  const resolved = path.resolve(workspaceRoot, value);

  if (!isPathInside(workspaceRoot, resolved)) {
    throw createError("Path is outside the workspace.", 403);
  }

  const extension = path.extname(resolved).toLowerCase();

  if (!supportedExtensions.has(extension)) {
    throw createError("Unsupported file extension.", 400);
  }

  return resolved;
}

async function assertNoSymlinkEscape(
  target: string,
  workspaceRoot: string,
  targetMayNotExist = false
): Promise<void> {
  const probe = targetMayNotExist
    ? path.dirname(target)
    : target;

  const [realRoot, realProbe] = await Promise.all([
    fs.realpath(workspaceRoot),
    fs.realpath(probe)
  ]);

  if (!isPathInside(realRoot, realProbe)) {
    throw createError(
      "Access outside the workspace is prohibited.",
      403
    );
  }
}

function relativePath(absolutePath: string, workspaceRoot: string): string {
  return path.relative(workspaceRoot, absolutePath)
    .split(path.sep)
    .join("/");
}

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

// Open the operating-system directory picker
app.post("/api/select-directory", async (_req, res, next) => {
  try {
    const result = await selectDirectory();
    res.json(result);

  } catch (error) {
    next(error);
  }
});

// List workspace directory contents
app.get("/api/files", async (req, res, next) => {
  try {
    const directoryPath =
      typeof req.query.path === "string"
        ? req.query.path
        : "";

    const workspaceRoot = workspaceManager.getRoot();

    const directory = path.resolve(
      workspaceRoot,
      directoryPath || "."
    );

    if (!isPathInside(workspaceRoot, directory)) {
      throw createError("Invalid directory.", 403);
    }

    await assertNoSymlinkEscape(directory, workspaceRoot);

    const entries = await fs.readdir(directory, {
      withFileTypes: true
    });

    const items = await Promise.all(
      entries.map(async entry => {
        if (
          entry.name.startsWith(".") ||
          entry.isSymbolicLink()
        ) {
          return null;
        }

        const absolute = path.join(directory, entry.name);
        const relative = relativePath(absolute, workspaceRoot);

        if (entry.isDirectory()) {
          return {
            name: entry.name,
            path: relative,
            type: "directory" as const
          };
        }

        if (
          !entry.isFile() ||
          !supportedExtensions.has(
            path.extname(entry.name).toLowerCase()
          )
        ) {
          return null;
        }

        const stat = await fs.stat(absolute);

        return {
          name: entry.name,
          path: relative,
          type: "file" as const,
          size: stat.size,
          modified: stat.mtime.toISOString()
        };
      })
    );

    const visible = items.filter(
      (item): item is NonNullable<typeof item> =>
        item !== null
    );

    visible.sort((a, b) => {
      if (a.type !== b.type) {
        return a.type === "directory" ? -1 : 1;
      }

      return a.name.localeCompare(b.name);
    });

    res.json({
      path: directoryPath,
      items: visible
    });

  } catch (error) {
    next(error);
  }
});

// Read a Markdown file
app.get("/api/file", async (req, res, next) => {
  try {
    const workspaceRoot = workspaceManager.getRoot();
    const target = resolveWorkspacePath(req.query.path, workspaceRoot);

    await assertNoSymlinkEscape(target, workspaceRoot);

    const stat = await fs.stat(target);

    if (!stat.isFile()) {
      throw createError("Not a file.", 400);
    }

    if (stat.size > maximumFileSize) {
      throw createError("File exceeds the 5 MB limit.", 413);
    }

    const content = await fs.readFile(target, "utf8");

    res.json({
      path: relativePath(target, workspaceRoot),
      content,
      modified: stat.mtime.toISOString()
    });

  } catch (error) {
    next(error);
  }
});

// Save an existing file
app.put("/api/file", async (req, res, next) => {
  try {
    const { path: filePath, content } = req.body;
    const workspaceRoot = workspaceManager.getRoot();

    if (typeof content !== "string") {
      throw createError("Content must be text.", 400);
    }

    if (Buffer.byteLength(content, "utf8") > maximumFileSize) {
      throw createError("File exceeds the 5 MB limit.", 413);
    }

    const target = resolveWorkspacePath(filePath, workspaceRoot);

    await assertNoSymlinkEscape(target, workspaceRoot, true);

    const existing = await fs.lstat(target).catch(error => {
      if (error.code === "ENOENT") return null;
      throw error;
    });

    if (existing?.isSymbolicLink()) {
      throw createError("Cannot edit symbolic links.", 403);
    }

    if (existing && !existing.isFile()) {
      throw createError("Target is not a regular file.", 400);
    }

    await fs.writeFile(target, content, "utf8");

    res.json({
      ok: true,
      path: relativePath(target, workspaceRoot)
    });

  } catch (error) {
    next(error);
  }
});

// Create a new Markdown file
app.post("/api/file", async (req, res, next) => {
  try {
    const { path: filePath, content } = req.body;
    const workspaceRoot = workspaceManager.getRoot();

    if (typeof content !== "string") {
      throw createError("Content must be text.", 400);
    }

    if (Buffer.byteLength(content, "utf8") > maximumFileSize) {
      throw createError("File exceeds the 5 MB limit.", 413);
    }

    const target = resolveWorkspacePath(filePath, workspaceRoot);

    await assertNoSymlinkEscape(target, workspaceRoot, true);

    await fs.writeFile(target, content, {
      encoding: "utf8",
      flag: "wx"
    });

    res.status(201).json({
      ok: true,
      path: relativePath(target, workspaceRoot)
    });

  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") {
      next(createError("File already exists.", 409));
      return;
    }

    next(error);
  }
});

// Serve production frontend
app.use(express.static(path.join(projectRoot, "dist")));

// Get information about the active workspace
app.get("/api/workspace", (_req, res) => {
  res.json(workspaceManager.getInfo());
});

// Activate a different workspace
app.post("/api/workspace/activate", async (req, res, next) => {
  try {
    const workspace = await workspaceManager.activate(
      req.body?.path
    );

    res.json(workspace);

  } catch (error) {
    next(error);
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(projectRoot, "dist", "index.html"));
});

// Centralized error handling
app.use((
  error: ApiError,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  console.error(error);

  res.status(error.status ?? 500).json({
    error: error.status
      ? error.message
      : "Unexpected server error."
  });
});

app.listen(port, "127.0.0.1", () => {
  console.log(`Markdown Workspace: http://127.0.0.1:${port}`);
  console.log(`Workspace: ${workspaceManager.getRoot()}`);
});
