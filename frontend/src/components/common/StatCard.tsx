import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  detail?: string;
  icon?: LucideIcon;
  tone?: 'navy' | 'sky' | 'amber' | 'crimson' | 'emerald';
  onClick?: () => void;
}

const TONE_ICON_STYLES: Record<
  NonNullable<StatCardProps['tone']>,
  string
> = {
  navy: 'bg-[#EBF3FB] text-[#0B1F3A]',
  sky: 'bg-[#E0F2FE] text-[#0284C7]',
  amber: 'bg-[#FEF3C7] text-[#B45309]',
  crimson: 'bg-[#FEE2E2] text-[#B91C1C]',
  emerald: 'bg-[#DCFCE7] text-[#15803D]',
};

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  detail,
  icon: Icon,
  tone = 'navy',
  onClick,
}) => {
  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full h-full min-w-0 text-left
        bg-white border border-[#DCE6F2]
        rounded-xl p-5 transition-colors
        flex flex-col ${
          onClick
            ? 'hover:border-[#2563EB] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2563EB]'
            : ''
        }`}
    >
      <div className="flex items-start justify-between gap-3">

        <div className="flex-1 min-w-0">

          <p className="text-[13px] font-medium
            text-[#4A6282] whitespace-normal
            break-words leading-snug min-h-[36px]">
            {label}
          </p>

          <p className="mt-2 text-2xl font-bold
            tracking-tight text-[#0B1F3A]
            tabular-nums font-display break-words">
            {value}
          </p>

        </div>

        {Icon && (
          <div
            className={`w-9 h-9 rounded-lg
              flex items-center justify-center
              shrink-0 ${TONE_ICON_STYLES[tone]}`}
          >
            <Icon
              className="w-4 h-4"
              aria-hidden="true"
            />
          </div>
        )}

      </div>

      {detail && (
        <p className="mt-3 text-xs text-[#5B7290]
          leading-relaxed whitespace-normal
          break-words">
          {detail}
        </p>
      )}

    </Wrapper>
  );
};