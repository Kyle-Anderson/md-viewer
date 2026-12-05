
import type {
  DirectorySelectionResult,
  MarkdownDocument,
  WorkspaceListing,
  WorkspaceInfo
} from "../types";

interface ApiErrorPayload {
  error?: string;
}

async function request<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers
    }
  });

  const payload = await response.json().catch(() => ({})) as T & ApiErrorPayload;

  if (!response.ok) {
    throw new Error(
      payload.error ?? `Request failed (${response.status})`
    );
  }

  return payload;
}

export function createWorkspaceApi() {
  return {
    listFiles(directory = ""): Promise<WorkspaceListing> {
      const query = new URLSearchParams();

      if (directory) query.set("path", directory);

      return request(`/api/files?${query}`);
    },

    readFile(filePath: string): Promise<MarkdownDocument> {
      return request(
        `/api/file?${new URLSearchParams({ path: filePath })}`
      );
    },

    saveFile(filePath: string, content: string) {
      return request<{ ok: true; path: string }>(
        "/api/file",
        {
          method: "PUT",
          body: JSON.stringify({
            path: filePath,
            content
          })
        }
      );
    },

    createFile(filePath: string, content: string) {
      return request<{ ok: true; path: string }>(
        "/api/file",
        {
          method: "POST",
          body: JSON.stringify({
            path: filePath,
            content
          })
        }
      );
    },
    getWorkspace(): Promise<WorkspaceInfo> {
      return request("/api/workspace");
    },

    selectDirectory(): Promise<DirectorySelectionResult> {
      return request("/api/select-directory", {
        method: "POST"
      });
    },

    activateWorkspace(directoryPath: string): Promise<WorkspaceInfo> {
      return request("/api/workspace/activate", {
        method: "POST",
        body: JSON.stringify({
          path: directoryPath
        })
      });
    },
  };
}

export type WorkspaceApi = ReturnType<typeof createWorkspaceApi>;
