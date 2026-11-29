/** ロゴ: 左上にリングの穴があいた、すみれ色の単語カード */
export default function Logo() {
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden className="relative h-6 w-[30px] -rotate-6 rounded-[5px] bg-brand-600">
        <i className="absolute left-[5px] top-[5px] h-[7px] w-[7px] rounded-full bg-white" />
      </span>
      <span className="text-[19px] font-black tracking-tight text-ink">eigoquest</span>
    </span>
  );
}

/** カードの左上の穴（飾り） */
export function CardHole({ className = 'border-slate-200' }: { className?: string }) {
  return <i aria-hidden className={`absolute left-3.5 top-3.5 h-3.5 w-3.5 rounded-full border-2 bg-white ${className}`} />;
}
