import { useId, useContext } from 'react';
import { ControlLabelContext } from './ControlLabelContext';

function Row({ final, inactive, className, children, ...props }) {
  const labelId = useId();
  const classes = `${final ? 'settingsRow settingsNoBorder' : 'settingsRow'} ${inactive ? 'preferencesInactive' : ''} ${className || ''}`;
  return <ControlLabelContext.Provider value={labelId}><div className={classes} {...props}>{children}</div></ControlLabelContext.Provider>;
}

function Content({ title }) {
  const labelId = useContext(ControlLabelContext);
  return (
    <div className="content">
      <span className="title" id={labelId}>{title}</span>
    </div>
  );
}

function Action(props) {
  return <div className="action">{props.children}</div>;
}

export { Row, Content, Action };
