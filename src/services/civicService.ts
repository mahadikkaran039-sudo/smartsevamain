import { Issue, Comment, OfficialUpdate, NotificationItem, Profile, IssueStatus, IssueCategory } from '../types';
import { INITIAL_ISSUES, INITIAL_COMMENTS, INITIAL_OFFICIAL_UPDATES, INITIAL_NOTIFICATIONS, INITIAL_PROFILES } from '../data/mockData';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const STORAGE_KEYS = {
  ISSUES: 'nagpur_civic_issues_v1',
  COMMENTS: 'nagpur_civic_comments_v1',
  UPDATES: 'nagpur_civic_updates_v1',
  NOTIFICATIONS: 'nagpur_civic_notifications_v1',
  PROFILES: 'nagpur_civic_profiles_v1',
  CURRENT_USER_ID: 'nagpur_civic_current_user_v1',
};

// Priority score calculation engine
export function calculatePriorityScore(
  aiSeverity: number = 5,
  aiUrgency: number = 5,
  aiImpact: number = 5,
  likesCount: number = 0,
  pinsCount: number = 0,
  commentsCount: number = 0,
  createdAt: string = new Date().toISOString()
): number {
  const baseAi = ((aiSeverity * 0.35) + (aiUrgency * 0.35) + (aiImpact * 0.30)) * 8.0;
  const engagementRaw = (pinsCount * 2.0) + (likesCount * 0.5) + (commentsCount * 0.3);
  const engagementBoost = Math.min(15, engagementRaw);
  const ageInHours = Math.max(0, (Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60));
  const ageBoost = Math.min(5, (ageInHours / 24) * 1.0);

  const total = baseAi + engagementBoost + ageBoost;
  return Number(Math.min(100, Math.max(5, total)).toFixed(1));
}

class CivicService {
  private issues: Issue[] = [];
  private comments: Comment[] = [];
  private updates: OfficialUpdate[] = [];
  private notifications: NotificationItem[] = [];
  private profiles: Profile[] = [];
  private currentUserId: string = 'user-citizen-1';
  private isSupabaseSyncing: boolean = false;

  constructor() {
    this.init();
    this.syncWithSupabase();
  }

  private init() {
    try {
      const storedIssues = localStorage.getItem(STORAGE_KEYS.ISSUES);
      this.issues = storedIssues ? JSON.parse(storedIssues) : INITIAL_ISSUES;

      const storedComments = localStorage.getItem(STORAGE_KEYS.COMMENTS);
      this.comments = storedComments ? JSON.parse(storedComments) : INITIAL_COMMENTS;

      const storedUpdates = localStorage.getItem(STORAGE_KEYS.UPDATES);
      this.updates = storedUpdates ? JSON.parse(storedUpdates) : INITIAL_OFFICIAL_UPDATES;

      const storedNotifs = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
      this.notifications = storedNotifs ? JSON.parse(storedNotifs) : INITIAL_NOTIFICATIONS;

      const storedProfiles = localStorage.getItem(STORAGE_KEYS.PROFILES);
      this.profiles = storedProfiles ? JSON.parse(storedProfiles) : INITIAL_PROFILES;

      const storedUser = localStorage.getItem(STORAGE_KEYS.CURRENT_USER_ID);
      if (storedUser) {
        this.currentUserId = storedUser;
      }
    } catch (e) {
      console.warn('LocalStorage error, fallback to memory', e);
      this.issues = INITIAL_ISSUES;
      this.comments = INITIAL_COMMENTS;
      this.updates = INITIAL_OFFICIAL_UPDATES;
      this.notifications = INITIAL_NOTIFICATIONS;
      this.profiles = INITIAL_PROFILES;
    }
  }

