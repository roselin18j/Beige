import { useState } from "react";
import { toast } from "sonner";
import { aiAnalyze } from "../../api/Aianalyze";

export default function LookRecipes({ recipes, categories = [], isLogin, onAdded, scanId, ownedRoles = [] }) {
  const [busy, setBusy] = useState("");
  if (!recipes.length) return null;

  async function addKit(recipe) {
    if (!isLogin) {
      toast.error("Sign in to add this kit to your bag.");
      return;
    }
    setBusy(recipe.slug);
    try {
      const { count } = await aiAnalyze.addKit(recipe.slug, scanId, ownedRoles);
      onAdded();
      toast.success(`Added ${count} ${count === 1 ? "product" : "products"} to your bag.`);
    } catch (error) {
      toast.error(error?.message || "Unable to add the kit.");
    } finally {
      setBusy("");
    }
  }

  function renderRecipe(recipe) {
    const remaining = recipe.steps.filter(({ role }) => !ownedRoles.includes(role));
    const available = remaining.some(({ product }) => product) && remaining.every(({ hasProduct, required, product }) =>
      !hasProduct || required === false || product);
    return <details key={recipe.slug} className="rounded border border-line bg-white p-3">
      <summary className="cursor-pointer text-sm font-medium">{recipe.name}{recipe.featured ? " · Featured" : ""}</summary>
      {recipe.coverImage && <img src={recipe.coverImage} alt="" loading="lazy" className="mt-3 max-h-48 w-full object-cover" />}
      {recipe.inspiredBy && <p className="mt-2 text-sm">Inspired by {recipe.inspiredBy}</p>}
      {recipe.description && <p className="mt-2 text-sm">{recipe.description}</p>}
      {(recipe.difficulty || recipe.minutes) && <p className="mt-2 text-xs text-muted">
        {recipe.difficulty && <span className="capitalize">{recipe.difficulty}</span>}{recipe.difficulty && recipe.minutes ? " · " : ""}
        {recipe.minutes && `${recipe.minutes} min`}
      </p>}
      {recipe.occasionTags?.length > 0 && <p className="mt-2 text-xs text-muted">{recipe.occasionTags.join(", ")}</p>}
      {(recipe.beforeImage || recipe.afterImage) && <div className="mt-3 grid grid-cols-2 gap-3">
        {[["Before", recipe.beforeImage], ["After", recipe.afterImage]].filter(([, url]) => url).map(([label, url]) => (
          <figure key={label}>
            <img alt="" src={url} loading="lazy" className="max-h-48 w-full object-contain" />
            <figcaption className="mt-1 text-xs">{label}</figcaption>
          </figure>
        ))}
      </div>}
      {recipe.imageCredit && <p className="mt-2 text-xs text-muted">Image credit · {recipe.imageCredit}</p>}
      <ol className="ml-5 mt-3 list-decimal space-y-3 text-sm">
        {recipe.steps.map((step) => (
          <li key={step._id}>
            <strong>{step.title}</strong>{step.required === false && " · Optional"}
            <p>{step.instruction}</p>
            {step.tutorialImage && <img src={step.tutorialImage} alt="" loading="lazy" className="mt-2 max-h-40 object-contain" />}
            {step.tutorialVideo && <a href={step.tutorialVideo} target="_blank" rel="noreferrer"
              className="mt-2 inline-block underline">Watch the tutorial for {step.title}</a>}
            {ownedRoles.includes(step.role) && <p className="mt-1 text-muted">Already owned</p>}
            {!ownedRoles.includes(step.role) && step.product && <p className="mt-1 text-muted">{step.product.productname}{step.product.variantLabel && ` · ${step.product.variantLabel}`}</p>}
            {!ownedRoles.includes(step.role) && step.hasProduct && !step.product && <p className="mt-1 text-muted">{step.awaitingMatch ? "Shade match required" : "Product unavailable"}</p>}
          </li>
        ))}
      </ol>
      <button type="button" onClick={() => addKit(recipe)}
        disabled={!available || Boolean(busy)}
        className="mt-3 border border-mocha px-3 py-2 text-sm disabled:opacity-50">
        {busy === recipe.slug ? "Adding…" : available ? "Add look kit to bag" : "Kit unavailable"}
      </button>
    </details>;
  }

  return (
    <section className="space-y-3 border-b border-line px-5 pb-4 pt-3 sm:px-7">
      <h3 className="font-serif text-xl">Look tutorials</h3>
      {categories.map(({ key, name, coverImage, description }) => {
        const looks = recipes.filter(({ category }) => category === key);
        return looks.length > 0 && <section className="space-y-2" key={key}>
          <h4 className="text-sm font-medium">{name}</h4>
          {coverImage && <img src={coverImage} alt="" loading="lazy" className="max-h-36 w-full object-cover" />}
          {description && <p className="text-sm text-muted">{description}</p>}
          {looks.map(renderRecipe)}
        </section>;
      })}
      {recipes.filter(({ category }) => !categories.some(({ key }) => key === category)).map(renderRecipe)}
    </section>
  );
}
