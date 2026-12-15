export function applicableQuestions(bank, values, category) {
  if (!bank) return [];
  const available = bank.questions.filter((question) => question.active &&
    (!question.categories.length || question.categories.includes(category)));
  const isScoreQuestion = ({ condition }) => condition?.kind === "concern_score" || condition?.kind === "concern_confidence";
  const requiredBefore = available.filter((question) => question.required && !isScoreQuestion(question)).length;
  const reserved = Math.min(available.filter(isScoreQuestion).length, Math.max(0, bank.maximum - requiredBefore));
  const applicable = [];
  for (const question of available) {
    if (applicable.length >= bank.maximum - reserved) break;
    if (isScoreQuestion(question)) continue;
    const condition = question.condition;
    if (condition) {
      const previous = values[condition.question];
      if (!applicable.some(({ key }) => key === condition.question) ||
          !(Array.isArray(previous) ? previous.includes(condition.answer) : previous === condition.answer)) continue;
    }
    applicable.push(question);
  }
  return applicable;
}

export function missingRequired(questions, values) {
  return questions.some(({ required, key }) => {
    const value = values[key];
    return required && (value === undefined || (typeof value === "string" && !value.trim()) ||
      (Array.isArray(value) && value.length === 0));
  });
}

export default function AIQuestionnaire({ questions, values, setAnswer }) {
  return <div className="space-y-5">
    {questions.map(({ key, text, type, help, options, required }) => {
      const selected = values[key];
      const helpId = help ? "ai-question-help-" + key : undefined;
      return <fieldset key={key} aria-describedby={helpId} className="space-y-2">
        <legend className="text-sm font-medium">{text}{required && <span className="ml-1 text-red-700">*</span>}</legend>
        {help && <p id={helpId} className="text-xs text-muted">{help}</p>}
        {type === "text" && <input className="w-full border border-line p-3 text-sm" aria-label={text} maxLength={500}
          value={selected ?? ""} onChange={(event) => setAnswer(key, event.target.value)} />}
        {type === "slider" && <label className="flex items-center gap-3 text-sm">
          <input type="range" min={0} max={10} step={1} aria-label={text} className="w-full accent-[#72543D]"
            value={selected ?? 0} onChange={(event) => setAnswer(key, Number(event.target.value))}
            onPointerUp={(event) => { if (selected === undefined) setAnswer(key, Number(event.currentTarget.value)); }} />
          <output>{selected ?? "Choose 0–10"}</output>
          {selected === undefined && <button type="button" className="shrink-0 underline" onClick={() => setAnswer(key, 0)}>Use 0</button>}
        </label>}
        {options.map(({ value, label }) => {
          const multiple = type === "multi";
          const picks = multiple && Array.isArray(selected) ? selected : [];
          const checked = multiple ? picks.includes(value) : selected === value;
          return <label key={value} className="flex items-center gap-2 text-sm">
            <input type={multiple ? "checkbox" : "radio"} name={"ai-question-" + key} checked={checked} className="accent-[#72543D]"
              onChange={(event) => setAnswer(key, multiple
                ? event.target.checked ? [...picks, value] : picks.filter((item) => item !== value)
                : value)} />
            {label}
          </label>;
        })}
      </fieldset>;
    })}
  </div>;
}
