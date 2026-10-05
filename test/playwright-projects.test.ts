import { describe, expect, it } from "vitest";

import { needsWebServer, selectedProjects } from "../e2e/select-projects.js";

describe("playwright project selection", () => {
  it("reads --project=x, --project x and -p x forms", () => {
    expect(selectedProjects(["node", "pw", "test", "--project=chart-app"])).toEqual(["chart-app"]);
    expect(selectedProjects(["test", "--project", "chart-app"])).toEqual(["chart-app"]);
    expect(selectedProjects(["test", "-p", "chart-app"])).toEqual(["chart-app"]);
    expect(selectedProjects(["test", "-p=chart-app"])).toEqual(["chart-app"]);
  });

  it("reads every value of the variadic form up to the next flag", () => {
    expect(selectedProjects(["test", "--project", "chart-app", "chromium", "--reporter=list", "spec.ts"])).toEqual(["chart-app", "chromium"]);
    expect(selectedProjects(["test", "-p", "a", "b", "--headed"])).toEqual(["a", "b"]);
  });

  it("omits the web server only when every selected project is chart-app", () => {
    expect(needsWebServer(["test", "--project=chart-app"])).toBe(false);
    expect(needsWebServer(["test", "--project", "chart-app", "chart-app"])).toBe(false);
    expect(needsWebServer(["test", "--project", "chart-app", "chromium"])).toBe(true);
    expect(needsWebServer(["test", "-p", "chart-app", "chromium"])).toBe(true);
    expect(needsWebServer(["test"])).toBe(true);
    expect(needsWebServer(["test", "--project=report-widget"])).toBe(true);
  });
});
