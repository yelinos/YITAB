import { createElement } from 'react';
import {
  MdOutlinePhoto,
  MdSearch,
  MdFormatPaint,
  MdTranslate,
  MdOutlineSettings,
} from 'react-icons/md';

export const TAB_TYPES = {
  SETTINGS: 'settings',
};

export const getIconElement = (label, variables) => {
  const iconMap = {
    [variables.getMessage('modals.main.settings.sections.background.title')]: MdOutlinePhoto,
    [variables.getMessage('modals.main.settings.sections.search.title')]: MdSearch,
    [variables.getMessage('modals.main.settings.sections.appearance.title')]: MdFormatPaint,
    [variables.getMessage('modals.main.settings.sections.language.title')]: MdTranslate,
    [variables.getMessage('modals.main.settings.sections.advanced.title')]: MdOutlineSettings,
  };

  const IconComponent = iconMap[label];
  return IconComponent ? createElement(IconComponent) : null;
};

export const DIVIDER_LABELS = [];
