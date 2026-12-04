'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Building2,
  MapPin,
  Edit3,
  CheckCircle2,
  Archive,
  Maximize2,
  X,
  FileText,
  CalendarClock,
  MessageSquareMore,
  Check,
} from 'lucide-react';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { PortalShell } from '@/components/layout/PortalShell';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { PropertyFormModal } from '@/components/properties/PropertyFormModal';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { hasPermission } from '@/lib/rbac';
import { cn, formatCurrency, formatDate } from '@/lib/utils';
import { inferPropertyType, PROPERTY_TYPE_LABELS } from '@/lib/propertySchema';
import { propertiesRepo } from '@/lib/repositories/propertiesRepo';
import { enquiriesRepo } from '@/lib/repositories/enquiriesRepo';
import { operationsRepo } from '@/lib/repositories/operationsRepo';
import type { Enquiry, Property, PropertyCategory, PropertyStatus, SiteVisit } from '@/types/models';

export default function PropertyDetailPage() {
  const params = useParams();
  const router = useRouter();
  const propertyId = String(params?.id || '');

  const { role } = useAuth();
  const { toast } = useToast();
  const canWrite = hasPermission(role, 'properties:write');

  const [loading, setLoading] = useState(true);
  const [property, setProperty] = useState<Property | null>(null);
  const [categories, setCategories] = useState<PropertyCategory[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [visits, setVisits] = useState<SiteVisit[]>([]);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    const unsubs = [
      propertiesRepo.subscribeAll(
        (items) => {
          const found = items.find((p) => p.propertyId === propertyId) || null;
          setProperty(found);
          setLoading(false);
        },
        () => setLoading(false)
      ),
      propertiesRepo.subscribeCategories((cats) => setCategories(cats), () => {}),
      enquiriesRepo.subscribeAll((items) => setEnquiries(items), () => {}),
      operationsRepo.subscribeSiteVisits((items) => setVisits(items), () => {}),
    ];
    return () => unsubs.forEach((u) => u());
  }, [propertyId]);

  const images = useMemo(
    () => (property?.media || []).filter((m) => m.type === 'image'),
    [property]
  );
  const documents = useMemo(
    () => (property?.media || []).filter((m) => m.type === 'document'),
    [property]
  );
  const linkedEnquiries = useMemo(
    () => enquiries.filter((e) => e.propertyId === propertyId),
    [enquiries, propertyId]
  );
  const linkedVisits = useMemo(
    () => visits.filter((v) => v.propertyId === propertyId),
    [visits, propertyId]
  );

  const handleStatusChange = async (status: PropertyStatus) => {
    if (!property) return;
    try {
      await propertiesRepo.update(property.propertyId, { status });
      toast({ title: `Listing updated to ${status}`, variant: 'success' });
    } catch (err) {
      toast({
        title: 'Status update failed',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
    }
  };

  const propType = property
    ? property.propertyType || inferPropertyType(property.categoryName, property.categoryId)
    : 'villa';

  // Build type-specific overview specs cleanly (no irrelevant fields!)
  const overviewItems = useMemo(() => {
    if (!property) return [];
    const td = property.typeDetails || {};
    const items: { label: string; value: string }[] = [
      { label: 'Property Type', value: PROPERTY_TYPE_LABELS[propType] },
      {
        label: propType === 'plot' ? 'Plot Area' : propType === 'farmland' ? 'Land Area' : 'Built-up Area',
        value:
          propType === 'farmland' && td.totalLandArea
            ? td.totalLandArea
            : `${property.specifications.areaSqFt.toLocaleString('en-IN')} ${td.areaUnit || 'sq.ft'}`,
      },
    ];

    if (propType === 'apartment' || propType === 'villa' || propType === 'independent_house') {
      if (td.bhk) items.push({ label: 'Configuration', value: `${td.bhk} BHK` });
      if (property.specifications.bedrooms > 0)
        items.push({ label: 'Bedrooms', value: String(property.specifications.bedrooms) });
      if (property.specifications.bathrooms > 0)
        items.push({ label: 'Bathrooms', value: String(property.specifications.bathrooms) });
      if (td.carpetAreaSqFt)
        items.push({ label: 'Carpet Area', value: `${td.carpetAreaSqFt} sq.ft` });
      if (td.plotAreaSqFt && propType !== 'apartment')
        items.push({ label: 'Plot Area', value: `${td.plotAreaSqFt} sq.ft` });
      if (td.floorNumber !== undefined && propType === 'apartment')
        items.push({
          label: 'Floor',
          value: td.totalFloors ? `${td.floorNumber} of ${td.totalFloors}` : String(td.floorNumber),
        });
      if (td.balconyCount !== undefined && propType === 'apartment')
        items.push({ label: 'Balconies', value: String(td.balconyCount) });
      const parking = propType === 'apartment' ? td.coveredParking : td.carParking;
      if (parking !== undefined) items.push({ label: 'Parking', value: `${parking} Covered` });
      if (td.furnishing) items.push({ label: 'Furnishing', value: td.furnishing });
      if (td.maintenanceCharge)
        items.push({ label: 'Maintenance', value: td.maintenanceCharge });
    } else if (propType === 'plot') {
      if (td.plotDimensions) items.push({ label: 'Dimensions', value: td.plotDimensions });
      if (td.roadWidthFt) items.push({ label: 'Road Width', value: `${td.roadWidthFt} ft` });
      if (td.facing) items.push({ label: 'Facing', value: td.facing });
      if (td.cornerPlot !== undefined)
        items.push({ label: 'Corner Plot', value: td.cornerPlot ? 'Yes' : 'No' });
      if (td.landUse) items.push({ label: 'Land Use', value: td.landUse });
      if (td.approvalType) items.push({ label: 'Approval', value: td.approvalType });
    } else if (propType === 'commercial') {
      if (td.commercialSubtype) items.push({ label: 'Subtype', value: td.commercialSubtype });
      if (td.carpetAreaSqFt)
        items.push({ label: 'Carpet Area', value: `${td.carpetAreaSqFt} sq.ft` });
      if (td.floorNumber !== undefined) items.push({ label: 'Floor', value: String(td.floorNumber) });
      if (td.washrooms !== undefined) items.push({ label: 'Washrooms', value: String(td.washrooms) });
      if (td.frontageFt) items.push({ label: 'Frontage', value: `${td.frontageFt} ft` });
      if (td.coveredParking !== undefined)
        items.push({ label: 'Parking Bays', value: String(td.coveredParking) });
      if (td.suitableUsage) items.push({ label: 'Suitable Usage', value: td.suitableUsage });
    } else if (propType === 'farmland') {
      if (td.soilType) items.push({ label: 'Soil Type', value: td.soilType });
      if (td.waterSource) items.push({ label: 'Water Source', value: td.waterSource });
      if (td.roadAccess) items.push({ label: 'Road Access', value: td.roadAccess });
      if (td.landClassification) items.push({ label: 'Classification', value: td.landClassification });
      if (td.irrigationFacilities) items.push({ label: 'Irrigation', value: td.irrigationFacilities });
    }

    return items;
  }, [property, propType]);

  return (
    <ProtectedRoute division="properties">
      <PortalShell
        title={property?.title || 'Property Detail'}
        subtitle={property ? `${property.location.address}, ${property.location.city}` : ''}
      >
        {loading ? (
          <Card className="p-12 text-center text-xs text-slate-500">Loading property details...</Card>
        ) : !property ? (
          <EmptyState
            icon={<Building2 className="h-6 w-6" />}
            title="Property not found"
            description="This listing may have been removed or is not available."
            action={
              <Button variant="outline" onClick={() => router.push('/properties')}>
                Back to Properties
              </Button>
            }
          />
        ) : (
          <div className="space-y-6">
            {/* Top Bar: Breadcrumb + Title + Actions */}
            <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
              <div>
                <Link
                  href="/properties"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3478C8] hover:underline"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Properties
                </Link>
                <div className="mt-2 flex flex-wrap items-center gap-2.5">
                  <h2 className="font-display text-2xl font-semibold text-[#101722]">
                    {property.title}
                  </h2>
                  <StatusBadge status={property.status} />
                </div>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  {property.location.address}, {property.location.city}, {property.location.state}{' '}
                  {property.location.zipCode}
                </p>
              </div>

              <div className="flex flex-col items-end gap-2.5">
                <p className="text-xl font-bold text-[#101722] tabular-nums">
                  {property.priceDisplay || formatCurrency(property.price, property.currency)}
                </p>
                {canWrite && (
                  <div className="flex flex-wrap items-center gap-2">
                    {property.status !== 'active' ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                        onClick={() => handleStatusChange('active')}
                      >
                        Publish
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        icon={<Archive className="h-3.5 w-3.5" />}
                        onClick={() => handleStatusChange('inactive')}
                      >
                        Archive
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="primary"
                      icon={<Edit3 className="h-3.5 w-3.5" />}
                      onClick={() => setEditOpen(true)}
                    >
                      Edit Property
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {/* Image Gallery + Overview */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <Card className="lg:col-span-2 overflow-hidden">
                <div className="relative h-72 sm:h-96 bg-slate-100">
                  {images.length > 0 ? (
                    <>
                      <img
                        src={images[activeImageIdx]?.url || images[0].url}
                        alt={property.title}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setLightboxOpen(true)}
                        className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg bg-[#101722]/80 px-3 py-1.5 text-xs font-medium text-white hover:bg-[#101722] cursor-pointer"
                      >
                        <Maximize2 className="h-3.5 w-3.5" />
                        Full Screen
                      </button>
                    </>
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center text-slate-400">
                      <Building2 className="h-10 w-10" />
                      <span className="mt-2 text-xs">No images uploaded</span>
                    </div>
                  )}
                </div>
                {images.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto border-t border-slate-100 p-3">
                    {images.map((img, i) => (
                      <button
                        key={img.mediaId || i}
                        type="button"
                        onClick={() => setActiveImageIdx(i)}
                        className={cn(
                          'h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 cursor-pointer',
                          activeImageIdx === i ? 'border-[#3478C8]' : 'border-transparent opacity-70 hover:opacity-100'
                        )}
                      >
                        <img src={img.url} alt="" className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </Card>

              <Card>
                <CardHeader title="Property Overview" subtitle={PROPERTY_TYPE_LABELS[propType]} />
                <div className="divide-y divide-slate-100 px-5 py-2">
                  {overviewItems.map((item) => (
                    <div key={item.label} className="flex items-center justify-between py-2.5 text-xs">
                      <span className="text-slate-500">{item.label}</span>
                      <span className="font-semibold text-[#101722] text-right">{item.value}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between py-2.5 text-xs">
                    <span className="text-slate-500">Last Updated</span>
                    <span className="text-slate-700">{formatDate(property.updatedAt || property.createdAt)}</span>
                  </div>
                </div>
              </Card>
            </div>

            {/* Description & Amenities */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader title="Description &amp; Notes" />
                <div className="p-5 space-y-3 text-sm leading-relaxed text-slate-700">
                  <p>{property.description}</p>
                  {property.location.nearbyFacilities && property.location.nearbyFacilities.length > 0 && (
                    <div className="pt-2 border-t border-slate-100">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                        Nearby Facilities
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {property.location.nearbyFacilities.map((f) => (
                          <span
                            key={f}
                            className="rounded-md border border-slate-200 bg-[#F5F7FA] px-2.5 py-1 text-xs text-slate-700"
                          >
                            {f}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {property.legalInfo && (
                    <div className="pt-2 border-t border-slate-100 text-xs text-slate-600">
                      <strong className="text-[#101722]">Verified Legal / Approval Info:</strong>{' '}
                      {property.legalInfo}
                    </div>
                  )}
                </div>
              </Card>

              {property.amenities.length > 0 && (
                <Card>
                  <CardHeader
                    title="Amenities &amp; Infrastructure"
                    subtitle={`Selected for ${PROPERTY_TYPE_LABELS[propType]}`}
                  />
                  <div className="flex flex-wrap gap-2 p-5">
                    {property.amenities.map((a) => (
                      <span
                        key={a}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#C5D9F1] bg-[#EEF4FC] px-3 py-1.5 text-xs font-medium text-[#2863A8]"
                      >
                        <Check className="h-3.5 w-3.5" />
                        {a}
                      </span>
                    ))}
                  </div>
                </Card>
              )}
            </div>

            {/* Linked Enquiries, Site Visits, Documents (hide empty documents section if 0) */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader
                  title={`Linked Enquiries (${linkedEnquiries.length})`}
                  action={<MessageSquareMore className="h-4 w-4 text-[#3478C8]" />}
                />
                <div className="divide-y divide-slate-100">
                  {linkedEnquiries.length === 0 ? (
                    <p className="p-5 text-xs text-slate-500">No enquiries linked to this property yet.</p>
                  ) : (
                    linkedEnquiries.map((e) => (
                      <div key={e.enquiryId} className="flex items-center justify-between px-5 py-3 text-xs">
                        <div>
                          <p className="font-semibold text-[#101722]">{e.customerDetails.name}</p>
                          <p className="text-slate-500">
                            {e.assignedAgentName || 'Unassigned'} &middot; {formatDate(e.createdAt)}
                          </p>
                        </div>
                        <StatusBadge status={e.status} />
                      </div>
                    ))
                  )}
                </div>
              </Card>

              <Card>
                <CardHeader
                  title={`Linked Site Visits (${linkedVisits.length})`}
                  action={<CalendarClock className="h-4 w-4 text-[#3478C8]" />}
                />
                <div className="divide-y divide-slate-100">
                  {linkedVisits.length === 0 ? (
                    <p className="p-5 text-xs text-slate-500">No site visits scheduled for this property.</p>
                  ) : (
                    linkedVisits.map((v) => (
                      <div key={v.visitId} className="flex items-center justify-between px-5 py-3 text-xs">
                        <div>
                          <p className="font-semibold text-[#101722]">{v.customerName || v.customerId}</p>
                          <p className="text-slate-500">
                            {v.agentName} &middot; {formatDate(v.scheduledAt)}
                          </p>
                        </div>
                        <StatusBadge status={v.status} />
                      </div>
                    ))
                  )}
                </div>
              </Card>
            </div>

            {documents.length > 0 && (
              <Card>
                <CardHeader title="Property Documents" />
                <div className="flex flex-wrap gap-3 p-5">
                  {documents.map((docItem, idx) => (
                    <a
                      key={docItem.mediaId || idx}
                      href={docItem.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 text-xs font-medium text-[#2863A8] hover:underline"
                    >
                      <FileText className="h-4 w-4" />
                      {docItem.name || 'Document'}
                    </a>
                  ))}
                </div>
              </Card>
            )}
          </div>
        )}

        {/* Full-Screen Lightbox */}
        {lightboxOpen && images.length > 0 && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101722]/95 p-4">
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close full-screen viewer"
              className="absolute right-5 top-5 rounded-full bg-white/10 p-2 text-white hover:bg-white/20 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={images[activeImageIdx]?.url || images[0].url}
              alt={property?.title || ''}
              className="max-h-[88vh] max-w-[92vw] rounded-xl object-contain"
            />
          </div>
        )}

        {/* Dynamic Edit Modal */}
        <PropertyFormModal
          open={editOpen}
          onClose={() => setEditOpen(false)}
          editingProperty={property}
          categories={categories}
        />
      </PortalShell>
    </ProtectedRoute>
  );
}
