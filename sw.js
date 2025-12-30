const CACHE_VERSION = "v1.0.10";

self.addEventListener("install", (event) => {
  //   console.log("install", CACHE_VERSION, event);
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  //   console.log("activate", CACHE_VERSION, event);
  self.clients.claim();
});

self.addEventListener("fetch", async (event) => {
  const { request } = event;
  //   console.log("fetch", request.url);

  //   if (request.url === "https://test.r2.1591420.xyz/ceshitup/bizhi/01.png") {
  //     console.log('match')
  //     event.respondWith(new Error("test error"));
  //     return;
  //   }

  // mock
  if (request.url === "http://localhost/test") {
    const response = new Response(
      JSON.stringify({ a: "a", b: "b", c: "c", d: "d", e: "e", f: "f" })
    );
    // console.log("response", response);
    event.respondWith(response);
    return;
  }
});
