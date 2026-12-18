import Link from "next/link";

export interface WeeklyBarItem {
  label: string;
  minutes: number;
  heightPercent: number;
}

interface ProgressOverviewCardProps {
  overallPercent: number;
  weeklyBars: WeeklyBarItem[];
  completedSessions: number;
  vocabularyLearnedCount: number;
}

export function ProgressOverviewCard({
  overallPercent,
  weeklyBars,
  completedSessions,
  vocabularyLearnedCount,
}: ProgressOverviewCardProps) {
  const clamped = Math.max(0, Math.min(100, overallPercent));
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex h-full flex-col justify-between rounded-[26px] border border-[#E8E2FA] bg-white p-6 shadow-[0_10px_30px_rgba(107,76,230,0.07)]">
      <div>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-[#1E1740]">Your Progress</h2>
          <Link
            href="/history"
            className="text-xs font-semibold text-[#653AE4] hover:underline"
          >
            Details →
          </Link>
        </div>

        {/* Circular Overall Progress Ring */}
        <div className="relative mx-auto mt-5 flex h-44 w-44 items-center justify-center">
          <svg
            viewBox="0 0 160 160"
            className="h-full w-full -rotate-90"
            role="img"
            aria-label={`Overall progress ${clamped}%`}
          >
            <defs>
              <linearGradient id="progressRingGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#5D36D6" />
                <stop offset="100%" stopColor="#8E6AF8" />
              </linearGradient>
            </defs>
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke="#ECE6FA"
              strokeWidth="12"
            />
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke="url(#progressRingGrad)"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-3xl font-extrabold tracking-tight text-[#1E1740]">
              {clamped}%
            </span>
            <span className="mt-0.5 text-xs font-medium text-[#5C567A]">
              Overall Progress
            </span>
          </div>
        </div>
      </div>

      <div>
        <div className="my-5 h-px w-full bg-[#EFEBF9]" />

        {/* 7-Day Activity Bar Chart */}
        <div>
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#5C567A]">
            <span>Weekly Activity</span>
            <span>
              {completedSessions} sessions · {vocabularyLearnedCount} learned
            </span>
          </div>

          <div
            className="mt-3 flex h-24 items-end justify-between gap-2 px-1"
            aria-label="Weekly practice activity bars"
          >
            {weeklyBars.map((bar, index) => (
              <div
                key={`${bar.label}-${index}`}
                className="flex flex-1 flex-col items-center gap-1.5"
                title={`${bar.label}: ${bar.minutes} min`}
              >
                <div className="flex h-16 w-full items-end justify-center">
                  <div
                    className="w-full max-w-[18px] rounded-t-md bg-gradient-to-t from-[#5E36DC] to-[#9878F8] transition-all duration-300"
                    style={{ height: `${Math.max(18, bar.heightPercent)}%` }}
                  />
                </div>
                <span className="text-[10px] font-semibold text-[#8E87AB]">
                  {bar.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
