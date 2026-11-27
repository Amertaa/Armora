import { Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { fill, useCopy } from '../../hooks/useCopy';

export function QuantityStepper({
  name,
  value,
  max,
  onChange,
}: {
  name: string;
  value: number;
  max: number;
  onChange: (next: number) => void;
}) {
  const { t } = useCopy();
  return (
    <fieldset
      className="quantity-stepper"
      aria-label={`${t.cart.quantity}: ${name}`}
    >
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={fill(t.cart.decrease, { name })}
        onClick={() => onChange(value - 1)}
      >
        <Minus />
      </Button>
      <output aria-live="polite">{value}</output>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={fill(t.cart.increase, { name })}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        <Plus />
      </Button>
    </fieldset>
  );
}
