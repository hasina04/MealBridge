import { Link } from 'react-router-dom';
import { FoodSafetyNotice } from '../../components/common/FoodSafetyNotice';
import { Footer } from '../../components/layout/Footer';
import { PublicNavbar } from '../../components/layout/PublicNavbar';

export function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F5EEDB] text-[#252820]">
      <PublicNavbar />
      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-8 py-14 space-y-12">
        <div>
          <p className="text-xs font-semibold tracking-wider uppercase text-[#E98A51] mb-2">
            About MEALBRIDGE
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-bold text-[#173D30] leading-tight">
            Good food should reach people, not landfills.
          </h1>
          <p className="mt-5 text-base text-[#252820]/80 leading-relaxed max-w-3xl">
            MEALBRIDGE was built to solve a practical local coordination gap: commercial kitchens,
            bakeries, hotels, and campuses frequently have wholesome surplus food at the close of
            service, while nearby NGOs, orphanages, and community kitchens lack a reliable,
            safety-conscious channel to claim and transport it in time.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              title: 'Zero Fabricated Metrics',
              body: 'Every impact metric and community review on MEALBRIDGE comes exclusively from verified, completed database transactions.',
            },
            {
              title: 'Verified Organizations',
              body: 'Donors, NGOs, and delivery volunteers pass administrator verification before listing, claiming, or transporting surplus meals.',
            },
            {
              title: 'Accountable Handoffs',
              body: 'Dual time-limited OTP confirmations protect both donors and receiving kitchens during volunteer-assisted deliveries.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6"
            >
              <h2 className="font-serif text-xl font-semibold text-[#173D30]">{item.title}</h2>
              <p className="mt-2.5 text-sm text-[#252820]/75 leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>

        <FoodSafetyNotice />

        <div className="flex flex-wrap gap-4">
          <Link
            to="/register?role=donor"
            className="px-5 py-3 rounded-lg bg-[#173D30] text-[#F5EEDB] text-sm font-semibold"
          >
            Join as a Food Donor
          </Link>
          <Link
            to="/register?role=ngo"
            className="px-5 py-3 rounded-lg bg-[#D9F078] text-[#173D30] text-sm font-semibold"
          >
            Join as an NGO / Receiver
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
