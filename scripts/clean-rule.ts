const BUILD_OUTPUT = [".next", "out", "coverage", "tsconfig.tsbuildinfo", "node_modules/.cache"];

export function parseCleanArgs(args: string[]): { all: boolean } {
  const unknown = args.filter((arg) => arg !== "--all");

  // A flag this command doesn't have, such as --dry-run, must not turn into a real run.
  if (unknown.length > 0) {
    throw new Error(
      `Unknown option: ${unknown.join(" ")}. yarn clean and yarn clean:all take no options, and have no preview.`
    );
  }

  return { all: args.length > 0 };
}

export function cleanTargets({ all }: { all: boolean }): string[] {
  return all ? [...BUILD_OUTPUT, "node_modules"] : BUILD_OUTPUT;
}
