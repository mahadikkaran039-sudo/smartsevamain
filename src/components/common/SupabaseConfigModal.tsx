import React, { useState, useEffect } from 'react';
import {
  Database,
  CheckCircle2,
  AlertCircle,
  Code2,
  Copy,
  Check,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  X,
  UploadCloud,
  Layers,
  Sparkles,
  Info
} from 'lucide-react';
import {
  getSupabaseUrl,
  getSupabaseAnonKey,
  setSupabaseConfig,
  testSupabaseConnection,
  SupabaseDiagnostics,
  isSupabaseConfigured
} from '../../lib/supabase';
import { civicService } from '../../services/civicService';

interface SupabaseConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfigSaved?: () => void;
}

export const SupabaseConfigModal: React.FC<SupabaseConfigModalProps> = ({
  isOpen,
  onClose,
  onConfigSaved,
}) => {
  const [urlInput, setUrlInput] = useState(getSupabaseUrl());
  const [anonKeyInput, setAnonKeyInput] = useState(getSupabaseAnonKey());
  const [testing, setTesting] = useState(false);
  const [pushing, setPushing] = useState(false);
  const [diagnostics, setDiagnostics] = useState<SupabaseDiagnostics | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'status' | 'sql'>('status');

  useEffect(() => {
    if (isOpen) {
      setUrlInput(getSupabaseUrl());
      setAnonKeyInput(getSupabaseAnonKey());
      handleTestConnection();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTestConnection = async () => {
    setTesting(true);
    setStatusMessage(null);
    try {
      const result = await testSupabaseConnection();
      setDiagnostics(result);
      if (result.canConnect && result.issuesTableOk) {
        setStatusMessage({
          type: 'success',
          text: `Connected! Found ${result.totalIssuesCount ?? 0} issues in your Supabase database.`,
        });
      } else if (result.canConnect && !result.issuesTableOk) {
        setStatusMessage({
          type: 'info',
          text: 'Connected to Supabase project, but the "issues" table is missing. Click "SQL Schema" tab to copy and run it.',
        });
      } else if (!result.isConfigured) {
        setStatusMessage({
          type: 'error',
          text: 'Please enter your Supabase project Anon Key below.',
        });
      } else {
        setStatusMessage({
          type: 'error',
          text: result.message || 'Could not connect to Supabase. Please verify your Anon Key.',
        });
      }
    } catch (e: any) {
      setStatusMessage({ type: 'error', text: e?.message || 'Connection test failed' });
    } finally {
      setTesting(false);
    }
  };

  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = urlInput.trim();
    const cleanKey = anonKeyInput.trim();

    if (!cleanKey) {
      setStatusMessage({ type: 'error', text: 'Please enter your Supabase Anon Key' });
      return;
    }

    setSupabaseConfig(cleanUrl, cleanKey);
    await handleTestConnection();
    await civicService.syncWithSupabase();

    if (onConfigSaved) onConfigSaved();
  };

  const handlePushAllToSupabase = async () => {
    if (!isSupabaseConfigured()) {
      setStatusMessage({ type: 'error', text: 'Please configure and save your Anon Key first.' });
      return;
    }

    setPushing(true);
    setStatusMessage({ type: 'info', text: 'Syncing all civic issues and records to Supabase...' });

    try {
      const result = await civicService.pushAllToSupabase();
      if (result.success) {
        setStatusMessage({
          type: 'success',
          text: `Success! Synced ${result.syncedCount} issues to your Supabase "issues" table.`,
        });
        await handleTestConnection();
      } else {
        setStatusMessage({
          type: 'error',
          text: `Sync error: ${result.error || 'Check if the tables exist in Supabase'}.`,
        });
      }
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err?.message || 'Failed to push to Supabase' });
    } finally {
      setPushing(false);
    }
  };

  const copySqlSchema = () => {
    const sql = `-- SMARTSETU CIVIC GRIEVANCE PLATFORM SCHEMA
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS public.profiles (
  id TEXT PRIMARY KEY,
  role TEXT NOT NULL DEFAULT 'citizen' CHECK (role IN ('citizen', 'official', 'admin')),
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  department TEXT,
  ward TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.issues (
  id TEXT PRIMARY KEY,
  reporter_id TEXT NOT NULL,
  reporter_name TEXT NOT NULL,
  reporter_avatar TEXT,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'other',
  status TEXT NOT NULL DEFAULT 'reported' CHECK (status IN ('reported', 'verified', 'in_progress', 'resolved', 'rejected')),
  latitude DOUBLE PRECISION NOT NULL DEFAULT 21.1458,
  longitude DOUBLE PRECISION NOT NULL DEFAULT 79.0882,
  address_text TEXT DEFAULT 'Nagpur, Maharashtra',
  media_url TEXT,
  media_type TEXT DEFAULT 'image' CHECK (media_type IN ('image', 'video')),
  tagged_users JSONB DEFAULT '[]'::jsonb,
  ai_category TEXT,
  ai_severity NUMERIC DEFAULT 5,
  ai_urgency NUMERIC DEFAULT 5,
  ai_impact NUMERIC DEFAULT 5,
  ai_summary TEXT,
  ai_reasoning TEXT,
  priority_score NUMERIC DEFAULT 50,
  verified_by TEXT,
  verified_by_name TEXT,
  resolved_by TEXT,
  resolved_by_name TEXT,
  rejected_reason TEXT,
  likes_count INTEGER DEFAULT 0,
  comments_count INTEGER DEFAULT 0,
  pins_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.comments (
  id TEXT PRIMARY KEY,
  issue_id TEXT NOT NULL REFERENCES public.issues(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  user_name TEXT NOT NULL,
  user_avatar TEXT,
  user_role TEXT DEFAULT 'citizen',
  body TEXT NOT NULL,
  tagged_users JSONB DEFAULT '[]'::jsonb,
  reply_to_user TEXT,
  likes_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.official_updates (
  id TEXT PRIMARY KEY,
  issue_id TEXT NOT NULL REFERENCES public.issues(id) ON DELETE CASCADE,
  official_id TEXT NOT NULL,
  official_name TEXT NOT NULL,
  official_department TEXT,
  update_type TEXT NOT NULL CHECK (update_type IN ('status_change', 'response', 'resolution_proof')),
  new_status TEXT,
  message TEXT,
  proof_media_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  issue_id TEXT,
  issue_title TEXT,
  type TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.official_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all profile access" ON public.profiles FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all issues access" ON public.issues FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all comments access" ON public.comments FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all updates access" ON public.official_updates FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all notifications access" ON public.notifications FOR ALL USING (true) WITH CHECK (true);`;

    navigator.clipboard.writeText(sql);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2500);
  };

  const isConnected = diagnostics?.canConnect && diagnostics?.issuesTableOk;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in text-[#1A1A1A]">
      <div className="bg-white rounded-3xl border border-[#E5E3DD] w-full max-w-2xl max-h-[90vh] flex flex-col p-6 shadow-2xl space-y-4 animate-card-in">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5E3DD] pb-3 shrink-0">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-[#EA580C] to-[#F97316] text-white flex items-center justify-center shadow-xs">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-black text-base text-[#1A1A1A]">Supabase Database Sync</h3>
                <span
                  className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    isConnected
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                    }`}
                  ></span>
                  <span>{isConnected ? 'Sync Active' : 'Setup Required'}</span>
                </span>
              </div>
              <p className="text-xs text-[#8A8A85] font-mono truncate">
                Target: https://vjuszrslenuqqhihkecl.supabase.co
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F4F3EE] hover:bg-[#EDECE6] flex items-center justify-center text-[#595959] hover:text-[#1A1A1A] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="grid grid-cols-2 p-1 bg-[#FAF9F5] border border-[#E5E3DD] rounded-xl text-xs font-bold shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('status')}
            className={`py-1.5 rounded-lg transition cursor-pointer flex items-center justify-center space-x-1.5 ${
              activeTab === 'status'
                ? 'bg-white text-[#EA580C] shadow-2xs border border-[#E5E3DD]'
                : 'text-[#595959] hover:text-[#1A1A1A]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Connection & Key Settings</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('sql')}
            className={`py-1.5 rounded-lg transition cursor-pointer flex items-center justify-center space-x-1.5 ${
              activeTab === 'sql'
                ? 'bg-white text-[#EA580C] shadow-2xs border border-[#E5E3DD]'
                : 'text-[#595959] hover:text-[#1A1A1A]'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>SQL Schema Migration</span>
          </button>
        </div>

        {/* Status Message Alert */}
        {statusMessage && (
          <div
            className={`p-3 rounded-2xl text-xs flex items-start space-x-2 border shrink-0 ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : statusMessage.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-800'
                : 'bg-blue-50 border-blue-200 text-blue-800'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : statusMessage.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            ) : (
              <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            )}
            <span className="font-medium">{statusMessage.text}</span>
          </div>
        )}

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          {activeTab === 'status' ? (
            <>
              {/* Instructions Guide */}
              <div className="p-3.5 bg-gradient-to-r from-orange-50/70 to-amber-50/70 rounded-2xl border border-orange-200/80 text-xs text-[#1A1A1A] space-y-1.5">
                <div className="flex items-center space-x-1.5 font-bold text-[#EA580C]">
                  <Sparkles className="w-4 h-4" />
                  <span>How to connect your Supabase database:</span>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-[11.5px] text-[#4B5563] pl-1">
                  <li>
                    Open your project: <a href="https://supabase.com/dashboard/project/vjuszrslenuqqhihkecl" target="_blank" rel="noreferrer" className="text-[#EA580C] underline font-medium inline-flex items-center gap-0.5">Project Dashboard <ExternalLink className="w-3 h-3" /></a>
                  </li>
                  <li>
                    Go to <strong>Project Settings</strong> (gear icon) → <strong>API</strong>.
                  </li>
                  <li>
                    Copy the <strong>anon public key</strong> (starts with <code className="bg-white px-1 py-0.5 rounded border border-[#E5E3DD] text-[#EA580C] font-mono">eyJh...</code>) and paste it below.
                  </li>
                  <li>
                    Run the SQL Schema from the <strong>SQL Schema</strong> tab to create the <code className="bg-white px-1 py-0.5 rounded border border-[#E5E3DD] font-mono">issues</code> table.
                  </li>
                </ol>
              </div>

              {/* Form to enter/update Anon Key */}
              <form onSubmit={handleSaveCredentials} className="space-y-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#1A1A1A]">
                    Supabase Project URL
                  </label>
                  <input
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://vjuszrslenuqqhihkecl.supabase.co"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E5E3DD] bg-[#FAF9F5] text-xs font-mono text-[#1A1A1A] focus:outline-hidden focus:border-[#EA580C] focus:bg-white transition"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-[#1A1A1A]">
                      Supabase Anon / Public API Key
                    </label>
                    <a
                      href="https://supabase.com/dashboard/project/vjuszrslenuqqhihkecl/settings/api"
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] font-bold text-[#EA580C] hover:underline flex items-center space-x-1"
                    >
                      <span>Find Key in Dashboard</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <input
                    type="text"
                    value={anonKeyInput}
                    onChange={(e) => setAnonKeyInput(e.target.value)}
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E5E3DD] bg-[#FAF9F5] text-xs font-mono text-[#1A1A1A] focus:outline-hidden focus:border-[#EA580C] focus:bg-white transition"
                    required
                  />
                </div>

                <div className="flex items-center space-x-2 pt-1">
                  <button
                    type="submit"
                    className="flex-1 py-2 px-4 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-bold text-xs flex items-center justify-center space-x-1.5 transition cursor-pointer shadow-xs"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Save & Connect Key</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleTestConnection}
                    disabled={testing}
                    className="py-2 px-4 rounded-xl border border-[#E5E3DD] hover:bg-[#FAF9F5] text-xs font-bold text-[#1A1A1A] flex items-center space-x-1.5 transition cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin text-[#EA580C]' : ''}`} />
                    <span>{testing ? 'Testing...' : 'Test Connection'}</span>
                  </button>
                </div>
              </form>

              {/* Database Tables Readiness Cards */}
              <div className="pt-2 border-t border-[#E5E3DD] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#8A8A85] uppercase tracking-wider font-mono">
                    Supabase Database Tables Status
                  </span>
                  {diagnostics?.canConnect && (
                    <span className="text-[11px] font-bold text-emerald-600">
                      ● Live Database Reachable
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2.5 bg-[#FAF9F5] border border-[#E5E3DD] rounded-xl flex items-center justify-between text-xs">
                    <span className="font-mono font-medium text-[#1A1A1A]">public.issues</span>
                    {diagnostics?.issuesTableOk ? (
                      <span className="inline-flex items-center space-x-1 text-emerald-600 font-bold text-[11px]">
                        <Check className="w-3.5 h-3.5" />
                        <span>Ready ({diagnostics.totalIssuesCount ?? 0} rows)</span>
                      </span>
                    ) : (
                      <span className="text-amber-600 font-bold text-[11px]">Not Found</span>
                    )}
                  </div>

                  <div className="p-2.5 bg-[#FAF9F5] border border-[#E5E3DD] rounded-xl flex items-center justify-between text-xs">
                    <span className="font-mono font-medium text-[#1A1A1A]">public.profiles</span>
                    {diagnostics?.profilesTableOk ? (
                      <span className="inline-flex items-center space-x-1 text-emerald-600 font-bold text-[11px]">
                        <Check className="w-3.5 h-3.5" />
                        <span>Ready</span>
                      </span>
                    ) : (
                      <span className="text-amber-600 font-bold text-[11px]">Pending SQL</span>
                    )}
                  </div>
                </div>

                {/* Bulk Push Button */}
                <div className="p-3 bg-[#FAF9F5] border border-[#E5E3DD] rounded-2xl flex items-center justify-between mt-2">
                  <div>
                    <p className="text-xs font-bold text-[#1A1A1A]">Sync All Local Grievances to Supabase</p>
                    <p className="text-[11px] text-[#8A8A85]">
                      Push all active civic reports, triage ratings, and comments to your Supabase tables.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handlePushAllToSupabase}
                    disabled={pushing || !diagnostics?.canConnect}
                    className="py-2 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center space-x-1.5 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-xs shrink-0"
                  >
                    <UploadCloud className={`w-3.5 h-3.5 ${pushing ? 'animate-bounce' : ''}`} />
                    <span>{pushing ? 'Uploading...' : 'Push All Issues'}</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            /* SQL Schema Tab */
            <div className="space-y-3">
              <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 text-amber-900 text-xs flex items-start space-x-2">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Instructions to create tables:</p>
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    1. Copy the SQL code below.<br />
                    2. Go to <a href="https://supabase.com/dashboard/project/vjuszrslenuqqhihkecl/sql" target="_blank" rel="noreferrer" className="underline font-bold">Supabase SQL Editor <ExternalLink className="w-3 h-3 inline" /></a>.<br />
                    3. Paste and click <strong>Run</strong>.
                  </p>
                </div>
              </div>

              <div className="bg-[#1A1A1A] text-emerald-400 p-3.5 rounded-2xl font-mono text-[10.5px] leading-relaxed max-h-60 overflow-y-auto border border-neutral-800">
                <pre className="whitespace-pre-wrap select-all">{`CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS public.profiles (
  id TEXT PRIMARY KEY,
  role TEXT NOT NULL DEFAULT 'citizen' CHECK (role IN ('citizen', 'official', 'admin')),
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  department TEXT,
  ward TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.issues (
  id TEXT PRIMARY KEY,
  reporter_id TEXT NOT NULL,
  reporter_name TEXT NOT NULL,
  reporter_avatar TEXT,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'other',
  status TEXT NOT NULL DEFAULT 'reported' CHECK (status IN ('reported', 'verified', 'in_progress', 'resolved', 'rejected')),
  latitude DOUBLE PRECISION NOT NULL DEFAULT 21.1458,
  longitude DOUBLE PRECISION NOT NULL DEFAULT 79.0882,
  address_text TEXT DEFAULT 'Nagpur, Maharashtra',
  media_url TEXT,
  media_type TEXT DEFAULT 'image' CHECK (media_type IN ('image', 'video')),
  tagged_users JSONB DEFAULT '[]'::jsonb,
  ai_category TEXT,
  ai_severity NUMERIC DEFAULT 5,
  ai_urgency NUMERIC DEFAULT 5,
  ai_impact NUMERIC DEFAULT 5,
  ai_summary TEXT,
  ai_reasoning TEXT,
  priority_score NUMERIC DEFAULT 50,
  verified_by TEXT,
  verified_by_name TEXT,
  resolved_by TEXT,
  resolved_by_name TEXT,
  rejected_reason TEXT,
  likes_count INTEGER DEFAULT 0,
  comments_count INTEGER DEFAULT 0,
  pins_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.comments (
  id TEXT PRIMARY KEY,
  issue_id TEXT NOT NULL REFERENCES public.issues(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  user_name TEXT NOT NULL,
  user_avatar TEXT,
  user_role TEXT DEFAULT 'citizen',
  body TEXT NOT NULL,
  tagged_users JSONB DEFAULT '[]'::jsonb,
  reply_to_user TEXT,
  likes_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.official_updates (
  id TEXT PRIMARY KEY,
  issue_id TEXT NOT NULL REFERENCES public.issues(id) ON DELETE CASCADE,
  official_id TEXT NOT NULL,
  official_name TEXT NOT NULL,
  official_department TEXT,
  update_type TEXT NOT NULL CHECK (update_type IN ('status_change', 'response', 'resolution_proof')),
  new_status TEXT,
  message TEXT,
  proof_media_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  issue_id TEXT,
  issue_title TEXT,
  type TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.official_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all profile access" ON public.profiles FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all issues access" ON public.issues FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all comments access" ON public.comments FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all updates access" ON public.official_updates FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all notifications access" ON public.notifications FOR ALL USING (true) WITH CHECK (true);`}</pre>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-[#8A8A85]">Full schema in <code className="text-[#EA580C]">/supabase_schema.sql</code></span>
                <button
                  type="button"
                  onClick={copySqlSchema}
                  className="py-2 px-4 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-bold text-xs flex items-center space-x-2 transition cursor-pointer shadow-xs"
                >
                  {copiedSql ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Copied to Clipboard!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy Complete SQL</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end pt-2 border-t border-[#E5E3DD] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="py-2 px-5 rounded-xl bg-[#F4F3EE] hover:bg-[#EDECE6] font-bold text-xs text-[#1A1A1A] transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
