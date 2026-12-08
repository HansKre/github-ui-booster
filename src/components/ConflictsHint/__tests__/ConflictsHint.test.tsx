import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { ConflictsHint } from "../ConflictsHint";
import { fetchConflictingFiles } from "../../../content/utils/fetchConflictingFiles";

jest.mock("../../../content/utils/fetchConflictingFiles");

const mockFetch = jest.mocked(fetchConflictingFiles);

const renderHint = () => render(<ConflictsHint pr={{} as never} />);

describe("ConflictsHint", () => {
  beforeEach(() => {
    mockFetch.mockResolvedValue(["src/a.ts", "src/b.ts"]);
  });

  test("renders the alert icon", () => {
    const { container } = renderHint();
    expect(
      container.querySelector("svg.completeness-indicator-problem"),
    ).toBeInTheDocument();
  });

  test("toggles popup with conflicting files", async () => {
    renderHint();
    const trigger = screen.getByTestId("ConflictsHint");

    fireEvent.click(trigger);
    expect(await screen.findByText("src/a.ts")).toBeInTheDocument();
    expect(screen.getByText("src/b.ts")).toBeInTheDocument();

    fireEvent.click(trigger);
    expect(screen.queryByTestId("ConflictsHintPopup")).not.toBeInTheDocument();
  });

  test("clicking inside popup does not close it", async () => {
    renderHint();
    fireEvent.click(screen.getByTestId("ConflictsHint"));
    fireEvent.click(await screen.findByText("src/a.ts"));
    expect(screen.getByTestId("ConflictsHintPopup")).toBeInTheDocument();
  });
});
