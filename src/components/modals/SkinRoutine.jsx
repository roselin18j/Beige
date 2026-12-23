const sizeNames = { basic: "Basic", complete: "Complete", standard: "Standard", advanced: "Advanced" };

export default function SkinRoutine({ options, routine, products, onSelect }) {
  const names = new Map(products.map(({ _id, productname }) => [String(_id), productname]));
  return <section className="mt-5 rounded-xl border border-[#E2D4C3] bg-[#F0E6D6] p-4 text-sm">
    <label className="flex flex-wrap items-center gap-2 font-medium text-[#3F352D]">
      Routine size
      <select className="border border-[#A58B70] bg-white p-2" value={routine.key}
        onChange={(event) => onSelect(event.target.value)}>
        {options.map(({ key, size }) => <option key={key} value={key}>{sizeNames[size]}</option>)}
      </select>
    </label>
    {Object.entries({ AM: "Morning", PM: "Evening" }).map(([period, heading]) => routine.steps[period].length > 0 && (
      <div key={period} className="mt-3">
        <h3 className="font-medium text-[#3F352D]">{heading}</h3>
        <ol className="ml-5 list-decimal space-y-2">
          {routine.steps[period].map(({ role, required, productIds, missing }, index) => (
            <li key={index}>
              <span className="capitalize">{role.replaceAll("_", " ")}</span>
              {!required && <span className="text-muted"> · Optional</span>}
              {productIds.length > 0 && <p>{productIds.map((id) => names.get(id)).filter(Boolean).join(", ")}</p>}
              {missing && <p className="text-[#72543D]">{productIds.length ? "Fewer in-stock matches than planned." : "No in-stock match."}</p>}
            </li>
          ))}
        </ol>
      </div>
    ))}
  </section>;
}
