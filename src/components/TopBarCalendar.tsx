import React, { useState, useEffect } from 'react';
import { Calendar, Clock, Sparkles } from 'lucide-react';

export const TopBarCalendar: React.FC = () => {
  const [currentDate, setCurrentDate] = useState<Date>(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDate(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const dayNamesHi = [
    'रविवार (Sunday)',
    'सोमवार (Monday)',
    'मंगलवार (Tuesday)',
    'बुधवार (Wednesday)',
    'गुरुवार (Thursday)',
    'शुक्रवार (Friday)',
    'शनिवार (Saturday)',
  ];

  const monthNamesHi = [
    'जनवरी',
    'फ़रवरी',
    'मार्च',
    'अप्रैल',
    'मई',
    'जून',
    'जुलाई',
    'अगस्त',
    'सितंबर',
    'अक्टूबर',
    'नवंबर',
    'दिसंबर',
  ];

  const hinduMonths = [
    'पौष - माघ',
    'माघ - फाल्गुन',
    'फाल्गुन - चैत्र',
    'चैत्र - वैशाख',
    'वैशाख - ज्येष्ठ',
    'ज्येष्ठ - आषाढ़',
    'आषाढ़ - श्रावण',
    'श्रावण - भाद्रपद',
    'भाद्रपद - आश्विन',
    'आश्विन - कार्तिक',
    'कार्तिक - मार्गशीर्ष',
    'मार्गशीर्ष - पौष',
  ];

  const dayStr = dayNamesHi[currentDate.getDay()];
  const dateNum = String(currentDate.getDate()).padStart(2, '0');
  const monthStr = monthNamesHi[currentDate.getMonth()];
  const yearNum = currentDate.getFullYear();
  const hinduMonthApprox = hinduMonths[currentDate.getMonth()];

  const timeStr = currentDate.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  // Vikram Samvat calculation:
  // Chaitra Shukla Pratipada generally falls around March 22 - April 15.
  const isAfterChaitra =
    currentDate.getMonth() > 2 ||
    (currentDate.getMonth() === 2 && currentDate.getDate() >= 22);
  const vikramSamvatNum = yearNum + (isAfterChaitra ? 57 : 56);

  const devanagariDigits = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  const vikramSamvatDev = String(vikramSamvatNum)
    .split('')
    .map((c) => devanagariDigits[Number(c)] || c)
    .join('');

  return (
    <div className="w-full bg-neutral-100/90 dark:bg-neutral-900/90 border-b border-neutral-200 dark:border-neutral-800/80 px-3 sm:px-6 py-1.5 flex items-center justify-between text-xs backdrop-blur-md shadow-inner text-neutral-700 dark:text-neutral-300 overflow-x-auto no-scrollbar gap-3 shrink-0 transition-colors">
      {/* Left: Day & Gregorian Date */}
      <div className="flex items-center gap-2 sm:gap-3 whitespace-nowrap">
        <div className="flex items-center gap-1.5 text-neutral-800 dark:text-neutral-200 font-medium">
          <Calendar className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
          <span className="font-semibold text-cyan-700 dark:text-cyan-300">{dayStr}</span>
        </div>

        <span className="text-neutral-300 dark:text-neutral-700 hidden sm:inline">|</span>

        {/* Date, Month, Year */}
        <div className="flex items-center gap-1 text-neutral-700 dark:text-neutral-300">
          <span className="font-bold text-neutral-900 dark:text-neutral-100">{dateNum}</span>
          <span>{monthStr}</span>
          <span className="font-semibold text-neutral-500 dark:text-neutral-400">{yearNum}</span>
        </div>
      </div>

      {/* Middle/Center: Vikram Samvat (Sanskrit/Hindi Traditional Hindu Era) */}
      <div className="flex items-center gap-2 whitespace-nowrap bg-amber-500/10 border border-amber-500/30 px-2.5 py-0.5 rounded-full text-amber-800 dark:text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.15)]">
        <Sparkles className="w-3 h-3 text-amber-600 dark:text-amber-400 animate-pulse shrink-0" />
        <span className="font-bold tracking-wide">
          विक्रम संवत {vikramSamvatDev}
        </span>
        <span className="text-[10px] text-amber-700 dark:text-amber-400/80 font-medium hidden md:inline">
          (VS {vikramSamvatNum} • {hinduMonthApprox})
        </span>
      </div>

      {/* Right: Live Ticking Real-Time Clock */}
      <div className="flex items-center gap-2 whitespace-nowrap">
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white dark:bg-neutral-950/80 border border-neutral-300 dark:border-neutral-800/80 text-cyan-700 dark:text-cyan-300 font-mono text-[11px] sm:text-xs shadow-xs">
          <Clock className="w-3 h-3 text-cyan-600 dark:text-cyan-400 animate-pulse shrink-0" />
          <span className="font-bold">{timeStr}</span>
          <span className="text-[9px] px-1 py-0.2 rounded bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-400 font-sans border border-cyan-300 dark:border-cyan-800/50">
            IST
          </span>
        </div>
      </div>
    </div>
  );
};
