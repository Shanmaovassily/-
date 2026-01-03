import React from 'react';
import { Ripple } from '../types';

interface RippleEffectProps {
  ripples: Ripple[];
}

export const RippleEffect: React.FC<RippleEffectProps> = ({ ripples }) => {
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {ripples.map((ripple) => (
        <span
          key={ripple.id}
          className="absolute animate-ping rounded-full bg-white opacity-75"
          style={{
            left: ripple.x - 50, // Center the 100px ripple
            top: ripple.y - 50,
            width: 100,
            height: 100,
            animationDuration: '600ms',
          }}
        />
      ))}
    </div>
  );
};