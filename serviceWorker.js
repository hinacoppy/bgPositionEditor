/* serviceWorker.js */
// (参考) https://developer.mozilla.org/ja/docs/Web/Progressive_web_apps/Offline_Service_workers
'use strict';

const cacheName = 'bgPositionEdtor-v20261210';
const ORIGIN = location.origin; //ポート番号を含むorigin(LAN内IP:ポートなどでも動作させる)

const contentToCache = [
  ORIGIN + '/bgPositionEdtor/',
  ORIGIN + '/bgPositionEdtor/index.html',
  ORIGIN + '/bgPositionEdtor/manifest.json',
  ORIGIN + '/bgPositionEdtor/icon/favicon.ico',
  ORIGIN + '/bgPositionEdtor/icon/apple-touch-icon.png',
  ORIGIN + '/bgPositionEdtor/icon/android-chrome-96x96.png',
  ORIGIN + '/bgPositionEdtor/icon/android-chrome-192x192.png',
  ORIGIN + '/bgPositionEdtor/icon/android-chrome-512x512.png',
  ORIGIN + '/bgPositionEdtor/css/BG_position_editor.css',
  ORIGIN + '/css/FloatWindow4.css',
  ORIGIN + '/js/html2canvas.min.js',
  ORIGIN + '/js/FloatWindow4.js',
  ORIGIN + '/js/BgUtil_class.js',
  ORIGIN + '/js/BgXgid_class.js',
  ORIGIN + '/js/BgHtmlBoard_class.js',
  ORIGIN + '/js/BgXgFontBoard_class.js',
  ORIGIN + '/js/BgTextBoard_class.js',
  ORIGIN + '/js/BgSvgBoard2_class.js',
  ORIGIN + '/js/BgCanvasBoard2_class.js',
  ORIGIN + '/bgPositionEdtor/js/BgPositionEditor_class.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(cacheName).then((cache) => {
      return cache.addAll(contentToCache);
    })
  );
  self.skipWaiting();
});
self.addEventListener('fetch', (e) => {
  e.respondWith(
    caches.match(e.request).then((r) => {
      return r || fetch(e.request).then((response) => {
        //正常応答(200番台)かつhttp(s)のGETだけキャッシュする
        //(404/500のキャッシュ固定化や、chrome-extension: 等のエラーを防ぐ)
        if (response.ok && e.request.method === 'GET' && e.request.url.startsWith('http')) {
          const copy = response.clone();
          caches.open(cacheName).then((cache) => cache.put(e.request, copy));
        }
        return response;
      }).catch(() => Response.error()); //オフラインで未キャッシュの場合は通常のネットワークエラーとして扱う
    })
  );
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keyList) => {
      return Promise.all(keyList.map((key) => {
        const [kyappname, kyversion] = key.split('-');
        const [cnappname, cnversion] = cacheName.split('-');
        if (kyappname === cnappname && kyversion !== cnversion) {
          return caches.delete(key);
        }
      }));
    })
  );
});
