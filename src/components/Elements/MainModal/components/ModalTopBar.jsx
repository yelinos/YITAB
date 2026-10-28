import { Surface } from 'components/Elements/Surface';
import { Button } from 'components/Elements/Button';
import variables from 'config/variables';
import { useEffect, useState, useRef, useCallback } from 'react';
import { MdClose, MdRefresh, MdLanguage, MdLightMode, MdDarkMode, MdBrightness6 } from 'react-icons/md';
import { IconButton } from 'components/Elements/Button';
import EventBus from 'utils/eventbus';
import { EVENT, REFRESH_CATEGORY } from 'config/events';
import { hideReminder, reminderEventName } from 'utils/reminder';
import { local as localStorage, session as browserSession } from 'utils/storage';
import languages from '@/i18n/languages.json';

function CapsuleDropdown({ icon: Icon, label, options, value, onChange, ariaLabel }) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="capsule-dropdown" ref={dropdownRef} onKeyDown={(event) => {
      if (open && event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    }}>
      <Button variant="secondary"
        ref={triggerRef}
        type="button"
        className={`capsule-btn ${open ? 'active' : ''}`}
        aria-label={ariaLabel || label}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon className="capsule-icon" />
        <span className="capsule-label">{label}</span>
      </Button>
      {open && (
        <Surface className="capsule-menu">
          {options.map((opt) => (
            <Button variant="option"
              key={opt.value}
              type="button"
              className={`capsule-menu-item ${value === opt.value ? 'selected' : ''}`}
              active={value === opt.value}
              onClick={() => {
                onChange(opt.value);
                setOpen(false);
              }}
            >
              {opt.icon && <opt.icon className="menu-item-icon" />}
              <span>{opt.name}</span>
            </Button>
          ))}
        </Surface>
      )}
    </div>
  );
}

function ModalTopBar({ onClose }) {
  const title = variables.getMessage('modals.main.navbar.settings');
  const [showReminder, setShowReminder] = useState(false);
  const [currentLang, setCurrentLang] = useState(localStorage.get('language') || 'en_GB');
  const [currentTheme, setCurrentTheme] = useState(localStorage.get('theme') || 'auto');
  const timerRef = useRef(null);
  const mountedRef = useRef(false);

  const startAutoHideTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      hideReminder();
    }, 5000);
  }, []);

  const handleRefresh = useCallback(() => {
    const currentPath = localStorage.get('settingsNavPath');
    if (currentPath) {
      browserSession.set('settingsNavPath', currentPath);
    }
    window.location.reload();
  }, []);

  const handleLanguageChange = useCallback((value) => {
    localStorage.set('language', value);
    setCurrentLang(value);
    EventBus.emitBuffered(EVENT.REFRESH, REFRESH_CATEGORY.LANGUAGE);
    // 延迟刷新页面以应用语言
    setTimeout(() => window.location.reload(), 100);
  }, []);

  const handleThemeChange = useCallback((value) => {
    localStorage.set('theme', value);
    setCurrentTheme(value);
    EventBus.emitBuffered(EVENT.REFRESH, REFRESH_CATEGORY.OTHER);
  }, []);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      localStorage.remove('showReminder');
    }

    const handleReminder = (value) => {
      const shouldShow = value === true;
      setShowReminder(shouldShow);
      if (shouldShow) {
        startAutoHideTimer();
      }
    };

    EventBus.on(reminderEventName, handleReminder);
    return () => {
      EventBus.off(reminderEventName, handleReminder);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [startAutoHideTimer]);

  const langOptions = languages.map((l) => ({ name: l.name, value: l.value }));
  const currentLangLabel = languages.find((l) => l.value === currentLang)?.name || 'EN';

  const themeOptions = [
    { name: variables.getMessage('modals.main.settings.sections.appearance.theme.auto') || 'Auto', value: 'auto', icon: MdBrightness6 },
    { name: variables.getMessage('modals.main.settings.sections.appearance.theme.light') || 'Light', value: 'light', icon: MdLightMode },
    { name: variables.getMessage('modals.main.settings.sections.appearance.theme.dark') || 'Dark', value: 'dark', icon: MdDarkMode },
  ];
  const ThemeIcon = currentTheme === 'light' ? MdLightMode : currentTheme === 'dark' ? MdDarkMode : MdBrightness6;

  return (
    <div className="modalTopBar">
      <div className="topBarLeft">
        <div className="breadcrumbs">
          <span className="breadcrumb-segment">
            <span className="breadcrumb-item breadcrumb-current">{title}</span>
          </span>
        </div>
        <CapsuleDropdown
          icon={MdLanguage}
          label={currentLangLabel.length > 4 ? currentLangLabel.substring(0, 2).toUpperCase() : currentLangLabel}
          options={langOptions}
          value={currentLang}
          onChange={handleLanguageChange}
        />
        <CapsuleDropdown
          ariaLabel={variables.getMessage('modals.main.settings.sections.appearance.theme.title')}
          icon={ThemeIcon}
          label=""
          options={themeOptions}
          value={currentTheme}
          onChange={handleThemeChange}
        />
      </div>
      <div id="modal-header-center" className="topBarCenter"></div>
      <div className="topBarRight">
        <div className={`settingsRefresh ${showReminder ? 'visible' : ''}`}>
          <Button variant="secondary"
            type="button"
            className="settingsRefreshButton"
            onClick={handleRefresh}
          >
            <MdRefresh />
            {variables.getMessage('modals.main.error_boundary.refresh')}
          </Button>
        </div>
        <IconButton
          className="closeModal"
          aria-label={variables.getMessage('modals.main.welcome.buttons.close')}
          tooltipTitle={variables.getMessage('modals.main.welcome.buttons.close')}
          onClick={onClose}
        >
          <MdClose />
        </IconButton>
      </div>
    </div>
  );
}

export default ModalTopBar;
