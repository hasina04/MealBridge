import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FoodSafetyNotice } from '../../components/common/FoodSafetyNotice';
import { ImageUploadField } from '../../components/common/ImageUploadField';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { FoodCategory, FoodType, FulfilmentMethod } from '../../types';

const CATEGORIES: FoodCategory[] = [
  'Cooked meals',
  'Rice and grains',
  'Bakery items',
  'Fruits',
  'Vegetables',
  'Packaged food',
  'Other',
];

const FOOD_TYPES: FoodType[] = ['Vegetarian', 'Vegan', 'Non-Vegetarian', 'Mixed'];

export function CreateDonationPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const defaultDeadline = new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString().slice(0, 16);
  const defaultPrep = new Date().toISOString().slice(0, 16);

  const [foodName, setFoodName] = useState('');
  const [category, setCategory] = useState<FoodCategory>('Cooked meals');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [quantity, setQuantity] = useState('10');
  const [quantityUnit, setQuantityUnit] = useState('kg');
  const [servings, setServings] = useState('25');
  const [preparationTime, setPreparationTime] = useState(defaultPrep);
  const [foodType, setFoodType] = useState<FoodType>('Vegetarian');
  const [storageConditions, setStorageConditions] = useState('Kept covered in food-grade trays at safe holding temperature');
  const [allergens, setAllergens] = useState('None declared');
  const [pickupLocation, setPickupLocation] = useState(user?.address || '');
  const [pickupCity, setPickupCity] = useState(user?.city || '');
  const [availablePickupTime, setAvailablePickupTime] = useState(defaultPrep);
  const [collectionDeadline, setCollectionDeadline] = useState(defaultDeadline);
  const [deliveryOptions, setDeliveryOptions] = useState<FulfilmentMethod[]>([
    'ngo_pickup',
    'volunteer_delivery',
  ]);
  const [instructions, setInstructions] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const toggleMethod = (method: FulfilmentMethod) => {
    setDeliveryOptions((prev) =>
      prev.includes(method) ? prev.filter((m) => m !== method) : [...prev, method]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (user?.verificationStatus !== 'verified') {
      showToast({
        type: 'error',
        title: 'Verification required',
        message: 'Only verified donor accounts can publish food donations.',
      });
      return;
    }
    if (deliveryOptions.length === 0) {
      showToast({
        type: 'error',
        title: 'Select fulfilment method',
        message: 'Choose at least one pickup or delivery method.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.createDonation({
        foodName,
        category,
        description,
        imageUrl,
        quantity: Number(quantity),
        quantityUnit,
        servings: Number(servings),
        preparationTime: new Date(preparationTime).toISOString(),
        foodType,
        storageConditions,
        allergens,
        pickupLocation,
        pickupCity,
        availablePickupTime: new Date(availablePickupTime).toISOString(),
        collectionDeadline: new Date(collectionDeadline).toISOString(),
        deliveryOptions,
        instructions,
      });
      showToast({
        type: 'success',
        title: 'Donation published',
        message: `${res.donation.foodName} is now visible to verified NGOs.`,
      });
      navigate('/donor/donations');
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Could not create donation',
        message: err instanceof Error ? err.message : 'Please check all fields.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardShell title="Create Food Donation" subtitle="Surplus Listing">
      <div className="max-w-3xl space-y-6">
        <FoodSafetyNotice />

        <form
          onSubmit={handleSubmit}
          className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6 sm:p-8 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Food Name</label>
              <input
                type="text"
                required
                placeholder="e.g., Vegetable Pulao & Dal Trays"
                value={foodName}
                onChange={(e) => setFoodName(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Food Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as FoodCategory)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Food Description</label>
            <textarea
              rows={3}
              required
              placeholder="Describe ingredients, packaging, and condition..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
            />
          </div>

          <ImageUploadField
            label="Actual Food Photograph"
            value={imageUrl}
            onChange={setImageUrl}
            helperText="Upload a clear photo of the packaged surplus food (JPG/PNG/WEBP, max 5MB)"
            onError={(msg) => showToast({ type: 'error', title: 'Upload failed', message: msg })}
          />

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Quantity</label>
              <input
                type="number"
                min="0.5"
                step="0.5"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Unit</label>
              <select
                value={quantityUnit}
                onChange={(e) => setQuantityUnit(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
              >
                <option value="kg">kg</option>
                <option value="trays">trays</option>
                <option value="boxes">boxes</option>
                <option value="loaves">loaves</option>
                <option value="packs">packs</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Est. Servings</label>
              <input
                type="number"
                min="1"
                required
                value={servings}
                onChange={(e) => setServings(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Food Type</label>
              <select
                value={foodType}
                onChange={(e) => setFoodType(e.target.value as FoodType)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
              >
                {FOOD_TYPES.map((ft) => (
                  <option key={ft} value={ft}>
                    {ft}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Preparation Date &amp; Time</label>
              <input
                type="datetime-local"
                required
                value={preparationTime}
                onChange={(e) => setPreparationTime(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Safe Collection Deadline</label>
              <input
                type="datetime-local"
                required
                value={collectionDeadline}
                onChange={(e) => setCollectionDeadline(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Storage Conditions</label>
              <input
                type="text"
                required
                value={storageConditions}
                onChange={(e) => setStorageConditions(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Allergen Information</label>
              <input
                type="text"
                required
                placeholder="e.g., Dairy, Nuts, Gluten, or None declared"
                value={allergens}
                onChange={(e) => setAllergens(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium mb-1">Pickup Address</label>
              <input
                type="text"
                required
                value={pickupLocation}
                onChange={(e) => setPickupLocation(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">City / Area</label>
              <input
                type="text"
                required
                value={pickupCity}
                onChange={(e) => setPickupCity(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Available Pickup Window Starts</label>
            <input
              type="datetime-local"
              required
              value={availablePickupTime}
              onChange={(e) => setAvailablePickupTime(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
            />
          </div>

          <div>
            <span className="block text-sm font-medium mb-2">Available Fulfilment Methods</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(
                [
                  { id: 'ngo_pickup', label: 'NGO Self-Pickup' },
                  { id: 'volunteer_delivery', label: 'Volunteer Delivery' },
                  { id: 'donor_delivery', label: 'Donor Delivery' },
                ] as const
              ).map((opt) => {
                const checked = deliveryOptions.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleMethod(opt.id)}
                    className={`px-3 py-2.5 rounded-lg border text-xs font-semibold text-left transition-colors ${
                      checked
                        ? 'border-[#173D30] bg-[#D9F078]/60 text-[#173D30]'
                        : 'border-[#252820]/20 bg-white text-[#252820]/75'
                    }`}
                  >
                    {checked ? '✓ ' : '+ '}
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Additional Handling Instructions (Optional)
            </label>
            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Gate entrance, loading bay contact, bring thermal containers..."
              className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
            />
          </div>

          <div className="pt-2 flex items-center gap-3">
            <button
              type="submit"
              disabled={submitting || user?.verificationStatus !== 'verified'}
              className="px-6 py-3 rounded-lg bg-[#173D30] text-[#F5EEDB] text-sm font-semibold hover:bg-[#173D30]/90 disabled:opacity-50"
            >
              {submitting ? 'Publishing...' : 'Publish Food Donation'}
            </button>
          </div>
        </form>
      </div>
    </DashboardShell>
  );
}
