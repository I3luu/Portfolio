/* Preview only: lets Brandon compare heading fonts. Remove before this goes live. */
export type FontKey = 'sans' | 'serif' | 'wide';
export const fonts: Record<FontKey, { label: string; family?: string; weight?: number; spacing?: number }> = {
  sans: { label: 'Clean', family: "'Red Hat Display', sans-serif", weight: 900 },
  serif: { label: 'Elegant', family: "'Bodoni Moda', serif", weight: 700 },
  wide: { label: 'Wide' },
};
export function FontPicker({ value, onChange }: { value: FontKey; onChange: (f: FontKey) => void }) {
  return (
    <div role="group" aria-label="Heading font" className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-xl bg-paper p-1.5 text-[15px] whitespace-nowrap text-ink shadow-2xl">
      <span className="px-2 font-semibold">Font</span>
      {(Object.keys(fonts) as FontKey[]).map((k) => (
        <button key={k} id={`font-${k}`} aria-pressed={value === k} onClick={() => onChange(k)} className="min-h-11 cursor-pointer rounded-lg px-4 font-semibold aria-pressed:bg-ink aria-pressed:text-paper">
          {fonts[k].label}
        </button>
      ))}
    </div>
  );
}
