import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldAlert,
  XCircle,
} from 'lucide-react';

interface StatusTextProps {
  status: string;
}

export const StatusText: React.FC<StatusTextProps> = ({ status }) => {
  const normalized = status.toLowerCase();

  let colorClass = 'text-[#334E68]';
  let Icon = Clock;

  if (
    normalized.includes('critical') ||
    normalized.includes('blocked') ||
    normalized.includes('cut off') ||
    normalized.includes('full') ||
    normalized.includes('escalating')
  ) {
    colorClass = 'text-[#B91C1C]';
    Icon = normalized.includes('blocked') || normalized.includes('cut off') ? XCircle : ShieldAlert;
  } else if (
    normalized.includes('high') ||
    normalized.includes('restricted') ||
    normalized.includes('near capacity') ||
    normalized.includes('warning') ||
    normalized.includes('pending') ||
    normalized.includes('under review') ||
    normalized.includes('submitted') ||
    normalized.includes('in transit')
  ) {
    colorClass = 'text-[#B45309]';
    Icon = AlertTriangle;
  } else if (
    normalized.includes('open') ||
    normalized.includes('operational') ||
    normalized.includes('accessible') ||
    normalized.includes('verified') ||
    normalized.includes('delivered') ||
    normalized.includes('accredited') ||
    normalized.includes('resolved') ||
    normalized.includes('cleared') ||
    normalized.includes('allocated') ||
    normalized.includes('deployed') ||
    normalized.includes('contained') ||
    normalized.includes('ration issued')
  ) {
    colorClass = 'text-[#15803D]';
    Icon = CheckCircle2;
  } else if (
    normalized.includes('active') ||
    normalized.includes('dispatched') ||
    normalized.includes('monitoring') ||
    normalized.includes('available') ||
    normalized.includes('standby')
  ) {
    colorClass = 'text-[#1D4ED8]';
    Icon = Clock;
  }

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${colorClass}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
};
