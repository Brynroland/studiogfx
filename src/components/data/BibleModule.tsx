import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  BookOpen, 
  Play, 
  Plus, 
  Search, 
  RefreshCw, 
  Check, 
  Radio, 
  Layers, 
  Sliders, 
  ExternalLink,
  ChevronRight,
  BookMarked,
  Sparkles,
  Volume2,
  Upload,
  Image as ImageIcon,
  Film,
  X,
} from 'lucide-react';
import { GraphicItem } from '../../types';
import { DEFAULT_GRAPHIC_PRESETS } from '../../engine/presets';
import { ScriptureBackgroundAsset, loadScriptureBackgroundLibrary, saveScriptureBackgroundLibrary } from '../../utils/workspaceManager';
import { BROADCAST_FONT_LIBRARY } from '../../constants/fontLibrary';
import { GraphicThumbnailCanvas } from '../playout/GraphicThumbnailCanvas';

export interface BibleBookInfo {
  id: string;
  name: string;
  testament: 'OT' | 'NT';
  chapters: number;
}

export const BIBLE_BOOKS: BibleBookInfo[] = [
  // Old Testament (39 books)
  { id: 'gen', name: 'Genesis', testament: 'OT', chapters: 50 },
  { id: 'exo', name: 'Exodus', testament: 'OT', chapters: 40 },
  { id: 'lev', name: 'Leviticus', testament: 'OT', chapters: 27 },
  { id: 'num', name: 'Numbers', testament: 'OT', chapters: 36 },
  { id: 'deu', name: 'Deuteronomy', testament: 'OT', chapters: 34 },
  { id: 'jos', name: 'Joshua', testament: 'OT', chapters: 24 },
  { id: 'jdg', name: 'Judges', testament: 'OT', chapters: 21 },
  { id: 'rut', name: 'Ruth', testament: 'OT', chapters: 4 },
  { id: '1sa', name: '1 Samuel', testament: 'OT', chapters: 31 },
  { id: '2sa', name: '2 Samuel', testament: 'OT', chapters: 24 },
  { id: '1ki', name: '1 Kings', testament: 'OT', chapters: 22 },
  { id: '2ki', name: '2 Kings', testament: 'OT', chapters: 25 },
  { id: '1ch', name: '1 Chronicles', testament: 'OT', chapters: 29 },
  { id: '2ch', name: '2 Chronicles', testament: 'OT', chapters: 36 },
  { id: 'ezr', name: 'Ezra', testament: 'OT', chapters: 10 },
  { id: 'neh', name: 'Nehemiah', testament: 'OT', chapters: 13 },
  { id: 'est', name: 'Esther', testament: 'OT', chapters: 10 },
  { id: 'job', name: 'Job', testament: 'OT', chapters: 42 },
  { id: 'psa', name: 'Psalms', testament: 'OT', chapters: 150 },
  { id: 'pro', name: 'Proverbs', testament: 'OT', chapters: 31 },
  { id: 'ecc', name: 'Ecclesiastes', testament: 'OT', chapters: 12 },
  { id: 'sng', name: 'Song of Solomon', testament: 'OT', chapters: 8 },
  { id: 'isa', name: 'Isaiah', testament: 'OT', chapters: 66 },
  { id: 'jer', name: 'Jeremiah', testament: 'OT', chapters: 52 },
  { id: 'lam', name: 'Lamentations', testament: 'OT', chapters: 5 },
  { id: 'ezk', name: 'Ezekiel', testament: 'OT', chapters: 48 },
  { id: 'dan', name: 'Daniel', testament: 'OT', chapters: 12 },
  { id: 'hos', name: 'Hosea', testament: 'OT', chapters: 14 },
  { id: 'jol', name: 'Joel', testament: 'OT', chapters: 3 },
  { id: 'amo', name: 'Amos', testament: 'OT', chapters: 9 },
  { id: 'oba', name: 'Obadiah', testament: 'OT', chapters: 1 },
  { id: 'jon', name: 'Jonah', testament: 'OT', chapters: 4 },
  { id: 'mic', name: 'Micah', testament: 'OT', chapters: 7 },
  { id: 'nam', name: 'Nahum', testament: 'OT', chapters: 3 },
  { id: 'hab', name: 'Habakkuk', testament: 'OT', chapters: 3 },
  { id: 'zep', name: 'Zephaniah', testament: 'OT', chapters: 3 },
  { id: 'hag', name: 'Haggai', testament: 'OT', chapters: 2 },
  { id: 'zec', name: 'Zechariah', testament: 'OT', chapters: 14 },
  { id: 'mal', name: 'Malachi', testament: 'OT', chapters: 4 },

  // New Testament (27 books)
  { id: 'mat', name: 'Matthew', testament: 'NT', chapters: 28 },
  { id: 'mrk', name: 'Mark', testament: 'NT', chapters: 16 },
  { id: 'luk', name: 'Luke', testament: 'NT', chapters: 24 },
  { id: 'jhn', name: 'John', testament: 'NT', chapters: 21 },
  { id: 'act', name: 'Acts', testament: 'NT', chapters: 28 },
  { id: 'rom', name: 'Romans', testament: 'NT', chapters: 16 },
  { id: '1co', name: '1 Corinthians', testament: 'NT', chapters: 16 },
  { id: '2co', name: '2 Corinthians', testament: 'NT', chapters: 13 },
  { id: 'gal', name: 'Galatians', testament: 'NT', chapters: 6 },
  { id: 'eph', name: 'Ephesians', testament: 'NT', chapters: 6 },
  { id: 'php', name: 'Philippians', testament: 'NT', chapters: 4 },
  { id: 'col', name: 'Colossians', testament: 'NT', chapters: 4 },
  { id: '1th', name: '1 Thessalonians', testament: 'NT', chapters: 5 },
  { id: '2th', name: '2 Thessalonians', testament: 'NT', chapters: 3 },
  { id: '1ti', name: '1 Timothy', testament: 'NT', chapters: 6 },
  { id: '2ti', name: '2 Timothy', testament: 'NT', chapters: 4 },
  { id: 'tit', name: 'Titus', testament: 'NT', chapters: 3 },
  { id: 'phm', name: 'Philemon', testament: 'NT', chapters: 1 },
  { id: 'heb', name: 'Hebrews', testament: 'NT', chapters: 13 },
  { id: 'jas', name: 'James', testament: 'NT', chapters: 5 },
  { id: '1pe', name: '1 Peter', testament: 'NT', chapters: 5 },
  { id: '2pe', name: '2 Peter', testament: 'NT', chapters: 3 },
  { id: '1jn', name: '1 John', testament: 'NT', chapters: 5 },
  { id: '2jn', name: '2 John', testament: 'NT', chapters: 1 },
  { id: '3jn', name: '3 John', testament: 'NT', chapters: 1 },
  { id: 'jud', name: 'Jude', testament: 'NT', chapters: 1 },
  { id: 'rev', name: 'Revelation', testament: 'NT', chapters: 22 },
];

