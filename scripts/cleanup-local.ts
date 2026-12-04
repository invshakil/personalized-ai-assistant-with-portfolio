import { cleanupLocal } from "./heavy-cleanup";

/**
 * Stops exactly what this repo's `yarn heavy-run` runs started, and nothing else:
 *
 *   yarn cleanup:local
 */
cleanupLocal(process.cwd(), (line) => console.log(line)).then(
  (code) => {
    process.exitCode = code;
  },
  (error: unknown) => {
    console.error(`cleanup:local: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
);
