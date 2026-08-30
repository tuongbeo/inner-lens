import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BuildProbe } from "@/app/build-probe";

describe("frontend build boundary", () => {
  it("renders independently from the Worker", () => {
    render(<BuildProbe />);
    expect(screen.getByRole("heading", { name: "Inner Lens web build" })).toBeVisible();
  });
});
