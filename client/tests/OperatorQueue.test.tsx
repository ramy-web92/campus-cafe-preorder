// UI-03 — docs/sprints/sprint-1/sts.md (AC-30, AC-31, AC-32); UI-S01, UI-S03 — docs/sprints/sprint-2/sts.md; UI-SS01, UI-D01 (DEF-F01), UI-D03, UI-D04 (DEF-F02) — docs/sprints/sprint-3/sts.md. The API module is mocked.
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import OperatorQueue from "../src/OperatorQueue.js";
import * as api from "../src/api.js";

vi.mock("../src/api.js", async (orig) => {
  const actual = await orig<typeof import("../src/api.js")>();
  return { ...actual, operatorApi: { list: vi.fn(), get: vi.fn(), accept: vi.fn(), reject: vi.fn(), cancel: vi.fn(), setStatus: vi.fn(), dashboard: vi.fn().mockResolvedValue({ date: "2026-11-26", counts: {} }) } };
});

const order = { id: 12, orderNumber: "ORD-20261106-0004", customerName: "Alice Customer", status: "SUBMITTED", totalSatang: 17500, itemCount: 3, createdAt: new Date().toISOString() };
const page = (orders: any[]) => ({ orders, pagination: { page: 1, pageSize: 10, totalItems: orders.length, totalPages: 1 } });

beforeEach(() => {
  vi.mocked(api.operatorApi.list).mockReset();
  vi.mocked(api.operatorApi.accept).mockReset();
  vi.mocked(api.operatorApi.reject).mockReset();
  vi.mocked(api.operatorApi.setStatus).mockReset();
});