export const BIBLE_VERSIONS = [
  { code: 'kjv', label: 'King James Version (KJV)', apiTranslation: 'kjv' },
  { code: 'web', label: 'World English Bible (WEB)', apiTranslation: 'web' },
  { code: 'bbe', label: 'Bible in Basic English (BBE)', apiTranslation: 'bbe' },
  { code: 'asv', label: 'American Standard Version (ASV)', apiTranslation: 'asv' },
  { code: 'nkjv', label: 'New King James Version (NKJV)', apiTranslation: 'kjv' },
  { code: 'niv', label: 'New International Version (NIV)', apiTranslation: 'web' },
  { code: 'esv', label: 'English Standard Version (ESV)', apiTranslation: 'web' },
  { code: 'nlt', label: 'New Living Translation (NLT)', apiTranslation: 'web' },
];

// Offline instant scripture fallback cache for guaranteed zero-lag operation
const OFFLINE_SCRIPTURES: Record<string, string> = {
  'John 3:16': 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.',
  'John 3:17': 'For God sent not his Son into the world to condemn the world; but that the world through him might be saved.',
  'John 3:16-17': 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life. For God sent not his Son into the world to condemn the world; but that the world through him might be saved.',
  'Psalm 23:1': 'The LORD is my shepherd; I shall not want.',
  'Psalm 23:1-3': 'The LORD is my shepherd; I shall not want. He maketh me to lie down in green pastures: he leadeth me beside the still waters. He restoreth my soul: he leadeth me in the paths of righteousness for his name\'s sake.',
  'Psalm 23:1-6': 'The LORD is my shepherd; I shall not want. He maketh me to lie down in green pastures: he leadeth me beside the still waters. He restoreth my soul: he leadeth me in the paths of righteousness for his name\'s sake. Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me; thy rod and thy staff they comfort me. Thou preparest a table before me in the presence of mine enemies: thou anointest my head with oil; my cup runneth over. Surely goodness and mercy shall follow me all the days of my life: and I will dwell in the house of the LORD for ever.',
  'Genesis 1:1': 'In the beginning God created the heaven and the earth.',
  'Genesis 1:1-3': 'In the beginning God created the heaven and the earth. And the earth was without form, and void; and darkness was upon the face of the deep. And the Spirit of God moved upon the face of the waters. And God said, Let there be light: and there was light.',
  'Romans 8:28': 'And we know that all things work together for good to them that love God, to them who are the called according to his purpose.',
  'Philippians 4:13': 'I can do all things through Christ which strengtheneth me.',
  'Jeremiah 29:11': 'For I know the thoughts that I think toward you, saith the LORD, thoughts of peace, and not of evil, to give you an expected end.',
  'Proverbs 3:5-6': 'Trust in the LORD with all thine heart; and lean not unto thine own understanding. In all thy ways acknowledge him, and he shall direct thy paths.',
  'Isaiah 40:31': 'But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.',
  'Matthew 28:19-20': 'Go ye therefore, and teach all nations, baptizing them in the name of the Father, and of the Son, and of the Holy Ghost: Teaching them to observe all things whatsoever I have commanded you: and, lo, I am with you alway, even unto the end of the world. Amen.',
  '1 Corinthians 13:4-7': 'Charity suffereth long, and is kind; charity envieth not; charity vaunteth not itself, is not puffed up, Doth not behave itself unseemly, seeketh not her own, is not easily provoked, thinketh no evil; Rejoiceth not in iniquity, but rejoiceth in the truth; Beareth all things, believeth all things, hopeth all things, endureth all things.',
  '2 Timothy 1:7': 'For God hath not given us the spirit of fear; but of power, and of love, and of a sound mind.',
  'Hebrews 11:1': 'Now faith is the substance of things hoped for, the evidence of things not seen.',
  'Revelation 22:20': 'He which testifieth these things saith, Surely I come quickly. Amen. Even so, come, Lord Jesus.',
};

interface BibleModuleProps {
  onAddGraphicToRundown?: (graphic: GraphicItem, overrideData?: Record<string, string>, takeNow?: boolean) => void;
  onUpdatePreset?: (graphic: GraphicItem) => void;
  presets?: GraphicItem[];
}

