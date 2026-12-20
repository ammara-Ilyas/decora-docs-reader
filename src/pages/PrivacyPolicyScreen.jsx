import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, FileText, Lock, HardDrive, Globe, Trash2, Mail, ArrowUpRight } from 'lucide-react';
import { AppHeader } from '../components/AppHeader';
import { PageContainer } from '../components/PageContainer';

const sections = [
  {
    icon: FileText,
    title: 'Documents you choose',
    content: 'All Docs accesses documents you select, open, or share with the app. On Android, the system file picker and sharing controls determine which files the app can access. The app does not request broad access to scan your device storage.',
  },
  {
    icon: HardDrive,
    title: 'Storage on your device',
    content: 'Documents you import may be copied into app-private storage. Document details and preferences are also stored locally to provide features such as your library. Documents are processed on your device rather than uploaded to Optify Studio for viewing.',
  },
  {
    icon: Lock,
    title: 'Information and security',
    content: 'All Docs does not require an account to read documents. Android’s app sandbox helps protect app-private data from other apps. Keep your device and operating system secure, as no storage system can guarantee absolute security.',
  },
  {
    icon: Globe,
    title: 'External services and sharing',
    content: 'All Docs uses Google AdMob to show ads, including optional rewarded ads. Google and its partners may collect identifiers, IP address, device information and ad interaction data to provide, measure and personalize ads where permitted. Use Advertising privacy options in Settings where available to manage choices. Google Play processes in-app purchases and may collect transaction and device information under its own privacy policy. Opening Google Play, sharing a link, visiting our website or contacting us may also use the internet. If you email us, we receive the information you choose to send.',
  },
  {
    icon: Trash2,
    title: 'Your choices',
    content: 'You can remove documents from your library using the app. Removing an imported copy does not necessarily remove the original file or copies stored elsewhere. Uninstalling the app removes its local app data from the device; system or cloud backups may be subject to your device settings.',
  },
];

export function PrivacyPolicyScreen() {
  const navigate = useNavigate();

  return (
    <PageContainer hasBottomNav className="settings-detail-page px-4">
      <AppHeader
        title="Privacy Policy"
        subtitle="How All Docs handles your information"
        showBack={true}
        onBack={() => navigate('/settings')}
      />

      <div
        style={{ background: 'linear-gradient(135deg, #0F172A 0%, #1D4ED8 100%)' }}
        className="mt-3 mb-5 p-5 rounded-3xl text-white shadow-[0_12px_28px_rgba(16,27,51,0.2)] border border-blue-400/20"
      >
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
            <ShieldCheck size={25} className="text-blue-300" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-teal-200">Your privacy matters</p>
            <h2 className="text-lg font-black tracking-tight leading-tight mt-1">Your documents, on your device.</h2>
            <p className="text-xs text-teal-100 leading-relaxed mt-2">A clear guide to how All Docs by Optify Studio handles your information.</p>
          </div>
        </div>
      </div>

      <div className="mb-5 px-1">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Privacy at a glance</h3>
        <p className="text-xs text-slate-600 leading-relaxed mt-2">Read your documents locally, choose the files you want to open, and stay in control of your library.</p>
      </div>

      <div className="space-y-3">
        {sections.map(({ icon: Icon, title, content }, index) => (
          <section key={title} className="bg-white p-4 rounded-2xl border border-teal-900/5 shadow-xs">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-teal-50 text-primary flex items-center justify-center shrink-0">
                <Icon size={18} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-teal-600 uppercase tracking-wider">{String(index + 1).padStart(2, '0')} / Privacy</p>
                <h3 className="text-sm font-bold text-slate-800 mt-0.5">{title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed mt-2">{content}</p>
              </div>
            </div>
          </section>
        ))}
      </div>

      <section className="mt-5 p-4 rounded-2xl bg-teal-50 border border-teal-100">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-white text-primary flex items-center justify-center shrink-0">
            <Mail size={18} />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-800">Questions about privacy?</h3>
            <p className="text-xs text-slate-600 leading-relaxed mt-1">Contact Optify Studio and we’ll be happy to help.</p>
            <a href="mailto:info@optify.studio" className="inline-flex items-center gap-1 text-xs font-bold text-primary mt-3 break-all">
              info@optify.studio <ArrowUpRight size={14} className="shrink-0" />
            </a>
          </div>
        </div>
      </section>
    </PageContainer>
  );
}
