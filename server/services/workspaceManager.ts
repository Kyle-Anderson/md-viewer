import fs from "node:fs/promises";
import path from "node:path";

export interface WorkspaceInfo {
    name: string;
    path: string;
}

export class WorkspaceManagerError extends Error {
    constructor(
        message: string,
        public readonly status = 500
    ) {
        super(message);
        this.name = "WorkspaceManagerError";
    }
}

export class WorkspaceManager {
    private activeRoot: string;

    private constructor(initialRoot: string) {
        this.activeRoot = initialRoot;
    }

    /**
     * Creates the manager and initializes the default workspace.
     */
    static async create(
        initialRoot: string
    ): Promise<WorkspaceManager> {
        await fs.mkdir(initialRoot, { recursive: true });

        const canonicalRoot = await fs.realpath(initialRoot);

        return new WorkspaceManager(canonicalRoot);
    }

    /**
     * Returns the currently active workspace root.
     */
    getRoot(): string {
        return this.activeRoot;
    }

    /**
     * Returns information about the active workspace.
     */
    getInfo(): WorkspaceInfo {
        return {
            name: path.basename(this.activeRoot) || this.activeRoot,
            path: this.activeRoot
        };
    }

    /**
     * Validates and activates a new workspace directory.
     */
    async activate(directory: unknown): Promise<WorkspaceInfo> {
        if (
            typeof directory !== "string" ||
            !directory.trim() ||
            directory.includes("\0")
        ) {
            throw new WorkspaceManagerError(
                "A valid directory path is required.",
                400
            );
        }

        if (!path.isAbsolute(directory)) {
            throw new WorkspaceManagerError(
                "Workspace path must be absolute.",
                400
            );
        }

        let canonicalPath: string;

        try {
            canonicalPath = await fs.realpath(directory);
        } catch {
            throw new WorkspaceManagerError(
                "The selected directory does not exist or cannot be accessed.",
                400
            );
        }

        const stat = await fs.stat(canonicalPath);

        if (!stat.isDirectory()) {
            throw new WorkspaceManagerError(
                "The selected path is not a directory.",
                400
            );
        }

        // Only change the active workspace after validation succeeds.
        this.activeRoot = canonicalPath;

        return this.getInfo();
    }
}
