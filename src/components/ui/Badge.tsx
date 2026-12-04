'use client';

import React from 'react';
import { cn } from '@/lib/utils';

type BadgeTone = 'blue' | 'charcoal' | 'amber' | 'rose' | 'slate';

const TONE_STYLES: Record<BadgeTone, string> = {
  blue: 'bg-[#EEF4FC] text-[#2863A8] border-[#C5D9F1]',
  charcoal: 'bg-[#101722] text-white border-[#101722]',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  rose: 'bg-rose-50 text-rose-700 border-rose-200',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
};

const STATUS_TONE_MAP: Record<string, BadgeTone> = {
  active: 'blue',
  approved: 'blue',
  completed: 'charcoal',
  converted: 'charcoal',
  healthy: 'blue',
  new: 'blue',
  contacted: 'blue',
  qualified: 'blue',
  scheduled: 'blue',
  'in-progress': 'amber',
  lead: 'blue',
  site_visit: 'amber',
  negotiation: 'amber',
  pending: 'amber',
  draft: 'slate',
  todo: 'slate',
  dormant: 'slate',
  inactive: 'slate',
  sold: 'charcoal',
  medium: 'amber',
  low: 'slate',
  high: 'rose',
  urgent: 'rose',
  lost: 'rose',
  rejected: 'rose',
  cancelled: 'rose',
  'no-show': 'rose',
  suspended: 'rose',
  blacklisted: 'rose',
};

export function StatusBadge({
  status,
  label,
  tone,
  className,
}: {
  status: string;
  label?: string;
  tone?: BadgeTone;
  className?: string;
}) {
  const resolvedTone = tone || STATUS_TONE_MAP[status] || 'slate';
  const display = label || status.replace(/[_-]/g, ' ');

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize whitespace-nowrap',
        TONE_STYLES[resolvedTone],
        className
      )}
    >
      <span
        className={cn(
          'h-1.5 w-1.5 rounded-full',
          resolvedTone === 'blue' && 'bg-[#3478C8]',
          resolvedTone === 'charcoal' && 'bg-[#AEB9C8]',
          resolvedTone === 'amber' && 'bg-amber-500',
          resolvedTone === 'rose' && 'bg-rose-500',
          resolvedTone === 'slate' && 'bg-slate-400'
        )}
      />
      {display}
    </span>
  );
}
