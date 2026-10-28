import { TextField } from 'components/Elements/TextField';
import { Button } from 'components/Elements/Button';
import variables from 'config/variables';
import { memo, useState, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { MdSearch, MdClose, MdCameraAlt } from 'react-icons/md';
import { Tooltip } from 'components/Elements/Tooltip';

import './search.scss';

import { ENGINE_STYLES } from './engineStyles';
import useImageUpload from './hooks/useImageUpload';
import useSearchEngines from './hooks/useSearchEngines';
import useSearchLayout from './hooks/useSearchLayout';
import useSearchStyle from './hooks/useSearchStyle';
import useSearchTextarea from './hooks/useSearchTextarea';
import { local as localStorage } from 'utils/storage';
import {
  SEARCH_HEIGHT_MAX,
  SEARCH_HEIGHT_MIN,
  SEARCH_LENGTH_MIN,
  SEARCH_SIZE_MAX,
  SEARCH_SIZE_MIN,
} from './constants';
import {
  getGoogleTranslateUrl,
  getGoogleImageSearchUrl,
  getGoogleWebSearchUrl,
} from 'config/urls';
import { SEARCH_COMPONENTS_CLASS } from 'config/domContracts';
import { RUNTIME_MESSAGE, sendRuntimeMessage } from 'lib/extensionApi';

function Search() {
  const [classList] = useState(
    localStorage.get('widgetStyle') === 'legacy' ? 'searchIcons old' : 'searchIcons',
  );

  const [searchMode, setSearchMode] = useState('web');

  const searchStackRef = useRef(null);
  const { imageInputRef, isImageUploading, uploadPreview, previewPlacement, handleImageUploadClick, handleImageUpload } =
    useImageUpload({ searchStackRef });
  const textareaRef = useRef(null);

  const {
    searchSize,
    searchHeight,
    searchLength,
    searchScale,
    searchLengthMax,
    multilineEnabled,
    searchEngineLayout,
    sizeDropdownOpen,
    setSizeDropdownOpen,
    sizeDropdownRef,
    handleSizeChange,
    resetSizeToDefault,
    isPositionEditing,
    isDragging,
    position,
    isPositionReady,
    searchMainRef,
    handlePointerDown,
    handleResizeWheel,
    endPositionEditing,
  } = useSearchLayout({ searchMode });

  const { style: searchStyle, presetClass } = useSearchStyle();

  const {
    currentEngine,
    showEngineList,
    dropdownLayout,
    engineDropdownRef,
    engineButtonRef,
    handleEngineButtonKeyDown,
    toggleSearchEngineList,
    selectSearchEngine,
    handleSearchEngineKeyDown,
    getEnginesForMode,
  } = useSearchEngines({
    searchMode,
    searchScale,
    positionLeft: position.left,
    positionTop: position.top,
    searchEngineLayout,
    isPositionEditing,
  });

  const containsChinese = useCallback((text) => /[\u4e00-\u9fff\u3400-\u4dbf]/.test(text), []);

  const runSearch = useCallback((value) => {
    // 空查询不发起搜索——原 'yitab fast' 是早期调试占位
    if (!value || !String(value).trim()) return;
    const query = String(value).trim();
    const engine = currentEngine;
    const isImageSearch = searchMode === 'images';
    const isTranslate = searchMode === 'translate';
    const isChinese = containsChinese(query);
    const openInNewTab = localStorage.get('searchOpenInNewTab') === 'true';

    // 根据设置选择打开方式
    const navigateTo = (url) => {
      if (openInNewTab) {
        window.open(url, '_blank', 'noopener,noreferrer');
      } else {
        window.location.href = url;
      }
    };

    // 构建 fallback URL（当浏览器原生 API 不可用时使用 Google）
    // 注意：图片搜索和翻译没有浏览器原生 API，所以默认使用 Google
    const buildFallbackUrl = () => {
      if (isTranslate) {
        return getGoogleTranslateUrl({ targetLang: isChinese ? 'en' : 'zh-CN', query });
      }
      if (isImageSearch) {
        return getGoogleImageSearchUrl(query);
      }
      return getGoogleWebSearchUrl(query);
    };

    if (engine?.id === 'default') {
      // 图片/翻译搜索没有原生API，直接跳转到 Google
      if (isImageSearch || isTranslate) {
        navigateTo(buildFallbackUrl());
        return;
      }

      // 通过 background script 调用浏览器搜索 API,由后台处理打开方式
      sendRuntimeMessage({ type: RUNTIME_MESSAGE.SEARCH, query, openInNewTab })
        .then((response) => {
          // 如果搜索失败，使用 fallback
          if (!response?.success) {
            navigateTo(buildFallbackUrl());
          }
        })
        .catch(() => {
          navigateTo(buildFallbackUrl());
        });
      return;
    }

    let template;
    if (isTranslate) {
      template = isChinese ? engine.translateToEn : engine.translateToZh;
    } else if (isImageSearch) {
      template = engine.imageTemplate;
    } else {
      template = engine.template;
    }

    navigateTo((template || buildFallbackUrl()).replace('{query}', encodeURIComponent(query)));
  }, [containsChinese, currentEngine, searchMode]);

  const {
    searchValue,
    textareaHeight,
    isMultiline,
    expandOffset,
    handleSearchInput,
    handleTextareaKeyDown,
    clearSearchInput,
  } = useSearchTextarea({
    searchMode,
    multilineEnabled,
    runSearch,
    searchHeight,
    searchScale,
    searchStackRef,
    textareaRef,
    searchLength,
    positionTop: position.top,
  });

  function searchButton(e) {
    e.preventDefault();
    const value = (searchValue || document.getElementById('searchtext')?.value || '').trim();
    // 空查询不搜索——旧版 fallback 到 'yitab fast' 是调试残留,
    // 用户清空输入后误触提交不应发起任何请求
    if (!value) return;
    runSearch(value);
  }

  const engineStyle = ENGINE_STYLES[currentEngine?.id] || ENGINE_STYLES.default;
  const EngineIcon = engineStyle.Icon || MdSearch;
  const engineButtonStyle = engineStyle.accent
    ? { '--engine-accent': engineStyle.accent }
    : undefined;
  const searchDropdownPlacementClass = dropdownLayout?.placement === 'top' ? 'searchDropdownTop' : '';
  const searchDropdownClass = [
    'searchDropdown',
    searchEngineLayout === 'horizontal' ? 'searchDropdownHorizontal' : 'searchDropdownVertical',
    searchDropdownPlacementClass,
  ]
    .filter(Boolean)
    .join(' ');
  const searchDropdownStyle = dropdownLayout
    ? {
      '--dropdown-max-height': `${dropdownLayout.maxHeight}px`,
      '--dropdown-width': `${dropdownLayout.width}px`,
      '--dropdown-offset-x': `${dropdownLayout.offsetX}px`,
    }
    : undefined;
  const searchComponentClass = [
    SEARCH_COMPONENTS_CLASS,
    isPositionEditing ? 'searchComponentsEditable' : '',
    isDragging ? 'searchComponentsDragging' : '',
    !isPositionReady ? 'searchComponentsInitializing' : '',
    presetClass,
  ]
    .filter(Boolean)
    .join(' ');

  const maxRadius = searchHeight / 2;
  const calculatedRadius = (searchStyle.radius / 100) * maxRadius;

  const searchComponentStyle = {
    left: `${position.left}px`,
    top: `${position.top}px`,
    '--search-scale': searchScale,
    '--search-height': `${searchHeight}px`,
    '--search-length': `${searchLength}px`,
    '--search-opacity': searchStyle.opacity / 100,
    '--search-blur': `${searchStyle.blur}px`,
    '--search-radius': `${calculatedRadius}px`,
    '--search-accent': searchStyle.accent,
  };

  return (
    <>
      {isPositionEditing
        ? createPortal(
          <div className="searchPositionToolbar">
            <span className="searchPositionHint">
              {variables.getMessage('widgets.search_position.hint')}
            </span>
            <div className="toolbarSizeControl" ref={sizeDropdownRef}>
              <Button variant="secondary"
                type="button"
                className="toolbarSizeBtn"
                onClick={() => setSizeDropdownOpen(!sizeDropdownOpen)}
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                  <path d="M4 6h16v2H4zm0 5h16v2H4zm0 5h16v2H4z" />
                </svg>
                <span>{variables.getMessage('modals.main.settings.sections.search.position_toolbar_size')}</span>
              </Button>
              {sizeDropdownOpen && (
                <div className="toolbarSizeDropdown">
                  <div className="toolbarDropdownItem">
                    <label>{variables.getMessage('modals.main.settings.sections.search.position_toolbar_scale')}</label>
                    <TextField
                      type="range"
                      min={SEARCH_SIZE_MIN}
                      max={SEARCH_SIZE_MAX}
                      step="5"
                      value={searchSize}
                      onChange={(e) => handleSizeChange('size', e.target.value)}
                    />
                    <span>{searchSize}%</span>
                  </div>
                  <div className="toolbarDropdownItem">
                    <label>{variables.getMessage('modals.main.settings.sections.search.size_width')}</label>
                    <TextField
                      type="range"
                      min={Math.min(SEARCH_LENGTH_MIN, searchLengthMax)}
                      max={searchLengthMax}
                      step="10"
                      value={searchLength}
                      onChange={(e) => handleSizeChange('length', e.target.value)}
                    />
                    <span>{searchLength}px</span>
                  </div>
                  <div className="toolbarDropdownItem">
                    <label>{variables.getMessage('modals.main.settings.sections.search.size_height')}</label>
                    <TextField
                      type="range"
                      min={SEARCH_HEIGHT_MIN}
                      max={SEARCH_HEIGHT_MAX}
                      step="2"
                      value={searchHeight}
                      onChange={(e) => handleSizeChange('height', e.target.value)}
                    />
                    <span>{searchHeight}px</span>
                  </div>
                  <Button variant="ghost"
                    type="button"
                    className="toolbarDropdownReset"
                    onClick={resetSizeToDefault}
                  >
                    {variables.getMessage('modals.main.settings.sections.search.position_toolbar_reset_default')}
                  </Button>
                </div>
              )}
            </div>
            <Button variant="primary"
              type="button"
              className="searchPositionDone"
              onClick={endPositionEditing}
            >
              {variables.getMessage('widgets.search_position.done')}
            </Button>
          </div>,
          document.body,
        )
        : null}
      <div
        className={searchComponentClass}
        style={searchComponentStyle}
        onPointerDown={handlePointerDown}
        onWheel={handleResizeWheel}
      >
        <div
          className="searchMain"
          ref={searchMainRef}
        >
          <div className="searchRow">
            <div
              className="searchStack"
              ref={searchStackRef}
              style={{ '--expand-offset': `${-expandOffset}px` }}
            >
              <div
                className="searchTypeToggle"
                role="group"
                aria-label={variables.getMessage('widgets.search_type.label')}
              >
                <Button variant="contextual"
                  type="button"
                  className={`searchTypeOption${searchMode === 'web' ? ' searchTypeActive' : ''}`}
                  onClick={() => setSearchMode('web')}
                  aria-pressed={searchMode === 'web'}
                >
                  {variables.getMessage('widgets.search_type.web')}
                </Button>
                <Button variant="contextual"
                  type="button"
                  className={`searchTypeOption${searchMode === 'images' ? ' searchTypeActive' : ''}`}
                  onClick={() => setSearchMode('images')}
                  aria-pressed={searchMode === 'images'}
                >
                  {variables.getMessage('widgets.search_type.images')}
                </Button>
                <Button variant="contextual"
                  type="button"
                  className={`searchTypeOption${searchMode === 'translate' ? ' searchTypeActive' : ''}`}
                  onClick={() => setSearchMode('translate')}
                  aria-pressed={searchMode === 'translate'}
                >
                  {variables.getMessage('widgets.search_type.translate')}
                </Button>
              </div>
              {/* 图片上传预览 - 鸿蒙风格 */}
              {uploadPreview && (
                <div className={`searchUploadPreview ${previewPlacement === 'bottom' ? 'searchUploadPreviewBottom' : ''}`}>
                  <div className="searchUploadPreviewInner">
                    <img src={uploadPreview} alt="Upload preview" />
                    <div className="searchUploadPreviewOverlay" />
                    <div className="searchUploadPreviewShine" />
                  </div>
                </div>
              )}
              <form
                onSubmit={searchButton}
                className={`searchBar${isMultiline ? ' searchBarExpanded' : ''}`}
                style={{
                  ...(textareaHeight ? { '--textarea-height': `${textareaHeight}px` } : {}),
                }}
              >
                <div className={classList}>
                  <div className="searchEngineSelector" ref={engineDropdownRef}>
                    <Tooltip
                      disabled={showEngineList}
                      title={`${variables.getMessage(
                        'modals.main.settings.sections.search.search_engine',
                      )}: ${currentEngine?.name || 'Google'}`}
                    >
                      <Button variant="contextual"
                        ref={engineButtonRef}
                        className="navbarButton searchEngineButton"
                        type="button"
                        onClick={toggleSearchEngineList}
                        onKeyDown={handleEngineButtonKeyDown}
                        aria-haspopup="listbox"
                        aria-expanded={showEngineList}
                        aria-controls="search-engine-list"
                        style={engineButtonStyle}
                        aria-label={`${variables.getMessage(
                          'modals.main.settings.sections.search.search_engine',
                        )}: ${currentEngine?.name || 'Google'}`}
                      >
                        <EngineIcon />
                      </Button>
                    </Tooltip>
                    {showEngineList ? (
                      <div
                        className={searchDropdownClass}
                        role="listbox"
                        aria-label={variables.getMessage(
                          'modals.main.settings.sections.search.search_engine',
                        )}
                        id="search-engine-list"
                        style={searchDropdownStyle}
                      >
                        {getEnginesForMode(searchMode).map((engine) => {
                          const isActive = engine.id === currentEngine?.id;
                          const entryStyle = ENGINE_STYLES[engine.id] || ENGINE_STYLES.default;
                          const EntryIcon = entryStyle.Icon || MdSearch;
                          const entryIconStyle = entryStyle.accent
                            ? { color: entryStyle.accent }
                            : undefined;
                          return (
                            <Button variant="contextual"
                              key={engine.id}
                              type="button"
                              role="option"
                              aria-selected={isActive}
                              className={isActive ? 'searchDropdownListActive' : undefined}
                              onClick={() => selectSearchEngine(engine)}
                              onKeyDown={(event) => handleSearchEngineKeyDown(event, engine)}
                            >
                              <EntryIcon className="searchDropdownIcon" style={entryIconStyle} />
                              <span className="searchDropdownLabel">{engine.name}</span>
                            </Button>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                </div>
                <div className={`searchInputWrap ${searchMode === 'images' ? 'searchInputWrapWithCamera' : ''}${isMultiline ? ' searchInputWrapMultiline' : ''}`}>
                  <TextField as="textarea" variant="contextual"
                    ref={textareaRef}
                    placeholder={variables.getMessage('widgets.search')}
                    id="searchtext"
                    className="searchInput searchTextarea"
                    value={searchValue}
                    onChange={handleSearchInput}
                    onKeyDown={handleTextareaKeyDown}
                    rows={1}
                    wrap={multilineEnabled ? 'soft' : 'off'}
                    aria-label={variables.getMessage('widgets.search')}
                    aria-describedby="search-textarea-hint"
                  />
                  <span
                    id="search-textarea-hint"
                    style={{
                      position: 'absolute',
                      width: '1px',
                      height: '1px',
                      padding: 0,
                      margin: '-1px',
                      overflow: 'hidden',
                      clip: 'rect(0, 0, 0, 0)',
                      whiteSpace: 'nowrap',
                      border: 0,
                    }}
                  >
                    {variables.getMessage('widgets.search_type.textarea_hint')}
                  </span>
                  <div className="searchInputActions">
                    {/* 以图搜图按钮 - 仅在图片搜索模式显示 */}
                    {searchMode === 'images' && (
                      <>
                        <TextField variant="contextual"
                          ref={imageInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          style={{ display: 'none' }}
                        />
                        <Tooltip title={variables.getMessage('widgets.search_type.image_search') || '以图搜图'}>
                          <Button variant="contextual"
                            type="button"
                            className={`searchImageUpload ${isImageUploading ? 'searchImageUploading' : ''}`}
                            disabled={isImageUploading}
                            aria-busy={isImageUploading}
                            onClick={handleImageUploadClick}
                            aria-label={variables.getMessage('widgets.search_type.image_search') || '以图搜图'}
                          >
                            <MdCameraAlt />
                          </Button>
                        </Tooltip>
                      </>
                    )}
                    {searchValue ? (
                      <Button variant="contextual"
                        type="button"
                        className="searchClear"
                        onClick={clearSearchInput}
                        aria-label={variables.getMessage('widgets.search_type.clear')}
                      >
                        <MdClose />
                      </Button>
                    ) : null}
                  </div>
                </div>
                <Button variant="contextual"
                  type="submit"
                  className="searchSubmit"
                  aria-label={variables.getMessage('widgets.search')}
                  title={variables.getMessage('widgets.search')}
                >
                  <MdSearch />
                </Button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

const MemoizedSearch = memo(Search);
export { MemoizedSearch as default, MemoizedSearch as Search };
