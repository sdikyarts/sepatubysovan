import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ useSession: vi.fn(), syncAccount: vi.fn() }));
vi.mock("@/lib/auth/client", () => ({ authClient: { useSession: m.useSession } }));
vi.mock("@/lib/store", () => ({ syncAccount: m.syncAccount }));

import AccountSync from "./AccountSync";

describe("AccountSync", () => {
  it("waits for the session, then syncs signed-in or guest", () => {
    m.useSession.mockReturnValue({ data: null, isPending: true });
    const { rerender, container } = render(<AccountSync />);
    expect(container.innerHTML).toBe("");
    expect(m.syncAccount).not.toHaveBeenCalled();
    m.useSession.mockReturnValue({ data: { user: { id: "u1" } }, isPending: false });
    rerender(<AccountSync />);
    expect(m.syncAccount).toHaveBeenLastCalledWith(true);
    m.useSession.mockReturnValue({ data: null, isPending: false });
    rerender(<AccountSync />);
    expect(m.syncAccount).toHaveBeenLastCalledWith(false);
  });
});