describe("Operator queue", () => {
  it("lists submitted orders with customer, total and an Accept button (AC-30)", async () => {
    vi.mocked(api.operatorApi.list).mockResolvedValue(page([order]));
    render(<OperatorQueue onOpen={vi.fn()} />);
    expect(await screen.findByText("Alice Customer")).toBeInTheDocument();
    expect(screen.getByText("175.00 THB")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Accept ORD-20261106-0004" })).toBeEnabled();
    expect(api.operatorApi.list).toHaveBeenCalledWith("SUBMITTED");
  });

  it("accepts an order and refreshes the list (AC-31)", async () => {
    const user = userEvent.setup();
    vi.mocked(api.operatorApi.list).mockResolvedValueOnce(page([order])).mockResolvedValueOnce(page([]));
    vi.mocked(api.operatorApi.accept).mockResolvedValueOnce({} as any);
    render(<OperatorQueue onOpen={vi.fn()} />);
    await user.click(await screen.findByRole("button", { name: "Accept ORD-20261106-0004" }));
    expect(api.operatorApi.accept).toHaveBeenCalledWith(12);
    expect(await screen.findByText("Order ORD-20261106-0004 accepted.")).toBeInTheDocument();
    expect(await screen.findByText("No submitted orders right now.")).toBeInTheDocument();
  });

  it("UI-03 explains a 409 conflict and reloads the list (AC-32)", async () => {
    const user = userEvent.setup();
    vi.mocked(api.operatorApi.list).mockResolvedValueOnce(page([order])).mockResolvedValueOnce(page([]));
    vi.mocked(api.operatorApi.accept).mockRejectedValueOnce({ status: 409, code: "INVALID_TRANSITION", message: "Only submitted orders can be accepted." });
    render(<OperatorQueue onOpen={vi.fn()} />);
    await user.click(await screen.findByRole("button", { name: "Accept ORD-20261106-0004" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("was already handled");
    await waitFor(() => expect(api.operatorApi.list).toHaveBeenCalledTimes(2));
  });

  it("filters by status", async () => {
    const user = userEvent.setup();
    vi.mocked(api.operatorApi.list).mockResolvedValue(page([]));
    render(<OperatorQueue onOpen={vi.fn()} />);
    await screen.findByText("No submitted orders right now.");
    await user.selectOptions(screen.getByLabelText("Status"), "ACCEPTED");
    await waitFor(() => expect(api.operatorApi.list).toHaveBeenLastCalledWith("ACCEPTED"));
  });

  it("UI-S01 rejects a submitted order only with a reason (AC-50, AC-51)", async () => {
    const user = userEvent.setup();
    vi.mocked(api.operatorApi.list).mockResolvedValueOnce(page([order])).mockResolvedValueOnce(page([]));
    vi.mocked(api.operatorApi.reject).mockResolvedValueOnce({} as any);
    render(<OperatorQueue onOpen={vi.fn()} />);
    await user.click(await screen.findByRole("button", { name: "Reject ORD-20261106-0004" }));
    const confirm = screen.getByRole("button", { name: "Confirm reject" });
    expect(confirm).toBeDisabled();
    await user.type(screen.getByLabelText("Reason"), "Sold out of milk");
    expect(confirm).toBeEnabled();
    await user.click(confirm);
    expect(api.operatorApi.reject).toHaveBeenCalledTimes(1);
    expect(api.operatorApi.reject).toHaveBeenCalledWith(12, "Sold out of milk");
    expect(await screen.findByText("Order ORD-20261106-0004 rejected.")).toBeInTheDocument();
  });

  it("UI-S03 shows the next lifecycle step for each status and sends it (AC-60, AC-66)", async () => {
    const user = userEvent.setup();
    const rows = [
      { ...order, id: 21, orderNumber: "ORD-20261125-0021", status: "ACCEPTED" },
      { ...order, id: 22, orderNumber: "ORD-20261125-0022", status: "PREPARING" },
      { ...order, id: 23, orderNumber: "ORD-20261125-0023", status: "READY" },
      { ...order, id: 24, orderNumber: "ORD-20261125-0024", status: "PICKED_UP" },
    ];
    vi.mocked(api.operatorApi.list).mockResolvedValue(page(rows));
    vi.mocked(api.operatorApi.setStatus).mockResolvedValueOnce({} as any);
    render(<OperatorQueue onOpen={vi.fn()} />);
    expect(await screen.findByRole("button", { name: "Start preparing ORD-20261125-0021" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Mark ready ORD-20261125-0022" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Picked up ORD-20261125-0023" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: /ORD-20261125-0024/ })?.textContent).not.toMatch(/Start|Mark|Picked/);

    await user.click(screen.getByRole("button", { name: "Start preparing ORD-20261125-0021" }));
    expect(api.operatorApi.setStatus).toHaveBeenCalledWith(21, "PREPARING");
    expect(await screen.findByText("Order ORD-20261125-0021 is now Preparing.")).toBeInTheDocument();

    for (const status of ["PREPARING", "READY", "PICKED_UP", "REJECTED", "CANCELLED"]) {
      await user.selectOptions(screen.getByLabelText("Status"), status);
      await waitFor(() => expect(api.operatorApi.list).toHaveBeenLastCalledWith(status));
    }
  });

  it("UI-SS01 shows today's counts per status and filters the queue from a card (AC-114)", async () => {
    const user = userEvent.setup();
    vi.mocked(api.operatorApi.dashboard).mockResolvedValueOnce({
      date: "2026-11-26",
      counts: { SUBMITTED: 3, ACCEPTED: 1, PREPARING: 0, READY: 2, PICKED_UP: 5, REJECTED: 0, CANCELLED: 1 },
    });
    vi.mocked(api.operatorApi.list).mockResolvedValue(page([]));
    render(<OperatorQueue onOpen={vi.fn()} />);
    const ready = await screen.findByRole("button", { name: "2 Ready orders today" });
    expect(screen.getByRole("button", { name: "5 Picked up orders today" })).toBeInTheDocument();
    await user.click(ready);
    await waitFor(() => expect(api.operatorApi.list).toHaveBeenLastCalledWith("READY"));
    expect(screen.getByLabelText("Status")).toHaveValue("READY");
  });

  // DEF-F01: found by E2E-SS01 on 30/11 (local run): a slow reply for the previous filter overwrote the list of the new filter
  it("UI-D01 keeps the list of the selected status when an older reply arrives last (DEF-F01, AC-30)", async () => {
    const user = userEvent.setup();
    const deferred = () => {
      let resolve!: (v: any) => void;
      const promise = new Promise<any>((r) => (resolve = r));
      return { promise, resolve };
    };
    const submittedReply = deferred();
    const readyReply = deferred();
    const readyOrder = { ...order, id: 13, orderNumber: "ORD-20261106-0005", customerName: "Bob Customer", status: "READY" };
    vi.mocked(api.operatorApi.list).mockImplementation((s?: string) => (s === "READY" ? readyReply.promise : submittedReply.promise));
    render(<OperatorQueue onOpen={vi.fn()} />);
    await user.selectOptions(screen.getByLabelText("Status"), "READY");

    readyReply.resolve(page([readyOrder])); // the reply for the new filter comes first
    expect(await screen.findByText("Bob Customer")).toBeInTheDocument();
    submittedReply.resolve(page([order])); // the older SUBMITTED reply comes last
    await new Promise((r) => setTimeout(r, 50));

    expect(screen.getByText("Bob Customer")).toBeInTheDocument();
    expect(screen.queryByText("Alice Customer")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Accept ORD-20261106-0004" })).not.toBeInTheDocument();
  });

  it("UI-D02 an action that finishes after a filter change reloads the selected filter (DEF-F01, AC-31)", async () => {
    const user = userEvent.setup();
    let finishAccept!: (v: any) => void;
    vi.mocked(api.operatorApi.accept).mockReturnValueOnce(new Promise((r) => (finishAccept = r)));
    const readyOrder = { ...order, id: 13, orderNumber: "ORD-20261106-0005", customerName: "Bob Customer", status: "READY" };
    vi.mocked(api.operatorApi.list).mockImplementation(async (s?: string) => (s === "READY" ? page([readyOrder]) : page([order])));
    render(<OperatorQueue onOpen={vi.fn()} />);
    await user.click(await screen.findByRole("button", { name: "Accept ORD-20261106-0004" }));
    await user.selectOptions(screen.getByLabelText("Status"), "READY");
    expect(await screen.findByText("Bob Customer")).toBeInTheDocument();

    finishAccept({}); // the accept answers after the switch to Ready
    expect(await screen.findByText("Order ORD-20261106-0004 accepted.")).toBeInTheDocument();
    await waitFor(() => expect(api.operatorApi.list).toHaveBeenLastCalledWith("READY"));
    expect(screen.getByText("Bob Customer")).toBeInTheDocument();
    expect(screen.queryByText("Alice Customer")).not.toBeInTheDocument();
  });

  // DEF-F02: found by the UAT team (Issue #83): with more than 10 orders the queue showed page 1 only, with no way to reach the others
  const many = (n: number, from: number) =>
    Array.from({ length: n }, (_, i) => ({ ...order, id: 100 + from + i, orderNumber: `ORD-20261204-${String(from + i).padStart(4, "0")}`, customerName: `Customer ${from + i}` }));
  const paged = (orders: any[], p: number) => ({ orders, pagination: { page: p, pageSize: 10, totalItems: 11, totalPages: 2 } });

  it("UI-D03 shows the page number and Next reaches the orders after the first 10 (DEF-F02, AC-30)", async () => {
    const user = userEvent.setup();
    vi.mocked(api.operatorApi.list).mockImplementation(async (_s?: string, p?: number) => (p === 2 ? paged(many(1, 11), 2) : paged(many(10, 1), 1)));
    render(<OperatorQueue onOpen={vi.fn()} />);
    expect(await screen.findByText("Customer 1")).toBeInTheDocument();
    expect(screen.getByText(/Page 1 of 2/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(await screen.findByText("Customer 11")).toBeInTheDocument();
    expect(api.operatorApi.list).toHaveBeenLastCalledWith("SUBMITTED", 2);
    expect(screen.getByText(/Page 2 of 2/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Accept ORD-20261204-0011" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
  });

  it("UI-D04 changing the status filter goes back to page 1 (DEF-F02)", async () => {
    const user = userEvent.setup();
    vi.mocked(api.operatorApi.list).mockImplementation(async (_s?: string, p?: number) => (p === 2 ? paged(many(1, 11), 2) : paged(many(10, 1), 1)));
    render(<OperatorQueue onOpen={vi.fn()} />);
    await user.click(await screen.findByRole("button", { name: "Next page" }));
    expect(await screen.findByText("Customer 11")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Status"), "READY");
    await waitFor(() => expect(vi.mocked(api.operatorApi.list).mock.lastCall?.[0]).toBe("READY"));
    expect(vi.mocked(api.operatorApi.list).mock.lastCall?.[1] ?? 1).toBe(1); // page 1 (the API default)
  });
});
