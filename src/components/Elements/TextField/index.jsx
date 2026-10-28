import { forwardRef } from 'react';

const TextField = forwardRef(function TextField({
  as = 'input', type = 'text', variant = 'standard', className = '', children, style, ...props
}, ref) {
  const Tag = as;
  let fieldStyle = style;
  if (as === 'input' && type === 'range') {
    const min = Number(props.min ?? 0);
    const max = Number(props.max ?? 100);
    const value = Number(props.value ?? props.defaultValue ?? (min + max) / 2);
    const progress = max > min && Number.isFinite(value)
      ? Math.max(0, Math.min(100, (value - min) * 100 / (max - min))) : 0;
    fieldStyle = { '--ui-range-progress': `${progress}%`, ...style };
  }
  return (
    <Tag
      {...props}
      {...(as === 'input' ? { type } : {})}
      ref={ref}
      style={fieldStyle}
      className={`ui-field ${className}`.trim()}
      data-ui-field={as === 'input' ? type : as}
      data-ui-variant={variant}
    >
      {children}
    </Tag>
  );
});

export { TextField as default, TextField };
