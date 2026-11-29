import React, { useState, useEffect } from 'react';
import {
  X,
  Clock,
  CloudSun,
  RefreshCw,
  FileSpreadsheet,
  Download,
  Copy,
  Check,
  Globe,
  Radio,
  Sparkles,
  MapPin,
  ExternalLink,
  ChevronRight,
  Info,
  Layers,
  Plus
} from 'lucide-react';
import {
  WORLD_CITIES,
  WorldCityTimezone,
  formatCityLocalTime,
  getCityWeather,
  getCityOffsetHoursFromKampala,
  getWeatherTelemetry,
  triggerForceWeatherUpdate,
  subscribeToWeatherUpdates,
  exportDreamTvWorldCitiesExcel,
  SpreadsheetExportFormat,
  DREAMTV_AI_STUDIO_PROMPT,
  getActiveWorldClockCity,
  resolveWorldClockVariables,
} from '../../utils/worldCities';
import { GraphicItem } from '../../types';
import { useBrandLogo } from '../../utils/brandLogo';

interface DreamTvWorldClockModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCityForGraphic?: (city: WorldCityTimezone, extraData?: Record<string, string>) => void;
  onTakeCityToAir?: (cityName: string, extraData?: Record<string, string>) => void;
  activeCityName?: string;
}

