import { useEffect, useState } from "react";
import { aiAnalyze } from "../../api/Aianalyze";

function AssessmentFeedback({ scan, onChange }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function save(event) {
    setSaving(true);
    setError("");
    try {
      const { feedback } = await aiAnalyze.feedback(scan._id, event.target.value);
      onChange(scan._id, feedback);
    } catch (err) {
      setError(err?.message || "Unable to save your feedback.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className="mt-3 border-t border-[#DFD2C2] pt-3 text-sm">
      <label>
        Was this assessment accurate?
        <select className="ml-2 border border-[#DFD2C2] bg-white p-1" disabled={saving}
          value={scan.feedback?.assessment || ""} onChange={save}>
          <option value="" disabled>Choose feedback</option>
          <option value="ACCURATE">Accurate</option>
          <option value="INACCURATE">Inaccurate</option>
          <option value="SAFETY_CONCERN">Flag a safety concern</option>
        </select>
      </label>
      {error && <p role="alert" className="mt-1 text-red-700">{error}</p>}
    </div>
  );
}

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

  function updateFeedback(id, feedback) {
    setAnalyses((current) => current.map((scan) => scan._id === id ? { ...scan, feedback } : scan));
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
                {skin.visibleConcerns.filter((item) => typeof item?.concern === "string").map((item, index) => (
                  <li key={index}>{item.concern} {typeof item.observation === "string" && `· ${item.observation}`}</li>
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
            <AssessmentFeedback scan={scan} onChange={updateFeedback} />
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
