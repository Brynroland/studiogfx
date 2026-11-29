import React, { useState } from 'react';
import { 
  Tv, 
  Play, 
  Calendar, 
  Users, 
  Hash, 
  FolderPlus, 
  ExternalLink, 
  XCircle, 
  Layers, 
  Sparkles,
  ChevronRight,
  Clock,
  Radio,
  Trash2,
  Edit3
} from 'lucide-react';
import { ProgramProfile, GraphicItem } from '../../types';

interface ProgramsConsoleProps {
  programs: ProgramProfile[];
  activeProgramId?: string;
  onSelectProgram?: (id: string) => void;
  onAddGraphicToRundown?: (graphic: GraphicItem, overrideData?: Record<string, string>, takeNow?: boolean) => void;
  onOpenInDesigner?: (graphic: GraphicItem) => void;
  onDeletePreset?: (id: string) => void;
  onCreateProgram?: (program: Partial<ProgramProfile>) => void;
  presets: GraphicItem[];
  subTab?: 'profiles' | 'bumper' | 'schedule' | 'interview' | 'topic';
  onSubTabChange?: (tab: 'profiles' | 'bumper' | 'schedule' | 'interview' | 'topic') => void;
}

export const ProgramsConsole: React.FC<ProgramsConsoleProps> = ({
  programs,
  activeProgramId,
  onSelectProgram,
  onAddGraphicToRundown,
  onOpenInDesigner,
  onDeletePreset,
  onCreateProgram,
  presets,
  subTab: controlledSubTab,
  onSubTabChange,
}) => {
  const [internalSubTab, setInternalSubTab] = useState<'profiles' | 'bumper' | 'schedule' | 'interview' | 'topic'>('profiles');
  const activeSubTab = controlledSubTab || internalSubTab;

  const setSubTab = (tab: 'profiles' | 'bumper' | 'schedule' | 'interview' | 'topic') => {
    setInternalSubTab(tab);
    onSubTabChange?.(tab);
  };

  const [programFilter, setProgramFilter] = useState<'all' | 'sports' | 'church' | 'news' | 'special'>('all');
  const [showNewProgramModal, setShowNewProgramModal] = useState(false);
  const [newProgramName, setNewProgramName] = useState('');
  const [newProgramCategory, setNewProgramCategory] = useState<'sports' | 'church' | 'news' | 'special' | 'entertainment' | 'business'>('news');
  const [newProgramChannel, setNewProgramChannel] = useState(1);
  const [newProgramColor, setNewProgramColor] = useState('#6366f1');
  const [newProgramDesc, setNewProgramDesc] = useState('');

  const handleCreateNewProgram = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProgramName.trim()) return;
    if (onCreateProgram) {
      onCreateProgram({
        name: newProgramName.trim(),
        category: newProgramCategory,
        channel: newProgramChannel,
        color: newProgramColor,
        description: newProgramDesc.trim() || 'Custom broadcast program profile',
        resolution: { width: 1920, height: 1080 },
        frameRate: 60,
      });
    }
    setShowNewProgramModal(false);
    setNewProgramName('');
    setNewProgramDesc('');
  };

  // ==========================================
  // TITLE BUMPER STATE
  // ==========================================
  const [bumperTitle, setBumperTitle] = useState('PRIME TIME BULLETIN');
  const [bumperSubtitle, setBumperSubtitle] = useState('NATIONAL & GLOBAL BROADCAST EDITION');
  const [bumperBadge, setBumperBadge] = useState('LIVE • HD');
  const [bumperAnchor, setBumperAnchor] = useState('ANCHORED BY SARAH NAMUTEBI');

  const handleTriggerBumper = (takeNow: boolean) => {
    const preset = presets.find((p) => p.id === 'preset_program_title_bumper') || presets.find((p) => p.category === 'lower_third');
    if (!preset || !onAddGraphicToRundown) return;

    const dataBindings = {
      programName: bumperTitle.toUpperCase(),
      editionTitle: bumperSubtitle.toUpperCase(),
      broadcastBadge: bumperBadge.toUpperCase(),
      hostName: bumperAnchor.toUpperCase(),
      title: bumperTitle.toUpperCase(),
      subtitle: bumperSubtitle.toUpperCase(),
      badgeText: bumperBadge.toUpperCase(),
      anchorName: bumperAnchor.toUpperCase(),
    };

    const graphic: GraphicItem = {
      ...preset,
      id: `bumper_${Date.now()}`,
      name: `Bumper: ${bumperTitle}`,
      dataBindings,
    };

    onAddGraphicToRundown(graphic, dataBindings, takeNow);
  };

  const loadBumperPreset = (type: 'news' | 'sports' | 'morning' | 'faith') => {
    if (type === 'news') {
      setBumperTitle('PRIME TIME BULLETIN');
      setBumperSubtitle('COMPREHENSIVE NATIONAL & GLOBAL BROADCAST');
      setBumperBadge('LIVE • HD');
      setBumperAnchor('WITH ANCHOR BRIAN MUGISHA');
    } else if (type === 'sports') {
      setBumperTitle('SPORTS EXTRA ARENA');
      setBumperSubtitle('MATCH ANALYSIS, HIGHLIGHTS & TACTICAL BREAKDOWN');
      setBumperBadge('MATCHDAY LIVE');
      setBumperAnchor('HOSTED BY ALLAN SSEKANYO');
    } else if (type === 'morning') {
      setBumperTitle('DAYBREAK UGANDA');
      setBumperSubtitle('YOUR ESSENTIAL MORNING NEWS & CONVERSATION');
      setBumperBadge('MORNING EDITION');
      setBumperAnchor('WITH FLAVIA TUMUSIIME & DENIS DUCUS');
    } else if (type === 'faith') {
      setBumperTitle('THE GOSPEL HOUR');
      setBumperSubtitle('TRANSFORMING LIVES THROUGH THE POWER OF CHRIST');
      setBumperBadge('SUNDAY WORSHIP');
      setBumperAnchor('LIVE FROM HARVEST CITY');
    }
  };

  // ==========================================
  // SCHEDULE BOARD STATE
  // ==========================================
  const [schedTitle, setSchedTitle] = useState('UPCOMING BROADCAST SCHEDULE');
  const [schedChannel, setSchedChannel] = useState('CHANNEL 101 HD');
  const [schedSlot1Time, setSchedSlot1Time] = useState('07:00 PM');
  const [schedSlot1Name, setSchedSlot1Name] = useState('Prime Time News Hour');
  const [schedSlot1Desc, setSchedSlot1Desc] = useState('Anchored by Brian Mugisha');

  const [schedSlot2Time, setSchedSlot2Time] = useState('08:30 PM');
  const [schedSlot2Name, setSchedSlot2Name] = useState('Premier League Live Arena');
  const [schedSlot2Desc, setSchedSlot2Desc] = useState('Arsenal vs Chelsea Matchday');

  const [schedSlot3Time, setSchedSlot3Time] = useState('10:30 PM');
  const [schedSlot3Name, setSchedSlot3Name] = useState('Nightline Politics & Business');
  const [schedSlot3Desc, setSchedSlot3Desc] = useState('In-depth panel investigation');

  const handleTriggerSchedule = (takeNow: boolean) => {
    const preset = presets.find((p) => p.id === 'preset_program_schedule_board') || presets.find((p) => p.id === 'preset_schedule_board') || presets.find((p) => p.category === 'fullscreen');
    if (!preset || !onAddGraphicToRundown) return;

    const dataBindings = {
      boardTitle: schedTitle.toUpperCase(),
      networkTag: schedChannel.toUpperCase(),
      channelTag: schedChannel.toUpperCase(),
      slot1Time: schedSlot1Time,
      slot1Title: schedSlot1Name.toUpperCase(),
      slot1Host: schedSlot1Desc,
      slot1Name: schedSlot1Name.toUpperCase(),
      slot1Desc: schedSlot1Desc,
      slot2Time: schedSlot2Time,
      slot2Title: schedSlot2Name.toUpperCase(),
      slot2Host: schedSlot2Desc,
      slot2Name: schedSlot2Name.toUpperCase(),
      slot2Desc: schedSlot2Desc,
      slot3Time: schedSlot3Time,
      slot3Title: schedSlot3Name.toUpperCase(),
      slot3Host: schedSlot3Desc,
      slot3Name: schedSlot3Name.toUpperCase(),
      slot3Desc: schedSlot3Desc,
    };

    const graphic: GraphicItem = {
      ...preset,
      id: `sched_${Date.now()}`,
      name: `Schedule: ${schedTitle}`,
      dataBindings,
    };

    onAddGraphicToRundown(graphic, dataBindings, takeNow);
  };

  const loadSchedulePreset = (type: 'evening' | 'sports' | 'sunday') => {
    if (type === 'evening') {
      setSchedTitle('EVENING PRIME BROADCAST LINEUP');
      setSchedChannel('CHANNEL 101 HD');
      setSchedSlot1Time('07:00 PM');
      setSchedSlot1Name('Prime Time News Hour');
      setSchedSlot1Desc('Anchored by Brian Mugisha');
      setSchedSlot2Time('08:30 PM');
      setSchedSlot2Name('Point Blank Discussion');
      setSchedSlot2Desc('Special national debate on regional economy');
      setSchedSlot3Time('10:00 PM');
      setSchedSlot3Name('Late Night World News');
      setSchedSlot3Desc('Global business, diplomacy & culture');
    } else if (type === 'sports') {
      setSchedTitle('SUPER SPORTS WEEKEND SCHEDULE');
      setSchedChannel('SPORTS HD 1');
      setSchedSlot1Time('02:30 PM');
      setSchedSlot1Name('Premier League Warm-Up');
      setSchedSlot1Desc('Team news, lineups and tactical previews');
      setSchedSlot2Time('04:30 PM');
      setSchedSlot2Name('Arsenal vs Chelsea (Live)');
      setSchedSlot2Desc('Exclusive live broadcast from Emirates');
      setSchedSlot3Time('07:00 PM');
      setSchedSlot3Name('Match of the Day Recap');
      setSchedSlot3Desc('Post-match reactions & goals review');
    } else if (type === 'sunday') {
      setSchedTitle('SUNDAY WORSHIP & MINISTRY BROADCAST');
      setSchedChannel('FAITH CHANNEL');
      setSchedSlot1Time('08:00 AM');
      setSchedSlot1Name('Morning Glory Devotion');
      setSchedSlot1Desc('Praise, worship and prayer hour');
      setSchedSlot2Time('10:00 AM');
      setSchedSlot2Name('Harvest Celebration Service');
      setSchedSlot2Desc('Live Sermon by Apostle Moses Mukisa');
      setSchedSlot3Time('02:00 PM');
      setSchedSlot3Name('Gospel Music Countdown');
      setSchedSlot3Desc('Top 20 African gospel praise anthems');
    }
  };

  // ==========================================
  // DUAL INTERVIEW STRAP STATE
  // ==========================================
  const [interviewHost, setInterviewHost] = useState('KABUSHI KABWAMA');
  const [interviewHostRole, setInterviewHostRole] = useState('Chief Political Editor');
  const [interviewGuest, setInterviewGuest] = useState('HON. DR. JANE ACENG');
  const [interviewGuestRole, setInterviewGuestRole] = useState('Minister of Health');
  const [interviewTopicTag, setInterviewTopicTag] = useState('SPECIAL REPORT • LIVE INTERVIEW');

  const handleTriggerInterview = (takeNow: boolean) => {
    const preset = presets.find((p) => p.id === 'preset_program_host_guest_split') || presets.find((p) => p.id === 'preset_interview_dual') || presets.find((p) => p.category === 'lower_third');
    if (!preset || !onAddGraphicToRundown) return;

    const dataBindings = {
      hostName: interviewHost.toUpperCase(),
      hostTitle: interviewHostRole,
      guestName: interviewGuest.toUpperCase(),
      guestTitle: interviewGuestRole,
      topicBadge: interviewTopicTag.toUpperCase(),
      badgeText: interviewTopicTag.toUpperCase(),
      hostRole: interviewHostRole,
      guestRole: interviewGuestRole,
    };

    const graphic: GraphicItem = {
      ...preset,
      id: `interview_${Date.now()}`,
      name: `Interview: ${interviewGuest} with ${interviewHost}`,
      dataBindings,
    };

    onAddGraphicToRundown(graphic, dataBindings, takeNow);
  };

  // ==========================================
  // SEGMENT TOPIC STRAP STATE
  // ==========================================
  const [topicCategory, setTopicCategory] = useState('SPECIAL DISCUSSION');
  const [topicHeadline, setTopicHeadline] = useState('ECONOMIC RESILIENCE & DIGITAL TRANSFORMATION IN AFRICA');
  const [topicHashtag, setTopicHashtag] = useState('#DaybreakLive • #PrimeTimeEconomy');

  const handleTriggerTopic = (takeNow: boolean) => {
    const preset = presets.find((p) => p.id === 'preset_program_topic_strap') || presets.find((p) => p.id === 'preset_topic_strap') || presets.find((p) => p.category === 'lower_third');
    if (!preset || !onAddGraphicToRundown) return;

    const dataBindings = {
      segmentCategory: topicCategory.toUpperCase(),
      topicHeadline: topicHeadline.toUpperCase(),
      showHashtag: topicHashtag,
      category: topicCategory.toUpperCase(),
      headline: topicHeadline.toUpperCase(),
      hashtag: topicHashtag,
    };

    const graphic: GraphicItem = {
      ...preset,
      id: `topic_${Date.now()}`,
      name: `Topic: ${topicHeadline.substring(0, 30)}...`,
      dataBindings,
    };

    onAddGraphicToRundown(graphic, dataBindings, takeNow);
  };

  return (
    <div className="w-full space-y-6">
      {/* Programs Sub-Navigation Menu Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0b1120] border border-[#1e293b] rounded-2xl p-2.5 shadow-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <button
            onClick={() => setSubTab('profiles')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
              activeSubTab === 'profiles'
                ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/50 shadow-xs'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40 border border-transparent'
            }`}
          >
            <Tv className="w-3.5 h-3.5 text-indigo-400" />
            <span>Program Profiles ({programs.length})</span>
          </button>

          <button
            onClick={() => setSubTab('bumper')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
              activeSubTab === 'bumper'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50 shadow-xs'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40 border border-transparent'
            }`}
          >
            <Radio className="w-3.5 h-3.5 text-amber-400" />
            <span>Title Bumper & Intro</span>
          </button>

          <button
            onClick={() => setSubTab('schedule')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
              activeSubTab === 'schedule'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 shadow-xs'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40 border border-transparent'
            }`}
          >
            <Calendar className="w-3.5 h-3.5 text-emerald-400" />
            <span>Broadcast Schedule Board</span>
          </button>

          <button
            onClick={() => setSubTab('interview')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
              activeSubTab === 'interview'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 shadow-xs'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40 border border-transparent'
            }`}
          >
            <Users className="w-3.5 h-3.5 text-cyan-400" />
            <span>Dual Interview Split</span>
          </button>

          <button
            onClick={() => setSubTab('topic')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
              activeSubTab === 'topic'
                ? 'bg-purple-500/20 text-purple-300 border border-purple-500/50 shadow-xs'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40 border border-transparent'
            }`}
          >
            <Hash className="w-3.5 h-3.5 text-purple-400" />
            <span>Topic & Hashtag Bar</span>
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 1. PROGRAM PROFILES DIRECTORY */}
      {/* ========================================================= */}
      {activeSubTab === 'profiles' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight">
                Broadcast TV Program Profiles
              </h3>
              <p className="text-xs text-slate-400">
                Switch shows, manage active rundown graphics, and route show configurations
              </p>
            </div>

            <button
              onClick={() => setShowNewProgramModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase tracking-wider transition shadow-sm cursor-pointer"
            >
              <FolderPlus className="w-4 h-4" />
              <span>Create Program Profile</span>
            </button>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {(['all', 'sports', 'church', 'news', 'special'] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setProgramFilter(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                    programFilter === cat
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-[#131d35] text-slate-400 hover:text-white border border-[#1e293b]'
                  }`}
                >
                  {cat === 'all' ? `All Programs (${programs.length})` : cat}
                </button>
              ))}
            </div>

            <span className="text-xs text-slate-400 font-medium">
              Active Show: <strong className="text-white">{programs.find((p) => p.id === activeProgramId)?.name || 'None'}</strong>
            </span>
          </div>

          {/* Grid of All Programs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {programs
              .filter((p) => programFilter === 'all' || p.category === programFilter)
              .map((p) => {
                const isActive = p.id === activeProgramId;
                const progGraphics = presets.filter((g) => g.programId === p.id);

                return (
                  <div
                    key={p.id}
                    className={`p-5 rounded-2xl border transition-all ${
                      isActive
                        ? 'bg-[#131d35] border-indigo-500 ring-1 ring-indigo-500/40 shadow-md'
                        : 'bg-[#0f172a] border-[#1e293b] hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3">
                        <div
                          style={{ backgroundColor: p.color }}
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-base shadow-sm shrink-0"
                        >
                          <Tv className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-bold text-white">{p.name}</h4>
                            {isActive && (
                              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700 text-[10px] font-bold">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                ON AIR
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#162343] text-indigo-300 border border-indigo-900/60 font-semibold uppercase">
                              CH {p.channel || 1}
                            </span>
                            <span className="text-[10px] uppercase font-bold text-slate-400">
                              {p.category}
                            </span>
                            <span className="text-[10px] text-slate-500 font-mono">
                              {p.resolution?.width || 1920}x{p.resolution?.height || 1080}
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => onSelectProgram && onSelectProgram(p.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition cursor-pointer shrink-0 ${
                          isActive
                            ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/50'
                            : 'bg-[#1a253e] hover:bg-indigo-600 text-slate-300 hover:text-white border border-[#263554]'
                        }`}
                      >
                        {isActive ? 'Active' : 'Select'}
                      </button>
                    </div>

                    <p className="text-xs text-slate-300 mb-3 line-clamp-2">
                      {p.description}
                    </p>

                    {/* Saved Graphics List in this Program */}
                    {progGraphics.length > 0 && (
                      <div className="mb-3 space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {progGraphics.map((g) => (
                          <div
                            key={g.id}
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#090e1c] border border-[#1a2540] text-xs"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="font-semibold text-white truncate" title={g.name}>
                                {g.name}
                              </div>
                              <div className="text-[10px] text-slate-400 font-mono uppercase">
                                {g.category.replace(/_/g, ' ')} • {g.layers?.length || 0} layers
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {onOpenInDesigner && (
                                <button
                                  type="button"
                                  onClick={() => onOpenInDesigner(g)}
                                  title="Edit graphic in Designer"
                                  className="p-1 rounded bg-[#141f38] hover:bg-indigo-600 text-slate-300 hover:text-white transition cursor-pointer"
                                >
                                  <Edit3 className="w-3 h-3" />
                                </button>
                              )}
                              {onAddGraphicToRundown && (
                                <button
                                  type="button"
                                  onClick={() => onAddGraphicToRundown(g, undefined, false)}
                                  title="Queue graphic to Rundown"
                                  className="p-1 rounded bg-[#141f38] hover:bg-emerald-600 text-slate-300 hover:text-white transition cursor-pointer"
                                >
                                  <Play className="w-3 h-3 fill-current" />
                                </button>
                              )}
                              {onDeletePreset && (
                                <button
                                  type="button"
                                  onClick={() => onDeletePreset(g.id)}
                                  title="Delete graphic from program and templates"
                                  className="p-1 rounded bg-[#141f38] hover:bg-rose-600 text-slate-400 hover:text-white transition cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-3 border-t border-[#1e293b] text-xs">
                      <span className="text-slate-400 font-medium">
                        <strong className="text-white font-bold">{progGraphics.length}</strong> saved graphics in program
                      </span>

                      <div className="flex items-center gap-2">
                        {progGraphics.length > 0 && onOpenInDesigner && (
                          <button
                            onClick={() => onOpenInDesigner(progGraphics[0])}
                            className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#162343] hover:bg-[#1f315c] text-indigo-300 text-xs font-semibold cursor-pointer border border-indigo-900/60 transition"
                            title="Open this program's graphic in Graphic Designer"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>Designer</span>
                          </button>
                        )}

                        {progGraphics.length > 0 && onAddGraphicToRundown && (
                          <button
                            onClick={() => {
                              onAddGraphicToRundown(progGraphics[0], undefined, false);
                            }}
                            className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#162343] hover:bg-indigo-600 text-slate-200 hover:text-white text-xs font-semibold cursor-pointer border border-indigo-900/60 transition"
                            title="Queue primary graphic into live rundown"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            <span>Queue</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>

          {/* Create Program Modal */}
          {showNewProgramModal && (
            <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="w-full max-w-md bg-[#0f172a] border border-[#1e293b] rounded-2xl p-6 shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-[#1e293b] pb-3">
                  <div className="flex items-center gap-2">
                    <FolderPlus className="w-4 h-4 text-indigo-400" />
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                      Create Broadcast Program Profile
                    </h3>
                  </div>
                  <button
                    onClick={() => setShowNewProgramModal(false)}
                    className="text-slate-400 hover:text-white p-1 cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleCreateNewProgram} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                      Program Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Prime Time News Hour, Friday Night Sports Live"
                      value={newProgramName}
                      onChange={(e) => setNewProgramName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#131b2e] border border-[#1e293b] text-white text-xs focus:outline-hidden focus:border-indigo-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                        Category
                      </label>
                      <select
                        value={newProgramCategory}
                        onChange={(e) => setNewProgramCategory(e.target.value as any)}
                        className="w-full px-3 py-2 rounded-xl bg-[#131b2e] border border-[#1e293b] text-white text-xs focus:outline-hidden focus:border-indigo-500"
                      >
                        <option value="sports">Live Sports</option>
                        <option value="church">Church / Gospel</option>
                        <option value="news">News & Current Affairs</option>
                        <option value="special">Special Event</option>
                        <option value="entertainment">Entertainment</option>
                        <option value="business">Business</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                        Channel Routing
                      </label>
                      <select
                        value={newProgramChannel}
                        onChange={(e) => setNewProgramChannel(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl bg-[#131b2e] border border-[#1e293b] text-white text-xs focus:outline-hidden focus:border-indigo-500"
                      >
                        <option value={1}>Channel 1 (Primary)</option>
                        <option value={2}>Channel 2 (Secondary)</option>
                        <option value={3}>Channel 3 (Auxiliary)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                      Brand Theme Color
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={newProgramColor}
                        onChange={(e) => setNewProgramColor(e.target.value)}
                        className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                      />
                      <input
                        type="text"
                        value={newProgramColor}
                        onChange={(e) => setNewProgramColor(e.target.value)}
                        className="w-28 px-3 py-1.5 rounded-lg bg-[#131b2e] border border-[#1e293b] text-white font-mono text-xs"
                      />
                      <div className="flex items-center gap-1.5 ml-auto">
                        {['#6366f1', '#e11d48', '#059669', '#d97706', '#9333ea', '#0284c7'].map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setNewProgramColor(c)}
                            style={{ backgroundColor: c }}
                            className="w-5 h-5 rounded-full border border-white/20 cursor-pointer"
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                      Description
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Brief overview of the program, broadcast schedule, and studio notes..."
                      value={newProgramDesc}
                      onChange={(e) => setNewProgramDesc(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#131b2e] border border-[#1e293b] text-white text-xs focus:outline-hidden focus:border-indigo-500"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowNewProgramModal(false)}
                      className="px-4 py-2 rounded-xl bg-[#131b2e] hover:bg-[#1a253e] text-slate-300 text-xs font-semibold cursor-pointer border border-[#1e293b]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold uppercase tracking-wider cursor-pointer shadow-sm"
                    >
                      Save Program
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. TITLE BUMPER & INTRO */}
      {/* ========================================================= */}
      {activeSubTab === 'bumper' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight">
                Program Title Bumper & Show Intro
              </h3>
              <p className="text-xs text-slate-400">
                Fullscreen or headline strap introducing show name, edition, anchor and live broadcast status
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleTriggerBumper(false)}
                className="px-4 py-2 rounded-xl bg-[#131b2e] hover:bg-[#1a253e] text-slate-200 font-bold text-xs uppercase tracking-wider border border-[#1e293b] transition cursor-pointer"
              >
                Add to Rundown
              </button>
              <button
                onClick={() => handleTriggerBumper(true)}
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs uppercase tracking-wider transition shadow-sm cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Push Bumper to Air</span>
              </button>
            </div>
          </div>

          {/* Quick Presets */}
          <div className="p-3.5 rounded-2xl bg-[#0f172a] border border-[#1e293b] flex items-center justify-between gap-2 overflow-x-auto">
            <span className="text-xs font-bold text-slate-300 uppercase shrink-0">
              Quick Show Presets:
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => loadBumperPreset('news')}
                className="px-3 py-1.5 rounded-lg bg-indigo-950/60 border border-indigo-800/60 text-indigo-300 hover:bg-indigo-900/60 text-xs font-bold transition cursor-pointer"
              >
                Prime Time Bulletin
              </button>
              <button
                onClick={() => loadBumperPreset('sports')}
                className="px-3 py-1.5 rounded-lg bg-amber-950/60 border border-amber-800/60 text-amber-300 hover:bg-amber-900/60 text-xs font-bold transition cursor-pointer"
              >
                Sports Extra Arena
              </button>
              <button
                onClick={() => loadBumperPreset('morning')}
                className="px-3 py-1.5 rounded-lg bg-emerald-950/60 border border-emerald-800/60 text-emerald-300 hover:bg-emerald-900/60 text-xs font-bold transition cursor-pointer"
              >
                Daybreak Uganda
              </button>
              <button
                onClick={() => loadBumperPreset('faith')}
                className="px-3 py-1.5 rounded-lg bg-purple-950/60 border border-purple-800/60 text-purple-300 hover:bg-purple-900/60 text-xs font-bold transition cursor-pointer"
              >
                The Gospel Hour
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 p-6 rounded-2xl bg-[#0f172a] border border-[#1e293b] shadow-xs space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Program Title
                </label>
                <input
                  type="text"
                  value={bumperTitle}
                  onChange={(e) => setBumperTitle(e.target.value)}
                  className="w-full bg-[#131b2e] border border-[#1e293b] text-white font-black text-sm px-3.5 py-2 rounded-xl focus:border-amber-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Subtitle / Edition Details
                </label>
                <input
                  type="text"
                  value={bumperSubtitle}
                  onChange={(e) => setBumperSubtitle(e.target.value)}
                  className="w-full bg-[#131b2e] border border-[#1e293b] text-white text-xs px-3.5 py-2 rounded-xl focus:border-amber-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Broadcast Tag Badge
                  </label>
                  <input
                    type="text"
                    value={bumperBadge}
                    onChange={(e) => setBumperBadge(e.target.value)}
                    className="w-full bg-[#131b2e] border border-[#1e293b] text-amber-300 font-mono text-xs px-3 py-2 rounded-xl focus:border-amber-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Anchor / Host Line
                  </label>
                  <input
                    type="text"
                    value={bumperAnchor}
                    onChange={(e) => setBumperAnchor(e.target.value)}
                    className="w-full bg-[#131b2e] border border-[#1e293b] text-white text-xs px-3 py-2 rounded-xl focus:border-amber-500 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>

            {/* Visual Preview */}
            <div className="lg:col-span-5 space-y-4">
              <div className="p-6 rounded-2xl bg-[#0f172a] border border-[#1e293b] shadow-xs space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                  Broadcast Visual Bumper Preview
                </span>

                <div className="p-5 rounded-xl bg-gradient-to-br from-[#0c1222] to-[#162343] border border-amber-500/40 shadow-inner space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-black text-[10px] tracking-wider uppercase">
                      {bumperBadge}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      LIVE BROADCAST FEED
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="font-black text-xl text-white tracking-tight leading-none">
                      {bumperTitle.toUpperCase()}
                    </div>
                    <div className="text-xs font-medium text-amber-200/90 leading-tight">
                      {bumperSubtitle.toUpperCase()}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-700/60 text-[11px] font-semibold text-slate-300">
                    {bumperAnchor}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. BROADCAST SCHEDULE BOARD */}
      {/* ========================================================= */}
      {activeSubTab === 'schedule' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight">
                Daily Broadcast Schedule Board
              </h3>
              <p className="text-xs text-slate-400">
                Full-screen or 3-slot lineup board advertising upcoming programs, timeslots and live anchors
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleTriggerSchedule(false)}
                className="px-4 py-2 rounded-xl bg-[#131b2e] hover:bg-[#1a253e] text-slate-200 font-bold text-xs uppercase tracking-wider border border-[#1e293b] transition cursor-pointer"
              >
                Add to Rundown
              </button>
              <button
                onClick={() => handleTriggerSchedule(true)}
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider transition shadow-sm cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Push Schedule to Air</span>
              </button>
            </div>
          </div>

          {/* Quick Presets */}
          <div className="p-3.5 rounded-2xl bg-[#0f172a] border border-[#1e293b] flex items-center justify-between gap-2 overflow-x-auto">
            <span className="text-xs font-bold text-slate-300 uppercase shrink-0">
              Quick Schedule Lineups:
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => loadSchedulePreset('evening')}
                className="px-3 py-1.5 rounded-lg bg-indigo-950/60 border border-indigo-800/60 text-indigo-300 hover:bg-indigo-900/60 text-xs font-bold transition cursor-pointer"
              >
                Evening Prime Lineup
              </button>
              <button
                onClick={() => loadSchedulePreset('sports')}
                className="px-3 py-1.5 rounded-lg bg-emerald-950/60 border border-emerald-800/60 text-emerald-300 hover:bg-emerald-900/60 text-xs font-bold transition cursor-pointer"
              >
                Super Sports Weekend
              </button>
              <button
                onClick={() => loadSchedulePreset('sunday')}
                className="px-3 py-1.5 rounded-lg bg-purple-950/60 border border-purple-800/60 text-purple-300 hover:bg-purple-900/60 text-xs font-bold transition cursor-pointer"
              >
                Sunday Worship Lineup
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 p-6 rounded-2xl bg-[#0f172a] border border-[#1e293b] shadow-xs space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Board Main Title
                  </label>
                  <input
                    type="text"
                    value={schedTitle}
                    onChange={(e) => setSchedTitle(e.target.value)}
                    className="w-full bg-[#131b2e] border border-[#1e293b] text-white font-bold text-xs px-3 py-2 rounded-xl focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Network Channel Badge
                  </label>
                  <input
                    type="text"
                    value={schedChannel}
                    onChange={(e) => setSchedChannel(e.target.value)}
                    className="w-full bg-[#131b2e] border border-[#1e293b] text-emerald-300 font-mono text-xs px-3 py-2 rounded-xl focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Slots */}
              {[
                {
                  num: '1',
                  time: schedSlot1Time,
                  setTime: setSchedSlot1Time,
                  name: schedSlot1Name,
                  setName: setSchedSlot1Name,
                  desc: schedSlot1Desc,
                  setDesc: setSchedSlot1Desc,
                },
                {
                  num: '2',
                  time: schedSlot2Time,
                  setTime: setSchedSlot2Time,
                  name: schedSlot2Name,
                  setName: setSchedSlot2Name,
                  desc: schedSlot2Desc,
                  setDesc: setSchedSlot2Desc,
                },
                {
                  num: '3',
                  time: schedSlot3Time,
                  setTime: setSchedSlot3Time,
                  name: schedSlot3Name,
                  setName: setSchedSlot3Name,
                  desc: schedSlot3Desc,
                  setDesc: setSchedSlot3Desc,
                },
              ].map((slot) => (
                <div key={slot.num} className="p-3 rounded-xl bg-[#131b2e] border border-[#1e293b] space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                    <span>Program Slot #{slot.num}</span>
                    <input
                      type="text"
                      value={slot.time}
                      onChange={(e) => slot.setTime(e.target.value)}
                      className="w-24 bg-[#0b101c] border border-slate-700 text-amber-300 font-mono text-center py-1 rounded-lg text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    value={slot.name}
                    onChange={(e) => slot.setName(e.target.value)}
                    placeholder="Show Title"
                    className="w-full bg-[#0b101c] border border-slate-700 text-white font-bold text-xs px-3 py-1.5 rounded-lg"
                  />
                  <input
                    type="text"
                    value={slot.desc}
                    onChange={(e) => slot.setDesc(e.target.value)}
                    placeholder="Host / Description notes"
                    className="w-full bg-[#0b101c] border border-slate-700 text-slate-300 text-xs px-3 py-1 rounded-lg"
                  />
                </div>
              ))}
            </div>

            {/* Visual Preview */}
            <div className="lg:col-span-5 space-y-4">
              <div className="p-6 rounded-2xl bg-[#0f172a] border border-[#1e293b] shadow-xs space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                  Broadcast Visual Schedule Preview
                </span>

                <div className="p-4 rounded-xl bg-[#090d16] border border-emerald-500/40 shadow-inner space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 text-xs">
                    <span className="font-bold text-emerald-400">{schedTitle.toUpperCase()}</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 font-mono text-[10px] border border-emerald-800">
                      {schedChannel}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {[
                      { time: schedSlot1Time, name: schedSlot1Name, desc: schedSlot1Desc },
                      { time: schedSlot2Time, name: schedSlot2Name, desc: schedSlot2Desc },
                      { time: schedSlot3Time, name: schedSlot3Name, desc: schedSlot3Desc },
                    ].map((s, idx) => (
                      <div key={idx} className="p-2.5 rounded-lg bg-[#111726] border border-slate-800 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <div className="font-bold text-white text-[11px] truncate">
                            {s.name.toUpperCase()}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {s.desc}
                          </div>
                        </div>
                        <div className="font-mono font-bold text-amber-400 bg-slate-900 px-2 py-1 rounded border border-slate-800 shrink-0 text-[11px]">
                          {s.time}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 4. DUAL INTERVIEW SPLIT STRAP */}
      {/* ========================================================= */}
      {activeSubTab === 'interview' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight">
                Dual Interview Split Lower-Third Strap
              </h3>
              <p className="text-xs text-slate-400">
                Broadcast two-way lower third identifying both studio anchor and remote guest or analyst
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleTriggerInterview(false)}
                className="px-4 py-2 rounded-xl bg-[#131b2e] hover:bg-[#1a253e] text-slate-200 font-bold text-xs uppercase tracking-wider border border-[#1e293b] transition cursor-pointer"
              >
                Add to Rundown
              </button>
              <button
                onClick={() => handleTriggerInterview(true)}
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs uppercase tracking-wider transition shadow-sm cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Push Interview to Air</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 p-6 rounded-2xl bg-[#0f172a] border border-[#1e293b] shadow-xs space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Interview Category Badge
                </label>
                <input
                  type="text"
                  value={interviewTopicTag}
                  onChange={(e) => setInterviewTopicTag(e.target.value)}
                  className="w-full bg-[#131b2e] border border-[#1e293b] text-cyan-300 font-mono text-xs px-3.5 py-2 rounded-xl focus:border-cyan-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-cyan-950/30 border border-cyan-800/50 space-y-2">
                  <span className="text-xs font-bold text-cyan-400 uppercase">Studio Host</span>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Host Name</label>
                    <input
                      type="text"
                      value={interviewHost}
                      onChange={(e) => setInterviewHost(e.target.value)}
                      className="w-full bg-[#0b101c] border border-[#1e293b] text-white font-bold text-xs px-3 py-1.5 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Role / Title</label>
                    <input
                      type="text"
                      value={interviewHostRole}
                      onChange={(e) => setInterviewHostRole(e.target.value)}
                      className="w-full bg-[#0b101c] border border-[#1e293b] text-slate-300 text-xs px-3 py-1.5 rounded-lg"
                    />
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-sky-950/30 border border-sky-800/50 space-y-2">
                  <span className="text-xs font-bold text-sky-400 uppercase">Guest / Interviewee</span>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Guest Name</label>
                    <input
                      type="text"
                      value={interviewGuest}
                      onChange={(e) => setInterviewGuest(e.target.value)}
                      className="w-full bg-[#0b101c] border border-[#1e293b] text-white font-bold text-xs px-3 py-1.5 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Role / Designation</label>
                    <input
                      type="text"
                      value={interviewGuestRole}
                      onChange={(e) => setInterviewGuestRole(e.target.value)}
                      className="w-full bg-[#0b101c] border border-[#1e293b] text-slate-300 text-xs px-3 py-1.5 rounded-lg"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Visual Preview */}
            <div className="lg:col-span-5 space-y-4">
              <div className="p-6 rounded-2xl bg-[#0f172a] border border-[#1e293b] shadow-xs space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                  Broadcast Visual Strap Preview
                </span>

                <div className="p-4 rounded-xl bg-[#090d16] border border-cyan-500/40 shadow-inner space-y-2">
                  <div className="text-[10px] font-mono font-bold text-cyan-400 border-b border-slate-800 pb-1">
                    {interviewTopicTag}
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div className="p-2 rounded bg-[#111726] border border-slate-800">
                      <span className="text-[9px] font-bold text-slate-500 uppercase block">HOST</span>
                      <span className="font-extrabold text-white text-xs block truncate">{interviewHost.toUpperCase()}</span>
                      <span className="text-[10px] text-slate-400 block truncate">{interviewHostRole}</span>
                    </div>

                    <div className="p-2 rounded bg-[#111726] border border-slate-800">
                      <span className="text-[9px] font-bold text-cyan-400 uppercase block">GUEST</span>
                      <span className="font-extrabold text-white text-xs block truncate">{interviewGuest.toUpperCase()}</span>
                      <span className="text-[10px] text-slate-400 block truncate">{interviewGuestRole}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 5. SEGMENT TOPIC & HASHTAG STRAP */}
      {/* ========================================================= */}
      {activeSubTab === 'topic' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight">
                Segment Topic & Hashtag Discussion Strap
              </h3>
              <p className="text-xs text-slate-400">
                Permanent or recurrent broadcast banner highlighting current conversation topic and social hashtags
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleTriggerTopic(false)}
                className="px-4 py-2 rounded-xl bg-[#131b2e] hover:bg-[#1a253e] text-slate-200 font-bold text-xs uppercase tracking-wider border border-[#1e293b] transition cursor-pointer"
              >
                Add to Rundown
              </button>
              <button
                onClick={() => handleTriggerTopic(true)}
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs uppercase tracking-wider transition shadow-sm cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Push Topic to Air</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 p-6 rounded-2xl bg-[#0f172a] border border-[#1e293b] shadow-xs space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Segment Category Tag
                </label>
                <input
                  type="text"
                  value={topicCategory}
                  onChange={(e) => setTopicCategory(e.target.value)}
                  className="w-full bg-[#131b2e] border border-[#1e293b] text-purple-300 font-bold text-xs px-3.5 py-2 rounded-xl focus:border-purple-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Topic Headline
                </label>
                <input
                  type="text"
                  value={topicHeadline}
                  onChange={(e) => setTopicHeadline(e.target.value)}
                  className="w-full bg-[#131b2e] border border-[#1e293b] text-white font-black text-sm px-3.5 py-2 rounded-xl focus:border-purple-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Show Social Hashtags
                </label>
                <input
                  type="text"
                  value={topicHashtag}
                  onChange={(e) => setTopicHashtag(e.target.value)}
                  className="w-full bg-[#131b2e] border border-[#1e293b] text-amber-300 font-mono text-xs px-3.5 py-2 rounded-xl focus:border-purple-500 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Visual Preview */}
            <div className="lg:col-span-5 space-y-4">
              <div className="p-6 rounded-2xl bg-[#0f172a] border border-[#1e293b] shadow-xs space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                  Broadcast Visual Strap Preview
                </span>

                <div className="p-4 rounded-xl bg-[#090d16] border border-purple-500/40 shadow-inner space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-purple-600 text-white font-black text-[10px] uppercase">
                      {topicCategory}
                    </span>
                    <span className="text-[10px] font-mono text-amber-400">
                      {topicHashtag}
                    </span>
                  </div>

                  <div className="font-black text-sm text-white tracking-tight leading-snug">
                    {topicHeadline.toUpperCase()}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
