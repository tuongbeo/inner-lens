/**
 * Project names selected on a Playwright command line. Handles `--project=a`,
 * `--project a b` (variadic: every value up to the next flag) and the `-p` forms.
 */
export function selectedProjects(argv: readonly string[]): string[] {
  const names: string[] = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]!;
    const inline = /^(?:--project|-p)=(.*)$/.exec(arg);
    if (inline) {
      if (inline[1]) names.push(inline[1]);
    } else if (arg === "--project" || arg === "-p") {
      for (let j = i + 1; j < argv.length && !argv[j]!.startsWith("-"); j += 1) names.push(argv[j]!);
    }
  }
  return names;
}

/** The Worker web server is only needed unless every selected project is the self-contained chart-app one. */
export function needsWebServer(argv: readonly string[]): boolean {
  const names = selectedProjects(argv);
  return !(names.length > 0 && names.every((name) => name === "chart-app"));
}
