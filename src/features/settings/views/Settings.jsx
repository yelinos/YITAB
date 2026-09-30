import variables from 'config/variables';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  MdArrowBack,
  MdAnimation,
  MdApps,
  MdFormatPaint,
  MdImage,
  MdPalette,
  MdPublic,
  MdSearch,
  MdSettings,
  MdStyle,
  MdTune,
  MdWidgets,
} from 'react-icons/md';

import { SearchEnginesOptions, SearchOptions, SearchStyleOptions } from 'features/search';
import { IconsOptions, IconsStyleOptions } from 'features/icons';
import { DesktopWidgetsOptions } from 'features/widgets';
import { BackgroundOptions } from 'features/background/options';
import {
  AdvancedOptions,
  AnimationsOptions,
  AppearanceOptions,
  GeneralOptions,
  StylePresets,
} from '../sections';

import SettingsSidebar from 'features/settings/components/SettingsSidebar';
import 'features/settings/settingsLayout.scss';
import { local as localStorage, session as browserSession } from 'utils/storage';

const SETTINGS_NAV = [
  {
    id: 'appearance',
    label: 'modals.main.settings.sections.appearance.title',
    icon: MdPalette,
    component: AppearanceOptions,
    props: { showHeader: true },
    children: [
      {
        id: 'appearance-background',
        label: 'modals.main.settings.sections.background.title',
        description: 'modals.main.settings.sections.background.manage_subtitle',
        icon: MdImage,
        component: BackgroundOptions,
      },
    ],
  },
  {
    id: 'general',
    label: 'modals.main.settings.sections.general.title',
    icon: MdTune,
    component: GeneralOptions,
    props: { showHeader: true },
  },
  {
    id: 'search',
    label: 'modals.main.settings.sections.search.title',
    icon: MdSearch,
    component: SearchOptions,
    props: { showHeader: true, hideTitle: false },
    children: [
      {
        id: 'search-engines',
        label: 'modals.main.settings.sections.search.engines_title',
        description: 'modals.main.settings.sections.search.engines_subtitle',
        icon: MdPublic,
        component: SearchEnginesOptions,
      },
      {
        id: 'search-style',
        label: 'modals.main.settings.sections.search.style_title',
        description: 'modals.main.settings.sections.search.style_subtitle',
        icon: MdFormatPaint,
        component: SearchStyleOptions,
      },
    ],
  },
  {
    id: 'icons',
    label: 'modals.main.settings.sections.icons.title',
    icon: MdApps,
    component: IconsOptions,
    props: { showHeader: true, hideTitle: false },
    children: [
      {
        id: 'icons-widgets',
        label: 'modals.main.settings.sections.icons.widgets_title',
        description: 'modals.main.settings.sections.icons.widgets_subtitle',
        icon: MdWidgets,
        component: DesktopWidgetsOptions,
      },
      {
        id: 'icons-style',
        label: 'modals.main.settings.sections.icons.style_title',
        description: 'modals.main.settings.sections.icons.style_subtitle',
        icon: MdFormatPaint,
        component: IconsStyleOptions,
      },
    ],
  },
  {
    id: 'advanced',
    label: 'modals.main.settings.sections.advanced.title',
    icon: MdSettings,
    component: AdvancedOptions,
    props: { showHeader: true },
    children: [
      {
        id: 'advanced-presets',
        label: 'modals.main.settings.sections.presets.title',
        description: 'modals.main.settings.sections.presets.subtitle',
        icon: MdStyle,
        component: StylePresets,
        props: { compactHeader: true },
      },
      {
        id: 'advanced-animations',
        label: 'modals.main.settings.sections.animations.title',
        description: 'modals.main.settings.sections.animations.subtitle',
        icon: MdAnimation,
        component: AnimationsOptions,
      },
    ],
  },
];

// 根据id查找菜单项
const findItemById = (items, id) => {
  for (const item of items) {
    if (item.id === id) return item;
    if (item.children) {
      const found = findItemById(item.children, id);
      if (found) return found;
    }
  }
  return null;
};

