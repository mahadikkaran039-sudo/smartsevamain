import React, { useState, useEffect } from 'react';
import { Profile, UserRole } from '../../types';
import {
  Building2,
  User,
  ArrowRight,
  Lock,
  Mail,
  AlertCircle,
  Eye,
  EyeOff,
  HeartHandshake,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  MapPin
} from 'lucide-react';
import { supabaseSignIn, supabaseSignUp, isSupabaseConfigured } from '../../lib/supabase';
import { civicService } from '../../services/civicService';

interface AuthPageProps {
  allProfiles: Profile[];
  onLoginSuccess: (user: Profile, initialView: 'feed' | 'official') => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ allProfiles, onLoginSuccess }) => {
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [selectedRole, setSelectedRole] = useState<UserRole>('citizen');
  const [fullNameInput, setFullNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('aniket.deshmukh@nagpur.in');
  const [passwordInput, setPasswordInput] = useState('citizen123');
  const [departmentOrWardInput, setDepartmentOrWardInput] = useState('Ward 14 - Dharampeth');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const supabaseConnected = isSupabaseConfigured();

  // Check URL parameters for preset credentials
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const roleParam = params.get('role');
      const idParam = params.get('id');

      if (roleParam === 'official' || roleParam === 'gov' || roleParam === 'officer' || roleParam === 'admin') {
        setSelectedRole('official');
        setEmailInput('rajesh.kulkarni@pwd.ngp');
        setPasswordInput('officer123');
        setDepartmentOrWardInput('Roads & Infrastructure (PWD)');
      } else if (roleParam === 'citizen' || roleParam === 'client') {
        setSelectedRole('citizen');
        setEmailInput('aniket.deshmukh@nagpur.in');
        setPasswordInput('citizen123');
        setDepartmentOrWardInput('Ward 14 - Dharampeth');
      }

      if (idParam) {
        const found = allProfiles.find((p) => p.id === idParam);
        if (found) {
          setSelectedRole(found.role);
          setEmailInput(found.id.includes('@') ? found.id : `${found.id}@nagpur.gov.in`);
          setPasswordInput('demo123');
          setDepartmentOrWardInput(found.department || found.ward || 'Nagpur Central');
        }
      }
    } catch {
      // safe fallback
    }
  }, [allProfiles]);

  const handleRoleChange = (role: UserRole) => {
    setSelectedRole(role);
    setErrorMessage(null);
    if (role === 'citizen') {
      setEmailInput('aniket.deshmukh@nagpur.in');
      setPasswordInput('citizen123');
      setDepartmentOrWardInput('Ward 14 - Dharampeth');
    } else {
      setEmailInput('rajesh.kulkarni@pwd.ngp');
      setPasswordInput('officer123');
      setDepartmentOrWardInput('Roads & Infrastructure (PWD)');
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const email = emailInput.trim();
    const password = passwordInput.trim();

    if (!email) {
      setErrorMessage('Please enter your email or identifier');
      return;
    }

    if (!password) {
      setErrorMessage('Please enter your password');
      return;
    }

    if (authMode === 'signup' && !fullNameInput.trim()) {
      setErrorMessage('Please enter your full name');
      return;
    }

    setIsLoading(true);

    try {
      if (authMode === 'signup') {
        // Sign Up Flow
        if (supabaseConnected) {
          const { user, profile, error } = await supabaseSignUp(
            email,
            password,
            fullNameInput,
            selectedRole,
            departmentOrWardInput
          );

          if (error && !error.includes('already registered')) {
            console.warn('Signup notice:', error);
          }

          if (profile) {
            civicService.addOrUpdateProfile(profile);
            onLoginSuccess(profile, profile.role === 'official' ? 'official' : 'feed');
            return;
          }
        }

        // Local creation fallback
        const newProfile: Profile = {
          id: `usr-${Date.now().toString().slice(-6)}`,
          role: selectedRole,
          full_name: fullNameInput.trim(),
          avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(fullNameInput)}`,
          department: selectedRole === 'official' ? departmentOrWardInput : undefined,
          ward: selectedRole === 'citizen' ? departmentOrWardInput : undefined,
          created_at: new Date().toISOString(),
        };

        civicService.addOrUpdateProfile(newProfile);
        onLoginSuccess(newProfile, newProfile.role === 'official' ? 'official' : 'feed');
      } else {
        // Sign In Flow
        if (supabaseConnected) {
          const { profile, error } = await supabaseSignIn(email, password);
          if (profile) {
            civicService.addOrUpdateProfile(profile);
            onLoginSuccess(profile, profile.role === 'official' ? 'official' : 'feed');
            return;
          } else if (error && !error.includes('Invalid login credentials')) {
            console.warn('Signin attempt:', error);
          }
        }

        // Match against existing profiles or create active session
        const trimmedEmail = email.toLowerCase();
        let matchedProfile = allProfiles.find(
          (p) =>
            p.id.toLowerCase() === trimmedEmail ||
            p.full_name.toLowerCase().includes(trimmedEmail.split('@')[0])
        );

        if (!matchedProfile) {
          if (selectedRole === 'official') {
            matchedProfile = allProfiles.find((p) => p.role === 'official' || p.role === 'admin');
          } else {
            matchedProfile = allProfiles.find((p) => p.role === 'citizen');
          }
        }

        const targetUser = matchedProfile || allProfiles[0];
        civicService.setCurrentUser(targetUser.id);
        const isGovRole = targetUser.role === 'official' || targetUser.role === 'admin' || selectedRole === 'official';
        onLoginSuccess(targetUser, isGovRole ? 'official' : 'feed');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#1A1A1A] flex items-center justify-center p-4 selection:bg-orange-100 selection:text-[#EA580C]">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#E5E3DD] p-6 sm:p-8 shadow-xl shadow-neutral-900/5 space-y-5 animate-card-in">
        {/* App Name & Social Helping Hands Emblem */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-[#EA580C] to-[#F97316] text-white shadow-md shadow-orange-500/20 mb-1">
            <HeartHandshake className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-[#1A1A1A]">
              Smart<span className="text-[#EA580C]">Setu</span>
            </h1>
            <p className="text-xs font-semibold text-[#8A8A85] tracking-wide">
              Nagpur Municipal Grievance & Civic Action
            </p>
          </div>
        </div>

        {/* Sign In vs Sign Up Tabs */}
        <div className="grid grid-cols-2 p-1 bg-[#FAF9F5] border border-[#E5E3DD] rounded-xl text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setAuthMode('signin');
              setErrorMessage(null);
            }}
            className={`py-1.5 rounded-lg transition cursor-pointer ${
              authMode === 'signin'
                ? 'bg-white text-[#EA580C] shadow-2xs border border-[#E5E3DD]'
                : 'text-[#595959] hover:text-[#1A1A1A]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode('signup');
              setErrorMessage(null);
            }}
            className={`py-1.5 rounded-lg transition cursor-pointer ${
              authMode === 'signup'
                ? 'bg-white text-[#EA580C] shadow-2xs border border-[#E5E3DD]'
                : 'text-[#595959] hover:text-[#1A1A1A]'
            }`}
          >
            Sign Up
          </button>
        </div>

        {/* Role Selector (Citizen vs NMC Officer) */}
        <div>
          <label className="block text-[11px] font-bold text-[#8A8A85] mb-1.5 uppercase tracking-wider font-mono">
            Select Role / Portal
          </label>
          <div className="grid grid-cols-2 p-1 bg-[#FAF9F5] border border-[#E5E3DD] rounded-2xl gap-1">
            <button
              type="button"
              onClick={() => handleRoleChange('citizen')}
              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition cursor-pointer ${
                selectedRole === 'citizen'
                  ? 'bg-white text-[#EA580C] shadow-xs border border-[#E5E3DD]'
                  : 'text-[#595959] hover:text-[#1A1A1A]'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Citizen</span>
            </button>

            <button
              type="button"
              onClick={() => handleRoleChange('official')}
              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition cursor-pointer ${
                selectedRole === 'official'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-[#595959] hover:text-[#1A1A1A]'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>NMC Officer</span>
            </button>
          </div>
        </div>

        {/* Error Notification */}
        {errorMessage && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Form Inputs */}
        <form onSubmit={handleFormSubmit} className="space-y-3.5">
          {authMode === 'signup' && (
            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#1A1A1A]">Full Name</label>
              <div className="relative flex items-center">
                <User className="w-4 h-4 text-[#8A8A85] absolute left-3.5 pointer-events-none" />
                <input
                  type="text"
                  value={fullNameInput}
                  onChange={(e) => setFullNameInput(e.target.value)}
                  placeholder={selectedRole === 'official' ? 'Er. Rajesh Kulkarni' : 'Aniket Deshmukh'}
                  className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#E5E3DD] focus:border-[#EA580C] focus:ring-2 focus:ring-orange-100 text-xs font-medium text-[#1A1A1A] placeholder-[#8A8A85] outline-hidden transition bg-white"
                  required
                />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="block text-xs font-bold text-[#1A1A1A]">
              {selectedRole === 'official' ? 'Official Email / Employee Code' : 'Email Address'}
            </label>
            <div className="relative flex items-center">
              <Mail className="w-4 h-4 text-[#8A8A85] absolute left-3.5 pointer-events-none" />
              <input
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder={selectedRole === 'official' ? 'rajesh.kulkarni@pwd.ngp' : 'aniket.deshmukh@nagpur.in'}
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#E5E3DD] focus:border-[#EA580C] focus:ring-2 focus:ring-orange-100 text-xs font-medium text-[#1A1A1A] placeholder-[#8A8A85] outline-hidden transition bg-white"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-[#1A1A1A]">Password</label>
            <div className="relative flex items-center">
              <Lock className="w-4 h-4 text-[#8A8A85] absolute left-3.5 pointer-events-none" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-10 py-2 rounded-xl border border-[#E5E3DD] focus:border-[#EA580C] focus:ring-2 focus:ring-orange-100 text-xs font-medium text-[#1A1A1A] placeholder-[#8A8A85] outline-hidden transition bg-white"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 text-[#8A8A85] hover:text-[#1A1A1A] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {authMode === 'signup' && (
            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#1A1A1A]">
                {selectedRole === 'official' ? 'Department / Division' : 'Nagpur Ward / Zone'}
              </label>
              <div className="relative flex items-center">
                <MapPin className="w-4 h-4 text-[#8A8A85] absolute left-3.5 pointer-events-none" />
                <input
                  type="text"
                  value={departmentOrWardInput}
                  onChange={(e) => setDepartmentOrWardInput(e.target.value)}
                  placeholder={selectedRole === 'official' ? 'Roads & Infrastructure (PWD)' : 'Ward 14 - Dharampeth'}
                  className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#E5E3DD] focus:border-[#EA580C] focus:ring-2 focus:ring-orange-100 text-xs font-medium text-[#1A1A1A] placeholder-[#8A8A85] outline-hidden transition bg-white"
                />
              </div>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className={`w-full py-2.5 rounded-2xl font-bold text-xs sm:text-sm text-white flex items-center justify-center space-x-2 transition shadow-md cursor-pointer active:scale-98 mt-2 ${
              selectedRole === 'official'
                ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-500/20'
                : 'bg-[#EA580C] hover:bg-[#C2410C] shadow-orange-500/20'
            }`}
          >
            {isLoading ? (
              <span>Authenticating...</span>
            ) : (
              <>
                <span>{authMode === 'signup' ? 'Create SmartSetu Account' : 'Sign In'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Quick Demo Instant Access */}
        <div className="pt-2 border-t border-[#E5E3DD] text-center">
          <p className="text-[10px] font-mono text-[#8A8A85] mb-2 uppercase tracking-wider">Quick Instant Access</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                const citizen = allProfiles.find((p) => p.role === 'citizen') || allProfiles[0];
                civicService.setCurrentUser(citizen.id);
                onLoginSuccess(citizen, 'feed');
              }}
              className="py-1.5 px-2.5 rounded-xl border border-[#E5E3DD] hover:bg-[#FAF9F5] text-[11px] font-bold text-[#4B5563] hover:text-[#EA580C] transition cursor-pointer flex items-center justify-center space-x-1.5"
            >
              <User className="w-3 h-3 text-[#EA580C]" />
              <span>Demo Citizen</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const official = allProfiles.find((p) => p.role === 'official' || p.role === 'admin') || allProfiles[2] || allProfiles[0];
                civicService.setCurrentUser(official.id);
                onLoginSuccess(official, 'official');
              }}
              className="py-1.5 px-2.5 rounded-xl border border-[#E5E3DD] hover:bg-[#FAF9F5] text-[11px] font-bold text-[#4B5563] hover:text-indigo-600 transition cursor-pointer flex items-center justify-center space-x-1.5"
            >
              <Building2 className="w-3 h-3 text-indigo-600" />
              <span>Demo NMC Officer</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

