import React, { useState } from 'react';
import {
  BookOpen,
  Save,
  Check,
  LogOut,
  Download,
  Upload
} from 'lucide-react';
import { ScoreboardState, SocialCommentItem, RundownItem, GraphicItem, ProgramProfile, DataHubTab } from '../../types';
import { DEFAULT_GRAPHIC_PRESETS } from '../../engine/presets';
import { BibleModule } from './BibleModule';

export type { DataHubTab };

interface DataHubProps {
  scoreboard?: ScoreboardState;
  onUpdateScoreboard?: (updated: ScoreboardState) => void;
  socialQueue: SocialCommentItem[];
  onUpdateSocialQueue: (queue: SocialCommentItem[]) => void;
  onPushSocialToAir: (comment: SocialCommentItem) => void;
  onPushScoreboardToAir?: () => void;
  rundown: RundownItem[];
  onAddGraphicToRundown?: (graphic: GraphicItem, overrideData?: Record<string, string>, takeNow?: boolean) => void;
  onUpdatePreset?: (graphic: GraphicItem) => void;
  presets?: GraphicItem[];
  activeTab?: DataHubTab;
  onTabChange?: (tab: DataHubTab) => void;
  programs?: ProgramProfile[];
  onUpdatePrograms?: React.Dispatch<React.SetStateAction<ProgramProfile[]>>;
  activeProgramId?: string;
  onSelectProgram?: (id: string) => void;
  onOpenInDesigner?: (graphic: GraphicItem) => void;
  onDeletePreset?: (id: string) => void;
  onTakeIn?: (item: RundownItem) => void;
  onTakeOut?: (item: RundownItem) => void;
  onSaveWorkspaceNow?: () => void;
  onImportWorkspace?: () => void;
  onExitWorkspace?: () => void;
}

export const DataHub: React.FC<DataHubProps> = ({
  scoreboard,
  onAddGraphicToRundown,
  onUpdatePreset,
  presets = DEFAULT_GRAPHIC_PRESETS,
  onSaveWorkspaceNow,
  onImportWorkspace,
  onExitWorkspace,
}) => {
  const [dataHubSavedFlash, setDataHubSavedFlash] = useState<boolean>(false);

  return (
    <div className="flex-1 bg-[#070b14] text-slate-100 flex flex-col min-h-0 overflow-hidden select-none">
      {/* Top Main Navigation Header */}
      <div className="h-14 border-b border-[#1b253b] px-6 bg-[#0a0f1d] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shadow-inner">
            <BookOpen className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white tracking-wide uppercase">Church</h2>
            <p className="text-[10px] text-slate-400">Scripture selection, backgrounds, and broadcast presentation</p>
          </div>
        </div>

        {/* Right Section: Master Switcher + Save Workspace */}
        <div className="flex items-center gap-3">
          {/* Prominent Save Workspace (.json) Button */}
          {onSaveWorkspaceNow && (
            <button
              type="button"
              id="btn-datahub-save-workspace"
              onClick={() => {
                onSaveWorkspaceNow();
                setDataHubSavedFlash(true);
                setTimeout(() => setDataHubSavedFlash(false), 2200);
              }}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold shadow-md transition cursor-pointer select-none ${
                dataHubSavedFlash
                  ? 'bg-emerald-500 text-white ring-2 ring-emerald-400/50 shadow-emerald-500/40'
                  : 'bg-emerald-600 hover:bg-emerald-500 border border-emerald-500 text-white shadow-emerald-950/40'
              }`}
              title="Save and download entire Workspace as a JSON file (designs, templates, rundown, settings) [Ctrl+S / Cmd+S]"
            >
              {dataHubSavedFlash ? (
                <>
                  <Check className="w-3.5 h-3.5 text-white animate-in zoom-in-75 duration-150" />
                  <span>Saved (.json)!</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5 text-emerald-100" />
                  <span>Save Workspace</span>
                  <span className="hidden sm:inline text-[9px] font-mono bg-emerald-800/80 px-1 py-0.2 rounded text-emerald-100">
                    .JSON
                  </span>
                </>
              )}
            </button>
          )}

          {/* Prominent Upload Workspace (.json) Button */}
          {onImportWorkspace && (
            <button
              type="button"
              id="btn-datahub-upload-workspace"
              onClick={onImportWorkspace}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-sky-600/60 hover:border-sky-400 bg-sky-950/60 hover:bg-sky-900/80 text-sky-200 hover:text-white shadow-md transition cursor-pointer select-none"
              title="Upload a saved Workspace JSON file (.json) for reuse"
            >
              <Upload className="w-3.5 h-3.5 text-sky-400" />
              <span className="hidden sm:inline">Upload (.json)</span>
              <span className="sm:hidden">Upload</span>
            </button>
          )}

          {/* Prominent Exit Workspace Button */}
          {onExitWorkspace && (
            <button
              type="button"
              id="btn-datahub-exit-workspace"
              onClick={onExitWorkspace}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold border border-rose-800/60 hover:border-rose-600 bg-rose-950/40 hover:bg-rose-900/60 text-rose-200 hover:text-white shadow-md transition cursor-pointer select-none"
              title="Exit current workspace and return to Welcome Screen to switch or choose another workspace"
            >
              <LogOut className="w-3.5 h-3.5 text-rose-400" />
              <span className="hidden sm:inline">Exit Workspace</span>
              <span className="sm:hidden">Exit</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content Body */}
      <div className="flex-1 overflow-y-auto p-6 bg-[#070b14]">
        <BibleModule
          onAddGraphicToRundown={onAddGraphicToRundown}
          onUpdatePreset={onUpdatePreset}
          presets={presets}
        />
      </div>
    </div>
  );
};

