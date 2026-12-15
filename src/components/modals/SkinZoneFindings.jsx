const positions = [
  ["forehead", "Forehead", "col-start-2 row-start-1"],
  ["under_eyes", "Under-eyes", "col-start-2 row-start-2"],
  ["left_cheek", "Left cheek", "col-start-3 row-start-3"],
  ["t_zone", "T-zone", "col-start-2 row-start-3"],
  ["right_cheek", "Right cheek", "col-start-1 row-start-3"],
  ["chin", "Chin", "col-start-2 row-start-4"],
];

export default function SkinZoneFindings({ findings = [] }) {
  if (!findings.length) return null;
  const byZone = new Map(findings.map((finding) => [finding.zone, finding]));
  return <section className="mt-4 border border-line p-3 text-sm">
    <h3 className="font-medium">Skin observations by zone</h3>
    <p className="mb-2 text-xs text-muted">Darker zones indicate a higher estimated appearance score.</p>
    <dl className="mx-auto grid max-w-lg grid-cols-3 gap-1 rounded-[40%] bg-cream p-2 sm:p-4">
      {positions.map(([zone, label, position]) => {
        const finding = byZone.get(zone);
        return <div key={zone} className={`rounded border border-line px-1.5 py-2 text-center text-xs ${position}`}
          style={finding ? { backgroundColor: `rgba(148, 79, 47, ${0.12 + finding.score * 0.29})` } : undefined}>
          <dt className="font-medium">{label}</dt>
          <dd>{finding ? <>{finding.concern} <span className="block">{Math.round(finding.score * 100)}/100</span></> : "Not scored"}</dd>
        </div>;
      })}
    </dl>
  </section>;
}
