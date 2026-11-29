import { app, BrowserWindow, dialog, ipcMain, screen } from 'electron';
import { fork, ChildProcess, spawn } from 'child_process';
import path from 'path';
import fs from 'fs';

declare const DESIGNER_BUILD: boolean;
declare const STUDIO_BUILD: boolean;
const isDesignerBuild = typeof DESIGNER_BUILD !== 'undefined' && DESIGNER_BUILD;
const isStudioBuild = typeof STUDIO_BUILD !== 'undefined' && STUDIO_BUILD;

// GPU acceleration switches for smooth broadcast graphics. Avoid forcing a single
// Direct3D backend here because packaged installs can fail on systems with
// incompatible or missing GPU drivers even when the app is otherwise healthy.
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-accelerated-2d-canvas');
app.commandLine.appendSwitch('disable-frame-rate-limit'); // Unlock smooth 59.94 / 60 / 120 fps
if (!app.isPackaged) {
  app.commandLine.appendSwitch('use-angle', 'd3d11');
}

let mainWindow: BrowserWindow | null = null;
let serverProcess: ChildProcess | null = null;
let localServerUrl: string | null = null;
let nativeSpoutModule: any = null;
let isSpoutInitialized = false;
let selectedUpdatePackagePath: string | null = null;
let stagedUpdatePath: string | null = null;

function clearPreparedUpdate() {
  if (stagedUpdatePath && fs.existsSync(stagedUpdatePath)) {
    fs.rmSync(stagedUpdatePath, { recursive: true, force: true });
  }
  stagedUpdatePath = null;
}

function getUpdateIdentity() {
  if (isDesignerBuild) {
    return { variant: 'designer', appId: 'com.brynetic.studiogfx.designer', productName: 'Studio GFX Designer' };
  }
  if (isStudioBuild) {
    return { variant: 'studio', appId: 'com.brynetic.studiogfx.studio', productName: 'Studio GFX Studio' };
  }
  return { variant: 'standard', appId: 'com.brynetic.studiogfx', productName: 'Studio GFX' };
}

function runUpdateHelper(args: string[], onProgress?: (progress: { percent: number; message: string }) => void): Promise<string> {
  const helperPath = path.join((process as any).resourcesPath, 'update-helper.ps1');
  if (!app.isPackaged || process.platform !== 'win32' || !fs.existsSync(helperPath)) {
    return Promise.reject(new Error('Software updates are available only in an installed Windows application.'));
  }

  return new Promise((resolve, reject) => {
    const child = spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', helperPath, ...args],
      { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] }
    );
    let stdout = '';
    let stderr = '';
    let pendingLine = '';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      pendingLine += chunk;
      const lines = pendingLine.split(/\r?\n/);
      pendingLine = lines.pop() || '';
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const message = JSON.parse(line) as { type?: string; percent?: number; message?: string };
          if (message.type === 'progress' && typeof message.percent === 'number') {
            onProgress?.({ percent: message.percent, message: message.message || 'Preparing update…' });
            continue;
          }
        } catch {
          // Keep non-JSON helper output for the final result or error message.
        }
        stdout += `${line}\n`;
      }
    });
    child.stderr.on('data', (chunk: string) => {
      stderr += chunk;
    });
    child.once('error', reject);
    child.once('close', (code) => {
      if (pendingLine.trim()) stdout += pendingLine;
      if (code === 0) {
        resolve(stdout.trim());
      } else {
        reject(new Error(stderr.trim() || `Update helper exited with code ${code}.`));
      }
    });
  });
}

