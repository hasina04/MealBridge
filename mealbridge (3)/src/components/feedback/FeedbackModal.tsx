import { X } from 'lucide-react';
import React, { useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { FeedbackCategory, FeedbackItem } from '../../types';
import { ImageUploadField } from '../common/ImageUploadField';
import { StarRating } from '../common/StarRating';

interface FeedbackModalProps {
  open: boolean;
  requestId: string;
  titleLabel: string;
  existingFeedback?: FeedbackItem | null;
  onClose: () => void;
  onSuccess: () => void;
}

const CATEGORIES: FeedbackCategory[] = [
  'General',
  'Food Quality',
  'Delivery',
  'User Experience',
  'Technical Issue',
  'Suggestion',
  'Complaint',
];

export function FeedbackModal({
  open,
  requestId,
  titleLabel,
  existingFeedback,
  onClose,
  onSuccess,
}: FeedbackModalProps) {
  const { showToast } = useToast();
  const [overallRating, setOverallRating] = useState(existingFeedback?.overallRating || 5);
  const [foodQualityRating, setFoodQualityRating] = useState(
    existingFeedback?.foodQualityRating || 5
  );
  const [communicationRating, setCommunicationRating] = useState(
    existingFeedback?.communicationRating || 5
  );
  const [deliveryRating, setDeliveryRating] = useState(existingFeedback?.deliveryRating || 5);
  const [platformRating, setPlatformRating] = useState(existingFeedback?.platformRating || 5);
  const [category, setCategory] = useState<FeedbackCategory>(existingFeedback?.category || 'General');
  const [comment, setComment] = useState(existingFeedback?.comment || '');
  const [imageUrl, setImageUrl] = useState(existingFeedback?.imageUrl || '');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (comment.trim().length < 5) {
      showToast({
        type: 'error',
        title: 'Comment too short',
        message: 'Please share at least a brief sentence about your experience.',
      });
      return;
    }

    setSubmitting(true);
    try {
      if (existingFeedback) {
        await api.updateFeedback(existingFeedback.feedbackId, {
          overallRating,
          foodQualityRating,
          communicationRating,
          deliveryRating,
          platformRating,
          category,
          comment,
        });
        showToast({ type: 'success', title: 'Feedback updated' });
      } else {
        await api.submitFeedback({
          requestId,
          overallRating,
          foodQualityRating,
          communicationRating,
          deliveryRating,
          platformRating,
          category,
          comment,
          imageUrl: imageUrl || undefined,
        });
        showToast({
          type: 'success',
          title: 'Feedback submitted',
          message: 'Thank you for helping strengthen the MEALBRIDGE community.',
        });
      }
      onSuccess();
      onClose();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Unable to save feedback',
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#252820]/50 p-4 overflow-y-auto"
    >
      <div className="bg-[#FAF6EA] border border-[#252820]/15 rounded-2xl max-w-lg w-full p-6 shadow-xl my-8">
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#252820]/10">
          <div>
            <h3 className="font-serif text-xl font-semibold text-[#173D30]">
              {existingFeedback ? 'Edit Transaction Feedback' : 'Rate Your Experience'}
            </h3>
            <p className="text-xs text-[#252820]/70 mt-1">{titleLabel}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close feedback modal"
            className="text-[#252820]/50 hover:text-[#252820]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white p-4 rounded-xl border border-[#252820]/10">
            <div>
              <span className="block text-xs font-medium text-[#252820]/80 mb-1">
                Overall Experience
              </span>
              <StarRating value={overallRating} onChange={setOverallRating} />
            </div>
            <div>
              <span className="block text-xs font-medium text-[#252820]/80 mb-1">
                Food Condition / Handling
              </span>
              <StarRating value={foodQualityRating} onChange={setFoodQualityRating} />
            </div>
            <div>
              <span className="block text-xs font-medium text-[#252820]/80 mb-1">
                Communication
              </span>
              <StarRating value={communicationRating} onChange={setCommunicationRating} />
            </div>
            <div>
              <span className="block text-xs font-medium text-[#252820]/80 mb-1">
                Pickup / Delivery
              </span>
              <StarRating value={deliveryRating} onChange={setDeliveryRating} />
            </div>
            <div className="sm:col-span-2">
              <span className="block text-xs font-medium text-[#252820]/80 mb-1">
                Platform Usability
              </span>
              <StarRating value={platformRating} onChange={setPlatformRating} />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#252820] mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as FeedbackCategory)}
              className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg focus:outline-none focus:border-[#173D30]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#252820] mb-1">
              Written Feedback
            </label>
            <textarea
              rows={4}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share honest feedback about food quality, coordination, or any issues..."
              className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg focus:outline-none focus:border-[#173D30]"
            />
          </div>

          {!existingFeedback && (
            <ImageUploadField
              label="Optional Photo Attachment"
              folder="feedback"
              value={imageUrl}
              onChange={setImageUrl}
              helperText="JPG, PNG, or WEBP up to 5MB"
              onError={(msg) => showToast({ type: 'error', title: 'Upload error', message: msg })}
            />
          )}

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
              className="px-5 py-2 text-sm font-semibold bg-[#173D30] text-[#F5EEDB] rounded-lg hover:bg-[#173D30]/90 disabled:opacity-50"
            >
              {submitting ? 'Saving...' : existingFeedback ? 'Update Feedback' : 'Submit Feedback'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
