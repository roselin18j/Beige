import { useEffect, useState } from "react";
import { UserAuthApi } from "../../api/userAuth";

export default function PrivacyRequest() {
  const [request, setRequest] = useState(undefined);
  const [confirmation, setConfirmation] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    UserAuthApi.getDeletionRequest().then((data) => {
      if (active) setRequest(data.request);
    }).catch((err) => {
      if (active) setError(err?.message || "Unable to load your request status.");
    });
    return () => { active = false; };
  }, []);

  async function submit() {
    setLoading(true);
    setError("");
    try {
      const data = await UserAuthApi.requestDeletion();
      setRequest(data.request);
      setConfirmation(false);
    } catch (err) {
      setError(err?.message || "Unable to submit the request.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mt-5 text-sm">
      {error && <p className="text-red-700" role="alert">{error}</p>}
      {request && <p role="status">Your account deletion request is pending.</p>}
      {request === null && !confirmation && (
        <button type="button" onClick={() => setConfirmation(true)} className="text-red-700 underline">
          Request account and data deletion
        </button>
      )}
      {confirmation && (
        <>
          <p className="mb-2">Submit a request to delete your account and saved assessments. The request will appear as pending.</p>
          <button type="button" disabled={loading} onClick={submit} className="mr-4 text-red-700 underline">
            {loading ? "Submitting…" : "Submit deletion request"}
          </button>
          <button type="button" disabled={loading} onClick={() => setConfirmation(false)} className="underline">
            Cancel
          </button>
        </>
      )}
    </section>
  );
}
