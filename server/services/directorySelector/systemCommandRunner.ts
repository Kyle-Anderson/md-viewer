import { execFile } from "node:child_process";


export type CommandError = NodeJS.ErrnoException & {
    stderr?: string;
};

export function runSystemCommandAndCaptureOutput(
    command: string,
    args: string[]
): Promise<string> {
    return new Promise((resolve, reject) => {
        execFile(
            command,
            args,
            {
                encoding: "utf8",
                windowsHide: true,
                maxBuffer: 1024 * 1024
            },
            (error, stdout, stderr) => {
                if (error) {
                    const commandError = error as CommandError;
                    commandError.stderr = stderr;
                    reject(commandError);
                    return;
                }

                resolve(stdout);
            }
        );
    });
}

export function removeTrailingNewline(value: string): string {
    return value.replace(/(?:\r\n|\n|\r)$/, "");
}

export function getErrorCode(error: unknown): string | number | undefined {
    if (
        typeof error === "object" &&
        error !== null &&
        "code" in error
    ) {
        return (error as { code?: string | number }).code;
    }

    return undefined;
}

export function getErrorMessage(error: unknown): string {
    return error instanceof Error
        ? error.message
        : "Unknown operating-system error.";
}
