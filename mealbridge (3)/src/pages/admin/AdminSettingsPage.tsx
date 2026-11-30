import React, { useEffect, useState } from 'react';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import { useAdminOverview } from './useAdminOverview';

export function AdminSettingsPage() {
  const { data, loading, error, reload } = useAdminOverview();
  const { showToast } = useToast();

  const [requireDonorVerification, setRequireDonorVerification] = useState(true);
  const [requireNgoVerification, setRequireNgoVerification] = useState(true);
  const [requireVolunteerVerification, setRequireVolunteerVerification] = useState(true);
  const [otpExpiryMinutes, setOtpExpiryMinutes] = useState(240);
  const [feedbackEditWindowHours, setFeedbackEditWindowHours] = useState(48);
  const [foodSafetyNotice, setFoodSafetyNotice] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data?.settings) {
      setRequireDonorVerification(data.settings.requireDonorVerification);
      setRequireNgoVerification(data.settings.requireNgoVerification);
      setRequireVolunteerVerification(data.settings.requireVolunteerVerification);
      setOtpExpiryMinutes(data.settings.otpExpiryMinutes);
      setFeedbackEditWindowHours(data.settings.feedbackEditWindowHours);
      setFoodSafetyNotice(data.settings.foodSafetyNotice);
    }
  }, [data]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateAdminSettings({
        requireDonorVerification,
        requireNgoVerification,
        requireVolunteerVerification,
        otpExpiryMinutes: Number(otpExpiryMinutes),
        feedbackEditWindowHours: Number(feedbackEditWindowHours),
        foodSafetyNotice: foodSafetyNotice.trim(),
      });
      showToast({ type: 'success', title: 'Platform settings saved' });
      await reload();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Could not save settings',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell title="Platform Settings" subtitle="Safety Policies & OTP Controls">
      {error && (
        <div className="mb-6 p-4 rounded-xl border border-[#B91C1C]/30 bg-[#FEF2F2] text-xs text-[#991B1B]">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="max-w-3xl border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6 sm:p-8 space-y-6"
      >
        <div>
          <h2 className="font-serif text-xl font-semibold text-[#173D30]">
            Verification Requirements
          </h2>
          <p className="text-xs text-[#252820]/70 mt-1">
            Control mandatory administrator verification before users can publish donations, claim
            food, or accept deliveries.
          </p>

          <div className="mt-4 space-y-3">
            <label className="flex items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={requireDonorVerification}
                onChange={(e) => setRequireDonorVerification(e.target.checked)}
                className="w-4 h-4 accent-[#173D30]"
              />
              <span>Require Donor verification before publishing food listings</span>
            </label>
            <label className="flex items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={requireNgoVerification}
                onChange={(e) => setRequireNgoVerification(e.target.checked)}
                className="w-4 h-4 accent-[#173D30]"
              />
              <span>Require NGO / Receiver verification before requesting food</span>
            </label>
            <label className="flex items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={requireVolunteerVerification}
                onChange={(e) => setRequireVolunteerVerification(e.target.checked)}
                className="w-4 h-4 accent-[#173D30]"
              />
              <span>Require Volunteer verification before accepting delivery tasks</span>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#252820]/10">
          <div>
            <label className="block text-sm font-medium mb-1">OTP Expiry Window (minutes)</label>
            <input
              type="number"
              min={15}
              max={1440}
              value={otpExpiryMinutes}
              onChange={(e) => setOtpExpiryMinutes(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#252820]/20 rounded-lg tabular-nums"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">
              Feedback Edit Window (hours)
            </label>
            <input
              type="number"
              min={1}
              max={168}
              value={feedbackEditWindowHours}
              onChange={(e) => setFeedbackEditWindowHours(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#252820]/20 rounded-lg tabular-nums"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-[#252820]/10">
          <label className="block text-sm font-medium mb-1">
            Platform Food Safety Responsibility Notice
          </label>
          <textarea
            rows={4}
            required
            value={foodSafetyNotice}
            onChange={(e) => setFoodSafetyNotice(e.target.value)}
            className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg leading-relaxed"
          />
        </div>

        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-[#252820]/60">
            {data?.settings?.updatedAt
              ? `Last updated ${new Date(data.settings.updatedAt).toLocaleString()}`
              : 'Default policy active'}
          </p>
          <button
            type="submit"
            disabled={saving || loading}
            className="px-6 py-2.5 rounded-lg bg-[#173D30] text-[#F5EEDB] text-sm font-semibold hover:bg-[#173D30]/90 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </DashboardShell>
  );
}
