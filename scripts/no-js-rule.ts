export interface ChangedFile {
  status: string;
  path: string;
}

const JS_FILE = /\.(js|jsx|mjs|cjs)$/;
const IGNORED_DIRECTORY = "public/";

export function parseNameStatus(output: string): ChangedFile[] {
  const fields = output.split("\0").filter(Boolean);
  const files: ChangedFile[] = [];

  for (let index = 0; index < fields.length; ) {
    const status = fields[index]?.charAt(0) ?? "";
    const hasOldPath = status === "R" || status === "C";
    const path = fields[index + (hasOldPath ? 2 : 1)];

    if (path) {
      files.push({ status, path });
    }

    index += hasOldPath ? 3 : 2;
  }

  return files;
}

function breaksRule({ status, path }: ChangedFile): boolean {
  // A deleted file is gone, and public/ holds files served as they are.
  return status !== "D" && JS_FILE.test(path) && !path.startsWith(IGNORED_DIRECTORY);
}

export function findViolations(files: ChangedFile[], allowlist: string[]): string[] {
  const allowed = new Set(allowlist);

  return files
    .filter(breaksRule)
    .map(({ path }) => path)
    .filter((path) => !allowed.has(path));
}

export function parseAllowlist(content: string): string[] {
  const parsed: unknown = JSON.parse(content);

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("allowlist" in parsed) ||
    !Array.isArray(parsed.allowlist)
  ) {
    throw new Error('scripts/js-allowlist.json must contain an "allowlist" array.');
  }

  return parsed.allowlist.map((entry: unknown) => {
    if (
      typeof entry === "object" &&
      entry !== null &&
      "path" in entry &&
      typeof entry.path === "string"
    ) {
      return entry.path;
    }

    throw new Error('Every allowlist entry needs a "path" string.');
  });
}
