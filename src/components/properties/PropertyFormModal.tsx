'use client';

import React, { useEffect, useState } from 'react';
import { Upload, FileText, Star } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { cn } from '@/lib/utils';
import { propertiesRepo } from '@/lib/repositories/propertiesRepo';
import {
  inferPropertyType,
  PROPERTY_AMENITIES_BY_TYPE,
  PROPERTY_TYPE_LABELS,
} from '@/lib/propertySchema';
import type {
  Property,
  PropertyCategory,
  PropertyMedia,
  PropertyStatus,
  PropertyType,
  PropertyTypeDetails,
} from '@/types/models';

export function PropertyFormModal({
  open,
  onClose,
  editingProperty,
  categories,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  editingProperty: Property | null;
  categories: PropertyCategory[];
  onSaved?: (propertyId: string) => void;
}) {
  const { profile } = useAuth();
  const { toast } = useToast();

  const [propertyType, setPropertyType] = useState<PropertyType>('villa');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [priceDisplay, setPriceDisplay] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Coimbatore');
  const [stateName, setStateName] = useState('Tamil Nadu');
  const [zipCode, setZipCode] = useState('');
  const [nearbyText, setNearbyText] = useState('');
  const [status, setStatus] = useState<PropertyStatus>('draft');
  const [bedrooms, setBedrooms] = useState('3');
  const [bathrooms, setBathrooms] = useState('3');
  const [areaSqFt, setAreaSqFt] = useState('');
  const [typeDetails, setTypeDetails] = useState<PropertyTypeDetails>({});
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [legalInfo, setLegalInfo] = useState('');
  const [notes, setNotes] = useState('');
  const [media, setMedia] = useState<PropertyMedia[]>([]);

  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [newCatOpen, setNewCatOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingProperty) {
      const inferred =
        editingProperty.propertyType ||
        inferPropertyType(editingProperty.categoryName, editingProperty.categoryId);
      setPropertyType(inferred);
      setTitle(editingProperty.title);
      setDescription(editingProperty.description);
      setCategoryId(editingProperty.categoryId);
      setPrice(String(editingProperty.price || ''));
      setPriceDisplay(editingProperty.priceDisplay || '');
      setCurrency(editingProperty.currency || 'INR');
      setAddress(editingProperty.location.address);
      setCity(editingProperty.location.city);
      setStateName(editingProperty.location.state);
      setZipCode(editingProperty.location.zipCode);
      setNearbyText((editingProperty.location.nearbyFacilities || []).join(', '));
      setStatus(editingProperty.status);
      setBedrooms(String(editingProperty.specifications.bedrooms || 0));
      setBathrooms(String(editingProperty.specifications.bathrooms || 0));
      setAreaSqFt(String(editingProperty.specifications.areaSqFt || ''));
      setTypeDetails(editingProperty.typeDetails || {});
      setSelectedAmenities(editingProperty.amenities || []);
      setLegalInfo(editingProperty.legalInfo || '');
      setNotes(editingProperty.notes || '');
      setMedia(editingProperty.media || []);
    } else {
      setPropertyType('villa');
      setTitle('');
      setDescription('');
      setCategoryId(categories[0]?.categoryId || '');
      setPrice('');
      setPriceDisplay('');
      setCurrency('INR');
      setAddress('');
      setCity('Coimbatore');
      setStateName('Tamil Nadu');
      setZipCode('');
      setNearbyText('');
      setStatus('draft');
      setBedrooms('3');
      setBathrooms('3');
      setAreaSqFt('');
      setTypeDetails({});
      setSelectedAmenities([]);
      setLegalInfo('');
      setNotes('');
      setMedia([]);
    }
  }, [open, editingProperty, categories]);

  const handleTypeChange = (nextType: PropertyType) => {
    setPropertyType(nextType);
    const validAmenities = PROPERTY_AMENITIES_BY_TYPE[nextType];
    setSelectedAmenities((prev) => prev.filter((a) => validAmenities.includes(a)));
    if (nextType === 'plot' || nextType === 'commercial' || nextType === 'farmland') {
      setBedrooms('0');
      if (nextType !== 'commercial') setBathrooms('0');
    }
  };

  const toggleAmenity = (amenity: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((a) => a !== amenity) : [...prev, amenity]
    );
  };

  const updateDetail = <K extends keyof PropertyTypeDetails>(
    key: K,
    value: PropertyTypeDetails[K]
  ) => {
    setTypeDetails((prev) => ({ ...prev, [key]: value }));
  };

  const handleMediaUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    mediaType: 'image' | 'video' | 'document'
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const targetPropId = editingProperty?.propertyId || `temp_${Date.now()}`;
    try {
      for (const file of Array.from(files)) {
        setUploadProgress(0);
        const uploaded = await propertiesRepo.uploadPropertyMedia(
          targetPropId,
          file,
          mediaType,
          media.length === 0 && mediaType === 'image',
          (pct) => setUploadProgress(pct)
        );
        setMedia((prev) => [...prev, uploaded]);
      }
      toast({ title: 'Media attached successfully', variant: 'success' });
    } catch (err) {
      toast({
        title: 'Upload failed',
        description: err instanceof Error ? err.message : 'Check Storage rules/config',
        variant: 'error',
      });
    } finally {
      setUploadProgress(null);
      e.target.value = '';
    }
  };

  const handleCreateCategory = async () => {
    if (!newCatName.trim()) return;
    try {
      const id = await propertiesRepo.createCategory(newCatName.trim());
      setCategoryId(id);
      setNewCatName('');
      setNewCatOpen(false);
      toast({ title: 'Category created', variant: 'success' });
    } catch (err) {
      toast({
        title: 'Failed to create category',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) {
      toast({ title: 'Property title must be at least 3 characters', variant: 'error' });
      return;
    }
    if (description.trim().length < 10) {
      toast({ title: 'Description must be at least 10 characters', variant: 'error' });
      return;
    }
    const numericArea = Number(areaSqFt) || Number(typeDetails.builtUpAreaSqFt) || Number(typeDetails.plotAreaSqFt) || 0;
    if (numericArea <= 0 && propertyType !== 'farmland') {
      toast({ title: 'Please provide a valid area', variant: 'error' });
      return;
    }

    setSaving(true);
    try {
      const cat = categories.find((c) => c.categoryId === categoryId);
      const isResidentialWithRooms =
        propertyType === 'apartment' || propertyType === 'villa' || propertyType === 'independent_house';

      const payload: Omit<Property, 'propertyId' | 'viewsCount' | 'createdAt' | 'updatedAt'> = {
        title: title.trim(),
        description: description.trim(),
        propertyType,
        categoryId: categoryId || 'general',
        categoryName: cat?.name || PROPERTY_TYPE_LABELS[propertyType],
        price: Number(price) || 0,
        priceDisplay: priceDisplay.trim() || undefined,
        currency: currency || 'INR',
        location: {
          address: address.trim(),
          city: city.trim(),
          state: stateName.trim(),
          zipCode: zipCode.trim(),
          nearbyFacilities: nearbyText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        },
        amenities: selectedAmenities,
        specifications: {
          bedrooms: isResidentialWithRooms ? Number(bedrooms) || 0 : 0,
          bathrooms: isResidentialWithRooms
            ? Number(bathrooms) || 0
            : propertyType === 'commercial'
            ? Number(typeDetails.washrooms) || 0
            : 0,
          areaSqFt: numericArea || 1,
        },
        typeDetails,
        legalInfo: legalInfo.trim() || undefined,
        notes: notes.trim() || undefined,
        media,
        agentId: editingProperty?.agentId || profile?.userId || '',
        status,
      };

      let savedId = editingProperty?.propertyId || '';
      if (editingProperty) {
        await propertiesRepo.update(editingProperty.propertyId, payload);
        toast({ title: 'Property updated', variant: 'success' });
      } else {
        savedId = await propertiesRepo.create(payload);
        toast({ title: 'Property created', variant: 'success' });
      }
      onSaved?.(savedId);
      onClose();
    } catch (err) {
      toast({
        title: 'Failed to save property',
        description: err instanceof Error ? err.message : 'Write failed',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const availableAmenities = PROPERTY_AMENITIES_BY_TYPE[propertyType] || [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingProperty ? 'Edit Property' : 'Add New Property'}
      subtitle="Fields and amenities adapt automatically to the selected property type"
      size="xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="dynamic-property-form" loading={saving}>
            {editingProperty ? 'Save Changes' : 'Create Property'}
          </Button>
        </>
      }
    >
      <form id="dynamic-property-form" onSubmit={handleSubmit} className="space-y-6">
        {/* 1. Property Type Selector */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
            1. Property Type *
          </label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {(Object.keys(PROPERTY_TYPE_LABELS) as PropertyType[]).map((typeKey) => (
              <button
                key={typeKey}
                type="button"
                onClick={() => handleTypeChange(typeKey)}
                className={cn(
                  'rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer',
                  propertyType === typeKey
                    ? 'border-[#3478C8] bg-[#EEF4FC] text-[#2863A8]'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                )}
              >
                {PROPERTY_TYPE_LABELS[typeKey]}
              </button>
            ))}
          </div>
        </div>

        {/* 2. Core Listing Details */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Property Title *
            </label>
            <input
              type="text"
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Saravanampatti Corner Villa Enclave"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-700">Category</label>
              <button
                type="button"
                onClick={() => setNewCatOpen((v) => !v)}
                className="text-[11px] font-medium text-[#3478C8] hover:underline cursor-pointer"
              >
                + New Category
              </button>
            </div>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
            >
              <option value="">Select category...</option>
              {categories.map((c) => (
                <option key={c.categoryId} value={c.categoryId}>
                  {c.name}
                </option>
              ))}
            </select>
            {newCatOpen && (
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Category name"
                  className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-[#3478C8] focus:outline-none"
                />
                <Button size="sm" onClick={handleCreateCategory}>
                  Add
                </Button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Price (INR) *</label>
              <input
                type="number"
                required
                min={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="14500000"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PropertyStatus)}
                className="w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
              >
                <option value="draft">Draft</option>
                <option value="active">Active</option>
                <option value="sold">Sold</option>
                <option value="inactive">Archived</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Display Price Label (optional)
            </label>
            <input
              type="text"
              value={priceDisplay}
              onChange={(e) => setPriceDisplay(e.target.value)}
              placeholder="e.g., ₹42 Lakhs onwards"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Area (sq.ft) {propertyType !== 'farmland' ? '*' : ''}
            </label>
            <input
              type="number"
              required={propertyType !== 'farmland'}
              min={propertyType === 'farmland' ? 0 : 1}
              value={areaSqFt}
              onChange={(e) => setAreaSqFt(e.target.value)}
              placeholder="2850"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Description *</label>
            <textarea
              required
              minLength={10}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
            />
          </div>
        </div>

        {/* 3. Conditional Type-Specific Fields */}
        <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-4 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2863A8]">
            {PROPERTY_TYPE_LABELS[propertyType]} Specifications
          </p>

          {(propertyType === 'apartment' ||
            propertyType === 'villa' ||
            propertyType === 'independent_house') && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">BHK</label>
                <input
                  type="number"
                  min={1}
                  value={typeDetails.bhk ?? bedrooms}
                  onChange={(e) => updateDetail('bhk', Number(e.target.value) || 0)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Bedrooms *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={bedrooms}
                  onChange={(e) => setBedrooms(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Bathrooms *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={bathrooms}
                  onChange={(e) => setBathrooms(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Furnishing</label>
                <select
                  value={typeDetails.furnishing || 'Unfurnished'}
                  onChange={(e) =>
                    updateDetail('furnishing', e.target.value as PropertyTypeDetails['furnishing'])
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm"
                >
                  <option value="Unfurnished">Unfurnished</option>
                  <option value="Semi-Furnished">Semi-Furnished</option>
                  <option value="Fully Furnished">Fully Furnished</option>
                </select>
              </div>

              {propertyType === 'apartment' ? (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Floor No.</label>
                    <input
                      type="number"
                      min={0}
                      value={typeDetails.floorNumber ?? ''}
                      onChange={(e) => updateDetail('floorNumber', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Total Floors</label>
                    <input
                      type="number"
                      min={1}
                      value={typeDetails.totalFloors ?? ''}
                      onChange={(e) => updateDetail('totalFloors', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Carpet Area (sqft)</label>
                    <input
                      type="number"
                      min={0}
                      value={typeDetails.carpetAreaSqFt ?? ''}
                      onChange={(e) => updateDetail('carpetAreaSqFt', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Balconies</label>
                    <input
                      type="number"
                      min={0}
                      value={typeDetails.balconyCount ?? ''}
                      onChange={(e) => updateDetail('balconyCount', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Covered Parking</label>
                    <input
                      type="number"
                      min={0}
                      value={typeDetails.coveredParking ?? ''}
                      onChange={(e) => updateDetail('coveredParking', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Maintenance</label>
                    <input
                      type="text"
                      value={typeDetails.maintenanceCharge ?? ''}
                      onChange={(e) => updateDetail('maintenanceCharge', e.target.value)}
                      placeholder="e.g., ₹3,500/mo"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Plot Area (sqft)</label>
                    <input
                      type="number"
                      min={0}
                      value={typeDetails.plotAreaSqFt ?? ''}
                      onChange={(e) => updateDetail('plotAreaSqFt', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Floors</label>
                    <input
                      type="number"
                      min={1}
                      value={typeDetails.totalFloors ?? ''}
                      onChange={(e) => updateDetail('totalFloors', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Car Parking</label>
                    <input
                      type="number"
                      min={0}
                      value={typeDetails.carParking ?? ''}
                      onChange={(e) => updateDetail('carParking', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div className="flex items-center gap-4 pt-4">
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(typeDetails.hasGarden)}
                        onChange={(e) => updateDetail('hasGarden', e.target.checked)}
                        className="accent-[#3478C8]"
                      />
                      Garden
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(typeDetails.hasTerrace)}
                        onChange={(e) => updateDetail('hasTerrace', e.target.checked)}
                        className="accent-[#3478C8]"
                      />
                      Terrace
                    </label>
                  </div>
                </>
              )}
            </div>
          )}

          {propertyType === 'plot' && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Area Unit</label>
                <select
                  value={typeDetails.areaUnit || 'sq.ft'}
                  onChange={(e) =>
                    updateDetail('areaUnit', e.target.value as PropertyTypeDetails['areaUnit'])
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm"
                >
                  <option value="sq.ft">sq.ft</option>
                  <option value="cents">Cents</option>
                  <option value="sq.yd">sq.yd</option>
                  <option value="acres">Acres</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Dimensions</label>
                <input
                  type="text"
                  value={typeDetails.plotDimensions ?? ''}
                  onChange={(e) => updateDetail('plotDimensions', e.target.value)}
                  placeholder="40 x 55 ft"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Road Width (ft)</label>
                <input
                  type="number"
                  min={0}
                  value={typeDetails.roadWidthFt ?? ''}
                  onChange={(e) => updateDetail('roadWidthFt', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Facing</label>
                <select
                  value={typeDetails.facing || 'East'}
                  onChange={(e) =>
                    updateDetail('facing', e.target.value as PropertyTypeDetails['facing'])
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm"
                >
                  <option value="East">East</option>
                  <option value="North">North</option>
                  <option value="West">West</option>
                  <option value="South">South</option>
                  <option value="North-East">North-East</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Land Use</label>
                <input
                  type="text"
                  value={typeDetails.landUse ?? ''}
                  onChange={(e) => updateDetail('landUse', e.target.value)}
                  placeholder="Residential"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Approval Type</label>
                <input
                  type="text"
                  value={typeDetails.approvalType ?? ''}
                  onChange={(e) => updateDetail('approvalType', e.target.value)}
                  placeholder="Verified approval only"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div className="sm:col-span-2 flex flex-wrap items-center gap-4 pt-4">
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(typeDetails.cornerPlot)}
                    onChange={(e) => updateDetail('cornerPlot', e.target.checked)}
                    className="accent-[#3478C8]"
                  />
                  Corner Plot
                </label>
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(typeDetails.waterAvailability)}
                    onChange={(e) => updateDetail('waterAvailability', e.target.checked)}
                    className="accent-[#3478C8]"
                  />
                  Water Available
                </label>
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(typeDetails.electricityAvailability)}
                    onChange={(e) => updateDetail('electricityAvailability', e.target.checked)}
                    className="accent-[#3478C8]"
                  />
                  Electricity Available
                </label>
              </div>
            </div>
          )}

          {propertyType === 'commercial' && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Commercial Subtype</label>
                <input
                  type="text"
                  value={typeDetails.commercialSubtype ?? ''}
                  onChange={(e) => updateDetail('commercialSubtype', e.target.value)}
                  placeholder="Retail / Office / Studio"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Carpet Area (sqft)</label>
                <input
                  type="number"
                  min={0}
                  value={typeDetails.carpetAreaSqFt ?? ''}
                  onChange={(e) => updateDetail('carpetAreaSqFt', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Floor</label>
                <input
                  type="number"
                  min={0}
                  value={typeDetails.floorNumber ?? ''}
                  onChange={(e) => updateDetail('floorNumber', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Washrooms</label>
                <input
                  type="number"
                  min={0}
                  value={typeDetails.washrooms ?? ''}
                  onChange={(e) => updateDetail('washrooms', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Frontage (ft)</label>
                <input
                  type="number"
                  min={0}
                  value={typeDetails.frontageFt ?? ''}
                  onChange={(e) => updateDetail('frontageFt', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Parking Bays</label>
                <input
                  type="number"
                  min={0}
                  value={typeDetails.coveredParking ?? ''}
                  onChange={(e) => updateDetail('coveredParking', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Suitable Usage</label>
                <input
                  type="text"
                  value={typeDetails.suitableUsage ?? ''}
                  onChange={(e) => updateDetail('suitableUsage', e.target.value)}
                  placeholder="Retail, Clinic, Studio"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                />
              </div>
            </div>
          )}

          {propertyType === 'farmland' && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Total Land Area *</label>
                <input
                  type="text"
                  required
                  value={typeDetails.totalLandArea ?? ''}
                  onChange={(e) => updateDetail('totalLandArea', e.target.value)}
                  placeholder="e.g., 2.5 Acres"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Soil Type</label>
                <input
                  type="text"
                  value={typeDetails.soilType ?? ''}
                  onChange={(e) => updateDetail('soilType', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Water Source</label>
                <input
                  type="text"
                  value={typeDetails.waterSource ?? ''}
                  onChange={(e) => updateDetail('waterSource', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Road Access</label>
                <input
                  type="text"
                  value={typeDetails.roadAccess ?? ''}
                  onChange={(e) => updateDetail('roadAccess', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Classification</label>
                <input
                  type="text"
                  value={typeDetails.landClassification ?? ''}
                  onChange={(e) => updateDetail('landClassification', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Irrigation</label>
                <input
                  type="text"
                  value={typeDetails.irrigationFacilities ?? ''}
                  onChange={(e) => updateDetail('irrigationFacilities', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                />
              </div>
            </div>
          )}

          {/* Type-Specific Structured Amenities */}
          <div>
            <p className="text-xs font-medium text-slate-700 mb-2">
              {PROPERTY_TYPE_LABELS[propertyType]} Amenities &amp; Infrastructure
            </p>
            <div className="flex flex-wrap gap-2">
              {availableAmenities.map((amenity) => {
                const active = selectedAmenities.includes(amenity);
                return (
                  <button
                    key={amenity}
                    type="button"
                    onClick={() => toggleAmenity(amenity)}
                    className={cn(
                      'rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                      active
                        ? 'border-[#3478C8] bg-[#3478C8] text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    )}
                  >
                    {amenity}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 4. Location */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Area / Locality *</label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g., Saravanampatti"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">City *</label>
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">State *</label>
            <input
              type="text"
              required
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">ZIP / PIN</label>
            <input
              type="text"
              value={zipCode}
              onChange={(e) => setZipCode(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nearby Facilities (comma-separated, optional)
            </label>
            <input
              type="text"
              value={nearbyText}
              onChange={(e) => setNearbyText(e.target.value)}
              placeholder="e.g., IT Corridor, Airport, Schools"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#3478C8] focus:outline-none"
            />
          </div>
        </div>

        {/* 5. Media & Documents */}
        <div className="rounded-xl border border-dashed border-slate-300 bg-[#F5F7FA] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#101722]">Property Gallery &amp; Documents</p>
              <p className="text-[11px] text-slate-500">Upload images, videos, or PDF brochures</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                <Upload className="h-3.5 w-3.5 text-[#3478C8]" />
                Images
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleMediaUpload(e, 'image')}
                />
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                <FileText className="h-3.5 w-3.5 text-[#101722]" />
                Documents
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  className="hidden"
                  onChange={(e) => handleMediaUpload(e, 'document')}
                />
              </label>
            </div>
          </div>

          {uploadProgress !== null && (
            <div className="mt-3">
              <div className="h-1.5 w-full rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-[#3478C8] transition-all"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {media.length > 0 && (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {media.map((m, idx) => (
                <div
                  key={m.mediaId || idx}
                  className="rounded-lg border border-slate-200 bg-white p-2 text-[11px]"
                >
                  {m.type === 'image' ? (
                    <img src={m.url} alt={m.name || ''} className="h-20 w-full rounded object-cover" />
                  ) : (
                    <div className="flex h-20 items-center justify-center rounded bg-slate-100 text-slate-600">
                      {m.type.toUpperCase()}
                    </div>
                  )}
                  <div className="mt-1.5 flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setMedia((prev) =>
                          prev.map((item, i) => ({ ...item, isPrimary: i === idx }))
                        )
                      }
                      className={cn(
                        'inline-flex items-center gap-0.5 cursor-pointer',
                        m.isPrimary ? 'text-[#3478C8] font-semibold' : 'text-slate-400'
                      )}
                    >
                      <Star className="h-3 w-3" />
                      {m.isPrimary ? 'Primary' : 'Set'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setMedia((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-rose-500 hover:text-rose-700 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
}
