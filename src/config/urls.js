/**
 * @module urls
 * @description 集中管理项目引用的外部服务 URL。所有硬编码在业务代码中的
 * 第三方地址应迁移到这里，方便后续维护、环境切换与审计。
 */

// 在线背景图源
export const BING_FEED_URL = 'https://peapix.com/bing/feed?country=cn';

// 搜索兜底 / 以图搜图
export const GOOGLE_LENS_UPLOAD_URL = 'https://lens.google.com/upload';
export const YANDEX_IMAGE_UPLOAD_URL = 'https://yandex.ru/images-apphost/image-download';
export const GOOGLE_FAVICON_URL_TEMPLATE = 'https://www.google.com/s2/favicons?domain={domain}&sz=128';

export const getGoogleTranslateUrl = ({ targetLang, query }) =>
  `https://translate.google.com/?sl=auto&tl=${targetLang}&text=${encodeURIComponent(query)}`;

export const getGoogleImageSearchUrl = (query) =>
  `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(query)}`;

export const getGoogleWebSearchUrl = (query) =>
  `https://www.google.com/search?q=${encodeURIComponent(query)}`;

export const getYandexImageSearchUrl = (imageUrl) =>
  `https://yandex.com/images/search?rpt=imageview&url=${encodeURIComponent(imageUrl)}`;

// 天气服务
export const OPEN_METEO_FORECAST_BASE_URL = 'https://api.open-meteo.com/v1/forecast';
export const OPEN_METEO_GEOCODING_BASE_URL = 'https://geocoding-api.open-meteo.com/v1';
export const NOMINATIM_REVERSE_BASE_URL = 'https://nominatim.openstreetmap.org/reverse';
export const NOMINATIM_SEARCH_BASE_URL = 'https://nominatim.openstreetmap.org/search';

export const IP_LOCATION_URLS = [
  'https://ipapi.co/json/',
  'https://ipwho.is/',
  'https://ipinfo.io/json',
];
