const CACHE_NAME = "kerno-v1";
const OFFLINE_URL = "/offline";
const PRECACHE_PAGES = ["/", OFFLINE_URL];
const ASSET_PATTERN = /\/_next\/static\/[^"'\s)<>,\\]+/g;

function isPrivatePath(pathname) {
  return pathname === "/auth" || pathname.startsWith("/auth/");
}

function isCacheablePage(response) {
  return response.ok && !response.redirected && (response.headers.get("content-type") ?? "").includes("text/html");
}

async function cacheAsset(cache, url) {
  if (await cache.match(url, { ignoreVary: true })) {
    return;
  }

  const response = await fetch(url);
  if (response.ok) {
    await cache.put(url, response);
  }
}

// Client-side route changes never issue a document request, so pages are fetched
// and stored explicitly together with the build assets their HTML references.
async function cachePage(pathname) {
  const response = await fetch(pathname, { headers: { accept: "text/html" }, cache: "no-store" });
  if (!isCacheablePage(response)) {
    throw new Error(`Cannot cache ${pathname}`);
  }

  const cache = await caches.open(CACHE_NAME);
  await cache.put(pathname, response.clone());
  const assets = new Set((await response.text()).match(ASSET_PATTERN));
  await Promise.allSettled([...assets].map((url) => cacheAsset(cache, url)));
}

self.addEventListener("install", (event) => {
  event.waitUntil(Promise.all(PRECACHE_PAGES.map(cachePage)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key.startsWith("kerno-") && key !== CACHE_NAME).map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type !== "CACHE_PAGE") {
    return;
  }

  const { pathname, assets } = event.data;
  const page = new URL(pathname, self.location.origin);
  if (page.origin !== self.location.origin) {
    return;
  }

  const staticAssets = assets.filter((url) => url.startsWith(`${self.location.origin}/_next/static/`));

  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled([
        ...(isPrivatePath(page.pathname) ? [] : [cachePage(page.pathname)]),
        ...staticAssets.map((url) => cacheAsset(cache, url)),
      ]),
    ),
  );
});

async function handleNavigation(event, url) {
  const isPrivate = isPrivatePath(url.pathname);

  try {
    const response = await fetch(event.request);
    if (!isPrivate && isCacheablePage(response)) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(url.pathname, copy)));
    }
    return response;
  } catch {
    const cache = await caches.open(CACHE_NAME);
    const cached = isPrivate ? undefined : await cache.match(url.pathname, { ignoreVary: true });
    return cached ?? (await cache.match(OFFLINE_URL, { ignoreVary: true })) ?? Response.error();
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request, { ignoreVary: true });
  if (cached) {
    return cached;
  }

  const response = await fetch(request);
  if (response.ok) {
    await cache.put(request, response.clone());
  }
  return response;
}

async function staleWhileRevalidate(event) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(event.request, { ignoreVary: true });
  const refresh = fetch(event.request).then(async (response) => {
    if (response.ok) {
      await cache.put(event.request, response.clone());
    }
    return response;
  });

  if (!cached) {
    return refresh;
  }

  event.waitUntil(refresh.catch(() => undefined));
  return cached;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Cross-origin covers Supabase and browser-extension URLs.
  if (request.method !== "GET" || url.origin !== self.location.origin) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(handleNavigation(event, url));
  } else if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request));
  } else if (url.pathname.startsWith("/icons/") || url.pathname === "/favicon.svg" || request.destination === "font") {
    event.respondWith(staleWhileRevalidate(event));
  }
});
