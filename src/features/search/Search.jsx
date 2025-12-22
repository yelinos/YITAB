/* global chrome */
import variables from 'config/variables';
import { memo, createRef, useEffect, useState, useCallback, useRef } from 'react';
import { MdSearch, MdMic, MdClose } from 'react-icons/md';
import { SiBaidu, SiDuckduckgo, SiGoogle } from 'react-icons/si';
import { TbBrandBing, TbBrandYahoo, TbBrandYandex } from 'react-icons/tb';
import { Tooltip } from 'components/Elements';
import EventBus from 'utils/eventbus';

import './search.scss';

import searchEngines from './search_engines.json';

const SEARCH_SIZE_DEFAULT = 100;
const SEARCH_SIZE_MIN = 50;
const SEARCH_SIZE_MAX = 220;

const ENGINE_STYLES = {
  default: { Icon: MdSearch, accent: null },
  google: { Icon: SiGoogle, accent: '#4285f4' },
  duckduckgo: { Icon: SiDuckduckgo, accent: '#de5833' },
  bing: { Icon: TbBrandBing, accent: '#008373' },
  yahoo: { Icon: TbBrandYahoo, accent: '#6001d2' },
  yahoo_jp: { Icon: TbBrandYahoo, accent: '#ff0033' },
  yandex: { Icon: TbBrandYandex, accent: '#ff0000' },
  baidu: { Icon: SiBaidu, accent: '#2932e1' },
};

