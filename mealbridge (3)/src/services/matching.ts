import type { Donation, FoodCategory, UserProfile } from '../types';

export interface MatchingCriteria {
  preferredCategory?: FoodCategory | 'All';
  requiredServings?: number;
  needsDelivery?: boolean;
  cityQuery?: string;
}

export interface MatchedDonation {
  donation: Donation;
  score: number;
  reasons: string[];
  hoursUntilDeadline: number;
}

/**
 * Transparent rule-based matching algorithm (no fabricated AI claims).
 * Evaluates geographic area match, servings capacity, urgency, category, and delivery availability.
 */
export function matchDonationsForNgo(
  donations: Donation[],
  user: UserProfile | null,
  criteria: MatchingCriteria
): MatchedDonation[] {
  const now = Date.now();
  const ngoCity = (criteria.cityQuery || user?.city || user?.serviceArea || '').trim().toLowerCase();

  return donations
    .map((donation) => {
      let score = 0;
      const reasons: string[] = [];

      // 1. Area / Proximity match (up to 30 pts)
      const donCity = `${donation.pickupCity} ${donation.pickupLocation}`.toLowerCase();
      if (ngoCity && donCity.includes(ngoCity)) {
        score += 30;
        reasons.push(`Same area (${donation.pickupCity || 'Nearby'})`);
      }

      // 2. Urgency / Collection deadline (up to 25 pts)
      const hoursLeft = Math.max(
        0,
        (new Date(donation.collectionDeadline).getTime() - now) / (1000 * 60 * 60)
      );
      if (hoursLeft <= 4) {
        score += 25;
        reasons.push('Urgent pickup window (<4h)');
      } else if (hoursLeft <= 12) {
        score += 18;
        reasons.push('Same-day collection');
      } else {
        score += 10;
      }

      // 3. Servings / Capacity fit (up to 20 pts)
      const reqServings = criteria.requiredServings || 0;
      if (reqServings > 0) {
        const availableRatio = donation.availableQuantity / Math.max(1, donation.quantity);
        const estimatedAvailableServings = Math.round(donation.servings * availableRatio);
        if (estimatedAvailableServings >= reqServings) {
          score += 20;
          reasons.push(`Meets ${reqServings}+ servings need`);
        } else if (estimatedAvailableServings >= reqServings * 0.5) {
          score += 10;
          reasons.push('Partial servings match');
        }
      } else {
        score += 15;
      }

      // 4. Category match (up to 15 pts)
      if (
        criteria.preferredCategory &&
        criteria.preferredCategory !== 'All' &&
        donation.category === criteria.preferredCategory
      ) {
        score += 15;
        reasons.push(`${donation.category} match`);
      } else {
        score += 5;
      }

      // 5. Delivery compatibility (up to 10 pts)
      const hasDelivery =
        donation.deliveryOptions.includes('donor_delivery') ||
        donation.deliveryOptions.includes('volunteer_delivery');
      if (criteria.needsDelivery && hasDelivery) {
        score += 10;
        reasons.push('Delivery available');
      } else if (!criteria.needsDelivery) {
        score += 10;
      }

      return {
        donation,
        score: Math.min(100, score),
        reasons,
        hoursUntilDeadline: hoursLeft,
      };
    })
    .sort((a, b) => b.score - a.score);
}
