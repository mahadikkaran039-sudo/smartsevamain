import React, { useState } from 'react';
import { Issue, Profile } from '../../types';
import { CATEGORY_METADATA, STATUS_METADATA } from '../../utils/categoryUtils';
import { civicService } from '../../services/civicService';
import {
  FileText,
  Clock,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  Sparkles,
  ChevronRight,
  Plus,
  Search,
  Filter,
  ShieldCheck,
  Check,
  MessageSquare,
  ThumbsUp,
  Map,
  ExternalLink,
  ArrowRight,
  UserCheck,
  Building,
  Pin
} from 'lucide-react';

interface CitizenSubmissionsViewProps {
  issues: Issue[];
  currentUser: Profile;
  onSelectIssue: (issue: Issue) => void;
  onOpenCreateModal: () => void;
  onOpenMapToIssue?: (issue: Issue) => void;
  onSwitchToFeed: () => void;
}

export const CitizenSubmissionsView: React.FC<CitizenSubmissionsViewProps> = ({
  issues,
  currentUser,
  onSelectIssue,
  onOpenCreateModal,
  onOpenMapToIssue,
  onSwitchToFeed
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'reported' | 'verified' | 'in_progress' | 'resolved' | 'rejected'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Filter only issues submitted by the current logged-in citizen
  const myIssues = issues.filter((i) => i.reporter_id === currentUser.id);

  // Apply search and category/status filter
  const filteredIssues = myIssues.filter((i) => {
    if (statusFilter !== 'all' && i.status !== statusFilter) return false;
    if (categoryFilter !== 'all' && i.category !== categoryFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        i.title.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q) ||
        (i.address_text && i.address_text.toLowerCase().includes(q))
      );
    }
    return true;
  });

  // Sort by newest first
  filteredIssues.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  const totalSubmitted = myIssues.length;
  const inReviewCount = myIssues.filter((i) => i.status === 'reported' || i.status === 'verified').length;
  const inProgressCount = myIssues.filter((i) => i.status === 'in_progress').length;
  const resolvedCount = myIssues.filter((i) => i.status === 'resolved').length;
  const totalPinsReceived = myIssues.reduce((acc, curr) => acc + (curr.pins_count || 0), 0);
  const totalUpvotesReceived = myIssues.reduce((acc, curr) => acc + (curr.likes_count || 0), 0);

  return (
    <div className="space-y-6 text-[#1A1A1A] max-w-4xl mx-auto">
      {/* Header Banner */}
      <div className="bg-white text-[#1A1A1A] rounded-3xl p-6 sm:p-7 border border-[#E5E3DD] relative overflow-hidden shadow-xs">
        <div className="absolute top-0 right-0 w-96 h-96 bg-orange-500/5 rounded-full blur-3xl pointer-events-none"></div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 relative z-10">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-[#EA580C] text-xs font-black uppercase tracking-wider font-mono">
                <FileText className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>Citizen Grievance Hub</span>
              </span>
              <span className="text-xs text-[#8A8A85] font-mono">
                {currentUser.ward || 'Nagpur Citizen'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#1A1A1A] font-sans">
              My Submitted Tasks & Grievances
            </h1>
            <p className="text-xs sm:text-sm text-[#666666] mt-1 font-mono">
              Track live municipal progress, official department replies, and resolution proofs for your reports.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={onOpenCreateModal}
              className="px-4 py-2.5 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-white font-bold text-xs sm:text-sm transition flex items-center space-x-1.5 shadow-md shadow-orange-500/20 active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-white" />
              <span>Report New Issue</span>
            </button>
          </div>
        </div>

        {/* Metric Counter Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-[#E5E3DD]">
          <div className="bg-[#FAF9F5] p-3.5 rounded-2xl border border-[#E5E3DD]">
            <div className="text-[10px] sm:text-[11px] text-[#666666] font-bold uppercase tracking-wider font-mono">
              Total Filed
            </div>
            <div className="text-2xl font-black text-[#1A1A1A] mt-1 font-mono">{totalSubmitted}</div>
            <div className="text-[10px] text-[#8A8A85] mt-0.5">Complaints logged</div>
          </div>

          <div className="bg-blue-50/60 p-3.5 rounded-2xl border border-blue-200">
            <div className="text-[10px] sm:text-[11px] text-blue-700 font-bold uppercase tracking-wider font-mono flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-blue-600" />
              <span>In Review</span>
            </div>
            <div className="text-2xl font-black text-blue-700 mt-1 font-mono">{inReviewCount}</div>
            <div className="text-[10px] text-blue-600/80 mt-0.5">AI Triaged & NMC queue</div>
          </div>

          <div className="bg-amber-50/60 p-3.5 rounded-2xl border border-amber-200">
            <div className="text-[10px] sm:text-[11px] text-amber-700 font-bold uppercase tracking-wider font-mono flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
              <span>In Progress</span>
            </div>
            <div className="text-2xl font-black text-amber-700 mt-1 font-mono">{inProgressCount}</div>
            <div className="text-[10px] text-amber-600/80 mt-0.5">Crew dispatched on site</div>
          </div>

          <div className="bg-emerald-50/60 p-3.5 rounded-2xl border border-emerald-200">
            <div className="text-[10px] sm:text-[11px] text-emerald-700 font-bold uppercase tracking-wider font-mono flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Resolved</span>
            </div>
            <div className="text-2xl font-black text-emerald-700 mt-1 font-mono">{resolvedCount}</div>
            <div className="text-[10px] text-emerald-600/80 mt-0.5">
              {totalSubmitted > 0 ? `${Math.round((resolvedCount / totalSubmitted) * 100)}% resolved` : 'Verified fixed'}
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-[#E5E3DD] shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-[#8A8A85] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your submitted grievances by title, keyword, or address..."
            className="w-full pl-10 pr-4 py-2 bg-[#FAF9F5] border border-[#E5E3DD] rounded-xl text-xs text-[#1A1A1A] placeholder-[#888888] focus:outline-hidden focus:border-[#EA580C] transition font-medium"
          />
        </div>

        {/* Status & Category Filters */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto text-xs">
          <div className="flex items-center space-x-1.5 bg-[#FAF9F5] px-3 py-2 rounded-xl border border-[#E5E3DD]">
            <Filter className="w-3.5 h-3.5 text-[#666666]" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="bg-transparent text-[#1A1A1A] font-medium focus:outline-hidden cursor-pointer"
            >
              <option value="all">All Statuses ({totalSubmitted})</option>
              <option value="reported">Reported / Triaged</option>
              <option value="verified">Verified by NMC</option>
              <option value="in_progress">In Progress (Crew Dispatched)</option>
              <option value="resolved">Resolved & Closed</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div className="flex items-center space-x-1.5 bg-[#FAF9F5] px-3 py-2 rounded-xl border border-[#E5E3DD]">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-transparent text-[#1A1A1A] font-medium focus:outline-hidden cursor-pointer"
            >
              <option value="all">All Categories</option>
              {Object.entries(CATEGORY_METADATA).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Submitted Issues List */}
      <div className="space-y-4">
        {filteredIssues.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#E5E3DD] p-8 sm:p-12 text-center shadow-xs">
            <div className="w-16 h-16 rounded-3xl bg-orange-50 border border-orange-200 flex items-center justify-center mx-auto mb-4 text-[#EA580C]">
              <FileText className="w-8 h-8" />
            </div>

            {totalSubmitted === 0 ? (
              <>
                <h3 className="text-lg font-black text-[#1A1A1A]">No Grievances Submitted Yet</h3>
                <p className="text-xs sm:text-sm text-[#666666] max-w-md mx-auto mt-1.5 leading-relaxed">
                  Notice a pothole on Wardha Road, garbage accumulation, water pipeline leak, or dark streetlights? Report it in 30 seconds and track government resolution live.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
                  <button
                    onClick={onOpenCreateModal}
                    className="px-5 py-2.5 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs sm:text-sm font-bold shadow-md shadow-orange-500/20 transition flex items-center space-x-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Report Your First Issue</span>
                  </button>
                  <button
                    onClick={onSwitchToFeed}
                    className="px-5 py-2.5 rounded-full bg-[#FAF9F5] hover:bg-[#F3F1EC] border border-[#E5E3DD] text-[#1A1A1A] text-xs sm:text-sm font-bold transition cursor-pointer"
                  >
                    <span>Browse Public Feed</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <h3 className="text-base font-bold text-[#1A1A1A]">No matching reports found</h3>
                <p className="text-xs text-[#666666] mt-1">Try changing your search keywords or status filters.</p>
                <button
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('all');
                    setCategoryFilter('all');
                  }}
                  className="mt-4 px-4 py-1.5 rounded-xl bg-orange-50 border border-orange-200 text-[#EA580C] text-xs font-bold hover:bg-orange-100 transition cursor-pointer"
                >
                  Reset Filters
                </button>
              </>
            )}
          </div>
        ) : (
          filteredIssues.map((issue) => {
            const categoryMeta = CATEGORY_METADATA[issue.category] || CATEGORY_METADATA.other;
            const statusMeta = STATUS_METADATA[issue.status] || STATUS_METADATA.reported;
            const CategoryIcon = categoryMeta.icon;

            // Compute Step Progression Index
            let stepIndex = 1;
            if (issue.status === 'verified') stepIndex = 2;
            if (issue.status === 'in_progress') stepIndex = 3;
            if (issue.status === 'resolved') stepIndex = 4;
            if (issue.status === 'rejected') stepIndex = 0;

            return (
              <div
                key={issue.id}
                className="bg-white rounded-2xl sm:rounded-3xl border border-[#E5E3DD] shadow-xs hover:border-[#D1CECE] transition overflow-hidden"
              >
                {/* Card Main Info */}
                <div className="p-4 sm:p-6 space-y-4">
                  {/* Top Bar: Category, Date, Status Badge, Score */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2.5 py-1 rounded-lg text-[10px] sm:text-xs font-black uppercase bg-orange-50 text-[#EA580C] border border-orange-200/80 font-mono flex items-center space-x-1">
                        <CategoryIcon className="w-3.5 h-3.5" />
                        <span>{categoryMeta.label}</span>
                      </span>

                      <span className={`px-2.5 py-1 rounded-lg text-[10px] sm:text-xs font-bold border ${statusMeta.badgeBg} ${statusMeta.badgeText} ${statusMeta.border}`}>
                        {statusMeta.label}
                      </span>
                    </div>

                    <div className="flex items-center space-x-2 text-xs text-[#8A8A85] font-mono">
                      <span>Filed: {new Date(issue.created_at).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                      <span>&bull;</span>
                      <span className="px-2 py-0.5 rounded bg-[#FAF9F5] border border-[#E5E3DD] text-[#1A1A1A] font-bold">
                        Score: {issue.priority_score}/100
                      </span>
                    </div>
                  </div>

                  {/* Title & Description */}
                  <div className="space-y-1.5">
                    <h2
                      onClick={() => onSelectIssue(issue)}
                      className="text-base sm:text-lg font-extrabold text-[#1A1A1A] hover:text-[#EA580C] transition cursor-pointer leading-snug"
                    >
                      {issue.title}
                    </h2>
                    {issue.description && (
                      <p className="text-xs sm:text-sm text-[#595959] line-clamp-2 leading-relaxed">
                        {issue.description}
                      </p>
                    )}
                  </div>

                  {/* Address & Community Engagement */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#666666] pt-1">
                    <div className="flex items-center space-x-1.5 min-w-0">
                      <MapPin className="w-4 h-4 text-[#EA580C] shrink-0" />
                      <span className="font-mono text-xs truncate max-w-sm">{issue.address_text || 'Nagpur, Maharashtra'}</span>
                    </div>

                    <div className="flex items-center space-x-3 text-xs font-mono text-[#8A8A85]">
                      <span className="flex items-center space-x-1">
                        <Pin className="w-3.5 h-3.5 text-amber-600" />
                        <span>{issue.pins_count || 0} Pins</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <ThumbsUp className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{issue.likes_count || 0} Upvotes</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
                        <span>{issue.comments_count || 0} Comments</span>
                      </span>
                    </div>
                  </div>

                  {/* LIFECYCLE PROGRESS TRACKER */}
                  {issue.status !== 'rejected' ? (
                    <div className="bg-[#FAF9F5] p-3.5 rounded-2xl border border-[#E5E3DD] space-y-2.5">
                      <div className="flex items-center justify-between text-[11px] font-bold text-[#666666] font-mono">
                        <span className="flex items-center space-x-1">
                          <Sparkles className="w-3.5 h-3.5 text-[#EA580C]" />
                          <span>Resolution Lifecycle Tracker</span>
                        </span>
                        <span className="text-[#EA580C]">Step {stepIndex} of 4</span>
                      </div>

                      {/* 4-Step Visual Progress Bar */}
                      <div className="grid grid-cols-4 gap-1.5 sm:gap-2 text-[10px] sm:text-xs">
                        {/* Step 1: Reported */}
                        <div
                          className={`p-2 rounded-xl border text-center transition ${
                            stepIndex >= 1
                              ? 'bg-orange-50 border-orange-200 text-[#EA580C] font-bold'
                              : 'bg-white border-[#E5E3DD] text-[#8A8A85]'
                          }`}
                        >
                          <div className="font-mono font-bold">1. Reported</div>
                          <div className="text-[9px] opacity-80 hidden sm:block">AI Triaged</div>
                        </div>

                        {/* Step 2: Verified */}
                        <div
                          className={`p-2 rounded-xl border text-center transition ${
                            stepIndex >= 2
                              ? 'bg-blue-50 border-blue-200 text-blue-700 font-bold'
                              : 'bg-white border-[#E5E3DD] text-[#8A8A85]'
                          }`}
                        >
                          <div className="font-mono font-bold">2. Verified</div>
                          <div className="text-[9px] opacity-80 hidden sm:block">NMC Desk</div>
                        </div>

                        {/* Step 3: In Progress */}
                        <div
                          className={`p-2 rounded-xl border text-center transition ${
                            stepIndex >= 3
                              ? 'bg-amber-50 border-amber-200 text-amber-800 font-bold'
                              : 'bg-white border-[#E5E3DD] text-[#8A8A85]'
                          }`}
                        >
                          <div className="font-mono font-bold">3. Dispatched</div>
                          <div className="text-[9px] opacity-80 hidden sm:block">Field Crew</div>
                        </div>

                        {/* Step 4: Resolved */}
                        <div
                          className={`p-2 rounded-xl border text-center transition ${
                            stepIndex >= 4
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-bold'
                              : 'bg-white border-[#E5E3DD] text-[#8A8A85]'
                          }`}
                        >
                          <div className="font-mono font-bold">4. Resolved</div>
                          <div className="text-[9px] opacity-80 hidden sm:block">Photo Proof</div>
                        </div>
                      </div>

                      {/* Status Clarification Note */}
                      <div className="text-[11px] text-[#595959] pt-1 flex items-center justify-between">
                        <span>
                          {stepIndex === 1 && 'Waiting for departmental verification and site inspection assignment.'}
                          {stepIndex === 2 && (issue.verified_by_name ? `Verified by ${issue.verified_by_name}. Scheduled for crew dispatch.` : 'Verified by municipal officer. Scheduled for crew dispatch.')}
                          {stepIndex === 3 && 'Maintenance crew is on site carrying out remediation work.'}
                          {stepIndex === 4 && (issue.resolved_by_name ? `Remediated and resolved by ${issue.resolved_by_name}.` : 'Issue successfully remediated and verified.')}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-red-50 p-3 rounded-2xl border border-red-200 text-red-700 text-xs flex items-center space-x-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
                      <span>
                        <strong>Rejected:</strong> {issue.rejected_reason || 'Report was marked as duplicate or outside municipal jurisdiction.'}
                      </span>
                    </div>
                  )}

                  {/* Actions Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E5E3DD]">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => onSelectIssue(issue)}
                        className="px-3.5 py-1.5 rounded-xl bg-[#FAF9F5] hover:bg-[#F3F1EC] border border-[#E5E3DD] text-xs font-bold text-[#1A1A1A] transition flex items-center space-x-1.5 cursor-pointer shadow-2xs"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-[#EA580C]" />
                        <span>View Discussion ({issue.comments_count || 0})</span>
                      </button>

                      {onOpenMapToIssue && (
                        <button
                          onClick={() => onOpenMapToIssue(issue)}
                          className="px-3.5 py-1.5 rounded-xl bg-[#FAF9F5] hover:bg-[#F3F1EC] border border-[#E5E3DD] text-xs font-bold text-[#666666] hover:text-[#1A1A1A] transition flex items-center space-x-1.5 cursor-pointer shadow-2xs"
                        >
                          <Map className="w-3.5 h-3.5 text-[#EA580C]" />
                          <span>View on GIS Map</span>
                        </button>
                      )}
                    </div>

                    <button
                      onClick={() => onSelectIssue(issue)}
                      className="text-xs font-bold text-[#EA580C] hover:underline flex items-center space-x-1 cursor-pointer"
                    >
                      <span>Track Full Details</span>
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
  );
};
