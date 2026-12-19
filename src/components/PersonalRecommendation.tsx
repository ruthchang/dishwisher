export default function PersonalRecommendation({
  rating, recommended, onChange,
}: {
  rating: number;
  recommended: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3 text-sm">
      <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 font-semibold text-[#0f766e]">
        <input type="checkbox" className="size-5 accent-[#0f766e]" checked={recommended}
          onChange={event => onChange(event.target.checked)} />
        I recommend this dish
      </label>
      {recommended && rating === 5 && <span className="rounded-full bg-[#ccfbf1] px-3 py-1 font-semibold text-[#115e59]">Your top pick</span>}
    </div>
  );
}
