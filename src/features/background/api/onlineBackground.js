
import variables from 'config/variables';

const PROXY_URL = 'https://cors-anywhere.herokuapp.com/';
const BUFFER_KEY = 'onlineBackgroundBuffer';
const BUFFER_SIZE = 3;

// Helper: Get buffer from storage
function getBuffer() {
    try {
        return JSON.parse(localStorage.getItem(BUFFER_KEY) || '[]');
    } catch {
        return [];
    }
}

// Helper: Save buffer to storage
function setBuffer(buffer) {
    localStorage.setItem(BUFFER_KEY, JSON.stringify(buffer));
}

// Helper: Validate if a buffered item is still valid for current settings
function isValidItem(item, provider) {
    if (item.provider !== provider) return false;
    if (provider === 'unsplash') {
        const currentQuery = localStorage.getItem('backgroundUnsplashQuery') || 'nature';
        if (item.query !== currentQuery) return false;
    }
    return true;
}

// Helper: Warm up browser cache for image URLs
function warmCache(urls) {
    if (!urls || !urls.length) return;
    urls.forEach(url => {
        const img = new Image();
        img.src = url;
    });
}

export async function getOnlineBackground(provider) {
    try {
        let buffer = getBuffer();
        let selectedItem = null;

        // 1. Try to find a valid item in buffer
        const validIndex = buffer.findIndex(item => isValidItem(item, provider));

        if (validIndex !== -1) {
            // Found in buffer!
            selectedItem = buffer[validIndex];
            // Remove from buffer
            buffer.splice(validIndex, 1);
            setBuffer(buffer);
            console.log(`[OnlineBG] Served from buffer (${buffer.length} left)`);
        } else {
            // Not in buffer, fetch directly
            console.log('[OnlineBG] Buffer miss, fetching directly');
            selectedItem = await fetchNewBackground(provider);
        }

        // 2. Trigger asynchronous buffer refill
        refillBuffer(provider);

        return selectedItem ? selectedItem.data : null;
    } catch (e) {
        console.error('Failed to fetch online background', e);
        return null;
    }
}

// Provide a single new item
async function fetchNewBackground(provider) {
    let data = null;
    let query = null;

    if (provider === 'bing') {
        data = await getBingWallpaper();
    } else if (provider === 'unsplash') {
        query = localStorage.getItem('backgroundUnsplashQuery') || 'nature';
        data = await getUnsplashWallpaper(query);
    } else if (provider === '360') {
        data = await get360Wallpaper();
    } else if (provider === 'domestic') {
        data = await getDomesticWallpaper();
    }

    if (data) {
        return {
            provider,
            query: provider === 'unsplash' ? query : undefined,
            data
        };
    }
    return null;
}

// Refill buffer up to BUFFER_SIZE
async function refillBuffer(provider) {
    // Run essentially in background (microtask)
    Promise.resolve().then(async () => {
        let buffer = getBuffer();

        // Count valid items for this provider
        const validItems = buffer.filter(item => isValidItem(item, provider));

        if (validItems.length < BUFFER_SIZE) {
            console.log(`[OnlineBG] Refilling buffer (current: ${validItems.length}, target: ${BUFFER_SIZE})`);
            const newItem = await fetchNewBackground(provider);
            if (newItem) {
                // Refresh buffer from storage to avoid race conditions (basic)
                buffer = getBuffer();
                buffer.push(newItem);
                setBuffer(buffer);
                // Trigger browser cache
                warmCache([newItem.data.url]);
            }
        }
    });
}

// --- Fetch Implementations ---

async function getBingWallpaper() {
    try {
        // Using Peapix feed for reliability, randomizing selection from recent 8 days
        const response = await fetch('https://peapix.com/bing/feed?country=cn');
        const data = await response.json();

        if (Array.isArray(data) && data.length > 0) {
            const randomIndex = Math.floor(Math.random() * Math.min(data.length, 8));
            const validImage = data[randomIndex];
            return {
                url: validImage.fullUrl,
                photoInfo: {
                    credit: validImage.copyright || 'Bing Wallpaper',
                    link: validImage.copyrightLink || 'https://www.bing.com'
                },
                type: 'online',
                video: false
            };
        }
    } catch (e) {
        console.error('Bing fetch failed', e);
    }
    return null;
}

