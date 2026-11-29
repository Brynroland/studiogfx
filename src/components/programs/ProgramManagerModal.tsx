import React, { useState } from 'react';
import { 
  Tv, 
  Plus, 
  X, 
  Trash2, 
  Edit3, 
  Check, 
  FolderPlus, 
  Radio, 
  Layers, 
  Tag, 
  Palette, 
  AlertCircle
} from 'lucide-react';
import { ProgramProfile, GraphicItem } from '../../types';

interface ProgramManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  programs: ProgramProfile[];
  activeProgramId: string;
  onSelectProgram: (id: string) => void;
  onCreateProgram: (prog: Omit<ProgramProfile, 'id' | 'createdAt'>) => ProgramProfile;
  onUpdateProgram: (id: string, updates: Partial<ProgramProfile>) => void;
  onDeleteProgram: (id: string) => void;
  graphics: GraphicItem[];
}

const PROGRAM_CATEGORIES = [
  'News',
  'Sports',
  'Morning Show',
  'Talk Show',
  'Business',
  'Entertainment',
  'Religious',
  'Current Affairs',
  'Special Event',
  'General',
];

const BROADCAST_COLORS = [
  { label: 'Royal Blue', hex: '#2563eb' },
  { label: 'Indigo', hex: '#6366f1' },
  { label: 'Emerald Green', hex: '#10b981' },
  { label: 'Crimson Red', hex: '#e11d48' },
  { label: 'Amber Gold', hex: '#f59e0b' },
  { label: 'Violet Purple', hex: '#8b5cf6' },
  { label: 'Cyan Teal', hex: '#06b6d4' },
  { label: 'Rose Pink', hex: '#ec4899' },
  { label: 'Orange', hex: '#f97316' },
  { label: 'Slate Dark', hex: '#475569' },
];

