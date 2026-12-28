import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { ShieldCheck, X, ArrowRight } from "lucide-react";
import "./reportQA.css";

export function ReportQA({ results, close, go }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const order = ["Error", "Review", "Passed", "Skipped"];
  const sorted = [...results].sort(
    (a, b) => order.indexOf(a.status) - order.indexOf(b.status),
  );
  const counts = order.map((status) => [
    status,
    results.filter((r) => r.status === status).length,
  ]);
  return createPortal(
    <dialog
      className="rsQA"
      aria-labelledby="qaHeading"
      ref={ref}
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        close();
      }}
    >
      <div className="qaTop">
        <ShieldCheck size={24} />
        <h2 id="qaHeading">Report validation</h2>
        <button aria-label="Close validation" onClick={close}>
          <X size={20} />
        </button>
      </div>
      <div className="qaTotals">
        {counts.map(
          ([s, n]) =>
            n > 0 && (
              <span key={s} data-status={s}>
                {n} {s === "Error" && n !== 1 ? "Errors" : s}
              </span>
            ),
        )}
      </div>
      <div className="qaBody">
        <p>
          Checks reflect the current draft. Open a page to inspect it, then
          validate again after changes.
        </p>
        {sorted.map(({ title, status, detail, links, lines }) => (
          <div className="qaRow" key={title} data-check={title}>
            <div>
              <h3>{title}</h3>
              <span data-status={status}>{status}</span>
            </div>
            <p>{detail}</p>
            {lines.length > 0 && (
              <details>
                <summary>Show details ({lines.length})</summary>
                {lines.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </details>
            )}
            {links.map(({ index, title }) => (
              <button
                key={index}
                onClick={() => {
                  close();
                  go(index);
                }}
              >
                Page {index + 1} · {title}
                <ArrowRight size={14} />
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="qaFoot">
        Automated checks support technical review. They do not certify
        compliance or validate scientific conclusions.
      </div>
    </dialog>,
    document.body,
  );
}
