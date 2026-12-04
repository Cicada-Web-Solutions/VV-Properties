import type { PropertyType } from '@/types/models';

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  apartment: 'Apartment',
  villa: 'Villa',
  independent_house: 'Independent House',
  plot: 'Residential Plot / Land',
  commercial: 'Commercial Property',
  farmland: 'Farmland',
};

export const PROPERTY_AMENITIES_BY_TYPE: Record<PropertyType, string[]> = {
  apartment: [
    'Lift',
    'Power backup',
    'Security',
    'CCTV',
    'Gym',
    'Swimming pool',
    'Clubhouse',
    "Children's play area",
    'Covered parking',
    'Garden',
    'Indoor facilities',
  ],
  villa: [
    'Private garden',
    'Private terrace',
    'Car parking',
    'Gated community',
    'Security',
    'CCTV',
    'Water supply',
    'Power backup',
    "Children's play area",
  ],
  independent_house: [
    'Private garden',
    'Private terrace',
    'Car parking',
    'Gated community',
    'Security',
    'CCTV',
    'Water supply',
    'Power backup',
    "Children's play area",
  ],
  plot: [
    'Blacktop road',
    'Street lights',
    'Water connection',
    'Drainage',
    'Security',
    'Gated layout',
    'Park',
    'Avenue trees',
  ],
  commercial: [
    'Lift',
    'Power backup',
    'Security',
    'CCTV',
    'Parking',
    'Fire safety',
    'Access control',
  ],
  farmland: [
    'Borewell',
    'Open well',
    'Irrigation',
    'Fencing',
    'Road access',
    'Electricity connection',
  ],
};

export function inferPropertyType(categoryName?: string, categoryId?: string): PropertyType {
  const key = `${categoryName || ''} ${categoryId || ''}`.toLowerCase();
  if (key.includes('apartment')) return 'apartment';
  if (key.includes('villa')) return 'villa';
  if (key.includes('house')) return 'independent_house';
  if (key.includes('plot') || key.includes('land')) return 'plot';
  if (key.includes('commercial')) return 'commercial';
  if (key.includes('farm')) return 'farmland';
  return 'villa';
}
