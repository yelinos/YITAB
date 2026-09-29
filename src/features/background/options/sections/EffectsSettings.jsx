import { local as localStorage } from 'utils/storage';
import variables from 'config/variables';
import { useState, useEffect, useCallback } from 'react';
import { Slider } from 'components/Form/Settings';
import values from 'utils/data/slider_values.json';
import EventBus from 'utils/eventbus';
import { EVENT, REFRESH_CATEGORY } from 'config/events';
import { backgroundImageEffects } from '../optionTypes';
import { FILTER_DEFAULTS, parseFilterList, resolveIsDarkTheme } from '../../api/backgroundUtils';

const FILTERS_STORAGE_KEY = 'backgroundFilters';
const LEGACY_FILTER_KEY = 'backgroundFilter';
const LEGACY_AMOUNT_KEY = 'backgroundFilterAmount';
const FILTER_AMOUNT_PREFIX = 'backgroundFilterAmount.';

const getInitialSelectedFilters = () => {
  const stored = localStorage.get(FILTERS_STORAGE_KEY);
  if (stored !== null) {
    return parseFilterList(stored);
  }
  const legacyFilter = localStorage.get(LEGACY_FILTER_KEY);
  if (legacyFilter && legacyFilter !== 'none') {
    return [legacyFilter];
  }
  return [];
};

const EffectsSettings = () => {
  const [selectedFilters, setSelectedFilters] = useState(getInitialSelectedFilters);
  const [isDarkTheme, setIsDarkTheme] = useState(resolveIsDarkTheme);

  useEffect(() => {
    const stored = localStorage.get(FILTERS_STORAGE_KEY);
    if (stored !== null) {
      return;
    }
    const legacyFilter = localStorage.get(LEGACY_FILTER_KEY);
    const legacyAmount = localStorage.get(LEGACY_AMOUNT_KEY);
    if (!legacyFilter || legacyFilter === 'none') {
      return;
    }
    localStorage.setObject(FILTERS_STORAGE_KEY, [legacyFilter]);
    if (legacyAmount == null) {
      return;
    }
    const amountKey = `${FILTER_AMOUNT_PREFIX}${legacyFilter}`;
    if (localStorage.get(amountKey) == null) {
      localStorage.set(amountKey, legacyAmount);
    }
  }, []);

  useEffect(() => {
    const handleRefresh = (category) => {
      if (category === REFRESH_CATEGORY.OTHER || typeof category === 'undefined') {
        setIsDarkTheme(resolveIsDarkTheme());
      }
    };

    EventBus.on(EVENT.REFRESH, handleRefresh);
    return () => EventBus.off(EVENT.REFRESH, handleRefresh);
  }, []);

  const filters = backgroundImageEffects.filter((f) => f.value !== 'none');
  const selectLabel = variables.getMessage('modals.main.settings.buttons.select') || 'Select';
  const selectedLabel = variables.getMessage('modals.main.settings.buttons.selected') || 'Selected';

  const toggleFilter = useCallback((value) => {
    setSelectedFilters((prev) => {
      const isSelected = prev.includes(value);
      const next = isSelected ? prev.filter((item) => item !== value) : [...prev, value];
      localStorage.setObject(FILTERS_STORAGE_KEY, next);
      EventBus.emitBuffered(EVENT.REFRESH, REFRESH_CATEGORY.BACKGROUND_EFFECT);
      return next;
    });
  }, []);

  const brightnessKey = isDarkTheme ? 'brightnessDark' : 'brightness';
  const brightnessDefault = isDarkTheme ? '70' : '90';

  return (
    <div className="effects-page-container">
      {/* Blur Slider */}
      <Slider
        title={variables.getMessage('modals.main.settings.sections.background.effects.blur')}
        name="blur"
        min="0"
        max="100"
        default="0"
        display="%"
        marks={values.background}
        category="backgroundeffect"
        element="#backgroundImage"
        liveUpdate={true}
        autoHideSettings={true}
        compact={true}
      />

      {/* Brightness Slider */}
      <Slider
        key={brightnessKey}
        title={variables.getMessage(
          'modals.main.settings.sections.background.effects.brightness',
        )}
        name={brightnessKey}
        min="0"
        max="100"
        default={brightnessDefault}
        display="%"
        marks={values.background}
        category="backgroundeffect"
        element="#backgroundImage"
        liveUpdate={true}
        autoHideSettings={true}
        compact={true}
      />

      <div className="effects-section-title">
        {variables.getMessage('modals.main.settings.sections.background.effects.filters.title')}
      </div>

      {filters.map((filter) => {
        const isSelected = selectedFilters.includes(filter.value);
        return (
          <Slider
            key={filter.value}
            title={filter.text}
            name={`${FILTER_AMOUNT_PREFIX}${filter.value}`}
            min="0"
            max="100"
            default={FILTER_DEFAULTS[filter.value] ?? 100}
            display="%"
            marks={values.background}
            category="backgroundeffect"
            element="#backgroundImage"
            liveUpdate={true}
            autoHideSettings={true}
            compact={true}
            selectable={true}
            selected={isSelected}
            onSelectToggle={() => toggleFilter(filter.value)}
            selectLabel={selectLabel}
            selectedLabel={selectedLabel}
            disabled={!isSelected}
          />
        );
      })}

    </div>
  );
};

export default EffectsSettings;
