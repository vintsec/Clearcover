import React from 'react';
import { HeartPulse, Plus, Database, BookOpen, BarChart3, Layers, Settings, Eye, Download } from 'lucide-react';

export type ActiveTab = 'workspace' | 'how-it-works' | 'insights';

export interface CaseOption {
  id: string;
  label: string;
}

interface TopNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  cases: CaseOption[];
  selectedCaseId: string;
  onSelectCase: (caseId: string) => void;
  onNewCase: () => void;
  isFirestoreConnected: boolean;
  onOpenSettings?: () => void;
  onOpenLivePreview?: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onSelectTab,
  cases,
  selectedCaseId,
  onSelectCase,
  onNewCase,
  isFirestoreConnected,
  onOpenSettings,
  onOpenLivePreview,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Brand + Persistence Badge */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm">
              <HeartPulse className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-base font-semibold tracking-tight text-slate-900">
                CarePulse &amp; ClaimShield
              </span>
              <span className="block text-xs text-slate-500">
                Care Companion &amp; Claim Resolution
              </span>
            </div>
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
              isFirestoreConnected
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            <Database className="h-3.5 w-3.5" />
            {isFirestoreConnected ? 'Firestore Connected' : 'Local Cache'}
          </span>
        </div>

        {/* Navigation Tabs */}
        <nav aria-label="Primary" className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => onSelectTab('workspace')}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition sm:flex-initial ${
              activeTab === 'workspace'
                ? 'bg-white text-teal-900 shadow-xs font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="h-4 w-4" />
            Workspace
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('how-it-works')}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition sm:flex-initial ${
              activeTab === 'how-it-works'
                ? 'bg-white text-teal-900 shadow-xs font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            How It Works
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('insights')}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition sm:flex-initial ${
              activeTab === 'insights'
                ? 'bg-white text-teal-900 shadow-xs font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            Insurer Insights
          </button>
        </nav>

        {/* Case Switcher & Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select active case"
            value={selectedCaseId}
            onChange={(e) => onSelectCase(e.target.value)}
            className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 shadow-2xs focus:border-teal-600 focus:outline-none sm:max-w-xs"
          >
            {(cases || []).map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onNewCase}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-sm font-medium text-white shadow-2xs transition hover:bg-teal-800"
          >
            <Plus className="h-4 w-4" />
            <span>New Case</span>
          </button>

          {onOpenLivePreview && (
            <button
              type="button"
              onClick={onOpenLivePreview}
              title="Live Preview Embed (As-Is)"
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 hover:text-teal-900"
            >
              <Eye className="h-4 w-4 text-teal-700" />
              <span className="hidden sm:inline">Preview</span>
            </button>
          )}

          <a
            href="/carepulse-claimshield-source.tar.gz"
            download="carepulse-claimshield-source.tar.gz"
            title="Download Full Source Code Archive"
            className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 hover:text-teal-900"
          >
            <Download className="h-4 w-4 text-teal-700" />
            <span className="hidden sm:inline">Source</span>
          </a>

          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              title="Settings & API Key"
              className="inline-flex shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-600 transition hover:bg-slate-100 hover:text-teal-900"
            >
              <Settings className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