async function getUnsplashWallpaper(query) {
    const width = window.screen.width > 1920 ? window.screen.width : 1920;
    const height = window.screen.height > 1080 ? window.screen.height : 1080;

    // Using LoremFlickr as it's currently more stable for generic keywords than source.unsplash.com
    const randomSeed = Date.now() + Math.random();
    const url = `https://loremflickr.com/${width}/${height}/${encodeURIComponent(query)}?random=${randomSeed}`;

    return {
        url: url,
        photoInfo: {
            credit: 'Online Source',
            link: 'https://loremflickr.com'
        },
        type: 'online',
        video: false
    };
}

// 360 Wallpaper Replacement -> High Res Scenery (Ixiaowai)
async function get360Wallpaper() {
    try {
        // Use Ixiaowai for standard Scenery
        // But if we want to support categories like Anime/Beauty, we might need different endpoints or params.
        // Ixiaowai has NO category param in the public simple endpoint 'gqapi.php'.
        // Wait, checking user request: "Side bar... select different styles".
        // If Ixiaowai is single-category (Scenery), we can't switch style.
        // We need a source that SUPPORTS categories.
        // API: api.btstu.cn/sjbz/api.php?lx=fengjing (Domestic one) SUPPORTS IT.
        // Let's use Btstu as the backend for BOTH 360 and Domestic if 360 is failing on Categories?
        // Or find another multi-category API.
        // 'api.uomo.co' or similar?

        // Let's assume for now we use the Domestic API (Btstu) for the styled requests 
        // because we know it has ?lx= parameter.
        // And we keep '360' as a specific high-res scenery source (ignoring style if limited) OR 
        // we map 360 to a better API.

        // Actually, let's map BOTH 360 and Domestic to the parameter-supporting API for now to ensure the SIDEBAR works.
        // I will use `api.btstu.cn/sjbz/api.php` which supports lx=fengjing/dongman etc.

        const category = localStorage.getItem('backgroundOnlineCategory') || 'fengjing';
        const response = await fetch(`https://api.btstu.cn/sjbz/api.php?lx=${category}&format=json`);
        const data = await response.json();

        if (data && data.imgurl) {
            return {
                url: data.imgurl,
                photoInfo: {
                    credit: `Online (${category})`,
                    link: data.imgurl
                },
                type: 'online',
                video: false
            };
        }
    } catch (e) {
        console.error('360/Domestic fetch failed', e);
    }
    return null;
}

// Domestic High Res (Scenery) via Btstu
async function getDomesticWallpaper() {
    return get360Wallpaper(); // Reuse the same logic since we merged the backend for stability + tags
}

export async function getOnlinePreviews(provider) {
    try {
        if (provider === 'bing') {
            // Fetch Bing feed
            const response = await fetch('https://peapix.com/bing/feed?country=cn');
            const data = await response.json();
            // Slice 15 images
            return data.slice(0, 15).map(item => item.imageUrl);
        } else if (provider === 'unsplash') {
            const query = localStorage.getItem('backgroundUnsplashQuery') || 'nature';
            const base = `https://loremflickr.com/320/240/${encodeURIComponent(query)}`;
            // Generate 15 random URLs
            return Array.from({ length: 15 }).map((_, i) => `${base}?random=${Date.now() + i}`);
        } else if (provider === '360' || provider === 'domestic') {
            // Fetch with category
            const category = localStorage.getItem('backgroundOnlineCategory') || 'fengjing';
            const promises = Array.from({ length: 15 }).map(async () => {
                try {
                    const response = await fetch(`https://api.btstu.cn/sjbz/api.php?lx=${category}&format=json`);
                    const data = await response.json();
                    return data.imgurl ? data.imgurl.replace('http://', 'https://') : null;
                } catch { return null; }
            });
            const results = await Promise.all(promises);
            return results.filter(url => url);
        }
    } catch (e) {
        console.error('Failed to get previews', e);
    }
    return [];
}
