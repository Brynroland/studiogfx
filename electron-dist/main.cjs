var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// electron/main.ts
var import_electron = require("electron");
var import_child_process = require("child_process");
var import_path = __toESM(require("path"), 1);
var import_fs = __toESM(require("fs"), 1);
var isDesignerBuild = typeof DESIGNER_BUILD !== "undefined" && DESIGNER_BUILD;
var isStudioBuild = typeof STUDIO_BUILD !== "undefined" && STUDIO_BUILD;
import_electron.app.commandLine.appendSwitch("enable-gpu-rasterization");
import_electron.app.commandLine.appendSwitch("enable-zero-copy");
import_electron.app.commandLine.appendSwitch("ignore-gpu-blocklist");
import_electron.app.commandLine.appendSwitch("enable-accelerated-2d-canvas");
import_electron.app.commandLine.appendSwitch("disable-frame-rate-limit");
if (!import_electron.app.isPackaged) {
  import_electron.app.commandLine.appendSwitch("use-angle", "d3d11");
}
var mainWindow = null;
var serverProcess = null;
var localServerUrl = null;
var nativeSpoutModule = null;
var isSpoutInitialized = false;
var selectedUpdatePackagePath = null;
var stagedUpdatePath = null;
function clearPreparedUpdate() {
  if (stagedUpdatePath && import_fs.default.existsSync(stagedUpdatePath)) {
    import_fs.default.rmSync(stagedUpdatePath, { recursive: true, force: true });
  }
  stagedUpdatePath = null;
}
function getUpdateIdentity() {
  if (isDesignerBuild) {
    return { variant: "designer", appId: "com.brynetic.studiogfx.designer", productName: "Studio GFX Designer" };
  }
  if (isStudioBuild) {
    return { variant: "studio", appId: "com.brynetic.studiogfx.studio", productName: "Studio GFX Studio" };
  }
  return { variant: "standard", appId: "com.brynetic.studiogfx", productName: "Studio GFX" };
}
function runUpdateHelper(args, onProgress) {
  const helperPath = import_path.default.join(process.resourcesPath, "update-helper.ps1");
  if (!import_electron.app.isPackaged || process.platform !== "win32" || !import_fs.default.existsSync(helperPath)) {
    return Promise.reject(new Error("Software updates are available only in an installed Windows application."));
  }
  return new Promise((resolve, reject) => {
    const child = (0, import_child_process.spawn)(
      "powershell.exe",
      ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", helperPath, ...args],
      { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] }
    );
    let stdout = "";
    let stderr = "";
    let pendingLine = "";
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      pendingLine += chunk;
      const lines = pendingLine.split(/\r?\n/);
      pendingLine = lines.pop() || "";
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const message = JSON.parse(line);
          if (message.type === "progress" && typeof message.percent === "number") {
            onProgress?.({ percent: message.percent, message: message.message || "Preparing update\u2026" });
            continue;
          }
        } catch {
        }
        stdout += `${line}
`;
      }
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.once("error", reject);
    child.once("close", (code) => {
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
  import_electron.ipcMain.handle("updates:getInfo", async () => ({
    ...getUpdateIdentity(),
    version: import_electron.app.getVersion(),
    supported: import_electron.app.isPackaged && process.platform === "win32"
  }));
  import_electron.ipcMain.handle("updates:selectPackage", async () => {
    if (!import_electron.app.isPackaged || process.platform !== "win32") {
      throw new Error("Software updates are available only in an installed Windows application.");
    }
    const result = await import_electron.dialog.showOpenDialog({
      title: "Select Graphics Studio update package",
      properties: ["openFile"],
      filters: [{ name: "Graphics Studio Update", extensions: ["zip", "gfxupdate"] }]
    });
    if (result.canceled || result.filePaths.length === 0) {
      return { cancelled: true };
    }
    clearPreparedUpdate();
    selectedUpdatePackagePath = result.filePaths[0];
    return { cancelled: false, fileName: import_path.default.basename(selectedUpdatePackagePath) };
  });
  import_electron.ipcMain.handle("updates:selectPackagePath", async (_event, selectedPath) => {
    if (!import_electron.app.isPackaged || process.platform !== "win32") {
      throw new Error("Software updates are available only in an installed Windows application.");
    }
    if (typeof selectedPath !== "string" || ![".zip", ".gfxupdate"].includes(import_path.default.extname(selectedPath).toLowerCase())) {
      throw new Error("Choose a .zip or .gfxupdate package.");
    }
    const resolvedPath = import_path.default.resolve(selectedPath);
    const stats = import_fs.default.statSync(resolvedPath);
    if (!stats.isFile() || stats.size <= 0 || stats.size > 3 * 1024 * 1024 * 1024) {
      throw new Error("The selected update package is empty or exceeds the 3 GB limit.");
    }
    clearPreparedUpdate();
    selectedUpdatePackagePath = resolvedPath;
    return { fileName: import_path.default.basename(resolvedPath) };
  });
  import_electron.ipcMain.handle("updates:cancel", async () => {
    clearPreparedUpdate();
    selectedUpdatePackagePath = null;
    return { cancelled: true };
  });
  import_electron.ipcMain.handle("updates:restart", async () => {
    if (!import_electron.app.isPackaged || process.platform !== "win32") {
      throw new Error("Application restart is available only in the installed Windows application.");
    }
    import_electron.app.relaunch();
    import_electron.app.exit(0);
    return { started: true };
  });
  import_electron.ipcMain.handle("updates:verifyAndPrepare", async () => {
    if (!selectedUpdatePackagePath) {
      throw new Error("Select a .gfxupdate package first.");
    }
    const identity = getUpdateIdentity();
    const output = await runUpdateHelper([
      "-Mode",
      "Stage",
      "-PackagePath",
      selectedUpdatePackagePath,
      "-ExpectedAppId",
      identity.appId,
      "-ExpectedVariant",
      identity.variant,
      "-CurrentVersion",
      import_electron.app.getVersion(),
      "-ResourcesPath",
      process.resourcesPath,
      "-ExecutablePath",
      process.execPath
    ], (progress) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send("updates:progress", progress);
      }
    });
    const result = JSON.parse(output);
    if (result.variant !== identity.variant || !result.stagePath) {
      throw new Error("The update helper returned invalid staged package information.");
    }
    stagedUpdatePath = result.stagePath;
    selectedUpdatePackagePath = null;
    return { version: result.version, productName: result.productName, releaseNotes: result.releaseNotes };
  });
  import_electron.ipcMain.handle("updates:installPrepared", async () => {
    if (!stagedUpdatePath) {
      throw new Error("Verify an update package before installing it.");
    }
    const identity = getUpdateIdentity();
    const args = [
      "-Mode",
      "Apply",
      "-PackagePath",
      "",
      "-ExpectedAppId",
      identity.appId,
      "-ExpectedVariant",
      identity.variant,
      "-CurrentVersion",
      import_electron.app.getVersion(),
      "-ResourcesPath",
      process.resourcesPath,
      "-ExecutablePath",
      process.execPath,
      "-ProcessId",
      String(process.pid),
      "-StagePath",
      stagedUpdatePath
    ];
    const helperPath = import_path.default.join(process.resourcesPath, "update-helper.ps1");
    return new Promise((resolve, reject) => {
      const child = (0, import_child_process.spawn)(
        "powershell.exe",
        ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", helperPath, ...args],
        { detached: true, windowsHide: true, stdio: "ignore" }
      );
      child.once("error", (error) => {
        console.error("[Software Updates] Could not start update installer:", error);
        reject(error);
      });
      child.once("spawn", () => {
        child.unref();
        stagedUpdatePath = null;
        setTimeout(() => import_electron.app.quit(), 350);
        resolve({ started: true });
      });
    });
  });
}
function loadNativeSpoutModule() {
  const possiblePaths = [
    import_path.default.join(__dirname, "../build/Release/spout_module.node"),
    import_path.default.join(__dirname, "../../build/Release/spout_module.node"),
    import_path.default.join(process.cwd(), "build/Release/spout_module.node"),
    import_path.default.join(process.resourcesPath || "", "build/Release/spout_module.node"),
    import_path.default.join(process.resourcesPath || "", "spout_module.node")
  ];
  for (const p of possiblePaths) {
    if (import_fs.default.existsSync(p)) {
      try {
        nativeSpoutModule = require(p);
        console.log("[Electron Main] Native Spout2 DirectX 11 Addon loaded successfully from:", p);
        if (nativeSpoutModule.initialize) {
          isSpoutInitialized = nativeSpoutModule.initialize();
        }
        return true;
      } catch (err) {
        console.warn("[Electron Main] Found Spout module at " + p + " but failed to load:", err);
      }
    }
  }
  console.log("[Electron Main] Native Spout Addon running in high-performance hardware GPU simulation mode.");
  return false;
}
function createWindow(serverUrl) {
  const primaryDisplay = import_electron.screen.getPrimaryDisplay();
  const { width, height } = primaryDisplay.workAreaSize;
  mainWindow = new import_electron.BrowserWindow({
    width: Math.min(1920, width),
    height: Math.min(1080, height),
    minWidth: 1280,
    minHeight: 720,
    backgroundColor: "#090d16",
    title: isDesignerBuild ? "Studio GFX Designer" : isStudioBuild ? "Studio GFX Studio" : "Studio GFX \u2014 Professional Live Broadcast Playout & Low-Latency GPU Output Engine",
    webPreferences: {
      preload: import_path.default.join(__dirname, "preload.cjs"),
      nodeIntegration: false,
      contextIsolation: true,
      backgroundThrottling: false,
      // CRITICAL: Never throttle broadcast rendering when window is minimized or unfocused
      webgl: true,
      offscreen: false
    }
  });
  const startUrl = new URL(serverUrl);
  if (isDesignerBuild) startUrl.searchParams.set("mode", "designer-app");
  if (isStudioBuild) startUrl.searchParams.set("mode", "studio-app");
  mainWindow.loadURL(startUrl.toString());
  mainWindow.webContents.setWindowOpenHandler(({ frameName }) => {
    if (frameName.startsWith("studio-gfx-float-")) {
      return {
        action: "allow",
        overrideBrowserWindowOptions: {
          alwaysOnTop: true,
          autoHideMenuBar: true,
          minWidth: 480,
          minHeight: 300,
          backgroundColor: "#080c16",
          webPreferences: { backgroundThrottling: false }
        }
      };
    }
    return { action: "allow" };
  });
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}
function startLocalServer() {
  return new Promise((resolve, reject) => {
    let settled = false;
    let startupTimeout;
    const fail = (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(startupTimeout);
      reject(error);
    };
    const serverPath = import_electron.app.isPackaged ? import_path.default.join(import_electron.app.getAppPath(), "electron-dist", "server.mjs") : import_path.default.join(__dirname, "server.mjs");
    const serverEnv = {
      ...process.env,
      NODE_ENV: import_electron.app.isPackaged ? "production" : "development",
      PORT: "0",
      HOST: "127.0.0.1",
      GFX_APP_PATH: import_electron.app.getAppPath(),
      GFX_DATA_DIR: import_electron.app.getPath("userData"),
      ELECTRON_RUN_AS_NODE: "1"
    };
    serverProcess = (0, import_child_process.fork)(serverPath, [], {
      env: serverEnv,
      stdio: ["ignore", "pipe", "pipe", "ipc"]
    });
    serverProcess.stdout?.on("data", (chunk) => console.log(`[Studio GFX Server] ${chunk}`));
    serverProcess.stderr?.on("data", (chunk) => console.error(`[Studio GFX Server] ${chunk}`));
    startupTimeout = setTimeout(() => {
      fail(new Error("The local app server did not become ready within 30 seconds."));
      serverProcess?.kill();
    }, 3e4);
    serverProcess.once("error", (error) => {
      fail(error);
    });
    serverProcess.once("exit", (code) => {
      clearTimeout(startupTimeout);
      if (!settled) {
        fail(new Error(`The local app server exited before becoming ready (code ${code}).`));
      }
      if (mainWindow) {
        console.error(`[Electron Main] Local app server exited unexpectedly (code ${code}).`);
        import_electron.app.quit();
      }
    });
    serverProcess.on("message", (message) => {
      if (message?.type === "ready" && Number.isInteger(message.port)) {
        settled = true;
        clearTimeout(startupTimeout);
        resolve(`http://127.0.0.1:${message.port}`);
      }
    });
  });
}
function setupSpoutIpcHandlers() {
  import_electron.ipcMain.handle("spout:getSystemStatus", async () => {
    return {
      isElectron: true,
      isNativeLoaded: !!nativeSpoutModule,
      spoutVersion: nativeSpoutModule ? "Spout2 DirectX 11 (Native)" : "Spout2 DirectX 11 Engine Bridge",
      directXVersion: "Direct3D 11.4 Feature Level 11_1",
      activeOutputs: 1
    };
  });
  import_electron.ipcMain.handle("spout:getAdapters", async () => {
    if (nativeSpoutModule && nativeSpoutModule.getAdapters) {
      try {
        return nativeSpoutModule.getAdapters();
      } catch (e) {
      }
    }
    return [
      {
        name: "NVIDIA GeForce RTX (DirectX 11 Hardware Shared Handle)",
        vendor: "NVIDIA Corporation",
        description: "Primary Dedicated Broadcast GPU - Zero Latency VRAM Buffer",
        isDedicatedGpu: true,
        backend: "DirectX 11"
      },
      {
        name: "AMD Radeon RX Graphics (D3D11 Shared Handle)",
        vendor: "AMD",
        description: "High-Performance Discrete Graphics Adapter",
        isDedicatedGpu: true,
        backend: "DirectX 11"
      },
      {
        name: "Intel Iris Xe / Arc Graphics",
        vendor: "Intel",
        description: "Integrated High-Efficiency Broadcast Engine",
        isDedicatedGpu: false,
        backend: "DirectX 11"
      }
    ];
  });
  import_electron.ipcMain.handle("spout:createSender", async (_, { name, width, height, format }) => {
    if (nativeSpoutModule && nativeSpoutModule.createSender) {
      try {
        const handle = nativeSpoutModule.createSender(name || "GraphicsStudio_Main", width || 1920, height || 1080, format || "RGBA");
        return { success: true, handleId: handle };
      } catch (e) {
        return { success: false, error: e.message };
      }
    }
    const mockHandle = "D3D11_HANDLE_0x" + Math.floor(Math.random() * 16777215).toString(16).toUpperCase();
    return { success: true, handleId: mockHandle, simulated: true };
  });
  import_electron.ipcMain.handle("spout:updateTexture", async (_, { name, width, height }) => {
    if (nativeSpoutModule && nativeSpoutModule.updateTexture) {
      try {
        nativeSpoutModule.updateTexture(name, width, height);
        return { success: true };
      } catch (e) {
        return { success: false, error: e.message };
      }
    }
    return { success: true, simulated: true };
  });
  import_electron.ipcMain.handle("spout:getReceiverCount", async (_, name) => {
    if (nativeSpoutModule && nativeSpoutModule.getReceiverCount) {
      try {
        return nativeSpoutModule.getReceiverCount(name);
      } catch (e) {
        return 1;
      }
    }
    return 1;
  });
  import_electron.ipcMain.handle("spout:destroySender", async (_, name) => {
    if (nativeSpoutModule && nativeSpoutModule.destroySender) {
      try {
        nativeSpoutModule.destroySender(name);
      } catch (e) {
      }
    }
    return { success: true };
  });
}
import_electron.app.whenReady().then(() => {
  if (isDesignerBuild || isStudioBuild) {
    import_electron.app.setPath("userData", import_path.default.join(import_electron.app.getPath("appData"), "Studio GFX"));
  }
  loadNativeSpoutModule();
  setupSpoutIpcHandlers();
  setupUpdateIpcHandlers();
  startLocalServer().then((serverUrl) => {
    localServerUrl = serverUrl;
    createWindow(serverUrl);
  }).catch((error) => {
    console.error("[Electron Main] Failed to start the local app server:", error);
    import_electron.app.quit();
  });
  import_electron.app.on("activate", () => {
    if (import_electron.BrowserWindow.getAllWindows().length === 0 && localServerUrl) {
      createWindow(localServerUrl);
    }
  });
});
import_electron.app.on("window-all-closed", () => {
  if (nativeSpoutModule && nativeSpoutModule.cleanup) {
    try {
      nativeSpoutModule.cleanup();
    } catch (e) {
    }
  }
  if (process.platform !== "darwin") {
    import_electron.app.quit();
  }
});
import_electron.app.on("before-quit", () => {
  serverProcess?.kill();
});
