import React, { useState, useRef } from 'react';
import { Issue, Profile, Comment, OfficialUpdate } from '../../types';
import { CATEGORY_METADATA, STATUS_METADATA } from '../../utils/categoryUtils';
import { civicService } from '../../services/civicService';
import { CivicPhotoUploader } from './CivicPhotoUploader';
import {
  X,
  Heart,
  Pin,
  MessageSquare,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Send,
  AlertTriangle,
  Flame,
  Check,
  Ban,
  AtSign,
  ThumbsUp,
  CornerDownRight,
  Share2,
  ExternalLink
} from 'lucide-react';

interface IssueDetailModalProps {
  issue: Issue;
  currentUser: Profile;
  onClose: () => void;
  onIssueUpdated: () => void;
}

export const IssueDetailModal: React.FC<IssueDetailModalProps> = ({
  issue,
  currentUser,
  onClose,
  onIssueUpdated,
}) => {
  const [commentText, setCommentText] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [officialMessage, setOfficialMessage] = useState('');
  const [resolutionProofUrl, setResolutionProofUrl] = useState(
    'https://images.unsplash.com/photo-1581094794329-c8112a89af12?w=800&auto=format&fit=crop&q=80'
  );
  const [showResolveForm, setShowResolveForm] = useState(false);
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [activeTab, setActiveTab] = useState<'details' | 'triage' | 'timeline' | 'comments'>('details');
  const commentInputRef = useRef<HTMLInputElement>(null);

  const comments = civicService.getComments(issue.id);
  const updates = civicService.getOfficialUpdates(issue.id);
  const categoryMeta = CATEGORY_METADATA[issue.category] || CATEGORY_METADATA.other;
  const statusMeta = STATUS_METADATA[issue.status] || STATUS_METADATA.reported;
  const CategoryIcon = categoryMeta.icon;

  const isOfficial = currentUser.role === 'official' || currentUser.role === 'admin';

  // Lifecycle steps
  const steps = [
    { key: 'reported', label: 'Reported' },
    { key: 'verified', label: 'Verified' },
    { key: 'in_progress', label: 'In Progress' },
    { key: 'resolved', label: 'Resolved' },
  ];

  const getStepState = (stepKey: string) => {
    if (issue.status === 'rejected') {
      return stepKey === 'reported' ? 'completed' : 'inactive';
    }
    const order = ['reported', 'verified', 'in_progress', 'resolved'];
    const currentIndex = order.indexOf(issue.status);
    const stepIndex = order.indexOf(stepKey);

    if (stepIndex < currentIndex) return 'completed';
    if (stepIndex === currentIndex) return 'current';
    return 'upcoming';
  };

  const handleToggleLike = () => {
    civicService.toggleLike(issue.id);
    onIssueUpdated();
  };

  const handleTogglePin = () => {
    civicService.togglePin(issue.id);
    onIssueUpdated();
  };

  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    civicService.addComment(issue.id, commentText.trim(), replyingTo || undefined);
    setCommentText('');
    setReplyingTo(null);
    onIssueUpdated();
  };

  const handleReplyToUser = (userName: string) => {
    setReplyingTo(userName);
    const mention = `@${userName} `;
    if (!commentText.startsWith(mention)) {
      setCommentText(mention + commentText);
    }
    if (commentInputRef.current) {
      commentInputRef.current.focus();
    }
  };

  const handleInsertTag = (tag: string) => {
    const tagText = `@${tag} `;
    if (!commentText.includes(tagText)) {
      setCommentText(prev => prev + (prev.endsWith(' ') || prev.length === 0 ? '' : ' ') + tagText);
    }
    if (commentInputRef.current) {
      commentInputRef.current.focus();
    }
  };

  const handleToggleCommentLike = (commentId: string) => {
    civicService.toggleCommentLike(commentId);
    onIssueUpdated();
  };

  const handleOfficialStatusChange = (newStatus: any, note?: string) => {
    civicService.updateOfficialStatus(issue.id, newStatus, note);
    onIssueUpdated();
  };

  const handleOfficialResponse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!officialMessage.trim()) return;
    civicService.postOfficialResponse(issue.id, officialMessage.trim());
    setOfficialMessage('');
    onIssueUpdated();
  };

  const handleOfficialResolve = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolutionProofUrl) return;
    civicService.resolveIssue(issue.id, resolutionProofUrl, officialMessage || 'Work verified and completed on site.');
    setShowResolveForm(false);
    setOfficialMessage('');
    onIssueUpdated();
  };

  const handleOfficialReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectReason) return;
    civicService.updateOfficialStatus(issue.id, 'rejected', rejectReason, rejectReason);
    setShowRejectForm(false);
    setRejectReason('');
    onIssueUpdated();
  };

  // Helper to format comment body with highlighted @mentions
  const renderCommentBody = (text: string) => {
    const parts = text.split(/(@[\w\s.()-]+)/g);
    return parts.map((part, index) => {
      if (part.startsWith('@')) {
        return (
          <span
            key={index}
            className="font-bold text-orange-600 bg-orange-100/80 px-1.5 py-0.5 rounded text-[11px] inline-flex items-center gap-0.5"
          >
            <AtSign className="w-2.5 h-2.5 inline" />
            {part.slice(1)}
          </span>
        );
      }
      return <span key={index}>{part}</span>;
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full p-6 sm:p-8 relative border border-[#E5E3DD] max-h-[92vh] overflow-y-auto flex flex-col text-[#1A1A1A]">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-[#8A8A85] hover:text-[#1A1A1A] p-1.5 rounded-full hover:bg-[#F4F3EE] transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Top Header */}
        <div className="flex items-start justify-between gap-3 pr-8 pb-4 border-b border-[#E5E3DD]">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span
                className={`px-2.5 py-1 rounded-md text-xs font-bold border flex items-center space-x-1.5 ${categoryMeta.badgeText} ${categoryMeta.badgeBg}`}
              >
                <CategoryIcon className="w-3.5 h-3.5" />
                <span>{categoryMeta.label}</span>
              </span>

              <span
                className={`px-2.5 py-1 rounded-full text-xs font-bold border flex items-center space-x-1.5 ${statusMeta.badgeText} ${statusMeta.badgeBg} ${statusMeta.border}`}
              >
                <span className={`w-2 h-2 rounded-full ${statusMeta.dotColor}`}></span>
                <span>{statusMeta.label}</span>
              </span>

              <span className="text-xs text-[#8A8A85] font-mono">ID: {issue.id}</span>
            </div>

            <h1 className="text-xl sm:text-2xl font-extrabold text-[#1A1A1A] leading-snug">
              {issue.title}
            </h1>
          </div>

          <div className="flex flex-col items-end shrink-0">
            <div className="px-3 py-1.5 rounded-xl bg-[#FAF9F5] border border-[#E5E3DD] text-right font-mono">
              <div className="text-[10px] uppercase tracking-wider text-[#8A8A85] font-bold">
                Civic Priority
              </div>
              <div className="text-lg font-black text-[#EA580C]">
                {issue.priority_score} <span className="text-xs font-normal text-[#8A8A85]">/100</span>
              </div>
            </div>
          </div>
        </div>

        {/* Lifecycle Stepper */}
        <div className="py-4 border-b border-[#E5E3DD]">
          <div className="flex items-center justify-between relative">
            <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-[#E5E3DD] -translate-y-1/2 z-0"></div>
            {steps.map((s, idx) => {
              const state = getStepState(s.key);
              return (
                <div key={s.key} className="flex flex-col items-center relative z-10 bg-white px-2">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition ${
                      state === 'completed'
                        ? 'bg-emerald-600 text-white ring-4 ring-emerald-100'
                        : state === 'current'
                        ? 'bg-[#EA580C] text-white ring-4 ring-orange-100 animate-pulse'
                        : 'bg-[#F4F3EE] text-[#8A8A85] border border-[#E5E3DD]'
                    }`}
                  >
                    {state === 'completed' ? <Check className="w-4 h-4" /> : idx + 1}
                  </div>
                  <span
                    className={`text-[11px] font-semibold mt-1 font-mono ${
                      state === 'current'
                        ? 'text-[#EA580C]'
                        : state === 'completed'
                        ? 'text-emerald-700'
                        : 'text-[#8A8A85]'
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>
          {issue.status === 'rejected' && (
            <div className="mt-3 p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>
                <strong>Report Rejected:</strong> {issue.rejected_reason || 'Out of municipal jurisdiction.'}
              </span>
            </div>
          )}
        </div>

        {/* Main Tab Navigation */}
        <div className="flex items-center space-x-2 pt-3 pb-2 border-b border-[#E5E3DD] text-xs font-bold">
          <button
            onClick={() => setActiveTab('details')}
            className={`pb-2 px-3 border-b-2 transition cursor-pointer ${
              activeTab === 'details'
                ? 'border-[#EA580C] text-[#EA580C]'
                : 'border-transparent text-[#8A8A85] hover:text-[#1A1A1A]'
            }`}
          >
            Report Details
          </button>
          <button
            onClick={() => setActiveTab('triage')}
            className={`pb-2 px-3 border-b-2 transition flex items-center space-x-1 cursor-pointer ${
              activeTab === 'triage'
                ? 'border-[#EA580C] text-[#EA580C]'
                : 'border-transparent text-[#8A8A85] hover:text-[#1A1A1A]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Risk & Triage</span>
          </button>
          <button
            onClick={() => setActiveTab('timeline')}
            className={`pb-2 px-3 border-b-2 transition flex items-center space-x-1 cursor-pointer ${
              activeTab === 'timeline'
                ? 'border-[#EA580C] text-[#EA580C]'
                : 'border-transparent text-[#8A8A85] hover:text-[#1A1A1A]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Official Actions ({updates.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('comments')}
            className={`pb-2 px-3 border-b-2 transition flex items-center space-x-1 cursor-pointer ${
              activeTab === 'comments'
                ? 'border-[#EA580C] text-[#EA580C]'
                : 'border-transparent text-[#8A8A85] hover:text-[#1A1A1A]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Discussion ({comments.length})</span>
          </button>
        </div>

        {/* Content Area Based on Active Tab */}
        <div className="py-4 flex-1 space-y-5">
          {activeTab === 'details' && (
            <div className="space-y-4">
              {/* Media Photo */}
              {issue.media_url && (
                <div className="relative rounded-2xl overflow-hidden bg-[#FAF9F5] border border-[#E5E3DD]">
                  <img
                    src={issue.media_url}
                    alt={issue.title}
                    className="w-full max-h-72 object-cover"
                  />
                  <div className="absolute bottom-2 left-2 bg-black/75 text-white text-xs px-2.5 py-1 rounded-lg backdrop-blur-xs font-mono">
                    Citizen Photo Evidence
                  </div>
                </div>
              )}

              {/* Tagged Officials & People */}
              {issue.tagged_users && issue.tagged_users.length > 0 && (
                <div className="bg-[#FAF9F5] border border-[#E5E3DD] p-3 rounded-2xl">
                  <span className="text-[11px] font-bold text-[#8A8A85] uppercase tracking-wider block mb-1.5 flex items-center gap-1 font-mono">
                    <AtSign className="w-3.5 h-3.5 text-[#EA580C]" />
                    <span>Tagged Officials & Contacts</span>
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {issue.tagged_users.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-white text-[#1A1A1A] border border-[#E5E3DD]"
                      >
                        <AtSign className="w-3 h-3 text-[#EA580C]" />
                        <span>{tag}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Description */}
              <div>
                <h4 className="text-xs font-bold text-[#8A8A85] uppercase tracking-wider mb-1 font-mono">
                  Citizen Description
                </h4>
                <p className="text-sm text-[#1A1A1A] leading-relaxed bg-[#FAF9F5] p-3.5 rounded-2xl border border-[#E5E3DD]">
                  {issue.description}
                </p>
              </div>

              {/* Location details */}
              <div className="bg-[#FAF9F5] p-3.5 rounded-2xl border border-[#E5E3DD]">
                <h4 className="text-xs font-bold text-[#8A8A85] uppercase tracking-wider mb-1.5 font-mono">
                  Nagpur Geolocation
                </h4>
                <div className="flex items-start space-x-2 text-xs text-[#595959]">
                  <MapPin className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-[#1A1A1A]">{issue.address_text || 'Nagpur, Maharashtra'}</p>
                    <p className="text-[#8A8A85] font-mono mt-0.5">
                      Coordinates: {issue.latitude.toFixed(4)}° N, {issue.longitude.toFixed(4)}° E
                    </p>
                  </div>
                </div>
              </div>

              {/* Resolution proof comparison if resolved */}
              {issue.status === 'resolved' && (
                <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl space-y-3">
                  <div className="flex items-center space-x-2 text-emerald-800 font-bold text-sm">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span>Official Resolution Verified & Closed</span>
                  </div>
                  {updates.find(u => u.update_type === 'resolution_proof')?.proof_media_url && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
                      <div>
                        <span className="text-[11px] font-bold text-[#8A8A85] uppercase block mb-1 font-mono">
                          Before (Reported)
                        </span>
                        <img
                          src={issue.media_url || 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=500'}
                          alt="Before"
                          className="w-full h-36 object-cover rounded-xl border border-[#E5E3DD]"
                        />
                      </div>
                      <div>
                        <span className="text-[11px] font-bold text-emerald-700 uppercase block mb-1 font-mono">
                          After (Official Proof)
                        </span>
                        <img
                          src={updates.find(u => u.update_type === 'resolution_proof')?.proof_media_url}
                          alt="After Resolution"
                          className="w-full h-36 object-cover rounded-xl border border-emerald-300 ring-2 ring-emerald-200"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'triage' && (
            <div className="space-y-4">
              <div className="bg-[#FAF9F5] p-5 rounded-2xl border border-[#E5E3DD] shadow-2xs">
                <div className="flex items-center space-x-2 mb-3">
                  <ShieldCheck className="w-5 h-5 text-[#EA580C]" />
                  <h3 className="font-bold text-[#1A1A1A] text-sm">
                    SmartSetu Civic Risk & Technical Assessment
                  </h3>
                </div>

                {/* Score Meters */}
                <div className="grid grid-cols-3 gap-3 mb-4">
                  <div className="bg-white p-3 rounded-xl border border-[#E5E3DD] text-center font-mono">
                    <span className="text-[11px] font-bold text-[#8A8A85] uppercase">Severity</span>
                    <div className="text-xl font-black text-red-600 mt-0.5">
                      {issue.ai_severity || 5} <span className="text-xs font-normal text-[#8A8A85]">/10</span>
                    </div>
                    <div className="w-full bg-[#F4F3EE] rounded-full h-1.5 mt-1.5 overflow-hidden">
                      <div
                        className="bg-red-500 h-full rounded-full"
                        style={{ width: `${((issue.ai_severity || 5) / 10) * 100}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="bg-white p-3 rounded-xl border border-[#E5E3DD] text-center font-mono">
                    <span className="text-[11px] font-bold text-[#8A8A85] uppercase">Urgency</span>
                    <div className="text-xl font-black text-amber-600 mt-0.5">
                      {issue.ai_urgency || 5} <span className="text-xs font-normal text-[#8A8A85]">/10</span>
                    </div>
                    <div className="w-full bg-[#F4F3EE] rounded-full h-1.5 mt-1.5 overflow-hidden">
                      <div
                        className="bg-amber-500 h-full rounded-full"
                        style={{ width: `${((issue.ai_urgency || 5) / 10) * 100}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="bg-white p-3 rounded-xl border border-[#E5E3DD] text-center font-mono">
                    <span className="text-[11px] font-bold text-[#8A8A85] uppercase">Impact</span>
                    <div className="text-xl font-black text-sky-600 mt-0.5">
                      {issue.ai_impact || 5} <span className="text-xs font-normal text-[#8A8A85]">/10</span>
                    </div>
                    <div className="w-full bg-[#F4F3EE] rounded-full h-1.5 mt-1.5 overflow-hidden">
                      <div
                        className="bg-sky-500 h-full rounded-full"
                        style={{ width: `${((issue.ai_impact || 5) / 10) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                </div>

                {/* Executive Summary */}
                <div className="mb-3">
                  <h4 className="text-xs font-bold text-[#8A8A85] uppercase tracking-wider mb-1 font-mono">
                    Executive Municipal Assessment
                  </h4>
                  <p className="text-xs text-[#1A1A1A] leading-relaxed bg-white p-3 rounded-xl border border-[#E5E3DD]">
                    {issue.ai_summary || 'Assessed by Nagpur Civic Triage Engine.'}
                  </p>
                </div>

                {/* Technical Reasoning */}
                <div>
                  <h4 className="text-xs font-bold text-[#8A8A85] uppercase tracking-wider mb-1 font-mono">
                    Technical Ground Analysis
                  </h4>
                  <p className="text-xs text-[#595959] leading-relaxed bg-white p-3 rounded-xl border border-[#E5E3DD]">
                    {issue.ai_reasoning || 'Evaluated against municipal road infrastructure and safety guidelines.'}
                  </p>
                </div>
              </div>

              {/* Civic Priority Engine Formula Card */}
              <div className="bg-[#FAF9F5] p-4 rounded-2xl border border-[#E5E3DD]">
                <h4 className="text-xs font-bold text-[#1A1A1A] uppercase tracking-wider mb-2 flex items-center space-x-1.5 font-mono">
                  <Flame className="w-4 h-4 text-[#EA580C]" />
                  <span>Civic Priority Engine Weighting</span>
                </h4>
                <div className="space-y-1.5 text-xs text-[#595959]">
                  <div className="flex justify-between">
                    <span>Structural Hazard Index (Severity 35% + Urgency 35% + Impact 30%):</span>
                    <span className="font-mono font-semibold text-[#1A1A1A]">
                      {(((issue.ai_severity || 5) * 0.35 + (issue.ai_urgency || 5) * 0.35 + (issue.ai_impact || 5) * 0.30) * 8.0).toFixed(1)} pts
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Community Signals ({issue.pins_count} pins + {issue.likes_count} likes + {issue.comments_count} comments):</span>
                    <span className="font-mono font-semibold text-[#1A1A1A]">
                      +{(Math.min(15, (issue.pins_count * 2.0) + (issue.likes_count * 0.5) + (issue.comments_count * 0.3))).toFixed(1)} pts
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[#E5E3DD] text-[#1A1A1A] font-bold">
                    <span>Final Civic Priority Score:</span>
                    <span className="text-[#EA580C] text-sm font-black font-mono">{issue.priority_score} / 100</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'timeline' && (
            <div className="space-y-4">
              <div className="space-y-3">
                {updates.length === 0 ? (
                  <p className="text-xs text-[#8A8A85] text-center py-6 font-mono">
                    No official updates posted yet. Awaiting NMC engineer review.
                  </p>
                ) : (
                  updates.map((upd) => (
                    <div
                      key={upd.id}
                      className="p-3.5 rounded-2xl bg-[#FAF9F5] border border-[#E5E3DD] flex items-start space-x-3 text-xs"
                    >
                      <div className="p-2 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 shrink-0 mt-0.5">
                        <ShieldCheck className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#1A1A1A]">{upd.official_name}</span>
                          <span className="text-[10px] text-[#8A8A85] font-mono">
                            {new Date(upd.created_at).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#8A8A85] font-medium font-mono">{upd.official_department}</p>
                        <p className="mt-1.5 text-[#1A1A1A] leading-relaxed">{upd.message}</p>
                        {upd.proof_media_url && (
                          <div className="mt-2.5">
                            <span className="text-[10px] font-bold text-emerald-700 uppercase block mb-1 font-mono">
                              Resolution Photograph:
                            </span>
                            <img
                              src={upd.proof_media_url}
                              alt="Proof"
                              className="max-h-48 rounded-xl object-cover border border-emerald-300"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Official Response Box for Officials */}
              {isOfficial && (
                <form onSubmit={handleOfficialResponse} className="pt-3 border-t border-[#E5E3DD]">
                  <label className="block text-xs font-bold text-[#8A8A85] uppercase tracking-wider mb-1.5 font-mono">
                    Post Official Response (Public to Citizens)
                  </label>
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      value={officialMessage}
                      onChange={(e) => setOfficialMessage(e.target.value)}
                      placeholder="e.g. Ward 12 crew has inspected site and scheduled asphalt patching..."
                      className="flex-1 px-4 py-2 bg-white border border-[#E5E3DD] rounded-xl text-xs text-[#1A1A1A] placeholder-[#8A8A85] focus:outline-hidden focus:border-[#EA580C]"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[#EA580C] hover:bg-[#C2410C] text-white rounded-xl text-xs font-bold flex items-center space-x-1 cursor-pointer transition"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Post</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {activeTab === 'comments' && (
            <div className="space-y-4">
              {/* Tag Shortcut Bar */}
              <div className="bg-[#FAF9F5] p-2.5 rounded-xl border border-[#E5E3DD]">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-bold text-[#8A8A85] flex items-center gap-1 font-mono">
                    <AtSign className="w-3 h-3 text-[#EA580C]" />
                    <span>Quick Tag People:</span>
                  </span>
                  {replyingTo && (
                    <span className="text-[10px] text-orange-800 bg-orange-50 border border-orange-200 px-2 py-0.5 rounded font-bold flex items-center gap-1 font-mono">
                      <CornerDownRight className="w-3 h-3" />
                      <span>Replying to @{replyingTo}</span>
                      <button
                        type="button"
                        onClick={() => setReplyingTo(null)}
                        className="ml-1 hover:text-red-600 cursor-pointer"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() => handleInsertTag(issue.reporter_name)}
                    className="text-[10px] px-2 py-0.5 rounded bg-white hover:bg-[#F4F3EE] border border-[#E5E3DD] text-[#1A1A1A] font-semibold flex items-center gap-0.5 cursor-pointer"
                  >
                    <AtSign className="w-2.5 h-2.5 text-[#EA580C]" />
                    <span>{issue.reporter_name} (Reporter)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInsertTag('Er. Rajesh Kulkarni (NMC)')}
                    className="text-[10px] px-2 py-0.5 rounded bg-white hover:bg-[#F4F3EE] border border-[#E5E3DD] text-[#1A1A1A] font-semibold flex items-center gap-0.5 cursor-pointer"
                  >
                    <AtSign className="w-2.5 h-2.5 text-[#EA580C]" />
                    <span>Er. Rajesh Kulkarni</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInsertTag('Dr. Sunita Meshram')}
                    className="text-[10px] px-2 py-0.5 rounded bg-white hover:bg-[#F4F3EE] border border-[#E5E3DD] text-[#1A1A1A] font-semibold flex items-center gap-0.5 cursor-pointer"
                  >
                    <AtSign className="w-2.5 h-2.5 text-[#EA580C]" />
                    <span>Dr. Sunita Meshram</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInsertTag('Dr. Abhijit Chaudhari, IAS')}
                    className="text-[10px] px-2 py-0.5 rounded bg-white hover:bg-[#F4F3EE] border border-[#E5E3DD] text-[#1A1A1A] font-semibold flex items-center gap-0.5 cursor-pointer"
                  >
                    <AtSign className="w-2.5 h-2.5 text-[#EA580C]" />
                    <span>Commissioner</span>
                  </button>
                </div>
              </div>

              {/* Comment Input */}
              <form onSubmit={handlePostComment} className="flex space-x-2">
                <input
                  ref={commentInputRef}
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Add a citizen comment, reply, or tag with @Name..."
                  className="flex-1 px-4 py-2.5 bg-white border border-[#E5E3DD] rounded-xl text-xs text-[#1A1A1A] placeholder-[#8A8A85] focus:outline-hidden focus:border-[#EA580C]"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-[#EA580C] hover:bg-[#C2410C] text-white rounded-xl text-xs font-bold flex items-center space-x-1 shadow-xs active:scale-95 cursor-pointer transition"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </form>

              {/* Comment List */}
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {comments.length === 0 ? (
                  <p className="text-xs text-[#8A8A85] text-center py-4 font-mono">No comments yet. Start the conversation!</p>
                ) : (
                  comments.map((c) => (
                    <div key={c.id} className="p-3 bg-[#FAF9F5] rounded-xl border border-[#E5E3DD] text-xs hover:border-[#D1CECE] transition">
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center space-x-1.5">
                          <img
                            src={c.user_avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                            alt={c.user_name}
                            className="w-5 h-5 rounded-full object-cover ring-1 ring-[#E5E3DD]"
                          />
                          <span className="font-bold text-[#1A1A1A]">{c.user_name}</span>
                          {c.user_role === 'official' && (
                            <span className="px-1.5 py-0.2 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[9px] font-bold font-mono">
                              NMC Official
                            </span>
                          )}
                          {c.reply_to_user && (
                            <span className="text-[10px] text-[#8A8A85] flex items-center gap-0.5 font-mono">
                              <CornerDownRight className="w-3 h-3 text-[#8A8A85]" />
                              <span>replying to @{c.reply_to_user}</span>
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-[#8A8A85] font-mono">
                          {new Date(c.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      <p className="text-[#1A1A1A] leading-relaxed pl-6">
                        {renderCommentBody(c.body)}
                      </p>

                      {/* Comment Action Footer: Reply & Like */}
                      <div className="mt-2 pl-6 flex items-center space-x-3 text-[11px]">
                        <button
                          type="button"
                          onClick={() => handleReplyToUser(c.user_name)}
                          className="text-[#8A8A85] hover:text-[#EA580C] font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <CornerDownRight className="w-3 h-3" />
                          <span>Reply</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleCommentLike(c.id)}
                          className={`flex items-center gap-1 font-semibold cursor-pointer ${
                            c.is_liked_by_me ? 'text-rose-600 font-bold' : 'text-[#8A8A85] hover:text-[#1A1A1A]'
                          }`}
                        >
                          <ThumbsUp className={`w-3 h-3 ${c.is_liked_by_me ? 'fill-rose-500 text-rose-500' : ''}`} />
                          <span>{(c.likes_count || 0) > 0 ? c.likes_count : 'Helpful'}</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Official Action Drawer if Logged In As Official */}
        {isOfficial && (
          <div className="mt-2 pt-3 pb-1 border-t border-[#E5E3DD] bg-[#FAF9F5] p-3 rounded-2xl">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-[#1A1A1A] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#EA580C]" />
                <span>NMC Official Actions ({currentUser.full_name})</span>
              </span>
              <span className="text-[10px] bg-orange-50 text-orange-800 border border-orange-200 font-bold px-2 py-0.5 rounded font-mono">
                Grievance Resolution Desk
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {issue.status === 'reported' && (
                <button
                  onClick={() => handleOfficialStatusChange('verified', 'Confirmed by Ward engineer team on site.')}
                  className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold rounded-xl transition flex items-center space-x-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Verify Issue</span>
                </button>
              )}

              {(issue.status === 'reported' || issue.status === 'verified') && (
                <button
                  onClick={() => handleOfficialStatusChange('in_progress', 'Maintenance crew deployed on site.')}
                  className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 text-xs font-bold rounded-xl transition flex items-center space-x-1 cursor-pointer"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Mark In Progress</span>
                </button>
              )}

              {issue.status !== 'resolved' && (
                <button
                  onClick={() => setShowResolveForm(!showResolveForm)}
                  className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold rounded-xl transition flex items-center space-x-1 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Upload Proof & Resolve</span>
                </button>
              )}

              {issue.status !== 'rejected' && issue.status !== 'resolved' && (
                <button
                  onClick={() => setShowRejectForm(!showRejectForm)}
                  className="px-3 py-1.5 bg-white hover:bg-red-50 hover:text-red-700 text-[#595959] border border-[#E5E3DD] text-xs font-semibold rounded-xl transition flex items-center space-x-1 cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>Reject / Out of Scope</span>
                </button>
              )}
            </div>

            {/* Resolve Form Dialog */}
            {showResolveForm && (
              <form onSubmit={handleOfficialResolve} className="mt-3 p-3.5 bg-white rounded-xl border border-emerald-200 space-y-3 text-xs shadow-2xs">
                <span className="font-bold text-emerald-700 block text-sm">Complete Issue Resolution</span>
                
                <CivicPhotoUploader
                  mediaUrl={resolutionProofUrl}
                  onChange={(dataUrl) => setResolutionProofUrl(dataUrl)}
                  label="Upload Repair / Verification Proof (PNG, JPG)"
                  required={true}
                />

                <div>
                  <label className="block text-[10px] font-bold text-[#8A8A85] uppercase mb-1 font-mono">
                    Completion Notes
                  </label>
                  <input
                    type="text"
                    value={officialMessage}
                    onChange={(e) => setOfficialMessage(e.target.value)}
                    placeholder="Work completed according to NMC technical standards."
                    className="w-full px-3 py-1.5 bg-[#FAF9F5] border border-[#E5E3DD] text-[#1A1A1A] rounded-lg text-xs"
                  />
                </div>
                <div className="flex justify-end space-x-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowResolveForm(false)}
                    className="px-3 py-1 bg-[#F4F3EE] hover:bg-[#E5E3DD] text-[#595959] rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg cursor-pointer transition shadow-xs"
                  >
                    Submit Resolution
                  </button>
                </div>
              </form>
            )}

            {/* Reject Form Dialog */}
            {showRejectForm && (
              <form onSubmit={handleOfficialReject} className="mt-3 p-3 bg-white rounded-xl border border-red-200 space-y-2 text-xs shadow-2xs">
                <span className="font-bold text-red-600 block">Reject Issue Report</span>
                <div>
                  <label className="block text-[10px] font-bold text-[#8A8A85] uppercase mb-1 font-mono">
                    Reason for Rejection *
                  </label>
                  <input
                    type="text"
                    required
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="e.g. Duplicate report / Private property / Outside NMC municipal boundary"
                    className="w-full px-3 py-1.5 bg-[#FAF9F5] border border-[#E5E3DD] text-[#1A1A1A] rounded-lg"
                  />
                </div>
                <div className="flex justify-end space-x-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowRejectForm(false)}
                    className="px-3 py-1 bg-[#F4F3EE] text-[#595959] rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1 bg-red-600 hover:bg-red-500 text-white font-bold rounded-lg cursor-pointer"
                  >
                    Confirm Rejection
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Modal Bottom Actions: Like, Pin, Done - Equal Sizing and Clean Typography */}
        <div className="pt-4 border-t border-[#E5E3DD] flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleToggleLike}
              className={`h-9 px-4 rounded-xl text-xs font-semibold transition flex items-center space-x-1.5 cursor-pointer active:scale-95 border ${
                issue.is_liked_by_me
                  ? 'bg-rose-50 text-rose-700 border-rose-200 shadow-2xs font-bold'
                  : 'bg-white text-[#595959] hover:text-[#1A1A1A] hover:bg-[#FAF9F5] border-[#E5E3DD]'
              }`}
            >
              <Heart className={`w-4 h-4 ${issue.is_liked_by_me ? 'fill-rose-500 text-rose-500' : 'text-[#8A8A85]'}`} />
              <span>{issue.likes_count} Likes</span>
            </button>

            <button
              onClick={handleTogglePin}
              className={`h-9 px-4 rounded-xl text-xs font-semibold transition flex items-center space-x-1.5 cursor-pointer active:scale-95 border ${
                issue.is_pinned_by_me
                  ? 'bg-amber-50 text-amber-800 border-amber-200 shadow-2xs font-bold'
                  : 'bg-white text-[#595959] hover:text-[#1A1A1A] hover:bg-[#FAF9F5] border-[#E5E3DD]'
              }`}
            >
              <Pin className={`w-4 h-4 ${issue.is_pinned_by_me ? 'fill-amber-500 text-amber-500' : 'text-[#8A8A85]'}`} />
              <span>{issue.pins_count} Pins</span>
            </button>
          </div>

          <button
            onClick={onClose}
            className="h-9 px-6 bg-[#1A1A1A] hover:bg-neutral-800 text-white text-xs font-bold rounded-xl border border-neutral-700 transition cursor-pointer active:scale-95 shadow-xs"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

