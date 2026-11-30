export type UserRole = 'donor' | 'ngo' | 'volunteer' | 'admin';
export type VerificationStatus = 'pending' | 'verified' | 'rejected';

export type FoodCategory =
  | 'Cooked meals'
  | 'Rice and grains'
  | 'Bakery items'
  | 'Fruits'
  | 'Vegetables'
  | 'Packaged food'
  | 'Other';

export type FoodType = 'Vegetarian' | 'Vegan' | 'Non-Vegetarian' | 'Mixed';
export type FulfilmentMethod = 'donor_delivery' | 'ngo_pickup' | 'volunteer_delivery';

export type DonationStatus =
  | 'Available'
  | 'Requested'
  | 'Accepted'
  | 'Ready for Pickup'
  | 'Picked Up'
  | 'In Transit'
  | 'Delivered'
  | 'Completed'
  | 'Cancelled'
  | 'Expired';

export type RequestStatus =
  | 'Pending'
  | 'Accepted'
  | 'Rejected'
  | 'Ready for Pickup'
  | 'Picked Up'
  | 'In Transit'
  | 'Delivered'
  | 'Completed'
  | 'Cancelled';

export type DeliveryStatus =
  | 'Pending'
  | 'Accepted'
  | 'Ready for Pickup'
  | 'Picked Up'
  | 'In Transit'
  | 'Delivered'
  | 'Completed'
  | 'Cancelled';

export type FeedbackCategory =
  | 'General'
  | 'Food Quality'
  | 'Delivery'
  | 'User Experience'
  | 'Technical Issue'
  | 'Suggestion'
  | 'Complaint';

export type ResolutionStatus = 'Open' | 'In Review' | 'Resolved';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  organizationName: string;
  organizationType: string;
  address: string;
  city: string;
  serviceArea: string;
  verificationDetails: string;
  verificationDocumentUrl?: string;
  ngoRegistrationNumber?: string;
  beneficiaryCount?: number;
  verificationStatus: VerificationStatus;
  verificationNote?: string;
  isAvailable: boolean;
  isSuspended: boolean;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Donation {
  donationId: string;
  donorId: string;
  donorName: string;
  donorOrganization: string;
  foodName: string;
  category: FoodCategory;
  description: string;
  imageUrl?: string;
  quantity: number;
  quantityUnit: string;
  availableQuantity: number;
  servings: number;
  preparationTime: string;
  foodType: FoodType;
  storageConditions: string;
  allergens: string;
  pickupLocation: string;
  pickupCity: string;
  availablePickupTime: string;
  collectionDeadline: string;
  deliveryOptions: FulfilmentMethod[];
  instructions: string;
  status: DonationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface DeliverySummary {
  deliveryId: string;
  requestId: string;
  donationId: string;
  donorId: string;
  receiverId: string;
  volunteerId: string | null;
  volunteerName: string | null;
  foodName: string;
  quantity: number;
  quantityUnit: string;
  servings: number;
  pickupLocation: string;
  pickupCity: string;
  destination: string;
  destinationCity: string;
  collectionDeadline: string;
  pickupStatus: DeliveryStatus;
  deliveryStatus: DeliveryStatus;
  pickupConfirmedAt?: string;
  deliveredAt?: string;
  donorOrganization?: string;
  receiverOrganization?: string;
  donorPhone?: string;
  receiverPhone?: string;
  hasPickupOtpPending?: boolean;
  hasDeliveryOtpPending?: boolean;
  hasFeedbackFromMe?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FoodRequest {
  requestId: string;
  donationId: string;
  donorId: string;
  receiverId: string;
  receiverName: string;
  receiverOrganization: string;
  requestedQuantity: number;
  allocatedQuantity: number;
  requestedServings: number;
  fulfilmentMethod: FulfilmentMethod;
  donorConfirmedMethod: boolean;
  receiverConfirmedMethod: boolean;
  notes: string;
  status: RequestStatus;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
  donation?: Donation | null;
  delivery?: {
    deliveryId: string;
    volunteerId: string | null;
    volunteerName: string | null;
    pickupStatus: DeliveryStatus;
    deliveryStatus: DeliveryStatus;
    pickupConfirmedAt?: string;
    deliveredAt?: string;
  } | null;
  pickupOtpForDonor?: string | null;
  deliveryOtpForReceiver?: string | null;
  hasFeedbackFromMe?: boolean;
  donorContact?: { name: string; organization: string; phone: string } | null;
  receiverContact?: {
    name: string;
    organization: string;
    phone: string;
    address: string;
    city: string;
  } | null;
}

export interface FeedbackItem {
  feedbackId: string;
  userId: string;
  userName: string;
  userOrganization: string;
  userRole: UserRole;
  donationId: string;
  requestId: string;
  deliveryId?: string;
  overallRating: number;
  foodQualityRating: number;
  communicationRating: number;
  deliveryRating: number;
  platformRating: number;
  category: FeedbackCategory;
  comment: string;
  imageUrl?: string;
  verifiedTransaction: boolean;
  editableUntil: string;
  adminResponse?: string;
  resolutionStatus: ResolutionStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  notificationId: string;
  userId: string;
  title: string;
  message: string;
  type: 'donation' | 'request' | 'delivery' | 'verification' | 'feedback' | 'report' | 'system';
  relatedRecordId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface ImpactMetrics {
  hasImpactRecords: boolean;
  hasCommunityUsers: boolean;
  totalCompletedTransactions: number;
  totalDonationsCompleted: number;
  totalDeliveriesCompleted: number;
  totalQuantityDistributed: number;
  totalServingsDistributed: number;
  verifiedDonors: number;
  verifiedNgos: number;
  verifiedVolunteers: number;
  activeListingsCount: number;
  foodSafetyNotice: string;
}

export interface CommunitySummary {
  totalReviews: number;
  averageRating: number;
  distribution: Record<number, number>;
  reviews: Array<Omit<FeedbackItem, 'userId' | 'donationId' | 'requestId' | 'editableUntil' | 'updatedAt'>>;
}

export interface ListingReport {
  reportId: string;
  donationId: string;
  foodName: string;
  reporterId: string;
  reporterName: string;
  reason: string;
  details: string;
  status: 'Open' | 'Reviewed' | 'Action Taken' | 'Dismissed';
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContactMessage {
  messageId: string;
  name: string;
  email: string;
  organization: string;
  subject: string;
  message: string;
  status: 'New' | 'Reviewed' | 'Responded';
  adminNote?: string;
  createdAt: string;
}

export interface AdminLog {
  logId: string;
  adminId: string;
  adminEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt: string;
}

export interface PlatformSettings {
  requireDonorVerification: boolean;
  requireNgoVerification: boolean;
  requireVolunteerVerification: boolean;
  otpExpiryMinutes: number;
  feedbackEditWindowHours: number;
  foodSafetyNotice: string;
  updatedAt: string;
}
