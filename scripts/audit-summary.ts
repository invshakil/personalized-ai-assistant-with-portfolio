export interface AuditCounts {
  high: number;
  critical: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseLine(line: string): unknown {
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
}

/** Reads the auditSummary line from `yarn audit --json`. Throws when it is missing, so a failed audit never passes. */
export function readAuditCounts(output: string): AuditCounts {
  for (const line of output.split("\n")) {
    const entry = parseLine(line);

    if (isRecord(entry) && entry.type === "auditSummary" && isRecord(entry.data)) {
      const { vulnerabilities } = entry.data;

      if (
        isRecord(vulnerabilities) &&
        typeof vulnerabilities.high === "number" &&
        typeof vulnerabilities.critical === "number"
      ) {
        return { high: vulnerabilities.high, critical: vulnerabilities.critical };
      }
    }
  }

  throw new Error("yarn audit returned no summary, so the result is unknown.");
}
