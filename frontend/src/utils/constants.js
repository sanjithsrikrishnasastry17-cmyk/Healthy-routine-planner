import { Moon, Droplets, Footprints, Coffee } from 'lucide-react';

export const CATEGORY_LIST = ['sleep', 'hydration', 'movement', 'break'];

export const CATEGORIES = {
  sleep: { key: 'sleep', label: 'Sleep', icon: Moon, color: 'var(--c-sleep)', text: 'text-sleep', soft: 'bg-sleep/12', unit: 'hours', unitShort: 'h', path: '/app/sleep', step: 0.25, goalHint: 'e.g. hours you want to sleep' },
  hydration: { key: 'hydration', label: 'Hydration', icon: Droplets, color: 'var(--c-hydration)', text: 'text-hydration', soft: 'bg-hydration/12', unit: 'ml', unitShort: 'ml', path: '/app/hydration', step: 50, goalHint: 'e.g. millilitres of water' },
  movement: { key: 'movement', label: 'Movement', icon: Footprints, color: 'var(--c-movement)', text: 'text-movement', soft: 'bg-movement/12', unit: 'min', unitShort: 'min', path: '/app/movement', step: 5, goalHint: 'e.g. minutes of movement' },
  break: { key: 'break', label: 'Breaks', icon: Coffee, color: 'var(--c-break)', text: 'text-break', soft: 'bg-break/12', unit: 'min', unitShort: 'min', path: '/app/breaks', step: 5, goalHint: 'e.g. minutes of breaks' },
};

export const ACTIVITIES = [
  { value: 'walking', label: 'Walking' }, { value: 'running', label: 'Running' }, { value: 'stretching', label: 'Stretching' },
  { value: 'cycling', label: 'Cycling' }, { value: 'yoga', label: 'Yoga' }, { value: 'strength', label: 'Strength' },
  { value: 'swimming', label: 'Swimming' }, { value: 'other', label: 'Other' },
];

export const MAX_DAILY = { sleep: 24, hydration: 20000, movement: 1440, break: 1440 };

export const DISCLAIMER = 'HealthyRoutine Planner is a personal routine-consistency tool. It does not provide medical advice, diagnoses or recommended targets — every goal is chosen by you.';
