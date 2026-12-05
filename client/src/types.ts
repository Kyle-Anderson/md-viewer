export interface WorkspaceFile {
  name: string;
  path: string;
  type: "file" | "directory";
  size?: number;
  modified?: string;
}

export interface WorkspaceListing {
  path: string;
  items: WorkspaceFile[];
}

export interface MarkdownDocument {
  path: string;
  content: string;
  modified: string;
}

export interface WorkspaceInfo {
  name: string;
  path: string;
}

// Path can only be null if the user cancels
export type DirectorySelectionResult =
  | {
      cancelled: false;
      path: string;
    }
  | {
      cancelled: true;
      path: null;
    };
