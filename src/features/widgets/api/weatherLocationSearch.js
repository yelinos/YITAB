import { normalizeLocation, normalizeText } from './weatherService';
import { fetchJson } from 'lib/http';
import {
  NOMINATIM_SEARCH_BASE_URL,
  OPEN_METEO_GEOCODING_BASE_URL,
} from 'config/urls';
import { getWeatherLocale } from './weatherLocale';

const SEARCH_RESULT_LIMIT = 8;
const CJK_PATTERN = /[\u3400-\u9fff]/u;
const CHINA_SUFFIX_PATTERN = /(特别行政区|自治州|自治县|自治旗|省|市|区|县|旗|地区|盟)$/u;
const CHINA_SUFFIX_VARIANTS = ['县', '区', '市', '旗'];
const NOMINATIM_ALLOWED_TYPES = new Set([
  'administrative',
  'borough',
  'city',
  'county',
  'district',
  'hamlet',
  'province',
  'residential',
  'state',
  'suburb',
  'town',
  'village',
]);

const pickFirstText = (...values) => values.map(normalizeText).find(Boolean) || '';

const normalizeSearchText = (value) => normalizeText(value).replace(/\s+/g, ' ');

const compactSearchText = (value) => normalizeSearchText(value).replace(/\s+/g, '');

const containsCjk = (value) => CJK_PATTERN.test(value);

const shouldPreferChinaSearch = (keyword) => containsCjk(compactSearchText(keyword));

const buildSearchKeywords = (keyword) => {
  const normalized = normalizeSearchText(keyword);
  const compact = compactSearchText(normalized);
  const stripped = compact.replace(CHINA_SUFFIX_PATTERN, '');
  const nextKeywords = [normalized, compact];

  if (containsCjk(compact)) {
    nextKeywords.push(stripped);
    if (stripped && stripped === compact) {
      CHINA_SUFFIX_VARIANTS.forEach((suffix) => {
        nextKeywords.push(`${stripped}${suffix}`);
      });
    }
  }

  return [...new Set(nextKeywords.map(normalizeText).filter(Boolean))].slice(0, 5);
};

const buildMatchCorpus = (location) => {
  return compactSearchText([
    location.name,
    location.admin3,
    location.admin2,
    location.admin1,
    location.country,
    location.display?.primary,
    location.display?.secondary,
  ].filter(Boolean).join(' ')).toLowerCase();
};

const buildLocationKey = (location) => {
  return [
    Number(location.latitude).toFixed(3),
    Number(location.longitude).toFixed(3),
    normalizeText(location.display?.primary || location.name).toLowerCase(),
    normalizeText(location.admin1).toLowerCase(),
    normalizeText(location.countryCode).toLowerCase(),
  ].join('|');
};

const scoreSearchResult = (location, keyword) => {
  const compactKeyword = compactSearchText(keyword).toLowerCase();
  const corpus = buildMatchCorpus(location);
  let score = 0;

  if (compactKeyword && corpus) {
    if (corpus === compactKeyword) {
      score += 180;
    } else if (corpus.startsWith(compactKeyword)) {
      score += 120;
    } else if (corpus.includes(compactKeyword)) {
      score += 70;
    }
  }

  const exactFields = [location.name, location.admin3, location.admin2, location.admin1]
    .map((item) => compactSearchText(item).toLowerCase());

  exactFields.forEach((field, index) => {
    if (!field) return;
    if (field === compactKeyword) {
      score += 120 - index * 8;
      return;
    }
    if (field.startsWith(compactKeyword)) {
      score += 72 - index * 6;
    }
  });

  if (location.isChina && shouldPreferChinaSearch(keyword)) score += 48;
  if (location.admin3) score += 20;
  else if (location.admin2) score += 12;

  if (location.searchSource === 'nominatim' && location.isChina) {
    score += 10;
  }

  return score;
};

const sortSearchResults = (results, keyword) => {
  const { browserLocale } = getWeatherLocale();
  return [...results].sort((left, right) => {
    const scoreDiff = scoreSearchResult(right, keyword) - scoreSearchResult(left, keyword);
    if (scoreDiff !== 0) return scoreDiff;
    const leftPrimary = normalizeText(left.display?.primary || left.name);
    const rightPrimary = normalizeText(right.display?.primary || right.name);
    return leftPrimary.localeCompare(rightPrimary, browserLocale);
  });
};

