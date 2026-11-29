# Low-Latency GPU Output (DirectX 11 / Spout2) Guide

Studio GFX provides a Windows-native, GPU-based output designed for real-time broadcast graphics and television playout.

---

## Windows Desktop App

- Run `npm install`, then `npm run electron:dev` to launch the desktop app.
- Run `npm run electron:build:win` to build the Windows NSIS installer in `release`.
- The desktop app starts its local broadcast server automatically. Workspace backups, the news cache, and the custom brand logo are stored in the current Windows user's Studio GFX application data folder.

---

## Architecture

```text
Graphics Designer
      |
      v
Render Engine (BroadcastRenderer)
      |
      v
RGBA GPU Frame (Direct3D 11 Texture)
      |
      +----------------------+
      |                      |
      v                      v
Browser Overlay       Low-Latency GPU Output
(Web / Remote)         (Spout2 Shared Texture)
      |                      |
      v                      v
OBS / vMix Web         vMix / OBS Spout2 / Resolume
```

### Key Performance Characteristics

- **Zero-Copy GPU Transfer**: Video frames are shared directly inside GPU VRAM via DirectX 11 shared handles (`ID3D11Texture2D` with `D3D11_RESOURCE_MISC_SHARED`).
- **Sub-1ms Latency**: Renders and shares in < 0.8 milliseconds, dramatically lower than network and browser streaming loops.
- **Pure 32-Bit RGBA Transparency**: Preserves straight or premultiplied alpha channels with crystal-sharp typography and anti-aliased broadcast graphics.
- **Zero Heavy Compression**: No JPEG/PNG frame encoding, no MediaRecorder, and no base64 serializations.

---

## How to Receive in vMix

1. In vMix, click **Add Input** in the bottom-left corner.
2. Select **NDI / Desktop Capture / Spout** (or **External**).
3. Under the local senders list, select:  
   `GraphicsStudio_Main` (or your customized output name).
4. The transparent alpha graphics appear immediately with zero latency and full keying.

---

## How to Receive in OBS Studio

1. Install the free **obs-spout2** plugin for OBS Studio.
2. In your OBS Scene, click **+ Add Source** -> **Spout2 Capture**.
3. Under Spout Senders, choose `GraphicsStudio_Main`.
4. Composite Mode: Default (Straight Alpha).
5. The graphics appear seamlessly overlaid on top of your camera and video feeds.

---

## Playout Control Synchronization

Playout commands (`PLAY`, `STOP`, `TAKE`, `CLEAR`, `UPDATE`, `TRANSITION`, `SET DATA`) update the GPU output instantaneously on the next 60 FPS V-Sync tick without page reloads or frame buffer stutter.
