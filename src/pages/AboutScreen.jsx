import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  ShieldCheck,
  Zap,
  Lock,
  Layers,
  Sparkles,
  Smartphone,
  CheckCircle2,
  Heart,
  Globe,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import { AppHeader } from '../components/AppHeader';
import { PageContainer } from '../components/PageContainer';
import { useAppVersion } from '../hooks/useAppVersion';

export function AboutScreen() {
  const navigate = useNavigate();
  const version = useAppVersion();

  return (
    <PageContainer hasBottomNav className="settings-detail-page px-4">
      {/* Sticky Header */}
      <AppHeader
        title="About Us"
        subtitle="About All Docs &amp; Developer Information"
        showBack={true}
        onBack={() => navigate('/settings')}
      />

      {/* App Logo & Intro Card */}
      <div
        style={{ background: 'linear-gradient(180deg, #EFF6FF 0%, #FFFFFF 100%)' }}
        className="mt-3 mb-6 p-6 rounded-3xl border border-blue-100 shadow-[0_8px_24px_rgba(16,27,51,0.08)] text-center flex flex-col items-center"
      >
        <div className="w-16 h-16 rounded-3xl bg-[#101B33] text-white flex items-center justify-center shadow-md mb-3 border border-white/20">
          <FileText size={36} strokeWidth={2.4} />
        </div>

        <h2 className="text-xl font-black text-slate-900 tracking-tight">
          All Docs
        </h2>
        <p className="text-xs font-semibold text-primary uppercase tracking-wider mt-0.5">
          Document Reader &amp; Manager
        </p>

        <div className="flex items-center gap-2 mt-3">
          <span className="px-3 py-1 rounded-full bg-teal-100 text-teal-800 text-xs font-bold">
            {version ? `Version ${version}` : 'Version unavailable'}
          </span>
          <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold flex items-center gap-1">
            <CheckCircle2 size={13} />
            Production Ready
          </span>
        </div>

        <p className="text-xs text-slate-600 mt-4 max-w-sm leading-relaxed">
          All Docs is a document reader for Android. It opens PDF, Word, Excel, PowerPoint, and photo documents on your device. Optional advertising and Google Play purchases use internet services.
        </p>
      </div>

      {/* Core Architectural Pillars */}
      <section className="mb-6 space-y-3">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider px-2">
          Key Features &amp; Architecture
        </h3>

        <div className="bg-white p-4 rounded-2xl border border-teal-900/5 shadow-xs flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
            <FileText size={20} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-800">
              Universal Document Support
            </h4>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              Native file associations for PDF (.pdf), Microsoft Word (.doc, .docx), Excel spreadsheets (.xls, .xlsx), PowerPoint slides (.ppt, .pptx), and high-resolution images (.jpg, .jpeg, .png).
            </p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-teal-900/5 shadow-xs flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-primary flex items-center justify-center shrink-0">
            <Zap size={20} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-800">
              Offline document viewing
            </h4>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              Documents open from local storage. Advertising, purchases and some external services require an internet connection.
            </p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-teal-900/5 shadow-xs flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Lock size={20} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-800">
              Storage Access Framework (SAF)
            </h4>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              We never ask for broad file scanning permissions (<code className="text-[10px] bg-slate-100 px-1 py-0.5 rounded">MANAGE_EXTERNAL_STORAGE</code>). Only documents you explicitly choose or open with All Docs are kept in your app-private sandbox.
            </p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-teal-900/5 shadow-xs flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Layers size={20} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-800">
              Stream-Based Private Storage
            </h4>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              Built with 16KB chunked native stream copying. Handles massive reports and multi-page books without exhausting your phone's memory.
            </p>
          </div>
        </div>
      </section>

      <section className="mb-6 space-y-3">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider px-2">
          Developer &amp; Contact
        </h3>
        <div className="bg-white p-4 rounded-2xl border border-teal-900/5 shadow-xs space-y-3">
          <div>
            <h4 className="text-sm font-bold text-slate-800">Optify Studio</h4>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Software engineering studio building web and mobile apps, AI automation, and cloud solutions.
            </p>
          </div>
          <div className="space-y-3 text-xs text-slate-600">
            <a href="https://optify.studio" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-primary font-semibold">
              <Globe size={16} className="shrink-0" /> optify.studio
            </a>
            <a href="mailto:info@optify.studio" className="flex items-center gap-2 text-primary font-semibold">
              <Mail size={16} className="shrink-0" /> info@optify.studio
            </a>
            <a href="tel:+923184988291" className="flex items-center gap-2 text-primary font-semibold">
              <Phone size={16} className="shrink-0" /> +92-318-4988291
            </a>
            <p className="flex items-start gap-2 leading-relaxed">
              <MapPin size={16} className="shrink-0" />
              <span>RM Centre, opp. Mukhtar A Sheikh, Shah Rukn-e-Alam, Multan, Pakistan</span>
            </p>
          </div>
        </div>
      </section>

      {/* Team & Copyright */}
      <div className="text-center p-4 rounded-2xl bg-teal-50/50 border border-teal-100/60 text-xs text-slate-600">
        <div className="flex items-center justify-center gap-1.5 font-bold text-slate-800 mb-1">
          <span>Crafted with</span>
          <Heart size={14} className="fill-red-500 text-red-500" />
          <span>for offline productivity</span>
        </div>
        <p className="text-[11px] text-slate-500">
          Copyright &copy; 2026 Optify Studio. All rights reserved.
        </p>
      </div>
    </PageContainer>
  );
}
