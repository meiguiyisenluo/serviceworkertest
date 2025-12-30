// 如何更新缓存？

// 修改 CACHE_VERSION = 'v1.0.1'
// 构建并部署新版本
// 用户访问时，浏览器发现新版本 SW
// 新 SW 安装 → 激活时删除旧缓存 → 控制页面

// 为什么必须改版本号？
// 浏览器通过 SW 文件内容判断是否更新。
// 如果不改版本号，即使内容变了，浏览器也可能认为没有更新。


// 缓存版本号，用于更新机制
// 当你修改了缓存内容，必须更新版本号，否则浏览器不会安装新 SW
const CACHE_VERSION = "v1.0.0";
const CACHE_NAME = `huanc-cache-${CACHE_VERSION}`;

// API 缓存单独管理，避免静态资源更新时清掉 API 数据
const API_CACHE_NAME = "api-cache-v1";

// 要在安装阶段预缓存的资源
// 包括首页、CSS、JS、图片、离线页
// 这些资源在首次加载时就会被存到本地
const PRECACHE_URLS = [
  "/",
  "/index.html",
  "/style.css",
  "/main.js",
  "/logo.png",
  "/offline.html", // 必须提前缓存，否则离线时无法显示
];

self.addEventListener("install", (event) => {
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
  // 清理不再使用的缓存
  // 只保留当前版本的缓存，删除旧版本
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((name) => {
          // 如果缓存名不是当前版本，也不是 API 缓存，就删除
          if (name !== CACHE_NAME && name !== API_CACHE_NAME) {
            return caches.delete(name);
          }
        })
      );
    })
  );

  // 让当前 SW 立即控制所有客户端（页面）
  // 否则只有新打开的页面才会被控制
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // 如果是页面跳转请求（如刷新、点击链接）
  // 需要特殊处理，因为页面可能已离线
  if (request.mode === "navigate") {
    event.respondWith(handleHtmlRequest(request));
    return;
  }

  // 如果是 API 请求（如 /api/users）
  // 使用“网络优先”策略
  if (request.url.includes("/api/")) {
    event.respondWith(handleApiRequest(request));
    return;
  }

  // 其他静态资源（CSS、JS、图片等）
  // 使用“缓存优先”策略
  event.respondWith(handleStaticRequest(request));
});

async function handleHtmlRequest(request) {
  // 先查缓存
  const cached = await caches.match(request);
  if (cached) return cached;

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

async function handleStaticRequest(request) {
  // 先查缓存
  const cached = await caches.match(request);
  if (cached) return cached;

  // 缓存没有，请求网络
  const response = await fetch(request);

  // 将网络响应存入缓存，供下次使用
  // clone() 是因为 Response 只能读一次
  const cache = await caches.open(CACHE_NAME);
  cache.put(request, response.clone());

  return response;
}

async function handleApiRequest(request) {
  try {
    // 先尝试网络请求
    const response = await fetch(request);

    // 成功后存入缓存
    const cache = await caches.open(API_CACHE_NAME);
    cache.put(request, response.clone());

    return response;
  } catch (error) {
    // 网络失败，返回缓存数据
    const cached = await caches.match(request);
    return cached;
  }
}

self.addEventListener("message", (event) => {
  if (event.data.type === "GET_CACHE_INFO") {
    // 获取所有缓存名称
    caches.keys().then((cacheNames) => {
      // 通过 port 回复
      event.ports[0].postMessage({
        type: "CACHE_INFO",
        caches: cacheNames,
        version: CACHE_VERSION,
      });
    });
  }
});
