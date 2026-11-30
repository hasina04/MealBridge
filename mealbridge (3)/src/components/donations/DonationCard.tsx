import { Clock, MapPin, UtensilsCrossed } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Donation } from '../../types';
import { StatusText } from '../common/StatusText';

interface DonationCardProps {
  donation: Donation;
  detailHref: string;
  matchInfo?: { score: number; reasons: string[] };
  existingRequestStatus?: string;
}

const FULFILMENT_LABELS: Record<string, string> = {
  donor_delivery: 'Donor Delivery',
  ngo_pickup: 'NGO Pickup',
  volunteer_delivery: 'Volunteer Delivery',
};

export function DonationCard({
  donation,
  detailHref,
  matchInfo,
  existingRequestStatus,
}: DonationCardProps) {
  const deadlineDate = new Date(donation.collectionDeadline);
  const formattedDeadline = deadlineDate.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const formattedAvailable = donation.availablePickupTime
    ? new Date(donation.availablePickupTime).toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <article className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl overflow-hidden flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5">
      <div>
        <div className="aspect-[16/10] bg-[#173D30]/8 relative overflow-hidden">
          {donation.imageUrl ? (
            <img
              src={donation.imageUrl}
              alt={donation.foodName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-[#173D30]/55 px-4 text-center">
              <UtensilsCrossed className="w-8 h-8 mb-2" />
              <span className="text-xs font-medium">{donation.category}</span>
            </div>
          )}
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between gap-2 text-xs text-[#252820]/65 mb-2">
            <span>
              {donation.category} · {donation.foodType}
            </span>
            <StatusText status={donation.status} />
          </div>

          <h3 className="font-serif text-xl font-semibold text-[#173D30] leading-snug">
            {donation.foodName}
          </h3>
          <p className="text-xs font-medium text-[#252820]/70 mt-1">
            By {donation.donorOrganization}
            {donation.donorName ? ` (${donation.donorName})` : ''}
          </p>

          {existingRequestStatus && (
            <p className="mt-2 text-xs font-semibold text-[#173D30] bg-[#D9F078]/60 px-2.5 py-1 rounded-lg">
              Your Request Status: {existingRequestStatus}
            </p>
          )}

          {matchInfo && matchInfo.reasons.length > 0 && (
            <p className="mt-2.5 text-xs font-medium text-[#173D30] bg-[#D9F078]/45 px-2.5 py-1.5 rounded-lg">
              Match {matchInfo.score}% · {matchInfo.reasons.slice(0, 2).join(' · ')}
            </p>
          )}

          <div className="mt-4 pt-3 border-t border-[#252820]/10 grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-[#252820]/60 block">Available</span>
              <span className="font-semibold text-[#252820] tabular-nums">
                {donation.availableQuantity} / {donation.quantity} {donation.quantityUnit}
              </span>
            </div>
            <div>
              <span className="text-[#252820]/60 block">Est. Servings</span>
              <span className="font-semibold text-[#252820] tabular-nums">
                {donation.servings} meals
              </span>
            </div>
          </div>

          <div className="mt-3 space-y-1.5 text-xs text-[#252820]/75">
            <div className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#173D30] shrink-0" />
              <span className="truncate">
                {donation.pickupLocation}
                {donation.pickupCity ? ` (${donation.pickupCity})` : ''}
              </span>
            </div>
            {formattedAvailable && (
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#173D30] shrink-0" />
                <span className="tabular-nums">Available from {formattedAvailable}</span>
              </div>
            )}
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#E98A51] shrink-0" />
              <span className="tabular-nums">Safe until {formattedDeadline}</span>
            </div>
          </div>

          <p className="mt-3 text-xs text-[#252820]/65">
            Options: {donation.deliveryOptions.map((m) => FULFILMENT_LABELS[m] || m).join(' · ')}
          </p>
        </div>
      </div>

      <div className="px-5 pb-5">
        <Link
          to={detailHref}
          className="block w-full text-center px-4 py-2.5 text-sm font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB] hover:bg-[#173D30]/90 transition-colors"
        >
          View Details &amp; Request
        </Link>
      </div>
    </article>
  );
}
