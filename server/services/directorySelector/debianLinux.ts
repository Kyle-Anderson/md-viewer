import {
    runSystemCommandAndCaptureOutput,
    removeTrailingNewline,
    getErrorCode,
    getErrorMessage
} from "./systemCommandRunner.js";

import { DirectorySelectorError, CANCELLATION_TOKEN } from "./types.js";


/**
 * Opens the GTK folder-selection dialog used on supported Debian systems.
 * Currently not validated, requires downloading zenity on a debian based linux distro
 */
export async function selectLinuxDirectory(): Promise<string> {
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
            return CANCELLATION_TOKEN;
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