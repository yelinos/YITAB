import { useId, useContext } from 'react';
import { ControlLabelContext } from './ControlLabelContext';

function Row({ final, inactive, className, children, ...props }) {
  const labelId = useId();
  const classes = `${final ? 'settingsRow settingsNoBorder' : 'settingsRow'} ${inactive ? 'preferencesInactive' : ''} ${className || ''}`;
  return <ControlLabelContext.Provider value={labelId}><div className={classes} {...props}>{children}</div></ControlLabelContext.Provider>;
}

function Content(props) {
  const labelId = useContext(ControlLabelContext);
  return (
    <div className="content">
      <span className="title" id={labelId}>{props.title}</span>
      {props.subtitle ? <span className="subtitle">{props.subtitle}</span> : null}
    </div>
  );
}

function Action(props) {
  return <div className="action">{props.children}</div>;
}

export { Row, Content, Action };
