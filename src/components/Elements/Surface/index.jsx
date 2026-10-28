function Surface({ as = 'div', variant = 'card', className = '', active, children, ...props }) {
  const Tag = as;
  return <Tag {...props} className={`ui-surface ${className}`.trim()} data-ui-surface={variant} data-ui-selected={active}>{children}</Tag>;
}

export { Surface as default, Surface };
