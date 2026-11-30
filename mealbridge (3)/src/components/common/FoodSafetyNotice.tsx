import { ShieldCheck } from 'lucide-react';

export function FoodSafetyNotice({ message }: { message?: string }) {
  return (
    <div className="border border-[#B9C8AE] bg-[#FAF6EA] rounded-xl p-4 flex items-start gap-3">
      <ShieldCheck className="w-5 h-5 text-[#173D30] shrink-0 mt-0.5" />
      <div className="text-xs text-[#252820]/80 leading-relaxed">
        <span className="font-semibold text-[#173D30] block mb-0.5">
          Food Safety &amp; Handling Responsibility
        </span>
        {message ||
          'Food donors are responsible for providing accurate food information and following applicable food safety and hygiene requirements. MEALBRIDGE helps coordinate food sharing but does not certify food as safe.'}
      </div>
    </div>
  );
}
