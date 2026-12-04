'use client';

import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'green';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-[#3478C8] text-white hover:bg-[#2863A8] active:scale-[0.99] border border-transparent shadow-xs',
  green: 'bg-[#101722] text-white hover:bg-[#1B2532] active:scale-[0.99] border border-transparent shadow-xs',
  secondary: 'bg-[#101722] text-white hover:bg-[#1B2532] active:scale-[0.99] border border-transparent',
  outline: 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:text-[#101722]',
  ghost: 'bg-transparent text-slate-600 border border-transparent hover:bg-slate-100 hover:text-[#101722]',
  danger: 'bg-rose-600 text-white hover:bg-rose-700 border border-transparent',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-9 px-4 text-sm rounded-lg gap-2',
  lg: 'h-10 px-5 text-sm rounded-xl gap-2',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  children,
  className,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3478C8] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className
      )}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {children}
    </button>
  );
}
