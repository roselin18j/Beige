import { useEffect, useState } from "react";
import { aiAnalyze } from "../../api/Aianalyze";

export default function AnalysisHistory() {
  const [analyses, setAnalyses] = useState(null);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    aiAnalyze.history().then(({ analyses: results }) => {
      if (active) setAnalyses(results);
    }).catch((err) => {
      if (active) setError(err?.message || "Unable to load saved assessments.");
    });
    return () => { active = false; };
  }, []);

  async function deleteHistory() {
    setDeleting(true);
    setError("");
    try {
      await aiAnalyze.deleteHistory();
      setAnalyses([]);
      setConfirmDelete(false);
    } catch (err) {
      setError(err?.message || "Unable to delete saved assessments.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section aria-label="Saved assessments">
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {!analyses && !error && <p role="status">Loading assessments…</p>}
      {analyses?.length === 0 && <p>You haven’t saved any assessments yet.</p>}
      {analyses?.map((scan) => {
        const skin = scan.analysis?.skinAnalysis || scan.analysis || {};
        const makeup = scan.makeup || {};
        const summary = scan.mode === "skin" ? skin.summary : makeup.finalSuggestion;
        return (
          <details key={scan._id} className="mb-3 border border-[#DFD2C2] bg-white p-3">
            <summary className="cursor-pointer text-sm font-medium">
              {scan.mode === "skin" ? "Skin analysis" : "Makeup assessment"}
              {" · "}{new Date(scan.createdAt).toLocaleDateString()}
            </summary>
            {typeof summary === "string" && <p className="mt-2 text-sm">{summary}</p>}
            {Array.isArray(skin.visibleConcerns) && (
              <ul className="mt-2 space-y-1 text-sm">
                {skin.visibleConcerns.map((item, index) => (
                  <li key={index}>{item.concern} {item.observation && `· ${item.observation}`}</li>
                ))}
              </ul>
            )}
            {scan.recommendedProducts?.length > 0 && (
              <ul className="mt-2 space-y-1 text-sm">
                {scan.recommendedProducts.map((product, index) => (
                  <li key={product._id || index}>{product.productname}</li>
                ))}
              </ul>
            )}
          </details>
        );
      })}
      {!!analyses?.length && (confirmDelete ? (
        <div className="space-x-4 text-sm">
          <button type="button" disabled={deleting} onClick={deleteHistory} className="text-red-700 underline">
            {deleting ? "Deleting…" : "Confirm deletion"}
          </button>
          <button type="button" disabled={deleting} onClick={() => setConfirmDelete(false)} className="underline">
            Cancel
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirmDelete(true)} className="text-sm text-red-700 underline">
          Delete saved assessments
        </button>
      ))}
    </section>
  );
}
