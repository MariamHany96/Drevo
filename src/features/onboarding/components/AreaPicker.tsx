import { useEffect, useRef, useState } from 'react';
import { AppText, ErrorText, Icon } from '@components/index';
import { CANONICAL_EGYPT_REGIONS } from '@core/booking/areaMatcher';
import { translate } from '@helpers/translate';

interface AreaPickerProps { chosen: string[]; onToggle: (area: string) => void; error?: string | null; isRtl: boolean; testIds?: { button: string; menu: string; option: string } }

/** A list that opens under the field. Several areas can be chosen, and each can be taken away again from the field itself. */
export function AreaPicker({ chosen, onToggle, error, isRtl, testIds }: AreaPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isOpen) return;
    const outside = (e: MouseEvent | TouchEvent) => { if (!box.current?.contains(e.target as Node)) setIsOpen(false); };
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsOpen(false); };
    document.addEventListener('mousedown', outside);
    document.addEventListener('touchstart', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('mousedown', outside);
      document.removeEventListener('touchstart', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [isOpen]);
  const nameOf = (area: string) => { const region = CANONICAL_EGYPT_REGIONS.find((r) => r.en === area); return region ? (isRtl ? region.ar : region.en) : area; };

  return (
    <>
      <div ref={box} className="relative">
        <button type="button" data-testid={testIds?.button} aria-expanded={isOpen} onClick={() => setIsOpen((v) => !v)}
          className={`w-full min-h-[54px] px-3.5 py-2.5 rounded-tile border bg-white text-start flex items-center justify-between gap-2 transition-colors cursor-pointer ${isOpen ? 'border-cobalt ring-4 ring-cobalt-border/50' : error ? 'border-crimson' : 'border-border-strong hover:border-cobalt/60'}`}>
          <span className="flex-1 min-w-0 flex flex-wrap items-center gap-1.5">
            {chosen.length === 0
              ? <span className="flex items-center gap-1.5"><Icon name="mapPin" color="inkMuted" /><AppText text={translate('register.chooseAreas')} size="bodyLarge" color="inkMuted" lineHeight={22} /></span>
              : chosen.map((area) => (
                <span key={area} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-selected border border-cobalt text-cobalt">
                  <AppText text={nameOf(area)} weight="bold" color="cobalt" lineHeight={22} />
                  <span role="button" tabIndex={0} aria-label={translate('register.removeArea')} className="w-4 h-4 rounded-full hover:bg-cobalt/15 inline-flex items-center justify-center cursor-pointer"
                    onClick={(e) => { e.stopPropagation(); onToggle(area); }}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); e.preventDefault(); onToggle(area); } }}>
                    <Icon name="close" size="tiny" />
                  </span>
                </span>
              ))}
          </span>
          <span className={`shrink-0 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}><Icon name="chevronDown" size="xlarge" color={isOpen ? 'cobalt' : 'inkMuted'} /></span>
        </button>
        {isOpen && (
          <div data-testid={testIds?.menu} className="mt-2 p-2 rounded-tile bg-white border border-border-strong shadow-[0_14px_32px_-12px_rgba(10,18,48,0.22)] space-y-1 max-h-60 overflow-y-auto z-30">
            {CANONICAL_EGYPT_REGIONS.map((region) => {
              const active = chosen.includes(region.en);
              return (
                <button key={region.key} type="button" data-testid={testIds && `${testIds.option}-${region.key}`} aria-pressed={active} onClick={() => { onToggle(region.en); setIsOpen(false); }}
                  className={`w-full min-h-[44px] px-3 py-2 rounded-medium border flex items-center justify-between gap-2 transition-colors cursor-pointer ${active ? 'bg-selected border-cobalt' : 'bg-transparent border-transparent hover:bg-canvas'}`}>
                  <span className="flex items-center gap-2"><Icon name="mapPin" color={active ? 'cobalt' : 'inkMuted'} /><AppText text={isRtl ? region.ar : region.en} size="label" weight="bold" color={active ? 'cobalt' : 'ink'} lineHeight={22} /></span>
                  <span className={`w-5 h-5 rounded-[6px] border flex items-center justify-center shrink-0 ${active ? 'bg-cobalt border-cobalt' : 'bg-white border-border-strong'}`}>{active && <Icon name="check" size="small" strokeWidth={2.6} color="white" />}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
      {error && <ErrorText text={error} />}
    </>
  );
}
