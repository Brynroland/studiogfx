import React, { useState, useRef, useEffect } from 'react';
import { 
  FileSpreadsheet, 
  ChevronDown, 
  Globe, 
  Trophy, 
  TrendingUp, 
  Download, 
  Check, 
  Loader2 
} from 'lucide-react';
import { exportNewsToExcel, NewsExportCategory } from '../../utils/newsExcelExport';

interface NewsExcelExportMenuProps {
  activeStories?: string[];
  activeMode?: 'scroll' | 'flipper';
  breakingLabel?: string;
  customFilenamePrefix?: string;
  variant?: 'dropdown' | 'button-group' | 'compact' | 'split';
  buttonClassName?: string;
  onExportStart?: (category: NewsExportCategory) => void;
  onExportSuccess?: (result: { filename: string; totalStories: number; sheetsCount: number; category: NewsExportCategory }) => void;
  onExportError?: (error: Error) => void;
  align?: 'left' | 'right';
  label?: string;
}

export const NewsExcelExportMenu: React.FC<NewsExcelExportMenuProps> = ({
  activeStories,
  activeMode,
  breakingLabel,
  customFilenamePrefix,
  variant = 'dropdown',
  buttonClassName = '',
  onExportStart,
  onExportSuccess,
  onExportError,
  align = 'right',
  label = 'Download News (.xlsx)',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportingCategory, setExportingCategory] = useState<NewsExportCategory | null>(null);
  const [justExportedCategory, setJustExportedCategory] = useState<NewsExportCategory | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleExport = async (category: NewsExportCategory, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setIsExporting(true);
    setExportingCategory(category);
    setIsOpen(false);
    onExportStart?.(category);

    try {
      const res = await exportNewsToExcel({
        activeStories: activeStories && activeStories.length > 0 ? activeStories : undefined,
        activeMode,
        breakingLabel: breakingLabel || 'BREAKING',
        customFilenamePrefix: customFilenamePrefix || (
          category === 'sports' 
            ? 'sports_news' 
            : category === 'business' 
            ? 'business_news' 
            : 'broadcast_news'
        ),
        categoryFilter: category,
        format: 'xlsx',
      });
      setJustExportedCategory(category);
      setTimeout(() => setJustExportedCategory(null), 3000);
      onExportSuccess?.(res);
    } catch (err: any) {
      console.error('[NewsExcelExportMenu] Export error:', err);
      onExportError?.(err);
    } finally {
      setIsExporting(false);
      setExportingCategory(null);
    }
  };

  // Option 1: Segmented Button Group (renders 3 distinct direct-action buttons)
  if (variant === 'button-group') {
    return (
      <div className="inline-flex items-center rounded-lg bg-[#070d19] border border-emerald-700/60 p-0.5 shadow-sm text-[11px] font-bold">
        <button
          type="button"
          onClick={(e) => handleExport('all', e)}
          disabled={isExporting}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-emerald-300 hover:text-white hover:bg-emerald-900/60 disabled:opacity-50 transition cursor-pointer"
          title="Download All News (.xlsx) across World, Business & Sports sources"
        >
          {exportingCategory === 'all' ? (
            <Loader2 className="w-3 h-3 animate-spin text-emerald-400" />
          ) : justExportedCategory === 'all' ? (
            <Check className="w-3 h-3 text-emerald-400" />
          ) : (
            <Globe className="w-3 h-3 text-emerald-400" />
          )}
          <span>All News (.xlsx)</span>
        </button>

        <span className="w-px h-3.5 bg-emerald-800/80 my-auto" />

        <button
          type="button"
          onClick={(e) => handleExport('sports', e)}
          disabled={isExporting}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-cyan-300 hover:text-white hover:bg-cyan-950/60 disabled:opacity-50 transition cursor-pointer"
          title="Download Sports News Only (.xlsx) from ESPN, BBC Sport, Sky Sports & Sports Mole"
        >
          {exportingCategory === 'sports' ? (
            <Loader2 className="w-3 h-3 animate-spin text-cyan-400" />
          ) : justExportedCategory === 'sports' ? (
            <Check className="w-3 h-3 text-cyan-400" />
          ) : (
            <Trophy className="w-3 h-3 text-cyan-400" />
          )}
          <span>Sports News (.xlsx)</span>
        </button>

        <span className="w-px h-3.5 bg-emerald-800/80 my-auto" />

        <button
          type="button"
          onClick={(e) => handleExport('business', e)}
          disabled={isExporting}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-amber-300 hover:text-white hover:bg-amber-950/60 disabled:opacity-50 transition cursor-pointer"
          title="Download Business News Only (.xlsx) from enabled business sources"
        >
          {exportingCategory === 'business' ? (
            <Loader2 className="w-3 h-3 animate-spin text-amber-400" />
          ) : justExportedCategory === 'business' ? (
            <Check className="w-3 h-3 text-amber-400" />
          ) : (
            <TrendingUp className="w-3 h-3 text-amber-400" />
          )}
          <span>Business News (.xlsx)</span>
        </button>
      </div>
    );
  }

  // Option 2 & 3: Dropdown Button & Popover
  return (
    <div className="relative inline-block text-left" ref={menuRef}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen(!isOpen);
        }}
        disabled={isExporting}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:bg-slate-800 text-white text-xs font-bold transition cursor-pointer shadow-sm border border-emerald-500/60 disabled:cursor-not-allowed ${buttonClassName}`}
        title="Download Excel spreadsheet (.xlsx) with options for All News, Sports News only, or Business News only"
      >
        {isExporting ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-200" />
        ) : (
          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-200" />
        )}
        <span>{isExporting ? `Exporting (.xlsx)...` : label}</span>
        <ChevronDown className={`w-3 h-3 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Popover Dropdown Menu */}
      {isOpen && (
        <div 
          className={`absolute z-50 mt-1.5 w-72 rounded-xl bg-[#0a1120] border border-emerald-500/50 shadow-2xl overflow-hidden backdrop-blur-md animate-in fade-in zoom-in-95 duration-100 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {/* Header */}
          <div className="px-3.5 py-2.5 bg-[#0e172a] border-b border-emerald-900/60 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>Export News to Excel (.xlsx)</span>
            </div>
            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/80 px-1.5 py-0.5 rounded border border-emerald-700/60 font-semibold">
              .XLSX
            </span>
          </div>

          {/* Option List */}
          <div className="p-1.5 space-y-1">
            {/* 1. All News */}
            <button
              type="button"
              onClick={(e) => handleExport('all', e)}
              className="w-full text-left p-2.5 rounded-lg hover:bg-emerald-950/60 hover:border-emerald-700/50 border border-transparent transition flex items-start gap-2.5 group cursor-pointer"
            >
              <div className="w-7 h-7 rounded-md bg-emerald-900/60 border border-emerald-600/40 flex items-center justify-center text-emerald-300 shrink-0 mt-0.5 group-hover:bg-emerald-800">
                <Globe className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white group-hover:text-emerald-300">
                    All News (.xlsx)
                  </span>
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950 px-1.5 py-0.2 rounded font-semibold">
                    11 Feeds
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                  World, Business &amp; Sports · 550 stories in separate tabs
                </p>
              </div>
            </button>

            {/* 2. Sports News Only */}
            <button
              type="button"
              onClick={(e) => handleExport('sports', e)}
              className="w-full text-left p-2.5 rounded-lg hover:bg-cyan-950/60 hover:border-cyan-700/50 border border-transparent transition flex items-start gap-2.5 group cursor-pointer"
            >
              <div className="w-7 h-7 rounded-md bg-cyan-900/60 border border-cyan-600/40 flex items-center justify-center text-cyan-300 shrink-0 mt-0.5 group-hover:bg-cyan-800">
                <Trophy className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white group-hover:text-cyan-300">
                    Sports News Only (.xlsx)
                  </span>
                  <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950 px-1.5 py-0.2 rounded font-semibold">
                    4 Feeds
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                  ESPN, BBC Sport, Sky Sports &amp; Sports Mole · 200 stories
                </p>
              </div>
            </button>

            {/* 3. Business News Only */}
            <button
              type="button"
              onClick={(e) => handleExport('business', e)}
              className="w-full text-left p-2.5 rounded-lg hover:bg-amber-950/60 hover:border-amber-700/50 border border-transparent transition flex items-start gap-2.5 group cursor-pointer"
            >
              <div className="w-7 h-7 rounded-md bg-amber-900/60 border border-amber-600/40 flex items-center justify-center text-amber-300 shrink-0 mt-0.5 group-hover:bg-amber-800">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white group-hover:text-amber-300">
                    Business News Only (.xlsx)
                  </span>
                  <span className="text-[10px] font-mono text-amber-400 bg-amber-950 px-1.5 py-0.2 rounded font-semibold">
                    Business feeds
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                  Enabled business sources · 50 stories per feed
                </p>
              </div>
            </button>
          </div>

          {/* Footer Info */}
          <div className="px-3 py-2 bg-[#080d17] border-t border-slate-800/80 text-[10px] font-mono text-slate-400 flex items-center justify-between">
            <span>Multi-tab Excel workbook</span>
            <span className="text-emerald-400 font-semibold">Exact 50 Stories/Tab</span>
          </div>
        </div>
      )}
    </div>
  );
};
