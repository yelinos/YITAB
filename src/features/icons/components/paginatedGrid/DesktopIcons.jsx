import { memo, useCallback, useState } from 'react';
import { MdAdd, MdArrowBack, MdBookmarks, MdFolder, MdLink } from 'react-icons/md';

import variables from 'config/variables';
import { GOOGLE_FAVICON_URL_TEMPLATE } from 'config/urls';
import EventBus from 'utils/eventbus';

const getFaviconUrl = (url) => {
  try {
    const urlObj = new URL(url);
    return GOOGLE_FAVICON_URL_TEMPLATE.replace('{domain}', urlObj.hostname);
  } catch {
    return null;
  }
};

const getIconBackgroundColor = (url) => {
  if (!url) return 'rgba(200, 200, 200, 0.8)';
  let hash = 0;
  for (let i = 0; i < url.length; i++) {
    hash = url.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash) % 360;
  return `hsl(${hue}, 60%, 94%)`;
};

const isFirefoxExtension = () => {
  try {
    const extensionUrl = globalThis.browser?.runtime?.getURL?.('')
      || globalThis.chrome?.runtime?.getURL?.('')
      || '';
    return extensionUrl.startsWith('moz-extension://');
  } catch {
    return false;
  }
};

const emitBookmarkToast = (message, type = 'error') => {
  EventBus.emit('toast', { message, type });
};

const createFirefoxBookmark = async () => {
  const rawUrl = window.prompt(
    variables.getMessage('widgets.desktop.bookmark_url_prompt') || 'Bookmark URL',
    'https://',
  );
  if (!rawUrl?.trim()) return;

  try {
    const value = rawUrl.trim();
    const normalizedUrl = /^[a-z][a-z\d+.-]*:/i.test(value) ? value : `https://${value}`;
    const parsed = new URL(normalizedUrl);
    if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Unsupported URL protocol');

    const title = window.prompt(
      variables.getMessage('widgets.desktop.bookmark_title_prompt') || 'Bookmark title',
      parsed.hostname,
    );
    if (title === null) return;

    await globalThis.browser.bookmarks.create({
      title: title.trim() || parsed.hostname,
      url: parsed.href,
    });
    emitBookmarkToast(
      variables.getMessage('widgets.desktop.bookmark_created') || 'Bookmark created',
      'success',
    );
  } catch {
    emitBookmarkToast(
      variables.getMessage('widgets.desktop.bookmark_create_failed') || 'Failed to create bookmark',
    );
  }
};

const openBookmarksManager = async () => {
  if (isFirefoxExtension() && globalThis.browser?.bookmarks?.create) {
    await createFirefoxBookmark();
    return;
  }

  const url = 'chrome://bookmarks/';
  const extensionApi = globalThis.browser || globalThis.chrome;

  if (extensionApi?.tabs?.create) {
    try {
      const result = extensionApi.tabs.create({ url });
      if (result && typeof result.then === 'function') {
        await result;
      }
      return;
    } catch {
      // Fall through to window.open when the browser rejects an internal URL.
    }
  }

  window.open(url, '_blank', 'noopener,noreferrer');
};

const AppIcon = memo(({ item, size, onNavigate }) => {
  const [imgError, setImgError] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const faviconUrl = item.url ? getFaviconUrl(item.url) : null;
  const bgColor = getIconBackgroundColor(item.url);

  const handleClick = useCallback(
    (e) => {
      e.stopPropagation();
      if (item.url) {
        onNavigate(item.url);
      }
    },
    [item.url, onNavigate],
  );

  const fontSize = Math.max(10, size * 0.18);

  const displayName =
    item.title ||
    (item.url
      ? (() => {
          try {
            return new URL(item.url).hostname.replace(/^www\./, '').split('.')[0];
          } catch {
            return variables.getMessage('widgets.desktop.link');
          }
        })()
      : variables.getMessage('widgets.desktop.unnamed'));

  return (
    <button
      type="button"
      className="desktop-icon"
      onClick={handleClick}
      title={item.title || item.url}
      style={{ '--font-size': `${fontSize}px` }}
    >
      <div
        className="desktop-icon-box"
        style={{
          width: size,
          height: size,
          backgroundColor: bgColor,
        }}
      >
        {faviconUrl && !imgError ? (
          <img
            src={faviconUrl}
            alt=""
            className={imgLoaded ? 'loaded' : ''}
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgError(true)}
            loading="lazy"
          />
        ) : (
          <div className="desktop-icon-fallback">
            <MdLink />
          </div>
        )}
      </div>
      <span className="desktop-icon-name">{displayName}</span>
    </button>
  );
});

