(async function waitForLatestSW() {
  if (!("serviceWorker" in navigator)) return;

  await new Promise((resolve) => window.addEventListener("load", resolve));

  let hasNewVersion = false;

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    console.log("新版本已激活");
    init();
  });

  const reg = await navigator.serviceWorker.register("/sw.js");

  // 监听是否发现新版本
  reg.addEventListener("updatefound", () => {
    console.log("发现新版本");
    hasNewVersion = true;
  });

  setTimeout(() => {
    if (!hasNewVersion) {
      console.log("没有新版本");
      init();
    }
  }, 500);

  // 手动触发检查
  reg.update();
})();

function init() {
  const img = new Image();
  img.src = "./assets/01.png";
  document.body.appendChild(img);

  fetch("/test")
    .then((_) => _.json())
    .then(console.log);
}

//   const getCacheInfo = () => {
//     // 创建一个消息通道，用于双向通信
//     const channel = new MessageChannel();

//     // 接收来自 SW 的回复
//     channel.port1.onmessage = (event) => {
//       if (event.data.type === "CACHE_INFO") {
//         console.log("缓存信息:", event.data);
//       }
//     };

//     // 发送消息给 SW，携带 port2
//     navigator.serviceWorker.controller.postMessage(
//       { type: "GET_CACHE_INFO" },
//       [channel.port2]
//     );
//   };
