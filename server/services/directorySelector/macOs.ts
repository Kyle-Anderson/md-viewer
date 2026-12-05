import fs from "node:fs/promises";
import path from "node:path";

import {
    runSystemCommandAndCaptureOutput,
    removeTrailingNewline,
    getErrorCode,
    getErrorMessage
} from "./systemCommandRunner.js";

import { DirectorySelectorError } from "./types.js";

/**
 * Opens the native macOS folder-selection dialog.
 * Currently not validated on a live mac OS machine/hardware
 */
export async function selectMacDirectory(): Promise<string> {
    const scriptPath = path.join(
        process.cwd(),
        "server",
        "services",
        "directorySelector",
        "scripts",
        "macos.applescript"
    );

    const script = await fs.readFile(scriptPath, "utf8");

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