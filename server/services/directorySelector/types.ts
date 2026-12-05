export type DirectorySelectionResult =
    | {
        cancelled: false;
        path: string;
    }
    | {
        cancelled: true;
        path: null;
    };

export class DirectorySelectorError extends Error {
    constructor(
        message: string,
        public readonly status = 500
    ) {
        super(message);
        this.name = "DirectorySelectorError";
    }
}

export const CANCELLATION_TOKEN =
    "__DIRECTORY_SELECTION_CANCELLED__";