export const DreamTvWorldClockModal: React.FC<DreamTvWorldClockModalProps> = ({
  isOpen,
  onClose,
  onSelectCityForGraphic,
  onTakeCityToAir,
  activeCityName = 'KAMPALA',
}) => {
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const brandLogo = useBrandLogo();
  const [telemetry, setTelemetry] = useState(getWeatherTelemetry());
  const [isUpdating, setIsUpdating] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<'all' | 'Uganda' | 'World'>('all');
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<string | null>(null);
  const [exportSuccessMessage, setExportSuccessMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'table' | 'excel_preview' | 'prompt'>('table');
  const [autoRotateCities, setAutoRotateCities] = useState<boolean>(true);
  const [cityRotateSeconds, setCityRotateSeconds] = useState<number>(20);
  const [clockBgImage, setClockBgImage] = useState<string>('/dreamtv-clock-bg.svg');

  // Clock ticker every second to keep all 25 world cities ticking live
  useEffect(() => {
    if (!isOpen) return;
    const timer = setInterval(() => {
      setCurrentTime(new Date());
      setTelemetry(getWeatherTelemetry());
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen]);

  // Subscribe to weather updates
  useEffect(() => {
    if (!isOpen) return;
    const unsub = subscribeToWeatherUpdates(() => {
      setTelemetry(getWeatherTelemetry());
    });
    return unsub;
  }, [isOpen]);

  if (!isOpen) return null;

  const handleManualWeatherSync = async () => {
    setIsUpdating(true);
    await triggerForceWeatherUpdate();
    setTelemetry(getWeatherTelemetry());
    setIsUpdating(false);
  };

  const handleExportSpreadsheet = async (format: SpreadsheetExportFormat) => {
    try {
      setExportingFormat(format);
      const res = await exportDreamTvWorldCitiesExcel(format);
      setExportSuccessMessage(`Downloaded ${res.filename} (${format.toUpperCase()} format)`);
      setTimeout(() => setExportSuccessMessage(null), 4000);
    } catch (e) {
      console.error('Failed to export spreadsheet', e);
    } finally {
      setExportingFormat(null);
    }
  };

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(DREAMTV_AI_STUDIO_PROMPT);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2500);
  };

  const filteredCities = WORLD_CITIES.filter((c) => {
    if (regionFilter !== 'all' && c.region !== regionFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        c.displayName.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-150">
      <div className="w-full max-w-5xl bg-[#090e1a] border border-[#1e2b47] rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        {/* Top Header Bar */}
        <div className="px-5 py-4 border-b border-[#1b253b] bg-[#070b14] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-10 px-3 bg-white rounded-lg flex items-center justify-center shadow-xs border border-slate-200">
              <img src={brandLogo || '/dreamtv-logo.svg'} alt="DreamTV" className="h-6 w-auto object-contain" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-white tracking-wide">
                  TV Bug Table
                </h2>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-800/60 uppercase">
                  5-Hour Sync
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Default Timezone: <strong className="text-slate-200">Kampala, Uganda (UTC+3)</strong> · 25 Broadcast Metropolises
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Multi-format Spreadsheet Export (.xlsx, .xls) */}
            <div className="flex items-center bg-[#0d1627] border border-[#1e2f50] p-0.5 rounded-lg shadow-inner">
              <button
                onClick={() => handleExportSpreadsheet('xlsx')}
                disabled={exportingFormat !== null}
                className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-xs cursor-pointer disabled:opacity-50"
                title="Download Excel .xlsx format"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>{exportingFormat === 'xlsx' ? 'Exporting...' : 'Export .XLSX'}</span>
              </button>

              <button
                onClick={() => handleExportSpreadsheet('xls')}
                disabled={exportingFormat !== null}
                className="flex items-center gap-1 px-2 py-1 rounded-md text-slate-300 hover:text-white hover:bg-[#182642] text-[11px] font-bold transition cursor-pointer disabled:opacity-50 ml-1"
                title="Download Legacy Excel .xls format"
              >
                <span>.XLS</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 5-Hour Telemetry Banner */}
        <div className="px-5 py-2.5 bg-[#0e1629] border-b border-[#18243c] flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
              <span className="font-bold text-slate-200">5-Hour Auto-Update Schedule:</span>
              <span className="text-emerald-400 font-mono font-bold">Active</span>
            </div>

            <div className="flex items-center gap-1.5 text-slate-400">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              <span>Next update in:</span>
              <span className="font-mono font-bold text-indigo-300 bg-[#162038] px-2 py-0.5 rounded border border-[#233355]">
                {telemetry.nextSyncFormatted}
              </span>
            </div>

            <div className="text-slate-400 hidden md:inline">
              Last synced: <span className="text-slate-300">{new Date(telemetry.lastSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleManualWeatherSync}
              disabled={isUpdating}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#17233d] hover:bg-[#203155] border border-[#26375c] text-indigo-200 hover:text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
              title="Force immediate weather update and reset 5-hour cycle"
            >
              <RefreshCw className={`w-3 h-3 ${isUpdating ? 'animate-spin text-indigo-400' : ''}`} />
              <span>{isUpdating ? 'Updating Tables...' : 'Update Tables Now'}</span>
            </button>
          </div>
        </div>

        {/* Live TV Bug Graphic Preview & Rotation Controller */}
        {(() => {
          const activeCityInfo = getActiveWorldClockCity({
            autoRotateCities: autoRotateCities ? 'true' : 'false',
            cityRotateSeconds: String(cityRotateSeconds),
            selectedCity: activeCityName,
            city: activeCityName,
          });
          const cityVars = resolveWorldClockVariables(activeCityInfo.city.name);

          return (
            <div className="px-5 py-3 bg-[#091021] border-b border-[#18243c] flex flex-wrap items-center justify-between gap-4 shrink-0">
              {/* Left: Exact Visual Preview of TV Bug with 11111.png Background */}
              <div className="flex items-center gap-3">
                <div
                  className="relative flex items-stretch overflow-hidden shadow-xl select-none"
                  style={{ width: 340, height: 69 }}
                >
                  <div
                    className="absolute left-0 top-0 h-full bg-white pointer-events-none"
                    style={{ width: '46%', borderRadius: '8px 2px 2px 8px' }}
                  />
                  <div
                    className="absolute right-0 top-0 h-full pointer-events-none"
                    style={{ width: '53.4%', background: '#ffffff', borderRadius: '7px 0 0 7px' }}
                  />
                  {clockBgImage !== '/dreamtv-clock-bg.svg' && (
                    <img
                      src={clockBgImage}
                      alt="Clock Background"
                      className="absolute inset-0 w-full h-full object-fill pointer-events-none"
                    />
                  )}
                  {/* Left White Box: DreamTV Logo */}
                  <div className="relative z-10 w-[156px] flex items-center justify-center px-3">
                    <img
                      src={brandLogo || '/dreamtv-logo.svg'}
                      alt="DreamTV"
                      className="h-9 w-auto object-contain"
                    />
                  </div>
                  {/* Right Royal Blue Box (#020480): City Name, Live Time, Temp Badge + Current Weather */}
                  <div className="relative z-10 flex-1 pl-3.5 pr-2.5 py-1.5 flex flex-col justify-between text-black">
                    <div className="text-[13px] font-black uppercase tracking-wide leading-none text-black truncate">
                      {cityVars.CITY}
                    </div>
                    <div className="text-[19px] font-black leading-none tracking-tight text-black font-mono">
                      {cityVars.TIME}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white font-black text-[10px] leading-none">
                        {cityVars.TEMPERATURE}
                      </span>
                      <span className="text-[10px] font-bold text-black truncate leading-none">
                        {cityVars.WEATHER}
                      </span>
                    </div>
                  </div>
                </div>

                {autoRotateCities && (
                  <div className="text-xs space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700/60 font-mono font-bold text-[10px]">
                        AUTO-ROTATE: {cityRotateSeconds}s
                      </span>
                      <span className="text-[11px] font-mono text-amber-300 font-bold">
                        Next city in {activeCityInfo.secondsRemaining}s
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Showing <strong className="text-white">{cityVars.CITY}</strong> ({cityVars.COUNTRY}) · {cityVars.TIME} · {cityVars.TEMPERATURE} {cityVars.WEATHER}
                    </div>
                  </div>
                )}
              </div>

              {/* Right: Interval Seconds Selector + Upload Background + Take Live */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 bg-[#0d1629] border border-[#1e2f50] px-2 py-1 rounded-lg">
                  <span className="text-[10px] font-bold text-slate-400 uppercase mr-1">Rotate:</span>
                  {[10, 15, 20, 30, 60].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => {
                        setAutoRotateCities(true);
                        setCityRotateSeconds(sec);
                      }}
                      className={`px-2 py-0.5 rounded text-[11px] font-bold transition cursor-pointer ${
                        autoRotateCities && cityRotateSeconds === sec
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-300 hover:text-white bg-[#131f3a]'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                  <input
                    type="number"
                    min={2}
                    max={300}
                    value={cityRotateSeconds}
                    onChange={(e) => {
                      setAutoRotateCities(true);
                      setCityRotateSeconds(Math.max(2, Math.min(300, Number(e.target.value) || 20)));
                    }}
                    className="w-12 bg-[#070b14] border border-[#24365c] rounded px-1.5 py-0.5 text-[11px] font-mono font-bold text-white text-center ml-1"
                    title="Custom rotation interval in seconds"
                  />
                  <span className="text-[10px] text-slate-400 font-mono">s</span>
                </div>

                {/* Upload Custom Background Image */}
                <label className="px-2.5 py-1.5 rounded-lg bg-[#14203a] hover:bg-[#1c2d52] border border-[#263c69] text-slate-200 hover:text-white text-xs font-bold transition cursor-pointer flex items-center gap-1.5">
                  <span>Upload BG</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onload = (ev) => {
                          if (ev.target?.result) {
                            setClockBgImage(ev.target.result as string);
                          }
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                  />
                </label>

                <button
                  type="button"
                  onClick={() => {
                    const extra = {
                      autoRotateCities: autoRotateCities ? 'true' : 'false',
                      cityRotateSeconds: String(cityRotateSeconds),
                      clockBgImage,
                      layer_dreamtv_container: clockBgImage,
                    };
                    onSelectCityForGraphic?.(activeCityInfo.city, extra);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs uppercase tracking-wider transition cursor-pointer flex items-center gap-1.5 shadow-sm"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Clock to Rundown ({cityRotateSeconds}s)</span>
                </button>
              </div>
            </div>
          );
        })()}

        {/* Tab Navigation */}
        <div className="px-5 pt-3 border-b border-[#18243c] bg-[#070b14] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setActiveTab('table')}
              className={`px-3.5 py-1.5 rounded-t-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'table'
                  ? 'bg-[#0f172a] text-white border-t border-x border-[#1e2b47]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Live Cities &amp; Weather Table ({WORLD_CITIES.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('excel_preview')}
              className={`px-3.5 py-1.5 rounded-t-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'excel_preview'
                  ? 'bg-[#0f172a] text-white border-t border-x border-[#1e2b47]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span>Excel Export &amp; =NOW() Formula Preview</span>
            </button>

            <button
              onClick={() => setActiveTab('prompt')}
              className={`px-3.5 py-1.5 rounded-t-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'prompt'
                  ? 'bg-[#0f172a] text-white border-t border-x border-[#1e2b47]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>AI Studio Prompt</span>
            </button>
          </div>

          {exportSuccessMessage && (
            <span className="text-[11px] font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">
              {exportSuccessMessage}
            </span>
          )}
        </div>

        {/* Tab 1: Live City Clock Table */}
        {activeTab === 'table' && (
          <div className="flex-1 overflow-hidden flex flex-col p-4 sm:p-5 space-y-3 bg-[#0a0f1d]">
            {/* Search and Filter Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5">
                {(['all', 'Uganda', 'World'] as const).map((reg) => (
                  <button
                    key={reg}
                    onClick={() => setRegionFilter(reg)}
                    className={`px-2.5 py-1 rounded text-xs font-bold transition cursor-pointer ${
                      regionFilter === reg
                        ? 'bg-indigo-600 text-white'
                        : 'bg-[#121a2f] text-slate-400 hover:text-white border border-[#1e2b47]'
                    }`}
                  >
                    {reg === 'all' ? 'All Cities (25)' : reg === 'Uganda' ? 'Uganda (5)' : 'World Metropolises (20)'}
                  </button>
                ))}
              </div>

              <div className="w-full sm:w-64">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter city or country..."
                  className="w-full bg-[#11192e] border border-[#1e2b47] rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-400 focus:outline-hidden focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Scrollable Broadcast Table */}
            <div className="flex-1 overflow-y-auto border border-[#19243d] rounded-xl bg-[#070b14]">
              <table className="w-full text-left text-xs text-slate-300 border-collapse">
                <thead className="sticky top-0 bg-[#0e1629] text-[10px] font-mono font-bold uppercase text-slate-400 border-b border-[#1b2742] z-10">
                  <tr>
                    <th className="py-2.5 px-3.5">City</th>
                    <th className="py-2.5 px-3">Country / Region</th>
                    <th className="py-2.5 px-3">IANA Timezone</th>
                    <th className="py-2.5 px-3">Offset vs Kampala</th>
                    <th className="py-2.5 px-3 font-semibold text-white">Live Broadcast Time</th>
                    <th className="py-2.5 px-3">Weather (°C)</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#131c30]">
                  {filteredCities.map((city) => {
                    const isKampala = city.name === 'KAMPALA';
                    const isActive = activeCityName === city.name;
                    const offset = getCityOffsetHoursFromKampala(city.iana, currentTime);
                    const localTime = formatCityLocalTime(currentTime, city.iana);
                    const weather = getCityWeather(city.name);

                    return (
                      <tr
                        key={city.name}
                        className={`hover:bg-[#0e172e] transition ${
                          isActive ? 'bg-indigo-950/40 border-l-2 border-l-indigo-500' : ''
                        }`}
                      >
                        <td className="py-2.5 px-3.5">
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-white tracking-wide">
                              {city.name}
                            </span>
                            {isKampala && (
                              <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-amber-950 text-amber-300 border border-amber-800">
                                DEFAULT
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-2.5 px-3 text-slate-400">
                          <div className="flex items-center gap-1.5">
                            <span>{city.country}</span>
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-[#131c32] text-slate-400 border border-[#1e2a47]">
                              {city.region}
                            </span>
                          </div>
                        </td>

                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-400">
                          {city.iana}
                        </td>

                        <td className="py-2.5 px-3 font-mono text-xs">
                          {isKampala ? (
                            <span className="text-amber-400 font-bold">Base (UTC+3)</span>
                          ) : offset === 0 ? (
                            <span className="text-slate-400">0h (Same as Kampala)</span>
                          ) : offset > 0 ? (
                            <span className="text-emerald-400 font-bold">+{offset}h</span>
                          ) : (
                            <span className="text-rose-400 font-bold">{offset}h</span>
                          )}
                        </td>

                        <td className="py-2.5 px-3">
                          <span className="font-mono font-extrabold text-sm text-white bg-[#0e162a] px-2 py-1 rounded border border-[#1e2b47]">
                            {localTime}
                          </span>
                        </td>

                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded bg-[#18181b] text-white font-extrabold text-xs border border-zinc-700">
                              {weather.tempFormatted}
                            </span>
                            <span className="text-[11px] text-slate-400 hidden sm:inline">
                              {weather.weather}
                            </span>
                          </div>
                        </td>

                        <td className="py-2.5 px-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => {
                                onSelectCityForGraphic?.(city);
                              }}
                              className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] transition cursor-pointer flex items-center gap-1"
                              title="Add this city's DreamTV Clock to the rundown"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Add to Rundown</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 2: Excel Preview & Formula Inspector */}
        {activeTab === 'excel_preview' && (
          <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#0a0f1d] text-xs text-slate-300">
            {/* Info callout */}
            <div className="p-4 rounded-xl bg-[#0e172e] border border-indigo-700/40 space-y-2">
              <div className="flex items-center gap-2 text-indigo-300 font-bold text-sm">
                <Info className="w-4 h-4 shrink-0" />
                <span>Offline-Accurate Excel Formula Architecture</span>
              </div>
              <p className="text-slate-300 leading-relaxed">
                The exported spreadsheet has exactly <strong className="text-white">3 rows</strong>: 
                <span className="text-indigo-300 font-semibold"> City</span>, 
                <span className="text-indigo-300 font-semibold"> Time</span>, and 
                <span className="text-indigo-300 font-semibold"> Weather (°C)</span>. 
                It uses the <code className="bg-black/50 px-1.5 py-0.5 rounded font-mono text-emerald-300 font-bold">=NOW()</code> formula anchored to the default timezone of <strong className="text-white">Kampala, Uganda (UTC+3)</strong>.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-2 text-[11px]">
                <div className="p-2.5 rounded-lg bg-[#070b14] border border-[#1b253b]">
                  <span className="text-slate-400 block uppercase font-mono font-bold text-[10px]">Kampala Base Formula:</span>
                  <code className="text-emerald-400 font-mono font-bold text-xs">=NOW()</code>
                </div>
                <div className="p-2.5 rounded-lg bg-[#070b14] border border-[#1b253b]">
                  <span className="text-slate-400 block uppercase font-mono font-bold text-[10px]">Ahead of Kampala (e.g. Tokyo +6h):</span>
                  <code className="text-emerald-400 font-mono font-bold text-xs">=B2+(6/24)</code>
                </div>
                <div className="p-2.5 rounded-lg bg-[#070b14] border border-[#1b253b]">
                  <span className="text-slate-400 block uppercase font-mono font-bold text-[10px]">Behind Kampala (e.g. London -2h):</span>
                  <code className="text-emerald-400 font-mono font-bold text-xs">=B2-(2/24)</code>
                </div>
              </div>
            </div>

            {/* 3-Row Visual Preview */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-white text-xs uppercase font-mono tracking-wider">
                  Visual Structure: Sheet &quot;3-Row City Clock&quot;
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleExportSpreadsheet('xlsx')}
                    disabled={exportingFormat !== null}
                    className="flex items-center gap-1 px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer shadow-xs disabled:opacity-50"
                    title="Download Excel .xlsx format"
                  >
                    <Download className="w-3 h-3" />
                    <span>Download .XLSX</span>
                  </button>

                  <button
                    onClick={() => handleExportSpreadsheet('xls')}
                    disabled={exportingFormat !== null}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#131e33] hover:bg-[#1a2844] text-slate-300 hover:text-white font-bold text-xs cursor-pointer border border-[#233557] disabled:opacity-50"
                    title="Download Legacy Excel .xls format"
                  >
                    <span>.XLS</span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto border border-[#1b2742] rounded-xl bg-[#070b14]">
                <table className="w-full text-xs font-mono text-left border-collapse">
                  <tbody>
                    <tr className="border-b border-[#18233b] bg-[#0c1426]">
                      <td className="py-2.5 px-3.5 font-bold text-amber-300 w-32 border-r border-[#18233b]">
                        Row 1: City
                      </td>
                      {WORLD_CITIES.slice(0, 8).map((city) => (
                        <td key={city.name} className="py-2 px-3 text-slate-200 border-r border-[#18233b] whitespace-nowrap">
                          {city.name}
                        </td>
                      ))}
                      <td className="py-2 px-3 text-slate-500 italic">...25 Cities</td>
                    </tr>

                    <tr className="border-b border-[#18233b] bg-[#090f1d]">
                      <td className="py-2.5 px-3.5 font-bold text-emerald-300 border-r border-[#18233b]">
                        Row 2: Time
                      </td>
                      {WORLD_CITIES.slice(0, 8).map((city, idx) => {
                        const offset = getCityOffsetHoursFromKampala(city.iana, currentTime);
                        let fText = '=NOW()';
                        if (idx > 0) {
                          if (offset > 0) fText = `=B2+(${offset}/24)`;
                          else if (offset < 0) fText = `=B2-(${Math.abs(offset)}/24)`;
                          else fText = '=B2';
                        }
                        return (
                          <td key={city.name} className="py-2 px-3 text-emerald-400 font-semibold border-r border-[#18233b] whitespace-nowrap">
                            <span className="block text-[11px]">{fText}</span>
                            <span className="text-[10px] text-slate-400 font-normal">[{formatCityLocalTime(currentTime, city.iana)}]</span>
                          </td>
                        );
                      })}
                      <td className="py-2 px-3 text-slate-500 italic">...</td>
                    </tr>

                    <tr className="bg-[#0c1426]">
                      <td className="py-2.5 px-3.5 font-bold text-cyan-300 border-r border-[#18233b]">
                        Row 3: Weather (°C)
                      </td>
                      {WORLD_CITIES.slice(0, 8).map((city) => {
                        const w = getCityWeather(city.name);
                        return (
                          <td key={city.name} className="py-2 px-3 text-cyan-300 font-bold border-r border-[#18233b] whitespace-nowrap">
                            {w.tempFormatted}
                          </td>
                        );
                      })}
                      <td className="py-2 px-3 text-slate-500 italic">...</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Google AI Studio Prompt */}
        {activeTab === 'prompt' && (
          <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#0a0f1d] text-xs text-slate-300">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Google AI Studio Prompt</span>
                </h4>
                <p className="text-slate-400 text-xs">
                  Copy this comprehensive prompt directly into Google AI Studio to reproduce or generate this template and feature set.
                </p>
              </div>

              <button
                onClick={handleCopyPrompt}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition cursor-pointer shadow-xs"
              >
                {copiedPrompt ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedPrompt ? 'Copied to Clipboard!' : 'Copy Prompt'}</span>
              </button>
            </div>

            <div className="relative">
              <pre className="p-4 rounded-xl bg-[#060a12] border border-[#1b253b] text-slate-200 font-mono text-[11px] leading-relaxed whitespace-pre-wrap select-text max-h-[380px] overflow-y-auto">
                {DREAMTV_AI_STUDIO_PROMPT}
              </pre>
            </div>
          </div>
        )}

        {/* Modal Footer */}
        <div className="px-5 py-3 border-t border-[#18243c] bg-[#070b14] flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="text-slate-400">
            <span>Template ID: </span>
            <code className="text-indigo-300 font-mono font-bold">preset_dreamtv_world_city_clock</code>
            <span className="mx-2">·</span>
            <span>Anchor: </span>
            <span className="text-slate-200 font-semibold">Top-Right (1920x1080)</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleExportSpreadsheet('xlsx')}
              disabled={exportingFormat !== null}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              title="Download Excel .xlsx format"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>{exportingFormat === 'xlsx' ? 'Exporting...' : 'Export .XLSX'}</span>
            </button>

            <button
              onClick={() => handleExportSpreadsheet('xls')}
              disabled={exportingFormat !== null}
              className="px-2.5 py-1.5 rounded-lg bg-[#141d33] hover:bg-[#1f2c4c] text-slate-300 hover:text-white font-bold text-xs border border-[#233355] transition cursor-pointer disabled:opacity-50"
              title="Download Legacy Excel .xls format"
            >
              <span>.XLS</span>
            </button>

            <button
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg bg-[#141d33] hover:bg-[#1f2c4c] text-slate-200 font-semibold text-xs border border-[#233355] cursor-pointer ml-1"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
