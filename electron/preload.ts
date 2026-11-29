import { contextBridge, ipcRenderer, webUtils } from 'electron';

export interface ElectronSpoutAPI {
  isElectron: boolean;
  getSystemStatus: () => Promise<{
    isElectron: boolean;
    isNativeLoaded: boolean;
    spoutVersion: string;
    directXVersion: string;
    activeOutputs: number;
  }>;
  getAdapters: () => Promise<Array<{
    name: string;
    vendor: string;
    description: string;
    isDedicatedGpu: boolean;
    backend: string;
  }>>;
  createSender: (config: {
    name: string;
    width: number;
    height: number;
    fps?: number;
    format?: string;
  }) => Promise<{ success: boolean; handleId?: string; error?: string; simulated?: boolean }>;
  updateTexture: (config: {
    name: string;
    width: number;
    height: number;
  }) => Promise<{ success: boolean; error?: string; simulated?: boolean }>;
  getReceiverCount: (name: string) => Promise<number>;
  destroySender: (name: string) => Promise<{ success: boolean }>;
}

export interface ElectronUpdateAPI {
  getInfo: () => Promise<{
    variant: 'standard' | 'studio' | 'designer';
    appId: string;
    productName: string;
    version: string;
    supported: boolean;
  }>;
  selectPackage: () => Promise<{ cancelled: true } | { cancelled: false; fileName: string }>;
  selectPackagePath: (path: string) => Promise<{ fileName: string }>;
  getDroppedFilePath: (file: File) => string;
  verifyAndPrepare: () => Promise<{ version: string; productName: string; releaseNotes: string }>;
  installPrepared: () => Promise<{ started: true }>;
  cancel: () => Promise<{ cancelled: true }>;
  restart: () => Promise<{ started: true }>;
  onProgress: (listener: (progress: { percent: number; message: string }) => void) => () => void;
}

const electronAPI = {
  isElectron: true,
  platform: process.platform,
  spout: {
    getSystemStatus: () => ipcRenderer.invoke('spout:getSystemStatus'),
    getAdapters: () => ipcRenderer.invoke('spout:getAdapters'),
    createSender: (config: any) => ipcRenderer.invoke('spout:createSender', config),
    updateTexture: (config: any) => ipcRenderer.invoke('spout:updateTexture', config),
    getReceiverCount: (name: string) => ipcRenderer.invoke('spout:getReceiverCount', name),
    destroySender: (name: string) => ipcRenderer.invoke('spout:destroySender', name),
  },
  updates: {
    getInfo: () => ipcRenderer.invoke('updates:getInfo'),
    selectPackage: () => ipcRenderer.invoke('updates:selectPackage'),
    selectPackagePath: (path: string) => ipcRenderer.invoke('updates:selectPackagePath', path),
    getDroppedFilePath: (file: File) => webUtils.getPathForFile(file),
    verifyAndPrepare: () => ipcRenderer.invoke('updates:verifyAndPrepare'),
    installPrepared: () => ipcRenderer.invoke('updates:installPrepared'),
    cancel: () => ipcRenderer.invoke('updates:cancel'),
    restart: () => ipcRenderer.invoke('updates:restart'),
    onProgress: (listener: (progress: { percent: number; message: string }) => void) => {
      const handler = (_event: unknown, progress: { percent: number; message: string }) => listener(progress);
      ipcRenderer.on('updates:progress', handler);
      return () => {
        ipcRenderer.removeListener('updates:progress', handler);
      };
    },
  } satisfies ElectronUpdateAPI,
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);

declare global {
  interface Window {
    electronAPI?: typeof electronAPI;
  }
}
