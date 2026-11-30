import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="bg-[#173D30] text-[#F5EEDB] border-t border-[#F5EEDB]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-[#F5EEDB]/15">
          <div className="md:col-span-5">
            <Link to="/" className="font-serif text-2xl font-bold tracking-tight text-[#F5EEDB]">
              MEALBRIDGE
            </Link>
            <p className="mt-3 text-sm text-[#F5EEDB]/80 max-w-sm leading-relaxed">
              Connecting Surplus. Nourishing Lives. Good food should reach people, not landfills.
            </p>
            <p className="mt-4 text-xs text-[#B9C8AE] leading-relaxed max-w-md">
              Food donors are responsible for providing accurate food information and following
              applicable food safety and hygiene requirements. MEALBRIDGE coordinates food sharing
              and does not certify food as safe.
            </p>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-xs font-semibold tracking-wide text-[#D9F078] mb-3">Platform</h4>
            <ul className="space-y-2.5 text-sm text-[#F5EEDB]/85">
              <li>
                <Link to="/about" className="hover:text-[#D9F078] transition-colors">
                  About MEALBRIDGE
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="hover:text-[#D9F078] transition-colors">
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[#D9F078] transition-colors">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h4 className="text-xs font-semibold tracking-wide text-[#D9F078] mb-3">
              Participation
            </h4>
            <ul className="space-y-2.5 text-sm text-[#F5EEDB]/85">
              <li>
                <Link to="/register?role=donor" className="hover:text-[#D9F078] transition-colors">
                  Register as Food Donor
                </Link>
              </li>
              <li>
                <Link to="/register?role=ngo" className="hover:text-[#D9F078] transition-colors">
                  Register as NGO / Receiver
                </Link>
              </li>
              <li>
                <Link
                  to="/register?role=volunteer"
                  className="hover:text-[#D9F078] transition-colors"
                >
                  Join as Volunteer Partner
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-xs font-semibold tracking-wide text-[#D9F078] mb-3">Access</h4>
            <ul className="space-y-2.5 text-sm text-[#F5EEDB]/85">
              <li>
                <Link to="/login" className="hover:text-[#D9F078] transition-colors">
                  Member Sign In
                </Link>
              </li>
              <li>
                <Link to="/forgot-password" className="hover:text-[#D9F078] transition-colors">
                  Reset Password
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="hover:text-[#D9F078] transition-colors">
                  Administrator Portal
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#F5EEDB]/70">
          <p>&copy; {new Date().getFullYear()} MEALBRIDGE. Built for zero-waste food recovery.</p>
          <p>In-app notifications active · Real-time Firestore-grade transactional flow</p>
        </div>
      </div>
    </footer>
  );
}
