import { AlertCircle, CheckCircle2, Clock, ShieldAlert, Truck, XCircle } from 'lucide-react';

interface StatusTextProps {
  status: string;
}

/**
 * Unboxed status text paired with an accessible icon (Zero-Pill & No-Hue-Only Discipline).
 */
export function StatusText({ status }: StatusTextProps) {
  const normalized = status.toLowerCase();

  let Icon = Clock;
  let colorClass = 'text-[#252820]/80';

  if (
    ['verified', 'available', 'completed', 'delivered', 'accepted', 'resolved'].includes(normalized)
  ) {
    Icon = CheckCircle2;
    colorClass = 'text-[#173D30]';
  } else if (['picked up', 'in transit', 'ready for pickup', 'in review'].includes(normalized)) {
    Icon = Truck;
    colorClass = 'text-[#B45309]';
  } else if (['rejected', 'cancelled', 'expired', 'suspended'].includes(normalized)) {
    Icon = XCircle;
    colorClass = 'text-[#B91C1C]';
  } else if (['open', 'requested', 'pending'].includes(normalized)) {
    Icon = AlertCircle;
    colorClass = 'text-[#C2410C]';
  } else {
    Icon = ShieldAlert;
  }

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${colorClass} whitespace-nowrap`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
