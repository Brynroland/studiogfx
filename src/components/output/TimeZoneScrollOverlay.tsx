import React, { useState, useEffect } from 'react';
import { formatUgandaTime } from '../../utils/ugandaTime';

export const TimeZoneScrollOverlay: React.FC = () => {
  const [currentTime, setCurrentTime] = useState<string>(() => {
    return formatUgandaTime(new Date());
  });

  // Ensure body and root background are strictly 100% transparent for OBS Studio browser source
  useEffect(() => {
    const prevBodyBg = document.body.style.backgroundColor;
    const prevHtmlBg = document.documentElement.style.backgroundColor;
    const prevBodyMargin = document.body.style.margin;
    const prevOverflow = document.body.style.overflow;

    document.body.style.backgroundColor = 'transparent';
    document.documentElement.style.backgroundColor = 'transparent';
    document.body.style.margin = '0';
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.backgroundColor = prevBodyBg;
      document.documentElement.style.backgroundColor = prevHtmlBg;
      document.body.style.margin = prevBodyMargin;
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Update clock automatically every minute in Africa/Kampala (Uganda) timezone, UTC+3
  // 12-hour format: HH:MM AM/PM (e.g. 10:56 AM). No seconds, no date, no city, no extra text.
  useEffect(() => {
    const updateClock = () => {
      const timeStr = formatUgandaTime(new Date());
      setCurrentTime((prev) => (prev !== timeStr ? timeStr : prev));
    };

    updateClock();
    const clockInterval = setInterval(updateClock, 1000);
    return () => clearInterval(clockInterval);
  }, []);

  return (
    <div
      id="time-overlay"
      style={{
        backgroundColor: 'transparent',
      }}
      className="fixed inset-0 w-full h-full flex items-center justify-center p-6 select-none pointer-events-none"
    >
      {/* 
        Clean Broadcast Time Display:
        NO city, NO boxes, NO cards, NO borders, NO icons, NO background
        12-hour format: hours and minutes only, AM/PM (e.g. 10:56 AM)
      */}
      <div
        style={{
          textShadow: '0 2px 10px rgba(0, 0, 0, 0.9), 0 4px 20px rgba(0, 0, 0, 0.75)',
        }}
        className="flex flex-col items-center justify-center text-center font-sans tracking-tight"
      >
        <div
          id="broadcast-clock-time"
          className="text-white font-black text-6xl sm:text-7xl md:text-8xl lg:text-9xl leading-none drop-shadow-2xl"
          style={{
            fontFamily: "'JetBrains Mono', 'Plus Jakarta Sans', monospace, sans-serif",
            fontVariantNumeric: 'tabular-nums',
            letterSpacing: '0.03em',
          }}
        >
          {currentTime}
        </div>
      </div>
    </div>
  );
};
