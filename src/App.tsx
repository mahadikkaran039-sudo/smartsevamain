import React, { useState, useEffect } from 'react';
import { Issue, Profile, IssueCategory } from './types';
import { civicService } from './services/civicService';
import { supabaseSignOut, getSupabaseCurrentSession, isSupabaseConfigured } from './lib/supabase';
import { Header } from './components/common/Header';
import { CitizenFeed } from './components/citizen/CitizenFeed';
import { NagpurMapView } from './components/citizen/NagpurMapView';
import { GovernmentDashboard } from './components/government/GovernmentDashboard';
import { CitizenSubmissionsView } from './components/citizen/CitizenSubmissionsView';
import { CreateIssueModal } from './components/citizen/CreateIssueModal';
import { IssueDetailModal } from './components/citizen/IssueDetailModal';
import { DemoGuideModal } from './components/common/DemoGuideModal';
import { EditProfileModal } from './components/common/EditProfileModal';
import { RedditRightSidebar } from './components/common/RedditRightSidebar';
import { AuthPage } from './components/auth/AuthPage';
import { CheckCircle2, AlertCircle, Sparkles, Users, Compass, Plus, Building2, User, FileText } from 'lucide-react';

interface ToastState {
  id: number;
  message: string;
  type?: 'success' | 'info' | 'warning';
}

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autologin') === 'true') return true;
      return localStorage.getItem('nagpur_civic_auth_v1') === 'true';
    } catch {
      return false;
    }
  });

  const [issues, setIssues] = useState<Issue[]>([]);
  const [currentUser, setCurrentUser] = useState<Profile>(civicService.getCurrentUser());
  const [allProfiles, setAllProfiles] = useState<Profile[]>(civicService.getAllProfiles());
  const isOfficial = currentUser.role === 'official' || currentUser.role === 'admin';
  const [activeView, setActiveView] = useState<'feed' | 'map' | 'official' | 'my_tasks' | 'analytics'>('feed');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeFeedTab, setActiveFeedTab] = useState<'all' | 'mine' | 'pinned' | 'resolved'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [initialMapLocation, setInitialMapLocation] = useState<{ address?: string; lat?: number; lng?: number } | null>(null);
  const [focusedMapIssueId, setFocusedMapIssueId] = useState<string | null>(null);
  const [isDemoGuideOpen, setIsDemoGuideOpen] = useState(false);
  const [isEditProfileModalOpen, setIsEditProfileModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastState[]>([]);

  const showToast = (message: string, type: 'success' | 'info' | 'warning' = 'info') => {
    const id = Date.now();
    setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  };

  const refreshData = () => {
    setIssues(civicService.getIssues());
    setCurrentUser(civicService.getCurrentUser());
    setAllProfiles(civicService.getAllProfiles());
    if (selectedIssue) {
      const refreshed = civicService.getIssueById(selectedIssue.id);
      setSelectedIssue(refreshed || null);
    }
  };

  useEffect(() => {
    refreshData();
    // Check active session
    getSupabaseCurrentSession().then(({ profile }) => {
      if (profile) {
        civicService.addOrUpdateProfile(profile);
        setCurrentUser(profile);
        setIsAuthenticated(true);
        refreshData();
      }
    });
  }, []);

  const handleUserChange = (userId: string) => {
    civicService.setCurrentUser(userId);
    const user = civicService.getCurrentUser();
    setCurrentUser(user);
    if (user.role === 'official' || user.role === 'admin') {
      setActiveView('official');
      showToast(`Logged in as ${user.full_name} (${user.department || 'NMC Official'})`, 'success');
    } else {
      setActiveView('feed');
      showToast(`Logged in as ${user.full_name} (Citizen)`, 'info');
    }
    refreshData();
  };

  const handleQuickRoleSwitch = (targetRole: 'citizen' | 'official') => {
    if (targetRole === 'citizen') {
      const citizen = allProfiles.find((p) => p.role === 'citizen') || allProfiles[0];
      handleUserChange(citizen.id);
      setActiveView('feed');
    } else {
      const official = allProfiles.find((p) => p.role === 'official') || allProfiles[2] || allProfiles[0];
      handleUserChange(official.id);
      setActiveView('official');
    }
  };

  const handleViewChange = (view: 'feed' | 'map' | 'official' | 'my_tasks' | 'analytics') => {
    setActiveView(view);
    if (view === 'feed') {
      showToast('Switched to SmartSetu Civic Feed', 'info');
    } else if (view === 'map') {
      showToast('Zero Mile GIS Nagpur Map', 'info');
    } else if (view === 'official') {
      showToast('NMC Official Triage Desk', 'success');
    } else if (view === 'my_tasks') {
      showToast('My Submitted Grievances & Tasks', 'info');
    }
  };

  const handleResetData = () => {
    if (confirm('Reset all civic data to Nagpur baseline?')) {
      civicService.resetToDefaults();
      refreshData();
      showToast('Civic data reset to default demo baseline', 'warning');
    }
  };

  const handleCreateIssue = async (data: {
    title: string;
    description: string;
    category: IssueCategory;
    latitude: number;
    longitude: number;
    address_text: string;
    media_url: string;
    media_type: 'image' | 'video';
  }) => {
    const created = await civicService.createIssue(data);
    refreshData();
    setSelectedIssue(created);
    showToast('Civic report submitted successfully!', 'success');
  };

  const handleToggleLike = (issueId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    civicService.toggleLike(issueId);
    refreshData();
  };

  const handleTogglePin = (issueId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    civicService.togglePin(issueId);
    refreshData();
    showToast('Updated saved issue status', 'info');
  };

  const handleSelectIssueById = (issueId: string) => {
    const issue = civicService.getIssueById(issueId);
    if (issue) {
      setSelectedIssue(issue);
    }
  };

  const handleLoginSuccess = (user: Profile, initialView: 'feed' | 'official') => {
    civicService.setCurrentUser(user.id);
    setCurrentUser(user);
    setActiveView(initialView);
    setIsAuthenticated(true);
    try {
      localStorage.setItem('nagpur_civic_auth_v1', 'true');
    } catch {
      // safe fallback
    }
    const roleLabel = user.role === 'official' || user.role === 'admin' ? user.department || 'NMC Officer' : 'Citizen';
    showToast(`Signed in as ${user.full_name} (${roleLabel})`, 'success');
    refreshData();
  };

  const handleLogout = () => {
    supabaseSignOut();
    setIsAuthenticated(false);
    try {
      localStorage.removeItem('nagpur_civic_auth_v1');
    } catch {
      // safe fallback
    }
    showToast('Signed out of SmartSetu session', 'info');
  };

  if (!isAuthenticated) {
    return (
      <AuthPage
        allProfiles={allProfiles}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#1A1A1A] flex flex-col font-sans selection:bg-[#EA580C] selection:text-white relative">
      {/* Dynamic Animated Feedback Toasts */}
      <div className="fixed top-16 right-4 z-50 flex flex-col gap-2 pointer-events-none max-w-sm w-full px-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`animate-toast pointer-events-auto flex items-center space-x-2 px-4 py-3 rounded-2xl shadow-xl border text-xs font-semibold backdrop-blur-md transition-all ${
              toast.type === 'success'
                ? 'bg-white text-[#1A1A1A] border-emerald-500/50 shadow-emerald-950/10'
                : toast.type === 'warning'
                ? 'bg-amber-50 text-amber-900 border-amber-300'
                : 'bg-white text-[#1A1A1A] border-[#EA580C]/40 shadow-orange-950/10'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : toast.type === 'warning' ? (
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            ) : (
              <Sparkles className="w-4 h-4 text-[#EA580C] shrink-0" />
            )}
            <span className="flex-1">{toast.message}</span>
          </div>
        ))}
      </div>

      {/* Clean Top Header */}
      <Header
        currentUser={currentUser}
        allProfiles={allProfiles}
        issues={issues}
        onUserChange={handleUserChange}
        onQuickRoleSwitch={handleQuickRoleSwitch}
        activeView={activeView}
        onViewChange={handleViewChange}
        onOpenCreateModal={() => setIsCreateModalOpen(true)}
        onOpenDemoGuide={() => setIsDemoGuideOpen(true)}
        onResetData={handleResetData}
        onSelectIssueById={handleSelectIssueById}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        activeFeedTab={activeFeedTab}
        onSelectFeedTab={setActiveFeedTab}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onLogout={handleLogout}
      />

      {/* Main Content Layout with Sidebar & Profile Card in Footer */}
      <div className="max-w-7xl w-full mx-auto px-3 sm:px-6 flex-1 py-4 sm:py-6 flex gap-6">
        <main className="flex-1 min-w-0 pb-16 sm:pb-6">
          {activeView === 'feed' && (
            <div className="animate-card-in">
              <CitizenFeed
                issues={issues}
                currentUser={currentUser}
                onSelectIssue={(issue) => setSelectedIssue(issue)}
                onOpenCreateModal={() => {
                  setInitialMapLocation(null);
                  setIsCreateModalOpen(true);
                }}
                onToggleLike={handleToggleLike}
                onTogglePin={handleTogglePin}
                onOpenMap={() => setActiveView('map')}
                onSelectMapIssue={(issue) => {
                  setFocusedMapIssueId(issue.id);
                  setActiveView('map');
                }}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                activeTab={activeFeedTab}
                onSelectTab={setActiveFeedTab}
                searchQuery={searchQuery}
              />
            </div>
          )}

          {activeView === 'map' && (
            <div className="animate-card-in w-full">
              <NagpurMapView
                issues={issues}
                onSelectIssue={(issue) => setSelectedIssue(issue)}
                focusedIssueId={focusedMapIssueId}
                onOpenCreateModal={(loc) => {
                  setInitialMapLocation(loc || null);
                  setIsCreateModalOpen(true);
                }}
                onToggleLike={handleToggleLike}
                onTogglePin={handleTogglePin}
              />
            </div>
          )}

          {activeView === 'official' && (
            <div className="animate-card-in w-full">
              <GovernmentDashboard
                issues={issues}
                currentUser={currentUser}
                onSelectIssue={(issue) => setSelectedIssue(issue)}
                onRefresh={refreshData}
                onSwitchToCitizenView={() => handleQuickRoleSwitch('citizen')}
                onViewChange={handleViewChange}
              />
            </div>
          )}

          {activeView === 'my_tasks' && (
            <div className="animate-card-in w-full">
              <CitizenSubmissionsView
                issues={issues}
                currentUser={currentUser}
                onSelectIssue={(issue) => setSelectedIssue(issue)}
                onOpenCreateModal={() => {
                  setInitialMapLocation(null);
                  setIsCreateModalOpen(true);
                }}
                onOpenMapToIssue={(issue) => {
                  setFocusedMapIssueId(issue.id);
                  setActiveView('map');
                }}
                onSwitchToFeed={() => setActiveView('feed')}
              />
            </div>
          )}
        </main>

        {/* Right Sidebar containing Live Radar and Footer Profile Card */}
        {activeView === 'feed' && (
          <RedditRightSidebar
            issues={issues}
            currentUser={currentUser}
            onOpenCreateModal={() => {
              setInitialMapLocation(null);
              setIsCreateModalOpen(true);
            }}
            onOpenDemoGuide={() => setIsDemoGuideOpen(true)}
            onSelectCategory={setSelectedCategory}
            onOpenMap={() => setActiveView('map')}
            onOpenProfileModal={() => setIsEditProfileModalOpen(true)}
          />
        )}
      </div>

      {/* Mobile Sticky Bottom Navigation Bar */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E5E3DD] px-3 py-1.5 flex items-center justify-between text-xs shadow-lg max-w-full">
        <button
          onClick={() => setActiveView('feed')}
          className={`flex-1 flex flex-col items-center py-1 cursor-pointer transition ${
            activeView === 'feed' ? 'text-[#EA580C] font-bold' : 'text-[#8A8A85] hover:text-[#1A1A1A]'
          }`}
        >
          <Users className="w-4 h-4" />
          <span className="text-[10px] mt-0.5">Feed</span>
        </button>

        <button
          onClick={() => setActiveView('map')}
          className={`flex-1 flex flex-col items-center py-1 cursor-pointer transition relative ${
            activeView === 'map' ? 'text-[#EA580C] font-bold' : 'text-[#8A8A85] hover:text-[#1A1A1A]'
          }`}
        >
          <Compass className="w-4 h-4" />
          <span className="text-[10px] mt-0.5">GIS Map</span>
          <span className="absolute top-1 right-[28%] w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
        </button>

        <button
          onClick={() => {
            setInitialMapLocation(null);
            setIsCreateModalOpen(true);
          }}
          className="w-10 h-10 -mt-4 mx-1 rounded-full bg-gradient-to-r from-[#EA580C] to-[#F97316] text-white flex items-center justify-center shadow-md shadow-orange-500/30 cursor-pointer active:scale-95 shrink-0"
          title="Report Civic Issue"
        >
          <Plus className="w-5 h-5" />
        </button>

        <button
          onClick={() => setActiveView(isOfficial ? 'official' : 'my_tasks')}
          className={`flex-1 flex flex-col items-center py-1 cursor-pointer transition ${
            (isOfficial ? activeView === 'official' : activeView === 'my_tasks')
              ? 'text-[#EA580C] font-bold'
              : 'text-[#8A8A85] hover:text-[#1A1A1A]'
          }`}
        >
          {isOfficial ? <Building2 className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
          <span className="text-[10px] mt-0.5">{isOfficial ? 'Desk' : 'My Tasks'}</span>
        </button>

        <button
          onClick={() => setIsEditProfileModalOpen(true)}
          className="flex-1 flex flex-col items-center py-1 cursor-pointer transition text-[#8A8A85] hover:text-[#EA580C]"
        >
          <User className="w-4 h-4" />
          <span className="text-[10px] mt-0.5">Profile</span>
        </button>
      </nav>

      {/* Create Issue Modal */}
      <CreateIssueModal
        isOpen={isCreateModalOpen}
        initialLocation={initialMapLocation}
        onClose={() => {
          setIsCreateModalOpen(false);
          setInitialMapLocation(null);
        }}
        onSubmit={handleCreateIssue}
      />

      {/* Issue Detail Thread Modal */}
      {selectedIssue && (
        <IssueDetailModal
          issue={selectedIssue}
          currentUser={currentUser}
          onClose={() => setSelectedIssue(null)}
          onIssueUpdated={refreshData}
        />
      )}

      {/* 3-Minute Demo Walkthrough Modal */}
      <DemoGuideModal
        isOpen={isDemoGuideOpen}
        onClose={() => setIsDemoGuideOpen(false)}
        onStartReport={() => {
          setActiveView('feed');
          setIsCreateModalOpen(true);
        }}
        onSwitchToOfficial={() => {
          handleUserChange('user-official-1');
          setActiveView('official');
        }}
      />

      {/* Edit Profile & Logout Modal */}
      <EditProfileModal
        isOpen={isEditProfileModalOpen}
        currentUser={currentUser}
        onClose={() => setIsEditProfileModalOpen(false)}
        onSaveProfile={(updated) => {
          civicService.addOrUpdateProfile(updated);
          setCurrentUser(updated);
          refreshData();
          showToast('Profile updated successfully!', 'success');
        }}
        onLogout={handleLogout}
      />
    </div>
  );
}

export default App;

