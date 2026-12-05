import fs from "node:fs/promises";
import path from "node:path";

import {
    runSystemCommandAndCaptureOutput,
    removeTrailingNewline,
    getErrorCode,
    getErrorMessage
} from "./systemCommandRunner.js";

import {
    CANCELLATION_TOKEN,
    DirectorySelectorError
} from "./types.js";


/**
 * Opens the native Windows folder-selection dialog.
 * Validated only on a x64 based machine, YMMV
 */
export async function selectWindowsDirectory(): Promise<string> {
    const scriptPath = path.join(
        process.cwd(),
        "server",
        "services",
        "directorySelector",
        "scripts",
        "windowsDirectorySearch.ps1"
    );

    const script = await fs.readFile(scriptPath, "utf8");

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