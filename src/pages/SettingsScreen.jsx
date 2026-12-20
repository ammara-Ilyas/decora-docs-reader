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
import { DecoraLogo } from '../components/DecoraLogo';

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
      title: 'Decora Docs Reader',
      text: 'Decora Docs Reader by Apexora Technologies — Your Documents, Organized.',
      url: 'https://play.google.com/store/apps/details?id=com.apexoratechnologies.docora',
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
        'https://play.google.com/store/apps/details?id=com.apexoratechnologies.docora'
      );
      showToast('Play Store link copied to clipboard');
    } else {
      showToast('Sharing link: https://play.google.com/store/apps/details?id=com.apexoratechnologies.docora');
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

      <div
        className="settings-brand-card"
        style={{ background: 'linear-gradient(135deg, #101B33 0%, #1E3A8A 100%)' }}
      >
        <div className="settings-brand-logo">
          <DecoraLogo size={56} />
        </div>
        <div className="min-w-0 flex-1">
          <h2>Decora Docs Reader</h2>
          <p>Your Documents, Organized.</p>
          <div className="settings-brand-badges">
            <span>{version ? `v${version}` : 'Version unavailable'}</span>
            <span><ShieldCheck size={12} /> Offline reading</span>
          </div>
        </div>
      </div>

      <div className="settings-unified-list">
        <h3 className="settings-section-label">Settings</h3>
        <div className="settings-grid-card">
          {/* Rate Us (In-App Review) */}
          <button
            type="button"
            onClick={handleRateUsClick}
            className="settings-grid-link"
          >
            <div className="settings-grid-icon bg-amber-50 text-amber-500">
              <Star size={18} className="fill-amber-400 stroke-amber-500" />
            </div>
            <div className="settings-grid-copy">
              <span>Rate Us</span>
              <small>Google Play Store · 5.0 ★</small>
            </div>
            <ChevronRight size={17} />
          </button>

          {/* Share App */}
          <button
            type="button"
            onClick={handleShareApp}
            className="settings-grid-link"
          >
            <div className="settings-grid-icon bg-blue-50 text-blue-600">
              <Share2 size={18} />
            </div>
            <div className="settings-grid-copy">
              <span>Share App</span>
              <small>Recommend to friends</small>
            </div>
            <ChevronRight size={17} />
          </button>

          <button
            type="button"
            onClick={handleCheckUpdate}
            className="settings-grid-link"
          >
            <div className="settings-grid-icon bg-purple-50 text-purple-600">
              <DownloadCloud size={18} />
            </div>
            <div className="settings-grid-copy">
              <span>Check for Updates</span>
              <small>{version ? `Google Play · v${version}` : 'Google Play update check'}</small>
            </div>
            <ChevronRight size={17} />
          </button>

          <button
            type="button"
            onClick={() => navigate('/settings/about')}
            className="settings-grid-link"
          >
            <div className="settings-grid-icon bg-teal-50 text-primary">
              <Info size={18} />
            </div>
            <div className="settings-grid-copy">
              <span>About Us</span>
              <small>App features &amp; developer</small>
            </div>
            <ChevronRight size={17} />
          </button>

          <button
            type="button"
            onClick={() => navigate('/settings/privacy')}
            className="settings-grid-link"
          >
            <div className="settings-grid-icon bg-emerald-50 text-emerald-600">
              <ShieldCheck size={18} />
            </div>
            <div className="settings-grid-copy">
              <span>Privacy Policy</span>
              <small>Data, storage &amp; services</small>
            </div>
            <ChevronRight size={17} />
          </button>
        </div>

        <MonetizationSettings />

        <h3 className="settings-section-label">Storage &amp; Privacy</h3>
        <div className="settings-unified-card settings-storage-card">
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
            Decora Docs Reader does not request full device storage permissions. Documents you import or open are stored in the app's private storage.
          </div>
        </div>

      </div>
      {/* Footer copyright */}
      <div className="text-center text-[11px] text-slate-400 py-2">
        <p>Decora Docs Reader • by Apexora Technologies</p>
      </div>

      {/* Rating & Review Dialog */}
      <CustomModal
        isOpen={isRatingModalOpen}
        onClose={() => setIsRatingModalOpen(false)}
        position="center"
        title="Enjoying Decora Docs Reader?"
      >
        <div className="text-center pt-1 pb-2">
          <p className="text-xs text-slate-600 mb-4">
            Your feedback helps Apexora Technologies improve Decora Docs Reader.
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
