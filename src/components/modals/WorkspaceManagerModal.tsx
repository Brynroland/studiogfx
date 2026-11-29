import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Save,
  FolderOpen,
  Plus,
  Copy,
  Download,
  Upload,
  User,
  CheckCircle2,
  Trash2,
  Sparkles,
  Layers,
  Film,
  Edit2,
  AlertTriangle,
  FolderArchive,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { UserWorkspace, UserProfile, WorkspaceData } from '../../types';
import { STUDIO_THEMES, StudioThemeId } from '../../constants/studioThemes';
import {
  getStoredWorkspaces,
  saveStoredWorkspaces,
  getActiveWorkspaceId,
  setActiveWorkspaceId,
  getActiveUser,
  setActiveUser,
  getAllUsers,
  saveAllUsers,
  exportWorkspaceToFile,
  validateWorkspaceJSON,
  renameWorkspace,
  duplicateWorkspace,
  createNewWorkspace,
  deleteWorkspace,
  DEFAULT_USERS,
  CURRENT_WORKSPACE_VERSION,
  persistActiveWorkspace,
} from '../../utils/workspaceManager';

interface WorkspaceManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentData: WorkspaceData;
  onLoadWorkspace: (workspace: UserWorkspace) => void;
  onSaveCurrentNow: () => void;
  lastSavedTimestamp: number;
  studioTheme: StudioThemeId;
  onChangeStudioTheme: (theme: StudioThemeId) => void;
}

interface UpdateHistoryItem {
  variant: 'standard' | 'studio' | 'designer';
  version: string;
  date: number;
  status: 'Ready' | 'Installing' | 'Installed' | 'Cancelled' | 'Failed validation' | 'Failed install';
  releaseNotes: string;
}

const UPDATE_HISTORY_KEY = 'studio-gfx-update-history';

function saveUpdateHistory(items: UpdateHistoryItem[]) {
  try {
    window.localStorage.setItem(UPDATE_HISTORY_KEY, JSON.stringify(items.slice(0, 20)));
  } catch (error) {
    console.error('[Software Updates] Could not save update history:', error);
  }
}

