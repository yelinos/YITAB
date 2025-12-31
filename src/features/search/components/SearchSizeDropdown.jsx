import { useState, useRef, useCallback, useEffect } from 'react';
import { MdSettings, MdArrowDropDown, MdArrowDropUp } from 'react-icons/md';
import { MdRefresh } from 'react-icons/md';
import EventBus from 'utils/eventbus';
import variables from 'config/variables';

import './SearchSizeDropdown.scss';

const SEARCH_SECTION = 'modals.main.settings.sections.search';

const SearchSizeDropdown = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [width, setWidth] = useState(() => Number(localStorage.getItem('searchSize')) || 100);
  const [height, setHeight] = useState(() => Number(localStorage.getItem('searchHeight')) || 52);
  const dropdownRef = useRef(null);
  const buttonRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target) &&
          buttonRef.current && !buttonRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleWidthChange = useCallback((e) => {
    const newValue = Number(e.target.value);
    setWidth(newValue);
    localStorage.setItem('searchSize', newValue);
    EventBus.emitBuffered('refresh', 'search');
  }, []);

  const handleHeightChange = useCallback((e) => {
    const newValue = Number(e.target.value);
    setHeight(newValue);
    localStorage.setItem('searchHeight', newValue);
    EventBus.emitBuffered('refresh', 'search');
  }, []);

  const resetToDefault = useCallback(() => {
    setWidth(100);
    setHeight(52);
    localStorage.setItem('searchSize', 100);
    localStorage.setItem('searchHeight', 52);
    EventBus.emitBuffered('refresh', 'search');
  }, []);

  const toggleDropdown = useCallback(() => {
    setIsOpen(prev => !prev);
  }, []);

  return (
    <div className="search-size-dropdown-wrapper">
      <button
        ref={buttonRef}
        className="harmony-dropdown-trigger"
        onClick={toggleDropdown}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        <span className="trigger-content">
          <MdSettings className="trigger-icon" />
          <span className="trigger-label">
            {variables.getMessage(`${SEARCH_SECTION}.size`) || '搜索栏大小'}
          </span>
        </span>
        {isOpen ? (
          <MdArrowDropUp className="trigger-arrow" />
        ) : (
          <MdArrowDropDown className="trigger-arrow" />
        )}
      </button>

      <div
        ref={dropdownRef}
        className={`harmony-dropdown-menu ${isOpen ? 'dropdown-open' : ''}`}
        role="listbox"
      >
        <div className="dropdown-header">
          <span className="dropdown-title">
            {variables.getMessage(`${SEARCH_SECTION}.size_title`) || '尺寸调节'}
          </span>
          <button className="dropdown-reset" onClick={resetToDefault} title="重置默认值">
            <MdRefresh />
            <span>{variables.getMessage('modals.main.settings.buttons.reset') || '重置'}</span>
          </button>
        </div>

        <div className="dropdown-slider-item">
          <div className="slider-label-row">
            <span className="slider-label">
              {variables.getMessage(`${SEARCH_SECTION}.size_width`) || '长度'}
            </span>
            <span className="slider-value">{width}%</span>
          </div>
          <div className="slider-track">
            <input
              type="range"
              min="50"
              max="300"
              step="5"
              value={width}
              onChange={handleWidthChange}
              className="harmony-slider"
            />
            <div
              className="slider-fill"
              style={{ width: `${((width - 50) / 250) * 100}%` }}
            />
          </div>
        </div>

        <div className="dropdown-slider-item">
          <div className="slider-label-row">
            <span className="slider-label">
              {variables.getMessage(`${SEARCH_SECTION}.size_height`) || '高度'}
            </span>
            <span className="slider-value">{height}px</span>
          </div>
          <div className="slider-track">
            <input
              type="range"
              min="36"
              max="80"
              step="2"
              value={height}
              onChange={handleHeightChange}
              className="harmony-slider"
            />
            <div
              className="slider-fill"
              style={{ width: `${((height - 36) / 44) * 100}%` }}
            />
          </div>
        </div>

        <div className="dropdown-footer">
          <div className="preview-indicator">
            <div
              className="preview-bar"
              style={{
                width: `${Math.min(width, 100)}%`,
                height: `${Math.min(height, 40)}px`,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default SearchSizeDropdown;
