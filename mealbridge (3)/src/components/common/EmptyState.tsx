import type { LucideIcon } from 'lucide-react';
import React from 'react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="border border-[#B9C8AE]/70 bg-[#FAF6EA] rounded-2xl p-10 text-center flex flex-col items-center">
      <div className="w-12 h-12 rounded-xl bg-[#173D30]/8 text-[#173D30] flex items-center justify-center mb-4">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="font-serif text-xl font-semibold text-[#173D30]">{title}</h3>
      <p className="text-sm text-[#252820]/70 max-w-md mt-2 leading-relaxed">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