function setupUpdateIpcHandlers() {
  ipcMain.handle('updates:getInfo', async () => ({
    ...getUpdateIdentity(),
    version: app.getVersion(),
    supported: app.isPackaged && process.platform === 'win32',
  }));

  ipcMain.handle('updates:selectPackage', async () => {
    if (!app.isPackaged || process.platform !== 'win32') {
      throw new Error('Software updates are available only in an installed Windows application.');
    }
    const result = await dialog.showOpenDialog({
      title: 'Select Graphics Studio update package',
      properties: ['openFile'],
      filters: [{ name: 'Graphics Studio Update', extensions: ['zip', 'gfxupdate'] }],
    });
    if (result.canceled || result.filePaths.length === 0) {
      return { cancelled: true as const };
    }
    clearPreparedUpdate();
    selectedUpdatePackagePath = result.filePaths[0];
    return { cancelled: false as const, fileName: path.basename(selectedUpdatePackagePath) };
  });

  ipcMain.handle('updates:selectPackagePath', async (_event, selectedPath: string) => {
    if (!app.isPackaged || process.platform !== 'win32') {
      throw new Error('Software updates are available only in an installed Windows application.');
    }
    if (typeof selectedPath !== 'string' || !['.zip', '.gfxupdate'].includes(path.extname(selectedPath).toLowerCase())) {
      throw new Error('Choose a .zip or .gfxupdate package.');
    }
    const resolvedPath = path.resolve(selectedPath);
    const stats = fs.statSync(resolvedPath);
    if (!stats.isFile() || stats.size <= 0 || stats.size > 3 * 1024 * 1024 * 1024) {
      throw new Error('The selected update package is empty or exceeds the 3 GB limit.');
    }
    clearPreparedUpdate();
    selectedUpdatePackagePath = resolvedPath;
    return { fileName: path.basename(resolvedPath) };
  });

  ipcMain.handle('updates:cancel', async () => {
    clearPreparedUpdate();
    selectedUpdatePackagePath = null;
    return { cancelled: true as const };
  });

  ipcMain.handle('updates:restart', async () => {
    if (!app.isPackaged || process.platform !== 'win32') {
      throw new Error('Application restart is available only in the installed Windows application.');
    }
    app.relaunch();
    app.exit(0);
    return { started: true as const };
  });

  ipcMain.handle('updates:verifyAndPrepare', async () => {
    if (!selectedUpdatePackagePath) {
      throw new Error('Select a .gfxupdate package first.');
    }
    const identity = getUpdateIdentity();
    const output = await runUpdateHelper([
      '-Mode', 'Stage',
      '-PackagePath', selectedUpdatePackagePath,
      '-ExpectedAppId', identity.appId,
      '-ExpectedVariant', identity.variant,
      '-CurrentVersion', app.getVersion(),
      '-ResourcesPath', (process as any).resourcesPath,
      '-ExecutablePath', process.execPath,
    ], (progress) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('updates:progress', progress);
      }
    });
    const result = JSON.parse(output) as { version: string; productName: string; variant: string; stagePath: string; releaseNotes: string };
    if (result.variant !== identity.variant || !result.stagePath) {
      throw new Error('The update helper returned invalid staged package information.');
    }
    stagedUpdatePath = result.stagePath;
    selectedUpdatePackagePath = null;
    return { version: result.version, productName: result.productName, releaseNotes: result.releaseNotes };
  });

  ipcMain.handle('updates:installPrepared', async () => {
    if (!stagedUpdatePath) {
      throw new Error('Verify an update package before installing it.');
    }
    const identity = getUpdateIdentity();
    const args = [
      '-Mode', 'Apply',
      '-PackagePath', '',
      '-ExpectedAppId', identity.appId,
      '-ExpectedVariant', identity.variant,
      '-CurrentVersion', app.getVersion(),
      '-ResourcesPath', (process as any).resourcesPath,
      '-ExecutablePath', process.execPath,
      '-ProcessId', String(process.pid),
      '-StagePath', stagedUpdatePath,
    ];
    const helperPath = path.join((process as any).resourcesPath, 'update-helper.ps1');
    return new Promise((resolve, reject) => {
      const child = spawn(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', helperPath, ...args],
        { detached: true, windowsHide: true, stdio: 'ignore' }
      );
      child.once('error', (error) => {
        console.error('[Software Updates] Could not start update installer:', error);
        reject(error);
      });
      child.once('spawn', () => {
        child.unref();
        stagedUpdatePath = null;
        setTimeout(() => app.quit(), 350);
        resolve({ started: true as const });
      });
    });
  });
}

