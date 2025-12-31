import variables from 'config/variables';
import { useState, useEffect, useCallback } from 'react';
import { Slider } from 'components/Form/Settings';
import values from 'utils/data/slider_values.json';
import EventBus from 'utils/eventbus';
import { backgroundImageEffects } from '../optionTypes';

const FILTERS_STORAGE_KEY = 'backgroundFilters';
const LEGACY_FILTER_KEY = 'backgroundFilter';
const LEGACY_AMOUNT_KEY = 'backgroundFilterAmount';
const FILTER_AMOUNT_PREFIX = 'backgroundFilterAmount.';
const FILTER_DEFAULTS = {
  grayscale: 0,
  sepia: 0,
  invert: 0,
  saturate: 100,
  contrast: 100,
};

const parseFilterList = (value) => {
  if (!value) {
    return [];
  }
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) {
      return parsed.filter(Boolean);
    }
  } catch {}
  return [];
};

const getInitialSelectedFilters = () => {
  const stored = localStorage.getItem(FILTERS_STORAGE_KEY);
  if (stored !== null) {
    return parseFilterList(stored);
  }
  const legacyFilter = localStorage.getItem(LEGACY_FILTER_KEY);
  if (legacyFilter && legacyFilter !== 'none') {
    return [legacyFilter];
  }
  return [];
};

const resolveIsDarkTheme = () => {
  const storedTheme = localStorage.getItem('theme');
  if (storedTheme === 'dark') {
    return true;
  }
  if (storedTheme === 'light') {
    return false;
  }
  return Boolean(
    window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches,
  );
};

const EffectsSettings = () => {
  const [selectedFilters, setSelectedFilters] = useState(getInitialSelectedFilters);
  const [isDarkTheme, setIsDarkTheme] = useState(resolveIsDarkTheme);

  useEffect(() => {
    const stored = localStorage.getItem(FILTERS_STORAGE_KEY);
    if (stored !== null) {
      return;
    }
    const legacyFilter = localStorage.getItem(LEGACY_FILTER_KEY);
    const legacyAmount = localStorage.getItem(LEGACY_AMOUNT_KEY);
    if (!legacyFilter || legacyFilter === 'none') {
      return;
    }
    localStorage.setItem(FILTERS_STORAGE_KEY, JSON.stringify([legacyFilter]));
    if (legacyAmount == null) {
      return;
    }
    const amountKey = `${FILTER_AMOUNT_PREFIX}${legacyFilter}`;
    if (localStorage.getItem(amountKey) == null) {
      localStorage.setItem(amountKey, legacyAmount);
    }
  }, []);

  useEffect(() => {
    const handleRefresh = (category) => {
      if (category === 'other' || typeof category === 'undefined') {
        setIsDarkTheme(resolveIsDarkTheme());
      }
    };

    EventBus.on('refresh', handleRefresh);
    return () => EventBus.off('refresh', handleRefresh);
  }, []);

  const filters = backgroundImageEffects.filter((f) => f.value !== 'none');
  const selectLabel = variables.getMessage('modals.main.settings.buttons.select') || 'Select';
  const selectedLabel = variables.getMessage('modals.main.settings.buttons.selected') || 'Selected';

  const toggleFilter = useCallback((value) => {
    setSelectedFilters((prev) => {
      const isSelected = prev.includes(value);
      const next = isSelected ? prev.filter((item) => item !== value) : [...prev, value];
      localStorage.setItem(FILTERS_STORAGE_KEY, JSON.stringify(next));
      EventBus.emitBuffered('refresh', 'backgroundeffect');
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
