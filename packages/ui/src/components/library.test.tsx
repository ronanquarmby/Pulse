/** @vitest-environment jsdom */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { Button } from "./button";
import { Dialog } from "./dialog";
import { Input } from "./fields";
import { IconButton } from "./icon-button";
import { StatusPill } from "./status-pill";
import { Tooltip } from "./tooltip";

describe("Button", () => {
  it("does not call onClick when disabled", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Save
      </Button>,
    );
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onClick).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Save" }).hasAttribute("disabled")).toBe(true);
  });
});

describe("IconButton", () => {
  it("exposes the text label to assistive tech", () => {
    render(
      <IconButton label="Close dialog">
        <span aria-hidden="true">×</span>
      </IconButton>,
    );
    expect(screen.getByRole("button", { name: "Close dialog" })).toBeTruthy();
  });
});

describe("Input", () => {
  it("connects the error message to the field", () => {
    render(<Input error="Caption is required" label="Caption" name="caption" />);
    const field = screen.getByLabelText("Caption");
    expect(field.getAttribute("aria-invalid")).toBe("true");
    const error = screen.getByText("Caption is required");
    expect(field.getAttribute("aria-describedby")).toBe(error.getAttribute("id"));
  });
});

describe("Dialog", () => {
  it("closes from the keyboard", async () => {
    const user = userEvent.setup();
    function Harness() {
      const [open, setOpen] = useState(true);
      return (
        <Dialog onClose={() => setOpen(false)} open={open} title="Remove draft">
          <Button>Keep draft</Button>
        </Dialog>
      );
    }
    render(<Harness />);
    expect(screen.getByRole("dialog", { name: "Remove draft" })).toBeTruthy();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("StatusPill", () => {
  it("includes a text label with the icon", () => {
    render(<StatusPill status="needs_review" />);
    expect(screen.getByText("Needs review")).toBeTruthy();
  });
});

describe("Tooltip", () => {
  it("describes the trigger", () => {
    render(
      <Tooltip label="Publishing stays off">
        <button type="button">Status</button>
      </Tooltip>,
    );
    const trigger = screen.getByRole("button", { name: "Status" });
    const tooltip = screen.getByRole("tooltip");
    expect(trigger.getAttribute("aria-describedby")).toBe(tooltip.getAttribute("id"));
    expect(tooltip.textContent).toBe("Publishing stays off");
  });
});
