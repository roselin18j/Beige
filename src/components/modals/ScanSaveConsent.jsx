export default function ScanSaveConsent({ saveResult, setSaveResult, savePhoto, setSavePhoto, photoDays }) {
  return <div className="mt-4 space-y-2 text-sm">
    <label className="flex items-center gap-2">
      <input type="checkbox" checked={saveResult} onChange={(event) => {
        setSaveResult(event.target.checked);
        if (!event.target.checked) setSavePhoto(false);
      }} />
      Save my assessment to my account
    </label>
    {saveResult && photoDays && <label className="flex items-start gap-2">
      <input className="mt-1" type="checkbox" checked={savePhoto}
        onChange={(event) => setSavePhoto(event.target.checked)} />
      Keep one encrypted face photo for up to {photoDays} days for dermatologist quality review.
      I can remove it by deleting my saved analyses.
    </label>}
  </div>;
}
