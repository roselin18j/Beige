import { useState } from "react";
import { toast } from "sonner";
import { aiAnalyze } from "../../api/Aianalyze";

export default function LookMatchedKit({ kit, recipeSlug, scanId, token, isLogin, onAdded }) {
  const [busy, setBusy] = useState(false);

  async function addKit() {
    if (!isLogin) {
      toast.error("Sign in to add the matched kit to your bag.");
      return;
    }
    setBusy(true);
    try {
      await aiAnalyze.addKit(recipeSlug, scanId, [], token);
      onAdded();
      toast.success("Matched kit added to your bag.");
    } catch (error) {
      toast.error(error?.message || "Unable to add this kit.");
    } finally { setBusy(false); }
  }

  return <section className="my-4 space-y-3 rounded border border-line bg-white p-4">
    <h3 className="font-serif text-xl">Matched look kit</h3>
    <p className="text-sm text-muted">Reference tone {kit.monk} · {kit.undertone} undertone</p>
    <ol className="ml-5 list-decimal space-y-2 text-sm">
      {kit.steps.filter(({ status }) => status !== "tutorial").map(({ _id, title, chosen, required, status, shades }) => (
        <li key={_id}>
          <strong>{title}</strong>{required === false && " · Optional"}
          {chosen && <p>
            {chosen.hex && <span aria-hidden="true" className="mr-1 inline-block size-4 rounded-full border border-line align-middle"
              style={{ backgroundColor: chosen.hex }} />}
            {chosen.productName}{chosen.label && " · " + chosen.label}
          </p>}
          {status === "owned" && <p className="text-muted">Already owned</p>}
          {!chosen && status !== "owned" && <p className="text-muted">
            {status === "no-close-shade" ? "No close shade" : "Product unavailable"}
          </p>}
          {chosen && shades.some(({ id }) => id !== chosen.variantId) && <details className="text-xs text-muted">
            <summary className="cursor-pointer">Shade alternatives</summary>
            <ul>{shades.filter(({ id }) => id !== chosen.variantId).map(({ id, label, productName }) => (
              <li key={id}>{productName} · {label}</li>
            ))}</ul>
          </details>}
        </li>
      ))}
    </ol>
    {kit.safetyMessages?.map((text) => <p key={text} className="text-xs text-muted" role="status">{text}</p>)}
    <button type="button" className="border border-mocha px-3 py-2 text-sm disabled:opacity-50"
      disabled={!kit.kitAvailable || !token || busy} onClick={addKit}>
      {busy ? "Adding…" : kit.kitAvailable ? "Add matched kit to bag" : "Kit unavailable"}
    </button>
  </section>;
}
