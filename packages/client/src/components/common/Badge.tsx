interface BadgeProps {
  children?: React.ReactNode;
  label?: string;
  color?: 'blue' | 'green' | 'yellow' | 'red' | 'gray';
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info';
}

import React from 'react';

const colors: Record<string, string> = {
  blue: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  green: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  yellow: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300',
  red: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  gray: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300',
};

const variantMap: Record<string, string> = {
  default: colors['gray']!,
  success: colors['green']!,
  warning: colors['yellow']!,
  danger: colors['red']!,
  info: colors['blue']!,
};

export function Badge({ label, children, color, variant }: BadgeProps) {
  const cls = color ? colors[color] : variantMap[variant ?? 'default'];
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      {children ?? label}
    </span>
  );
}
