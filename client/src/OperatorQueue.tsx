// F-06/F-07/F-08, F-12 dashboard — incoming orders, earliest pickup first, 10 per page (DEF-F02), with Accept / Reject / Cancel. The server decides whether the change is still allowed.
import { useEffect, useRef, useState } from "react";
import { ApiError, Page, QueueOrder, formatPickup, formatTHB, operatorApi } from "./api.js";
import StatusBadge, { PaymentBadge, statusLabel } from "./StatusBadge.js";
import { OperatorActions } from "./OrderActions.js";

// F-08: every status can be listed (FR-11, AC-66).
const FILTERS = ["SUBMITTED", "ACCEPTED", "PREPARING", "READY", "PICKED_UP", "REJECTED", "CANCELLED"];

function minutesAgo(iso: string) {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  return m < 60 ? `${m} min ago` : new Date(iso).toLocaleString();
}

export default function OperatorQueue({ onOpen }: { onOpen: (id: number) => void }) {
  const [status, setStatus] = useState("SUBMITTED");
  const [data, setData] = useState<Page<QueueOrder> | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState<{ kind: "success" | "warning"; text: string } | null>(null);

  // F-12 dashboard: today's counts per status (FR-19)
  const [counts, setCounts] = useState<Record<string, number> | null>(null);

  // DEF-F01: only the latest request may update the screen, and a reload after an action asks for
  // the filter selected now (statusRef), not the one captured when the action started.
  const latest = useRef(0);
  const statusRef = useRef(status);
  statusRef.current = status;

  // DEF-F02: the API sends 10 orders per page; the queue keeps the page and offers Previous / Next.
  const [page, setPage] = useState(1);
  const pageRef = useRef(page);
  pageRef.current = page;

  async function load(s = statusRef.current, p = pageRef.current) {
    const request = ++latest.current;
    setError("");
    operatorApi
      .dashboard()
      .then((d) => request === latest.current && setCounts(d.counts))
      .catch(() => request === latest.current && setCounts(null));
    try {
      const result = p > 1 ? await operatorApi.list(s, p) : await operatorApi.list(s); // page 1 is the API default
      if (request !== latest.current) return;
      const last = Math.max(1, result.pagination?.totalPages ?? 1);
      if (p > last) {
        // the page emptied after an action (for example its last order was accepted): show the last page instead
        setPage(last);
        return;
      }
      setData(result);
    } catch (e) {
      if (request === latest.current) setError((e as ApiError).message);
    }
  }
  useEffect(() => {
    setData(null);
    load(status, page);
  }, [status, page]);

  function chooseStatus(next: string) {
    setPage(1); // a new filter starts on its first page
    setStatus(next);
  }

  function done(text: string) {
    setMessage({ kind: "success", text });
    load();
  }
  function failed(o: QueueOrder, err: ApiError) {
    setMessage({
      kind: "warning",
      text: err.status === 409 ? `Order ${o.orderNumber} was already handled. The list has been refreshed.` : err.message,
    });
    load();
  }

  return (
    <section aria-labelledby="queue-title">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h2 id="queue-title" className="h5 mb-0">Order queue</h2>
        <div className="d-flex align-items-center gap-2">
          <label htmlFor="queue-status" className="small text-muted">Status</label>
          <select id="queue-status" className="form-select form-select-sm" value={status} onChange={(e) => chooseStatus(e.target.value)}>
            {FILTERS.map((f) => (
              <option key={f} value={f}>{statusLabel(f)}</option>
            ))}
          </select>
          <button className="btn btn-outline-secondary btn-sm" onClick={() => load()}>Refresh</button>
        </div>
      </div>

      {counts && (
        <div className="d-flex flex-wrap gap-2 mb-3" aria-label="Orders today">
          <span className="small text-muted align-self-center me-1" aria-hidden="true">Today</span>
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              className={`btn btn-sm ${f === status ? "btn-primary" : "btn-outline-secondary"} text-start`}
              onClick={() => chooseStatus(f)}
              aria-pressed={f === status}
            >
              {/* NFR-08 (WCAG 2.5.3): the name comes from the visible text, e.g. "2 Ready orders today" */}
              <span className="d-block fw-semibold">{counts[f] ?? 0}</span>{" "}
              <span className="small">{statusLabel(f)}</span>
              <span className="visually-hidden"> orders today</span>
            </button>
          ))}
        </div>
      )}

      <div role="status" aria-live="polite">
        {message?.kind === "success" && <div className="alert alert-success py-2">{message.text}</div>}
      </div>
      {message?.kind === "warning" && <div className="alert alert-warning py-2" role="alert">{message.text}</div>}

      {error ? (
        <div className="alert alert-danger d-flex justify-content-between align-items-center" role="alert">
          <span>We couldn't load the queue. {error}</span>
          <button className="btn btn-sm btn-outline-danger" onClick={() => load()}>Retry</button>
        </div>
      ) : !data ? (
        <p className="text-muted" aria-busy="true">Loading the queue…</p>
      ) : data.orders.length === 0 ? (
        <p className="text-muted">{status === "SUBMITTED" ? "No submitted orders right now." : `No ${statusLabel(status).toLowerCase()} orders.`}</p>
      ) : (
        <div className="table-responsive">
          <table className="table align-middle">
            <caption className="visually-hidden">{statusLabel(status)} orders, earliest pickup first</caption>
            <thead>
              <tr>
                <th scope="col">Order</th>
                <th scope="col">Customer</th>
                <th scope="col">Items</th>
                <th scope="col">Total</th>
                <th scope="col">Pickup</th>
                <th scope="col">Placed</th>
                <th scope="col">Status</th>
                <th scope="col"><span className="visually-hidden">Action</span></th>
              </tr>
            </thead>
            <tbody>
              {data.orders.map((o) => (
                <tr key={o.id}>
                  <td><button className="btn btn-link p-0" onClick={() => onOpen(o.id)}>{o.orderNumber}</button></td>
                  <td>{o.customerName}</td>
                  <td>{o.itemCount}</td>
                  <td className="text-nowrap">{formatTHB(o.totalSatang)}</td>
                  <td className="text-nowrap">{o.pickupAsap === false ? formatPickup(o) : "ASAP"}</td>
                  <td className="text-nowrap">{minutesAgo(o.createdAt)}</td>
                  <td><div className="d-flex flex-wrap gap-1"><StatusBadge status={o.status} /> <PaymentBadge status={o.paymentStatus} /></div></td>
                  <td>
                    <OperatorActions order={o} onDone={done} onError={(err) => failed(o, err)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.pagination && data.pagination.totalPages > 1 && (
            <nav className="d-flex justify-content-between align-items-center" aria-label="Queue pages">
              <span className="small text-muted">
                Page {data.pagination.page} of {data.pagination.totalPages} · {data.pagination.totalItems} orders
              </span>
              <div className="btn-group">
                <button className="btn btn-outline-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page">Previous</button>
                <button className="btn btn-outline-secondary btn-sm" disabled={page >= data.pagination.totalPages} onClick={() => setPage(page + 1)} aria-label="Next page">Next</button>
              </div>
            </nav>
          )}
        </div>
      )}
    </section>
  );
}
