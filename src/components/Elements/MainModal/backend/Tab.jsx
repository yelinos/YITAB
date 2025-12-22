import variables from 'config/variables';
import { memo } from 'react';
import { getIconElement, DIVIDER_LABELS } from '../constants/tabConfig';

function Tab({ label, currentTab, onClick, navbarTab }) {
  // Get the icon element for this label
  const iconElement = getIconElement(label, variables);

  // Determine if this label should have a divider after it
  const hasDivider = DIVIDER_LABELS.some((key) => variables.getMessage(key) === label);

  // Build className
  const baseClass = navbarTab ? 'navbar-item' : 'tab-list-item';
  const activeClass = navbarTab ? 'navbar-item-active' : 'tab-list-active';
  const className = `${baseClass}${currentTab === label ? ` ${activeClass}` : ''}`;

  return (
    <>
      <button className={className} onClick={() => onClick(label)}>
        {iconElement} <span>{label}</span>
      </button>
      {hasDivider && <hr />}
    </>
  );
}

export default memo(Tab);
