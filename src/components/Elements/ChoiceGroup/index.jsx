import { Button } from '../Button';

function ChoiceGroup({
  options, value, onChange, className = '', itemClassName = '',
  variant = 'option', label, disabled = false,
}) {
  return (
    <div className={`ui-choice-group ${className}`.trim()} role="group" aria-label={label}>
      {options.map((option) => (
        <Button
          key={option.value}
          variant={variant}
          className={typeof itemClassName === 'function' ? itemClassName(option) : itemClassName}
          active={option.value === value}
          disabled={disabled || option.disabled}
          aria-label={option.ariaLabel}
          icon={option.icon}
          onClick={() => onChange(option.value)}
        >
          {option.content ?? option.label}
        </Button>
      ))}
    </div>
  );
}

export { ChoiceGroup as default, ChoiceGroup };