// 从sessionStorage恢复导航状态
const restoreNavState = () => {
  try {
    const saved = browserSession.get('settingsNavPath');
    if (saved) {
      browserSession.remove('settingsNavPath');
      const { category, path } = JSON.parse(saved);
      const navStack = path.map((navId) => findItemById(SETTINGS_NAV, navId)).filter(Boolean);
      return { category, navStack };
    }
  } catch { }
  return { category: SETTINGS_NAV[0].id, navStack: [] };
};

const SettingsContent = memo(
  ({ navStack, scrollRef, sectionRefs, onBack, onOpenItemById, onPushToNav }) => {
    const isInSubMenu = navStack.length > 0;
    const currentSubMenu = isInSubMenu ? navStack[navStack.length - 1] : null;
    const SubMenuComponent = currentSubMenu?.component;
    const subMenuProps = { ...(currentSubMenu?.props || {}), pushToNav: onPushToNav };

    return (
      <main className="settings-content-area">
        <div className="content-scroll" ref={scrollRef}>
          {isInSubMenu ? (
            <div className="settings-group-card">
              <div className="submenu-header">
                <button type="button" className="submenu-back-btn" onClick={onBack}>
                  <MdArrowBack />
                  <span>{variables.getMessage('modals.main.settings.back') || '返回'}</span>
                </button>
                <div className="submenu-header-actions" id="submenu-header-actions" />
              </div>
              {SubMenuComponent ? <SubMenuComponent {...subMenuProps} /> : null}
            </div>
          ) : (
            <>
              {SETTINGS_NAV.map((cat) => {
                const Component = cat.component;
                const props = { ...(cat.props || {}) };

                if (cat.id === 'appearance') {
                  props.onOpenBackground = () => onOpenItemById('appearance-background');
                }
                if (cat.id === 'advanced') {
                  props.onOpenStylePresets = () => onOpenItemById('advanced-presets');
                  props.onOpenAnimations = () => onOpenItemById('advanced-animations');
                }
                if (cat.id === 'search') {
                  props.onOpenSearchEngines = () => onOpenItemById('search-engines');
                  props.onOpenSearchStyle = () => onOpenItemById('search-style');
                }
                if (cat.id === 'icons') {
                  props.onOpenIconsStyle = () => onOpenItemById('icons-style');
                  props.onOpenIconsWidgets = () => onOpenItemById('icons-widgets');
                }

                return (
                  <div
                    key={cat.id}
                    ref={(el) => {
                      sectionRefs.current[cat.id] = el;
                    }}
                    className="settings-section"
                  >
                    <div className="settings-group-card">
                      <Component {...props} />
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>
      </main>
    );
  },
);

SettingsContent.displayName = 'SettingsContent';

function Settings() {
  const initialState = restoreNavState();
  const [activeCategory, setActiveCategory] = useState(initialState.category);
  const [navStack, setNavStack] = useState(initialState.navStack);
  const scrollRef = useRef(null);
  const sectionRefs = useRef({});
  const isScrollingRef = useRef(false);
  const activeCategoryRef = useRef(activeCategory);
  const scrollRafRef = useRef(null);
  const navSaveTimerRef = useRef(null);
  const lastSavedNavRef = useRef('');
  const scrollLockTimerRef = useRef(null);

  const setActiveCategorySafe = useCallback((nextId) => {
    activeCategoryRef.current = nextId;
    setActiveCategory((prev) => (prev === nextId ? prev : nextId));
  }, []);

  // 保存导航状态到localStorage
  useEffect(() => {
    const navPath = {
      category: activeCategory,
      path: navStack.map((item) => item.id),
    };
    const serialized = JSON.stringify(navPath);
    if (navSaveTimerRef.current) {
      clearTimeout(navSaveTimerRef.current);
      navSaveTimerRef.current = null;
    }
    if (serialized !== lastSavedNavRef.current) {
      navSaveTimerRef.current = setTimeout(() => {
        lastSavedNavRef.current = serialized;
        localStorage.set('settingsNavPath', serialized);
      }, 150);
    }
    return () => {
      if (navSaveTimerRef.current) {
        clearTimeout(navSaveTimerRef.current);
        navSaveTimerRef.current = null;
      }
    };
  }, [activeCategory, navStack]);

  useEffect(() => () => {
    if (scrollLockTimerRef.current) {
      clearTimeout(scrollLockTimerRef.current);
      scrollLockTimerRef.current = null;
    }
  }, []);

  // 滚动监听，更新侧边栏选中状态
  useEffect(() => {
    if (navStack.length > 0) return; // 二级菜单时不监听

    const scrollEl = scrollRef.current;
    if (!scrollEl) return;

    const handleScroll = () => {
      if (isScrollingRef.current) return;
      if (scrollRafRef.current) return;
      scrollRafRef.current = requestAnimationFrame(() => {
        scrollRafRef.current = null;

        const scrollTop = scrollEl.scrollTop;
        const scrollHeight = scrollEl.scrollHeight;
        const clientHeight = scrollEl.clientHeight;
        const categories = SETTINGS_NAV;

        // 检测是否滚动到底部(留 5px 容差)
        const isAtBottom = scrollTop + clientHeight >= scrollHeight - 5;
        if (isAtBottom) {
          const lastCategory = categories[categories.length - 1];
          if (lastCategory && activeCategoryRef.current !== lastCategory.id) {
            setActiveCategorySafe(lastCategory.id);
          }
          return;
        }

        // 用 getBoundingClientRect 强制同坐标系比较。offsetTop 相对的是
        // offsetParent(最近 positioned ancestor),若它与 scrollEl 不是同一
        // 元素会引入容器偏移量,导致分类阈值判断错位
        const containerTop = scrollEl.getBoundingClientRect().top;
        for (let i = categories.length - 1; i >= 0; i--) {
          const cat = categories[i];
          const el = sectionRefs.current[cat.id];
          if (!el) continue;
          const sectionTop = el.getBoundingClientRect().top - containerTop;
          if (sectionTop <= scrollTop + 50) {
            if (activeCategoryRef.current !== cat.id) {
              setActiveCategorySafe(cat.id);
            }
            break;
          }
        }
      });
    };

    scrollEl.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      scrollEl.removeEventListener('scroll', handleScroll);
      if (scrollRafRef.current) {
        cancelAnimationFrame(scrollRafRef.current);
        scrollRafRef.current = null;
      }
    };
  }, [navStack.length, setActiveCategorySafe]);

  // 点击侧边栏时滚动到对应区域
  const handleCategoryChange = useCallback((catId) => {
    if (isScrollingRef.current) {
      return;
    }
    setNavStack([]);
    setActiveCategorySafe(catId);

    const scrollEl = scrollRef.current;
    const targetEl = sectionRefs.current[catId];

    if (scrollEl && targetEl) {
      isScrollingRef.current = true;

      const maxTop = Math.max(0, scrollEl.scrollHeight - scrollEl.clientHeight);
      const nextTop = Math.min(Math.max(0, targetEl.offsetTop), maxTop);

      scrollEl.scrollTo({ top: nextTop, behavior: 'smooth' });

      // 滚动完成后释放锁定
      if (scrollLockTimerRef.current) {
        clearTimeout(scrollLockTimerRef.current);
      }
      scrollLockTimerRef.current = setTimeout(() => {
        isScrollingRef.current = false;
        scrollLockTimerRef.current = null;
      }, 500);
    }
  }, [setActiveCategorySafe]);

  const openItemById = useCallback((id) => {
    const item = findItemById(SETTINGS_NAV, id);
    if (item) {
      setNavStack((prev) => [...prev, item]);
    }
  }, []);

  const handleBack = useCallback(() => {
    setNavStack((prev) => prev.slice(0, -1));
  }, []);

  const handlePushToNav = useCallback((item) => {
    setNavStack((prev) => [...prev, item]);
  }, []);

  // 是否在二级菜单中
  const isInSubMenu = navStack.length > 0;

  const layoutClassName = [
    'settings-layout',
    isInSubMenu ? 'submenu-active' : '',
  ].filter(Boolean).join(' ');

  return (
    <div className={layoutClassName}>
      {!isInSubMenu && (
        <SettingsSidebar
          activeCategory={activeCategory}
          onSelectCategory={handleCategoryChange}
          categories={SETTINGS_NAV}
        />
      )}
      <SettingsContent
        navStack={navStack}
        scrollRef={scrollRef}
        sectionRefs={sectionRefs}
        onBack={handleBack}
        onOpenItemById={openItemById}
        onPushToNav={handlePushToNav}
      />
    </div>
  );
}

export default memo(Settings);