function compareVersions(left: string, right: string) {
  const leftParts = left.split('.').map(Number);
  const rightParts = right.split('.').map(Number);
  for (let index = 0; index < Math.max(leftParts.length, rightParts.length); index++) {
    const difference = (leftParts[index] || 0) - (rightParts[index] || 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

export const WorkspaceManagerModal: React.FC<WorkspaceManagerModalProps> = ({
  isOpen,
  onClose,
  currentData,
  onLoadWorkspace,
  onSaveCurrentNow,
  lastSavedTimestamp,
  studioTheme,
  onChangeStudioTheme,
}) => {
  const [updateInfo, setUpdateInfo] = useState<{
    variant: 'standard' | 'studio' | 'designer';
    productName: string;
    version: string;
    supported: boolean;
  } | null>(null);
  const [updateFileName, setUpdateFileName] = useState<string | null>(null);
  const [preparedUpdate, setPreparedUpdate] = useState<{ version: string; productName: string; releaseNotes: string } | null>(null);
  const [updateBusy, setUpdateBusy] = useState(false);
  const [updateMessage, setUpdateMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [updateProgress, setUpdateProgress] = useState<{ percent: number; message: string } | null>(null);
  const [updateHistory, setUpdateHistory] = useState<UpdateHistoryItem[]>([]);
  const [workspaces, setWorkspaces] = useState<UserWorkspace[]>(() => getStoredWorkspaces());
  const [activeWsId, setActiveWsIdState] = useState<string | null>(() => getActiveWorkspaceId());
  const [currentUser, setCurrentUserState] = useState<UserProfile>(() => getActiveUser());
  const [usersList, setUsersList] = useState<UserProfile[]>(() => getAllUsers());

  // Keep state synchronized with storage whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setWorkspaces(getStoredWorkspaces());
      setActiveWsIdState(getActiveWorkspaceId());
      setCurrentUserState(getActiveUser());
      setUsersList(getAllUsers());
      setUpdateFileName(null);
      setPreparedUpdate(null);
      setUpdateMessage(null);
      setUpdateProgress(null);
      try {
        const savedHistory = JSON.parse(window.localStorage.getItem(UPDATE_HISTORY_KEY) || '[]') as UpdateHistoryItem[];
        setUpdateHistory(Array.isArray(savedHistory) ? savedHistory : []);
      } catch (error) {
        console.error('[Software Updates] Could not read update history:', error);
        setUpdateHistory([]);
      }
      const updates = window.electronAPI?.updates;
      if (!updates) {
        setUpdateInfo({
          variant: 'standard',
          productName: 'Graphics Studio browser preview',
          version: 'Not installed',
          supported: false,
        });
        return;
      }
      updates.getInfo()
        .then((info) => {
          setUpdateInfo(info);
          const history = JSON.parse(window.localStorage.getItem(UPDATE_HISTORY_KEY) || '[]') as UpdateHistoryItem[];
          let completedUpdate: 'Installed' | 'Failed install' | null = null;
          const reconciled = history.map((entry) => {
            if (entry.variant !== info.variant || entry.status !== 'Installing') return entry;
            completedUpdate = compareVersions(info.version, entry.version) >= 0 ? 'Installed' : 'Failed install';
            return { ...entry, status: completedUpdate };
          });
          saveUpdateHistory(reconciled);
          setUpdateHistory(reconciled);
          if (completedUpdate === 'Installed') {
            setUpdateMessage({ text: `Update installed successfully. Graphics Studio is running version ${info.version}.`, error: false });
          } else if (completedUpdate === 'Failed install') {
            setUpdateMessage({ text: 'The last update did not complete. The previous installed application files were kept.', error: true });
          }
        })
        .catch((error: Error) => {
          setUpdateMessage({ text: `Could not read application update status: ${error.message}`, error: true });
        });
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const updates = window.electronAPI?.updates;
    if (!updates) return;
    return updates.onProgress(setUpdateProgress);
  }, [isOpen]);

  // UI state
  const [isCreatingWs, setIsCreatingWs] = useState<boolean>(false);
  const [newWsName, setNewWsName] = useState<string>('');
  const [newWsDesc, setNewWsDesc] = useState<string>('');
  const [isSaveAsOpen, setIsSaveAsOpen] = useState<boolean>(false);
  const [saveAsName, setSaveAsName] = useState<string>('');
  const [renamingWsId, setRenamingWsId] = useState<string | null>(null);
  const [renamingName, setRenamingName] = useState<string>('');
  const [renamingDesc, setRenamingDesc] = useState<string>('');

  const [isAddingUser, setIsAddingUser] = useState<boolean>(false);
  const [newUserName, setNewUserName] = useState<string>('');
  const [newUserRole, setNewUserRole] = useState<string>('Broadcast Operator');
  const [saveBanner, setSaveBanner] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const updateFileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSelectUpdatePackage = async () => {
    const updates = window.electronAPI?.updates;
    if (!updates) return;
    setUpdateBusy(true);
    setUpdateMessage(null);
    try {
      const result = await updates.selectPackage();
      if (result.cancelled) return;
      setUpdateFileName(result.fileName);
      setPreparedUpdate(null);
      setUpdateProgress(null);
      setUpdateMessage({ text: 'Package selected. Verify it before installing.', error: false });
    } catch (error) {
      setUpdateMessage({
        text: error instanceof Error ? error.message : 'Could not select the update package.',
        error: true,
      });
    } finally {
      setUpdateBusy(false);
    }
  };

  const handleDropUpdatePackage = async (event: React.DragEvent<HTMLElement>) => {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    const updates = window.electronAPI?.updates;
    if (!file) return;
    if (!/\.(zip|gfxupdate)$/i.test(file.name)) {
      setUpdateFileName(null);
      setPreparedUpdate(null);
      setUpdateMessage({ text: 'Choose a .zip or .gfxupdate update package.', error: true });
      return;
    }
    if (!updates) {
      setUpdateFileName(file.name);
      setPreparedUpdate(null);
      setUpdateMessage({
        text: 'Package selected. Open Graphics Studio in its installed Windows app to validate and install updates.',
        error: false,
      });
      return;
    }
    let filePath: string;
    try {
      filePath = updates.getDroppedFilePath(file);
    } catch (error) {
      setUpdateFileName(null);
      setPreparedUpdate(null);
      setUpdateMessage({
        text: error instanceof Error ? error.message : 'Could not read the dropped package path. Use Browse Files instead.',
        error: true,
      });
      return;
    }
    if (!filePath) {
      setUpdateFileName(null);
      setPreparedUpdate(null);
      setUpdateMessage({ text: 'The dropped file path is unavailable. Use Browse Files to select the package.', error: true });
      return;
    }
    setUpdateBusy(true);
    setUpdateMessage(null);
    setUpdateFileName(null);
    setPreparedUpdate(null);
    try {
      const result = await updates.selectPackagePath(filePath);
      setUpdateFileName(result.fileName);
      setUpdateProgress(null);
      setUpdateMessage({ text: 'Package selected. Verify it before installing.', error: false });
    } catch (error) {
      setUpdateMessage({
        text: error instanceof Error ? error.message : 'Could not select the dropped update package.',
        error: true,
      });
    } finally {
      setUpdateBusy(false);
    }
  };

  const handleBrowserUpdateFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!/\.(zip|gfxupdate)$/i.test(file.name)) {
      setUpdateFileName(null);
      setPreparedUpdate(null);
      setUpdateMessage({ text: 'Choose a .zip or .gfxupdate update package.', error: true });
      return;
    }
    setUpdateFileName(file.name);
    setPreparedUpdate(null);
    setUpdateMessage({
      text: 'Package selected. Open Graphics Studio in its installed Windows app to validate and install updates.',
      error: false,
    });
  };

  const recordUpdate = (entry: UpdateHistoryItem) => {
    setUpdateHistory((history) => {
      const updated = [entry, ...history].slice(0, 20);
      saveUpdateHistory(updated);
      return updated;
    });
  };

  const handlePrepareUpdate = async () => {
    const updates = window.electronAPI?.updates;
    if (!updates) return;
    setUpdateBusy(true);
    setUpdateMessage(null);
    setUpdateProgress({ percent: 1, message: 'Validating update package…' });
    try {
      const result = await updates.verifyAndPrepare();
      setPreparedUpdate(result);
      setUpdateProgress({ percent: 100, message: 'Package verified and ready to install.' });
      setUpdateMessage({
        text: `${result.productName} ${result.version} passed edition and integrity checks. The package can be installed regardless of the installed version.`,
        error: false,
      });
      recordUpdate({
        variant: updateInfo?.variant || 'standard',
        version: result.version,
        date: Date.now(),
        status: 'Ready',
        releaseNotes: result.releaseNotes,
      });
    } catch (error) {
      setPreparedUpdate(null);
      setUpdateProgress(null);
      setUpdateMessage({
        text: error instanceof Error ? error.message : 'The update package could not be verified.',
        error: true,
      });
      recordUpdate({
        variant: updateInfo?.variant || 'standard',
        version: 'Unknown',
        date: Date.now(),
        status: 'Failed validation',
        releaseNotes: updateFileName || '',
      });
    } finally {
      setUpdateBusy(false);
    }
  };

  const handleCancelUpdate = async () => {
    const updates = window.electronAPI?.updates;
    if (updates) {
      try {
        await updates.cancel();
      } catch (error) {
        setUpdateMessage({
          text: error instanceof Error ? error.message : 'Could not cancel the prepared update.',
          error: true,
        });
        return;
      }
    }
    setUpdateFileName(null);
    setPreparedUpdate(null);
    setUpdateProgress(null);
    setUpdateMessage({ text: 'Update cancelled. The installed application was not changed.', error: false });
    if (preparedUpdate && updateInfo) {
      setUpdateHistory((history) => {
        const updated = history.map((entry) =>
          entry.variant === updateInfo.variant && entry.version === preparedUpdate.version && entry.status === 'Ready'
            ? { ...entry, status: 'Cancelled' as const, date: Date.now() }
            : entry
        );
        saveUpdateHistory(updated);
        return updated;
      });
    }
  };

  const handleInstallUpdate = async () => {
    const updates = window.electronAPI?.updates;
    if (!updates || !preparedUpdate) return;
    const confirmed = window.confirm(
      `Install ${preparedUpdate.productName} ${preparedUpdate.version} now? Graphics Studio will close and reopen. Your workspaces and settings are stored separately and will be kept.`
    );
    if (!confirmed) return;
    setUpdateBusy(true);
    setUpdateMessage(null);
    recordUpdate({
      variant: updateInfo?.variant || 'standard',
      version: preparedUpdate.version,
      date: Date.now(),
      status: 'Installing',
      releaseNotes: preparedUpdate.releaseNotes,
    });
    try {
      await updates.installPrepared();
      setUpdateMessage({ text: 'Update installation started. Graphics Studio is closing to apply it.', error: false });
    } catch (error) {
      setUpdateBusy(false);
      recordUpdate({
        variant: updateInfo?.variant || 'standard',
        version: preparedUpdate.version,
        date: Date.now(),
        status: 'Failed install',
        releaseNotes: preparedUpdate.releaseNotes,
      });
      setUpdateMessage({
        text: error instanceof Error ? error.message : 'The update installer could not be started.',
        error: true,
      });
    }
  };

  const handleRestartApplication = async () => {
    const updates = window.electronAPI?.updates;
    if (!updates) return;
    try {
      await updates.restart();
    } catch (error) {
      setUpdateMessage({
        text: error instanceof Error ? error.message : 'Could not restart Graphics Studio.',
        error: true,
      });
    }
  };

  if (!isOpen) return null;

  const currentWs = (activeWsId && workspaces.find((w) => w.id === activeWsId)) || workspaces[0] || null;

  const handleSelectWorkspace = (ws: UserWorkspace, shouldSaveCurrentFirst = true) => {
    if (shouldSaveCurrentFirst && activeWsId) {
      // 1. Synchronously persist outgoing active workspace state before switching
      persistActiveWorkspace(currentData, activeWsId);
      onSaveCurrentNow();
    }
    // 2. Fetch latest version from stored workspaces
    const stored = getStoredWorkspaces();
    const targetWs = stored.find((w) => w.id === ws.id) || ws;
    setActiveWorkspaceId(targetWs.id);
    setActiveWsIdState(targetWs.id);
    onLoadWorkspace(targetWs);
    setSaveBanner(`Loaded workspace: "${targetWs.name}"`);
    setTimeout(() => setSaveBanner(null), 3000);
  };

  const handleSelectUser = (user: UserProfile) => {
    setActiveUser(user);
    setCurrentUserState(user);
    setSaveBanner(`Switched active user: ${user.name}`);
    setTimeout(() => setSaveBanner(null), 3000);
  };

  const handleDeleteUser = (userId: string, userName: string) => {
    if (usersList.length <= 1) {
      setSaveBanner('Cannot delete the only operator profile. At least one user profile is required.');
      setTimeout(() => setSaveBanner(null), 3000);
      return;
    }
    const remaining = usersList.filter((u) => u.id !== userId);
    setUsersList(remaining);
    saveAllUsers(remaining);
    if (currentUser.id === userId) {
      handleSelectUser(remaining[0]);
    }
    setSaveBanner(`Deleted operator profile: "${userName}"`);
    setTimeout(() => setSaveBanner(null), 3000);
  };

  const handleCreateWorkspace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWsName.trim()) return;

    const newWs = createNewWorkspace(newWsName.trim(), newWsDesc.trim(), currentData);
    const updated = [newWs, ...workspaces];
    setWorkspaces(updated);
    handleSelectWorkspace(newWs);

    setIsCreatingWs(false);
    setNewWsName('');
    setNewWsDesc('');
    setSaveBanner(`Created and switched to workspace: "${newWs.name}"`);
    setTimeout(() => setSaveBanner(null), 3500);
  };

  const handleSaveAsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!saveAsName.trim()) return;

    const source = currentWs.id === activeWsId ? { ...currentWs, data: currentData, updatedAt: Date.now() } : currentWs;
    const duplicated = duplicateWorkspace(source, saveAsName.trim());
    const updated = [duplicated, ...workspaces];
    setWorkspaces(updated);
    handleSelectWorkspace(duplicated);

    setIsSaveAsOpen(false);
    setSaveAsName('');
    setSaveBanner(`Saved workspace as "${duplicated.name}"`);
    setTimeout(() => setSaveBanner(null), 3500);
  };

  const handleStartRename = (ws: UserWorkspace) => {
    setRenamingWsId(ws.id);
    setRenamingName(ws.name);
    setRenamingDesc(ws.description || '');
  };

  const handleSaveRename = (id: string) => {
    if (!renamingName.trim()) return;
    const updated = renameWorkspace(id, renamingName.trim(), renamingDesc);
    if (updated) {
      const allWs = getStoredWorkspaces();
      setWorkspaces(allWs);
      if (activeWsId === id) {
        onLoadWorkspace(updated);
      }
      setSaveBanner(`Renamed workspace to "${updated.name}"`);
      setTimeout(() => setSaveBanner(null), 3000);
    }
    setRenamingWsId(null);
  };

  const handleDuplicateWorkspace = (ws: UserWorkspace) => {
    const source = ws.id === activeWsId ? { ...ws, data: currentData, updatedAt: Date.now() } : ws;
    const clone = duplicateWorkspace(source);
    const updated = [clone, ...workspaces];
    setWorkspaces(updated);
    handleSelectWorkspace(clone);
  };

  const handleDeleteWorkspace = (id: string, name: string) => {
    const res = deleteWorkspace(id);
    if (!res.success) {
      setSaveBanner(res.error || 'Failed to delete workspace.');
      setTimeout(() => setSaveBanner(null), 3500);
      return;
    }

    setWorkspaces(res.remaining);
    if (activeWsId === id || !res.remaining.some((w) => w.id === activeWsId)) {
      if (res.remaining.length > 0) {
        handleSelectWorkspace(res.remaining[0], false);
      }
    }
    setSaveBanner(res.resetToFresh ? `Workspace "${name}" deleted. Started fresh workspace.` : `Workspace "${name}" and all functions deleted.`);
    setTimeout(() => setSaveBanner(null), 3500);
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim()) return;

    const colors = ['#0284c7', '#7c3aed', '#059669', '#ea580c', '#db2777', '#ca8a04'];
    const newUser: UserProfile = {
      id: `user_${Date.now()}`,
      name: newUserName.trim(),
      role: newUserRole.trim() || 'Broadcast Operator',
      color: colors[usersList.length % colors.length],
    };

    const updated = [...usersList, newUser];
    setUsersList(updated);
    saveAllUsers(updated);
    handleSelectUser(newUser);

    setIsAddingUser(false);
    setNewUserName('');
    setNewUserRole('Broadcast Operator');
  };

  const handleExport = (ws: UserWorkspace) => {
    try {
      const wsToExport = ws.id === activeWsId ? { ...ws, data: currentData, updatedAt: Date.now() } : ws;
      exportWorkspaceToFile(wsToExport);
      setSaveBanner(`Exported "${ws.name}" as self-contained JSON archive`);
      setTimeout(() => setSaveBanner(null), 3500);
    } catch (err: any) {
      setSaveBanner(`Export failed: ${err?.message || 'Unknown error'}`);
      setTimeout(() => setSaveBanner(null), 4000);
    }
  };

  const handleImportClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        let parsed: any;
        try {
          parsed = JSON.parse(text);
        } catch (jsonErr: any) {
          throw new Error(`Corrupted JSON file: ${jsonErr.message}`);
        }

        const validation = validateWorkspaceJSON(parsed);
        if (!validation.valid || !validation.workspace) {
          throw new Error(validation.error || 'Invalid workspace file structure. Please check JSON format.');
        }

        const importedWs = validation.workspace;
        const updated = [importedWs, ...workspaces];
        setWorkspaces(updated);
        saveStoredWorkspaces(updated);
        handleSelectWorkspace(importedWs);
        setSaveBanner(`Successfully imported "${importedWs.name}"!`);
        setTimeout(() => setSaveBanner(null), 4000);
      } catch (err: any) {
        setSaveBanner('Workspace Import Failed: ' + (err?.message || 'Unknown error.'));
        setTimeout(() => setSaveBanner(null), 4000);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const formattedSavedTime = lastSavedTimestamp
    ? new Date(lastSavedTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : 'Just now';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
      <div className="bg-[#0b1222] border border-[#1e2d4d] rounded-2xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-[#1b2742] flex items-center justify-between gap-3 bg-[#0e172c] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-950/80 border border-sky-500/40 flex items-center justify-center text-sky-400 shrink-0">
              <FolderOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-base font-bold text-white tracking-wide">
                  Workspace & User Profile Manager
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  Auto-Save Active
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Manage the default broadcast workspace and operator profile.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onSaveCurrentNow();
                setSaveBanner('Saved current state snapshot immediately!');
                setTimeout(() => setSaveBanner(null), 3000);
              }}
              className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Workspace Now</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Save Banner alert */}
        {saveBanner && (
          <div className="bg-sky-900/50 border-b border-sky-500/30 px-6 py-2 text-xs font-semibold text-sky-200 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />
            <span>{saveBanner}</span>
          </div>
        )}

        <section className="mx-4 sm:mx-6 mt-4 p-4 rounded-xl border border-[#1b2742] bg-[#0d1527]" aria-labelledby="studio-theme-heading">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 id="studio-theme-heading" className="text-xs font-bold uppercase tracking-wider text-slate-200">Appearance</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Choose a studio-wide interface theme. Your graphics and layout stay unchanged.</p>
            </div>
            <span className="text-[10px] text-slate-400">Saved on this device</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {STUDIO_THEMES.map((theme) => {
              const selected = studioTheme === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onChangeStudioTheme(theme.id)}
                  title={theme.description}
                  className={`min-w-0 text-left p-2 rounded-lg border transition cursor-pointer ${
                    selected
                      ? 'border-sky-400 ring-1 ring-sky-400/50 bg-[#111c30]'
                      : 'border-[#26354d] bg-[#090e19] hover:border-slate-500'
                  }`}
                >
                  <span className="flex h-5 overflow-hidden rounded mb-1.5 border border-white/10" aria-hidden="true">
                    {theme.swatches.map((color) => (
                      <span key={color} className="flex-1" style={{ backgroundColor: color }} />
                    ))}
                  </span>
                  <span className="block truncate text-[10px] font-bold text-slate-200">{theme.name}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Content Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-6">
          <section className="p-4 rounded-xl border border-[#1b2742] bg-[#0d1527]" aria-labelledby="software-updates-heading">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 id="software-updates-heading" className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-sky-400" />
                  Software Updates
                </h3>
                <p className="mt-1 text-[11px] text-slate-400">
                  Install a trusted update package without replacing your workspaces or settings.
                </p>
                {updateInfo && (
                  <p className="mt-1 text-[11px] text-slate-400">
                    Latest package version: <span className="font-mono text-slate-200">
                      {preparedUpdate?.version || updateHistory.find((entry) => entry.variant === updateInfo.variant && entry.version !== 'Unknown')?.version || 'Not checked'}
                    </span>
                  </p>
                )}
              </div>
              {updateInfo && (
                <div className="text-right text-[11px] text-slate-400">
                  <div className="font-semibold text-slate-200">{updateInfo.productName}</div>
                  <div>{updateInfo.variant} edition · Version {updateInfo.version}</div>
                </div>
              )}
            </div>

            {!updateInfo && (
              <p className="mt-3 text-xs text-slate-400">Checking installed version and update support…</p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = 'copy';
                }}
                onDrop={handleDropUpdatePackage}
                className="min-w-[260px] flex flex-1 flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-sky-500/50 bg-[#0a1120] px-4 py-4"
              >
                <div>
                  <div className="text-xs font-semibold text-slate-200">Upload a generated update package</div>
                  <div className="mt-1 text-[11px] text-slate-400">Drag a .zip or .gfxupdate file here, or browse your files.</div>
                  {updateFileName && (
                    <div className="mt-2 max-w-[320px] truncate text-[11px] text-sky-300" title={updateFileName}>
                      Selected: {updateFileName}
                    </div>
                  )}
                </div>
                {updateInfo?.supported ? (
                  <button
                    type="button"
                    onClick={handleSelectUpdatePackage}
                    disabled={updateBusy}
                    className="shrink-0 px-3 py-2 rounded-lg bg-sky-700 hover:bg-sky-600 text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
                  >
                    Browse Files
                  </button>
                ) : (
                  <>
                    <input
                      ref={updateFileInputRef}
                      type="file"
                      accept=".zip,.gfxupdate,application/zip"
                      onChange={handleBrowserUpdateFile}
                      className="hidden"
                      aria-label="Choose generated update package"
                    />
                    <button
                      type="button"
                      onClick={() => updateFileInputRef.current?.click()}
                      className="shrink-0 px-3 py-2 rounded-lg bg-sky-700 hover:bg-sky-600 text-xs font-bold text-white cursor-pointer"
                    >
                      Browse Files
                    </button>
                  </>
                )}
              </div>
              {updateInfo?.supported && (
                <>
                  {updateFileName && (
                    <span className="max-w-full truncate text-xs text-slate-300" title={updateFileName}>
                      {updateFileName}
                    </span>
                  )}
                  {updateFileName && !preparedUpdate && (
                    <button
                      type="button"
                      onClick={handlePrepareUpdate}
                      disabled={updateBusy}
                      className="px-3 py-2 rounded-lg bg-sky-700 hover:bg-sky-600 text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
                    >
                      {updateBusy ? 'Uploading & verifying…' : 'Validate Package'}
                    </button>
                  )}
                  {preparedUpdate && (
                    <button
                      type="button"
                      onClick={handleInstallUpdate}
                      disabled={updateBusy}
                      className="px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
                    >
                      {updateBusy ? 'Starting…' : 'Install Update'}
                    </button>
                  )}
                  {updateFileName && !updateBusy && (
                    <button
                      type="button"
                      onClick={handleCancelUpdate}
                      className="px-3 py-2 rounded-lg border border-[#34445e] hover:bg-[#18243a] text-xs font-semibold text-slate-300 cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </>
              )}
            </div>
            {updateInfo && !updateInfo.supported && (
              <p className="mt-2 text-[11px] text-amber-300">
                You can select a package here, but validation and installation are available only in the installed Windows application.
              </p>
            )}
            {updateInfo?.supported && (
              <>
                {updateProgress && (
                  <div className="mt-3" role="status" aria-live="polite">
                    <div className="mb-1 flex justify-between gap-3 text-[11px] text-slate-400">
                      <span>{updateProgress.message}</span>
                      <span className="font-mono">{updateProgress.percent}%</span>
                    </div>
                    <div
                      className="h-2 overflow-hidden rounded-full bg-[#070b13]"
                      role="progressbar"
                      aria-label="Update package preparation progress"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={updateProgress.percent}
                    >
                      <div
                        className="h-full rounded-full bg-sky-500 transition-[width] duration-200"
                        style={{ width: `${updateProgress.percent}%` }}
                      />
                    </div>
                  </div>
                )}
                {preparedUpdate?.releaseNotes && (
                  <div className="mt-3 rounded-lg border border-[#1c2a42] bg-[#090f1c] p-3">
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-300">Release Notes</h4>
                    <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-400">{preparedUpdate.releaseNotes}</p>
                  </div>
                )}
                <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-amber-300/90">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  Only install packages from a trusted source. Integrity checks detect corruption but do not prove who created a package.
                </p>
              </>
            )}

            {updateMessage && (
              <div role={updateMessage.error ? 'alert' : 'status'} className={`mt-2 flex flex-wrap items-center justify-between gap-2 text-xs ${updateMessage.error ? 'text-rose-300' : 'text-emerald-300'}`}>
                <span>{updateMessage.text}</span>
                {!updateMessage.error && updateInfo && updateHistory.some((entry) =>
                  entry.variant === updateInfo.variant && entry.status === 'Installed' && entry.version === updateInfo.version
                ) && (
                  <button
                    type="button"
                    onClick={handleRestartApplication}
                    className="rounded-lg border border-emerald-700/70 px-2.5 py-1.5 font-semibold text-emerald-200 hover:bg-emerald-950/50 cursor-pointer"
                  >
                    Restart Application
                  </button>
                )}
              </div>
            )}
            {updateHistory.length > 0 && (
              <div className="mt-4 border-t border-[#1b2742] pt-3">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-300">Update History</h4>
                <div className="mt-2 max-h-36 space-y-2 overflow-y-auto pr-1">
                  {updateHistory
                    .filter((entry) => !updateInfo || entry.variant === updateInfo.variant)
                    .map((entry, index) => (
                      <div key={`${entry.variant}-${entry.version}-${entry.date}-${index}`} className="rounded-lg bg-[#090f1c] px-3 py-2">
                        <div className="flex flex-wrap justify-between gap-2 text-[11px]">
                          <span className="font-semibold text-slate-200">Version {entry.version}</span>
                          <span className="text-slate-500">{new Date(entry.date).toLocaleString()}</span>
                          <span className={entry.status.startsWith('Failed') ? 'text-rose-300' : entry.status === 'Installed' ? 'text-emerald-300' : 'text-amber-300'}>
                            {entry.status}
                          </span>
                        </div>
                        {entry.releaseNotes && <p className="mt-1 line-clamp-2 whitespace-pre-wrap text-[10px] text-slate-400">{entry.releaseNotes}</p>}
                      </div>
                    ))}
                </div>
              </div>
            )}
          </section>

          {/* Top Bar: Active Operator Profile & Active Workspace Overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Active User / Operator Profile Card */}
            <div className="p-4 rounded-xl border border-[#1b2742] bg-[#0d1527] flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-sky-400" />
                    Broadcast Operator Profile
                  </span>
                  <button
                    onClick={() => setIsAddingUser((v) => !v)}
                    className="text-xs text-sky-400 hover:text-sky-300 font-semibold cursor-pointer flex items-center gap-1"
                  >
                    {isAddingUser ? 'Cancel' : '+ New User'}
                  </button>
                </div>

                {isAddingUser ? (
                  <form onSubmit={handleCreateUser} className="space-y-2 pt-1 border-t border-[#1b2742]">
                    <input
                      type="text"
                      placeholder="Enter operator name (e.g. Lead Graphics Director)"
                      value={newUserName}
                      onChange={(e) => setNewUserName(e.target.value)}
                      className="w-full bg-[#080d1a] border border-[#233355] rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-sky-400"
                      autoFocus
                    />
                    <input
                      type="text"
                      placeholder="Role (e.g. Master Control / CG Operator)"
                      value={newUserRole}
                      onChange={(e) => setNewUserRole(e.target.value)}
                      className="w-full bg-[#080d1a] border border-[#233355] rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-sky-400"
                    />
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setIsAddingUser(false)}
                        className="px-2.5 py-1 text-xs text-slate-400 hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-3 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
                      >
                        Add Operator
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-inner shrink-0"
                        style={{ backgroundColor: currentUser.color || '#0284c7' }}
                      >
                        {currentUser.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white truncate">{currentUser.name}</div>
                        <div className="text-[11px] text-slate-400 truncate">{currentUser.role}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <select
                        value={currentUser.id}
                        onChange={(e) => {
                          const u = usersList.find((usr) => usr.id === e.target.value);
                          if (u) handleSelectUser(u);
                        }}
                        aria-label="Select active operator"
                        className="bg-[#121c33] border border-[#223354] rounded-lg px-2.5 py-1.5 text-xs text-sky-300 font-semibold cursor-pointer focus:outline-hidden"
                      >
                        {usersList.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name} ({u.role})
                          </option>
                        ))}
                      </select>
                      {usersList.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(currentUser.id, currentUser.name)}
                          title="Delete current operator profile"
                          className="p-1.5 rounded-lg bg-[#141e33] hover:bg-rose-950 border border-[#233355] text-slate-400 hover:text-rose-400 transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-3 pt-2.5 border-t border-[#18233a] flex items-center justify-between text-[11px] text-slate-400">
                <span>Total Registered Operators: <strong className="text-slate-200">{usersList.length}</strong></span>
                <span className="text-sky-400 font-medium">Switch operator anytime</span>
              </div>
            </div>

            {/* Active Workspace Status & Snapshot Card */}
            <div className="p-4 rounded-xl border border-[#1b2742] bg-[#0d1527] flex flex-col justify-between">
              {currentWs ? (
                <>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                        <FolderArchive className="w-3.5 h-3.5 text-sky-400" />
                        Active Workspace Status
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        Auto-Save Active
                      </span>
                    </div>

                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-bold text-white flex items-center gap-2">
                          <span>{currentWs.name}</span>
                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-[#080d1a] border border-[#1b2742] text-slate-400">
                            v{currentWs.version || '1.0'}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                          {currentWs.description || 'Live broadcast graphics production suite'}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          id="btn-delete-active-workspace-card"
                          onClick={() => handleDeleteWorkspace(currentWs.id, currentWs.name)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-950/50 hover:bg-rose-900 border border-rose-800/60 text-rose-300 hover:text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                          title="Delete this workspace"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                          <span>Delete Workspace</span>
                        </button>
                        <button
                          id="btn-save-snapshot-workspace"
                          onClick={() => {
                            onSaveCurrentNow();
                            setSaveBanner('Saved current workspace snapshot immediately!');
                            setTimeout(() => setSaveBanner(null), 3000);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                          title="Save Snapshot of Current Workspace"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Save Snapshot</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-[#18233a] flex items-center justify-between text-[11px] text-slate-400">
                    <div className="flex items-center gap-2 font-mono">
                      <span className="text-sky-300 font-semibold">{currentWs.data?.rundown?.length || 0} Rundown</span>
                      <span>•</span>
                      <span className="text-purple-300 font-semibold">{currentWs.data?.presets?.length || 0} Presets</span>
                      <span>•</span>
                      <span className="text-amber-300 font-semibold">{currentWs.data?.programs?.length || 0} Programs</span>
                    </div>
                    <div>
                      Last Saved: <span className="text-slate-200 font-mono">{formattedSavedTime}</span>
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-2 text-center">
                  <div className="text-sm font-bold text-slate-300 mb-1">No Active Workspace</div>
                  <p className="text-xs text-slate-400">Create a new workspace or import a saved .json workspace below to get started.</p>
                </div>
              )}
            </div>
          </div>

          {/* Workspaces List Header & Actions */}
          <div className="flex items-center justify-between flex-wrap gap-2 pt-2">
            <div>
              <h3 className="text-sm font-bold text-white tracking-wide">Default Workspace</h3>
              <p className="text-xs text-slate-400">
                Delete or export the single broadcast workspace.
              </p>
            </div>

            <div className="flex items-center gap-2">
            </div>
          </div>

          {/* Save As Form Inline */}
          {isSaveAsOpen && (
            <form
              onSubmit={handleSaveAsSubmit}
              className="p-4 rounded-xl border border-indigo-500/40 bg-[#0d162e] space-y-3"
            >
              <div className="text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                <Copy className="w-3.5 h-3.5 text-indigo-400" />
                <span>Save As (Create Independent Copy of Active Workspace)</span>
              </div>
              <div className="flex gap-3">
                <input
                  type="text"
                  placeholder="New Workspace Name"
                  value={saveAsName}
                  onChange={(e) => setSaveAsName(e.target.value)}
                  className="flex-1 bg-[#080d1a] border border-[#233355] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-400 focus:outline-hidden"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setIsSaveAsOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-sm cursor-pointer"
                >
                  Save As Copy
                </button>
              </div>
            </form>
          )}

          {/* Create Workspace Form Inline */}
          {isCreatingWs && (
            <form
              onSubmit={handleCreateWorkspace}
              className="p-4 rounded-xl border border-sky-500/40 bg-[#0d1830] space-y-3"
            >
              <div className="text-xs font-bold text-sky-300 uppercase tracking-wider flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5 text-sky-400" />
                <span>Create New Workspace</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Workspace Name (e.g. Sunday Morning Live)"
                  value={newWsName}
                  onChange={(e) => setNewWsName(e.target.value)}
                  className="bg-[#080d1a] border border-[#233355] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-400 focus:outline-hidden"
                  autoFocus
                />
                <input
                  type="text"
                  placeholder="Description (Optional)"
                  value={newWsDesc}
                  onChange={(e) => setNewWsDesc(e.target.value)}
                  className="bg-[#080d1a] border border-[#233355] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-400 focus:outline-hidden"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingWs(false)}
                  className="px-3 py-1.5 text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shadow-sm cursor-pointer"
                >
                  Create & Switch
                </button>
              </div>
            </form>
          )}

          {/* Workspaces Cards Grid */}
          {workspaces.length === 0 ? (
            <div className="py-12 px-6 rounded-2xl border border-dashed border-[#223354] bg-[#0c1426]/60 text-center flex flex-col items-center justify-center">
              <div className="w-12 h-12 rounded-2xl bg-sky-950/80 border border-sky-500/30 flex items-center justify-center text-sky-400 mb-3">
                <FolderArchive className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-white mb-1">No Workspaces Saved</h4>
              <p className="text-xs text-slate-400 max-w-md mb-4">
                You have a fresh slate with no stored workspaces. Create a workspace or upload a previously exported .json configuration.
              </p>
              <p className="text-xs text-slate-400">A default workspace will be created automatically when needed.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {workspaces.map((ws) => {
                const isActive = ws.id === activeWsId;
                const isRenaming = renamingWsId === ws.id;
                const rundownCount = ws.data?.rundown?.length || 0;
                const presetsCount = ws.data?.presets?.length || 0;
                const programsCount = ws.data?.programs?.length || 0;

                return (
                  <div
                    key={ws.id}
                    className={`p-4 rounded-xl border transition flex flex-col justify-between ${
                      isActive
                        ? 'bg-[#101b33] border-sky-500/80 ring-1 ring-sky-500/50 shadow-md'
                        : 'bg-[#0c1322] border-[#1b2742] hover:border-[#283b63]'
                    }`}
                  >
                    <div>
                      {isRenaming ? (
                        <div className="space-y-2 mb-3 bg-[#080d1a] p-2.5 rounded-lg border border-sky-500/40">
                          <div className="text-[10px] font-bold text-sky-400 uppercase tracking-wider">Rename Workspace</div>
                          <input
                            type="text"
                            value={renamingName}
                            onChange={(e) => setRenamingName(e.target.value)}
                            className="w-full bg-[#121c33] border border-[#223354] rounded px-2 py-1 text-xs text-white"
                            autoFocus
                          />
                          <input
                            type="text"
                            value={renamingDesc}
                            onChange={(e) => setRenamingDesc(e.target.value)}
                            placeholder="Description"
                            className="w-full bg-[#121c33] border border-[#223354] rounded px-2 py-1 text-xs text-slate-300"
                          />
                          <div className="flex justify-end gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => setRenamingWsId(null)}
                              className="px-2 py-0.5 text-[11px] text-slate-400 hover:text-white"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveRename(ws.id)}
                              className="px-2.5 py-0.5 rounded bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-white">{ws.name}</span>
                            {isActive && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-sky-500 text-white">
                                Active
                              </span>
                            )}
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-[#080d1a] border border-[#1b2742] text-slate-400">
                              v{ws.version || '1.0'}
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleExport(ws)}
                              title="Export workspace (.json)"
                              className="p-1 rounded hover:bg-[#16233f] text-slate-400 hover:text-white transition cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                            <button
                              id={`btn-delete-workspace-row-${ws.id}`}
                              onClick={() => handleDeleteWorkspace(ws.id, ws.name)}
                              title="Delete Workspace"
                              aria-label={`Delete workspace ${ws.name}`}
                              className="p-1 rounded bg-rose-950/20 hover:bg-rose-950 text-slate-400 hover:text-rose-400 transition cursor-pointer border border-transparent hover:border-rose-800/40"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                            </button>
                          </div>
                        </div>
                      )}

                      <p className="text-xs text-slate-400 line-clamp-2 mb-3">
                        {ws.description || 'Workspace configuration'}
                      </p>

                      <div className="flex items-center gap-2 flex-wrap text-[11px] font-mono text-slate-300">
                        <span className="px-2 py-0.5 rounded bg-[#15213b] border border-[#23355b] flex items-center gap-1">
                          <Layers className="w-3 h-3 text-sky-400" />
                          {rundownCount} Rundown Items
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#15213b] border border-[#23355b] flex items-center gap-1">
                          <Film className="w-3 h-3 text-purple-400" />
                          {presetsCount} Presets
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#15213b] border border-[#23355b]">
                          {programsCount} Programs
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#18233a] flex items-center justify-between text-xs">
                      <span className="text-[11px] text-slate-400">
                        Operator: <span className="text-slate-200 font-semibold">{ws.userName || 'Broadcast Op'}</span>
                      </span>

                      {isActive ? (
                        <span className="text-sky-400 font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Currently Loaded
                        </span>
                      ) : (
                        <button
                          onClick={() => handleSelectWorkspace(ws)}
                          className="px-3 py-1 rounded-lg bg-[#162544] hover:bg-sky-600 text-slate-200 hover:text-white font-bold transition cursor-pointer"
                        >
                          Switch Workspace
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-[#1b2742] bg-[#0c1426] flex items-center justify-between flex-wrap gap-2 text-xs shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-slate-400 text-[11px]">
              Workspace auto-saves to browser storage synchronously on every edit.
            </span>
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg bg-[#182645] hover:bg-[#203157] text-white font-bold transition cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
