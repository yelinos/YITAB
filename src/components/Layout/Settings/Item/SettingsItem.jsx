function Row(props) {
  const classes = `${props.final ? 'settingsRow settingsNoBorder' : 'settingsRow'} ${props.inactive ? 'preferencesInactive' : ''}`;
  return <div className={classes}>{props.children}</div>;
}

function Content(props) {
  return (
    <div className="content">
      <span className="title">{props.title}</span>
      {props.subtitle ? <span className="subtitle">{props.subtitle}</span> : null}
    </div>
  );
}

function Action(props) {
  return <div className="action">{props.children}</div>;
}

export { Row, Content, Action };
