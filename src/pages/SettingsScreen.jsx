import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronRight,
  Info,
  ShieldCheck,
  Star,
  Share2,
  Sparkles,
  DownloadCloud,
  HardDrive,
  CheckCircle2,
  Lock,
  FileText,
  X,
  ExternalLink,
} from 'lucide-react';
import { AppHeader } from '../components/AppHeader';
import { PageContainer } from '../components/PageContainer';
import { CustomModal } from '../components/CustomModal';
import { useDocuments } from '../context/DocumentContext';
import { AppReviewService } from '../services/appReviewService';
import { AppUpdateService } from '../services/appUpdateService';
import { useAppVersion } from '../hooks/useAppVersion';
import { MonetizationSettings } from '../components/MonetizationSettings';
import { DocoraLogo } from '../components/DocoraLogo';

export function SettingsScreen() {
  const navigate = useNavigate();
  const { documents, showToast } = useDocuments();
  const version = useAppVersion();

  // Dialog states
  const [isRatingModalOpen, setIsRatingModalOpen] = useState(false);
  const [userRating, setUserRating] = useState(5);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const [updateStatus, setUpdateStatus] = useState(null);

  // 1. Handle In-App Review
  const handleRateUsClick = () => {
    setIsRatingModalOpen(true);
  };

  const submitRating = async () => {
    setIsRatingModalOpen(false);
    showToast('Opening Google Play review...');
    await AppReviewService.requestAppReview();
  };

  // 2. Handle Share App
  const handleShareApp = async () => {
    const shareData = {
      title: 'Docora - All Your Documents, One Place',
      text: 'Check out Docora by Apexora Technologies — read, manage & organize all your documents easily in one place.',
      url: 'https://play.google.com/store/apps/details?id=studio.optify.pdfreader',
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        showToast('App shared successfully');
      } catch (err) {
        if (err.name !== 'AbortError') {
          copyShareLink();
        }
      }
    } else {
      copyShareLink();
    }
  };

  const copyShareLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(
        'https://play.google.com/store/apps/details?id=studio.optify.pdfreader'
      );
      showToast('Play Store link copied to clipboard');
    } else {
      showToast('Sharing link: https://play.google.com/store/apps/details?id=studio.optify.pdfreader');
    }
  };

  // 3. Handle Inline / In-App Update
  const handleCheckUpdate = async () => {
    setIsCheckingUpdate(true);
    setIsUpdateModalOpen(true);
    setUpdateStatus(null);

    // Short simulated delay for smooth user feedback
    setTimeout(async () => {
      const result = await AppUpdateService.checkAndStartUpdate();
      setIsCheckingUpdate(false);
      setUpdateStatus(result);
    }, 700);
  };

  return (
    <PageContainer hasBottomNav className="settings-page px-4">
      {/* Sticky Header */}
      <AppHeader
        title="Settings"
        subtitle="Preferences &amp; App Information"
        showBack={true}
        onBack={() => navigate('/home')}
      />

      {/* App Branding Card */}
      <div
        style={{ background: 'linear-gradient(135deg, #101B33 0%, #1E3A8A 100%)' }}
        className="mt-3 mb-6 p-5 rounded-3xl text-white shadow-[0_12px_28px_rgba(16,27,51,0.22)] border border-blue-400/20 relative overflow-hidden"
      >
        <div className="relative z-10 flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shrink-0 shadow-inner overflow-hidden">
            <DocoraLogo size={56} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-black text-white tracking-tight leading-tight drop-shadow-xs">
              Docora
            </h2>
            <p className="text-xs text-blue-200 font-semibold mt-0.5">
              All Your Documents, One Place
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-2.5">
              <span className="whitespace-nowrap px-3 py-0.5 rounded-full bg-white/20 text-white text-[11px] font-bold tracking-wider">
                {version ? `v${version}` : 'Version unavailable'}
              </span>
              <span className="whitespace-nowrap px-3 py-0.5 rounded-full bg-blue-500/20 border border-blue-300/30 text-blue-200 text-[11px] font-bold flex items-center gap-1.5">
                <ShieldCheck size={12} className="text-blue-200" />
                <span>Offline reading</span>
              </span>
            </div>
          </div>
        </div>

        {/* Decorative background glow circles */}
        <div className="absolute -bottom-10 -right-10 w-36 h-36 rounded-full bg-white/10 pointer-events-none filter blur-xl" />
        <div className="absolute top-0 right-1/4 w-20 h-20 rounded-full bg-blue-400/10 pointer-events-none filter blur-lg" />
      </div>

      <div className="settings-grid">
      <MonetizationSettings />

      {/* Section 1: Information & Legal */}
      <section className="mb-5">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider px-2 mb-2">
          Information &amp; Legal
        </h3>
        <div className="bg-white rounded-3xl border border-teal-900/5 shadow-xs divide-y divide-slate-100 overflow-hidden">
          {/* About Us */}
          <button
            type="button"
            onClick={() => navigate('/settings/about')}
            className="w-full flex items-center justify-between p-4 hover:bg-slate-50 active:bg-slate-100 transition-colors text-left"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-teal-50 text-primary flex items-center justify-center shrink-0">
                <Info size={19} />
              </div>
              <div>
                <span className="text-sm font-bold text-slate-800 block leading-snug">
                  About Us
                </span>
                <span className="text-[11px] text-slate-500 block">
                  Version, developer details &amp; features
                </span>
              </div>
            </div>
            <ChevronRight size={18} className="text-slate-400 shrink-0" />
          </button>

          {/* Privacy Policy */}
          <button
            type="button"
            onClick={() => navigate('/settings/privacy')}
            className="w-full flex items-center justify-between p-4 hover:bg-slate-50 active:bg-slate-100 transition-colors text-left"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <ShieldCheck size={19} />
              </div>
              <div>
                <span className="text-sm font-bold text-slate-800 block leading-snug">
                  Privacy Policy
                </span>
                <span className="text-[11px] text-slate-500 block">
                  Zero cloud storage, offline data protection
                </span>
              </div>
            </div>
            <ChevronRight size={18} className="text-slate-400 shrink-0" />
          </button>
        </div>
      </section>

      {/* Section 2: Engagement & Sharing */}
      <section className="mb-5">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider px-2 mb-2">
          Engagement &amp; Sharing
        </h3>
        <div className="bg-white rounded-3xl border border-teal-900/5 shadow-xs divide-y divide-slate-100 overflow-hidden">
          {/* Rate Us (In-App Review) */}
          <button
            type="button"
            onClick={handleRateUsClick}
            className="w-full flex items-center justify-between p-4 hover:bg-slate-50 active:bg-slate-100 transition-colors text-left"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
                <Star size={19} className="fill-amber-400 stroke-amber-500" />
              </div>
              <div>
                <span className="text-sm font-bold text-slate-800 block leading-snug">
                  Rate Us
                </span>
                <span className="text-[11px] text-slate-500 block">
                  Review on Google Play Store
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-slate-400">
              <span className="text-[11px] text-amber-600 font-semibold bg-amber-50 px-2 py-0.5 rounded-full">
                5.0 ★
              </span>
              <ChevronRight size={18} />
            </div>
          </button>

          {/* Share App */}
          <button
            type="button"
            onClick={handleShareApp}
            className="w-full flex items-center justify-between p-4 hover:bg-slate-50 active:bg-slate-100 transition-colors text-left"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Share2 size={19} />
              </div>
              <div>
                <span className="text-sm font-bold text-slate-800 block leading-snug">
                  Share App
                </span>
                <span className="text-[11px] text-slate-500 block">
                  Recommend to friends and colleagues
                </span>
              </div>
            </div>
            <ChevronRight size={18} className="text-slate-400 shrink-0" />
          </button>
        </div>
      </section>

      {/* Section 3: Updates & App Maintenance */}
      <section className="mb-5">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider px-2 mb-2">
          Updates &amp; Maintenance
        </h3>
        <div className="bg-white rounded-3xl border border-teal-900/5 shadow-xs divide-y divide-slate-100 overflow-hidden">
          {/* Check for Updates (Inline Install) */}
          <button
            type="button"
            onClick={handleCheckUpdate}
            className="w-full flex items-center justify-between p-4 hover:bg-slate-50 active:bg-slate-100 transition-colors text-left"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                <DownloadCloud size={19} />
              </div>
              <div>
                <span className="text-sm font-bold text-slate-800 block leading-snug">
                  Check for Updates
                </span>
                <span className="text-[11px] text-slate-500 block">
                  Google Play inline update installer
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="whitespace-nowrap text-[11px] font-semibold text-slate-500">{version ? `v${version}` : 'Version unavailable'}</span>
              <ChevronRight size={18} className="text-slate-400" />
            </div>
          </button>
        </div>
      </section>

      {/* Section 4: Storage & Security Summary */}
      <section className="mb-6">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider px-2 mb-2">
          Storage &amp; Privacy Architecture
        </h3>
        <div className="bg-white rounded-3xl border border-teal-900/5 shadow-xs p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 text-slate-600 font-medium">
              <HardDrive size={16} className="text-primary" />
              <span>Private Documents Stored</span>
            </span>
            <span className="font-bold text-slate-800">{documents.length} files</span>
          </div>

          <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
            <span className="flex items-center gap-2 text-slate-600 font-medium">
              <Lock size={16} className="text-emerald-600" />
              <span>Device Access Mode</span>
            </span>
            <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full text-[10px]">
              Scoped SAF Only
            </span>
          </div>

          <div className="p-3 bg-teal-50/60 rounded-2xl text-[11px] text-slate-600 leading-relaxed border border-teal-100/50">
            Docora does not request full device storage permissions. Only documents explicitly picked or opened by you are kept in your private app sandbox.
          </div>
        </div>
      </section>

      </div>
      {/* Footer copyright */}
      <div className="text-center text-[11px] text-slate-400 py-2">
        <p>Docora • by Apexora Technologies</p>
      </div>

      {/* Rating & Review Dialog */}
      <CustomModal
        isOpen={isRatingModalOpen}
        onClose={() => setIsRatingModalOpen(false)}
        position="center"
        title="Enjoying Docora?"
      >
        <div className="text-center pt-1 pb-2">
          <p className="text-xs text-slate-600 mb-4">
            Your feedback helps us keep Docora 100% free, offline, and continuously improved.
          </p>

          {/* Star selector */}
          <div className="flex items-center justify-center gap-2 mb-6">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setUserRating(star)}
                className="p-1 text-amber-400 hover:scale-110 active:scale-95 transition-all"
                aria-label={`Rate ${star} star`}
              >
                <Star
                  size={32}
                  className={star <= userRating ? 'fill-amber-400 stroke-amber-500' : 'text-slate-200 stroke-slate-300'}
                />
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsRatingModalOpen(false)}
              className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 active:scale-95 transition-all"
            >
              Maybe Later
            </button>
            <button
              type="button"
              onClick={submitRating}
              className="flex-1 py-2.5 px-4 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-dark active:scale-95 transition-all shadow-sm"
            >
              Submit Rating
            </button>
          </div>
        </div>
      </CustomModal>

      {/* Update Check Modal */}
      <CustomModal
        isOpen={isUpdateModalOpen}
        onClose={() => setIsUpdateModalOpen(false)}
        position="center"
        title="App Updates"
      >
        <div className="text-center pt-2 pb-2">
          {isCheckingUpdate ? (
            <div className="py-6 flex flex-col items-center">
              <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mb-3 animate-spin">
                <Sparkles size={24} />
              </div>
              <p className="text-xs font-bold text-slate-800">Checking Google Play...</p>
              <p className="text-[11px] text-slate-500 mt-1">Connecting to inline install manager</p>
            </div>
          ) : (
            <div>
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3 shadow-xs">
                <CheckCircle2 size={30} />
              </div>
              <h4 className="text-sm font-bold text-slate-800">
                Update Check
              </h4>
              <p className="text-xs text-slate-500 mt-1 mb-4 leading-relaxed">
                {updateStatus?.message}
              </p>

              <div className="p-3 bg-slate-50 rounded-xl text-[11px] text-slate-600 text-left mb-5 space-y-1">
                <div className="flex justify-between">
                  <span>Current Version:</span>
                  <span className="font-bold text-slate-800">{version || 'Unavailable'}</span>
                </div>
                <div className="flex justify-between">
                  <span>Engine:</span>
                  <span className="font-bold text-slate-800">Capacitor 7 Native</span>
                </div>
                <div className="flex justify-between">
                  <span>Channel:</span>
                  <span className="font-bold text-emerald-700">Google Play Production</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsUpdateModalOpen(false)}
                  className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 active:scale-95 transition-all"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => AppUpdateService.openStoreListing()}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-dark active:scale-95 transition-all flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <span>Play Store</span>
                  <ExternalLink size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      </CustomModal>
    </PageContainer>
  );
}
