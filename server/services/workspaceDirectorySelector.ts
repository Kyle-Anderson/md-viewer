import {
    DirectorySelectionResult,
    DirectorySelectorError,
    CANCELLATION_TOKEN
} from "./directorySelector/types.js";

import { selectWindowsDirectory } from "./directorySelector/windows.js"
import { selectMacDirectory } from "./directorySelector/macOs.js";
import { selectLinuxDirectory } from "./directorySelector/debianLinux.js"

const cancellationToken = CANCELLATION_TOKEN;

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