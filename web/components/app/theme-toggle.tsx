'use client';

import { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import { MonitorIcon, MoonIcon, SunIcon } from '@phosphor-icons/react';

const OPTIONS = [
  { value: 'light', label: 'Light theme', Icon: SunIcon },
  { value: 'dark', label: 'Dark theme', Icon: MoonIcon },
  { value: 'system', label: 'Use system theme', Icon: MonitorIcon },
] as const;

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  // theme is unknown on the server; avoid a pressed-state mismatch
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <div role="group" aria-label="Colour theme" className="flex rounded-md border">
      {OPTIONS.map(({ value, label, Icon }) => {
        const pressed = mounted && theme === value;
        return (
          <button
            key={value}
            type="button"
            aria-label={label}
            aria-pressed={pressed}
            onClick={() => setTheme(value)}
            className="text-muted-foreground aria-pressed:bg-surface aria-pressed:text-foreground grid size-9 cursor-pointer place-items-center first:rounded-l-md last:rounded-r-md"
          >
            <Icon size={16} weight={pressed ? 'bold' : 'regular'} />
          </button>
        );
      })}
    </div>
  );
}