const mergeSearchResults = (results, keyword) => {
  const merged = new Map();
  results.forEach((location) => {
    if (!location) return;
    const key = buildLocationKey(location);
    const existing = merged.get(key);
    if (!existing || scoreSearchResult(location, keyword) > scoreSearchResult(existing, keyword)) {
      merged.set(key, location);
    }
  });
  return sortSearchResults([...merged.values()], keyword).slice(0, SEARCH_RESULT_LIMIT);
};

const fetchOpenMeteoSearch = async ({ keyword, signal, preferChina }) => {
  const { apiLanguage } = getWeatherLocale();
  const url = new URL(`${OPEN_METEO_GEOCODING_BASE_URL}/search`);
  url.searchParams.set('name', keyword);
  url.searchParams.set('count', '20');
  url.searchParams.set('language', apiLanguage);
  url.searchParams.set('format', 'json');
  if (preferChina) {
    url.searchParams.set('countryCode', 'CN');
  }
  const payload = await fetchJson(url, { signal });
  if (!Array.isArray(payload?.results)) return [];
  return payload.results
    .map((result) => {
      const normalized = normalizeLocation(result);
      if (!normalized) return null;
      return { ...normalized, searchSource: 'open-meteo' };
    })
    .filter(Boolean);
};

const isLikelyNominatimArea = (payload) => {
  const className = normalizeText(payload?.class).toLowerCase();
  const type = normalizeText(payload?.type).toLowerCase();
  if (className === 'boundary' || type === 'administrative') return true;
  return NOMINATIM_ALLOWED_TYPES.has(type);
};

const normalizeNominatimSearchResult = (payload) => {
  if (!payload || !isLikelyNominatimArea(payload)) return null;
  const address = payload.address || {};
  const normalized = normalizeLocation({
    latitude: payload.lat,
    longitude: payload.lon,
    name: pickFirstText(
      address.county,
      address.city_district,
      address.district,
      address.city,
      address.town,
      address.village,
      payload.name,
    ),
    admin1: pickFirstText(address.state, address.region, address.province),
    admin2: pickFirstText(address.city, address.town, address.municipality, address.state_district),
    admin3: pickFirstText(
      address.county,
      address.city_district,
      address.district,
      address.suburb,
      address.township,
      address.village,
    ),
    country: address.country,
    countryCode: address.country_code,
  });

  return normalized ? { ...normalized, searchSource: 'nominatim' } : null;
};

const fetchNominatimSearch = async ({ keyword, signal, preferChina }) => {
  const { browserLocale } = getWeatherLocale();
  const url = new URL(NOMINATIM_SEARCH_BASE_URL);
  url.searchParams.set('q', keyword);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('limit', '12');
  url.searchParams.set('accept-language', browserLocale);
  if (preferChina) {
    url.searchParams.set('countrycodes', 'cn');
  }
  const payload = await fetchJson(url, {
    signal,
    headers: { 'Accept-Language': browserLocale },
  });
  if (!Array.isArray(payload)) return [];
  return payload
    .map((result) => normalizeNominatimSearchResult(result))
    .filter(Boolean);
};

const searchPrimarySources = async ({ keyword, signal, preferChina }) => {
  const [openMeteoResult, nominatimResult] = await Promise.allSettled([
    fetchOpenMeteoSearch({ keyword, signal, preferChina }),
    fetchNominatimSearch({ keyword, signal, preferChina }),
  ]);

  return [
    ...(openMeteoResult.status === 'fulfilled' ? openMeteoResult.value : []),
    ...(nominatimResult.status === 'fulfilled' ? nominatimResult.value : []),
  ];
};

export const searchWeatherLocations = async ({ query, signal }) => {
  const keyword = normalizeText(query);
  if (!keyword) return [];

  const preferChina = shouldPreferChinaSearch(keyword);
  const keywords = buildSearchKeywords(keyword);
  let merged = mergeSearchResults(
    await searchPrimarySources({ keyword: keywords[0], signal, preferChina }),
    keyword,
  );

  for (const variant of keywords.slice(1)) {
    if (merged.length >= SEARCH_RESULT_LIMIT) break;
    try {
      const extraResults = await fetchNominatimSearch({ keyword: variant, signal, preferChina });
      merged = mergeSearchResults([...merged, ...extraResults], keyword);
    } catch {
      continue;
    }
  }

  return merged;
};
