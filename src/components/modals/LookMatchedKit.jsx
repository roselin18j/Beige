import { useState } from "react";
import { toast } from "sonner";
import { aiAnalyze } from "../../api/Aianalyze";
import VariantSwatch from "../VariantSwatch.jsx";

export default function LookMatchedKit({ kit, recipeSlug, scanId, token, isLogin, onAdded }) {
  const [busy, setBusy] = useState("");

  async function addKit(productId) {
    if (!isLogin) {
      toast.error("Sign in to add these recommendations to your bag.");
      return;
    }
    setBusy(productId || "kit");
    try {
      await aiAnalyze.addKit(recipeSlug, scanId, [], token, productId);
      onAdded();
      toast.success(productId ? "Product added to your bag." : "Matched kit added to your bag.");
    } catch (error) {
      toast.error(error?.message || "Unable to add this kit.");
    } finally { setBusy(""); }
  }

  return <section className="my-4 space-y-3 rounded border border-line bg-white p-4">
    <h3 className="font-serif text-xl">Matched look kit</h3>
    {kit.monk && <p className="text-sm text-muted">{kit.estimated ? "Estimated tone" : "Reference tone"} {kit.monk} · {kit.undertone} undertone</p>}
    <ol className="ml-5 list-decimal space-y-2 text-sm">
      {kit.steps.map(({ _id, title, chosen, required, status, shades, instruction, tutorialImage, tutorialVideo, placementNotes }) => (
        <li key={_id}>
          <strong>{title}</strong>{required === false && " · Optional"}
          {instruction && <p>{instruction}</p>}
          {placementNotes?.map((note, index) => <p key={index} className="mt-1 text-muted">{note}</p>)}
          {tutorialImage && <img src={tutorialImage} alt={title} loading="lazy" className="mt-1 max-h-40 object-contain" />}
          {tutorialVideo && <a href={tutorialVideo} target="_blank" rel="noreferrer" className="underline">Watch tutorial</a>}
          {chosen && <p>
            {chosen.hex && <VariantSwatch color={chosen.hex} image={chosen.swatchUrl} className="mr-1 size-4 align-middle" />}
            {chosen.productName}{chosen.label && " · " + chosen.label}{chosen.shadeCode && " · " + chosen.shadeCode}
          </p>}
          {chosen && token && <button type="button" className="mt-1 underline disabled:opacity-50"
            disabled={Boolean(busy)} onClick={() => addKit(chosen.productId)}>
            {busy === chosen.productId ? "Adding…" : "Add product to bag"}
          </button>}
          {chosen?.safetyNotes?.map((note) => <p key={note} className="text-muted">{note}</p>)}
          {status === "owned" && <p className="text-muted">Already owned</p>}
          {!chosen && !["owned", "tutorial"].includes(status) && <p className="text-muted">
            {{ "no-close-shade": "No close shade", "tone-required": "Choose a reference tone and undertone",
              "safety-blocked": "Excluded by a safety rule" }[status] || "Product unavailable"}
          </p>}
          {chosen && shades.some(({ id }) => id !== chosen.variantId) && <details className="text-xs text-muted">
            <summary className="cursor-pointer">Shade alternatives</summary>
            <ul>{shades.filter(({ id }) => id !== chosen.variantId).map(({ id, label, productName, hex, shadeCode, swatchUrl }) => (
              <li key={id}>
                <VariantSwatch color={hex} image={swatchUrl} className="mr-1 size-3 align-middle" />
                {productName} · {label}{shadeCode && " · " + shadeCode}
              </li>
            ))}</ul>
          </details>}
        </li>
      ))}
    </ol>
    {kit.dermBanner && <p role="status" className="text-sm">Consider talking with a dermatologist about your concerns.</p>}
    {kit.safetyMessages?.map((text) => <p key={text} className="text-xs text-muted" role="status">{text}</p>)}
    <button type="button" className="border border-mocha px-3 py-2 text-sm disabled:opacity-50"
      disabled={!kit.kitAvailable || !token || Boolean(busy)} onClick={() => addKit()}>
      {busy === "kit" ? "Adding…" : kit.kitAvailable ? "Add matched kit to bag" : "Kit unavailable"}
    </button>
  </section>;
}
