import { CopyPlus, Fish, Shield, ShieldCheck, Waves } from 'lucide-react';
import type { PowerUpId } from '../lib/constants';

export function PowerIcon({ id, className = 'h-5 w-5 shrink-0' }: { id: PowerUpId; className?: string }) {
  switch (id) {
    case 'immunity':
      return <ShieldCheck className={className} aria-hidden="true" />;
    case 'any':
      return <Fish className={className} aria-hidden="true" />;
    case 'shield':
      return <Shield className={className} aria-hidden="true" />;
    case 'move':
      return <Waves className={className} aria-hidden="true" />;
    case 'twin':
      return <CopyPlus className={className} aria-hidden="true" />;
  }
}
