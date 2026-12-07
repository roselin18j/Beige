import { useEffect, useState } from "react";
import { aiAnalyze } from "../../api/Aianalyze";

const assessmentDate = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" });

function skinResult(scan) {
  return scan.analysis?.skinAnalysis || scan.analysis || {};
}

function VisibleConcerns({ concerns }) {
  const items = Array.isArray(concerns) ? concerns.filter((item) => typeof item?.concern === "string") : [];
  if (!items.length) return <p className="mt-2 text-sm text-muted">No visible concerns recorded.</p>;
  return (
    <ul className="mt-2 space-y-1 text-sm">
      {items.map((item, index) => (
        <li key={index}>
          {item.concern}{typeof item.observation === "string" && item.observation && ` · ${item.observation}`}
        </li>
      ))}
    </ul>
  );
}

function ProgressComparison({ scans }) {
  const [firstId, setFirstId] = useState(scans[1]._id);
  const [secondId, setSecondId] = useState(scans[0]._id);
  const first = scans.find((scan) => scan._id === firstId);
  const second = scans.find((scan) => scan._id === secondId);
  const date = (scan) => assessmentDate.format(new Date(scan.createdAt));

  return (
    <details className="mb-3 border border-[#DFD2C2] bg-white p-3">
      <summary className="cursor-pointer text-sm font-medium">Compare skin assessments</summary>
      <p className="mt-2 text-sm text-muted">Use similarly lit photos when comparing results.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {[
          { label: "First assessment", selected: first, change: setFirstId, omit: secondId },
          { label: "Second assessment", selected: second, change: setSecondId, omit: firstId },
        ].map(({ label, selected, change, omit }) => {
          const result = skinResult(selected);
          return (
            <section key={label} className="min-w-0 rounded border border-line p-2">
              <label className="block text-sm">
                {label}
                <select value={selected._id} onChange={(event) => change(event.target.value)}
                  className="mt-1 w-full border border-line bg-white p-1">
                  {scans.map((scan) => (
                    <option key={scan._id} value={scan._id} disabled={scan._id === omit}>{date(scan)}</option>
                  ))}
                </select>
              </label>
              {typeof result.skinType === "string" && result.skinType && <p className="mt-2 text-sm">Skin type · {result.skinType}</p>}
              {typeof result.summary === "string" && <p className="mt-2 text-sm">{result.summary}</p>}
              <VisibleConcerns concerns={result.visibleConcerns} />
            </section>
          );
        })}
      </div>
    </details>
  );
}

function AssessmentFeedback({ scan, onChange }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [assessment, setAssessment] = useState(scan.feedback?.assessment || "");
  const [part, setPart] = useState(scan.feedback?.part || "");
  const [comment, setComment] = useState(scan.feedback?.comment || "");
  const needsDetails = assessment && assessment !== "ACCURATE";

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const { feedback } = await aiAnalyze.feedback(scan._id, {
        assessment, part: needsDetails ? part : "", comment: needsDetails ? comment : "",
      });
      onChange(scan._id, feedback);
      setSaved(true);
    } catch (err) {
      setError(err?.message || "Unable to save your feedback.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="mt-3 space-y-2 border-t border-[#DFD2C2] pt-3 text-sm">
      <fieldset className="space-y-2" disabled={saving}>
        <label className="block">
          Was this assessment accurate?
          <select className="ml-2 border border-[#DFD2C2] bg-white p-1" required
            value={assessment} onChange={(event) => { setAssessment(event.target.value); setSaved(false); }}>
            <option value="" disabled>Choose feedback</option>
            <option value="ACCURATE">Accurate</option>
            <option value="INACCURATE">Inaccurate</option>
            <option value="SAFETY_CONCERN">Flag a safety concern</option>
          </select>
        </label>
        {needsDetails && <>
          <label className="block">
            Which part?
            <select className="ml-2 border border-[#DFD2C2] bg-white p-1" value={part}
              onChange={(event) => { setPart(event.target.value); setSaved(false); }}>
              <option value="">Select if applicable</option>
              <option value="SKIN_TYPE">Skin type</option>
              <option value="CONCERN">Concern</option>
              <option value="SHADE">Shade</option>
              <option value="PRODUCT">Product</option>
            </select>
          </label>
          <label className="block">
            Comment
            <textarea className="mt-1 block w-full border border-[#DFD2C2] bg-white p-2" maxLength={500}
              value={comment} onChange={(event) => { setComment(event.target.value); setSaved(false); }} />
          </label>
        </>}
        <button type="submit" disabled={!assessment} className="underline disabled:opacity-50">
          {saving ? "Saving…" : "Save feedback"}
        </button>
      </fieldset>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {saved && <p role="status">Feedback saved.</p>}
    </form>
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

  const skinScans = (analyses || []).filter((scan) => scan.mode === "skin" && Number.isFinite(Date.parse(scan.createdAt)));

  return (
    <section aria-label="Saved assessments">
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {!analyses && !error && <p role="status">Loading assessments…</p>}
      {analyses?.length === 0 && <p>You haven’t saved any assessments yet.</p>}
      {skinScans.length > 1 && <ProgressComparison scans={skinScans} />}
      {analyses?.map((scan) => {
        const skin = skinResult(scan);
        const makeup = scan.makeup || {};
        const summary = scan.mode === "skin" ? skin.summary : makeup.finalSuggestion;
        return (
          <details key={scan._id} className="mb-3 border border-[#DFD2C2] bg-white p-3">
            <summary className="cursor-pointer text-sm font-medium">
              {scan.mode === "skin" ? "Skin analysis" : "Makeup assessment"}
              {" · "}{new Date(scan.createdAt).toLocaleDateString()}
            </summary>
            {typeof summary === "string" && <p className="mt-2 text-sm">{summary}</p>}
            {scan.mode === "skin" && <VisibleConcerns concerns={skin.visibleConcerns} />}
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
