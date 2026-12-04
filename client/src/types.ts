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
