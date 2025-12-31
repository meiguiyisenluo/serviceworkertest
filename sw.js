const CACHE_VERSION = "v1.1.17";
const CACHE_NAME = "cache-" + CACHE_VERSION;

const PRECACHE_URLS = ["/index.html", "/offline.html"];

self.addEventListener("install", (event) => {
  //   console.log("install", CACHE_VERSION, event);
  // event.waitUntil 确保安装过程不会提前结束
  // 直到缓存操作完成，SW 才会进入“等待”状态
  event.waitUntil(
    caches
      .open(CACHE_NAME) // 打开指定名称的缓存
      .then((cache) => cache.addAll(PRECACHE_URLS)) // 添加所有资源到缓存
      .then(() => {
        // 跳过等待阶段，立即激活新 SW
        // 否则需要手动刷新或关闭所有页面才能激活
        self.skipWaiting();
      })
  );
});

self.addEventListener("activate", (event) => {
  //   console.log("activate", CACHE_VERSION, event);

  // 清理不再使用的缓存
  // 只保留当前版本的缓存，删除旧版本
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((name) => {
          // 如果缓存名不是当前版本，也不是 API 缓存，就删除
          if (name !== CACHE_NAME) {
            return caches.delete(name);
          }
        })
      );
    })
  );

  self.clients.claim();
});

self.addEventListener("fetch", async (event) => {
  const { request } = event;

  // 非http 略过
  if (!request.url.startsWith("http")) return;

  // html跳转 略过
  if (request.mode === "navigate") {
    event.respondWith(handleHtmlRequest(request));
    return;
  }

  // mock
  if (request.url === "http://localhost/test") {
    const response = new Response(
      JSON.stringify({ a: "a", b: "b", c: "c", d: "d", e: "e", f: "f" })
    );
    // console.log("response", response);
    event.respondWith(response);
    return;
  }

  console.log("fetch", request.url, request.mode);

  event.respondWith(handleStaticRequest(request));
});

async function handleStaticRequest(request) {
  // 先查缓存
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) {
    console.log("from cache", request.url);
    return cached;
  }

  console.log("from fetch", request.url);

  // 缓存没有，请求网络
  const response = await fetch(request);

  // 将网络响应存入缓存，供下次使用
  // clone() 是因为 Response 只能读一次
  cache.put(request, response.clone());

  return response;
}

async function handleHtmlRequest(request) {
  // 先查缓存
  const cached = await caches.match(request);
  if (cached) {
    console.log("from cache", request.url);
    return cached;
  }
  console.log("from fetch", request.url);

  // 缓存没有，尝试网络请求
  try {
    const response = await fetch(request);
    return response;
  } catch (error) {
    // 网络失败，返回离线页面
    const offline = await caches.match("/offline.html");
    return offline;
  }
}
