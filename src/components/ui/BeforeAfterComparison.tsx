import { useState } from 'react';

interface BeforeAfterComparisonProps {
  beforeUrl: string;
  afterUrl: string;
}

export function BeforeAfterComparison({ beforeUrl, afterUrl }: BeforeAfterComparisonProps) {
  const [sliderPos, setSliderPos] = useState(50);

  return (
    <div className="space-y-2">
      <div className="relative h-64 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 sm:h-80">
        <img
          src={afterUrl}
          alt="After resolution"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ width: `${sliderPos}%` }}
        >
          <img
            src={beforeUrl}
            alt="Before resolution"
            className="h-full w-full max-w-none object-cover"
            style={{ width: '100%' }}
          />
        </div>
        <div
          className="absolute inset-y-0 w-0.5 bg-white shadow-md"
          style={{ left: `${sliderPos}%` }}
        />
        <span className="absolute left-3 top-3 rounded-md bg-slate-900/75 px-2 py-0.5 text-xs font-semibold text-white">
          Before
        </span>
        <span className="absolute right-3 top-3 rounded-md bg-[#14532D]/85 px-2 py-0.5 text-xs font-semibold text-white">
          After
        </span>
      </div>
      <label className="flex items-center gap-3 text-xs text-slate-600">
        <span>Slide to compare:</span>
        <input
          type="range"
          min={0}
          max={100}
          value={sliderPos}
          onChange={(e) => setSliderPos(Number(e.target.value))}
          aria-label="Compare before and after resolution photos"
          className="flex-1 accent-[#16A34A]"
        />
      </label>
    </div>
  );
}
