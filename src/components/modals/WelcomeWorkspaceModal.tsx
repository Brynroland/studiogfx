import React, { useState, useRef } from 'react';
import {
  Plus,
  Upload,
  Download,
  Trash2,
  Edit2,
  Tv2,
  Layers,
  Film,
  AlertTriangle,
  FileJson,
  User,
  ArrowRight,
  Sparkles,
  Copy,
  CheckCircle2,
  X,
  Share2,
  History,
} from 'lucide-react';
import type { UserWorkspace } from '../../types';
import {
  createNewWorkspace,
  deleteWorkspace,
  duplicateWorkspace,
  renameWorkspace,
  exportWorkspaceToFile,
  validateWorkspaceJSON,
  saveStoredWorkspaces,
  setActiveWorkspaceId,
} from '../../utils/workspaceManager';

interface WelcomeWorkspaceModalProps {
  workspaces: UserWorkspace[];
  activeWorkspaceId: string | null;
  onOpenWorkspace: (workspace: UserWorkspace) => void;
  onRefreshWorkspaces: () => void;
  onImportWorkspace?: () => void;
  canDismiss?: boolean;
  onDismiss?: () => void;
  onSharePresets?: (sourceId: string, targetId: string, presetIds: string[]) => number;
}

export const WelcomeWorkspaceModal: React.FC<WelcomeWorkspaceModalProps> = ({
  workspaces,
  activeWorkspaceId,
  onOpenWorkspace,
  onRefreshWorkspaces,
  onImportWorkspace,
  canDismiss = false,
  onDismiss,
  onSharePresets,
}) => {
  const [shareWsId, setShareWsId] = useState<string | null>(null);
  const [shareTargetId, setShareTargetId] = useState('');
  const [shareSelected, setShareSelected] = useState<string[]>([]);
  const [shareMessage, setShareMessage] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'list' | 'recent' | 'create' | 'upload'>('list');
  const [newWsName, setNewWsName] = useState('');
  const [newWsDesc, setNewWsDesc] = useState('');
  const [operatorName, setOperatorName] = useState('');
  const [operatorRole, setOperatorRole] = useState('Broadcast Operator');

  const [editingWsId, setEditingWsId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');

  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recentWorkspaces = [...workspaces]
    .sort((left, right) => (right.updatedAt || right.createdAt || 0) - (left.updatedAt || left.createdAt || 0))
    .slice(0, 3);

  const handleCreateNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWsName.trim()) return;

    const freshWs = createNewWorkspace(
      newWsName.trim(),
      newWsDesc.trim() || undefined,
      undefined,
      operatorName.trim() || undefined,
      operatorRole.trim() || undefined
    );

    onRefreshWorkspaces();
    onOpenWorkspace(freshWs);
  };

  const handleFileProcess = (file: File) => {
    setImportError(null);
    setImportSuccess(null);

    if (!file.name.endsWith('.json') && file.type !== 'application/json') {
      setImportError('Please select a valid JSON workspace backup file (.json).');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);

        const validation = validateWorkspaceJSON(parsed);
        if (!validation.valid || !validation.workspace) {
          setImportError(validation.error || 'Invalid or corrupted workspace file format.');
          return;
        }

        const restoredWs = validation.workspace;
        const currentList = workspaces.filter((w) => w.id !== restoredWs.id);
        const updatedList = [restoredWs, ...currentList];

        saveStoredWorkspaces(updatedList);
        setActiveWorkspaceId(restoredWs.id);

        setImportSuccess(`Workspace "${restoredWs.name}" successfully imported! Applying all designs and settings...`);
        onRefreshWorkspaces();

        setTimeout(() => {
          onOpenWorkspace(restoredWs);
        }, 600);
      } catch (err: any) {
        setImportError(`Failed to parse file: ${err?.message || 'Unknown JSON error'}`);
      }
    };

    reader.onerror = () => {
      setImportError('Error reading file from disk.');
    };

    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileProcess(e.dataTransfer.files[0]);
    }
  };

  const handleDelete = (ws: UserWorkspace) => {
    const result = deleteWorkspace(ws.id);
    onRefreshWorkspaces();
    if (ws.id === activeWorkspaceId && result.remaining[0]) {
      onOpenWorkspace(result.remaining[0]);
    }
  };

  const handleDuplicate = (ws: UserWorkspace) => {
    const clone = duplicateWorkspace(ws, `${ws.name} (Copy)`);
    onRefreshWorkspaces();
    onOpenWorkspace(clone);
  };

  const handleStartEdit = (ws: UserWorkspace) => {
    setEditingWsId(ws.id);
    setEditName(ws.name);
    setEditDesc(ws.description || '');
  };

  const handleSaveEdit = (wsId: string) => {
    if (!editName.trim()) return;
    renameWorkspace(wsId, editName.trim(), editDesc.trim());
    setEditingWsId(null);
    onRefreshWorkspaces();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#050914]/90 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <div className="bg-[#0b1329] border border-[#1e2f52] w-full max-w-5xl rounded-2xl shadow-2xl flex flex-col overflow-hidden my-auto max-h-[90vh]">
        {/* Header Bar */}
        <div className="px-6 py-5 border-b border-[#1b2a4a] bg-[#0d1730] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-sky-500/20">
              <Tv2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                Broadcast Graphics Studio
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-sky-950 text-sky-400 border border-sky-800">
                  Workspace Hub
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Open the default broadcast workspace or delete it to create a clean default.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onImportWorkspace && (
              <button
                onClick={onImportWorkspace}
                className="px-3 py-1.5 rounded-lg bg-emerald-600/90 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer border border-emerald-500/60"
              >
                <Upload className="w-4 h-4" />
                <span>Upload Workspace</span>
              </button>
            )}
            {canDismiss && onDismiss && (
              <button
                onClick={onDismiss}
                className="px-3 py-1.5 rounded-lg bg-[#162340] hover:bg-[#20325c] text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer border border-[#23355b]"
              >
                <span>Return to Studio</span>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-6 border-b border-[#1b2a4a] bg-[#0c142b] flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-1 py-2">
            <button
              onClick={() => setActiveTab('list')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                activeTab === 'list'
                  ? 'bg-sky-600 text-white shadow-md shadow-sky-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-[#14213d]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Workspaces ({workspaces.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('recent')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                activeTab === 'recent'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-[#14213d]'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Previous ({recentWorkspaces.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('create')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                activeTab === 'create'
                  ? 'bg-sky-600 text-white shadow-md shadow-sky-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-[#14213d]'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create New</span>
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="p-6 overflow-y-auto flex-1 bg-[#091024]">
          {/* TAB 1: WORKSPACES LIST */}
          {activeTab === 'list' && (
            <div>
              {workspaces.length === 0 ? (
                <div className="py-12 px-6 flex flex-col items-center justify-center text-center max-w-lg mx-auto">
                  <div className="w-16 h-16 rounded-2xl bg-sky-950/60 border border-sky-800/50 flex items-center justify-center mb-4 text-sky-400 shadow-xl shadow-sky-900/20">
                    <Layers className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-1.5">Default Workspace Not Loaded</h3>
                  <p className="text-xs text-slate-400 mb-6 leading-relaxed">
                    Load the default broadcast workspace to continue.
                  </p>

                  <button
                    onClick={onRefreshWorkspaces}
                    className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition cursor-pointer"
                  >
                    Load Default Workspace
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-400">
                      Default broadcast workspace:
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {workspaces.map((ws) => {
                      const isActive = ws.id === activeWorkspaceId;
                      const isEditing = editingWsId === ws.id;
                      const presetsCount = ws.data?.presets?.length || 0;
                      const rundownCount = ws.data?.rundown?.length || 0;
                      const outputRes = ws.data?.outputConfig?.resolution || '1080p60';

                      return (
                        <div
                          key={ws.id}
                          className={`rounded-xl p-5 border transition flex flex-col justify-between ${
                            isActive
                              ? 'bg-[#101c38] border-sky-500/70 shadow-lg shadow-sky-900/20 ring-1 ring-sky-500/40'
                              : 'bg-[#0e172e] border-[#1c2c4d] hover:border-sky-700/60'
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2 mb-2">
                              {isEditing ? (
                                <div className="space-y-2 w-full mr-2">
                                  <input
                                    type="text"
                                    value={editName}
                                    onChange={(e) => setEditName(e.target.value)}
                                    className="w-full px-2.5 py-1 text-xs rounded bg-[#16233f] border border-sky-500 text-white font-bold"
                                    autoFocus
                                  />
                                  <input
                                    type="text"
                                    value={editDesc}
                                    onChange={(e) => setEditDesc(e.target.value)}
                                    placeholder="Optional description"
                                    className="w-full px-2.5 py-1 text-[11px] rounded bg-[#16233f] border border-[#263a62] text-slate-300"
                                  />
                                  <div className="flex gap-2 mt-1">
                                    <button
                                      onClick={() => handleSaveEdit(ws.id)}
                                      className="px-2 py-0.5 rounded bg-sky-600 text-white text-[11px] font-bold cursor-pointer"
                                    >
                                      Save
                                    </button>
                                    <button
                                      onClick={() => setEditingWsId(null)}
                                      className="px-2 py-0.5 rounded bg-[#1f2f50] text-slate-300 text-[11px] cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex-1">
                                  <div className="flex items-center gap-2">
                                    <h4 className="font-bold text-white text-sm tracking-tight">{ws.name}</h4>
                                    {isActive && (
                                      <span className="px-2 py-0.5 rounded-full bg-sky-950 border border-sky-800 text-[10px] font-semibold text-sky-400 flex items-center gap-1">
                                        <CheckCircle2 className="w-2.5 h-2.5" />
                                        Active
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                                    {ws.description || 'Production workspace configuration'}
                                  </p>
                                </div>
                              )}

                              {!isEditing && (
                                <div className="flex items-center gap-1">
                                  <button
                                    onClick={() => exportWorkspaceToFile(ws)}
                                    title="Export Workspace JSON"
                                    className="p-1.5 rounded hover:bg-[#1b2b4c] text-slate-400 hover:text-emerald-400 transition cursor-pointer"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    id={`btn-delete-workspace-${ws.id}`}
                                    onClick={() => handleDelete(ws)}
                                    title="Delete Workspace"
                                    aria-label={`Delete workspace ${ws.name}`}
                                    className="p-1.5 rounded bg-rose-950/20 hover:bg-rose-950/80 text-slate-400 hover:text-rose-300 transition cursor-pointer flex items-center gap-1 border border-transparent hover:border-rose-800/40"
                                  >
                                    <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                                    <span className="text-[11px] text-rose-300 font-semibold hidden sm:inline">Delete</span>
                                  </button>
                                </div>
                              )}
                            </div>

                            {shareWsId === ws.id && (
                              <div className="mb-3 p-3 rounded-lg bg-[#0a1226] border border-amber-700/40 space-y-2">
                                <p className="text-[11px] text-slate-400">
                                  Work in each workspace is private. Pick graphics to copy into another workspace.
                                </p>
                                <select
                                  value={shareTargetId}
                                  onChange={(e) => setShareTargetId(e.target.value)}
                                  className="w-full px-2 py-1 text-xs rounded bg-[#16233f] border border-[#263a62] text-white"
                                >
                                  <option value="">Share with workspace…</option>
                                  {workspaces.filter((w) => w.id !== ws.id).map((w) => (
                                    <option key={w.id} value={w.id}>{w.name}</option>
                                  ))}
                                </select>
                                <div className="max-h-28 overflow-y-auto space-y-1">
                                  {(ws.data?.presets || []).map((p) => (
                                    <label key={p.id} className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={shareSelected.includes(p.id)}
                                        onChange={(e) =>
                                          setShareSelected((s) => (e.target.checked ? [...s, p.id] : s.filter((x) => x !== p.id)))
                                        }
                                      />
                                      <span className="truncate">{p.name}</span>
                                    </label>
                                  ))}
                                </div>
                                <div className="flex items-center gap-2">
                                  <button
                                    disabled={!shareTargetId || shareSelected.length === 0}
                                    onClick={() => {
                                      const n = onSharePresets?.(ws.id, shareTargetId, shareSelected) || 0;
                                      setShareMessage(`Shared ${n} graphic${n === 1 ? '' : 's'}`);
                                      setShareSelected([]);
                                    }}
                                    className="px-2.5 py-1 rounded bg-amber-600 disabled:opacity-40 text-white text-[11px] font-bold cursor-pointer"
                                  >
                                    Share copies
                                  </button>
                                  {shareMessage && <span className="text-[11px] text-emerald-400">{shareMessage}</span>}
                                </div>
                              </div>
                            )}

                            {/* Badges / Stats */}
                            <div className="flex items-center gap-2 flex-wrap text-[11px] font-mono text-slate-300 my-3">
                              <span className="px-2 py-0.5 rounded bg-[#14203a] border border-[#213459] flex items-center gap-1">
                                <Film className="w-3 h-3 text-purple-400" />
                                {presetsCount} Graphic Presets
                              </span>
                              <span className="px-2 py-0.5 rounded bg-[#14203a] border border-[#213459] flex items-center gap-1">
                                <Layers className="w-3 h-3 text-sky-400" />
                                {rundownCount} Rundown Items
                              </span>
                              <span className="px-2 py-0.5 rounded bg-[#14203a] border border-[#213459] text-emerald-400">
                                {outputRes} Transparent
                              </span>
                            </div>
                          </div>

                          {/* Operator & Enter Button */}
                          <div className="pt-3 border-t border-[#172542] flex items-center justify-between">
                            <div className="flex items-center gap-1.5 text-xs text-slate-400">
                              <User className="w-3 h-3 text-sky-400" />
                              <span className="text-slate-200 font-medium">
                                {ws.userName || 'Broadcast Operator'}
                              </span>
                              {ws.userRole && (
                                <span className="text-[10px] px-1.5 py-0.2 bg-[#14203b] rounded text-slate-400">
                                  {ws.userRole}
                                </span>
                              )}
                            </div>

                            <button
                              id={`btn-open-workspace-${ws.id}`}
                              onClick={() => onOpenWorkspace(ws)}
                              className={`px-3.5 py-1.5 rounded-lg text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition cursor-pointer ${
                                isActive
                                  ? 'bg-sky-600 hover:bg-sky-500 shadow-sky-700/30'
                                  : 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-700/30'
                              }`}
                            >
                              <span>{isActive ? 'Continue Current' : 'Switch & Open'}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'recent' && (
            <div className="max-w-3xl mx-auto space-y-3">
              <div>
                <h3 className="text-sm font-bold text-white">Previous Workspaces</h3>
                <p className="text-xs text-slate-400 mt-1">Your three most recently saved, created, or imported workspaces.</p>
              </div>
              {recentWorkspaces.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">No saved workspaces yet.</div>
              ) : (
                recentWorkspaces.map((ws) => (
                  <div key={ws.id} className="flex items-center justify-between gap-4 rounded-lg border border-[#1c2c4d] bg-[#0e172e] p-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="truncate text-sm font-bold text-white">{ws.name}</h4>
                        {ws.id === activeWorkspaceId && (
                          <span className="shrink-0 rounded border border-sky-800 bg-sky-950 px-2 py-0.5 text-[10px] font-semibold text-sky-400">Current</span>
                        )}
                      </div>
                      <p className="mt-1 truncate text-xs text-slate-400">{ws.description || 'Production workspace configuration'}</p>
                      <p className="mt-1 text-[10px] text-slate-500">
                        {ws.updatedAt ? `Last saved ${new Date(ws.updatedAt).toLocaleString()}` : 'Recently created or imported'}
                      </p>
                    </div>
                    <button
                      onClick={() => onOpenWorkspace(ws)}
                      className="shrink-0 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-500 cursor-pointer"
                    >
                      Open
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 2: CREATE NEW WORKSPACE */}
          {activeTab === 'create' && (
            <div className="max-w-xl mx-auto py-4">
              <div className="bg-[#0e172e] border border-[#1d2d50] rounded-2xl p-6 shadow-xl">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-10 rounded-xl bg-sky-950 border border-sky-800 flex items-center justify-center text-sky-400">
                    <Plus className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-base">Create New Custom Workspace</h3>
                    <p className="text-xs text-slate-400">
                      Start afresh with your own graphic presets, custom layers, and output configurations.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleCreateNew} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Workspace Name <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Sunday Morning Worship 1080p"
                      value={newWsName}
                      onChange={(e) => setNewWsName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#14203a] border border-[#253961] text-white text-xs placeholder-slate-500 focus:outline-none focus:border-sky-500 font-medium"
                      autoFocus
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Description <span className="text-slate-500 font-normal">(Optional)</span>
                    </label>
                    <textarea
                      rows={2}
                      placeholder="e.g. Main church sanctuary graphics, sermon lower thirds, and live scripture ticker."
                      value={newWsDesc}
                      onChange={(e) => setNewWsDesc(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl bg-[#14203a] border border-[#253961] text-white text-xs placeholder-slate-500 focus:outline-none focus:border-sky-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Operator / User Name
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. John Doe / Glory Media"
                        value={operatorName}
                        onChange={(e) => setOperatorName(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#14203a] border border-[#253961] text-white text-xs placeholder-slate-500 focus:outline-none focus:border-sky-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Operator Role
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. CG Operator / Director"
                        value={operatorRole}
                        onChange={(e) => setOperatorRole(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#14203a] border border-[#253961] text-white text-xs placeholder-slate-500 focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#121c33] border border-[#213459] text-[11px] text-slate-400 space-y-1">
                    <p className="font-semibold text-sky-400 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      Clean Slate Setup
                    </p>
                    <p>
                      Your new workspace begins with a clean rundown queue, transparent alpha OBS output settings,
                      and full designer capabilities to create and save any graphic template.
                    </p>
                  </div>

                  <div className="pt-2 flex items-center justify-end gap-3">
                    {workspaces.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('list')}
                        className="px-4 py-2 rounded-xl bg-[#17233d] hover:bg-[#203154] text-slate-300 text-xs font-semibold cursor-pointer transition"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={!newWsName.trim()}
                      className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-sky-600/30 cursor-pointer transition"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Create & Open Studio</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* TAB 3: UPLOAD JSON WORKSPACE */}
          {false && activeTab === 'upload' && (
            <div className="max-w-xl mx-auto py-4">
              <div className="bg-[#0e172e] border border-[#1d2d50] rounded-2xl p-6 shadow-xl">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-950 border border-emerald-800 flex items-center justify-center text-emerald-400">
                    <FileJson className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-base">Upload Saved Workspace (.json)</h3>
                    <p className="text-xs text-slate-400">
                      Upload any previously exported workspace file. All designs, graphic presets, layers, and settings
                      will be immediately restored and applied.
                    </p>
                  </div>
                </div>

                {importError && (
                  <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-200 text-xs mb-4 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Import Failed</p>
                      <p className="text-[11px] text-rose-300">{importError}</p>
                    </div>
                  </div>
                )}

                {importSuccess && (
                  <div className="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-800 text-emerald-200 text-xs mb-4 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Success</p>
                      <p className="text-[11px] text-emerald-300">{importSuccess}</p>
                    </div>
                  </div>
                )}

                {/* Dropzone */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition ${
                    isDragging
                      ? 'border-sky-500 bg-sky-950/30'
                      : 'border-[#263961] hover:border-sky-500/70 bg-[#121c35]'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        handleFileProcess(e.target.files[0]);
                      }
                    }}
                  />
                  <div className="w-12 h-12 rounded-xl bg-[#1a294d] flex items-center justify-center text-sky-400 mb-3 shadow">
                    <Upload className="w-6 h-6" />
                  </div>
                  <p className="text-xs font-bold text-white mb-1">
                    Drag and drop your workspace <span className="font-mono text-sky-400">.json</span> file here
                  </p>
                  <p className="text-[11px] text-slate-400 mb-3">or click to browse your computer files</p>
                  <span className="px-3 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shadow">
                    Select JSON File
                  </span>
                </div>

                <div className="mt-4 p-3.5 rounded-xl bg-[#121c33] border border-[#213459] text-[11px] text-slate-400 space-y-1">
                  <p className="font-semibold text-slate-300">What gets restored:</p>
                  <ul className="list-disc pl-4 space-y-0.5 text-slate-400">
                    <li>All Graphic Presets, custom shapes, texts, styles & layer hierarchies</li>
                    <li>Rundown items, channels, and override bindings</li>
                    <li>Output configuration (resolution, transparent canvas, safe areas)</li>
                    <li>TV show profiles, church scripture libraries, and broadcast configurations</li>
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#1b2a4a] bg-[#0c142b] flex items-center justify-between text-xs text-slate-400">
          <span>
            {workspaces.length > 0 ? '1 default workspace configured' : 'Default workspace will be created automatically'}
          </span>

          <div className="flex items-center gap-2">
            {workspaces.length > 0 && activeWorkspaceId && (
              <button
                onClick={() => {
                  const target = workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0];
                  onOpenWorkspace(target);
                }}
                className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold transition cursor-pointer flex items-center gap-1.5"
              >
                <span>Enter Studio</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
