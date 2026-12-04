'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export function Card({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_3px_rgba(16,23,34,0.03)] transition-colors',
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5',
        className
      )}
    >
      <div>
        <h3 className="text-sm font-semibold text-[#101722]">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
      </div>
      {action && <div className="flex items-center gap-2">{action}</div>}
    </div>
  );
}

export function KpiCard({
  label,
  value,
  subtext,
  icon,
  accent = 'blue',
}: {
  label: string;
  value: string | number;
  subtext?: string;
  icon: React.ReactNode;
  accent?: 'blue' | 'charcoal' | 'amber' | 'slate';
}) {
  return (
    <Card className="p-5 hover:border-slate-300/90">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight text-[#101722] tabular-nums">
            {value}
          </p>
          {subtext && <p className="mt-1 text-xs leading-relaxed text-slate-500">{subtext}</p>}
        </div>
        <div
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border',
            accent === 'blue' && 'bg-[#EEF4FC] text-[#3478C8] border-[#C5D9F1]',
            accent === 'charcoal' && 'bg-[#101722] text-white border-[#101722]',
            accent === 'amber' && 'bg-amber-50 text-amber-700 border-amber-200',
            accent === 'slate' && 'bg-slate-50 text-slate-700 border-slate-200'
          )}
        >
          {icon}
        </div>
      </div>
    </Card>
  );
}
