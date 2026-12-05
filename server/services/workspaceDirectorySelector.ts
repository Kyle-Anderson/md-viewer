import { execFile } from "node:child_process";
import path from "node:path";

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

const cancellationToken = "__DIRECTORY_SELECTION_CANCELLED__";

type CommandError = NodeJS.ErrnoException & {
    stderr?: string;
};

function runSystemCommandAndCaptureOutput(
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

function removeTrailingNewline(value: string): string {
    return value.replace(/(?:\r\n|\n|\r)$/, "");
}

function getErrorCode(error: unknown): string | number | undefined {
    if (
        typeof error === "object" &&
        error !== null &&
        "code" in error
    ) {
        return (error as { code?: string | number }).code;
    }

    return undefined;
}

function getErrorMessage(error: unknown): string {
    return error instanceof Error
        ? error.message
        : "Unknown operating-system error.";
}

/**
 * Opens the native Windows folder-selection dialog.
 * Validated only on a x64 based machine, YMMV
 */
async function selectWindowsDirectory(): Promise<string> {
    const script = `
Add-Type -AssemblyName System.Windows.Forms

$dialog = New-Object System.Windows.Forms.FolderBrowserDialog
$dialog.Description = "Select a workspace folder"
$dialog.ShowNewFolderButton = $true

$result = $dialog.ShowDialog()

if ($result -eq [System.Windows.Forms.DialogResult]::OK) {
    [Console]::Write($dialog.SelectedPath)
}
else {
    [Console]::Write("${cancellationToken}")
}

$dialog.Dispose()
`;

    const powershellExecutable = path.join(
        process.env.SystemRoot ?? "C:\\Windows",
        "System32",
        "WindowsPowerShell",
        "v1.0",
        "powershell.exe"
    );
    try {
        const output = await runSystemCommandAndCaptureOutput(
            powershellExecutable,
            [
                "-NoProfile",
                "-STA",
                "-Command",
                script
            ]
        );

        return removeTrailingNewline(output);

    } catch (error) {
        if (getErrorCode(error) === "ENOENT") {
            throw new DirectorySelectorError(
                `Windows PowerShell executable was not found at: ${powershellExecutable}`,
                503
            );
        }

        throw new DirectorySelectorError(
            `Unable to open the Windows folder picker: ${getErrorMessage(error)}`
        );
    }
}

/**
 * Opens the native macOS folder-selection dialog.
 * Currently not validated on a live mac OS machine/hardware
 */
async function selectMacDirectory(): Promise<string> {
    const script = `
try
    set selectedFolder to choose folder with prompt "Select a workspace folder"
    return POSIX path of selectedFolder
on error errorMessage number errorNumber
    if errorNumber is -128 then
        return "${cancellationToken}"
    end if

    error errorMessage number errorNumber
end try
`;

    try {
        const output = await runSystemCommandAndCaptureOutput(
            "osascript",
            ["-e", script]
        );

        return removeTrailingNewline(output);

    } catch (error) {
        if (getErrorCode(error) === "ENOENT") {
            throw new DirectorySelectorError(
                "The macOS folder picker (osascript) could not be found.",
                503
            );
        }

        throw new DirectorySelectorError(
            `Unable to open the macOS folder picker: ${getErrorMessage(error)}`
        );
    }
}

/**
 * Opens the GTK folder-selection dialog used on supported Debian systems.
 * Currently not validated, requires downloading zenity on a debian based linux distro
 */
async function selectLinuxDirectory(): Promise<string> {
    try {
        const output = await runSystemCommandAndCaptureOutput(
            "zenity",
            [
                "--file-selection",
                "--directory",
                "--title=Select a workspace folder"
            ]
        );

        return removeTrailingNewline(output);

    } catch (error) {
        const code = getErrorCode(error);

        if (code === 1) {
            // Zenity uses exit code 1 when the dialog is cancelled.
            return cancellationToken;
        }

        if (code === "ENOENT") {
            throw new DirectorySelectorError(
                "The Linux folder picker 'zenity' is not installed. Install it using: sudo apt install zenity",
                503
            );
        }

        throw new DirectorySelectorError(
            `Unable to open the Linux folder picker: ${getErrorMessage(error)}`
        );
    }
}

/**
 * Opens the appropriate native folder picker for the current platform.
 */
export async function selectDirectory(): Promise<DirectorySelectionResult> {
    let selectedPath: string;

    switch (process.platform) {
        case "win32":
            selectedPath = await selectWindowsDirectory();
            break;

        case "darwin":
            selectedPath = await selectMacDirectory();
            break;

        case "linux":
            selectedPath = await selectLinuxDirectory();
            break;

        default:
            throw new DirectorySelectorError(
                `Directory selection is not supported on platform: ${process.platform}`,
                501
            );
    }

    if (
        selectedPath === cancellationToken ||
        selectedPath.length === 0
    ) {
        return {
            cancelled: true,
            path: null
        };
    }

    return {
        cancelled: false,
        path: selectedPath
    };
}