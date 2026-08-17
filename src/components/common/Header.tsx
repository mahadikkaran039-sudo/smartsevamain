import React, { useState, useRef, useEffect } from 'react';
import { Profile, Issue } from '../../types';
import {
  Sparkles,
  Bell,
  CheckCircle2,
  MapPin,
  Flame,
  Layers,
  ChevronDown,
  Activity,
  Compass,
  Building,
  RotateCcw,
  BookOpen,
  UserCheck,
  Users,
  Plus,
  Search,
  MessageSquare,
  Menu,
  X,
  Shield,
  HelpCircle,
  TrendingUp,
  FileText,
  Bookmark,
  Radio,
  Phone,
  ShieldCheck,
  ChevronRight,
  Navigation,
  ArrowUpRight,
  LogOut,
  HeartHandshake,
  User,
  Mail,
  Calendar,
  Award
} from 'lucide-react';
import { civicService } from '../../services/civicService';

interface HeaderProps {
  currentUser: Profile;
  allProfiles: Profile[];
  issues?: Issue[];
  onUserChange: (userId: string) => void;
  onQuickRoleSwitch: (role: 'citizen' | 'official') => void;
  activeView: 'feed' | 'map' | 'official' | 'my_tasks' | 'analytics';
  onViewChange: (view: 'feed' | 'map' | 'official' | 'my_tasks' | 'analytics') => void;
  onOpenCreateModal: () => void;
  onOpenDemoGuide: () => void;
  onResetData: () => void;
  onSelectIssueById: (issueId: string) => void;
  selectedCategory?: string;
  onSelectCategory?: (cat: string) => void;
  activeFeedTab?: string;
  onSelectFeedTab?: (tab: 'all' | 'mine' | 'pinned' | 'resolved') => void;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  onLogout?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  allProfiles,
  issues = [],
  onUserChange,
  onQuickRoleSwitch,
  activeView,
  onViewChange,
  onOpenCreateModal,
  onOpenDemoGuide,
  onResetData,
  onSelectIssueById,
  selectedCategory = 'all',
  onSelectCategory,
  activeFeedTab = 'all',
  onSelectFeedTab,
  searchQuery = '',
  onSearchChange,
  onLogout
}) => {
  const [showNotifs, setShowNotifs] = useState(false);
  const [showRightDropdown, setShowRightDropdown] = useState(false);
  const notifications = civicService.getNotifications();
  const unreadCount = notifications.filter(n => !n.is_read).length;

  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        // Handled by individual backdrop or buttons
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAllRead = () => {
    civicService.markAllNotificationsRead();
  };

  const isOfficial = currentUser.role === 'official';

  const myReportsCount = issues.filter(i => i.reporter_id === currentUser.id).length;
  const pinnedCount = issues.filter(i => i.is_pinned_by_me).length;
  const resolvedCount = issues.filter(i => i.status === 'resolved').length;
  const criticalCount = issues.filter(i => i.priority_score >= 80).length;
  const inProgressCount = issues.filter(i => i.status === 'in_progress' || i.status === 'verified').length;

  const subreddits = [
    { id: 'all', name: 'c/NagpurAll', icon: '🏛️', desc: 'All City Grievances' },
    { id: 'road', name: 'c/NagpurRoads', icon: '🚧', desc: 'Potholes & Infra' },
    { id: 'water', name: 'c/WaterSanitation', icon: '💧', desc: 'Water & Drainage' },
    { id: 'garbage', name: 'c/SwachhNagpur', icon: '🗑️', desc: 'Garbage Hotspots' },
    { id: 'streetlight', name: 'c/StreetlightsNGP', icon: '💡', desc: 'Electrical & Poles' },
    { id: 'traffic', name: 'c/NagpurTraffic', icon: '🚦', desc: 'Jams & Signals' },
    { id: 'public_safety', name: 'c/NagpurSafety', icon: '🚨', desc: 'Public Hazards' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E5E3DD] text-[#1A1A1A] transition-colors shadow-xs w-full max-w-full">
      {/* Mobile Backdrop for dropdowns */}
      {(showNotifs || showRightDropdown) && (
        <div
          className="fixed inset-0 bg-black/25 z-40 sm:hidden backdrop-blur-2xs"
          onClick={() => {
            setShowNotifs(false);
            setShowRightDropdown(false);
          }}
        />
      )}

      <div className="max-w-[1600px] mx-auto px-2 sm:px-6">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-1.5 sm:gap-3">
          {/* Left: Name & Social Services Helping Hands Logo */}
          <div className="flex items-center space-x-1.5 sm:space-x-3 shrink-0">
            <button
              onClick={() => {
                onViewChange('feed');
                if (onSelectCategory) onSelectCategory('all');
                if (onSelectFeedTab) onSelectFeedTab('all');
              }}
              className="flex items-center space-x-1.5 sm:space-x-2.5 group focus:outline-hidden cursor-pointer"
            >
              {/* Social Services & Community Helping Hands Emblem */}
              <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-[#EA580C] to-[#F97316] flex items-center justify-center text-white shadow-sm shadow-orange-500/20 group-hover:scale-105 transition shrink-0">
                <HeartHandshake className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
              </div>

              <div className="flex items-baseline space-x-1">
                <span className="text-base sm:text-xl font-black tracking-tight text-[#1A1A1A] font-sans">
                  Smart<span className="text-[#EA580C]">Setu</span>
                </span>
                <span className="hidden xs:inline-block text-[10px] sm:text-[11px] font-bold text-[#EA580C] font-mono px-1 sm:px-1.5 py-0.2 sm:py-0.5 rounded-full bg-orange-50 border border-orange-200">
                  Nagpur
                </span>
              </div>
            </button>
          </div>

          {/* Center Navigation: Feed, GIS Map, and Officer Desk (officer) / My Tasks (citizen) */}
          <nav className="hidden md:flex items-center space-x-1 bg-[#FAF9F5] p-1 rounded-full border border-[#E5E3DD]">
            <button
              onClick={() => {
                onViewChange('feed');
                if (onSelectCategory) onSelectCategory('all');
                if (onSelectFeedTab) onSelectFeedTab('all');
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer ${
                activeView === 'feed'
                  ? 'bg-[#EA580C] text-white shadow-xs'
                  : 'text-[#666666] hover:text-[#1A1A1A] hover:bg-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Feed</span>
            </button>

            <button
              onClick={() => onViewChange('map')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer ${
                activeView === 'map'
                  ? 'bg-[#EA580C] text-white shadow-xs'
                  : 'text-[#666666] hover:text-[#1A1A1A] hover:bg-white'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>GIS Map</span>
            </button>

            {isOfficial ? (
              <button
                onClick={() => onViewChange('official')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer ${
                  activeView === 'official'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-[#666666] hover:text-[#1A1A1A] hover:bg-white'
                }`}
              >
                <Building className="w-3.5 h-3.5" />
                <span>Officer Desk</span>
              </button>
            ) : (
              <button
                onClick={() => onViewChange('my_tasks')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer ${
                  activeView === 'my_tasks'
                    ? 'bg-[#EA580C] text-white shadow-xs'
                    : 'text-[#666666] hover:text-[#1A1A1A] hover:bg-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>My Tasks</span>
                {myReportsCount > 0 && (
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold ${
                    activeView === 'my_tasks' ? 'bg-white/20 text-white' : 'bg-orange-100 text-[#EA580C]'
                  }`}>
                    {myReportsCount}
                  </span>
                )}
              </button>
            )}
          </nav>

          {/* Right Side: Report Hazard, Notification, and Consolidated Tools Dropdown (NO profile button in top bar) */}
          <div className="flex items-center space-x-1.5 sm:space-x-2.5 shrink-0">
            {/* 1. Report Hazard Button */}
            <button
              onClick={onOpenCreateModal}
              className="flex items-center space-x-1 sm:space-x-1.5 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full bg-[#EA580C] hover:bg-[#C2410C] active:scale-95 text-white font-bold text-xs sm:text-sm transition shadow-sm shadow-orange-500/20 cursor-pointer shrink-0"
              title="Report Civic Hazard"
            >
              <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
              <span className="hidden sm:inline">Report Hazard</span>
              <span className="sm:hidden">Report</span>
            </button>

            {/* 2. Notification Bell & Dropdown */}
            <div className="relative shrink-0">
              <button
                onClick={() => {
                  setShowNotifs(!showNotifs);
                  setShowRightDropdown(false);
                }}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#F4F3EE] hover:bg-[#EDECE6] flex items-center justify-center text-[#4B5563] hover:text-[#1A1A1A] transition relative border border-[#E5E3DD] cursor-pointer"
                title="Notifications"
              >
                <Bell className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 sm:w-4 sm:h-4 bg-[#EA580C] text-white text-[9px] sm:text-[10px] font-black rounded-full flex items-center justify-center shadow-xs">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifs && (
                <div className="fixed inset-x-3 top-16 sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-2 w-auto sm:w-96 max-w-[calc(100vw-24px)] bg-white border border-[#E5E3DD] rounded-2xl shadow-2xl z-50 overflow-hidden animate-card-in overscroll-contain touch-pan-y max-h-[calc(100dvh-5rem)] sm:max-h-[80vh] flex flex-col">
                  <div className="p-3 sm:p-3.5 border-b border-[#E5E3DD] flex items-center justify-between bg-[#FAF9F5] shrink-0">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-sm text-[#1A1A1A]">Notifications</span>
                      {unreadCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-orange-100 text-[#EA580C] border border-orange-200 text-[10px] font-bold">
                          {unreadCount} new
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllRead}
                        className="text-xs text-[#EA580C] hover:underline font-bold cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="overflow-y-auto overscroll-contain touch-pan-y divide-y divide-[#F0EFEA] flex-1 max-h-[60vh] sm:max-h-80">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-[#8A8A85]">
                        No new notifications
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => {
                            if (n.issue_id) onSelectIssueById(n.issue_id);
                            setShowNotifs(false);
                          }}
                          className={`p-3 text-xs transition cursor-pointer hover:bg-[#F4F3EE] flex items-start space-x-2.5 ${
                            !n.is_read ? 'bg-orange-50/60 font-semibold text-[#1A1A1A]' : 'text-[#595959]'
                          }`}
                        >
                          <div className="w-2 h-2 rounded-full bg-[#EA580C] mt-1.5 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="line-clamp-2">{n.message}</p>
                            <span className="text-[10px] text-[#8A8A85] mt-1 block font-mono">
                              {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* 3. CONSOLIDATED NAGPUR HUB DROPDOWN */}
            <div className="relative shrink-0">
              <button
                onClick={() => {
                  setShowRightDropdown(!showRightDropdown);
                  setShowNotifs(false);
                }}
                className={`flex items-center space-x-1 sm:space-x-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-full border text-xs font-bold transition cursor-pointer shrink-0 ${
                  showRightDropdown
                    ? 'bg-[#1A1A1A] text-white border-[#1A1A1A] shadow-sm'
                    : 'bg-[#F4F3EE] hover:bg-[#EDECE6] text-[#1A1A1A] border-[#E5E3DD]'
                }`}
                title="Open Nagpur Hub"
              >
                <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#EA580C]" />
                <span className="hidden sm:inline">Nagpur Hub</span>
                <ChevronDown className={`w-3 h-3 sm:w-3.5 sm:h-3.5 transition-transform duration-200 ${showRightDropdown ? 'rotate-180' : ''}`} />
              </button>

              {/* Consolidated Right-Side Dropdown Menu */}
              {showRightDropdown && (
                <div
                  ref={dropdownRef}
                  className="fixed inset-x-3 top-16 sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-2 w-auto sm:w-[380px] max-w-[calc(100vw-24px)] max-h-[calc(100dvh-5rem)] sm:max-h-[85vh] bg-white border border-[#E5E3DD] rounded-3xl shadow-2xl z-50 overflow-y-auto overscroll-contain touch-pan-y divide-y divide-[#F0EFEA] animate-card-in text-[#1A1A1A]"
                >
                  {/* GOVERNMENT ONLY: NMC Civic Hazards Triage Overview */}
                  {isOfficial && (
                    <div className="p-3.5 sm:p-4 bg-gradient-to-br from-indigo-50 via-slate-50 to-orange-50/30">
                      <div className="flex items-center justify-between mb-2.5">
                        <div className="flex items-center space-x-2">
                          <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-xs">
                            <Building className="w-4 h-4" />
                          </div>
                          <div>
                            <h3 className="text-xs font-black text-[#1A1A1A] uppercase tracking-wider font-mono">
                              NMC Hazards Overview
                            </h3>
                            <span className="text-[10px] text-[#8A8A85] block font-mono">Official Triage Stream</span>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-indigo-100 border border-indigo-200 text-indigo-700 text-[10px] font-bold font-mono">
                          GOVERNMENT
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5 font-mono text-center mb-2.5">
                        <div className="bg-white rounded-xl p-2 border border-red-100 shadow-2xs">
                          <div className="text-[9px] text-gray-500 font-bold uppercase">Critical</div>
                          <div className="text-sm font-black text-red-600">{criticalCount}</div>
                        </div>
                        <div className="bg-white rounded-xl p-2 border border-amber-100 shadow-2xs">
                          <div className="text-[9px] text-gray-500 font-bold uppercase">In Progress</div>
                          <div className="text-sm font-black text-amber-600">{inProgressCount}</div>
                        </div>
                        <div className="bg-white rounded-xl p-2 border border-emerald-100 shadow-2xs">
                          <div className="text-[9px] text-gray-500 font-bold uppercase">Resolved</div>
                          <div className="text-sm font-black text-emerald-600">{resolvedCount}</div>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          onViewChange('official');
                          setShowRightDropdown(false);
                        }}
                        className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs font-bold rounded-xl transition flex items-center justify-center space-x-1.5 shadow-2xs cursor-pointer"
                      >
                        <Building className="w-3.5 h-3.5" />
                        <span>Open Officer Triage Desk</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {/* YOUR GRIEVANCES STATUS TABS */}
                  <div className="p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="px-1 text-[10px] font-extrabold uppercase tracking-wider text-[#8A8A85] font-mono">
                        Your Grievances & Tasks
                      </p>
                      <button
                        onClick={() => {
                          onViewChange('my_tasks');
                          setShowRightDropdown(false);
                        }}
                        className="text-[11px] font-bold text-[#EA580C] hover:underline cursor-pointer"
                      >
                        Open Tracker &rarr;
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 text-xs">
                      <button
                        onClick={() => {
                          onViewChange('my_tasks');
                          setShowRightDropdown(false);
                        }}
                        className={`p-2 rounded-xl border text-center transition cursor-pointer ${
                          activeView === 'my_tasks'
                            ? 'bg-orange-50 text-[#EA580C] border-orange-300 font-bold'
                            : 'bg-[#FAF9F5] hover:bg-[#F4F3EE] text-[#4B5563] border-[#E5E3DD]'
                        }`}
                      >
                        <div className="text-[10px] text-[#8A8A85]">My Tasks</div>
                        <div className="font-bold text-sm text-[#1A1A1A]">{myReportsCount}</div>
                      </button>

                      <button
                        onClick={() => {
                          onViewChange('feed');
                          if (onSelectFeedTab) onSelectFeedTab('pinned');
                          setShowRightDropdown(false);
                        }}
                        className={`p-2 rounded-xl border text-center transition cursor-pointer ${
                          activeFeedTab === 'pinned'
                            ? 'bg-amber-50 text-amber-800 border-amber-300 font-bold'
                            : 'bg-[#FAF9F5] hover:bg-[#F4F3EE] text-[#4B5563] border-[#E5E3DD]'
                        }`}
                      >
                        <div className="text-[10px] text-[#8A8A85]">Pinned</div>
                        <div className="font-bold text-sm text-[#1A1A1A]">{pinnedCount}</div>
                      </button>

                      <button
                        onClick={() => {
                          onViewChange('feed');
                          if (onSelectFeedTab) onSelectFeedTab('resolved');
                          setShowRightDropdown(false);
                        }}
                        className={`p-2 rounded-xl border text-center transition cursor-pointer ${
                          activeFeedTab === 'resolved'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300 font-bold'
                            : 'bg-[#FAF9F5] hover:bg-[#F4F3EE] text-[#4B5563] border-[#E5E3DD]'
                        }`}
                      >
                        <div className="text-[10px] text-[#8A8A85]">Resolved</div>
                        <div className="font-bold text-sm text-emerald-700">{resolvedCount}</div>
                      </button>
                    </div>
                  </div>

                  {/* NAGPUR CIVIC COMMUNITIES */}
                  <div className="p-3 space-y-1">
                    <p className="px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#8A8A85] font-mono">
                      Nagpur Civic Communities
                    </p>
                    <div className="space-y-0.5">
                      {subreddits.map((sub) => {
                        const isSelected = selectedCategory === sub.id;
                        return (
                          <button
                            key={sub.id}
                            onClick={() => {
                              onViewChange('feed');
                              if (onSelectCategory) onSelectCategory(sub.id);
                              setShowRightDropdown(false);
                            }}
                            className={`w-full flex items-center space-x-2.5 px-3 py-1.5 rounded-xl text-xs transition text-left cursor-pointer ${
                              isSelected
                                ? 'bg-orange-50 text-[#EA580C] font-bold border border-orange-200'
                                : 'hover:bg-[#F4F3EE] text-[#4B5563]'
                            }`}
                          >
                            <span className="text-base shrink-0">{sub.icon}</span>
                            <div className="min-w-0 flex-1">
                              <div className="truncate font-mono font-bold">{sub.name}</div>
                              <div className="text-[10px] text-[#8A8A85] truncate">{sub.desc}</div>
                            </div>
                            {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-[#EA580C]"></span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* TOOLS & PLATFORM: 3-MIN AI DEMO WALKTHROUGH */}
                  <div className="p-3">
                    <button
                      onClick={() => {
                        onOpenDemoGuide();
                        setShowRightDropdown(false);
                      }}
                      className="w-full py-2.5 bg-gradient-to-r from-orange-50 to-amber-50 hover:from-orange-100 hover:to-amber-100 text-[#EA580C] border border-orange-200 text-xs font-bold rounded-xl transition flex items-center justify-center space-x-2 cursor-pointer shadow-2xs"
                    >
                      <Sparkles className="w-4 h-4 text-[#EA580C]" />
                      <span>3-Min AI Demo Walkthrough</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
