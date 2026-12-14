// Buttons: at least 48 × 48 (R04) and always a name a screen reader can say (R21).
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon, type IconName } from './icons';

type Kind = 'primary' | 'gold' | 'quiet';

export function Button({
  kind = 'quiet',
  icon,
  children,
  className = '',
  type = 'button',
  ...rest
}: { kind?: Kind; icon?: IconName; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={`btn btn-${kind} ${className}`.trim()} {...rest}>
      {icon && <Icon name={icon} size={22} />}
      <span>{children}</span>
    </button>
  );
}

/** A round button with only an icon: `label` is required and becomes its spoken name. */
export function IconButton({
  icon,
  label,
  className = '',
  type = 'button',
  ...rest
}: { icon: IconName; label: string } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label' | 'children'>) {
  return (
    <button type={type} className={`ibtn ${className}`.trim()} aria-label={label} title={label} {...rest}>
      <Icon name={icon} />
    </button>
  );
}
