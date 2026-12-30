const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('arcadeHubNative', {
  isDesktopApp: true,
  runtime: 'electron',
  platform: process.platform,
  arch: process.arch,
});
