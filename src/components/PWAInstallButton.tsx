import React, { useState } from 'react';
import { Smartphone, Download, X, Share2, PlusSquare, Check, Sparkles, WifiOff } from 'lucide-react';
import { usePWAInstall, useOnlineStatus } from '../hooks/usePWAInstall';
import anayaAvatar from '../assets/images/anaya_photo_avatar_1791184222230.jpg';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showModal, setShowModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // If already installed and running in standalone mode on mobile phone, suppress button
  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      const installed = await install();
      if (!installed) {
        setShowModal(true);
      }
    } else {
      setShowModal(true);
    }
  };

  const copyAppUrl = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  return (
    <>
      {/* Install Button in Header */}
      <button
        onClick={handleInstallClick}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-emerald-500/20 to-teal-500/20 hover:from-emerald-500/30 hover:to-teal-500/30 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 hover:border-emerald-500 transition-all cursor-pointer shadow-xs"
        title="Phone me Install karein (Install App on Phone)"
      >
        <Smartphone className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
        <span className="hidden sm:inline">Phone me Install</span>
        <span className="sm:hidden">Install</span>
      </button>

      {/* Mobile Install Guide Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl max-w-md w-full p-6 shadow-2xl relative">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-neutral-200 dark:border-neutral-800">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <img
                    src={anayaAvatar}
                    alt="ANAYA AI"
                    className="w-11 h-11 rounded-2xl object-cover ring-2 ring-emerald-500/50 shadow-md"
                  />
                  <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 ring-2 ring-neutral-900" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
                    Phone me Install karein
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 font-semibold border border-emerald-500/30">
                      PWA App
                    </span>
                  </h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Bina Play Store ke direct phone ki home screen par
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Body */}
            <div className="py-4 space-y-4">
              {/* Direct 1-Click Install Button if supported by browser */}
              {isInstallable && (
                <button
                  onClick={async () => {
                    await install();
                    setShowModal(false);
                  }}
                  className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-bold text-sm shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 hover:opacity-95 transition-opacity cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Abhi Install Karein (1-Click)</span>
                </button>
              )}

              {/* Step-by-Step Instructions */}
              <div className="p-4 rounded-2xl bg-neutral-100 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-800 space-y-3">
                <div className="text-xs font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>
                    {isIOS ? 'iPhone / iPad (iOS Safari) me kaise karein:' : 'Android Phone (Chrome) me kaise karein:'}
                  </span>
                </div>

                {isIOS ? (
                  <ol className="text-xs text-neutral-600 dark:text-neutral-300 space-y-2 list-decimal list-inside leading-relaxed">
                    <li>
                      Safari browser me neeche <strong className="text-cyan-500">Share</strong> (<Share2 className="w-3.5 h-3.5 inline mx-0.5 text-cyan-400" />) button par tap karein.
                    </li>
                    <li>
                      Menu me neeche scroll karke <strong className="text-emerald-500">"Add to Home Screen"</strong> (<PlusSquare className="w-3.5 h-3.5 inline mx-0.5 text-emerald-400" />) chunein.
                    </li>
                    <li>
                      Upar daayein kone me <strong>"Add"</strong> par tap karein — ANAYA AI aapke iPhone par app ki tarah install ho jayegi!
                    </li>
                  </ol>
                ) : (
                  <ol className="text-xs text-neutral-600 dark:text-neutral-300 space-y-2 list-decimal list-inside leading-relaxed">
                    <li>
                      Mobile Chrome browser me upar daayein kone me <strong className="text-cyan-500">तीन डॉट्स (⋮ Menu)</strong> par tap karein.
                    </li>
                    <li>
                      Menu me <strong className="text-emerald-500">"Install app"</strong> ya <strong className="text-emerald-500">"Add to Home screen"</strong> option par click karein.
                    </li>
                    <li>
                      Pop-up me <strong>"Install"</strong> par click karein — app seedhe aapke phone ke app drawer me jud jayegi.
                    </li>
                  </ol>
                )}
              </div>

              {/* Features list when installed */}
              <div className="grid grid-cols-2 gap-2 text-[11px] text-neutral-600 dark:text-neutral-400">
                <div className="flex items-center gap-1.5 p-2 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/50 dark:border-neutral-800/50">
                  <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>Full-Screen Native Feel</span>
                </div>
                <div className="flex items-center gap-1.5 p-2 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/50 dark:border-neutral-800/50">
                  <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>Superfast Loading</span>
                </div>
                <div className="flex items-center gap-1.5 p-2 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/50 dark:border-neutral-800/50">
                  <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>Offline Cache Support</span>
                </div>
                <div className="flex items-center gap-1.5 p-2 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/50 dark:border-neutral-800/50">
                  <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>Zero Storage Space</span>
                </div>
              </div>

              {/* Share / Copy link for phone */}
              <div className="pt-2">
                <button
                  onClick={copyAppUrl}
                  className="w-full py-2 px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-xs font-semibold text-neutral-700 dark:text-neutral-200 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="text-emerald-500 font-bold">App Link Copied! Phone me paste karein</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Phone ke liye App Link Copy karein</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Footer */}
            <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 flex justify-end">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-1.5 rounded-xl text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 text-white px-3.5 py-2 text-xs font-semibold shadow-xl border border-amber-400/40 animate-pulse">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>Offline Mode — Cached data is being used.</span>
    </div>
  );
};
