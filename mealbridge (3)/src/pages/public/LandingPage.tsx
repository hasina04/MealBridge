import {
  ArrowRight,
  ChevronDown,
  Clock,
  HeartHandshake,
  PackageCheck,
  ShieldCheck,
  Truck,
  Utensils,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FoodSafetyNotice } from '../../components/common/FoodSafetyNotice';
import { StarRating } from '../../components/common/StarRating';
import { Footer } from '../../components/layout/Footer';
import { PublicNavbar } from '../../components/layout/PublicNavbar';
import { useAuth } from '../../context/AuthContext';
import { useRealtime } from '../../context/RealtimeContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { CommunitySummary, ImpactMetrics } from '../../types';

const HERO_IMG = '/src/assets/images/hero_mealbridge_table_1795035172794.jpg';
const DONOR_IMG = '/src/assets/images/donor_bakery_surplus_1795035173162.jpg';
const NGO_IMG = '/src/assets/images/ngo_community_kitchen_1795035175549.jpg';
const VOLUNTEER_IMG = '/src/assets/images/volunteer_food_delivery_1795035174097.jpg';

const FAQS = [
  {
    q: 'Who can donate surplus food on MEALBRIDGE?',
    a: 'Restaurants, hotels, bakeries, event caterers, college canteens, and verified food businesses can register as donors. Once verified by a platform administrator, donors can list edible surplus with full preparation and storage details.',
  },
  {
    q: 'How are NGOs and receivers verified?',
    a: 'Every NGO, orphanage, community kitchen, and charitable distributor submits organization details and verification documents at signup. Only administrator-verified organizations can request or claim food listings.',
  },
  {
    q: 'How does the dual-OTP handoff work for volunteer deliveries?',
    a: 'When a volunteer accepts a delivery task, the system issues a private Pickup OTP to the donor and, after pickup is verified, a second Delivery OTP for the receiving NGO. Neither code is exposed publicly, ensuring accountable handoffs.',
  },
  {
    q: 'Does MEALBRIDGE certify food safety?',
    a: 'No. Donors are responsible for providing accurate preparation times, storage conditions, allergens, and safe collection deadlines. Expired listings are automatically locked from requests, and users can report safety concerns immediately.',
  },
  {
    q: 'Are platform impact numbers and reviews real?',
    a: 'Yes. Every statistic and review on MEALBRIDGE is calculated strictly from completed database transactions and verified participant submissions—never fabricated or seeded.',
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const { lastEventTick } = useRealtime();
  const { showToast } = useToast();

  const [impact, setImpact] = useState<ImpactMetrics | null>(null);
  const [community, setCommunity] = useState<CommunitySummary | null>(null);
  const [loadError, setLoadError] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    organization: '',
    subject: '',
    message: '',
  });
  const [sendingContact, setSendingContact] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadError('');
    Promise.all([api.getPublicImpact(), api.getPublicCommunity()])
      .then(([imp, comm]) => {
        if (!active) return;
        setImpact(imp);
        setCommunity(comm);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : 'Unable to connect to MEALBRIDGE database right now.'
        );
      });
    return () => {
      active = false;
    };
  }, [lastEventTick]);

  const donateCtaHref =
    user?.role === 'donor' ? '/donor/create' : '/register?role=donor';
  const findFoodCtaHref =
    user?.role === 'ngo' ? '/ngo/browse' : '/register?role=ngo';

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingContact(true);
    try {
      await api.submitContact(contactForm);
      showToast({
        type: 'success',
        title: 'Message received',
        message: 'Thank you for reaching out. Our team has received your inquiry.',
      });
      setContactForm({ name: '', email: '', organization: '', subject: '', message: '' });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Could not send message',
        message: err instanceof Error ? err.message : 'Please check your fields and try again.',
      });
    } finally {
      setSendingContact(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5EEDB] text-[#252820]">
      <PublicNavbar />

      {loadError && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-8 pt-4">
          <div className="p-3.5 rounded-xl border border-[#B91C1C]/30 bg-[#FEF2F2] text-xs font-medium text-[#991B1B]">
            Database connection error: {loadError}
          </div>
        </div>
      )}

      <main className="flex-1">
        {/* 2. HERO SECTION */}
        <section className="max-w-7xl mx-auto px-4 sm:px-8 pt-10 pb-16 lg:pt-16 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wider uppercase text-[#173D30] mb-4">
                Connecting Surplus · Nourishing Lives
              </p>
              <h1
                className="font-serif font-bold text-[#173D30] leading-[1.03] tracking-tight max-w-xl"
                style={{ fontSize: 'clamp(2.5rem, 4.6vw, 4.25rem)', textWrap: 'balance' }}
              >
                A LITTLE EXTRA. A LOT OF GOOD.
              </h1>
              <p className="mt-6 text-base sm:text-lg text-[#252820]/80 max-w-xl leading-relaxed">
                Turn surplus food into meaningful support. MEALBRIDGE connects food donors with
                organizations that need it, making every meal count.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to={donateCtaHref}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#173D30] text-[#F5EEDB] text-sm font-semibold hover:bg-[#173D30]/90 transition-colors whitespace-nowrap"
                >
                  <span>Donate Food</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to={findFoodCtaHref}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#D9F078] text-[#173D30] text-sm font-semibold hover:bg-[#D9F078]/85 transition-colors whitespace-nowrap"
                >
                  <span>Find Food</span>
                </Link>
              </div>

              <p className="mt-8 pt-6 border-t border-[#252820]/10 text-xs text-[#252820]/70 max-w-md">
                Good food should reach people, not landfills. Verified organizations, transparent
                expiry windows, and OTP-confirmed handoffs.
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[320px] lg:min-h-[460px] rounded-2xl overflow-hidden border border-[#252820]/12 bg-[#173D30]/10 relative">
                <img
                  src={HERO_IMG}
                  alt="Fresh surplus loaves, seasonal produce, and prepared meal trays ready for community redistribution"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 3. ABOUT MEALBRIDGE */}
        <section className="bg-[#173D30] text-[#F5EEDB] py-16 lg:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold tracking-wider uppercase text-[#D9F078] mb-3">
                About MEALBRIDGE
              </p>
              <h2
                className="font-serif text-3xl sm:text-4xl font-semibold leading-tight"
                style={{ textWrap: 'balance' }}
              >
                Bridging kitchens with surplus and communities in need.
              </h2>
            </div>
            <div className="lg:col-span-7 space-y-5 text-base text-[#F5EEDB]/85 leading-relaxed">
              <p>
                Every day, edible food prepared by restaurants, hotels, bakeries, college canteens,
                and event caterers goes unused while nearby orphanages, community kitchens, and
                charitable organizations work tirelessly to stretch meal budgets.
              </p>
              <p>
                MEALBRIDGE provides a structured, accountable coordination layer: donors publish
                real surplus with preparation times, storage guidelines, allergen disclosures, and
                collection deadlines. Verified NGOs claim what matches their capacity, and
                volunteers step in with dual-OTP verified transport when delivery support is needed.
              </p>
              <div className="pt-2">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#D9F078] hover:underline underline-offset-4"
                >
                  <span>Read our mission and safety principles</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 4. HOW IT WORKS */}
        <section className="max-w-7xl mx-auto px-4 sm:px-8 py-16 lg:py-24">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold tracking-wider uppercase text-[#E98A51] mb-2">
              How It Works
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#173D30]">
              Four clear steps from surplus to served.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                num: '01.',
                title: 'List Edible Surplus',
                desc: 'Verified donors post food type, servings, storage conditions, allergens, pickup address, and safe collection deadline.',
                icon: Utensils,
              },
              {
                num: '02.',
                title: 'Smart NGO Matching',
                desc: 'Verified NGOs filter by area, servings, category, and urgency to request full or partial quantities.',
                icon: HeartHandshake,
              },
              {
                num: '03.',
                title: 'Coordinated Fulfilment',
                desc: 'Donor approves the request and confirms NGO self-pickup, donor delivery, or volunteer-assisted transport.',
                icon: Truck,
              },
              {
                num: '04.',
                title: 'Verified Completion',
                desc: 'Dual-OTP handoffs or NGO receipt confirmation complete the record and invite honest participant feedback.',
                icon: PackageCheck,
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <span className="font-serif text-2xl font-bold text-[#173D30]">
                        {step.num}
                      </span>
                      <Icon className="w-5 h-5 text-[#E98A51]" />
                    </div>
                    <h3 className="font-serif text-xl font-semibold text-[#173D30]">
                      {step.title}
                    </h3>
                    <p className="mt-2.5 text-sm text-[#252820]/75 leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 5. FOOD DONATION PROCESS & SAFETY */}
        <section className="bg-[#FAF6EA] border-y border-[#252820]/10 py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold tracking-wider uppercase text-[#173D30] mb-2">
                Food Donation Process
              </p>
              <h2 className="font-serif text-3xl font-semibold text-[#173D30]">
                Built around hygiene transparency and deadline control.
              </h2>
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm text-[#252820]/80">
                <div className="border border-[#252820]/10 bg-[#F5EEDB]/60 rounded-xl p-5">
                  <Clock className="w-5 h-5 text-[#173D30] mb-2" />
                  <h3 className="font-semibold text-[#173D30]">Automatic Expiry Lock</h3>
                  <p className="mt-1 leading-relaxed">
                    Every listing carries a collection deadline. Once reached, requests are
                    automatically blocked to protect receiving communities.
                  </p>
                </div>
                <div className="border border-[#252820]/10 bg-[#F5EEDB]/60 rounded-xl p-5">
                  <ShieldCheck className="w-5 h-5 text-[#173D30] mb-2" />
                  <h3 className="font-semibold text-[#173D30]">Verified Accountability</h3>
                  <p className="mt-1 leading-relaxed">
                    Quantities update atomically as requests are approved, and unsafe listings can
                    be flagged directly to administrators.
                  </p>
                </div>
              </div>
            </div>
            <div className="lg:col-span-5">
              <FoodSafetyNotice message={impact?.foodSafetyNotice} />
              <div className="mt-5">
                <Link
                  to="/how-it-works"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#173D30] hover:underline underline-offset-4"
                >
                  <span>Explore full donation &amp; OTP delivery workflow</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 6, 7, 8. BENEFITS FOR DONORS, NGOS & VOLUNTEERS */}
        <section className="max-w-7xl mx-auto px-4 sm:px-8 py-16 lg:py-24 space-y-20">
          {/* 6. Donors */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] rounded-2xl overflow-hidden border border-[#252820]/12">
                <img
                  src={DONOR_IMG}
                  alt="Artisan bakery boxes prepared for local food donation pickup"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wider uppercase text-[#E98A51] mb-2">
                For Food Donors
              </p>
              <h2 className="font-serif text-3xl font-semibold text-[#173D30]">
                Turn end-of-service surplus into measurable community support.
              </h2>
              <ul className="mt-5 space-y-3 text-sm text-[#252820]/80">
                <li>· Publish listings in under two minutes with real food photos and allergen notes.</li>
                <li>· Approve full or partial requests from verified NGOs with atomic quantity tracking.</li>
                <li>· Choose NGO self-pickup, your own delivery, or volunteer transport per listing.</li>
                <li>· Maintain an auditable history of every meal redistributed.</li>
              </ul>
              <div className="mt-7">
                <Link
                  to="/register?role=donor"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#173D30] text-[#F5EEDB] text-sm font-semibold hover:bg-[#173D30]/90 transition-colors"
                >
                  <span>Register as Donor</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* 7. NGOs */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center order-2 lg:order-1">
              <p className="text-xs font-semibold tracking-wider uppercase text-[#173D30] mb-2">
                For NGOs &amp; Community Kitchens
              </p>
              <h2 className="font-serif text-3xl font-semibold text-[#173D30]">
                Discover reliable, verified food donations near your kitchen.
              </h2>
              <ul className="mt-5 space-y-3 text-sm text-[#252820]/80">
                <li>· Transparent rule-based matching by area, category, servings capacity, and urgency.</li>
                <li>· Clear visibility into preparation time, storage temperature, and allergens.</li>
                <li>· Real-time request status updates and delivery OTP confirmation.</li>
                <li>· Request only the quantity your facility can safely store and distribute.</li>
              </ul>
              <div className="mt-7">
                <Link
                  to="/register?role=ngo"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#D9F078] text-[#173D30] text-sm font-semibold hover:bg-[#D9F078]/85 transition-colors"
                >
                  <span>Register as Receiver NGO</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
            <div className="lg:col-span-6 order-1 lg:order-2">
              <div className="h-full min-h-[280px] rounded-2xl overflow-hidden border border-[#252820]/12">
                <img
                  src={NGO_IMG}
                  alt="Community pantry coordinators organizing fresh produce and meal containers"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 8. Volunteers */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] rounded-2xl overflow-hidden border border-[#252820]/12">
                <img
                  src={VOLUNTEER_IMG}
                  alt="Volunteer loading insulated food transport crates outside a neighborhood cafe"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wider uppercase text-[#E98A51] mb-2">
                Volunteer Participation
              </p>
              <h2 className="font-serif text-3xl font-semibold text-[#173D30]">
                Bridge the last mile when donors and kitchens need transport.
              </h2>
              <p className="mt-4 text-sm text-[#252820]/80 leading-relaxed">
                Toggle your availability anytime, view real open delivery tasks in your service
                area, and complete verified handoffs using time-limited Pickup and Delivery OTPs.
              </p>
              <div className="mt-7">
                <Link
                  to="/register?role=volunteer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#173D30] text-[#173D30] text-sm font-semibold hover:bg-[#173D30] hover:text-[#F5EEDB] transition-colors"
                >
                  <span>Become a Volunteer Partner</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 9. REAL PLATFORM IMPACT SECTION */}
        <section id="impact" className="bg-[#173D30] text-[#F5EEDB] py-16 lg:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold tracking-wider uppercase text-[#D9F078] mb-2">
                Verified Platform Impact
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold">
                Real numbers from completed food recoveries.
              </h2>
            </div>

            {!impact || !impact.hasImpactRecords ? (
              <div className="border border-[#F5EEDB]/20 bg-[#F5EEDB]/5 rounded-2xl p-8 sm:p-10">
                <p className="font-serif text-2xl text-[#D9F078]">
                  No impact records yet. Start the first food donation to create an impact.
                </p>
                <p className="mt-2 text-sm text-[#F5EEDB]/80 max-w-xl">
                  MEALBRIDGE never displays estimated or fabricated statistics. Metrics appear here
                  automatically once real donations and deliveries reach Completed status.
                </p>
                {impact && impact.hasCommunityUsers && (
                  <p className="mt-4 text-xs text-[#B9C8AE] tabular-nums">
                    Active verified participants: {impact.verifiedDonors} Donors ·{' '}
                    {impact.verifiedNgos} NGOs · {impact.verifiedVolunteers} Volunteers ·{' '}
                    {impact.activeListingsCount} Live Listings
                  </p>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  {
                    label: 'Servings Distributed',
                    value: impact.totalServingsDistributed.toLocaleString(),
                    sub: 'From completed transactions',
                  },
                  {
                    label: 'Food Quantity Shared',
                    value: `${impact.totalQuantityDistributed.toLocaleString()} units`,
                    sub: `${impact.totalDonationsCompleted} donations completed`,
                  },
                  {
                    label: 'Volunteer Deliveries',
                    value: impact.totalDeliveriesCompleted.toLocaleString(),
                    sub: 'Dual-OTP verified handoffs',
                  },
                  {
                    label: 'Verified Network',
                    value: String(
                      impact.verifiedDonors + impact.verifiedNgos + impact.verifiedVolunteers
                    ),
                    sub: `${impact.verifiedDonors} Donors · ${impact.verifiedNgos} NGOs · ${impact.verifiedVolunteers} Volunteers`,
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="border border-[#F5EEDB]/15 bg-[#F5EEDB]/5 rounded-2xl p-6"
                  >
                    <p className="text-xs font-medium text-[#B9C8AE]">{stat.label}</p>
                    <p className="mt-2 font-serif text-3xl font-bold text-[#D9F078] tabular-nums">
                      {stat.value}
                    </p>
                    <p className="mt-2 text-xs text-[#F5EEDB]/75 tabular-nums">{stat.sub}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 10. COMMUNITY FEEDBACK SECTION (COMMUNITY VOICES) */}
        <section id="community" className="max-w-7xl mx-auto px-4 sm:px-8 py-16 lg:py-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs font-semibold tracking-wider uppercase text-[#E98A51] mb-2">
                Community Voices
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#173D30]">
                Verified transaction feedback from our community.
              </h2>
            </div>
            {community && community.totalReviews > 0 && (
              <div className="flex items-center gap-4 border border-[#252820]/12 bg-[#FAF6EA] px-5 py-3 rounded-xl">
                <div>
                  <span className="font-serif text-2xl font-bold text-[#173D30] tabular-nums">
                    {community.averageRating.toFixed(1)}
                  </span>
                  <span className="text-xs text-[#252820]/60"> / 5.0</span>
                </div>
                <div>
                  <StarRating value={community.averageRating} size="sm" />
                  <p className="text-xs text-[#252820]/70 mt-0.5 tabular-nums">
                    {community.totalReviews} verified review{community.totalReviews === 1 ? '' : 's'}
                  </p>
                </div>
              </div>
            )}
          </div>

          {!community || community.totalReviews === 0 ? (
            <div className="border border-[#B9C8AE] bg-[#FAF6EA] rounded-2xl p-10 text-center">
              <p className="font-serif text-2xl text-[#173D30]">
                Every experience helps us build a better food-sharing community.
              </p>
              <p className="mt-2 text-sm text-[#252820]/75 max-w-lg mx-auto">
                Reviews appear here only after real donors, NGOs, and volunteers complete a
                verified food recovery transaction.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-4 border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6 h-fit">
                <h3 className="font-serif text-lg font-semibold text-[#173D30] mb-4">
                  Rating Distribution
                </h3>
                <div className="space-y-2.5">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = community.distribution[star] || 0;
                    const pct =
                      community.totalReviews > 0
                        ? Math.round((count / community.totalReviews) * 100)
                        : 0;
                    return (
                      <div key={star} className="flex items-center gap-3 text-xs tabular-nums">
                        <span className="w-10 font-medium text-[#252820]">{star} star</span>
                        <div className="flex-1 h-2 bg-[#252820]/10 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#173D30]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-8 text-right text-[#252820]/70">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-5">
                {community.reviews.map((rev) => (
                  <article
                    key={rev.feedbackId}
                    className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <StarRating value={rev.overallRating} size="sm" />
                        <span className="text-xs text-[#252820]/60 tabular-nums">
                          {new Date(rev.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-sm text-[#252820]/85 leading-relaxed">“{rev.comment}”</p>
                      {rev.adminResponse && (
                        <div className="mt-3 pt-3 border-t border-[#252820]/10 text-xs text-[#173D30]">
                          <strong>Admin response:</strong> {rev.adminResponse}
                        </div>
                      )}
                    </div>
                    <div className="mt-4 pt-3 border-t border-[#252820]/10 text-xs text-[#252820]/65">
                      <span className="font-semibold text-[#173D30]">{rev.userOrganization}</span>
                      <span> · {rev.userRole.toUpperCase()}</span>
                      <span> · {rev.category}</span>
                      {rev.verifiedTransaction && <span> · Verified Transaction</span>}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 11. FREQUENTLY ASKED QUESTIONS */}
        <section className="bg-[#FAF6EA] border-t border-[#252820]/10 py-16 lg:py-20">
          <div className="max-w-4xl mx-auto px-4 sm:px-8">
            <p className="text-xs font-semibold tracking-wider uppercase text-[#173D30] mb-2">
              Questions &amp; Answers
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[#173D30] mb-8">
              Frequently asked questions
            </h2>

            <div className="divide-y divide-[#252820]/12 border-y border-[#252820]/12">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="py-4">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between gap-4 text-left font-medium text-[#173D30] py-1"
                    >
                      <span className="text-base">{item.q}</span>
                      <ChevronDown
                        className={`w-5 h-5 shrink-0 transition-transform duration-150 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-2.5 text-sm text-[#252820]/80 leading-relaxed pr-8">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 12. CONTACT SECTION */}
        <section id="contact" className="max-w-7xl mx-auto px-4 sm:px-8 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold tracking-wider uppercase text-[#E98A51] mb-2">
                Contact MEALBRIDGE
              </p>
              <h2 className="font-serif text-3xl font-semibold text-[#173D30]">
                Partner with us or ask our coordination team.
              </h2>
              <p className="mt-4 text-sm text-[#252820]/80 leading-relaxed">
                Questions about onboarding your restaurant group, verifying your charity kitchen,
                or organizing campus food recovery? Send a message directly to our platform team.
              </p>
            </div>

            <form
              onSubmit={handleContactSubmit}
              className="lg:col-span-7 border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6 sm:p-8 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#252820] mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={contactForm.name}
                    onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg focus:outline-none focus:border-[#173D30]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#252820] mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={contactForm.email}
                    onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg focus:outline-none focus:border-[#173D30]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#252820] mb-1">
                    Organization (Optional)
                  </label>
                  <input
                    type="text"
                    value={contactForm.organization}
                    onChange={(e) =>
                      setContactForm({ ...contactForm, organization: e.target.value })
                    }
                    className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg focus:outline-none focus:border-[#173D30]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#252820] mb-1">Subject</label>
                  <input
                    type="text"
                    required
                    value={contactForm.subject}
                    onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg focus:outline-none focus:border-[#173D30]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#252820] mb-1">Message</label>
                <textarea
                  rows={4}
                  required
                  value={contactForm.message}
                  onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg focus:outline-none focus:border-[#173D30]"
                />
              </div>

              <button
                type="submit"
                disabled={sendingContact}
                className="px-6 py-3 text-sm font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB] hover:bg-[#173D30]/90 transition-colors disabled:opacity-50"
              >
                {sendingContact ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
