declare module 'electron' {
  export class BrowserWindow {
    constructor(options?: any);
    loadURL(url: string): Promise<void>;
    loadFile(filePath: string): Promise<void>;
    on(event: string, callback: (...args: any[]) => void): this;
    isDestroyed(): boolean;
    webContents: any;
    static getAllWindows(): BrowserWindow[];
  }
  export const app: any;
  export const dialog: any;
  export const ipcMain: any;
  export const ipcRenderer: any;
  export const contextBridge: any;
  export const screen: any;
  export const nativeTheme: any;
  export const webUtils: {
    getPathForFile(file: File): string;
  };
}
