var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// electron/preload.ts
var preload_exports = {};
module.exports = __toCommonJS(preload_exports);
var import_electron = require("electron");
var electronAPI = {
  isElectron: true,
  platform: process.platform,
  spout: {
    getSystemStatus: () => import_electron.ipcRenderer.invoke("spout:getSystemStatus"),
    getAdapters: () => import_electron.ipcRenderer.invoke("spout:getAdapters"),
    createSender: (config) => import_electron.ipcRenderer.invoke("spout:createSender", config),
    updateTexture: (config) => import_electron.ipcRenderer.invoke("spout:updateTexture", config),
    getReceiverCount: (name) => import_electron.ipcRenderer.invoke("spout:getReceiverCount", name),
    destroySender: (name) => import_electron.ipcRenderer.invoke("spout:destroySender", name)
  },
  updates: {
    getInfo: () => import_electron.ipcRenderer.invoke("updates:getInfo"),
    selectPackage: () => import_electron.ipcRenderer.invoke("updates:selectPackage"),
    selectPackagePath: (path) => import_electron.ipcRenderer.invoke("updates:selectPackagePath", path),
    getDroppedFilePath: (file) => import_electron.webUtils.getPathForFile(file),
    verifyAndPrepare: () => import_electron.ipcRenderer.invoke("updates:verifyAndPrepare"),
    installPrepared: () => import_electron.ipcRenderer.invoke("updates:installPrepared"),
    cancel: () => import_electron.ipcRenderer.invoke("updates:cancel"),
    restart: () => import_electron.ipcRenderer.invoke("updates:restart"),
    onProgress: (listener) => {
      const handler = (_event, progress) => listener(progress);
      import_electron.ipcRenderer.on("updates:progress", handler);
      return () => {
        import_electron.ipcRenderer.removeListener("updates:progress", handler);
      };
    }
  }
};
import_electron.contextBridge.exposeInMainWorld("electronAPI", electronAPI);
