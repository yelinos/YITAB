import { forwardRef } from 'react';
import Tooltip from '../Tooltip/Tooltip';

const LEGACY_TYPES = {
  settings: ['btn-settings', 'secondary'],
  secondary: ['btn-secondary', 'ghost'],
  icon: ['btn-icon', 'icon'],
  navigation: ['btn-navigation', 'secondary'],
  collection: ['btn-collection', 'secondary'],
  linkIconButton: ['btn-icon', 'icon'],
  linkButton: ['btn-settings', 'secondary'],
};

// 保留旧的外观 type 接口，同时让原生 type、ARIA、键盘事件和 ref 完整透传。
const Button = forwardRef(function Button({
  icon, label, children, type, variant, size = 'normal', className = '',
  iconPlacement, active, disabled, tooltipTitle, tooltipKey,
  href, target, rel, onClick, ...props
}, ref) {
  const legacy = LEGACY_TYPES[type];
  const appearance = variant || legacy?.[1] || (className ? 'contextual' : 'secondary');
  const legacyClass = legacy?.[0] || (!variant && !className ? 'btn-default' : '');
  const classes = [
    'ui-button', legacyClass, className,
    iconPlacement === 'right' ? 'flowReverse' : '',
    active ? `active ${legacyClass ? `${legacyClass}-active` : ''}` : '',
  ].filter(Boolean).join(' ');
  const isLink = href !== undefined || type === 'linkButton' || type === 'linkIconButton';
  const Tag = isLink ? 'a' : 'button';
  const linkTarget = target || (type === 'linkIconButton' ? '_blank' : undefined);
  const nativeProps = isLink ? {
    href: disabled ? undefined : href,
    target: linkTarget,
    rel: rel || (linkTarget === '_blank' ? 'noopener noreferrer' : undefined),
    'aria-disabled': disabled || undefined,
    tabIndex: disabled ? -1 : props.tabIndex,
  } : {
    type: ['button', 'submit', 'reset'].includes(type) ? type : 'button',
    disabled,
  };
  const control = (
    <Tag
      {...props}
      {...nativeProps}
      ref={ref}
      className={classes}
      data-ui-variant={appearance}
      data-ui-size={size}
      aria-pressed={props['aria-pressed'] ?? active}
      aria-label={props['aria-label'] ?? (appearance === 'icon' ? tooltipTitle : undefined)}
      onClick={disabled ? undefined : onClick}
    >
      {icon}
      {children ?? label}
    </Tag>
  );
  return tooltipTitle ? <Tooltip title={tooltipTitle} key={tooltipKey}>{control}</Tooltip> : control;
});

const IconButton = forwardRef(function IconButton(props, ref) {
  return <Button variant="icon" {...props} ref={ref} />;
});

export { Button as default, Button, IconButton };