export const ProgramManagerModal: React.FC<ProgramManagerModalProps> = ({
  isOpen,
  onClose,
  programs,
  activeProgramId,
  onSelectProgram,
  onCreateProgram,
  onUpdateProgram,
  onDeleteProgram,
  graphics,
}) => {
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [category, setCategory] = useState(PROGRAM_CATEGORIES[0]);
  const [code, setCode] = useState('');
  const [color, setColor] = useState(BROADCAST_COLORS[0].hex);
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');

  if (!isOpen) return null;

  const resetForm = () => {
    setName('');
    setCategory(PROGRAM_CATEGORIES[0]);
    setCode('');
    setColor(BROADCAST_COLORS[0].hex);
    setDescription('');
    setFormError('');
    setIsCreating(false);
    setEditingId(null);
  };

  const handleStartCreate = () => {
    setName('');
    setCategory(PROGRAM_CATEGORIES[0]);
    setCode('');
    setColor(BROADCAST_COLORS[0].hex);
    setDescription('');
    setFormError('');
    setIsCreating(true);
    setEditingId(null);
  };

  const handleStartEdit = (prog: ProgramProfile) => {
    setName(prog.name);
    setCategory(prog.category);
    setCode(prog.code);
    setColor(prog.color);
    setDescription(prog.description || '');
    setFormError('');
    setEditingId(prog.id);
    setIsCreating(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Show name is required');
      return;
    }

    const generatedCode = (code.trim() || name.substring(0, 4)).toUpperCase().replace(/[^A-Z0-9]/g, '');

    if (editingId) {
      onUpdateProgram(editingId, {
        name: name.trim(),
        category,
        code: generatedCode,
        color,
        description: description.trim(),
      });
      resetForm();
    } else {
      const newProg = onCreateProgram({
        name: name.trim(),
        category,
        code: generatedCode,
        color,
        description: description.trim(),
      });
      onSelectProgram(newProg.id);
      resetForm();
    }
  };

  const handleDelete = (id: string) => {
    if (programs.length <= 1) {
      return;
    }
    onDeleteProgram(id);
    if (editingId === id) resetForm();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div 
        id="program-manager-modal"
        className="bg-[#0b101d] border border-[#1e293b] rounded-2xl w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#1b253b] flex items-center justify-between bg-[#0e1526]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <Tv className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-wide flex items-center gap-2">
                Shows
                <span className="text-xs px-2 py-0.5 rounded-full bg-[#1b253b] text-slate-300 font-normal">
                  {programs.length} Show{programs.length !== 1 ? 's' : ''}
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Organize and isolate specific graphics, lower-thirds, and tickers per TV show
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-[#1b253b] transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* Action Bar */}
          {!isCreating && !editingId && (
            <div className="flex items-center justify-between bg-[#11192d] p-3 rounded-xl border border-[#1b253b]">
              <div className="text-xs text-slate-300 flex items-center gap-2">
                <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
                <span>Active Show:</span>
                <span className="font-bold text-white">
                  {programs.find((p) => p.id === activeProgramId)?.name || 'None'}
                </span>
              </div>
              <button
                onClick={handleStartCreate}
                className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Create New Show</span>
              </button>
            </div>
          )}

          {/* Creation / Edit Form */}
          {(isCreating || editingId) && (
            <form 
              onSubmit={handleSubmit}
              className="bg-[#0e1628] border border-indigo-500/40 rounded-xl p-5 space-y-4 animate-in fade-in slide-in-from-top-2 duration-150 shadow-lg"
            >
              <div className="flex items-center justify-between border-b border-[#1b253b] pb-3">
                <h3 className="text-sm font-bold text-indigo-300 flex items-center gap-2">
                  <FolderPlus className="w-4 h-4" />
                  <span>{editingId ? 'Edit Show' : 'New Show'}</span>
                </h3>
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded hover:bg-[#1b253b] transition cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              {formError && (
                <div className="flex items-center gap-2 text-rose-400 bg-rose-950/40 border border-rose-800/50 px-3 py-2 rounded-lg text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Program Name */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">
                    Show Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (!code && !editingId) {
                        setCode(e.target.value.substring(0, 4).toUpperCase());
                      }
                    }}
                    placeholder="e.g. Prime Time Bulletin, Sports Arena"
                    className="w-full px-3 py-2 rounded-lg bg-[#080d1a] border border-[#1f2c47] text-white text-xs focus:outline-hidden focus:border-indigo-500 placeholder-slate-500"
                  />
                </div>

                {/* Category */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Broadcast Genre / Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#080d1a] border border-[#1f2c47] text-white text-xs focus:outline-hidden focus:border-indigo-500"
                  >
                    {PROGRAM_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Program Code */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                    <span>Show Code / Tag</span>
                    <span className="text-[10px] text-slate-400 font-normal">Max 6 chars</span>
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                    placeholder="e.g. NEWS, SPORT, TALK"
                    className="w-full px-3 py-2 rounded-lg bg-[#080d1a] border border-[#1f2c47] text-white text-xs font-mono font-bold focus:outline-hidden focus:border-indigo-500 placeholder-slate-500"
                  />
                </div>

                {/* Color Palette Picker */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Show Brand Color</label>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {BROADCAST_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => setColor(c.hex)}
                        title={c.label}
                        className={`w-6 h-6 rounded-md transition cursor-pointer border flex items-center justify-center ${
                          color === c.hex
                            ? 'border-white ring-2 ring-indigo-400 scale-110'
                            : 'border-transparent hover:scale-105'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      >
                        {color === c.hex && <Check className="w-3.5 h-3.5 text-white drop-shadow-xs" />}
                      </button>
                    ))}
                    <input
                      type="color"
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      title="Custom Color"
                      className="w-6 h-6 rounded cursor-pointer bg-transparent border-0"
                    />
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Show Description / Notes</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Daily morning news magazine graphics and social comments"
                  className="w-full px-3 py-2 rounded-lg bg-[#080d1a] border border-[#1f2c47] text-white text-xs focus:outline-hidden focus:border-indigo-500 placeholder-slate-500"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-3.5 py-1.5 rounded-lg bg-[#151f36] hover:bg-[#1d2b4a] text-slate-300 text-xs font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition cursor-pointer flex items-center gap-1.5 shadow-xs"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingId ? 'Save Changes' : 'Create Show'}</span>
                </button>
              </div>
            </form>
          )}

          {/* Program Cards List */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Available Shows (graphic categories)
            </h3>

            <div className="grid grid-cols-1 gap-2.5">
              {programs.map((prog) => {
                const isActive = prog.id === activeProgramId;
                const progGraphics = graphics.filter((g) => g.programId === prog.id);

                return (
                  <div
                    key={prog.id}
                    className={`p-4 rounded-xl border transition flex items-center justify-between gap-4 ${
                      isActive
                        ? 'bg-[#121c33] border-indigo-500/60 ring-1 ring-indigo-500/40 shadow-md'
                        : 'bg-[#0d1424] hover:bg-[#11192e] border-[#1b253b]'
                    }`}
                  >
                    {/* Program Info */}
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      {/* Show Badge */}
                      <div
                        className="w-12 h-12 rounded-xl flex flex-col items-center justify-center font-bold text-white shadow-sm shrink-0 border border-white/20"
                        style={{ backgroundColor: prog.color }}
                      >
                        <span className="text-[11px] font-mono tracking-wider">{prog.code || 'SHOW'}</span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-bold text-white truncate">{prog.name}</h4>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#17233d] text-slate-300 border border-[#233355]">
                            {prog.category}
                          </span>
                          {isActive && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                              ACTIVE SHOW
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-400 truncate mt-0.5">
                          {prog.description || 'Dedicated broadcast package and lower-third graphics.'}
                        </p>

                        <div className="flex items-center gap-3 mt-1.5 text-[11px] text-slate-400">
                          <span className="flex items-center gap-1">
                            <Layers className="w-3.5 h-3.5 text-indigo-400" />
                            <strong className="text-slate-200">{progGraphics.length}</strong> Graphic
                            {progGraphics.length !== 1 ? 's' : ''} Created
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 shrink-0">
                      {!isActive ? (
                        <button
                          onClick={() => onSelectProgram(prog.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#16223b] hover:bg-indigo-600 text-slate-200 hover:text-white text-xs font-semibold border border-[#213254] hover:border-indigo-500 transition cursor-pointer"
                        >
                          Select Show
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-emerald-400 px-3 py-1.5">
                          Selected
                        </span>
                      )}

                      <button
                        onClick={() => handleStartEdit(prog)}
                        title="Edit Show"
                        className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-[#1b253b] transition cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      {programs.length > 1 && (
                        <button
                          id={`btn-delete-program-${prog.id}`}
                          onClick={() => handleDelete(prog.id)}
                          title="Delete Show"
                          className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-rose-950/30 transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-[#1b253b] bg-[#0c1220] flex items-center justify-between">
          <div className="text-xs text-slate-400">
            Tip: When designing graphics, assign them to a program to isolate show graphics.
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-[#16223b] hover:bg-[#1e2d4e] text-slate-200 text-xs font-semibold transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
