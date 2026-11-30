import React, { useState } from 'react';
import { Footer } from '../../components/layout/Footer';
import { PublicNavbar } from '../../components/layout/PublicNavbar';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';

export function ContactPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    name: '',
    email: '',
    organization: '',
    subject: '',
    message: '',
  });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await api.submitContact(form);
      setSent(true);
      setForm({ name: '', email: '', organization: '', subject: '', message: '' });
      showToast({ type: 'success', title: 'Inquiry submitted' });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Submission failed',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5EEDB] text-[#252820]">
      <PublicNavbar />
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-8 py-14">
        <p className="text-xs font-semibold tracking-wider uppercase text-[#E98A51] mb-2">
          Contact Us
        </p>
        <h1 className="font-serif text-4xl font-bold text-[#173D30]">Get in touch with our team</h1>
        <p className="mt-3 text-sm text-[#252820]/75 leading-relaxed">
          Have questions about donor verification, NGO onboarding, or reporting an issue? Submit a
          message below and an administrator will review it in the platform console.
        </p>

        {sent ? (
          <div className="mt-8 border border-[#173D30]/30 bg-[#FAF6EA] rounded-2xl p-8">
            <h2 className="font-serif text-2xl font-semibold text-[#173D30]">Message Received</h2>
            <p className="mt-2 text-sm text-[#252820]/80">
              Your inquiry has been logged in our system and routed to platform administrators.
            </p>
            <button
              type="button"
              onClick={() => setSent(false)}
              className="mt-5 px-4 py-2 text-sm font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB]"
            >
              Send Another Message
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="mt-8 border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6 sm:p-8 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Organization (Optional)</label>
              <input
                type="text"
                value={form.organization}
                onChange={(e) => setForm({ ...form, organization: e.target.value })}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Subject</label>
              <input
                type="text"
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Message</label>
              <textarea
                rows={5}
                required
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
              />
            </div>
            <button
              type="submit"
              disabled={sending}
              className="px-6 py-3 text-sm font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB] disabled:opacity-50"
            >
              {sending ? 'Submitting...' : 'Submit Inquiry'}
            </button>
          </form>
        )}
      </main>
      <Footer />
    </div>
  );
}
