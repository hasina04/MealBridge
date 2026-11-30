import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FoodSafetyNotice } from '../../components/common/FoodSafetyNotice';
import { StatusText } from '../../components/common/StatusText';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { Donation } from '../../types';

export function DonationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();
  const [donation, setDonation] = useState<Donation | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [foodName, setFoodName] = useState('');
  const [description, setDescription] = useState('');
  const [storageConditions, setStorageConditions] = useState('');
  const [allergens, setAllergens] = useState('');
  const [instructions, setInstructions] = useState('');

  useEffect(() => {
    if (!id) return;
    api
      .getDonationById(id)
      .then((res) => {
        setDonation(res.donation);
        setFoodName(res.donation.foodName);
        setDescription(res.donation.description);
        setStorageConditions(res.donation.storageConditions);
        setAllergens(res.donation.allergens);
        setInstructions(res.donation.instructions);
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const res = await api.updateDonation(id, {
        foodName,
        description,
        storageConditions,
        allergens,
        instructions,
      });
      setDonation(res.donation);
      showToast({ type: 'success', title: 'Donation listing updated' });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Could not update listing',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardShell title="Donation Details" subtitle="Loading">
        <div className="p-8 text-sm text-[#252820]/70">Loading donation details...</div>
      </DashboardShell>
    );
  }

  if (!donation) {
    return (
      <DashboardShell title="Donation Not Found">
        <div className="p-8 border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl">
          <p className="text-sm">This donation listing could not be found.</p>
          <Link to="/donor/donations" className="mt-4 inline-block text-sm font-semibold underline">
            Back to My Donations
          </Link>
        </div>
      </DashboardShell>
    );
  }

  const canEdit = ['Available', 'Requested'].includes(donation.status);

  return (
    <DashboardShell title={donation.foodName} subtitle="Donation Detail">
      <div className="max-w-3xl space-y-6">
        <div className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[#252820]/70">
              {donation.category} · {donation.foodType}
            </span>
            <StatusText status={donation.status} />
          </div>

          {donation.imageUrl && (
            <img
              src={donation.imageUrl}
              alt={donation.foodName}
              referrerPolicy="no-referrer"
              className="w-full max-h-72 object-cover rounded-xl border border-[#252820]/10"
            />
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs pt-2">
            <div>
              <span className="text-[#252820]/60 block">Available</span>
              <strong className="text-sm tabular-nums">
                {donation.availableQuantity} / {donation.quantity} {donation.quantityUnit}
              </strong>
            </div>
            <div>
              <span className="text-[#252820]/60 block">Servings</span>
              <strong className="text-sm tabular-nums">{donation.servings}</strong>
            </div>
            <div>
              <span className="text-[#252820]/60 block">Prepared</span>
              <strong className="tabular-nums">
                {new Date(donation.preparationTime).toLocaleString()}
              </strong>
            </div>
            <div>
              <span className="text-[#252820]/60 block">Deadline</span>
              <strong className="tabular-nums">
                {new Date(donation.collectionDeadline).toLocaleString()}
              </strong>
            </div>
          </div>
        </div>

        <FoodSafetyNotice />

        <form
          onSubmit={handleSave}
          className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-serif text-xl font-semibold text-[#173D30]">
            {canEdit ? 'Edit Available Listing' : 'Listing Safety & Details (Locked)'}
          </h2>

          <div>
            <label className="block text-sm font-medium mb-1">Food Name</label>
            <input
              type="text"
              disabled={!canEdit}
              value={foodName}
              onChange={(e) => setFoodName(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              rows={3}
              disabled={!canEdit}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg disabled:opacity-60"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Storage Conditions</label>
              <input
                type="text"
                disabled={!canEdit}
                value={storageConditions}
                onChange={(e) => setStorageConditions(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg disabled:opacity-60"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Allergens</label>
              <input
                type="text"
                disabled={!canEdit}
                value={allergens}
                onChange={(e) => setAllergens(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Instructions</label>
            <textarea
              rows={2}
              disabled={!canEdit}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg disabled:opacity-60"
            />
          </div>

          {canEdit && (
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-lg bg-[#173D30] text-[#F5EEDB] text-sm font-semibold disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          )}
        </form>
      </div>
    </DashboardShell>
  );
}
