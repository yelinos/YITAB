import { useState, useEffect } from 'react';
import Tab from './Tab';
import ReminderInfo from '../components/ReminderInfo';
import ErrorBoundary from '../../../../features/misc/modals/ErrorBoundary';
import { TAB_TYPES } from '../constants/tabConfig';
import EventBus from 'utils/eventbus';
import { reminderEventName } from 'utils/reminder';

const Tabs = ({ children, navbar = false, currentTab: activeTab, onSectionChange, resetToFirst }) => {
  const firstTabLabel = children[0]?.props.label;
  const [currentTab, setCurrentTab] = useState(firstTabLabel);
  const [showReminder, setShowReminder] = useState(localStorage.getItem('showReminder') === 'true');

  const resolvedTab = resetToFirst ? firstTabLabel : currentTab;

  const handleTabClick = (tab) => {
    setCurrentTab(tab);

    // Notify parent of section change
    if (onSectionChange) {
      onSectionChange(tab);
    }
  };

  // Notify parent of initial section on mount
  useEffect(() => {
    if (onSectionChange && resolvedTab) {
      onSectionChange(resolvedTab);
    }
  }, [onSectionChange, resolvedTab]);

  const handleHideReminder = () => {
    localStorage.setItem('showReminder', 'false');
    setShowReminder(false);
  };

  useEffect(() => {
    const handleReminder = (value) => {
      if (typeof value === 'boolean') {
        setShowReminder(value);
        return;
      }
      setShowReminder(localStorage.getItem('showReminder') === 'true');
    };

    EventBus.on(reminderEventName, handleReminder);
    return () => EventBus.off(reminderEventName, handleReminder);
  }, []);

  // Only show sidebar for Settings tab
  const showSidebar = activeTab === TAB_TYPES.SETTINGS;

  return (
    <div
      style={{
        display: 'flex',
        width: '100%',
        minHeight: '100%',
        flexDirection: showSidebar ? 'row-reverse' : 'row',
      }}
    >
      {showSidebar ? (
        <div className="modalSidebar">
          {children.map((tab, index) => (
            <Tab
              key={index}
              currentTab={resolvedTab}
              label={tab.props.label}
              onClick={handleTabClick}
              navbarTab={navbar}
            />
          ))}
          <ReminderInfo isVisible={showReminder} onHide={handleHideReminder} />
        </div>
      ) : null}
      <div className="modalTabContent">
        {children.map((tab, index) => {
          if (tab.props.label !== resolvedTab) {
            return null;
          }

          return (
            <ErrorBoundary key={`error-boundary-${index}`}>{tab.props.children}</ErrorBoundary>
          );
        })}
      </div>
    </div>
  );
};

export default Tabs;
