import React, { useState } from 'react';
import { Issue, Profile } from '../../types';
import { CATEGORY_METADATA, STATUS_METADATA } from '../../utils/categoryUtils';
import { civicService } from '../../services/civicService';
import {
  ShieldCheck,
  Flame,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Filter,
  Search,
  ArrowUpDown,
  Sparkles,
  BarChart3,
  MapPin,
  ChevronRight,
  TrendingUp,
  Activity,
  Check,
  Ban,
  UserCheck,
  Users,
  Compass,
  Building
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

interface GovernmentDashboardProps {
  issues: Issue[];
  currentUser: Profile;
  onSelectIssue: (issue: Issue) => void;
  onRefresh: () => void;
  onSwitchToCitizenView?: () => void;
  onViewChange?: (view: 'feed' | 'map' | 'official' | 'my_tasks' | 'analytics') => void;
}

export const GovernmentDashboard: React.FC<GovernmentDashboardProps> = ({
  issues,
  currentUser,
  onSelectIssue,
  onRefresh,
  onSwitchToCitizenView,
  onViewChange
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [scopeFilter, setScopeFilter] = useState<'my_department' | 'all'>('my_department');
  const [priorityThreshold, setPriorityThreshold] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<'queue' | 'analytics'>('queue');

  const analytics = civicService.getAnalytics();

  // Helper to check if issue belongs to this officer's department
  const isMyDepartmentIssue = (issue: Issue) => {
    if (!currentUser.department) return true;
    const deptLower = currentUser.department.toLowerCase();
    if (deptLower.includes('road') && issue.category === 'road') return true;
    if (deptLower.includes('water') && (issue.category === 'water' || issue.category === 'drainage')) return true;
    if (deptLower.includes('waste') && issue.category === 'garbage') return true;
    if (deptLower.includes('electric') && issue.category === 'streetlight') return true;
    if (deptLower.includes('traffic') && issue.category === 'traffic') return true;
    if (deptLower.includes('health') && (issue.category === 'public_safety' || issue.category === 'environment')) return true;
    return false;
  };

  // Filter issues
  const filteredIssues = issues.filter((i) => {
    if (scopeFilter === 'my_department' && !isMyDepartmentIssue(i)) return false;
    if (statusFilter !== 'all' && i.status !== statusFilter) return false;
    if (categoryFilter !== 'all' && i.category !== categoryFilter) return false;
    if (i.priority_score < priorityThreshold) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        i.title.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q) ||
        i.reporter_name.toLowerCase().includes(q) ||
        (i.address_text && i.address_text.toLowerCase().includes(q))
      );
    }
    return true;
  });

  // Sort queue by Civic Priority Score (highest first)
  filteredIssues.sort((a, b) => b.priority_score - a.priority_score);

  const myDepartmentTotal = issues.filter(isMyDepartmentIssue).length;
  const myDepartmentPending = issues.filter((i) => isMyDepartmentIssue(i) && (i.status === 'reported' || i.status === 'verified' || i.status === 'in_progress')).length;

  const handleQuickVerify = (issueId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    civicService.updateOfficialStatus(
      issueId,
      'verified',
      `Confirmed on site by ${currentUser.full_name} (${currentUser.department || 'NMC Desk'}).`
    );
    onRefresh();
  };

  const handleQuickInProgress = (issueId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    civicService.updateOfficialStatus(
      issueId,
      'in_progress',
      `Field maintenance crew dispatched to location by ${currentUser.full_name}.`
    );
    onRefresh();
  };

  const handleQuickResolve = (issueId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    civicService.updateOfficialStatus(
      issueId,
      'resolved',
      `Work verified completed by ${currentUser.full_name} (${currentUser.department || 'NMC'}).`
    );
    onRefresh();
  };

  return (
    <div className="space-y-6 text-[#1A1A1A]">
      {/* Official Top Banner */}
      <div className="bg-white text-[#1A1A1A] rounded-3xl p-6 sm:p-7 border border-[#E5E3DD] relative overflow-hidden shadow-xs">
        <div className="absolute top-0 right-0 w-96 h-96 bg-orange-500/5 rounded-full blur-3xl pointer-events-none"></div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2.5">
              <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-[#EA580C] text-xs font-black uppercase tracking-wider font-mono">
                <ShieldCheck className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>NMC Municipal Governance Desk</span>
              </span>

              {/* Direct Quick-Exit to Citizen Public Feed button */}
              {onSwitchToCitizenView && (
                <button
                  onClick={onSwitchToCitizenView}
                  className="inline-flex items-center space-x-1 px-3 py-1 rounded-full bg-[#FAF9F5] hover:bg-[#F3F1EC] border border-[#E5E3DD] text-[#666666] hover:text-[#1A1A1A] text-xs font-bold transition cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5 text-[#EA580C]" />
                  <span>← Back to Public Feed</span>
                </button>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#1A1A1A] font-sans">
              Officer Task & Department Query Desk
            </h1>
            <p className="text-xs sm:text-sm text-[#666666] mt-1.5 max-w-2xl font-mono">
              Logged in as <strong className="text-[#1A1A1A]">{currentUser.full_name}</strong> &bull; {currentUser.department || 'Municipal Officer'} &bull; {currentUser.ward || 'Nagpur Central'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Department Scope Selector */}
            <div className="flex items-center space-x-1 bg-[#FAF9F5] p-1 rounded-xl border border-[#E5E3DD]">
              <button
                onClick={() => setScopeFilter('my_department')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer ${
                  scopeFilter === 'my_department'
                    ? 'bg-[#1A1A1A] text-white shadow-xs'
                    : 'text-[#666666] hover:text-[#1A1A1A] hover:bg-white'
                }`}
              >
                <Building className="w-3.5 h-3.5" />
                <span>My Department ({myDepartmentPending})</span>
              </button>
              <button
                onClick={() => setScopeFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer ${
                  scopeFilter === 'all'
                    ? 'bg-[#1A1A1A] text-white shadow-xs'
                    : 'text-[#666666] hover:text-[#1A1A1A] hover:bg-white'
                }`}
              >
                <span>All Municipal ({issues.length})</span>
              </button>
            </div>

            <div className="flex items-center space-x-1 bg-[#FAF9F5] p-1 rounded-xl border border-[#E5E3DD]">
              <button
                onClick={() => setActiveTab('queue')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition flex items-center space-x-1.5 cursor-pointer ${
                  activeTab === 'queue'
                    ? 'bg-[#EA580C] text-white shadow-xs'
                    : 'text-[#666666] hover:text-[#1A1A1A] hover:bg-white'
                }`}
              >
                <Flame className="w-3.5 h-3.5 text-orange-200" />
                <span>Priority Queue</span>
              </button>
              <button
                onClick={() => setActiveTab('analytics')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition flex items-center space-x-1.5 cursor-pointer ${
                  activeTab === 'analytics'
                    ? 'bg-white text-[#1A1A1A] border border-[#E5E3DD] shadow-xs'
                    : 'text-[#666666] hover:text-[#1A1A1A] hover:bg-white'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>Analytics</span>
              </button>
            </div>
          </div>
        </div>

        {/* Metric Counter Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mt-7 pt-6 border-t border-[#E5E3DD]">
          <div className="bg-[#FAF9F5] p-3.5 rounded-2xl border border-[#E5E3DD]">
            <div className="text-[11px] text-[#666666] font-bold uppercase tracking-wider font-mono">Total Issues</div>
            <div className="text-2xl font-black text-[#1A1A1A] mt-1">{analytics.total}</div>
            <div className="text-[10px] text-[#666666] mt-0.5">Across 10 NMC Zones</div>
          </div>

          <div className="bg-red-50/50 p-3.5 rounded-2xl border border-red-200">
            <div className="text-[11px] text-red-700 font-bold uppercase tracking-wider font-mono flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
              <span>Critical (85+)</span>
            </div>
            <div className="text-2xl font-black text-red-600 mt-1">
              {analytics.criticalHighPriority}
            </div>
            <div className="text-[10px] text-red-600/80 mt-0.5">Immediate action queue</div>
          </div>

          <div className="bg-amber-50/50 p-3.5 rounded-2xl border border-amber-200">
            <div className="text-[11px] text-amber-700 font-bold uppercase tracking-wider font-mono flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              <span>In Field Action</span>
            </div>
            <div className="text-2xl font-black text-amber-600 mt-1">{analytics.inProgress}</div>
            <div className="text-[10px] text-amber-600/80 mt-0.5">Crews currently on site</div>
          </div>

          <div className="bg-emerald-50/50 p-3.5 rounded-2xl border border-emerald-200">
            <div className="text-[11px] text-emerald-700 font-bold uppercase tracking-wider font-mono flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Resolved Proofs</span>
            </div>
            <div className="text-2xl font-black text-emerald-600 mt-1">{analytics.resolved}</div>
            <div className="text-[10px] text-emerald-600/80 mt-0.5">
              {analytics.resolutionRate}% closure rate
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {activeTab === 'queue' ? (
        <div className="space-y-4">
          {/* Filter and Search Bar */}
          <div className="bg-white p-4 rounded-2xl border border-[#E5E3DD] shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
            {/* Search */}
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-[#666666] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search queue by title, keyword, or Nagpur location..."
                className="w-full pl-10 pr-4 py-2 bg-[#FAF9F5] border border-[#E5E3DD] rounded-xl text-xs text-[#1A1A1A] placeholder-[#888888] focus:outline-hidden focus:border-[#EA580C] transition font-medium"
              />
            </div>

            {/* Select Filters */}
            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto text-xs">
              <div className="flex items-center space-x-1.5 bg-[#FAF9F5] px-3 py-2 rounded-xl border border-[#E5E3DD]">
                <Filter className="w-3.5 h-3.5 text-[#666666]" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="bg-transparent text-[#1A1A1A] font-medium focus:outline-hidden cursor-pointer"
                >
                  <option value="all">All Statuses</option>
                  {Object.entries(STATUS_METADATA).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center space-x-1.5 bg-[#FAF9F5] px-3 py-2 rounded-xl border border-[#E5E3DD]">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="bg-transparent text-[#1A1A1A] font-medium focus:outline-hidden cursor-pointer"
                >
                  <option value="all">All Departments</option>
                  {Object.entries(CATEGORY_METADATA).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center space-x-1.5 bg-[#FAF9F5] px-3 py-2 rounded-xl border border-[#E5E3DD]">
                <Sparkles className="w-3.5 h-3.5 text-[#EA580C]" />
                <select
                  value={priorityThreshold}
                  onChange={(e) => setPriorityThreshold(Number(e.target.value))}
                  className="bg-transparent text-[#1A1A1A] font-medium focus:outline-hidden cursor-pointer"
                >
                  <option value="0">Min Score: Any</option>
                  <option value="50">Min Score: &ge; 50</option>
                  <option value="75">Min Score: &ge; 75 (High)</option>
                  <option value="85">Min Score: &ge; 85 (Critical)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Issue Priority Queue List */}
          <div className="bg-white rounded-2xl border border-[#E5E3DD] shadow-xs divide-y divide-[#E5E3DD] overflow-hidden">
            {filteredIssues.length === 0 ? (
              <div className="text-center py-16 px-4 text-[#666666]">
                <ShieldCheck className="w-10 h-10 mx-auto text-[#666666] mb-2 opacity-60" />
                <p className="font-bold text-[#1A1A1A] text-sm">No issues in queue matching criteria</p>
                <p className="text-xs text-[#666666] mt-1">Try resetting filters to view all civic reports.</p>
              </div>
            ) : (
              filteredIssues.map((issue, index) => {
                const categoryMeta = CATEGORY_METADATA[issue.category] || CATEGORY_METADATA.other;
                const statusMeta = STATUS_METADATA[issue.status] || STATUS_METADATA.reported;
                const CategoryIcon = categoryMeta.icon;

                let scoreBadge = 'text-emerald-700 bg-emerald-50 border-emerald-200';
                if (issue.priority_score >= 85) scoreBadge = 'text-red-700 bg-red-50 border-red-200';
                else if (issue.priority_score >= 70) scoreBadge = 'text-orange-700 bg-orange-50 border-orange-200';
                else if (issue.priority_score >= 50) scoreBadge = 'text-amber-700 bg-amber-50 border-amber-200';

                return (
                  <div
                    key={issue.id}
                    onClick={() => onSelectIssue(issue)}
                    className="p-4 sm:p-5 hover:bg-[#FAF9F5] transition cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    {/* Left: Priority Rank Badge & Details */}
                    <div className="flex items-start space-x-3.5 min-w-0">
                      {/* Priority Rank Number */}
                      <div className="flex flex-col items-center justify-center w-12 h-12 rounded-2xl bg-[#FAF9F5] border border-[#E5E3DD] text-[#EA580C] shrink-0 font-mono shadow-2xs">
                        <span className="text-[9px] font-bold uppercase text-[#666666]">Rank</span>
                        <span className="text-sm font-black text-[#1A1A1A]">#{index + 1}</span>
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-orange-50 text-[#EA580C] border border-orange-200/60 font-mono">
                            <CategoryIcon className="w-3 h-3 inline mr-1" />
                            {categoryMeta.label.split('&')[0]}
                          </span>

                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${statusMeta.badgeBg} ${statusMeta.badgeText} ${statusMeta.border}`}>
                            {statusMeta.label}
                          </span>

                          <span className="text-[11px] text-[#666666] font-mono">
                            {new Date(issue.created_at).toLocaleDateString()}
                          </span>
                        </div>

                        <h3 className="font-extrabold text-[#1A1A1A] text-sm sm:text-base line-clamp-1 hover:text-[#EA580C] transition">
                          {issue.title}
                        </h3>

                        <div className="flex items-center space-x-3 text-xs text-[#666666] mt-1">
                          <span className="flex items-center space-x-1 truncate max-w-xs">
                            <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                            <span className="truncate">{issue.address_text}</span>
                          </span>
                          <span>&bull;</span>
                          <span className="font-mono">{issue.pins_count} 📌 Pins / {issue.likes_count} 🔺 Upvotes</span>
                        </div>
                      </div>
                    </div>

                    {/* Right: AI Score breakdown & Quick Official Action buttons */}
                    <div className="flex items-center justify-between md:justify-end space-x-4 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-[#E5E3DD]">
                      <div className={`px-3 py-1.5 rounded-xl border text-left md:text-right font-mono ${scoreBadge}`}>
                        <div className="text-[9px] uppercase font-bold tracking-tight opacity-75">
                          Priority Score
                        </div>
                        <div className="text-base font-black">
                          {issue.priority_score} <span className="text-[10px] font-normal opacity-70">/100</span>
                        </div>
                      </div>

                      {/* Quick Official Action Buttons */}
                      <div className="flex items-center space-x-2">
                        {issue.status === 'reported' && (
                          <button
                            onClick={(e) => handleQuickVerify(issue.id, e)}
                            className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-xl border border-blue-200 transition flex items-center space-x-1 cursor-pointer active:scale-95 shadow-2xs"
                            title="Verify report validity"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Verify</span>
                          </button>
                        )}

                        {issue.status === 'verified' && (
                          <button
                            onClick={(e) => handleQuickInProgress(issue.id, e)}
                            className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-bold rounded-xl border border-amber-200 transition flex items-center space-x-1 cursor-pointer active:scale-95 shadow-2xs"
                            title="Assign crew and mark in progress"
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>Dispatch</span>
                          </button>
                        )}

                        {issue.status === 'in_progress' && (
                          <button
                            onClick={(e) => handleQuickResolve(issue.id, e)}
                            className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-xl border border-emerald-200 transition flex items-center space-x-1 cursor-pointer active:scale-95 shadow-2xs"
                            title="Mark issue remediated and resolved"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Resolve</span>
                          </button>
                        )}

                        <button
                          onClick={() => onSelectIssue(issue)}
                          className="px-3 py-1.5 bg-[#FAF9F5] hover:bg-[#F3F1EC] text-[#1A1A1A] text-xs font-bold rounded-xl border border-[#E5E3DD] transition flex items-center space-x-1 cursor-pointer shadow-2xs"
                        >
                          <span>Inspect</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        /* Analytics View */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Category Distribution Bar Chart */}
          <div className="bg-white p-6 rounded-3xl border border-[#E5E3DD] shadow-xs">
            <h3 className="font-bold text-[#1A1A1A] text-base mb-1 flex items-center space-x-2">
              <BarChart3 className="w-4 h-4 text-[#EA580C]" />
              <span>Civic Issues by Department</span>
            </h3>
            <p className="text-xs text-[#666666] mb-6">
              Distribution of incoming citizen grievances across municipal departments
            </p>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.categoryData}>
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#666666' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#666666' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E5E3DD',
                      borderRadius: '12px',
                      color: '#1A1A1A',
                      fontSize: '12px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.06)'
                    }}
                  />
                  <Bar dataKey="count" fill="#EA580C" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Status Breakdown & Resolution Efficiency */}
          <div className="bg-white p-6 rounded-3xl border border-[#E5E3DD] shadow-xs">
            <h3 className="font-bold text-[#1A1A1A] text-base mb-1 flex items-center space-x-2">
              <Activity className="w-4 h-4 text-blue-600" />
              <span>Grievance Lifecycle Performance</span>
            </h3>
            <p className="text-xs text-[#666666] mb-6">
              Resolution velocity and current municipal queue throughput
            </p>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-[#666666]">Resolution Completion Rate</span>
                  <span className="text-emerald-700 font-bold font-mono">{analytics.resolutionRate}%</span>
                </div>
                <div className="w-full bg-[#FAF9F5] rounded-full h-3 overflow-hidden border border-[#E5E3DD]">
                  <div
                    className="bg-emerald-500 h-full rounded-full transition-all duration-500 shadow-xs"
                    style={{ width: `${analytics.resolutionRate}%` }}
                  ></div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-4 border-t border-[#E5E3DD] text-xs">
                <div className="bg-[#FAF9F5] p-3 rounded-2xl border border-[#E5E3DD]">
                  <span className="text-[#666666] font-bold uppercase text-[10px] font-mono">Avg Triage Time</span>
                  <p className="text-lg font-black text-[#1A1A1A] mt-0.5 font-mono">18 Minutes</p>
                  <p className="text-[10px] text-[#666666]">From citizen post to AI rating</p>
                </div>
                <div className="bg-[#FAF9F5] p-3 rounded-2xl border border-[#E5E3DD]">
                  <span className="text-[#666666] font-bold uppercase text-[10px] font-mono">Avg Turnaround</span>
                  <p className="text-lg font-black text-[#1A1A1A] mt-0.5 font-mono">3.2 Days</p>
                  <p className="text-[10px] text-[#666666]">From reported to verified proof</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

