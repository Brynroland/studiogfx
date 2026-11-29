import React, { useState } from 'react';
import { 
  BookOpen, 
  User, 
  Heart, 
  Music, 
  Play, 
  ChevronRight, 
  Sparkles, 
  Check, 
  QrCode, 
  ArrowRight,
  Layers,
  ChevronLeft,
  Search,
  Copy
} from 'lucide-react';
import { GraphicItem } from '../../types';
import { BibleModule } from './BibleModule';

interface ChurchConsoleProps {
  onAddGraphicToRundown?: (graphic: GraphicItem, overrideData?: Record<string, string>, takeNow?: boolean) => void;
  presets: GraphicItem[];
  subTab?: 'scripture' | 'preacher' | 'giving' | 'lyrics';
  onSubTabChange?: (tab: 'scripture' | 'preacher' | 'giving' | 'lyrics') => void;
}

export const ChurchConsole: React.FC<ChurchConsoleProps> = ({
  onAddGraphicToRundown,
  presets,
  subTab: controlledSubTab,
  onSubTabChange,
}) => {
  const [internalSubTab, setInternalSubTab] = useState<'scripture' | 'preacher' | 'giving' | 'lyrics'>('scripture');
  const activeSubTab = controlledSubTab || internalSubTab;

  const setSubTab = (tab: 'scripture' | 'preacher' | 'giving' | 'lyrics') => {
    setInternalSubTab(tab);
    onSubTabChange?.(tab);
  };

  // ==========================================
  // PREACHER & SERMON STRAP STATE
  // ==========================================
  const [preacherName, setPreacherName] = useState('PASTOR DAVID OPOKA');
  const [preacherTitle, setPreacherTitle] = useState('Senior Pastor & Lead Minister');
  const [sermonTopic, setSermonTopic] = useState('THE MYSTERY OF UNWAVERING FAITH');
  const [ministryName, setMinistryName] = useState('WORSHIP HARVEST MINISTRIES');
  const [scriptureRef, setScriptureRef] = useState('Scripture: Romans 8:28-31');

  const handleTriggerPreacherStrap = (takeNow: boolean) => {
    const preset = presets.find((p) => p.id === 'preset_church_sermon_title') || presets.find((p) => p.id === 'preset_preacher_strap') || presets.find((p) => p.category === 'lower_third');
    if (!preset || !onAddGraphicToRundown) return;

    const dataBindings = {
      speakerName: preacherName.toUpperCase(),
      speakerTitle: preacherTitle.toUpperCase(),
      sermonTitle: `SERMON: ${sermonTopic.toUpperCase()}`,
      seriesTheme: `${ministryName.toUpperCase()} • ${scriptureRef}`,
      preacherName: preacherName.toUpperCase(),
      preacherTitle: preacherTitle,
      sermonTopic: sermonTopic.toUpperCase(),
      ministryName: ministryName.toUpperCase(),
      scriptureRef: scriptureRef,
    };

    const graphic: GraphicItem = {
      ...preset,
      id: `preacher_${Date.now()}`,
      name: `Preacher: ${preacherName} - ${sermonTopic}`,
      dataBindings,
    };

    onAddGraphicToRundown(graphic, dataBindings, takeNow);
  };

  const loadPreacherPreset = (type: 'harvest' | 'watoto' | 'miracle' | 'allsaints') => {
    if (type === 'harvest') {
      setPreacherName('APOSTLE MOSES MUKISA');
      setPreacherTitle('Team Leader & Apostle');
      setSermonTopic('STRAIGHT OUTTA DEBT: STEWARDSHIP & KINGDOM WEALTH');
      setMinistryName('WORSHIP HARVEST MINISTRIES');
      setScriptureRef('Scripture: Proverbs 22:7, Deuteronomy 8:18');
    } else if (type === 'watoto') {
      setPreacherName('PASTOR GARY SKINNER');
      setPreacherTitle('Founder & Senior Pastor');
      setSermonTopic('LIVING WITH ETERNAL PURPOSE');
      setMinistryName('WATOTO CHURCH KAMPALA');
      setScriptureRef('Scripture: Matthew 28:18-20');
    } else if (type === 'miracle') {
      setPreacherName('PASTOR ROBERT KAYANJA');
      setPreacherTitle('Senior Pastor');
      setSermonTopic('THE 77 DAYS OF GLORY: SUPERNATURAL BREAKTHROUGH');
      setMinistryName('MIRACLE CENTRE CATHEDRAL');
      setScriptureRef('Scripture: Isaiah 43:18-19');
    } else if (type === 'allsaints') {
      setPreacherName('THE VERY REV. CANON DR. REBECCA NYEGENYE');
      setPreacherTitle('Provost, All Saints Cathedral');
      setSermonTopic('WALKING IN INTEGRITY BEFORE GOD');
      setMinistryName('ALL SAINTS CATHEDRAL KAMPALA');
      setScriptureRef('Scripture: Psalm 15:1-5');
    }
  };

  // ==========================================
  // TITHES & GIVING STATE
  // ==========================================
  const [givingTitle, setGivingTitle] = useState('WAYS TO GIVE • TITHES & OFFERINGS');
  const [bankDetails, setBankDetails] = useState('Stanbic Bank | Acc: 9030012345678 | Worship Harvest');
  const [mobileMoneyDetails, setMobileMoneyDetails] = useState('MTN MoMoPay: *165*4*4# (Code: 123456) | Airtel Pay: 987654');
  const [givingScripture, setGivingScripture] = useState('"Give, and it will be given to you: good measure, running over." — Luke 6:38');
  const [givingQrPayload, setGivingQrPayload] = useState('https://give.worshipharvest.org');

  const handleTriggerGivingGraphic = (takeNow: boolean) => {
    const preset = presets.find((p) => p.id === 'preset_church_giving_tithe') || presets.find((p) => p.id === 'preset_giving_info') || presets.find((p) => p.category === 'lower_third' || p.category === 'fullscreen');
    if (!preset || !onAddGraphicToRundown) return;

    const dataBindings = {
      givingHeader: givingTitle.toUpperCase(),
      bankDetails: bankDetails.toUpperCase(),
      momoDetails: mobileMoneyDetails.toUpperCase(),
      scriptureQuote: givingScripture,
      qrPayload: givingQrPayload,
      title: givingTitle.toUpperCase(),
      mobileMoney: mobileMoneyDetails,
      scripture: givingScripture,
    };

    const graphic: GraphicItem = {
      ...preset,
      id: `giving_${Date.now()}`,
      name: `Giving: ${givingTitle}`,
      dataBindings,
    };

    onAddGraphicToRundown(graphic, dataBindings, takeNow);
  };

  const loadGivingPreset = (type: 'harvest' | 'watoto' | 'miracle' | 'generosity') => {
    if (type === 'harvest') {
      setGivingTitle('WORSHIP HARVEST • TITHES, OFFERING & MISSION');
      setBankDetails('Stanbic Bank Acc: 9030005829104 (Branch: Forest Mall)');
      setMobileMoneyDetails('MTN Merchant Code: 112233 | Airtel Merchant: 445566 (*165*3#)');
      setGivingScripture('"Honour the Lord with your wealth and with the firstfruits of all your produce." — Proverbs 3:9');
      setGivingQrPayload('https://give.worshipharvest.org');
    } else if (type === 'watoto') {
      setGivingTitle('WATOTO CHURCH • GIVING TO GOD');
      setBankDetails('Standard Chartered Bank | Acc: 0102801234500 (Watoto Church)');
      setMobileMoneyDetails('MTN MoMoPay Code: *165*4*4# Dial 050011 | Airtel Money: 110022');
      setGivingScripture('"Each of you should give what you have decided in your heart to give." — 2 Corinthians 9:7');
      setGivingQrPayload('https://watotochurch.com/give');
    } else if (type === 'miracle') {
      setGivingTitle('MIRACLE CENTRE CATHEDRAL • CHANNEL 44 SEED');
      setBankDetails('Absa Bank Uganda | Acc: 0341123456 (Miracle Centre)');
      setMobileMoneyDetails('Send to MTN: 0772-123456 / Airtel: 0752-123456');
      setGivingScripture('"Bring the whole tithe into the storehouse, that there may be food in my house." — Malachi 3:10');
      setGivingQrPayload('https://robertkayanjaministries.org/give');
    } else if (type === 'generosity') {
      setGivingTitle('BUILDING THE LORD\'S HOUSE • SPECIAL PLEDGE');
      setBankDetails('Centenary Bank | Acc: 3100098765 (Cathedral Building Fund)');
      setMobileMoneyDetails('Dial *165*4*4# Enter Code: 998877');
      setGivingScripture('"God loves a cheerful giver." — 2 Corinthians 9:7');
      setGivingQrPayload('https://giving.church/pledge');
    }
  };

  // ==========================================
  // WORSHIP LYRICS & HYMNS STATE
  // ==========================================
  const WORSHIP_SONGBOOK = [
    {
      title: 'GOODNESS OF GOD',
      author: 'Bethel Music / Jenn Johnson',
      hymnNo: '#102',
      sections: [
        {
          name: 'Verse 1',
          line1: 'I love You, Lord, for Your mercy never fails me',
          line2: 'All my days, I\'ve been held in Your hands'
        },
        {
          name: 'Verse 1 (Pt 2)',
          line1: 'From the moment that I wake up until I lay my head',
          line2: 'Oh, I will sing of the goodness of God'
        },
        {
          name: 'Chorus',
          line1: '\'Cause all my life You have been faithful',
          line2: 'And all my life You have been so, so good'
        },
        {
          name: 'Chorus (Pt 2)',
          line1: 'With every breath that I am able',
          line2: 'Oh, I will sing of the goodness of God'
        },
        {
          name: 'Bridge',
          line1: 'Your goodness is running after, it\'s running after me',
          line2: 'With my life laid down, I\'m surrendered now, I give You everything'
        }
      ]
    },
    {
      title: 'WAY MAKER',
      author: 'Sinach',
      hymnNo: '#105',
      sections: [
        {
          name: 'Verse 1',
          line1: 'You are here, moving in our midst, I worship You, I worship You',
          line2: 'You are here, working in this place, I worship You, I worship You'
        },
        {
          name: 'Chorus',
          line1: 'Way Maker, Miracle Worker, Promise Keeper',
          line2: 'Light in the darkness, my God, that is who You are'
        },
        {
          name: 'Bridge',
          line1: 'Even when I don\'t see it, You\'re working',
          line2: 'Even when I don\'t feel it, You\'re working, You never stop working'
        }
      ]
    },
    {
      title: 'HOW GREAT THOU ART',
      author: 'Stuart K. Hine',
      hymnNo: '#42',
      sections: [
        {
          name: 'Verse 1',
          line1: 'O Lord my God, when I in awesome wonder',
          line2: 'Consider all the worlds Thy hands have made'
        },
        {
          name: 'Verse 1 (Pt 2)',
          line1: 'I see the stars, I hear the rolling thunder',
          line2: 'Thy power throughout the universe displayed'
        },
        {
          name: 'Chorus',
          line1: 'Then sings my soul, my Saviour God, to Thee',
          line2: 'How great Thou art! How great Thou art!'
        }
      ]
    },
    {
      title: '10,000 REASONS (BLESS THE LORD)',
      author: 'Matt Redman',
      hymnNo: '#108',
      sections: [
        {
          name: 'Chorus',
          line1: 'Bless the Lord, O my soul, O my soul, worship His holy name',
          line2: 'Sing like never before, O my soul, I\'ll worship Your holy name'
        },
        {
          name: 'Verse 1',
          line1: 'The sun comes up, it\'s a new day dawning',
          line2: 'It\'s time to sing Your song again'
        }
      ]
    },
    {
      title: 'AMAZING GRACE (MY CHAINS ARE GONE)',
      author: 'John Newton / Chris Tomlin',
      hymnNo: '#01',
      sections: [
        {
          name: 'Verse 1',
          line1: 'Amazing grace! How sweet the sound that saved a wretch like me',
          line2: 'I once was lost, but now am found; was blind, but now I see'
        },
        {
          name: 'Chorus',
          line1: 'My chains are gone, I\'ve been set free',
          line2: 'My God, my Savior has ransomed me'
        }
      ]
    },
    {
      title: 'GREAT IS THY FAITHFULNESS',
      author: 'Thomas Chisholm',
      hymnNo: '#77',
      sections: [
        {
          name: 'Verse 1',
          line1: 'Great is Thy faithfulness, O God my Father',
          line2: 'There is no shadow of turning with Thee'
        },
        {
          name: 'Chorus',
          line1: 'Great is Thy faithfulness! Great is Thy faithfulness!',
          line2: 'Morning by morning new mercies I see'
        }
      ]
    }
  ];

  const [selectedSongIndex, setSelectedSongIndex] = useState(0);
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  const [lyricsSongTitle, setLyricsSongTitle] = useState(WORSHIP_SONGBOOK[0].title);
  const [lyricsHymnNo, setLyricsHymnNo] = useState(WORSHIP_SONGBOOK[0].hymnNo);
  const [lyricsLine1, setLyricsLine1] = useState(WORSHIP_SONGBOOK[0].sections[0].line1);
  const [lyricsLine2, setLyricsLine2] = useState(WORSHIP_SONGBOOK[0].sections[0].line2);

  const handleSelectSong = (index: number) => {
    setSelectedSongIndex(index);
    setCurrentSectionIndex(0);
    const song = WORSHIP_SONGBOOK[index];
    setLyricsSongTitle(song.title);
    setLyricsHymnNo(song.hymnNo);
    setLyricsLine1(song.sections[0].line1);
    setLyricsLine2(song.sections[0].line2);
  };

  const handleSelectSection = (sectionIndex: number) => {
    setCurrentSectionIndex(sectionIndex);
    const section = WORSHIP_SONGBOOK[selectedSongIndex].sections[sectionIndex];
    setLyricsLine1(section.line1);
    setLyricsLine2(section.line2);
  };

  const handleNextSection = (takeNow: boolean = false) => {
    const currentSong = WORSHIP_SONGBOOK[selectedSongIndex];
    if (currentSectionIndex < currentSong.sections.length - 1) {
      const nextIdx = currentSectionIndex + 1;
      setCurrentSectionIndex(nextIdx);
      const nextSec = currentSong.sections[nextIdx];
      setLyricsLine1(nextSec.line1);
      setLyricsLine2(nextSec.line2);

      if (takeNow) {
        triggerLyricsGraphic(nextSec.line1, nextSec.line2, true);
      }
    }
  };

  const handlePrevSection = (takeNow: boolean = false) => {
    const currentSong = WORSHIP_SONGBOOK[selectedSongIndex];
    if (currentSectionIndex > 0) {
      const prevIdx = currentSectionIndex - 1;
      setCurrentSectionIndex(prevIdx);
      const prevSec = currentSong.sections[prevIdx];
      setLyricsLine1(prevSec.line1);
      setLyricsLine2(prevSec.line2);

      if (takeNow) {
        triggerLyricsGraphic(prevSec.line1, prevSec.line2, true);
      }
    }
  };

  const triggerLyricsGraphic = (l1: string, l2: string, takeNow: boolean) => {
    const preset = presets.find((p) => p.id === 'preset_church_worship_lyrics') || presets.find((p) => p.id === 'preset_worship_lyrics') || presets.find((p) => p.category === 'lower_third');
    if (!preset || !onAddGraphicToRundown) return;

    const dataBindings = {
      songTitle: `${lyricsSongTitle} • ${lyricsHymnNo}`,
      hymnNumber: lyricsHymnNo,
      lyricsLine1: l1,
      lyricsLine2: l2,
    };

    const graphic: GraphicItem = {
      ...preset,
      id: `lyrics_${Date.now()}`,
      name: `Lyrics: ${lyricsSongTitle} - ${WORSHIP_SONGBOOK[selectedSongIndex].sections[currentSectionIndex]?.name || 'Verse'}`,
      dataBindings,
    };

    onAddGraphicToRundown(graphic, dataBindings, takeNow);
  };

  return (
    <div className="w-full space-y-6">
      {/* Church Sub-Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0b1120] border border-[#1e293b] rounded-2xl p-2.5 shadow-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <button
            onClick={() => setSubTab('scripture')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
              activeSubTab === 'scripture'
                ? 'bg-purple-500/20 text-purple-300 border border-purple-500/50 shadow-xs'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40 border border-transparent'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-purple-400" />
            <span>66-Book Scripture</span>
          </button>

          <button
            onClick={() => setSubTab('preacher')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
              activeSubTab === 'preacher'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50 shadow-xs'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40 border border-transparent'
            }`}
          >
            <User className="w-3.5 h-3.5 text-amber-400" />
            <span>Preacher & Sermon Strap</span>
          </button>

          <button
            onClick={() => setSubTab('giving')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
              activeSubTab === 'giving'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 shadow-xs'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40 border border-transparent'
            }`}
          >
            <Heart className="w-3.5 h-3.5 text-emerald-400" />
            <span>Tithes & Giving</span>
          </button>

          <button
            onClick={() => setSubTab('lyrics')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
              activeSubTab === 'lyrics'
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/50 shadow-xs'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40 border border-transparent'
            }`}
          >
            <Music className="w-3.5 h-3.5 text-rose-400" />
            <span>Worship Song Lyrics</span>
            <span className="text-[9px] px-1.5 py-0.2 rounded bg-rose-950/80 text-rose-300 font-mono">
              6 Songs
            </span>
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 1. SCRIPTURE & BIBLE MODULE */}
      {/* ========================================================= */}
      {activeSubTab === 'scripture' && (
        <BibleModule
          onAddGraphicToRundown={onAddGraphicToRundown}
          presets={presets}
        />
      )}

      {/* ========================================================= */}
      {/* 2. PREACHER & SERMON STRAP */}
      {/* ========================================================= */}
      {activeSubTab === 'preacher' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight">
                Preacher & Sermon Lower-Third Strap
              </h3>
              <p className="text-xs text-slate-400">
                Broadcast lower-third strap displaying minister identity, ecclesiastical title, sermon topic and scripture anchor
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleTriggerPreacherStrap(false)}
                className="px-4 py-2 rounded-xl bg-[#131b2e] hover:bg-[#1a253e] text-slate-200 font-bold text-xs uppercase tracking-wider border border-[#1e293b] transition cursor-pointer"
              >
                Add to Rundown
              </button>
              <button
                onClick={() => handleTriggerPreacherStrap(true)}
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs uppercase tracking-wider transition shadow-sm cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Push Strap to Air</span>
              </button>
            </div>
          </div>

          {/* Quick Presets */}
          <div className="p-3.5 rounded-2xl bg-[#0f172a] border border-[#1e293b] flex items-center justify-between gap-2 overflow-x-auto">
            <span className="text-xs font-bold text-slate-300 uppercase shrink-0">
              Quick Ministry Presets:
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => loadPreacherPreset('harvest')}
                className="px-3 py-1.5 rounded-lg bg-purple-950/60 border border-purple-800/60 text-purple-300 hover:bg-purple-900/60 text-xs font-bold transition cursor-pointer"
              >
                Worship Harvest (Ap. Moses Mukisa)
              </button>
              <button
                onClick={() => loadPreacherPreset('watoto')}
                className="px-3 py-1.5 rounded-lg bg-amber-950/60 border border-amber-800/60 text-amber-300 hover:bg-amber-900/60 text-xs font-bold transition cursor-pointer"
              >
                Watoto Church (Pr. Gary Skinner)
              </button>
              <button
                onClick={() => loadPreacherPreset('miracle')}
                className="px-3 py-1.5 rounded-lg bg-rose-950/60 border border-rose-800/60 text-rose-300 hover:bg-rose-900/60 text-xs font-bold transition cursor-pointer"
              >
                Miracle Centre (Pr. Robert Kayanja)
              </button>
              <button
                onClick={() => loadPreacherPreset('allsaints')}
                className="px-3 py-1.5 rounded-lg bg-sky-950/60 border border-sky-800/60 text-sky-300 hover:bg-sky-900/60 text-xs font-bold transition cursor-pointer"
              >
                All Saints (Canon Rebecca Nyegenye)
              </button>
            </div>
          </div>

          {/* Form & Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 p-6 rounded-2xl bg-[#0f172a] border border-[#1e293b] shadow-xs space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Preacher / Minister Name
                </label>
                <input
                  type="text"
                  value={preacherName}
                  onChange={(e) => setPreacherName(e.target.value)}
                  className="w-full bg-[#131b2e] border border-[#1e293b] text-white font-bold text-sm px-3.5 py-2 rounded-xl focus:border-amber-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Office / Ecclesiastical Title
                </label>
                <input
                  type="text"
                  value={preacherTitle}
                  onChange={(e) => setPreacherTitle(e.target.value)}
                  className="w-full bg-[#131b2e] border border-[#1e293b] text-white text-xs px-3.5 py-2 rounded-xl focus:border-amber-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Sermon Topic / Message Title
                </label>
                <input
                  type="text"
                  value={sermonTopic}
                  onChange={(e) => setSermonTopic(e.target.value)}
                  className="w-full bg-[#131b2e] border border-[#1e293b] text-amber-300 font-bold text-sm px-3.5 py-2 rounded-xl focus:border-amber-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Church / Ministry Name
                  </label>
                  <input
                    type="text"
                    value={ministryName}
                    onChange={(e) => setMinistryName(e.target.value)}
                    className="w-full bg-[#131b2e] border border-[#1e293b] text-white text-xs px-3 py-2 rounded-xl focus:border-amber-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Scripture Foundation Anchor
                  </label>
                  <input
                    type="text"
                    value={scriptureRef}
                    onChange={(e) => setScriptureRef(e.target.value)}
                    className="w-full bg-[#131b2e] border border-[#1e293b] text-white text-xs px-3 py-2 rounded-xl focus:border-amber-500 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>

            {/* Broadcast Visual Preview */}
            <div className="lg:col-span-5 space-y-4">
              <div className="p-6 rounded-2xl bg-[#0f172a] border border-[#1e293b] shadow-xs space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                  Broadcast Visual Strap Preview
                </span>

                <div className="p-4 rounded-xl bg-[#090d16] border border-amber-500/40 shadow-inner space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-black text-[10px] uppercase">
                      SERMON
                    </span>
                    <span className="text-[10px] font-bold text-amber-300/90 uppercase tracking-wider">
                      {ministryName}
                    </span>
                  </div>

                  <div className="font-black text-base text-white tracking-wide">
                    {preacherName.toUpperCase()}
                  </div>

                  <div className="text-xs text-slate-300 font-medium">
                    {preacherTitle}
                  </div>

                  <div className="pt-2 border-t border-slate-800 flex flex-col gap-0.5">
                    <span className="text-[11px] font-bold text-amber-400 uppercase">
                      TOPIC: {sermonTopic}
                    </span>
                    <span className="text-[10px] text-slate-400 font-serif italic">
                      {scriptureRef}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. TITHES & GIVING */}
      {/* ========================================================= */}
      {activeSubTab === 'giving' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight">
                Tithes, Offerings & Generosity Giving Display
              </h3>
              <p className="text-xs text-slate-400">
                Broadcast lower-third or side banner displaying Bank Accounts, Mobile Money USSD, QR Code and Scripture blessing
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleTriggerGivingGraphic(false)}
                className="px-4 py-2 rounded-xl bg-[#131b2e] hover:bg-[#1a253e] text-slate-200 font-bold text-xs uppercase tracking-wider border border-[#1e293b] transition cursor-pointer"
              >
                Add to Rundown
              </button>
              <button
                onClick={() => handleTriggerGivingGraphic(true)}
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider transition shadow-sm cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Push Giving to Air</span>
              </button>
            </div>
          </div>

          {/* Quick Presets */}
          <div className="p-3.5 rounded-2xl bg-[#0f172a] border border-[#1e293b] flex items-center justify-between gap-2 overflow-x-auto">
            <span className="text-xs font-bold text-slate-300 uppercase shrink-0">
              Quick Accounts Preset:
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => loadGivingPreset('harvest')}
                className="px-3 py-1.5 rounded-lg bg-emerald-950/60 border border-emerald-800/60 text-emerald-300 hover:bg-emerald-900/60 text-xs font-bold transition cursor-pointer"
              >
                Worship Harvest (Stanbic & MoMoPay)
              </button>
              <button
                onClick={() => loadGivingPreset('watoto')}
                className="px-3 py-1.5 rounded-lg bg-sky-950/60 border border-sky-800/60 text-sky-300 hover:bg-sky-900/60 text-xs font-bold transition cursor-pointer"
              >
                Watoto Church (StanChart & MoMo)
              </button>
              <button
                onClick={() => loadGivingPreset('miracle')}
                className="px-3 py-1.5 rounded-lg bg-purple-950/60 border border-purple-800/60 text-purple-300 hover:bg-purple-900/60 text-xs font-bold transition cursor-pointer"
              >
                Miracle Centre (Absa & Channel 44)
              </button>
              <button
                onClick={() => loadGivingPreset('generosity')}
                className="px-3 py-1.5 rounded-lg bg-amber-950/60 border border-amber-800/60 text-amber-300 hover:bg-amber-900/60 text-xs font-bold transition cursor-pointer"
              >
                Building Fund Pledge
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 p-6 rounded-2xl bg-[#0f172a] border border-[#1e293b] shadow-xs space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Giving Header Title
                </label>
                <input
                  type="text"
                  value={givingTitle}
                  onChange={(e) => setGivingTitle(e.target.value)}
                  className="w-full bg-[#131b2e] border border-[#1e293b] text-white font-bold text-xs px-3.5 py-2 rounded-xl focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Bank Account Information
                </label>
                <input
                  type="text"
                  value={bankDetails}
                  onChange={(e) => setBankDetails(e.target.value)}
                  className="w-full bg-[#131b2e] border border-[#1e293b] text-white text-xs px-3.5 py-2 rounded-xl focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Mobile Money & USSD Codes
                </label>
                <input
                  type="text"
                  value={mobileMoneyDetails}
                  onChange={(e) => setMobileMoneyDetails(e.target.value)}
                  className="w-full bg-[#131b2e] border border-[#1e293b] text-emerald-300 font-mono text-xs px-3.5 py-2 rounded-xl focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Scripture Blessing Quote
                </label>
                <input
                  type="text"
                  value={givingScripture}
                  onChange={(e) => setGivingScripture(e.target.value)}
                  className="w-full bg-[#131b2e] border border-[#1e293b] text-slate-300 text-xs px-3.5 py-2 rounded-xl focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Online Giving URL / QR Payload
                </label>
                <input
                  type="text"
                  value={givingQrPayload}
                  onChange={(e) => setGivingQrPayload(e.target.value)}
                  className="w-full bg-[#131b2e] border border-[#1e293b] text-white font-mono text-xs px-3.5 py-2 rounded-xl focus:border-emerald-500 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Visual Preview */}
            <div className="lg:col-span-5 space-y-4">
              <div className="p-6 rounded-2xl bg-[#0f172a] border border-[#1e293b] shadow-xs space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                  Broadcast Visual Banner Preview
                </span>

                <div className="p-4 rounded-xl bg-[#090d16] border border-emerald-500/40 shadow-inner space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 text-xs">
                    <span className="font-bold text-emerald-400">{givingTitle}</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 text-[10px] font-mono border border-emerald-800">
                      GIVE LIVE
                    </span>
                  </div>

                  <div className="flex items-start gap-3">
                    {/* Visual QR simulation */}
                    <div className="p-2 bg-white rounded-lg shadow-sm shrink-0 flex flex-col items-center">
                      <QrCode className="w-16 h-16 text-slate-900" />
                      <span className="text-[8px] font-bold text-slate-900 uppercase mt-0.5">SCAN & GIVE</span>
                    </div>

                    <div className="min-w-0 space-y-1.5 text-xs">
                      <div>
                        <div className="text-[10px] font-bold text-slate-400 uppercase">BANK TRANSFER:</div>
                        <div className="text-white text-[11px] font-medium leading-tight">{bankDetails}</div>
                      </div>

                      <div>
                        <div className="text-[10px] font-bold text-slate-400 uppercase">MOBILE MONEY:</div>
                        <div className="text-emerald-300 font-mono text-[11px] font-bold leading-tight">{mobileMoneyDetails}</div>
                      </div>
                    </div>
                  </div>

                  <div className="text-[10px] text-slate-400 font-serif italic pt-1 border-t border-slate-800">
                    {givingScripture}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 4. WORSHIP SONG LYRICS & HYMNS */}
      {/* ========================================================= */}
      {activeSubTab === 'lyrics' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight">
                Worship Song Lyrics & Hymns Lower-Third
              </h3>
              <p className="text-xs text-slate-400">
                Praise & worship broadcast strap with interactive verse navigator, fast section transitions and built-in songbook
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => triggerLyricsGraphic(lyricsLine1, lyricsLine2, false)}
                className="px-4 py-2 rounded-xl bg-[#131b2e] hover:bg-[#1a253e] text-slate-200 font-bold text-xs uppercase tracking-wider border border-[#1e293b] transition cursor-pointer"
              >
                Add to Rundown
              </button>
              <button
                onClick={() => triggerLyricsGraphic(lyricsLine1, lyricsLine2, true)}
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase tracking-wider transition shadow-sm cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Push Lyrics to Air</span>
              </button>
            </div>
          </div>

          {/* Built-in Songbook Library */}
          <div className="p-4 rounded-2xl bg-[#0f172a] border border-[#1e293b] space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-300 uppercase">
              <span>Worship Songbook Library ({WORSHIP_SONGBOOK.length} Songs)</span>
              <span className="text-[10px] text-slate-400 font-normal">Click song to load sections</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
              {WORSHIP_SONGBOOK.map((song, idx) => (
                <button
                  key={song.title}
                  onClick={() => handleSelectSong(idx)}
                  className={`p-2 rounded-xl text-left transition border cursor-pointer ${
                    selectedSongIndex === idx
                      ? 'bg-rose-950/80 text-rose-300 border-rose-500 shadow-xs ring-1 ring-rose-500/40'
                      : 'bg-[#131b2e] text-slate-300 border-[#1e293b] hover:bg-[#1a253e]'
                  }`}
                >
                  <div className="text-[10px] font-mono text-rose-400 font-bold">{song.hymnNo}</div>
                  <div className="text-xs font-bold truncate text-white">{song.title}</div>
                  <div className="text-[9px] text-slate-400 truncate">{song.author}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Live Worship Navigator */}
          <div className="p-4 rounded-2xl bg-[#0f172a] border border-rose-900/50 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Music className="w-4 h-4 text-rose-400" />
                <span className="text-xs font-bold uppercase tracking-wider text-white">
                  Active Song: <strong className="text-rose-400">{lyricsSongTitle}</strong> ({lyricsHymnNo})
                </span>
              </div>

              {/* Fast Section Switcher for Live Operators */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handlePrevSection(true)}
                  disabled={currentSectionIndex === 0}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#131b2e] hover:bg-[#1a253e] disabled:opacity-40 text-slate-300 text-xs font-bold border border-[#1e293b] cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev Verse</span>
                </button>

                <button
                  onClick={() => handleNextSection(true)}
                  disabled={currentSectionIndex >= WORSHIP_SONGBOOK[selectedSongIndex].sections.length - 1}
                  className="flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white text-xs font-bold cursor-pointer shadow-sm"
                >
                  <span>Next Verse (Take Live)</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Song Section Pills */}
            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#1e293b]">
              <span className="text-xs text-slate-400 font-medium">Sections:</span>
              {WORSHIP_SONGBOOK[selectedSongIndex].sections.map((sec, sIdx) => (
                <button
                  key={sec.name}
                  onClick={() => handleSelectSection(sIdx)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    currentSectionIndex === sIdx
                      ? 'bg-rose-600 text-white shadow-xs font-black'
                      : 'bg-[#131b2e] text-slate-300 hover:bg-[#1a253e] border border-[#1e293b]'
                  }`}
                >
                  {sec.name}
                </button>
              ))}
            </div>
          </div>

          {/* Lyrics Form & Broadcast Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 p-6 rounded-2xl bg-[#0f172a] border border-[#1e293b] shadow-xs space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Lyrics Line 1 (Primary Melody Line)
                </label>
                <input
                  type="text"
                  value={lyricsLine1}
                  onChange={(e) => setLyricsLine1(e.target.value)}
                  className="w-full bg-[#131b2e] border border-[#1e293b] text-white font-bold text-sm px-3.5 py-2.5 rounded-xl focus:border-rose-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Lyrics Line 2 (Secondary / Harmony Line)
                </label>
                <input
                  type="text"
                  value={lyricsLine2}
                  onChange={(e) => setLyricsLine2(e.target.value)}
                  className="w-full bg-[#131b2e] border border-[#1e293b] text-rose-200 font-medium text-sm px-3.5 py-2.5 rounded-xl focus:border-rose-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Song Title
                  </label>
                  <input
                    type="text"
                    value={lyricsSongTitle}
                    onChange={(e) => setLyricsSongTitle(e.target.value)}
                    className="w-full bg-[#131b2e] border border-[#1e293b] text-white text-xs px-3 py-2 rounded-xl focus:border-rose-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Hymn / Song #
                  </label>
                  <input
                    type="text"
                    value={lyricsHymnNo}
                    onChange={(e) => setLyricsHymnNo(e.target.value)}
                    className="w-full bg-[#131b2e] border border-[#1e293b] text-white font-mono text-xs px-3 py-2 rounded-xl focus:border-rose-500 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>

            {/* Broadcast Visual Preview */}
            <div className="lg:col-span-5 space-y-4">
              <div className="p-6 rounded-2xl bg-[#0f172a] border border-[#1e293b] shadow-xs space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                  Broadcast Visual Strap Preview
                </span>

                <div className="p-4 rounded-xl bg-[#090d16] border border-rose-500/40 shadow-inner space-y-2">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-1 text-xs">
                    <span className="text-rose-400 font-bold uppercase tracking-wider text-[10px]">
                      {lyricsSongTitle} ({lyricsHymnNo})
                    </span>
                    <span className="text-slate-400 font-mono text-[10px]">
                      {WORSHIP_SONGBOOK[selectedSongIndex].sections[currentSectionIndex]?.name || 'Verse'}
                    </span>
                  </div>

                  <div className="space-y-1 pt-1">
                    <div className="font-extrabold text-base text-white tracking-tight leading-snug">
                      {lyricsLine1}
                    </div>
                    <div className="font-semibold text-sm text-rose-200 tracking-tight leading-snug">
                      {lyricsLine2}
                    </div>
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
