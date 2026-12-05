import { useState } from "react";
import { toast } from "sonner";
import { aiAnalyze } from "../../api/Aianalyze";

export default function LookRecipes({ recipes, isLogin, onAdded }) {
  const [busy, setBusy] = useState("");
  if (!recipes.length) return null;

  async function addKit(recipe) {
    if (!isLogin) {
      toast.error("Sign in to add this kit to your bag.");
      return;
    }
    setBusy(recipe.slug);
    try {
      const { count } = await aiAnalyze.addKit(recipe.slug);
      onAdded();
      toast.success(`Added ${count} ${count === 1 ? "product" : "products"} to your bag.`);
    } catch (error) {
      toast.error(error?.message || "Unable to add the kit.");
    } finally {
      setBusy("");
    }
  }

  return (
    <section className="space-y-3 border-b border-line px-5 pb-4 pt-3 sm:px-7">
      <h3 className="font-serif text-xl">Look tutorials</h3>
      {recipes.map((recipe) => (
        <details key={recipe.slug} className="rounded border border-line bg-white p-3">
          <summary className="cursor-pointer text-sm font-medium">{recipe.name}</summary>
          <ol className="ml-5 mt-3 list-decimal space-y-3 text-sm">
            {recipe.steps.map((step) => (
              <li key={step._id}>
                <strong>{step.title}</strong>
                <p>{step.instruction}</p>
                {step.product && <p className="mt-1 text-muted">{step.product.productname}</p>}
                {step.hasProduct && !step.product && <p className="mt-1 text-muted">Product unavailable</p>}
              </li>
            ))}
          </ol>
          <button type="button" onClick={() => addKit(recipe)}
            disabled={!recipe.kitAvailable || Boolean(busy)}
            className="mt-3 border border-mocha px-3 py-2 text-sm disabled:opacity-50">
            {busy === recipe.slug ? "Adding…" : recipe.kitAvailable ? "Add look kit to bag" : "Kit unavailable"}
          </button>
        </details>
      ))}
    </section>
  );
}
