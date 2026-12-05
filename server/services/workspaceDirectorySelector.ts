import {
    DirectorySelectionResult,
    DirectorySelectorError,
    CANCELLATION_TOKEN
} from "./directorySelector/types.js";

import {
    getErrorCode,
    getErrorMessage,
    removeTrailingNewline,
    runSystemCommandAndCaptureOutput
} from "./directorySelector/systemCommandRunner.js";

import { selectWindowsDirectory } from "./directorySelector/windows.js"

const cancellationToken = CANCELLATION_TOKEN;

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