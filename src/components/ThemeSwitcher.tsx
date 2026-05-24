import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Palette, Check } from 'lucide-react';

export type ThemePreset = {
  id: string;
  label: string;
  primary: string; // HSL triple
  accent: string;
  swatch: string; // hex preview
};

export const THEME_PRESETS: ThemePreset[] = [
  { id: 'navy',    label: 'Navy',    primary: '217 60% 28%', accent: '217 45% 40%', swatch: '#1e3a8a' },
  { id: 'emerald', label: 'Emerald', primary: '160 70% 30%', accent: '160 55% 42%', swatch: '#059669' },
  { id: 'purple',  label: 'Purple',  primary: '265 55% 38%', accent: '265 45% 50%', swatch: '#7c3aed' },
  { id: 'rose',    label: 'Rose',    primary: '345 70% 42%', accent: '345 55% 55%', swatch: '#e11d48' },
  { id: 'amber',   label: 'Amber',   primary: '32 80% 40%',  accent: '32 70% 52%',  swatch: '#d97706' },
  { id: 'teal',    label: 'Teal',    primary: '188 75% 30%', accent: '188 60% 42%', swatch: '#0e7490' },
];

const STORAGE_KEY = 'app_theme_preset';

export const applyTheme = (id: string) => {
  const preset = THEME_PRESETS.find(p => p.id === id) || THEME_PRESETS[0];
  const root = document.documentElement;
  root.style.setProperty('--primary', preset.primary);
  root.style.setProperty('--accent', preset.accent);
  root.style.setProperty('--sidebar-primary', preset.primary);
  root.style.setProperty('--sidebar-accent', preset.accent);
  root.style.setProperty('--ring', preset.primary);
  localStorage.setItem(STORAGE_KEY, id);
};

export const initTheme = () => {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) applyTheme(saved);
};

const ThemeSwitcher = () => {
  const [current, setCurrent] = useState<string>(() => localStorage.getItem(STORAGE_KEY) || 'navy');

  useEffect(() => { applyTheme(current); }, [current]);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full" title="Theme">
          <Palette className="w-4 h-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-56 p-3" align="end">
        <p className="text-xs font-semibold mb-2 text-muted-foreground">Theme color</p>
        <div className="grid grid-cols-3 gap-2">
          {THEME_PRESETS.map(p => (
            <button
              key={p.id}
              onClick={() => setCurrent(p.id)}
              className="relative aspect-square rounded-lg ring-2 ring-transparent hover:ring-foreground/30 transition-all"
              style={{ background: p.swatch }}
              title={p.label}
            >
              {current === p.id && <Check className="w-5 h-5 text-white absolute inset-0 m-auto drop-shadow" />}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default ThemeSwitcher;