function Search() {
  const [microphone, setMicrophone] = useState(null);
  const [classList] = useState(
    localStorage.getItem('widgetStyle') === 'legacy' ? 'searchIcons old' : 'searchIcons',
  );

  const micIcon = createRef();

  const resolveSearchEngine = useCallback((id) => {
    return (
      searchEngines.find((engine) => engine.id === id) ||
      searchEngines.find((engine) => engine.id === 'google') ||
      searchEngines[0]
    );
  }, []);

  const getSearchEngine = useCallback(() => {
    const id = localStorage.getItem('searchEngine') || 'google';
    return resolveSearchEngine(id);
  }, [resolveSearchEngine]);

  const [currentEngine, setCurrentEngine] = useState(() => getSearchEngine());
  const [showEngineList, setShowEngineList] = useState(false);
  const [searchMode, setSearchMode] = useState('web');
  const [searchValue, setSearchValue] = useState('');
  const engineDropdownRef = useRef(null);
  const resolveSearchPosition = useCallback(() => {
    return localStorage.getItem('searchPosition') === 'center' ? 'center' : 'left';
  }, []);
  const resolveSearchEngineLayout = useCallback(() => {
    return localStorage.getItem('searchEngineLayout') === 'horizontal' ? 'horizontal' : 'vertical';
  }, []);
  const resolveSearchSize = useCallback(() => {
    const storedValue = Number(localStorage.getItem('searchSize'));
    if (!Number.isFinite(storedValue) || storedValue <= 0) {
      return SEARCH_SIZE_DEFAULT;
    }

    return Math.max(SEARCH_SIZE_MIN, Math.min(SEARCH_SIZE_MAX, storedValue));
  }, []);
  const [searchPosition, setSearchPosition] = useState(() => resolveSearchPosition());
  const [searchSize, setSearchSize] = useState(() => resolveSearchSize());
  const [searchEngineLayout, setSearchEngineLayout] = useState(() =>
    resolveSearchEngineLayout(),
  );

  const runSearch = useCallback((value) => {
    const query = value || 'mue fast';
    const engine = currentEngine || getSearchEngine();
    const isImageSearch = searchMode === 'images';

    if (engine.id === 'default') {
      // Use Chrome Search API - respects user's default search engine (Chrome-only)
      if (!isImageSearch && typeof chrome !== 'undefined' && chrome.search && chrome.search.query) {
        try {
          const result = chrome.search.query({
            text: query,
            disposition: 'CURRENT_TAB',
          });
          if (result && typeof result.catch === 'function') {
            result.catch(() => {
              window.location.href = `https://www.google.com/search?q=${encodeURIComponent(
                query,
              )}`;
            });
          }
        } catch {
          window.location.href = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
        }
        return;
      }
      const fallbackUrl = isImageSearch
        ? `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(query)}`
        : `https://www.google.com/search?q=${encodeURIComponent(query)}`;
      // Fallback to Google if API not available
      window.location.href = fallbackUrl;
      return;
    }

    const fallbackTemplate = isImageSearch
      ? 'https://www.google.com/search?tbm=isch&q={query}'
      : 'https://www.google.com/search?q={query}';
    const template =
      isImageSearch && engine.imageTemplate
        ? engine.imageTemplate
        : engine.template || fallbackTemplate;
    window.location.href = template.replace('{query}', encodeURIComponent(query));
  }, [currentEngine, getSearchEngine, searchMode]);

  const toggleSearchEngineList = useCallback(() => {
    setShowEngineList((previous) => !previous);
  }, []);

  const handleSearchInput = useCallback((event) => {
    setSearchValue(event.target.value);
  }, []);

  const clearSearchInput = useCallback(() => {
    const element = document.getElementById('searchtext');
    if (element) {
      element.value = '';
      element.focus();
    }
    setSearchValue('');
  }, []);

  const selectSearchEngine = useCallback((engine) => {
    localStorage.setItem('searchEngine', engine.id);
    setCurrentEngine(engine);
    setShowEngineList(false);
    EventBus.emit('refresh', 'search');
  }, []);

  const handleSearchEngineKeyDown = useCallback((event, engine) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      selectSearchEngine(engine);
    }
  }, [selectSearchEngine]);

  const startSpeechRecognition = useCallback(() => {
    const voiceSearch = new window.webkitSpeechRecognition();
    voiceSearch.start();

    micIcon.current.classList.add('micActive');

    const searchText = document.getElementById('searchtext');

    voiceSearch.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      searchText.value = transcript;
      setSearchValue(transcript);
    };

    voiceSearch.onend = () => {
      micIcon.current.classList.remove('micActive');
      if (searchText.value === '') {
        return;
      }

      setTimeout(() => {
        runSearch(searchText.value);
      }, 1000);
    };
  }, [micIcon, runSearch]);

  const init = useCallback(() => {
    if (localStorage.getItem('voiceSearch') === 'true') {
      setMicrophone(
        <button
          className="navbarButton"
          onClick={startSpeechRecognition}
          ref={micIcon}
          aria-label="Microphone Search"
        >
          <MdMic className="micIcon" />
        </button>,
      );
    }
  }, [micIcon, startSpeechRecognition]);

  useEffect(() => {
    init();
    if (localStorage.getItem('searchFocus') === 'true') {
      const element = document.getElementById('searchtext');
      if (element) {
        element.focus();
      }
    }
  }, [init]);

  useEffect(() => {
    const handleRefresh = (category) => {
      if (category === 'search') {
        setCurrentEngine(getSearchEngine());
        setSearchPosition(resolveSearchPosition());
        setSearchSize(resolveSearchSize());
        setSearchEngineLayout(resolveSearchEngineLayout());
      }
    };

    EventBus.on('refresh', handleRefresh);
    return () => EventBus.off('refresh', handleRefresh);
  }, [getSearchEngine, resolveSearchPosition, resolveSearchSize, resolveSearchEngineLayout]);

  useEffect(() => {
    if (!showEngineList) {
      return;
    }

    const handlePointerDown = (event) => {
      if (!engineDropdownRef.current) {
        return;
      }

      if (!engineDropdownRef.current.contains(event.target)) {
        setShowEngineList(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setShowEngineList(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showEngineList]);

  function searchButton(e) {
    e.preventDefault();
    const value =
      searchValue || document.getElementById('searchtext')?.value || 'mue fast';
    runSearch(value);
  }

  const engineStyle = ENGINE_STYLES[currentEngine?.id] || ENGINE_STYLES.default;
  const EngineIcon = engineStyle.Icon || MdSearch;
  const engineButtonStyle = engineStyle.accent
    ? { '--engine-accent': engineStyle.accent }
    : undefined;
  const searchScale = Math.max(
    SEARCH_SIZE_MIN,
    Math.min(SEARCH_SIZE_MAX, Number(searchSize) || SEARCH_SIZE_DEFAULT),
  ) / 100;
  const searchDropdownClass =
    searchEngineLayout === 'horizontal'
      ? 'searchDropdown searchDropdownHorizontal'
      : 'searchDropdown searchDropdownVertical';

  return (
    <div
      className={
        searchPosition === 'center'
          ? 'searchComponents searchComponentsCenter'
          : 'searchComponents'
      }
    >
      <div className="searchMain" style={{ '--search-scale': searchScale }}>
        <div className="searchRow">
          <div className={classList}>
            <Tooltip
              title={variables.getMessage('modals.main.settings.sections.search.voice_search')}
            >
              {microphone}
            </Tooltip>
          </div>
          <div className="searchStack">
            <div className="searchTypeToggle" role="group" aria-label="搜索类型">
              <button
                type="button"
                className={`searchTypeOption${searchMode === 'web' ? ' searchTypeActive' : ''}`}
                onClick={() => setSearchMode('web')}
                aria-pressed={searchMode === 'web'}
              >
                网页
              </button>
              <button
                type="button"
                className={`searchTypeOption${searchMode === 'images' ? ' searchTypeActive' : ''}`}
                onClick={() => setSearchMode('images')}
                aria-pressed={searchMode === 'images'}
              >
                图片
              </button>
            </div>
            <form onSubmit={searchButton} className="searchBar">
              <div className={classList}>
                <div className="searchEngineSelector" ref={engineDropdownRef}>
                  <Tooltip
                    title={`${variables.getMessage(
                      'modals.main.settings.sections.search.search_engine',
                    )}: ${currentEngine?.name || 'Google'}`}
                  >
                    <button
                      className="navbarButton searchEngineButton"
                      type="button"
                      onClick={toggleSearchEngineList}
                      aria-haspopup="listbox"
                      aria-expanded={showEngineList}
                      aria-controls="search-engine-list"
                      style={engineButtonStyle}
                      aria-label={`${variables.getMessage(
                        'modals.main.settings.sections.search.search_engine',
                      )}: ${currentEngine?.name || 'Google'}`}
                    >
                      <EngineIcon />
                    </button>
                  </Tooltip>
                  {showEngineList ? (
                    <div
                      className={searchDropdownClass}
                      role="listbox"
                      aria-label={variables.getMessage(
                        'modals.main.settings.sections.search.search_engine',
                      )}
                      id="search-engine-list"
                    >
                      {searchEngines.map((engine) => {
                        const isActive = engine.id === currentEngine?.id;
                        const entryStyle = ENGINE_STYLES[engine.id] || ENGINE_STYLES.default;
                        const EntryIcon = entryStyle.Icon || MdSearch;
                        const entryIconStyle = entryStyle.accent
                          ? { color: entryStyle.accent }
                          : undefined;
                        return (
                          <button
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
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              </div>
              <div className="searchInputWrap">
                <input
                  type="text"
                  placeholder={variables.getMessage('widgets.search')}
                  id="searchtext"
                  className="searchInput"
                  value={searchValue}
                  onChange={handleSearchInput}
                />
                {searchValue ? (
                  <button
                    type="button"
                    className="searchClear"
                    onClick={clearSearchInput}
                    aria-label="清空搜索"
                  >
                    <MdClose />
                  </button>
                ) : null}
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

const MemoizedSearch = memo(Search);
export { MemoizedSearch as default, MemoizedSearch as Search };