AppIcon.displayName = 'AppIcon';

const AddButton = memo(({ size }) => {
  const handleClick = useCallback((e) => {
    e.stopPropagation();
    void openBookmarksManager();
  }, []);

  const fontSize = Math.max(10, size * 0.18);

  return (
    <button
      type="button"
      className="desktop-icon add-button"
      onClick={handleClick}
      title={variables.getMessage('widgets.desktop.add_bookmark_title')}
      style={{ '--font-size': `${fontSize}px` }}
    >
      <div className="desktop-icon-box add-box" style={{ width: size, height: size }}>
        <MdAdd />
      </div>
      <span className="desktop-icon-name">{variables.getMessage('widgets.desktop.add_icon')}</span>
    </button>
  );
});

AddButton.displayName = 'AddButton';

const FolderIcon = memo(({ item, size, onOpenFolder }) => {
  const handleClick = useCallback(
    (e) => {
      e.stopPropagation();
      onOpenFolder(item.id);
    },
    [item.id, onOpenFolder],
  );

  const fontSize = Math.max(10, size * 0.18);
  const displayName = item.title || variables.getMessage('widgets.desktop.folder');

  return (
    <button
      type="button"
      className="desktop-icon folder-button"
      onClick={handleClick}
      title={displayName}
      style={{ '--font-size': `${fontSize}px` }}
    >
      <div className="desktop-icon-box folder-box" style={{ width: size, height: size }}>
        <MdFolder />
      </div>
      <span className="desktop-icon-name">{displayName}</span>
    </button>
  );
});

FolderIcon.displayName = 'FolderIcon';

const FavoritesIcon = memo(({ size, onOpenFavorites, disabled = false }) => {
  const handleClick = useCallback(
    (e) => {
      e.stopPropagation();
      if (disabled) return;
      onOpenFavorites();
    },
    [disabled, onOpenFavorites],
  );

  const fontSize = Math.max(10, size * 0.18);

  return (
    <button
      type="button"
      className="desktop-icon favorites-button"
      onClick={handleClick}
      title={disabled ? variables.getMessage('widgets.desktop.favorites_loading') : variables.getMessage('widgets.desktop.favorites')}
      style={{ '--font-size': `${fontSize}px` }}
      disabled={disabled}
    >
      <div className="desktop-icon-box favorites-box" style={{ width: size, height: size }}>
        <div className="favorites-preview" aria-hidden="true">
          <span className="favorites-preview-tile" />
          <span className="favorites-preview-tile" />
          <span className="favorites-preview-tile" />
          <span className="favorites-preview-tile" />
        </div>
        <div className="favorites-glyph" aria-hidden="true">
          <MdBookmarks />
        </div>
      </div>
      <span className="desktop-icon-name">{variables.getMessage('widgets.desktop.favorites')}</span>
    </button>
  );
});

FavoritesIcon.displayName = 'FavoritesIcon';

const BackButton = memo(({ size, onBack, label = variables.getMessage('widgets.desktop.back') }) => {
  const handleClick = useCallback(
    (e) => {
      e.stopPropagation();
      onBack();
    },
    [onBack],
  );

  const fontSize = Math.max(10, size * 0.18);

  return (
    <button
      type="button"
      className="desktop-icon folder-button back-button"
      onClick={handleClick}
      title={label}
      style={{ '--font-size': `${fontSize}px` }}
    >
      <div className="desktop-icon-box folder-box back-box" style={{ width: size, height: size }}>
        <MdArrowBack />
      </div>
      <span className="desktop-icon-name">{label}</span>
    </button>
  );
});

BackButton.displayName = 'BackButton';

export { AddButton, AppIcon, BackButton, FavoritesIcon, FolderIcon };