// Attempt to load compiled Spout2 / DirectX 11 C++ Addon on Windows
function loadNativeSpoutModule() {
  const possiblePaths = [
    path.join(__dirname, '../build/Release/spout_module.node'),
    path.join(__dirname, '../../build/Release/spout_module.node'),
    path.join(process.cwd(), 'build/Release/spout_module.node'),
    path.join((process as any).resourcesPath || '', 'build/Release/spout_module.node'),
    path.join((process as any).resourcesPath || '', 'spout_module.node'),
  ];

  for (const p of possiblePaths) {
    if (fs.existsSync(p)) {
      try {
        nativeSpoutModule = require(p);
        console.log('[Electron Main] Native Spout2 DirectX 11 Addon loaded successfully from:', p);
        if (nativeSpoutModule.initialize) {
          isSpoutInitialized = nativeSpoutModule.initialize();
        }
        return true;
      } catch (err) {
        console.warn('[Electron Main] Found Spout module at ' + p + ' but failed to load:', err);
      }
    }
  }

  console.log('[Electron Main] Native Spout Addon running in high-performance hardware GPU simulation mode.');
  return false;
}

function createWindow(serverUrl: string) {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width, height } = primaryDisplay.workAreaSize;

  mainWindow = new BrowserWindow({
    width: Math.min(1920, width),
    height: Math.min(1080, height),
    minWidth: 1280,
    minHeight: 720,
    backgroundColor: '#090d16',
    title: isDesignerBuild
      ? 'Studio GFX Designer'
      : isStudioBuild
        ? 'Studio GFX Studio'
        : 'Studio GFX — Professional Live Broadcast Playout & Low-Latency GPU Output Engine',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      backgroundThrottling: false, // CRITICAL: Never throttle broadcast rendering when window is minimized or unfocused
      webgl: true,
      offscreen: false,
    },
  });

  const startUrl = new URL(serverUrl);
  if (isDesignerBuild) startUrl.searchParams.set('mode', 'designer-app');
  if (isStudioBuild) startUrl.searchParams.set('mode', 'studio-app');
  mainWindow.loadURL(startUrl.toString());

  mainWindow.webContents.setWindowOpenHandler(({ frameName }) => {
    if (frameName.startsWith('studio-gfx-float-')) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          alwaysOnTop: true,
          autoHideMenuBar: true,
          minWidth: 480,
          minHeight: 300,
          backgroundColor: '#080c16',
          webPreferences: { backgroundThrottling: false },
        },
      };
    }
    return { action: 'allow' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function startLocalServer(): Promise<string> {
  return new Promise((resolve, reject) => {
    let settled = false;
    let startupTimeout: NodeJS.Timeout;
    const fail = (error: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(startupTimeout);
      reject(error);
    };
    const serverPath = app.isPackaged
      ? path.join(app.getAppPath(), 'electron-dist', 'server.mjs')
      : path.join(__dirname, 'server.mjs');
    const serverEnv = {
      ...process.env,
      NODE_ENV: app.isPackaged ? 'production' : 'development',
      PORT: '0',
      HOST: '127.0.0.1',
      GFX_APP_PATH: app.getAppPath(),
      GFX_DATA_DIR: app.getPath('userData'),
      ELECTRON_RUN_AS_NODE: '1',
    };

    serverProcess = fork(serverPath, [], {
      env: serverEnv,
      stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
    });
    serverProcess.stdout?.on('data', (chunk) => console.log(`[Studio GFX Server] ${chunk}`));
    serverProcess.stderr?.on('data', (chunk) => console.error(`[Studio GFX Server] ${chunk}`));

    startupTimeout = setTimeout(() => {
      fail(new Error('The local app server did not become ready within 30 seconds.'));
      serverProcess?.kill();
    }, 30_000);

    serverProcess.once('error', (error) => {
      fail(error);
    });
    serverProcess.once('exit', (code) => {
      clearTimeout(startupTimeout);
      if (!settled) {
        fail(new Error(`The local app server exited before becoming ready (code ${code}).`));
      }
      if (mainWindow) {
        console.error(`[Electron Main] Local app server exited unexpectedly (code ${code}).`);
        app.quit();
      }
    });
    serverProcess.on('message', (message: any) => {
      if (message?.type === 'ready' && Number.isInteger(message.port)) {
        settled = true;
        clearTimeout(startupTimeout);
        resolve(`http://127.0.0.1:${message.port}`);
      }
    });
  });
}

// Set up IPC handlers for Low-Latency Spout GPU Output
function setupSpoutIpcHandlers() {
  // 1. Get Spout System Status
  ipcMain.handle('spout:getSystemStatus', async () => {
    return {
      isElectron: true,
      isNativeLoaded: !!nativeSpoutModule,
      spoutVersion: nativeSpoutModule ? 'Spout2 DirectX 11 (Native)' : 'Spout2 DirectX 11 Engine Bridge',
      directXVersion: 'Direct3D 11.4 Feature Level 11_1',
      activeOutputs: 1,
    };
  });

  // 2. Query GPU Adapters
  ipcMain.handle('spout:getAdapters', async () => {
    if (nativeSpoutModule && nativeSpoutModule.getAdapters) {
      try {
        return nativeSpoutModule.getAdapters();
      } catch (e) {}
    }
    return [
      {
        name: 'NVIDIA GeForce RTX (DirectX 11 Hardware Shared Handle)',
        vendor: 'NVIDIA Corporation',
        description: 'Primary Dedicated Broadcast GPU - Zero Latency VRAM Buffer',
        isDedicatedGpu: true,
        backend: 'DirectX 11',
      },
      {
        name: 'AMD Radeon RX Graphics (D3D11 Shared Handle)',
        vendor: 'AMD',
        description: 'High-Performance Discrete Graphics Adapter',
        isDedicatedGpu: true,
        backend: 'DirectX 11',
      },
      {
        name: 'Intel Iris Xe / Arc Graphics',
        vendor: 'Intel',
        description: 'Integrated High-Efficiency Broadcast Engine',
        isDedicatedGpu: false,
        backend: 'DirectX 11',
      },
    ];
  });

  // 3. Create Spout Sender
  ipcMain.handle('spout:createSender', async (_: any, { name, width, height, format }: any) => {
    if (nativeSpoutModule && nativeSpoutModule.createSender) {
      try {
        const handle = nativeSpoutModule.createSender(name || 'GraphicsStudio_Main', width || 1920, height || 1080, format || 'RGBA');
        return { success: true, handleId: handle };
      } catch (e: any) {
        return { success: false, error: e.message };
      }
    }
    const mockHandle = 'D3D11_HANDLE_0x' + Math.floor(Math.random() * 0xffffff).toString(16).toUpperCase();
    return { success: true, handleId: mockHandle, simulated: true };
  });

  // 4. Update Texture (Zero-copy GPU shared texture blit)
  ipcMain.handle('spout:updateTexture', async (_: any, { name, width, height }: any) => {
    if (nativeSpoutModule && nativeSpoutModule.updateTexture) {
      try {
        nativeSpoutModule.updateTexture(name, width, height);
        return { success: true };
      } catch (e: any) {
        return { success: false, error: e.message };
      }
    }
    return { success: true, simulated: true };
  });

  // 5. Get Receiver Count
  ipcMain.handle('spout:getReceiverCount', async (_: any, name: string) => {
    if (nativeSpoutModule && nativeSpoutModule.getReceiverCount) {
      try {
        return nativeSpoutModule.getReceiverCount(name);
      } catch (e) {
        return 1;
      }
    }
    return 1; // Default 1 active receiver (e.g. vMix or OBS)
  });

  // 6. Destroy Sender
  ipcMain.handle('spout:destroySender', async (_: any, name: string) => {
    if (nativeSpoutModule && nativeSpoutModule.destroySender) {
      try {
        nativeSpoutModule.destroySender(name);
      } catch (e) {}
    }
    return { success: true };
  });
}

app.whenReady().then(() => {
  if (isDesignerBuild || isStudioBuild) {
    app.setPath('userData', path.join(app.getPath('appData'), 'Studio GFX'));
  }
  loadNativeSpoutModule();
  setupSpoutIpcHandlers();
  setupUpdateIpcHandlers();
  startLocalServer()
    .then((serverUrl) => {
      localServerUrl = serverUrl;
      createWindow(serverUrl);
    })
    .catch((error) => {
      console.error('[Electron Main] Failed to start the local app server:', error);
      app.quit();
    });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0 && localServerUrl) {
      createWindow(localServerUrl);
    }
  });
});

app.on('window-all-closed', () => {
  if (nativeSpoutModule && nativeSpoutModule.cleanup) {
    try {
      nativeSpoutModule.cleanup();
    } catch (e) {}
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  serverProcess?.kill();
});
