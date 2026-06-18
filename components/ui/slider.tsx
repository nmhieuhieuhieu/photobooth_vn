'use client';

import * as React from 'react';

type SliderProps = {
  className?: string;
  value?: number[];
  min?: number;
  max?: number;
  step?: number;
  onValueChange?: (value: number[]) => void;
};

export function Slider({
  className,
  value = [0],
  min = 0,
  max = 100,
  step = 1,
  onValueChange,
}: SliderProps) {
  const currentValue = value[0] ?? min;

  return (
    <input
      type='range'
      min={min}
      max={max}
      step={step}
      value={currentValue}
      onChange={(event) => onValueChange?.([Number(event.target.value)])}
      className={[
        'h-2 w-full cursor-pointer appearance-none rounded-full bg-fuchsia-100 accent-fuchsia-600',
        className ?? '',
      ].join(' ')}
    />
  );
}
