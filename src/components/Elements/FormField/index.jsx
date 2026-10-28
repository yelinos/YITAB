function FormField({ label, className = '', children, ...props }) {
  return <label {...props} className={`ui-form-field ${className}`.trim()}>
    {label ? <span className="ui-form-field-label">{label}</span> : null}
    {children}
  </label>;
}

export { FormField as default, FormField };
