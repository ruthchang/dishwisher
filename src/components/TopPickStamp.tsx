export default function TopPickStamp({ count = 0, compact = false }: { count?: number; compact?: boolean }) {
  if (!Number.isSafeInteger(count) || count <= 0) return null;

  const digits = String(count).length;
  const size = compact && digits <= 4
    ? digits <= 2 ? "size-12" : "size-14"
    : digits > 4 ? "size-24" : "size-[76px]";
  return (
    <svg
      role="img"
      aria-label={`${count} Top Pick${count === 1 ? "" : "s"}`}
      viewBox="0 0 200 200"
      className={`pointer-events-none block shrink-0 -rotate-6 ${size}`}
    >
      <image href="/top-pick-ink.svg" width="200" height="200" />
      <text
        x="100" y="116" dy=".34em" textAnchor="middle" fill="white"
        fontWeight="900" fontSize={digits <= 2 ? 53 : 44}
        textLength={digits > 2 ? 82 : undefined} lengthAdjust="spacingAndGlyphs"
      >
        {count}
      </text>
    </svg>
  );
}
