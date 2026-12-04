import type { InputHTMLAttributes } from 'react';

export function Checkbox({ label, ...input }: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { label: string }) {
  return <label className="ui-checkbox"><input {...input} type="checkbox" /><span>{label}</span></label>;
}
