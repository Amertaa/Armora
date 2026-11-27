import { Fragment } from 'react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { Language } from '../hooks/useLanguage';

const languages = ['id', 'en'] as const satisfies readonly Language[];

export function LanguageSwitch({
  language,
  onChange,
  label,
}: {
  language: Language;
  onChange: (language: Language) => void;
  label: string;
}) {
  return (
    <ToggleGroup
      spacing={0}
      value={[language]}
      onValueChange={(value) => {
        // Single-select: ignore the "unpress" of the active language.
        const next = languages.find((code) => code === value[0]);
        if (next) onChange(next);
      }}
      className="language-switch"
      aria-label={label}
    >
      {languages.map((code, index) => (
        <Fragment key={code}>
          {index > 0 && (
            <span className="language-divider" aria-hidden="true">
              /
            </span>
          )}
          <ToggleGroupItem value={code} className="language-button" lang={code}>
            {code.toUpperCase()}
          </ToggleGroupItem>
        </Fragment>
      ))}
    </ToggleGroup>
  );
}
