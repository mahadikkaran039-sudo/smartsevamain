import React, { useState } from 'react';
import { Issue, Profile } from '../../types';
import { CATEGORY_METADATA } from '../../utils/categoryUtils';
import { IssueCard } from './IssueCard';
import {
  Flame,
  Clock,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Image as ImageIcon,
  MapPin,
  Sparkles,
  Search,
  X,
  Filter,
  Plus
} from 'lucide-react';

interface CitizenFeedProps {
  issues: Issue[];
  currentUser: Profile;
  onSelectIssue: (issue: Issue) => void;
  onOpenCreateModal: () => void;
  onToggleLike: (issueId: string, e: React.MouseEvent) => void;
  onTogglePin: (issueId: string, e: React.MouseEvent) => void;
  onOpenMap?: () => void;
  onSelectMapIssue?: (issue: Issue) => void;
  selectedCategory?: string;
  onSelectCategory?: (cat: string) => void;
  activeTab?: 'all' | 'mine' | 'pinned' | 'resolved';
  onSelectTab?: (tab: 'all' | 'mine' | 'pinned' | 'resolved') => void;
  searchQuery?: string;
}

export const CitizenFeed: React.FC<CitizenFeedProps> = ({
  issues,
  currentUser,
  onSelectIssue,
  onOpenCreateModal,
  onToggleLike,
  onTogglePin,
  onOpenMap,
  onSelectMapIssue,
  selectedCategory = 'all',
  onSelectCategory,
  activeTab = 'all',
  onSelectTab,
  searchQuery = '',
}) => {
  // Filter issues
  let filtered = issues.filter((i) => {
    if (activeTab === 'mine' && i.reporter_id !== currentUser.id) return false;
    if (activeTab === 'pinned' && !i.is_pinned_by_me) return false;
    if (activeTab === 'resolved' && i.status !== 'resolved') return false;

    if (selectedCategory && selectedCategory !== 'all' && i.category !== selectedCategory) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        i.title.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q) ||
        (i.address_text && i.address_text.toLowerCase().includes(q))
      );
    }
    return true;
  });

  // Default smart civic triage sorting (highest priority score + newest)
  filtered.sort((a, b) => {
    if (b.priority_score !== a.priority_score) {
      return b.priority_score - a.priority_score;
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  return (
    <div className="space-y-4 max-w-3xl w-full mx-auto">
      {/* Quick Post Composer Bar */}
      <div className="bg-white rounded-2xl border border-[#E5E3DD] p-3 sm:p-3.5 flex items-center space-x-3 shadow-2xs">
        <img
          src={currentUser.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
          alt={currentUser.full_name}
          className="w-9 h-9 rounded-full object-cover ring-2 ring-[#E5E3DD] shrink-0"
        />
        <button
          onClick={onOpenCreateModal}
          className="flex-1 bg-[#FAF9F5] hover:bg-[#F0EFEA] border border-[#E5E3DD] hover:border-[#D1CECE] text-left px-4 py-2.5 rounded-full text-xs sm:text-sm text-[#8A8A85] hover:text-[#1A1A1A] transition cursor-pointer flex items-center justify-between"
        >
          <span>Report a pothole, water leak, garbage or civic hazard...</span>
          <span className="text-[#EA580C] font-bold text-xs hidden sm:inline">+ Create Post</span>
        </button>
        <button
          onClick={onOpenCreateModal}
          className="p-2 rounded-full hover:bg-[#F0EFEA] text-[#8A8A85] hover:text-[#EA580C] transition cursor-pointer"
          title="Upload geotagged photo"
        >
          <ImageIcon className="w-5 h-5" />
        </button>
        <button
          onClick={onOpenCreateModal}
          className="p-2 rounded-full hover:bg-[#F0EFEA] text-[#8A8A85] hover:text-emerald-600 transition cursor-pointer hidden sm:block"
          title="Tag Nagpur Location"
        >
          <MapPin className="w-5 h-5" />
        </button>
      </div>

      {/* Category Filter Pills (Subreddits) with total post counter */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1 text-xs">
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-0.5">
          <button
            onClick={() => onSelectCategory && onSelectCategory('all')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 transition border cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]'
                : 'bg-white text-[#595959] border-[#E5E3DD] hover:text-[#1A1A1A] hover:border-[#D1CECE]'
            }`}
          >
            All Wards
          </button>
          {Object.entries(CATEGORY_METADATA).map(([catKey, meta]) => {
            const isSelected = selectedCategory === catKey;
            const Icon = meta.icon;
            return (
              <button
                key={catKey}
                onClick={() => onSelectCategory && onSelectCategory(catKey)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 flex items-center space-x-1.5 transition border cursor-pointer ${
                  isSelected
                    ? 'bg-[#EA580C] text-white border-[#EA580C] shadow-xs'
                    : 'bg-white text-[#595959] border-[#E5E3DD] hover:text-[#1A1A1A] hover:border-[#D1CECE]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{meta.label.split('&')[0]}</span>
              </button>
            );
          })}
        </div>

        <span className="text-[11px] font-mono text-[#8A8A85] px-2.5 py-1 rounded-full bg-white border border-[#E5E3DD] shrink-0">
          {filtered.length} posts
        </span>
      </div>

      {/* Posts Stream */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-[#E5E3DD] text-[#8A8A85] space-y-3 shadow-2xs">
          <Sparkles className="w-10 h-10 mx-auto text-[#EA580C]" />
          <h3 className="text-sm font-bold text-[#1A1A1A]">No civic posts found in this feed</h3>
          <p className="text-xs text-[#595959] max-w-sm mx-auto">
            Be the first citizen to report a hazard or adjustment in this category!
          </p>
          <button
            onClick={onOpenCreateModal}
            className="px-4 py-2 bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold rounded-full transition cursor-pointer shadow-sm"
          >
            + Create First Grievance
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((issue) => (
            <IssueCard
              key={issue.id}
              issue={issue}
              isMyReport={issue.reporter_id === currentUser.id}
              onSelect={onSelectIssue}
              onToggleLike={onToggleLike}
              onTogglePin={onTogglePin}
              onOpenMap={onSelectMapIssue ? (i) => onSelectMapIssue(i) : onOpenMap ? () => onOpenMap() : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
};
