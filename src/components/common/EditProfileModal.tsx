import React, { useState } from 'react';
import { Profile } from '../../types';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Building2,
  ShieldCheck,
  LogOut,
  X,
  Check,
  Camera,
  Sparkles
} from 'lucide-react';

interface EditProfileModalProps {
  isOpen: boolean;
  currentUser: Profile;
  onClose: () => void;
  onSaveProfile: (updated: Profile) => void;
  onLogout: () => void;
}

const AVATAR_PRESETS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
  'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150',
];

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  isOpen,
  currentUser,
  onClose,
  onSaveProfile,
  onLogout,
}) => {
  const [fullName, setFullName] = useState(currentUser.full_name || '');
  const [phone, setPhone] = useState(currentUser.phone || '');
  const [wardOrDept, setWardOrDept] = useState(
    currentUser.department || currentUser.ward || ''
  );
  const [avatarUrl, setAvatarUrl] = useState(
    currentUser.avatar_url || AVATAR_PRESETS[0]
  );
  const [isSaved, setIsSaved] = useState(false);

  if (!isOpen) return null;

  const isOfficial = currentUser.role === 'official' || currentUser.role === 'admin';

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: Profile = {
      ...currentUser,
      full_name: fullName.trim() || currentUser.full_name,
      phone: phone.trim() || undefined,
      avatar_url: avatarUrl,
      department: isOfficial ? wardOrDept.trim() : undefined,
      ward: !isOfficial ? wardOrDept.trim() : undefined,
    };

    onSaveProfile(updated);
    setIsSaved(true);
    setTimeout(() => {
      setIsSaved(false);
      onClose();
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
      <div className="bg-white rounded-3xl border border-[#E5E3DD] w-full max-w-lg max-h-[90vh] flex flex-col p-6 sm:p-7 shadow-2xl space-y-5 animate-card-in overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5E3DD] pb-4 shrink-0">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-2xl bg-orange-100 text-[#EA580C] flex items-center justify-center shadow-2xs">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-base text-[#1A1A1A]">My Profile & Account</h3>
              <p className="text-xs text-[#8A8A85]">Manage personal details and session</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F4F3EE] hover:bg-[#EDECE6] flex items-center justify-center text-[#595959] hover:text-[#1A1A1A] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Current Identity Banner */}
        <div className="p-4 bg-[#FAF9F5] rounded-2xl border border-[#E5E3DD] flex items-center space-x-4">
          <div className="relative shrink-0">
            <img
              src={avatarUrl}
              alt={fullName}
              className="w-14 h-14 rounded-2xl object-cover ring-2 ring-orange-300 shadow-xs"
            />
            <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center space-x-2">
              <h4 className="font-black text-sm text-[#1A1A1A] truncate">{fullName || 'User'}</h4>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider font-mono border ${
                  isOfficial
                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}
              >
                {isOfficial ? 'NMC Official' : 'Citizen'}
              </span>
            </div>
            <p className="text-xs text-[#EA580C] font-mono mt-0.5">
              u/{fullName.toLowerCase().replace(/\s+/g, '_') || 'nagpur_user'}
            </p>
            <p className="text-[11px] text-[#8A8A85] truncate mt-0.5">
              {wardOrDept || (isOfficial ? 'NMC Municipal Dept' : 'Nagpur Ward')}
            </p>
          </div>
        </div>

        {/* Edit Profile Form */}
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#1A1A1A] uppercase tracking-wider font-mono">
              Choose Avatar
            </label>
            <div className="flex items-center space-x-2 overflow-x-auto pb-1">
              {AVATAR_PRESETS.map((url, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setAvatarUrl(url)}
                  className={`relative rounded-xl p-0.5 shrink-0 transition cursor-pointer ${
                    avatarUrl === url
                      ? 'ring-2 ring-[#EA580C] scale-105'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  <img
                    src={url}
                    alt={`Avatar option ${idx + 1}`}
                    className="w-10 h-10 rounded-lg object-cover"
                  />
                  {avatarUrl === url && (
                    <div className="absolute inset-0 bg-[#EA580C]/20 rounded-lg flex items-center justify-center">
                      <Check className="w-4 h-4 text-white drop-shadow-md" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-[#1A1A1A]">Full Name</label>
            <div className="relative flex items-center">
              <User className="w-4 h-4 text-[#8A8A85] absolute left-3.5 pointer-events-none" />
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5E3DD] focus:border-[#EA580C] focus:ring-2 focus:ring-orange-100 text-xs font-medium text-[#1A1A1A] placeholder-[#8A8A85] outline-hidden transition bg-white"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-[#1A1A1A]">Phone Number</label>
            <div className="relative flex items-center">
              <Phone className="w-4 h-4 text-[#8A8A85] absolute left-3.5 pointer-events-none" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98220 12345"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5E3DD] focus:border-[#EA580C] focus:ring-2 focus:ring-orange-100 text-xs font-medium text-[#1A1A1A] placeholder-[#8A8A85] outline-hidden transition bg-white"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-[#1A1A1A]">
              {isOfficial ? 'Department / Division' : 'Nagpur Ward / Zone'}
            </label>
            <div className="relative flex items-center">
              {isOfficial ? (
                <Building2 className="w-4 h-4 text-[#8A8A85] absolute left-3.5 pointer-events-none" />
              ) : (
                <MapPin className="w-4 h-4 text-[#8A8A85] absolute left-3.5 pointer-events-none" />
              )}
              <input
                type="text"
                value={wardOrDept}
                onChange={(e) => setWardOrDept(e.target.value)}
                placeholder={isOfficial ? 'Roads & Infrastructure (PWD)' : 'Ward 14 - Dharampeth'}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5E3DD] focus:border-[#EA580C] focus:ring-2 focus:ring-orange-100 text-xs font-medium text-[#1A1A1A] placeholder-[#8A8A85] outline-hidden transition bg-white"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-bold text-xs flex items-center justify-center space-x-2 transition cursor-pointer shadow-sm shadow-orange-500/20 active:scale-98"
          >
            {isSaved ? (
              <>
                <Check className="w-4 h-4" />
                <span>Profile Saved!</span>
              </>
            ) : (
              <span>Save Profile Changes</span>
            )}
          </button>
        </form>

        {/* Section 2: Account & Logout */}
        <div className="pt-4 border-t border-[#E5E3DD] space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-xs font-bold text-[#1A1A1A]">Session Management</h4>
              <p className="text-[11px] text-[#8A8A85]">Sign out of your active SmartSetu session</p>
            </div>
            <button
              onClick={() => {
                onClose();
                onLogout();
              }}
              className="py-2 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs flex items-center space-x-1.5 transition cursor-pointer active:scale-95"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
