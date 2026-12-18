// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import RouteError from "./error";

vi.mock("../../components/Nav", () => ({ default: () => null }));

afterEach(cleanup);

describe("organizer route error", () => {
  it("shows a custom error page with a working retry", () => {
    const reset = vi.fn();
    render(<RouteError error={new Error("API down")} reset={reset} />);

    expect(screen.getByText("This page is unavailable")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
