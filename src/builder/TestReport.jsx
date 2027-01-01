import { AlertTriangle, CheckCircle2, Loader2, RotateCcw } from "lucide-react";
import { card, ghostBtn } from "./ui";

const RESULT = {
  pass: { text: "Pass", Icon: CheckCircle2, className: "text-emerald-300" },
  fail: { text: "Fail", Icon: AlertTriangle, className: "text-amber-300" },
};

/** Parts that were exchanged because they failed, and failures that no other part could fix. */
function Swaps({ swaps, applied }) {
  if (!swaps?.length) return null;
  const fixed = swaps.filter((s) => s.status === "fixed");
  const left = swaps.filter((s) => s.status !== "fixed" && s.status !== "not-needed");
  return (
    <div className="space-y-2 rounded-lg border border-sky-400/25 bg-sky-400/[0.07] p-3 text-sm" data-testid="swaps">
      {fixed.length > 0 && (
        <>
          <p className="font-medium text-sky-100">{applied ? "SPARC AI replaced a failing part" : "A better part was found, but your project was already pushed or built again"}</p>
          <ul className="space-y-1 text-slate-300">
            {fixed.map((s) => (
              <li key={s.room}>
                <span className="text-slate-100">{s.room.replace(/-/g, " ")}:</span> {s.from.name} → {s.to.name}. <span className="text-slate-400">The old part failed: {s.need}.</span>
              </li>
            ))}
          </ul>
          {!applied && <p className="text-xs text-amber-200">Your project was not changed. Build again to use the better part.</p>}
        </>
      )}
      {left.map((s) => (
        <p key={s.room} className="text-slate-300">
          <span className="text-slate-100">{s.room.replace(/-/g, " ")}:</span> {s.note}
        </p>
      ))}
    </div>
  );
}

/** Each need of the website, how it was tried in a real browser, and whether it passed. */
export default function TestReport({ tests, onAgain }) {
  const { running, results, ran, reason, error, done, total, message, browser, ms } = tests;
  const failed = results.filter((r) => r.status === "fail");
  const groups = [...new Set(results.map((r) => r.group))];
  const notRun = !running && (ran === false || error);

  return (
    <section className={`${card} space-y-4`} data-testid="browser-tests" data-state={running ? "running" : notRun ? "not-run" : failed.length ? "failed" : "passed"} aria-label="Browser tests">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-white">Tried in a real browser</h2>
          <p className="mt-1 flex items-center gap-2 text-sm text-slate-300" role="status">
            {running ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-sky-300" aria-hidden /> {total ? `${done} of ${total}: ${message}` : message}
              </>
            ) : notRun ? (
              error || reason
            ) : (
              <>
                {failed.length ? <AlertTriangle className="h-4 w-4 text-amber-300" aria-hidden /> : <CheckCircle2 className="h-4 w-4 text-emerald-300" aria-hidden />}
                {results.length - failed.length} of {results.length} needs pass
              </>
            )}
          </p>
          {!running && !notRun && (
            <p className="mt-1 text-xs text-slate-400">
              {browser} on this computer, {(ms / 1000).toFixed(0)} s. Practice data only: nothing was sent or paid.
            </p>
          )}
        </div>
        {!running && ran !== false && (
          <button type="button" className={ghostBtn} onClick={onAgain}>
            <RotateCcw className="h-4 w-4" aria-hidden /> Test again
          </button>
        )}
      </div>

      {!running && <Swaps swaps={tests.swaps} applied={tests.applied} />}

      {results.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-slate-400">
              <tr>
                <th scope="col" className="py-2 pr-4 font-medium">Need</th>
                <th scope="col" className="hidden py-2 pr-4 font-medium sm:table-cell">How it was tested</th>
                <th scope="col" className="py-2 font-medium">Result</th>
              </tr>
            </thead>
            {groups.map((group) => (
              <tbody key={group}>
                <tr>
                  <th scope="rowgroup" colSpan={3} className="border-t border-white/[0.08] pb-1 pt-3 text-xs font-semibold text-sky-200">{group}</th>
                </tr>
                {results.filter((r) => r.group === group).map((r) => {
                  const { text, Icon, className } = RESULT[r.status];
                  const how = (
                    <>
                      {r.test}
                      {r.detail && <span className={`mt-0.5 block break-words text-xs ${r.status === "fail" ? "text-amber-200" : "text-slate-400"}`}>{r.detail}</span>}
                    </>
                  );
                  return (
                    <tr key={r.need} className="align-top" data-need={r.need} data-status={r.status}>
                      <td className="py-1.5 pr-4 text-slate-100">
                        {r.need}
                        <span className="block text-slate-400 sm:hidden">{how}</span> {/* on a phone there is no room for a third column */}
                      </td>
                      <td className="hidden py-1.5 pr-4 text-slate-400 sm:table-cell">{how}</td>
                      <td className={`whitespace-nowrap py-1.5 font-medium ${className}`}>
                        <Icon className="mr-1 inline h-4 w-4 align-[-3px]" aria-hidden />
                        {text}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            ))}
          </table>
        </div>
      )}
    </section>
  );
}
