import { Search, SlidersHorizontal } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { EmptyState } from '../../components/common/EmptyState';
import { DonationCard } from '../../components/donations/DonationCard';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { useAuth } from '../../context/AuthContext';
import { useRealtime } from '../../context/RealtimeContext';
import { api } from '../../services/api';
import { matchDonationsForNgo } from '../../services/matching';
import type { Donation, FoodCategory, FoodRequest, FoodType } from '../../types';

const CATEGORIES: Array<FoodCategory | 'All'> = [
  'All',
  'Cooked meals',
  'Rice and grains',
  'Bakery items',
  'Fruits',
  'Vegetables',
  'Packaged food',
  'Other',
];

const FOOD_TYPES: Array<FoodType | 'All'> = [
  'All',
  'Vegetarian',
  'Vegan',
  'Non-Vegetarian',
  'Mixed',
];

const ACTIVE_REQUEST_STATUSES = [
  'Pending',
  'Accepted',
  'Ready for Pickup',
  'Picked Up',
  'In Transit',
  'Delivered',
];

export function BrowseFoodPage() {
  const { user } = useAuth();
  const { lastEventTick } = useRealtime();
  const [donations, setDonations] = useState<Donation[]>([]);
  const [requests, setRequests] = useState<FoodRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchText, setSearchText] = useState('');
  const [category, setCategory] = useState<FoodCategory | 'All'>('All');
  const [foodType, setFoodType] = useState<FoodType | 'All'>('All');
  const [cityQuery, setCityQuery] = useState(user?.city || '');
  const [minQuantity, setMinQuantity] = useState('');
  const [requiredServings, setRequiredServings] = useState('');
  const [needsDelivery, setNeedsDelivery] = useState(false);
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [availableOnly, setAvailableOnly] = useState(false);

  const load = useCallback(async () => {
    try {
      const [donRes, reqRes] = await Promise.all([
        api.getDonations('browse'),
        api.getRequests().catch(() => ({ requests: [] as FoodRequest[] })),
      ]);
      setDonations(donRes.donations);
      setRequests(reqRes.requests);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, lastEventTick]);

  const activeRequestByDonation = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of requests) {
      if (ACTIVE_REQUEST_STATUSES.includes(r.status) && !map.has(r.donationId)) {
        map.set(r.donationId, r.status);
      }
    }
    return map;
  }, [requests]);

  const matched = useMemo(() => {
    const minQty = Number(minQuantity) || 0;
    const filtered = donations.filter((d) => {
      if (category !== 'All' && d.category !== category) return false;
      if (foodType !== 'All' && d.foodType !== foodType) return false;
      if (minQty > 0 && d.availableQuantity < minQty) return false;
      if (availableOnly && d.status !== 'Available') return false;
      if (
        searchText &&
        !`${d.foodName} ${d.description} ${d.donorOrganization} ${d.donorName} ${d.pickupCity} ${d.pickupLocation}`
          .toLowerCase()
          .includes(searchText.toLowerCase())
      ) {
        return false;
      }
      if (
        needsDelivery &&
        !d.deliveryOptions.includes('donor_delivery') &&
        !d.deliveryOptions.includes('volunteer_delivery')
      ) {
        return false;
      }
      if (urgentOnly) {
        const hoursLeft =
          (new Date(d.collectionDeadline).getTime() - Date.now()) / (1000 * 60 * 60);
        if (hoursLeft > 6) return false;
      }
      return true;
    });

    return matchDonationsForNgo(filtered, user, {
      preferredCategory: category,
      requiredServings: Number(requiredServings) || 0,
      needsDelivery,
      cityQuery,
    });
  }, [
    donations,
    user,
    category,
    foodType,
    minQuantity,
    availableOnly,
    searchText,
    needsDelivery,
    urgentOnly,
    requiredServings,
    cityQuery,
  ]);

  return (
    <DashboardShell title="Browse Available Food" subtitle="Rule-Based Smart Matching">
      {/* Transparent Matching Filter Panel */}
      <div className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-5 mb-8 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#173D30]">
            <SlidersHorizontal className="w-4 h-4" />
            <span>
              Filter by Location · Food Type · Quantity · Availability
            </span>
          </div>
          <span className="text-xs text-[#252820]/65 tabular-nums">
            {matched.length} listing{matched.length === 1 ? '' : 's'} found
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#252820]/70 mb-1">
              Search Food or Donor
            </label>
            <input
              type="text"
              placeholder="e.g., rice, bakery, canteen..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#252820]/20 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#252820]/70 mb-1">
              Location (City / Area)
            </label>
            <input
              type="text"
              placeholder="Filter by city or pickup area..."
              value={cityQuery}
              onChange={(e) => setCityQuery(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#252820]/20 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#252820]/70 mb-1">Food Type</label>
            <select
              value={foodType}
              onChange={(e) => setFoodType(e.target.value as FoodType | 'All')}
              className="w-full px-3 py-2 text-sm bg-white border border-[#252820]/20 rounded-lg"
            >
              {FOOD_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t === 'All' ? 'All Food Types' : t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#252820]/70 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as FoodCategory | 'All')}
              className="w-full px-3 py-2 text-sm bg-white border border-[#252820]/20 rounded-lg"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#252820]/70 mb-1">
              Minimum Available Quantity
            </label>
            <input
              type="number"
              min="0"
              placeholder="e.g., 5"
              value={minQuantity}
              onChange={(e) => setMinQuantity(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#252820]/20 rounded-lg tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#252820]/70 mb-1">
              Required Servings Capacity
            </label>
            <input
              type="number"
              min="0"
              placeholder="e.g., 30"
              value={requiredServings}
              onChange={(e) => setRequiredServings(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#252820]/20 rounded-lg tabular-nums"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => setAvailableOnly((v) => !v)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
              availableOnly
                ? 'border-[#173D30] bg-[#D9F078] text-[#173D30]'
                : 'border-[#252820]/20 bg-white text-[#252820]/75'
            }`}
          >
            Open Status Only
          </button>
          <button
            type="button"
            onClick={() => setNeedsDelivery((v) => !v)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
              needsDelivery
                ? 'border-[#173D30] bg-[#D9F078] text-[#173D30]'
                : 'border-[#252820]/20 bg-white text-[#252820]/75'
            }`}
          >
            Delivery Options Only
          </button>
          <button
            type="button"
            onClick={() => setUrgentOnly((v) => !v)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
              urgentOnly
                ? 'border-[#173D30] bg-[#D9F078] text-[#173D30]'
                : 'border-[#252820]/20 bg-white text-[#252820]/75'
            }`}
          >
            Urgent Deadline (&lt; 6 hours)
          </button>
        </div>
      </div>

      {!loading && matched.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching food donations available"
          description="Try broadening your location, food type, quantity, or availability filters."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {matched.map((item) => (
            <DonationCard
              key={item.donation.donationId}
              donation={item.donation}
              detailHref={`/ngo/food/${item.donation.donationId}`}
              matchInfo={{ score: item.score, reasons: item.reasons }}
              existingRequestStatus={activeRequestByDonation.get(item.donation.donationId)}
            />
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
