/** Voortgangsring met "4/11" (ontwerp v3): één indicator per lijst. */
export function Ring({ klaar, totaal, afgerond }: { klaar: number; totaal: number; afgerond?: boolean }) {
  const omtrek = 2 * Math.PI * 18;
  const deel = totaal ? klaar / totaal : 0;
  return (
    <span className="relative grid size-11 shrink-0 place-items-center text-xs text-muted-foreground tabular-nums" aria-hidden>
      <svg viewBox="0 0 44 44" className="absolute inset-0">
        <circle cx="22" cy="22" r="18" className="stroke-border" strokeWidth="4" fill="none" />
        {deel > 0 && (
          <circle
            cx="22"
            cy="22"
            r="18"
            className={afgerond ? "stroke-succes" : "stroke-messing"}
            strokeWidth="4"
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${deel * omtrek} ${omtrek}`}
            transform="rotate(-90 22 22)"
          />
        )}
      </svg>
      {klaar}/{totaal}
    </span>
  );
}
