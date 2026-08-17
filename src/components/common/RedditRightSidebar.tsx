import React from 'react';
import { Issue, Profile } from '../../types';
import {
  ShieldCheck,
  Flame,
  Award,
  Users,
  Building,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  MapPin,
  Sparkles,
  User,
  LogOut,
  Settings
} from 'lucide-react';

interface RedditRightSidebarProps {
  issues: Issue[];
  currentUser: Profile;
  onOpenCreateModal: () => void;
  onOpenDemoGuide: () => void;
  onSelectCategory: (cat: string) => void;
  onOpenMap?: () => void;
  onOpenProfileModal?: () => void;
}

export const RedditRightSidebar: React.FC<RedditRightSidebarProps> = ({
  issues,
  currentUser,
  onOpenCreateModal,
  onOpenDemoGuide,
  onSelectCategory,
  onOpenMap,
  onOpenProfileModal,
}) => {
  const totalIssues = issues.length;
  const resolvedCount = issues.filter(i => i.status === 'resolved').length;
  const criticalCount = issues.filter(i => i.priority_score >= 80).length;
  const inProgressCount = issues.filter(i => i.status === 'in_progress' || i.status === 'verified').length;

  const wardStats = [
    { name: 'Dharampeth (Zone 2)', sla: '94%', active: 4, color: 'text-emerald-600' },
    { name: 'Dhantoli (Zone 4)', sla: '88%', active: 6, color: 'text-amber-600' },
    { name: 'Laxmi Nagar (Zone 1)', sla: '96%', active: 2, color: 'text-emerald-600' },
    { name: 'Sitabuldi Central', sla: '85%', active: 8, color: 'text-[#EA580C]' },
    { name: 'Hanuman Nagar (Zone 3)', sla: '81%', active: 5, color: 'text-amber-600' },
  ];

  return (
    <aside className="w-80 shrink-0 hidden xl:flex flex-col gap-4 text-[#1A1A1A] select-none sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto pb-8 pl-1">
      {/* About Community Card */}
      <div className="bg-white rounded-2xl border border-[#E5E3DD] overflow-hidden shadow-2xs">
        {/* Banner Header */}
        <div className="h-14 bg-gradient-to-r from-[#EA580C] to-[#F97316] p-3 flex items-end">
          <span className="text-[11px] font-bold tracking-wider uppercase text-white/95 font-mono">
            Nagpur Municipal Portal
          </span>
        </div>

        <div className="p-4 pt-3 space-y-3">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#EA580C] to-[#F97316] flex items-center justify-center text-white text-base shadow-md border-2 border-white -mt-6">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 19C7 13 17 13 20 19" />
                <circle cx="12" cy="9" r="2.5" fill="currentColor" />
                <path d="M12 3.5V5.5M12 12.5V14.5M6.5 9H8.5M15.5 9H17.5" strokeWidth="1.8" />
              </svg>
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-[#1A1A1A]">SmartSetu Nagpur</h2>
              <p className="text-[11px] text-[#8A8A85] font-mono">Zero-Mile Civic Hub</p>
            </div>
          </div>

          <p className="text-xs text-[#595959] leading-relaxed">
            The civic monitoring network connecting 2.8M citizens with Nagpur Municipal Corporation engineers & zonal helplines.
          </p>

          <div className="grid grid-cols-2 gap-2 py-2 border-y border-[#E5E3DD] text-xs">
            <div>
              <div className="font-extrabold text-[#1A1A1A] text-sm">2.8M</div>
              <div className="text-[10px] text-[#8A8A85]">Nagpur Citizens</div>
            </div>
            <div>
              <div className="font-extrabold text-emerald-600 text-sm">
                {Math.round((resolvedCount / Math.max(1, totalIssues)) * 100)}%
              </div>
              <div className="text-[10px] text-[#8A8A85]">Resolution SLA</div>
            </div>
            <div>
              <div className="font-extrabold text-[#EA580C] text-sm">{inProgressCount}</div>
              <div className="text-[10px] text-[#8A8A85]">Under Resolution</div>
            </div>
            <div>
              <div className="font-extrabold text-red-600 text-sm">{criticalCount}</div>
              <div className="text-[10px] text-[#8A8A85]">Critical Hazards</div>
            </div>
          </div>

          <button
            onClick={onOpenCreateModal}
            className="w-full py-2.5 bg-[#EA580C] hover:bg-[#C2410C] active:scale-95 text-white font-bold text-xs rounded-full transition shadow-sm shadow-orange-500/20 flex items-center justify-center space-x-1.5 cursor-pointer"
          >
            <span>+ Report an Issue</span>
          </button>
        </div>
      </div>

      {/* Citizen Live GIS Radar Card */}
      <div className="bg-white rounded-2xl border border-[#E5E3DD] p-4 space-y-3 shadow-2xs">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-[#1A1A1A] uppercase tracking-wider flex items-center gap-1.5 font-mono">
            <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
            <span>Zero Mile GIS Radar</span>
          </h3>
          <span className="flex items-center space-x-1 text-[10px] text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Live Map</span>
          </span>
        </div>

        <p className="text-xs text-[#595959] leading-relaxed">
          Pinpoint and view active potholes, water breakdowns, and traffic alerts spatially across 10 Nagpur zones.
        </p>

        {onOpenMap && (
          <button
            onClick={onOpenMap}
            className="w-full py-2 bg-orange-50 hover:bg-orange-100 text-[#EA580C] border border-orange-200 font-bold text-xs rounded-xl transition flex items-center justify-center space-x-1.5 cursor-pointer shadow-2xs group"
          >
            <span>Explore Nagpur GIS Map</span>
            <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition" />
          </button>
        )}
      </div>

      {/* Live Ward Response Status */}
      <div className="bg-white rounded-2xl border border-[#E5E3DD] p-4 space-y-3 shadow-2xs">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-[#1A1A1A] uppercase tracking-wider flex items-center gap-1.5 font-mono">
            <TrendingUp className="w-3.5 h-3.5 text-[#EA580C]" />
            <span>NMC Ward Performance</span>
          </h3>
          <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 font-mono">
            Live SLA
          </span>
        </div>

        <div className="space-y-2">
          {wardStats.map((w, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between text-xs p-2 rounded-xl bg-[#FAF9F5] hover:bg-[#F4F3EE] transition border border-[#E5E3DD]"
            >
              <div className="min-w-0 pr-2">
                <p className="font-bold text-[#1A1A1A] truncate">{w.name}</p>
                <p className="text-[10px] text-[#8A8A85]">{w.active} active repairs</p>
              </div>
              <span className={`font-mono font-bold text-xs ${w.color}`}>
                {w.sla}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Profile Section in Footer / Sidebar (Replaces portal links and upper bar profile) */}
      <div
        onClick={onOpenProfileModal}
        className="bg-white rounded-2xl border border-[#E5E3DD] p-3.5 hover:border-[#EA580C]/40 hover:shadow-md transition cursor-pointer group shadow-2xs"
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#8A8A85] font-mono flex items-center gap-1">
            <User className="w-3 h-3 text-[#EA580C]" />
            <span>Active Profile</span>
          </span>
          <span className="text-[10px] text-[#EA580C] font-bold group-hover:underline flex items-center gap-0.5">
            <span>Edit / Logout</span>
            <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition" />
          </span>
        </div>

        <div className="flex items-center space-x-3 p-2 bg-[#FAF9F5] rounded-xl border border-[#E5E3DD] group-hover:bg-orange-50/40 transition">
          <div className="relative shrink-0">
            <img
              src={currentUser.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
              alt={currentUser.full_name}
              className="w-10 h-10 rounded-full object-cover ring-2 ring-[#E5E3DD] group-hover:ring-orange-300 transition"
            />
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white"></span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-[#1A1A1A] truncate group-hover:text-[#EA580C] transition">
              {currentUser.full_name}
            </p>
            <p className="text-[10px] text-[#8A8A85] font-mono truncate">
              u/{currentUser.full_name.toLowerCase().replace(/\s+/g, '_')}
            </p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span
                className={`text-[9px] font-bold font-mono px-1.5 py-0.2 rounded-full border ${
                  currentUser.role === 'official'
                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}
              >
                {currentUser.role === 'official' ? 'NMC Official' : 'Citizen'}
              </span>
              <span className="text-[10px] text-[#8A8A85] truncate">
                {currentUser.department || currentUser.ward || 'Nagpur'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};
