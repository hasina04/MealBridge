import { Flag, X } from 'lucide-react';
import React, { useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';

interface ReportListingModalProps {
  open: boolean;
  donationId: string;
  foodName: string;
  onClose: () => void;
}

const REPORT_REASONS = [
  'Suspected food spoilage or hygiene concern',
  'Expired or misleading preparation/deadline info',
  'Missing allergen disclosure',
  'Unresponsive donor or invalid pickup location',
  'Other safety concern',
];

export function ReportListingModal({
  open,
  donationId,
  foodName,
  onClose,
}: ReportListingModalProps) {
  const { showToast } = useToast();
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (details.trim().length < 5) {
      showToast({
        type: 'error',
        title: 'Details required',
        message: 'Please describe the safety or accuracy concern.',
      });
      return;
    }
    setSubmitting(true);
    try {
      await api.reportListing({ donationId, reason, details });
      showToast({
        type: 'success',
        title: 'Report submitted',
        message: 'Administrators have been notified to review this listing.',
      });
      setDetails('');
      onClose();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Could not submit report',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#252820]/50 p-4"
    >
      <div className="bg-[#FAF6EA] border border-[#252820]/15 rounded-2xl max-w-md w-full p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 text-[#B91C1C]">
            <Flag className="w-5 h-5" />
            <h3 className="font-serif text-xl font-semibold text-[#173D30]">
              Report Food Listing
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report modal"
            className="text-[#252820]/50 hover:text-[#252820]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-[#252820]/70 mt-2">
          Reporting: <strong className="text-[#252820]">{foodName}</strong>
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#252820] mb-1">Reason</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg focus:outline-none focus:border-[#173D30]"
            >
              {REPORT_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#252820] mb-1">
              Details &amp; Observations
            </label>
            <textarea
              rows={4}
              required
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Provide specific details to help administrators inspect this listing..."
              className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg focus:outline-none focus:border-[#173D30]"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#252820] border border-[#252820]/20 rounded-lg hover:bg-[#252820]/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-semibold bg-[#B91C1C] text-white rounded-lg hover:bg-[#991B1B] disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
