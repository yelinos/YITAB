import variables from 'config/variables';

export function getBackgroundOptionItems() {
  return [
    {
      value: 'custom',
      text: variables.getMessage('modals.main.settings.sections.background.type.custom_image'),
    },
    {
      value: 'colour',
      text: variables.getMessage('modals.main.settings.sections.background.type.custom_colour'),
    },
    {
      value: 'online',
      text: variables.getMessage('modals.main.settings.sections.background.type.online'),
    },
  ];
}
