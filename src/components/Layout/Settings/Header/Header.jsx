import { Children, useReducer } from 'react';
import {
  MdOutlineKeyboardArrowRight,
} from 'react-icons/md';
import { Switch as SwitchUI } from '@mui/material';
import EventBus from 'utils/eventbus';
import { showReminderIfMissing } from 'utils/reminder';
import { local as localStorage } from 'utils/storage';

export const CustomActions = ({ children }) => {
  return children;
};

const VisibilityToggle = ({ isVisible, onToggle }) => (
  <SwitchUI
    checked={isVisible}
    onChange={onToggle}
    size="small"
  />
);

function Header(props) {
  const {
    setting: settingKey,
    element,
    category,
    title,
    secondaryTitle,
    goBack,
    visibilityToggle,
    hideTitle,
    children,
  } = props;
  const [, forceRender] = useReducer((value) => value + 1, 0);
  const settingValue = settingKey ? localStorage.get(settingKey) === 'true' : false;
  const hasActions = visibilityToggle || Children.count(children) > 0;

  if (hideTitle && !hasActions) {
    return null;
  }

  const changeSetting = () => {
    if (!settingKey) {
      return;
    }

    const toggle = localStorage.get(settingKey) === 'true';
    localStorage.set(settingKey, !toggle);
    forceRender();

    EventBus.emit('toggle', settingKey);

    if (showReminderIfMissing(element)) {
      return;
    }

    EventBus.emitBuffered('refresh', category);
  };

  return (
    <div className="modalHeader">
      {!hideTitle ? (
        <span className="mainTitle">
          {secondaryTitle && (
            <>
              <span className="backTitle" onClick={goBack}>
                {title}
              </span>
              <MdOutlineKeyboardArrowRight />
            </>
          )}
          {secondaryTitle || title}
        </span>
      ) : null}
      <div className="headerActions">
        {visibilityToggle && <VisibilityToggle isVisible={settingValue} onToggle={changeSetting} />}
        {children}
      </div>
    </div>
  );
}

export { Header as default, Header };
