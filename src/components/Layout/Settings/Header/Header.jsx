import { useReducer } from 'react';
import {
  MdOutlineVisibilityOff,
  MdOutlineVisibility,
  MdOutlineKeyboardArrowRight,
} from 'react-icons/md';
import EventBus from 'utils/eventbus';
import { Button } from 'components/Elements';
import { showReminderIfMissing } from 'utils/reminder';
import variables from 'config/variables';

export const CustomActions = ({ children }) => {
  return children;
};

const VisibilityToggle = ({ isVisible, onToggle }) => (
  <Button
    type="settings"
    onClick={onToggle}
    icon={isVisible ? <MdOutlineVisibilityOff /> : <MdOutlineVisibility />}
    label={
      isVisible
        ? variables.getMessage('modals.main.settings.sections.header.hide') || 'Hide'
        : variables.getMessage('modals.main.settings.sections.header.show') || 'Show'
    }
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
    children,
  } = props;
  const [, forceRender] = useReducer((value) => value + 1, 0);
  const settingValue = settingKey ? localStorage.getItem(settingKey) === 'true' : false;

  const changeSetting = () => {
    if (!settingKey) {
      return;
    }

    const toggle = localStorage.getItem(settingKey) === 'true';
    localStorage.setItem(settingKey, !toggle);
    forceRender();

    EventBus.emit('toggle', settingKey);

    if (showReminderIfMissing(element)) {
      return;
    }

    EventBus.emit('refresh', category);
  };

  return (
    <div className="modalHeader">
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
      <div className="headerActions">
        {visibilityToggle && <VisibilityToggle isVisible={settingValue} onToggle={changeSetting} />}
        {children}
      </div>
    </div>
  );
}

export { Header as default, Header };
