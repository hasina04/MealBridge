import { Link } from 'react-router-dom';
import { Footer } from '../../components/layout/Footer';
import { PublicNavbar } from '../../components/layout/PublicNavbar';

const STEPS = [
  {
    num: '01',
    title: 'Registration & Administrator Verification',
    detail:
      'Food businesses (Donors), charitable kitchens (NGOs), and transport Volunteers register with role-specific details. Administrators review and verify accounts before live operations begin.',
  },
  {
    num: '02',
    title: 'Surplus Food Listing with Safety Disclosures',
    detail:
      'Verified Donors create listings specifying food category, quantity, servings, preparation time, storage conditions, allergens, pickup address, safe collection deadline, and allowed fulfilment methods.',
  },
  {
    num: '03',
    title: 'Rule-Based Matching & NGO Request',
    detail:
      'Verified NGOs browse active listings filtered by area, food category, servings needed, urgency, and delivery options. NGOs request full or partial quantities up to the remaining available amount.',
  },
  {
    num: '04',
    title: 'Donor Approval & Atomic Quantity Allocation',
    detail:
      'Donors accept or decline incoming requests. Approved allocations atomically deduct from available quantity, keeping remaining portions open if partial allocation is approved.',
  },
  {
    num: '05',
    title: 'Three Fulfilment Pathways',
    detail:
      'Self-Pickup (NGO collects directly), Donor Delivery (donor transports to NGO), or Volunteer Delivery (a verified available volunteer accepts the task and verifies pickup & drop-off via two secure 6-digit OTPs).',
  },
  {
    num: '06',
    title: 'Completion, Real Impact & Community Feedback',
    detail:
      'Once receipt is confirmed, the transaction records real impact metrics and sends in-app notifications inviting participants to submit 5-dimension transaction feedback.',
  },
];

export function HowItWorksPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F5EEDB] text-[#252820]">
      <PublicNavbar />
      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-8 py-14">
        <p className="text-xs font-semibold tracking-wider uppercase text-[#E98A51] mb-2">
          Operational Workflow
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-[#173D30]">
          How MEALBRIDGE coordinates every meal.
        </h1>

        <div className="mt-10 space-y-5">
          {STEPS.map((s) => (
            <div
              key={s.num}
              className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row gap-5"
            >
              <span className="font-serif text-3xl font-bold text-[#173D30] shrink-0 tabular-nums">
                {s.num}.
              </span>
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#173D30]">{s.title}</h2>
                <p className="mt-2 text-sm text-[#252820]/80 leading-relaxed">{s.detail}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10">
          <Link
            to="/register"
            className="inline-flex px-6 py-3 rounded-lg bg-[#173D30] text-[#F5EEDB] text-sm font-semibold"
          >
            Create an Account
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