export const BibleModule: React.FC<BibleModuleProps> = ({
  onAddGraphicToRundown,
  onUpdatePreset,
  presets = [],
}) => {
  // State
  const [selectedVersion, setSelectedVersion] = useState<string>('kjv');
  const [selectedBookName, setSelectedBookName] = useState<string>('John');
  const [selectedChapter, setSelectedChapter] = useState<number>(3);
  const [selectedVerseStart, setSelectedVerseStart] = useState<number>(16);
  const [selectedVerseEnd, setSelectedVerseEnd] = useState<number | null>(null);
  
  const [scriptureText, setScriptureText] = useState<string>(
    'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.'
  );
  const [sermonTopic, setSermonTopic] = useState<string>('Sunday Worship Service • The Unfailing Grace of God');
  const [speakerName, setSpeakerName] = useState<string>('Bishop Bryan Roland');
  const [presentationFormat, setPresentationFormat] = useState<'lower_third' | 'fullscreen'>('lower_third');
  const [backgroundMedia, setBackgroundMedia] = useState<{ url: string; type: 'image' | 'video'; name: string } | null>(null);
  const [backgroundLibrary, setBackgroundLibrary] = useState<ScriptureBackgroundAsset[]>([]);
  const [backgroundLibraryLoaded, setBackgroundLibraryLoaded] = useState(false);
  const [selectedBackgroundId, setSelectedBackgroundId] = useState('');
  const backgroundInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    loadScriptureBackgroundLibrary().then((assets) => {
      if (!active) return;
      setBackgroundLibrary(assets);
      setBackgroundLibraryLoaded(true);
      let savedId = '';
      try { savedId = localStorage.getItem('studio_selected_scripture_background') || ''; } catch {}
      const selected = savedId === 'none' ? undefined : (assets.find((asset) => asset.id === savedId) || assets[0]);
      if (savedId === 'none') setSelectedBackgroundId('none');
      if (selected) {
        setSelectedBackgroundId(selected.id);
        setBackgroundMedia({ url: selected.dataUrl, type: selected.type, name: selected.name });
      }
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (backgroundLibraryLoaded) void saveScriptureBackgroundLibrary(backgroundLibrary);
  }, [backgroundLibrary, backgroundLibraryLoaded]);

  useEffect(() => {
    try {
      if (selectedBackgroundId) localStorage.setItem('studio_selected_scripture_background', selectedBackgroundId);
    } catch {}
  }, [selectedBackgroundId]);
  
  const [loading, setLoading] = useState<boolean>(false);
  const [fetchFailed, setFetchFailed] = useState<boolean>(false);
  const [testamentFilter, setTestamentFilter] = useState<'ALL' | 'OT' | 'NT'>('ALL');
  const [bookSearchQuery, setBookSearchQuery] = useState<string>('');
  const [passageSearch, setPassageSearch] = useState<string>('');
  const [lastPostedReference, setLastPostedReference] = useState<string | null>(null);

  const handleBackgroundFile = (file?: File) => {
    if (!file) return;
    const isVideo = file.type.startsWith('video/') || /\.(mp4|m4v|mov|webm|avi|mkv|ogv)$/i.test(file.name);
    const isImage = file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|svg)$/i.test(file.name);
    if (!isVideo && !isImage) {
      window.alert('Choose an image or video file for the Scripture background.');
      return;
    }
    const maxSize = isVideo ? 30 * 1024 * 1024 : 15 * 1024 * 1024;
    if (file.size > maxSize) {
      window.alert(isVideo ? 'Video backgrounds are limited to 30 MB.' : 'Image backgrounds are limited to 15 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || '');
      if (url) {
        const asset: ScriptureBackgroundAsset = {
          id: `scripture_bg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          type: isVideo ? 'video' : 'image',
          dataUrl: url,
          mimeType: file.type || (isVideo ? 'video/mp4' : 'image/jpeg'),
          size: file.size,
          addedAt: Date.now(),
        };
        setBackgroundLibrary((previous) => [asset, ...previous]);
        setSelectedBackgroundId(asset.id);
        setBackgroundMedia({ url, type: asset.type, name: file.name });
      }
    };
    reader.onerror = () => window.alert('Could not read the selected background file.');
    reader.readAsDataURL(file);
  };

  const selectBackground = (asset: ScriptureBackgroundAsset) => {
    setSelectedBackgroundId(asset.id);
    setBackgroundMedia({ url: asset.dataUrl, type: asset.type, name: asset.name });
  };

  const selectNoBackground = () => {
    setSelectedBackgroundId('none');
    setBackgroundMedia(null);
  };

  const deleteBackground = (assetId: string) => {
    const nextLibrary = backgroundLibrary.filter((asset) => asset.id !== assetId);
    setBackgroundLibrary(nextLibrary);
    if (selectedBackgroundId === assetId) {
      selectNoBackground();
    }
  };

  const scripturePresetId = presentationFormat === 'fullscreen'
    ? 'preset_scripture_fullscreen'
    : 'preset_scripture_lower_third';
  const scripturePreset = presets.find((preset) => preset.id === scripturePresetId) ||
    DEFAULT_GRAPHIC_PRESETS.find((preset) => preset.id === scripturePresetId);
  const scriptureTextLayer = scripturePreset?.layers.find((layer) => layer.id === 'layer_scripture_text');

  const updateScriptureTextLayer = (updates: Partial<NonNullable<typeof scriptureTextLayer>>) => {
    if (!scripturePreset || !onUpdatePreset) return;
    onUpdatePreset({
      ...scripturePreset,
      layers: scripturePreset.layers.map((layer) =>
        layer.id === 'layer_scripture_text' ? { ...layer, ...updates } : layer
      ),
    });
  };

  // Active book object
  const currentBook = useMemo(() => {
    return BIBLE_BOOKS.find((b) => b.name.toLowerCase() === selectedBookName.toLowerCase()) || BIBLE_BOOKS[42]; // Default John
  }, [selectedBookName]);

  // Formatted reference string, e.g. "John 3:16" or "Psalm 23:1-3"
  const formattedReference = useMemo(() => {
    if (selectedVerseEnd && selectedVerseEnd > selectedVerseStart) {
      return `${selectedBookName} ${selectedChapter}:${selectedVerseStart}-${selectedVerseEnd}`;
    }
    return `${selectedBookName} ${selectedChapter}:${selectedVerseStart}`;
  }, [selectedBookName, selectedChapter, selectedVerseStart, selectedVerseEnd]);

  // Shrinks the verse font until the wrapped text fits its box, so long passages never overflow the panel
  const fitVerseFont = (text: string, width: number, height: number, maxSize: number, upper: boolean) => {
    const charW = upper ? 0.66 : 0.56;
    for (let size = maxSize; size > 18; size -= 2) {
      const perLine = Math.max(1, Math.floor(width / (size * charW)));
      const words = text.split(/\s+/);
      let lines = 1;
      let len = 0;
      for (const w of words) {
        const add = (len ? 1 : 0) + w.length;
        if (len + add > perLine && len > 0) { lines += 1; len = w.length; } else { len += add; }
      }
      if (lines * size * 1.2 <= height) return size;
    }
    return 18;
  };

  const previewGraphic = useMemo(() => {
    if (!scripturePreset) return null;
    return {
      ...scripturePreset,
      layers: scripturePreset.layers.map((layer) =>
        layer.id === 'layer_scripture_text'
          ? { ...layer, fontSize: fitVerseFont(scriptureText, layer.width, layer.height, layer.fontSize || 44, layer.textTransform === 'uppercase') }
          : layer
      ),
    };
  }, [scripturePreset, scriptureText]);

  // Live preview of the church graphic with the current passage
  const previewData = useMemo(() => ({
    reference: formattedReference,
    version: selectedVersion.toUpperCase(),
    scripture_text: scriptureText,
    topic: sermonTopic,
  }), [formattedReference, selectedVersion, scriptureText, sermonTopic]);

  // Fetch scripture text in real time from public API or offline fallback
  useEffect(() => {
    let isMounted = true;
    const fetchScripture = async () => {
      setLoading(true);
      setFetchFailed(false);
      const refKey = formattedReference;

      // Check offline dictionary first for instant response
      if (OFFLINE_SCRIPTURES[refKey]) {
        setScriptureText(OFFLINE_SCRIPTURES[refKey]);
        setLoading(false);
        return;
      }

      const activeVer = BIBLE_VERSIONS.find((v) => v.code === selectedVersion) || BIBLE_VERSIONS[0];
      const encodedPassage = encodeURIComponent(refKey);

      try {
        const res = await fetch(
          `https://bible-api.com/${encodedPassage}?translation=${activeVer.apiTranslation}`
        );
        if (!res.ok) throw new Error('API fetch failed');
        const data = await res.json();
        if (isMounted) {
          if (data && data.text) {
            // Clean up text
            const cleaned = data.text.trim().replace(/\s+/g, ' ');
            setScriptureText(cleaned);
          } else if (data.verses && Array.isArray(data.verses)) {
            const combined = data.verses.map((v: any) => v.text.trim()).join(' ');
            setScriptureText(combined);
          }
        }
      } catch (err) {
        // Never show a made-up verse: leave the box empty so the operator types the passage
        if (isMounted) {
          setScriptureText('');
          setFetchFailed(true);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    const timer = setTimeout(fetchScripture, 250);
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [selectedBookName, selectedChapter, selectedVerseStart, selectedVerseEnd, selectedVersion, formattedReference]);

  // Quick passage search parser (e.g. "Rom 8:28", "John 3:16-17", "Gen 1:1")
  const handlePassageSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passageSearch.trim()) return;

    const raw = passageSearch.trim();
    // Match e.g. "1 John 3:16-18" or "Psalm 23:1" or "John 3:16"
    const match = raw.match(/^([1-3]?\s*[a-zA-Z\s]+?)\s*(\d+)[:\s]+(\d+)(?:-(\d+))?$/);
    if (match) {
      const parsedBook = match[1].trim();
      const parsedChap = parseInt(match[2], 10);
      const parsedVStart = parseInt(match[3], 10);
      const parsedVEnd = match[4] ? parseInt(match[4], 10) : null;

      // Find matching book
      const found = BIBLE_BOOKS.find(
        (b) => b.name.toLowerCase().startsWith(parsedBook.toLowerCase()) ||
               b.name.toLowerCase().replace(/\s+/g, '').startsWith(parsedBook.toLowerCase().replace(/\s+/g, ''))
      );

      if (found) {
        setSelectedBookName(found.name);
        setSelectedChapter(Math.min(Math.max(1, parsedChap), found.chapters));
        setSelectedVerseStart(parsedVStart);
        setSelectedVerseEnd(parsedVEnd);
        setPassageSearch('');
      }
    }
  };

  // Filtered books
  const filteredBooks = useMemo(() => {
    return BIBLE_BOOKS.filter((b) => {
      const matchTestament = testamentFilter === 'ALL' || b.testament === testamentFilter;
      const matchSearch = b.name.toLowerCase().includes(bookSearchQuery.toLowerCase());
      return matchTestament && matchSearch;
    });
  }, [testamentFilter, bookSearchQuery]);

  // Generate Broadcast Graphic and Push to Air or Rundown
  const handlePostScripture = (takeLiveNow: boolean) => {
    if (!scriptureText.trim()) {
      window.alert('The passage text is empty. Type or paste the verse text before posting.');
      return;
    }
    const versionObj = BIBLE_VERSIONS.find((v) => v.code === selectedVersion);
    const verBadge = versionObj ? versionObj.code.toUpperCase() : 'KJV';

    // Find real dedicated scripture preset from presets or defaults
    const presetId = presentationFormat === 'fullscreen' ? 'preset_scripture_fullscreen' : 'preset_scripture_lower_third';
    const baseGraphic = (presets && presets.length > 0 ? presets.find((p) => p.id === presetId) : null) ||
      DEFAULT_GRAPHIC_PRESETS.find((p) => p.id === presetId);
    if (!baseGraphic) {
      window.alert(`The ${presentationFormat === 'fullscreen' ? 'full-screen' : 'lower-third'} Scripture template is unavailable.`);
      return;
    }

    const overrideData: Record<string, string> = {
      reference: formattedReference,
      version: verBadge,
      scripture_text: scriptureText,
      topic: sermonTopic,
      speaker: speakerName,
      scriptureLayout: presentationFormat,
      title: `Scripture: ${formattedReference} (${verBadge})`,
      subtitle: scriptureText,
      headline: `${formattedReference} (${verBadge}): "${scriptureText}"`,
    };

    // Deep clone baseGraphic to create dedicated scripture item
    const scriptureGraphic: GraphicItem = {
      ...JSON.parse(JSON.stringify(baseGraphic)),
      id: `scripture_${presentationFormat}_${Date.now()}`,
      name: `Scripture: ${formattedReference} (${verBadge})`,
      category: 'scripture',
      dataBindings: {
        ...baseGraphic.dataBindings,
        ...overrideData,
      },
      layers: baseGraphic.layers.map((l: any) => {
        if (l.id === 'layer_scripture_text') {
          return {
            ...l,
            text: scriptureText,
            fontSize: fitVerseFont(scriptureText, l.width, l.height, l.fontSize || 44, l.textTransform === 'uppercase'),
          };
        }
        if (l.id === 'layer_scripture_bg_media') {
          if (!backgroundMedia) return { ...l, imageUrl: '', videoUrl: undefined, videoName: undefined, type: 'image' };
          if (backgroundMedia.type === 'video') {
            return { ...l, type: 'video', imageUrl: undefined, videoUrl: backgroundMedia.url, videoName: backgroundMedia.name, videoFit: 'cover', videoLoop: true };
          }
          return { ...l, type: 'image', imageUrl: backgroundMedia.url, videoUrl: undefined, videoName: backgroundMedia.name };
        }
        const key = l.dataFieldKey;
        if (key && overrideData[key] !== undefined) {
          return { ...l, text: overrideData[key] };
        }
        return l;
      }),
    };

    if (onAddGraphicToRundown) {
      onAddGraphicToRundown(scriptureGraphic, overrideData, takeLiveNow);
      setLastPostedReference(formattedReference);
      setTimeout(() => setLastPostedReference(null), 3000);
    }
  };

  return (
    <div className="space-y-6 w-full text-slate-100">
      {/* Header & Quick Action Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#1b253b]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-red-600 to-red-600 flex items-center justify-center shadow-md shadow-red-900/30 ring-1 ring-red-400/40">
            <BookOpen className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-black tracking-tight text-white flex items-center gap-2">
              <span>Holy Scripture & Real-Time Bible Playout</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-red-950/80 text-red-300 border border-red-800">
                66 BOOKS • REAL-TIME
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Select any Bible book, chapter, and verse in real-time and add it to the rundown
            </p>
          </div>
        </div>

        {/* Master Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => handlePostScripture(false)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#131d35] hover:bg-[#1a2748] text-slate-200 text-xs font-bold uppercase tracking-wider border border-[#1e293b] transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add to Rundown</span>
          </button>


        </div>
      </div>

      {/* Quick Passage Search & Translation Selector */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3.5 rounded-2xl bg-[#0b1120] border border-[#1b253b]">
        {/* Natural Search Input */}
        <form onSubmit={handlePassageSearch} className="md:col-span-6 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={passageSearch}
              onChange={(e) => setPassageSearch(e.target.value)}
              placeholder='Jump to passage (e.g., "John 3:16", "Romans 8:28", "Psalm 23:1-3")...'
              className="w-full bg-[#0e172a] border border-[#1e293b] rounded-xl pl-9 pr-3 py-2 text-xs font-medium text-white placeholder-slate-500 focus:outline-none focus:border-red-500"
            />
          </div>
          <button
            type="submit"
            className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition cursor-pointer"
          >
            Find
          </button>
        </form>

        {/* Translation Selector */}
        <div className="md:col-span-6 flex items-center gap-2">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider shrink-0">
            Version:
          </span>
          <select
            value={selectedVersion}
            onChange={(e) => setSelectedVersion(e.target.value)}
            className="flex-1 bg-[#0e172a] border border-[#1e293b] text-white text-xs font-bold rounded-xl px-3 py-2 focus:outline-none focus:border-red-500 cursor-pointer"
          >
            {BIBLE_VERSIONS.map((v) => (
              <option key={v.code} value={v.code} className="bg-[#0b1120] text-white">
                {v.label}
              </option>
            ))}
          </select>

          {/* Graphic Format Toggle */}
          <div className="flex items-center p-0.5 rounded-xl bg-[#0e172a] border border-[#1e293b] shrink-0">
            <button
              onClick={() => setPresentationFormat('lower_third')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold uppercase transition cursor-pointer ${
                presentationFormat === 'lower_third'
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Lower 3rd
            </button>
            <button
              onClick={() => setPresentationFormat('fullscreen')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold uppercase transition cursor-pointer ${
                presentationFormat === 'fullscreen'
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Fullscreen
            </button>
          </div>
        </div>
      </div>

      {scripturePreset && (
        <div className="p-4 rounded-2xl bg-[#0b1120] border border-[#1b253b] space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">Live Graphic Preview</h3>
            <span className="text-[10px] text-slate-500">{presentationFormat === 'fullscreen' ? 'Full screen' : 'Lower third'} · {formattedReference}</span>
          </div>
          <GraphicThumbnailCanvas graphic={previewGraphic || scripturePreset} overrideData={previewData} className="w-full max-w-3xl mx-auto" />
          {fetchFailed && <p className="text-[11px] text-amber-400">Could not load this passage online. Type the verse text in the editor below.</p>}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 p-3.5 rounded-xl bg-[#0b1120] border border-[#1b253b]">
        <input
          ref={backgroundInputRef}
          type="file"
          accept="image/*,video/mp4,video/quicktime,video/webm,video/x-msvideo,video/x-matroska,video/ogg,.mp4,.m4v,.mov,.webm,.avi,.mkv,.ogv"
          className="hidden"
          onChange={(event) => {
            handleBackgroundFile(event.target.files?.[0]);
            event.target.value = '';
          }}
        />
        <button
          type="button"
          onClick={() => backgroundInputRef.current?.click()}
          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#151e34] hover:bg-[#1e2c4b] border border-[#293a5d] text-slate-200 text-xs font-semibold"
        >
          {backgroundMedia?.type === 'video' ? <Film className="w-3.5 h-3.5 text-emerald-400" /> : <ImageIcon className="w-3.5 h-3.5 text-sky-400" />}
          Upload {presentationFormat === 'fullscreen' ? 'Full-Screen' : 'Lower-Third'} Background
        </button>
        {backgroundMedia && (
          <div className="flex items-center gap-2 min-w-0 text-xs text-slate-300">
            <span className="truncate max-w-xs" title={backgroundMedia.name}>{backgroundMedia.name}</span>
            <button
              type="button"
              onClick={selectNoBackground}
              className="p-1 rounded text-slate-400 hover:text-rose-300"
              title="Remove uploaded background"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        <span className="text-[10px] text-slate-500">Optional image or looping video; embedded in the rundown graphic.</span>
        {backgroundLibrary.length > 0 && (
        <div className="w-full pt-2 border-t border-[#1b253b]">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Saved Church Backgrounds</div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={selectNoBackground}
                className={`w-32 shrink-0 rounded-lg border overflow-hidden text-left ${
                  !backgroundMedia ? 'border-red-400 ring-1 ring-red-400/50' : 'border-[#293a5d]'
                }`}
              >
                <div className="w-full h-16 flex items-center justify-center bg-[#0e172a] text-slate-400"><X className="w-6 h-6" /></div>
                <span className="block px-1.5 py-1 text-[9px] text-slate-300">No Background</span>
              </button>
              {backgroundLibrary.map((asset) => (
                <div
                  key={asset.id}
                  className={`relative w-32 shrink-0 rounded-lg border overflow-hidden ${
                    selectedBackgroundId === asset.id ? 'border-red-400 ring-1 ring-red-400/50' : 'border-[#293a5d]'
                  }`}
                >
                  <button type="button" onClick={() => selectBackground(asset)} className="w-full text-left">
                    {asset.type === 'image' ? (
                      <img src={asset.dataUrl} alt="" className="w-full h-16 object-cover bg-black" />
                    ) : (
                      <div className="w-full h-16 flex items-center justify-center bg-[#141324]"><Film className="w-6 h-6 text-emerald-400" /></div>
                    )}
                    <span className="block truncate px-1.5 py-1 text-[9px] text-slate-300" title={asset.name}>{asset.name}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteBackground(asset.id)}
                    className="absolute right-1 top-1 p-1 rounded bg-black/70 text-slate-200 hover:text-rose-300"
                    title={`Delete ${asset.name} from saved backgrounds`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {scriptureTextLayer && (
        <div className="p-4 rounded-xl bg-[#0b1120] border border-[#1b253b] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">Scripture Text Layout</h3>
              <p className="text-[10px] text-slate-500">Saved to the selected {presentationFormat === 'fullscreen' ? 'full-screen' : 'lower-third'} template.</p>
            </div>
            <span className="text-[10px] text-emerald-400">Auto-saved</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <label className="space-y-1 text-[10px] font-semibold text-slate-400">
              Font
              <select
                value={scriptureTextLayer.fontFamily || BROADCAST_FONT_LIBRARY[0].family}
                onChange={(event) => updateScriptureTextLayer({ fontFamily: event.target.value })}
                className="w-full bg-[#090e1a] border border-[#293a5d] rounded px-2 py-1.5 text-xs text-white"
              >
                {BROADCAST_FONT_LIBRARY.map((font) => <option key={font.id} value={font.family}>{font.name}</option>)}
              </select>
            </label>
            <label className="space-y-1 text-[10px] font-semibold text-slate-400">
              Size / Scale
              <input type="number" min="12" max="160" value={scriptureTextLayer.fontSize || 44} onChange={(event) => updateScriptureTextLayer({ fontSize: Math.max(12, Number(event.target.value)) })} className="w-full bg-[#090e1a] border border-[#293a5d] rounded px-2 py-1.5 text-xs text-white" />
            </label>
            <label className="space-y-1 text-[10px] font-semibold text-slate-400">
              Style
              <select value={`${scriptureTextLayer.fontWeight || '600'}:${scriptureTextLayer.fontStyle || 'normal'}`} onChange={(event) => { const [fontWeight, fontStyle] = event.target.value.split(':'); updateScriptureTextLayer({ fontWeight, fontStyle: fontStyle as 'normal' | 'italic' }); }} className="w-full bg-[#090e1a] border border-[#293a5d] rounded px-2 py-1.5 text-xs text-white">
                <option value="400:normal">Regular</option><option value="600:normal">Semibold</option><option value="700:normal">Bold</option><option value="800:normal">Extra Bold</option><option value="600:italic">Italic</option>
              </select>
            </label>
            <label className="space-y-1 text-[10px] font-semibold text-slate-400">
              Text Color
              <input type="color" value={scriptureTextLayer.textColor || '#ffffff'} onChange={(event) => updateScriptureTextLayer({ textColor: event.target.value })} className="w-full h-[30px] rounded bg-[#090e1a] border border-[#293a5d] p-0.5" />
            </label>
            <label className="space-y-1 text-[10px] font-semibold text-slate-400">
              X Position
              <input type="number" min="0" max="1920" value={scriptureTextLayer.x} onChange={(event) => updateScriptureTextLayer({ x: Number(event.target.value) })} className="w-full bg-[#090e1a] border border-[#293a5d] rounded px-2 py-1.5 text-xs text-white" />
            </label>
            <label className="space-y-1 text-[10px] font-semibold text-slate-400">
              Y Position
              <input type="number" min="0" max="1080" value={scriptureTextLayer.y} onChange={(event) => updateScriptureTextLayer({ y: Number(event.target.value) })} className="w-full bg-[#090e1a] border border-[#293a5d] rounded px-2 py-1.5 text-xs text-white" />
            </label>
            <label className="space-y-1 text-[10px] font-semibold text-slate-400">
              Text Box Width
              <input type="number" min="100" max="1920" value={scriptureTextLayer.width} onChange={(event) => updateScriptureTextLayer({ width: Number(event.target.value) })} className="w-full bg-[#090e1a] border border-[#293a5d] rounded px-2 py-1.5 text-xs text-white" />
            </label>
            <div className="space-y-1 text-[10px] font-semibold text-slate-400">
              Alignment
              <div className="flex gap-1">
                {(['left', 'center', 'right'] as const).map((alignment) => (
                  <button key={alignment} type="button" onClick={() => updateScriptureTextLayer({ textAlign: alignment })} className={`flex-1 rounded border px-2 py-1.5 text-xs capitalize ${scriptureTextLayer.textAlign === alignment ? 'bg-red-700 border-red-400 text-white' : 'bg-[#090e1a] border-[#293a5d] text-slate-300'}`}>{alignment}</button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Selectors Grid: Book -> Chapter -> Verse */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* Left: Book Picker (5 cols) */}
        <div className="lg:col-span-5 p-4 rounded-2xl bg-[#0b1120] border border-[#1b253b] flex flex-col h-[400px]">
          {/* Testament Tabs & Filter */}
          <div className="flex items-center justify-between pb-3 border-b border-[#1b253b] mb-3">
            <div className="flex items-center gap-1">
              {(['ALL', 'OT', 'NT'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTestamentFilter(t)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold uppercase transition cursor-pointer ${
                    testamentFilter === t
                      ? 'bg-red-600 text-white'
                      : 'text-slate-400 hover:bg-[#131d35] hover:text-slate-200'
                  }`}
                >
                  {t === 'ALL' ? 'All Books (66)' : t === 'OT' ? 'Old (39)' : 'New (27)'}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={bookSearchQuery}
              onChange={(e) => setBookSearchQuery(e.target.value)}
              placeholder="Filter book..."
              className="w-24 bg-[#0e172a] border border-[#1e293b] rounded-lg px-2 py-1 text-[11px] text-white placeholder-slate-500 focus:outline-none"
            />
          </div>

          {/* Book List */}
          <div className="flex-1 overflow-y-auto space-y-1 pr-1">
            {filteredBooks.map((book) => {
              const isSelected = book.name.toLowerCase() === selectedBookName.toLowerCase();
              return (
                <button
                  key={book.id}
                  onClick={() => {
                    setSelectedBookName(book.name);
                    setSelectedChapter(1);
                    setSelectedVerseStart(1);
                    setSelectedVerseEnd(null);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition cursor-pointer ${
                    isSelected
                      ? 'bg-red-600 text-white font-black shadow-md'
                      : 'text-slate-300 hover:bg-[#131d35] hover:text-white'
                  }`}
                >
                  <span className="text-xs font-bold">{book.name}</span>
                  <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                    isSelected ? 'bg-red-700/60 text-red-100' : 'bg-[#101a2e] text-slate-400'
                  }`}>
                    {book.chapters} ch
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Center: Chapter & Verse Selector (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          
          {/* Chapter Selector */}
          <div className="p-4 rounded-2xl bg-[#0b1120] border border-[#1b253b]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Select Chapter in {selectedBookName} (1 - {currentBook.chapters})
              </span>
              <span className="text-xs font-mono font-bold text-red-400">
                Chapter {selectedChapter}
              </span>
            </div>

            <div className="grid grid-cols-8 sm:grid-cols-10 gap-1.5 max-h-[140px] overflow-y-auto pr-1">
              {Array.from({ length: currentBook.chapters }, (_, i) => i + 1).map((ch) => {
                const isSelected = ch === selectedChapter;
                return (
                  <button
                    key={ch}
                    onClick={() => {
                      setSelectedChapter(ch);
                      setSelectedVerseStart(1);
                      setSelectedVerseEnd(null);
                    }}
                    className={`py-1.5 rounded-lg text-xs font-mono font-bold transition cursor-pointer ${
                      isSelected
                        ? 'bg-red-600 text-white shadow-xs'
                        : 'bg-[#0e172a] text-slate-300 hover:bg-[#16223e] border border-[#1e293b]'
                    }`}
                  >
                    {ch}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Verse Selector */}
          <div className="p-4 rounded-2xl bg-[#0b1120] border border-[#1b253b]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Select Verse (or Range)
              </span>
              <div className="flex items-center gap-2">
                {selectedVerseEnd && (
                  <button
                    onClick={() => setSelectedVerseEnd(null)}
                    className="text-[10px] text-red-400 hover:underline cursor-pointer"
                  >
                    Clear range
                  </button>
                )}
                <span className="text-xs font-mono font-bold text-red-400">
                  v. {selectedVerseStart}
                  {selectedVerseEnd ? `-${selectedVerseEnd}` : ''}
                </span>
              </div>
            </div>

            {/* Quick 50 verses grid */}
            <div className="grid grid-cols-8 sm:grid-cols-10 gap-1.5 max-h-[140px] overflow-y-auto pr-1">
              {Array.from({ length: 40 }, (_, i) => i + 1).map((v) => {
                const isStart = v === selectedVerseStart;
                const isEnd = v === selectedVerseEnd;
                const inRange = selectedVerseEnd && v > selectedVerseStart && v < selectedVerseEnd;

                return (
                  <button
                    key={v}
                    onClick={(e) => {
                      if (e.shiftKey && v > selectedVerseStart) {
                        setSelectedVerseEnd(v);
                      } else {
                        setSelectedVerseStart(v);
                        setSelectedVerseEnd(null);
                      }
                    }}
                    title="Click to select verse, Shift+Click to select range"
                    className={`py-1.5 rounded-lg text-xs font-mono font-bold transition cursor-pointer ${
                      isStart || isEnd
                        ? 'bg-red-600 text-white shadow-xs'
                        : inRange
                        ? 'bg-red-950 text-red-200 border border-red-800'
                        : 'bg-[#0e172a] text-slate-300 hover:bg-[#16223e] border border-[#1e293b]'
                    }`}
                  >
                    {v}
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] text-slate-500 mt-2">
              Tip: Click a start verse, then Shift+Click a higher number to select a multi-verse passage!
            </p>
          </div>
        </div>
      </div>

      {/* Broadcast Preview Card & Content Editor */}
      <div className="p-5 rounded-2xl bg-[#0b1120] border border-[#1b253b] space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-red-400" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              Live Broadcast Graphic Preview ({presentationFormat.toUpperCase()})
            </span>
          </div>

          <div className="flex items-center gap-2">
            {loading && (
              <span className="flex items-center gap-1.5 text-xs text-red-400 font-mono">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Loading scripture text...</span>
              </span>
            )}
          </div>
        </div>

        {/* Live Graphic Mockup Frame with Sample Safe Guides */}
        <div className="relative aspect-[21/9] sm:aspect-[16/7] w-full rounded-xl bg-slate-950 border border-[#1b253b] overflow-hidden p-6 flex flex-col justify-end shadow-2xl">
          {backgroundMedia?.type === 'image' && <img src={backgroundMedia.url} alt="" className="absolute inset-0 w-full h-full object-cover" />}
          {backgroundMedia?.type === 'video' && <video src={backgroundMedia.url} muted loop autoPlay playsInline className="absolute inset-0 w-full h-full object-cover" />}
          {backgroundMedia && <div className="absolute inset-0 bg-black/45" />}
          {/* Subtle Outer Safe Margin guide */}
          <div className="absolute inset-[5%] z-10 border border-white/20 rounded pointer-events-none" />
          {/* Subtle Inner Safe Margin guide */}
          <div className="absolute inset-[10%] z-10 border border-white/30 rounded pointer-events-none" />

          {presentationFormat === 'lower_third' ? (
            /* Lower Third Preview */
            <div className="relative z-10 max-w-2xl bg-gradient-to-r from-slate-950/95 to-slate-900/90 backdrop-blur-md border-l-4 border-red-500 rounded-r-xl p-4 shadow-2xl space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-red-600 text-white font-black text-xs uppercase tracking-wider font-mono">
                  {formattedReference}
                </span>
                <span className="text-[10px] font-mono text-red-300 font-bold">
                  {selectedVersion.toUpperCase()}
                </span>
                <span className="text-[11px] text-slate-400 truncate">
                  • {sermonTopic}
                </span>
              </div>
              <p className="text-sm font-semibold text-white leading-snug line-clamp-3">
                "{scriptureText}"
              </p>
            </div>
          ) : (
            /* Fullscreen Slate Preview */
            <div className="relative z-10 m-auto max-w-xl text-center space-y-3 p-6 bg-slate-950/90 border border-red-500/40 rounded-2xl backdrop-blur-md shadow-2xl">
              <span className="px-3 py-1 rounded-full bg-red-600 text-white font-black text-xs uppercase tracking-wider font-mono shadow-md inline-block">
                {formattedReference} ({selectedVersion.toUpperCase()})
              </span>
              <p className="text-base font-serif italic text-white leading-relaxed">
                "{scriptureText}"
              </p>
              <div className="text-[11px] text-red-300 font-bold tracking-wider uppercase">
                {sermonTopic}
              </div>
            </div>
          )}
        </div>

        {/* Text Area to Edit Scripture & Sermon Title */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Scripture Text (Editable)
            </label>
            <textarea
              rows={3}
              value={scriptureText}
              onChange={(e) => setScriptureText(e.target.value)}
              className="w-full bg-[#0e172a] border border-[#1e293b] text-white text-xs p-2.5 rounded-xl focus:outline-none focus:border-red-500 leading-relaxed font-sans"
            />
          </div>

          <div className="space-y-2">
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Sermon Topic / Service Subtitle
              </label>
              <input
                type="text"
                value={sermonTopic}
                onChange={(e) => setSermonTopic(e.target.value)}
                className="w-full bg-[#0e172a] border border-[#1e293b] text-white text-xs px-3 py-2 rounded-xl focus:outline-none focus:border-red-500"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Speaker / Minister Name
              </label>
              <input
                type="text"
                value={speakerName}
                onChange={(e) => setSpeakerName(e.target.value)}
                className="w-full bg-[#0e172a] border border-[#1e293b] text-white text-xs px-3 py-2 rounded-xl focus:outline-none focus:border-red-500"
              />
            </div>
          </div>
        </div>

        {/* Bottom Bar: Notification & Direct Triggers */}
        <div className="flex items-center justify-between pt-3 border-t border-[#1b253b]">
          {lastPostedReference ? (
            <span className="flex items-center gap-1.5 text-xs text-emerald-400 font-bold">
              <Check className="w-4 h-4" />
              <span>Posted {lastPostedReference} to air successfully!</span>
            </span>
          ) : (
            <span className="text-xs text-slate-400">
              Ready to post {formattedReference}
            </span>
          )}

          <div className="flex items-center gap-2">
            <button
              onClick={() => handlePostScripture(false)}
              className="px-4 py-2 rounded-xl bg-[#131d35] hover:bg-[#1a2748] text-slate-200 text-xs font-bold uppercase tracking-wider border border-[#1e293b] cursor-pointer transition"
            >
              Add to Rundown
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
