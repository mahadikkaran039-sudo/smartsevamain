import React from 'react';
import { Issue } from '../../types';
import { CATEGORY_METADATA, STATUS_METADATA } from '../../utils/categoryUtils';
import {
  MessageSquare,
  MapPin,
  Sparkles,
  Flame,
  Bookmark,
  ChevronUp,
  ArrowUpRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

interface IssueCardProps {
  issue: Issue;
  isMyReport?: boolean;
  onSelect: (issue: Issue) => void;
  onToggleLike: (issueId: string, e: React.MouseEvent) => void;
  onTogglePin: (issueId: string, e: React.MouseEvent) => void;
  onOpenMap?: (issue: Issue, e: React.MouseEvent) => void;
}

export const IssueCard: React.FC<IssueCardProps> = ({
  issue,
  isMyReport,
  onSelect,
  onToggleLike,
  onTogglePin,
  onOpenMap,
}) => {
  const categoryMeta = CATEGORY_METADATA[issue.category] || CATEGORY_METADATA.other;
  const statusMeta = STATUS_METADATA[issue.status] || STATUS_METADATA.reported;
  const CategoryIcon = categoryMeta.icon;
  const trackingId = `NMC-${issue.id.slice(0, 6).toUpperCase()}`;

  // Format time
  const getRelativeTime = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    if (hours < 1) return 'just now';
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  // Channel mapping by category or zone
  const getChannelName = () => {
    switch (issue.category) {
      case 'road': return 'c/NagpurRoads';
      case 'water': return 'c/WaterSanitation';
      case 'garbage': return 'c/SwachhNagpur';
      case 'streetlight': return 'c/StreetlightsNGP';
      case 'traffic': return 'c/NagpurTraffic';
      default: return 'c/NagpurCivic';
    }
  };

  const channelName = getChannelName();

  // Priority Flair Badge Style (High contrast on light mode)
  const getPriorityFlair = () => {
    if (issue.priority_score >= 85) {
      return {
        bg: 'bg-red-50 text-red-700 border-red-200',
        label: `🚨 Critical ${issue.priority_score}%`,
      };
    }
    if (issue.priority_score >= 70) {
      return {
        bg: 'bg-orange-50 text-orange-800 border-orange-200',
        label: `🔥 High Priority ${issue.priority_score}%`,
      };
    }
    if (issue.priority_score >= 50) {
      return {
        bg: 'bg-amber-50 text-amber-800 border-amber-200',
        label: `⚡ Medium ${issue.priority_score}%`,
      };
    }
    return {
      bg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      label: `Routine ${issue.priority_score}%`,
    };
  };

  const priorityFlair = getPriorityFlair();

  return (
    <article
      onClick={() => onSelect(issue)}
      className="group bg-white hover:bg-[#FAF9F5] rounded-2xl border border-[#E5E3DD] hover:border-[#D1CECE] transition-all duration-150 overflow-hidden cursor-pointer flex flex-col relative text-[#1A1A1A] shadow-2xs hover:shadow-xs"
    >
      {/* Post Content Wrapper */}
      <div className="p-3.5 sm:p-4 space-y-3">
        {/* Post Header: Community + User + Time + Tracking */}
        <div className="flex items-center justify-between text-xs text-[#8A8A85] gap-2">
          <div className="flex items-center space-x-2 min-w-0 flex-wrap">
            {/* Community Avatar / Icon */}
            <div className="w-6 h-6 rounded-full bg-orange-100 flex items-center justify-center text-xs shrink-0 font-bold text-[#EA580C]">
              <CategoryIcon className="w-3.5 h-3.5" />
            </div>

            <span className="font-bold text-[#1A1A1A] hover:underline font-mono">
              {channelName}
            </span>

            <span>•</span>
            <span className="text-[#595959] truncate">
              Posted by u/{issue.reporter_name.toLowerCase().replace(/\s+/g, '_')}
            </span>

            {isMyReport && (
              <span className="px-1.5 py-0.2 rounded bg-orange-100 text-[#EA580C] border border-orange-200 text-[9px] font-bold">
                OP
              </span>
            )}

            <span>•</span>
            <span className="text-[#8A8A85] shrink-0">{getRelativeTime(issue.created_at)}</span>
          </div>

          <span className="font-mono text-[10px] text-[#595959] bg-[#FAF9F5] px-2 py-0.5 rounded border border-[#E5E3DD] shrink-0">
            #{trackingId}
          </span>
        </div>

        {/* Flairs (Badges) */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Category Flair */}
          <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-[#F4F3EE] text-[#1A1A1A] border border-[#E5E3DD] flex items-center space-x-1">
            <CategoryIcon className="w-3 h-3 text-[#EA580C]" />
            <span>{categoryMeta.label}</span>
          </span>

          {/* Priority Score Flair */}
          <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${priorityFlair.bg}`}>
            {priorityFlair.label}
          </span>

          {/* Status Flair */}
          <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-[#FAF9F5] text-[#1A1A1A] border border-[#E5E3DD] flex items-center space-x-1">
            <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotColor}`}></span>
            <span>{statusMeta.label}</span>
          </span>
        </div>

        {/* Post Title */}
        <h3 className="text-base sm:text-lg font-bold text-[#1A1A1A] group-hover:text-[#EA580C] transition leading-snug">
          {issue.title}
        </h3>

        {/* Post Text Description snippet */}
        <p className="text-xs sm:text-sm text-[#595959] line-clamp-2 leading-relaxed">
          {issue.description}
        </p>

        {/* Geotagged Address Strip with GIS Map Pin Link */}
        {issue.address_text && (
          <div className="flex items-center justify-between text-xs bg-[#FAF9F5] px-2.5 py-1.5 rounded-xl border border-[#E5E3DD] gap-2">
            <div className="flex items-center space-x-1.5 truncate text-[#595959]">
              <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
              <span className="truncate text-[#1A1A1A] font-medium">{issue.address_text}</span>
            </div>
            {onOpenMap && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenMap(issue, e);
                }}
                className="shrink-0 inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 text-[#EA580C] font-bold text-[11px] border border-orange-200 transition cursor-pointer"
                title="Locate this report on Nagpur GIS Map"
              >
                <span>GIS Map</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            )}
          </div>
        )}

        {/* AI Bot Assessment Summary */}
        {issue.ai_summary && (
          <div className="p-2.5 rounded-xl bg-[#FAF9F5] border border-[#E5E3DD] flex items-start space-x-2 text-xs">
            <Sparkles className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <span className="text-[10px] font-extrabold tracking-wider uppercase text-[#8A8A85] block mb-0.5 font-mono">
                🤖 SmartSetu Civic Bot Triage:
              </span>
              <p className="text-[#1A1A1A] line-clamp-2 text-[11px] leading-relaxed">
                {issue.ai_summary}
              </p>
            </div>
          </div>
        )}

        {/* Media Photo Preview */}
        {issue.media_url && (
          <div className="relative w-full h-52 sm:h-64 bg-[#F4F3EE] rounded-xl overflow-hidden border border-[#E5E3DD]">
            <img
              src={issue.media_url}
              alt={issue.title}
              className="w-full h-full object-cover group-hover:scale-101 transition duration-300"
              loading="lazy"
            />
            <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/75 text-white text-[10px] font-mono border border-white/20 backdrop-blur-xs">
              📸 Evidence Verified
            </div>
          </div>
        )}
      </div>

      {/* Action Bar (Upvote, Comments, Pin - All Equal Size and Balanced Weightage) */}
      <div className="px-3.5 py-2.5 bg-[#FAF9F5] border-t border-[#E5E3DD] flex flex-wrap items-center justify-between gap-2 text-xs text-[#595959]">
        <div className="flex items-center space-x-2">
          {/* Upvote Button (Equal size h-8 px-3) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleLike(issue.id, e);
            }}
            className={`h-8 px-3 rounded-full text-xs font-semibold border transition flex items-center space-x-1.5 cursor-pointer active:scale-95 ${
              issue.is_liked_by_me
                ? 'bg-orange-50 text-[#EA580C] border-orange-300 shadow-2xs font-bold'
                : 'bg-white text-[#595959] hover:text-[#1A1A1A] hover:bg-[#F4F3EE] border-[#E5E3DD]'
            }`}
            title="Upvote / Support Civic Priority"
          >
            <ChevronUp className={`w-4 h-4 ${issue.is_liked_by_me ? 'text-[#EA580C] stroke-[2.5]' : 'text-[#8A8A85]'}`} />
            <span>{issue.likes_count}</span>
          </button>

          {/* Comments Button (Equal size h-8 px-3) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(issue);
            }}
            className="h-8 px-3 rounded-full text-xs font-semibold border border-[#E5E3DD] bg-white hover:bg-[#F4F3EE] text-[#595959] hover:text-[#1A1A1A] transition flex items-center space-x-1.5 cursor-pointer active:scale-95"
            title="View Discussion and Comments"
          >
            <MessageSquare className="w-4 h-4 text-[#8A8A85]" />
            <span>{issue.comments_count}</span>
          </button>

          {/* Pin Button (Equal size h-8 px-3) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onTogglePin(issue.id, e);
            }}
            className={`h-8 px-3 rounded-full text-xs font-semibold border transition flex items-center space-x-1.5 cursor-pointer active:scale-95 ${
              issue.is_pinned_by_me
                ? 'bg-amber-50 text-amber-800 border-amber-300 shadow-2xs font-bold'
                : 'bg-white text-[#595959] hover:text-[#1A1A1A] hover:bg-[#F4F3EE] border-[#E5E3DD]'
            }`}
            title="Pin / Bookmark Issue"
          >
            <Bookmark className={`w-4 h-4 ${issue.is_pinned_by_me ? 'fill-amber-500 text-amber-500' : 'text-[#8A8A85]'}`} />
            <span>{issue.is_pinned_by_me ? 'Saved' : 'Save'}</span>
          </button>
        </div>

        <div className="flex items-center space-x-1 text-[#EA580C] font-bold text-xs group-hover:translate-x-0.5 transition">
          <span>View Thread</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </div>
      </div>
    </article>
  );
};