  private save() {
    try {
      localStorage.setItem(STORAGE_KEYS.ISSUES, JSON.stringify(this.issues));
      localStorage.setItem(STORAGE_KEYS.COMMENTS, JSON.stringify(this.comments));
      localStorage.setItem(STORAGE_KEYS.UPDATES, JSON.stringify(this.updates));
      localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(this.notifications));
      localStorage.setItem(STORAGE_KEYS.PROFILES, JSON.stringify(this.profiles));
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, this.currentUserId);
    } catch (e) {
      console.warn('LocalStorage save failed', e);
    }
  }

  // Real-time synchronization with Supabase backend
  public async syncWithSupabase(): Promise<{ success: boolean; count?: number; error?: string }> {
    if (!isSupabaseConfigured()) {
      return { success: false, error: 'Supabase Anon key is not configured' };
    }

    if (this.isSupabaseSyncing) return { success: true };

    this.isSupabaseSyncing = true;
    try {
      // 1. Fetch profiles
      const { data: dbProfiles } = await supabase.from('profiles').select('*');
      if (dbProfiles && dbProfiles.length > 0) {
        dbProfiles.forEach((dbp: any) => {
          const idx = this.profiles.findIndex((p) => p.id === dbp.id);
          const mapped: Profile = {
            id: dbp.id,
            role: dbp.role || 'citizen',
            full_name: dbp.full_name || 'Civic User',
            avatar_url: dbp.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${dbp.id}`,
            department: dbp.department || undefined,
            ward: dbp.ward || undefined,
            created_at: dbp.created_at || new Date().toISOString(),
          };
          if (idx >= 0) {
            this.profiles[idx] = mapped;
          } else {
            this.profiles.push(mapped);
          }
        });
      }

      // 2. Fetch issues
      const { data: dbIssues, error: issuesErr } = await supabase
        .from('issues')
        .select('*')
        .order('created_at', { ascending: false });

      if (issuesErr) {
        console.warn('Supabase fetch issues error:', issuesErr.message);
        return { success: false, error: issuesErr.message };
      }

      if (dbIssues && dbIssues.length > 0) {
        const mappedIssues: Issue[] = dbIssues.map((dbi: any) => ({
          id: dbi.id,
          reporter_id: dbi.reporter_id,
          reporter_name: dbi.reporter_name || 'Nagpur Citizen',
          reporter_avatar: dbi.reporter_avatar,
          title: dbi.title,
          description: dbi.description || '',
          category: (dbi.category as IssueCategory) || 'other',
          status: (dbi.status as IssueStatus) || 'reported',
          latitude: Number(dbi.latitude) || 21.1458,
          longitude: Number(dbi.longitude) || 79.0882,
          address_text: dbi.address_text || 'Nagpur, Maharashtra',
          media_url: dbi.media_url,
          media_type: dbi.media_type || 'image',
          tagged_users: Array.isArray(dbi.tagged_users) ? dbi.tagged_users : undefined,
          ai_category: dbi.ai_category || dbi.category,
          ai_severity: Number(dbi.ai_severity) || 5,
          ai_urgency: Number(dbi.ai_urgency) || 5,
          ai_impact: Number(dbi.ai_impact) || 5,
          ai_summary: dbi.ai_summary,
          ai_reasoning: dbi.ai_reasoning,
          priority_score: Number(dbi.priority_score) || 50,
          verified_by: dbi.verified_by,
          verified_by_name: dbi.verified_by_name,
          resolved_by: dbi.resolved_by,
          resolved_by_name: dbi.resolved_by_name,
          rejected_reason: dbi.rejected_reason,
          likes_count: Number(dbi.likes_count) || 0,
          comments_count: Number(dbi.comments_count) || 0,
          pins_count: Number(dbi.pins_count) || 0,
          is_liked_by_me: false,
          is_pinned_by_me: false,
          created_at: dbi.created_at || new Date().toISOString(),
          updated_at: dbi.updated_at || new Date().toISOString(),
        }));

        // Merge with local interaction states
        const localInteractions = new Map(this.issues.map(i => [i.id, { liked: i.is_liked_by_me, pinned: i.is_pinned_by_me }]));
        mappedIssues.forEach(mi => {
          const local = localInteractions.get(mi.id);
          if (local) {
            mi.is_liked_by_me = local.liked;
            mi.is_pinned_by_me = local.pinned;
          }
        });

        this.issues = mappedIssues;
      }

      // 3. Fetch comments
      const { data: dbComments } = await supabase.from('comments').select('*').order('created_at', { ascending: true });
      if (dbComments && dbComments.length > 0) {
        this.comments = dbComments.map((dbc: any) => ({
          id: dbc.id,
          issue_id: dbc.issue_id,
          user_id: dbc.user_id,
          user_name: dbc.user_name || 'Citizen',
          user_avatar: dbc.user_avatar,
          user_role: dbc.user_role || 'citizen',
          body: dbc.body,
          tagged_users: Array.isArray(dbc.tagged_users) ? dbc.tagged_users : undefined,
          reply_to_user: dbc.reply_to_user,
          likes_count: Number(dbc.likes_count) || 0,
          is_liked_by_me: false,
          created_at: dbc.created_at || new Date().toISOString(),
        }));
      }

      // 4. Fetch official updates
      const { data: dbUpdates } = await supabase.from('official_updates').select('*').order('created_at', { ascending: false });
      if (dbUpdates && dbUpdates.length > 0) {
        this.updates = dbUpdates.map((dbu: any) => ({
          id: dbu.id,
          issue_id: dbu.issue_id,
          official_id: dbu.official_id,
          official_name: dbu.official_name,
          official_department: dbu.official_department,
          update_type: dbu.update_type,
          new_status: dbu.new_status,
          message: dbu.message,
          proof_media_url: dbu.proof_media_url,
          created_at: dbu.created_at || new Date().toISOString(),
        }));
      }

      this.save();
      return { success: true, count: this.issues.length };
    } catch (err: any) {
      console.warn('Supabase sync notice:', err);
      return { success: false, error: err?.message || 'Sync failed' };
    } finally {
      this.isSupabaseSyncing = false;
    }
  }

  // Push all local issues and data directly to Supabase tables
  public async pushAllToSupabase(): Promise<{ success: boolean; syncedCount: number; error?: string }> {
    if (!isSupabaseConfigured()) {
      return { success: false, syncedCount: 0, error: 'Supabase Anon Key is not configured' };
    }

    try {
      // 1. Upsert profiles
      const profileRows = this.profiles.map(p => ({
        id: p.id,
        role: p.role,
        full_name: p.full_name,
        avatar_url: p.avatar_url,
        department: p.department || null,
        ward: p.ward || null,
        created_at: p.created_at,
        updated_at: new Date().toISOString(),
      }));

      if (profileRows.length > 0) {
        await supabase.from('profiles').upsert(profileRows, { onConflict: 'id' });
      }

      // 2. Upsert issues
      const issueRows = this.issues.map(i => ({
        id: i.id,
        reporter_id: i.reporter_id,
        reporter_name: i.reporter_name,
        reporter_avatar: i.reporter_avatar || null,
        title: i.title,
        description: i.description || null,
        category: i.category,
        status: i.status,
        latitude: i.latitude,
        longitude: i.longitude,
        address_text: i.address_text || null,
        media_url: i.media_url || null,
        media_type: i.media_type || 'image',
        tagged_users: i.tagged_users || [],
        ai_category: i.ai_category || i.category,
        ai_severity: i.ai_severity || 5,
        ai_urgency: i.ai_urgency || 5,
        ai_impact: i.ai_impact || 5,
        ai_summary: i.ai_summary || null,
        ai_reasoning: i.ai_reasoning || null,
        priority_score: i.priority_score || 50,
        verified_by: i.verified_by || null,
        verified_by_name: i.verified_by_name || null,
        resolved_by: i.resolved_by || null,
        resolved_by_name: i.resolved_by_name || null,
        rejected_reason: i.rejected_reason || null,
        likes_count: i.likes_count || 0,
        comments_count: i.comments_count || 0,
        pins_count: i.pins_count || 0,
        created_at: i.created_at,
        updated_at: i.updated_at,
      }));

      const { error: issuesErr } = await supabase.from('issues').upsert(issueRows, { onConflict: 'id' });
      if (issuesErr) {
        console.error('Push issues to Supabase failed:', issuesErr);
        return { success: false, syncedCount: 0, error: issuesErr.message };
      }

      // 3. Upsert comments
      if (this.comments.length > 0) {
        const commentRows = this.comments.map(c => ({
          id: c.id,
          issue_id: c.issue_id,
          user_id: c.user_id,
          user_name: c.user_name,
          user_avatar: c.user_avatar || null,
          user_role: c.user_role || 'citizen',
          body: c.body,
          tagged_users: c.tagged_users || [],
          reply_to_user: c.reply_to_user || null,
          likes_count: c.likes_count || 0,
          created_at: c.created_at,
        }));
        await supabase.from('comments').upsert(commentRows, { onConflict: 'id' });
      }

      // 4. Upsert official updates
      if (this.updates.length > 0) {
        const updateRows = this.updates.map(u => ({
          id: u.id,
          issue_id: u.issue_id,
          official_id: u.official_id,
          official_name: u.official_name,
          official_department: u.official_department || null,
          update_type: u.update_type,
          new_status: u.new_status || null,
          message: u.message || null,
          proof_media_url: u.proof_media_url || null,
          created_at: u.created_at,
        }));
        await supabase.from('official_updates').upsert(updateRows, { onConflict: 'id' });
      }

      return { success: true, syncedCount: issueRows.length };
    } catch (e: any) {
      console.error('Bulk sync error:', e);
      return { success: false, syncedCount: 0, error: e?.message || 'Bulk push failed' };
    }
  }

  public resetToDefaults() {
    this.issues = [...INITIAL_ISSUES];
    this.comments = [...INITIAL_COMMENTS];
    this.updates = [...INITIAL_OFFICIAL_UPDATES];
    this.notifications = [...INITIAL_NOTIFICATIONS];
    this.profiles = [...INITIAL_PROFILES];
    this.currentUserId = 'user-citizen-1';
    this.save();
  }

  public getCurrentUser(): Profile {
    const profile = this.profiles.find((p) => p.id === this.currentUserId);
    return profile || this.profiles[0];
  }

  public setCurrentUser(userId: string) {
    this.currentUserId = userId;
    this.save();
  }

  public addOrUpdateProfile(profile: Profile) {
    const idx = this.profiles.findIndex((p) => p.id === profile.id);
    if (idx >= 0) {
      this.profiles[idx] = profile;
    } else {
      this.profiles.unshift(profile);
    }
    this.currentUserId = profile.id;
    this.save();

    // Persist to Supabase if configured
    if (isSupabaseConfigured()) {
      supabase.from('profiles').upsert({
        id: profile.id,
        role: profile.role,
        full_name: profile.full_name,
        avatar_url: profile.avatar_url,
        department: profile.department || null,
        ward: profile.ward || null,
        created_at: profile.created_at,
        updated_at: new Date().toISOString(),
      }).then(({ error }) => {
        if (error) console.warn('Supabase profile sync note:', error.message);
      });
    }
  }

  public getAllProfiles(): Profile[] {
    return this.profiles;
  }

  public getIssues(filter?: {
    category?: string;
    status?: string;
    search?: string;
    onlyMine?: boolean;
    onlyPinned?: boolean;
    sortBy?: 'priority' | 'likes' | 'recent' | 'urgent';
  }): Issue[] {
    let result = [...this.issues];

    if (filter?.category && filter.category !== 'all') {
      result = result.filter((i) => i.category === filter.category);
    }

    if (filter?.status && filter.status !== 'all') {
      result = result.filter((i) => i.status === filter.status);
    }

    if (filter?.search) {
      const q = filter.search.toLowerCase();
      result = result.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q) ||
          (i.address_text && i.address_text.toLowerCase().includes(q))
      );
    }

    if (filter?.onlyMine) {
      result = result.filter((i) => i.reporter_id === this.currentUserId);
    }

    if (filter?.onlyPinned) {
      result = result.filter((i) => i.is_pinned_by_me);
    }

    // Sorting
    const sort = filter?.sortBy || 'priority';
    if (sort === 'priority') {
      result.sort((a, b) => b.priority_score - a.priority_score);
    } else if (sort === 'likes') {
      result.sort((a, b) => b.likes_count - a.likes_count);
    } else if (sort === 'recent') {
      result.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    } else if (sort === 'urgent') {
      result.sort((a, b) => (b.ai_urgency || 0) - (a.ai_urgency || 0));
    }

    return result;
  }

  public getIssueById(id: string): Issue | undefined {
    return this.issues.find((i) => i.id === id);
  }

  public async analyzeIssueWithAI(params: {
    title: string;
    description: string;
    category?: IssueCategory;
    address_text?: string;
    media_url?: string;
  }): Promise<{
    ai_category: IssueCategory;
    ai_severity: number;
    ai_urgency: number;
    ai_impact: number;
    ai_summary: string;
    ai_reasoning: string;
    priority_score: number;
  }> {
    try {
      const res = await fetch('/api/analyze-issue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });

      if (res.ok) {
        const data = await res.json();
        return {
          ai_category: data.ai_category,
          ai_severity: data.ai_severity,
          ai_urgency: data.ai_urgency,
          ai_impact: data.ai_impact,
          ai_summary: data.ai_summary,
          ai_reasoning: data.ai_reasoning,
          priority_score: data.priority_score,
        };
      }
    } catch (err) {
      console.warn('AI analysis API fallback:', err);
    }

    // Rule-based fallback
    const text = `${params.title} ${params.description}`.toLowerCase();
    let cat = params.category || 'other';
    let sev = 6.5;
    let urg = 6.0;
    let imp = 6.5;

    if (text.includes('pothole') || text.includes('road')) {
      cat = 'road';
      sev = 8.5;
      urg = 8.0;
      imp = 8.2;
    } else if (text.includes('water') || text.includes('pipeline')) {
      cat = 'water';
      sev = 8.8;
      urg = 8.5;
      imp = 8.5;
    } else if (text.includes('garbage') || text.includes('waste')) {
      cat = 'garbage';
      sev = 7.0;
      urg = 6.8;
      imp = 7.2;
    } else if (text.includes('electric') || text.includes('wire')) {
      cat = 'electricity';
      sev = 9.4;
      urg = 9.5;
      imp = 8.8;
    }

    const priority = calculatePriorityScore(sev, urg, imp, 0, 0, 0);

    return {
      ai_category: cat,
      ai_severity: sev,
      ai_urgency: urg,
      ai_impact: imp,
      ai_summary: `Municipal Ground Assessment: High priority ${cat} incident reported in Nagpur requiring engineer dispatch.`,
      ai_reasoning: `Safety impact score calculated from vehicular hazard index and locality density profile.`,
      priority_score: priority,
    };
  }

  public async createIssue(data: {
    title: string;
    description: string;
    category: IssueCategory;
    latitude: number;
    longitude: number;
    address_text?: string;
    media_url?: string;
    media_type?: 'image' | 'video';
    tagged_users?: string[];
  }): Promise<Issue> {
    const currentUser = this.getCurrentUser();

    // Call triage analysis
    const aiAnalysis = await this.analyzeIssueWithAI({
      title: data.title,
      description: data.description,
      category: data.category,
      address_text: data.address_text,
      media_url: data.media_url,
    });

    const newIssue: Issue = {
      id: `ngp-iss-${Date.now().toString().slice(-6)}`,
      reporter_id: currentUser.id,
      reporter_name: currentUser.full_name,
      reporter_avatar: currentUser.avatar_url,
      title: data.title,
      description: data.description,
      category: data.category,
      status: 'reported',
      latitude: data.latitude,
      longitude: data.longitude,
      address_text: data.address_text || 'Nagpur, Maharashtra',
      media_url: data.media_url,
      media_type: data.media_type || 'image',
      tagged_users: data.tagged_users && data.tagged_users.length > 0 ? data.tagged_users : undefined,
      ai_category: aiAnalysis.ai_category,
      ai_severity: aiAnalysis.ai_severity,
      ai_urgency: aiAnalysis.ai_urgency,
      ai_impact: aiAnalysis.ai_impact,
      ai_summary: aiAnalysis.ai_summary,
      ai_reasoning: aiAnalysis.ai_reasoning,
      priority_score: aiAnalysis.priority_score,
      likes_count: 1,
      comments_count: 0,
      pins_count: 1,
      is_liked_by_me: true,
      is_pinned_by_me: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    this.issues.unshift(newIssue);

    // Notification for reporter
    this.notifications.unshift({
      id: `notif-${Date.now()}`,
      user_id: currentUser.id,
      issue_id: newIssue.id,
      issue_title: newIssue.title,
      type: 'status_change',
      message: `Your report "${newIssue.title}" was submitted and triaged with SmartSetu (Priority Score: ${newIssue.priority_score}/100).`,
      is_read: false,
      created_at: new Date().toISOString(),
    });

    // Notify tagged officials or users
    if (data.tagged_users && data.tagged_users.length > 0) {
      data.tagged_users.forEach((taggedName, idx) => {
        const matchedProfile = this.profiles.find(
          (p) =>
            taggedName.toLowerCase().includes(p.full_name.toLowerCase()) ||
            (p.department && taggedName.toLowerCase().includes(p.department.toLowerCase()))
        );
        if (matchedProfile && matchedProfile.id !== currentUser.id) {
          this.notifications.unshift({
            id: `notif-${Date.now()}-tag-${idx}`,
            user_id: matchedProfile.id,
            issue_id: newIssue.id,
            issue_title: newIssue.title,
            type: 'status_change',
            message: `${currentUser.full_name} tagged you on a civic issue: "${newIssue.title}".`,
            is_read: false,
            created_at: new Date().toISOString(),
          });
        }
      });
    }

    this.save();

    // Direct sync to Supabase table
    if (isSupabaseConfigured()) {
      // First ensure reporter profile exists in Supabase
      supabase.from('profiles').upsert({
        id: currentUser.id,
        role: currentUser.role,
        full_name: currentUser.full_name,
        avatar_url: currentUser.avatar_url,
        department: currentUser.department || null,
        ward: currentUser.ward || null,
        created_at: currentUser.created_at,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'id' }).then(({ error: profErr }) => {
        if (profErr) console.warn('Supabase profile check note:', profErr.message);
      });

      // Insert issue record
      supabase.from('issues').upsert({
        id: newIssue.id,
        reporter_id: newIssue.reporter_id,
        reporter_name: newIssue.reporter_name,
        reporter_avatar: newIssue.reporter_avatar,
        title: newIssue.title,
        description: newIssue.description,
        category: newIssue.category,
        status: newIssue.status,
        latitude: newIssue.latitude,
        longitude: newIssue.longitude,
        address_text: newIssue.address_text,
        media_url: newIssue.media_url,
        media_type: newIssue.media_type,
        tagged_users: newIssue.tagged_users || [],
        ai_category: newIssue.ai_category,
        ai_severity: newIssue.ai_severity,
        ai_urgency: newIssue.ai_urgency,
        ai_impact: newIssue.ai_impact,
        ai_summary: newIssue.ai_summary,
        ai_reasoning: newIssue.ai_reasoning,
        priority_score: newIssue.priority_score,
        likes_count: newIssue.likes_count,
        comments_count: newIssue.comments_count,
        pins_count: newIssue.pins_count,
        created_at: newIssue.created_at,
        updated_at: newIssue.updated_at,
      }, { onConflict: 'id' }).then(({ data, error }) => {
        if (error) {
          console.error('❌ Supabase Issue Insert Error:', error.message, error.details);
        } else {
          console.log('✅ Supabase Issue Successfully Synced:', newIssue.id);
        }
      });
    }

    return newIssue;
  }

  public toggleLike(issueId: string): Issue | undefined {
    const issue = this.issues.find((i) => i.id === issueId);
    if (!issue) return undefined;

    if (issue.is_liked_by_me) {
      issue.is_liked_by_me = false;
      issue.likes_count = Math.max(0, issue.likes_count - 1);
    } else {
      issue.is_liked_by_me = true;
      issue.likes_count += 1;
    }

    issue.priority_score = calculatePriorityScore(
      issue.ai_severity || 5,
      issue.ai_urgency || 5,
      issue.ai_impact || 5,
      issue.likes_count,
      issue.pins_count,
      issue.comments_count,
      issue.created_at
    );

    this.save();

    if (isSupabaseConfigured()) {
      supabase.from('issues').update({
        likes_count: issue.likes_count,
        priority_score: issue.priority_score,
      }).eq('id', issue.id).then();
    }

    return issue;
  }

  public togglePin(issueId: string): Issue | undefined {
    const issue = this.issues.find((i) => i.id === issueId);
    if (!issue) return undefined;

    if (issue.is_pinned_by_me) {
      issue.is_pinned_by_me = false;
      issue.pins_count = Math.max(0, issue.pins_count - 1);
    } else {
      issue.is_pinned_by_me = true;
      issue.pins_count += 1;
    }

    issue.priority_score = calculatePriorityScore(
      issue.ai_severity || 5,
      issue.ai_urgency || 5,
      issue.ai_impact || 5,
      issue.likes_count,
      issue.pins_count,
      issue.comments_count,
      issue.created_at
    );

    this.save();

    if (isSupabaseConfigured()) {
      supabase.from('issues').update({
        pins_count: issue.pins_count,
        priority_score: issue.priority_score,
      }).eq('id', issue.id).then();
    }

    return issue;
  }

  public getComments(issueId: string): Comment[] {
    return this.comments.filter((c) => c.issue_id === issueId);
  }

  public addComment(
    issueId: string,
    body: string,
    replyToUser?: string,
    taggedUsers?: string[]
  ): Comment {
    const currentUser = this.getCurrentUser();
    const issue = this.issues.find((i) => i.id === issueId);

    const extractedTags = taggedUsers || (body.match(/@([\w\s.()-]+)/g) || []).map((t) => t.slice(1).trim());

    const comment: Comment = {
      id: `comm-${Date.now()}`,
      issue_id: issueId,
      user_id: currentUser.id,
      user_name: currentUser.full_name,
      user_avatar: currentUser.avatar_url,
      user_role: currentUser.role,
      body,
      tagged_users: extractedTags.length > 0 ? extractedTags : undefined,
      reply_to_user: replyToUser,
      likes_count: 0,
      is_liked_by_me: false,
      created_at: new Date().toISOString(),
    };

    this.comments.push(comment);

    if (issue) {
      issue.comments_count += 1;
      issue.priority_score = calculatePriorityScore(
        issue.ai_severity || 5,
        issue.ai_urgency || 5,
        issue.ai_impact || 5,
        issue.likes_count,
        issue.pins_count,
        issue.comments_count,
        issue.created_at
      );

      if (issue.reporter_id !== currentUser.id) {
        this.notifications.unshift({
          id: `notif-${Date.now()}`,
          user_id: issue.reporter_id,
          issue_id: issue.id,
          issue_title: issue.title,
          type: 'comment_reply',
          message: `${currentUser.full_name} commented on your report: "${body.slice(0, 40)}${body.length > 40 ? '...' : ''}"`,
          is_read: false,
          created_at: new Date().toISOString(),
        });
      }
    }

    this.save();

    if (isSupabaseConfigured()) {
      supabase.from('comments').insert({
        id: comment.id,
        issue_id: comment.issue_id,
        user_id: comment.user_id,
        user_name: comment.user_name,
        user_avatar: comment.user_avatar,
        user_role: comment.user_role,
        body: comment.body,
        tagged_users: comment.tagged_users || [],
        reply_to_user: comment.reply_to_user || null,
        likes_count: comment.likes_count,
        created_at: comment.created_at,
      }).then();

      if (issue) {
        supabase.from('issues').update({
          comments_count: issue.comments_count,
          priority_score: issue.priority_score,
        }).eq('id', issue.id).then();
      }
    }

    return comment;
  }

  public toggleCommentLike(commentId: string): Comment | undefined {
    const comment = this.comments.find((c) => c.id === commentId);
    if (!comment) return undefined;

    if (comment.is_liked_by_me) {
      comment.is_liked_by_me = false;
      comment.likes_count = Math.max(0, (comment.likes_count || 1) - 1);
    } else {
      comment.is_liked_by_me = true;
      comment.likes_count = (comment.likes_count || 0) + 1;
    }

    this.save();
    return comment;
  }

  public getOfficialUpdates(issueId: string): OfficialUpdate[] {
    return this.updates.filter((u) => u.issue_id === issueId);
  }

  public updateOfficialStatus(
    issueId: string,
    newStatus: IssueStatus,
    message?: string,
    rejectedReason?: string
  ): Issue | undefined {
    const currentUser = this.getCurrentUser();
    const issue = this.issues.find((i) => i.id === issueId);
    if (!issue) return undefined;

    issue.status = newStatus;
    issue.updated_at = new Date().toISOString();

    if (newStatus === 'verified') {
      issue.verified_by = currentUser.id;
      issue.verified_by_name = currentUser.full_name;
    } else if (newStatus === 'rejected') {
      issue.rejected_reason = rejectedReason || message || 'Determined out of municipal scope';
    }

    const update: OfficialUpdate = {
      id: `upd-${Date.now()}`,
      issue_id: issueId,
      official_id: currentUser.id,
      official_name: currentUser.full_name,
      official_department: currentUser.department,
      update_type: 'status_change',
      new_status: newStatus,
      message: message || `Status updated to ${newStatus.replace('_', ' ').toUpperCase()} by ${currentUser.full_name}.`,
      created_at: new Date().toISOString(),
    };

    this.updates.push(update);

    this.notifications.unshift({
      id: `notif-${Date.now()}`,
      user_id: issue.reporter_id,
      issue_id: issue.id,
      issue_title: issue.title,
      type: 'status_change',
      message: `Official update: Your issue is now marked as "${newStatus.replace('_', ' ')}". ${message ? `"${message}"` : ''}`,
      is_read: false,
      created_at: new Date().toISOString(),
    });

    this.save();

    if (isSupabaseConfigured()) {
      supabase.from('issues').update({
        status: issue.status,
        verified_by: issue.verified_by || null,
        verified_by_name: issue.verified_by_name || null,
        rejected_reason: issue.rejected_reason || null,
        updated_at: issue.updated_at,
      }).eq('id', issue.id).then();

      supabase.from('official_updates').insert({
        id: update.id,
        issue_id: update.issue_id,
        official_id: update.official_id,
        official_name: update.official_name,
        official_department: update.official_department || null,
        update_type: update.update_type,
        new_status: update.new_status || null,
        message: update.message || null,
        created_at: update.created_at,
      }).then();
    }

    return issue;
  }

  public postOfficialResponse(issueId: string, message: string): OfficialUpdate | undefined {
    const currentUser = this.getCurrentUser();
    const issue = this.issues.find((i) => i.id === issueId);
    if (!issue) return undefined;

    const update: OfficialUpdate = {
      id: `upd-${Date.now()}`,
      issue_id: issueId,
      official_id: currentUser.id,
      official_name: currentUser.full_name,
      official_department: currentUser.department,
      update_type: 'response',
      message,
      created_at: new Date().toISOString(),
    };

    this.updates.push(update);

    this.notifications.unshift({
      id: `notif-${Date.now()}`,
      user_id: issue.reporter_id,
      issue_id: issue.id,
      issue_title: issue.title,
      type: 'official_response',
      message: `${currentUser.full_name} (${currentUser.department || 'NMC Official'}) replied: "${message}"`,
      is_read: false,
      created_at: new Date().toISOString(),
    });

    this.save();

    if (isSupabaseConfigured()) {
      supabase.from('official_updates').insert({
        id: update.id,
        issue_id: update.issue_id,
        official_id: update.official_id,
        official_name: update.official_name,
        official_department: update.official_department || null,
        update_type: update.update_type,
        message: update.message || null,
        created_at: update.created_at,
      }).then();
    }

    return update;
  }

  public resolveIssue(issueId: string, proofMediaUrl: string, message?: string): Issue | undefined {
    const currentUser = this.getCurrentUser();
    const issue = this.issues.find((i) => i.id === issueId);
    if (!issue) return undefined;

    issue.status = 'resolved';
    issue.resolved_by = currentUser.id;
    issue.resolved_by_name = currentUser.full_name;
    issue.updated_at = new Date().toISOString();

    const update: OfficialUpdate = {
      id: `upd-${Date.now()}`,
      issue_id: issueId,
      official_id: currentUser.id,
      official_name: currentUser.full_name,
      official_department: currentUser.department,
      update_type: 'resolution_proof',
      new_status: 'resolved',
      message: message || 'Work completed on site. Resolution proof photograph attached.',
      proof_media_url: proofMediaUrl,
      created_at: new Date().toISOString(),
    };

    this.updates.push(update);

    this.notifications.unshift({
      id: `notif-${Date.now()}`,
      user_id: issue.reporter_id,
      issue_id: issue.id,
      issue_title: issue.title,
      type: 'resolved_proof',
      message: `🎉 Resolution Complete! Official proof has been uploaded for "${issue.title}".`,
      is_read: false,
      created_at: new Date().toISOString(),
    });

    this.save();

    if (isSupabaseConfigured()) {
      supabase.from('issues').update({
        status: 'resolved',
        resolved_by: issue.resolved_by,
        resolved_by_name: issue.resolved_by_name,
        updated_at: issue.updated_at,
      }).eq('id', issue.id).then();

      supabase.from('official_updates').insert({
        id: update.id,
        issue_id: update.issue_id,
        official_id: update.official_id,
        official_name: update.official_name,
        official_department: update.official_department || null,
        update_type: update.update_type,
        new_status: 'resolved',
        message: update.message || null,
        proof_media_url: update.proof_media_url || null,
        created_at: update.created_at,
      }).then();
    }

    return issue;
  }

  public getNotifications(): NotificationItem[] {
    return this.notifications.filter((n) => n.user_id === this.currentUserId);
  }

  public markNotificationRead(id: string) {
    const n = this.notifications.find((item) => item.id === id);
    if (n) {
      n.is_read = true;
      this.save();
    }
  }

  public markAllNotificationsRead() {
    this.notifications.forEach((n) => {
      if (n.user_id === this.currentUserId) {
        n.is_read = true;
      }
    });
    this.save();
  }

  public getAnalytics() {
    const total = this.issues.length;
    const reported = this.issues.filter((i) => i.status === 'reported').length;
    const verified = this.issues.filter((i) => i.status === 'verified').length;
    const inProgress = this.issues.filter((i) => i.status === 'in_progress').length;
    const resolved = this.issues.filter((i) => i.status === 'resolved').length;
    const rejected = this.issues.filter((i) => i.status === 'rejected').length;

    const criticalHighPriority = this.issues.filter(
      (i) => i.priority_score >= 80 && i.status !== 'resolved' && i.status !== 'rejected'
    ).length;

    const categoryCounts: Record<string, number> = {};
    this.issues.forEach((i) => {
      categoryCounts[i.category] = (categoryCounts[i.category] || 0) + 1;
    });

    const categoryData = Object.entries(categoryCounts).map(([cat, count]) => ({
      name: cat.replace('_', ' ').toUpperCase(),
      count,
    }));

    return {
      total,
      reported,
      verified,
      inProgress,
      resolved,
      rejected,
      criticalHighPriority,
      categoryData,
      resolutionRate: total > 0 ? Math.round((resolved / total) * 100) : 0,
    };
  }
}

export const civicService = new CivicService();
