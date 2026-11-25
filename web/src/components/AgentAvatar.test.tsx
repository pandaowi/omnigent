import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AvatarPickerButton } from "./AgentAvatar";

afterEach(cleanup);

it("portals the picker outside clipping ancestors and saves a selection", async () => {
  const onChange = vi.fn();
  const view = render(
    <div style={{ overflow: "hidden" }}>
      <AvatarPickerButton value="dragon" onChange={onChange} />
    </div>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Change avatar" }));
  expect(await screen.findByRole("dialog", { name: "Choose agent avatar" })).toBeVisible();
  expect(view.container.querySelector('[data-slot="popover-content"]')).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Fox" }));
  expect(onChange).toHaveBeenCalledWith("fox");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

it("closes on Escape without changing the avatar", async () => {
  const onChange = vi.fn();
  render(<AvatarPickerButton value="dragon" onChange={onChange} />);
  fireEvent.click(screen.getByRole("button", { name: "Change avatar" }));
  fireEvent.keyDown(await screen.findByRole("dialog"), { key: "Escape" });
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(onChange).not.toHaveBeenCalled();
});
