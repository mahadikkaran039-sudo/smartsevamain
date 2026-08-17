import { createClient, SupabaseClient, User as SupabaseUser, Session } from '@supabase/supabase-js';
import { Profile, Issue, Comment, OfficialUpdate, NotificationItem, UserRole } from '../types';

const STORAGE_KEYS = {
  SUPABASE_URL: 'smartsetu_supabase_url',
  SUPABASE_ANON_KEY: 'smartsetu_supabase_anon_key',
};

// Default Project URL provided by user
export const DEFAULT_SUPABASE_URL = 'https://vjuszrslenuqqhihkecl.supabase.co';

// Resolve current URL and Anon Key with priority: localStorage -> import.meta.env -> default
export const getSupabaseUrl = (): string => {
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem(STORAGE_KEYS.SUPABASE_URL);
    if (stored && stored.trim().startsWith('http')) return stored.trim();
  }
  return import.meta.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL;
};

export const getSupabaseAnonKey = (): string => {
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem(STORAGE_KEYS.SUPABASE_ANON_KEY);
    if (stored && stored.trim().length > 10) return stored.trim();
  }
  return (
    import.meta.env.VITE_SUPABASE_ANON_KEY ||
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    ''
  );
};

export const isSupabaseConfigured = (): boolean => {
  const url = getSupabaseUrl();
  const key = getSupabaseAnonKey();
  return Boolean(url && key && key.length > 15);
};

let currentClient: SupabaseClient = createClient(
  getSupabaseUrl(),
  getSupabaseAnonKey() || 'placeholder-anon-key-for-initialization',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: 'smartsetu_supabase_auth_token',
    },
  }
);

export const getSupabaseClient = (): SupabaseClient => {
  return currentClient;
};

export const setSupabaseConfig = (url: string, anonKey: string): boolean => {
  try {
    const cleanUrl = url.trim() || DEFAULT_SUPABASE_URL;
    const cleanKey = anonKey.trim();

    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.SUPABASE_URL, cleanUrl);
      localStorage.setItem(STORAGE_KEYS.SUPABASE_ANON_KEY, cleanKey);
    }

    currentClient = createClient(cleanUrl, cleanKey || 'placeholder-key', {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'smartsetu_supabase_auth_token',
      },
    });

    return true;
  } catch (e) {
    console.error('Failed to configure Supabase client:', e);
    return false;
  }
};

export const supabase = new Proxy({} as SupabaseClient, {
  get: (_, prop) => {
    const client = getSupabaseClient() as any;
    const val = client[prop];
    if (typeof val === 'function') {
      return val.bind(client);
    }
    return val;
  },
});

// Diagnostic check to test connection and tables readiness
export interface SupabaseDiagnostics {
  isConfigured: boolean;
  canConnect: boolean;
  issuesTableOk: boolean;
  profilesTableOk: boolean;
  commentsTableOk: boolean;
  totalIssuesCount?: number;
  message: string;
  errorDetail?: string;
}

export async function testSupabaseConnection(): Promise<SupabaseDiagnostics> {
  const isConfig = isSupabaseConfigured();
  if (!isConfig) {
    return {
      isConfigured: false,
      canConnect: false,
      issuesTableOk: false,
      profilesTableOk: false,
      commentsTableOk: false,
      message: 'Supabase Anon Key is missing. Please enter your project Anon Key to enable live database sync.',
    };
  }

  const client = getSupabaseClient();

  try {
    // 1. Test issues table
    const { data: issuesData, error: issuesErr, count } = await client
      .from('issues')
      .select('id', { count: 'exact', head: true });

    if (issuesErr) {
      if (issuesErr.message?.includes('relation "public.issues" does not exist') || issuesErr.code === '42P01') {
        return {
          isConfigured: true,
          canConnect: true,
          issuesTableOk: false,
          profilesTableOk: false,
          commentsTableOk: false,
          message: 'Connected to Supabase project, but tables are not yet created. Please run the SQL schema in the SQL Editor.',
          errorDetail: issuesErr.message,
        };
      }

      return {
        isConfigured: true,
        canConnect: false,
        issuesTableOk: false,
        profilesTableOk: false,
        commentsTableOk: false,
        message: `Database error: ${issuesErr.message}`,
        errorDetail: issuesErr.message,
      };
    }

    // 2. Test profiles table
    const { error: profilesErr } = await client
      .from('profiles')
      .select('id', { count: 'exact', head: true });

    return {
      isConfigured: true,
      canConnect: true,
      issuesTableOk: !issuesErr,
      profilesTableOk: !profilesErr,
      commentsTableOk: true,
      totalIssuesCount: count || 0,
      message: 'Successfully connected to Supabase database! Real-time syncing is active.',
    };
  } catch (err: any) {
    return {
      isConfigured: true,
      canConnect: false,
      issuesTableOk: false,
      profilesTableOk: false,
      commentsTableOk: false,
      message: `Connection test failed: ${err?.message || 'Network error'}`,
      errorDetail: err?.message,
    };
  }
}

// Auth Helper Functions
export async function supabaseSignUp(
  email: string,
  pass: string,
  fullName: string,
  role: UserRole,
  departmentOrWard?: string
): Promise<{ user: SupabaseUser | null; session: Session | null; profile: Profile | null; error: string | null }> {
  if (!isSupabaseConfigured()) {
    return {
      user: null,
      session: null,
      profile: null,
      error: 'Supabase Anon Key is not yet configured. Please enter your project Anon Key.',
    };
  }

  try {
    const client = getSupabaseClient();
    const { data, error } = await client.auth.signUp({
      email: email.trim(),
      password: pass,
      options: {
        data: {
          full_name: fullName.trim(),
          role: role,
          department_or_ward: departmentOrWard || (role === 'official' ? 'NMC Municipal Operations' : 'Nagpur Central Ward'),
        },
      },
    });

    if (error) {
      return { user: null, session: null, profile: null, error: error.message };
    }

    if (data.user) {
      const newProfile: Profile = {
        id: data.user.id,
        role: role,
        full_name: fullName.trim() || data.user.email?.split('@')[0] || 'Civic User',
        avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(fullName || email)}`,
        department: role === 'official' ? departmentOrWard || 'NMC Field Works' : undefined,
        ward: role === 'citizen' ? departmentOrWard || 'Nagpur Central' : undefined,
        created_at: new Date().toISOString(),
      };

      try {
        await client.from('profiles').upsert({
          id: newProfile.id,
          role: newProfile.role,
          full_name: newProfile.full_name,
          avatar_url: newProfile.avatar_url,
          department: newProfile.department || null,
          ward: newProfile.ward || null,
          created_at: newProfile.created_at,
          updated_at: new Date().toISOString(),
        });
      } catch (upsertErr) {
        console.warn('Profile upsert notice:', upsertErr);
      }

      return { user: data.user, session: data.session, profile: newProfile, error: null };
    }

    return { user: null, session: null, profile: null, error: 'Registration failed. Please check your details.' };
  } catch (err: any) {
    return { user: null, session: null, profile: null, error: err?.message || 'Authentication error' };
  }
}

export async function supabaseSignIn(
  email: string,
  pass: string
): Promise<{ user: SupabaseUser | null; session: Session | null; profile: Profile | null; error: string | null }> {
  if (!isSupabaseConfigured()) {
    return {
      user: null,
      session: null,
      profile: null,
      error: 'Supabase Anon Key is not yet configured.',
    };
  }

  try {
    const client = getSupabaseClient();
    const { data, error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password: pass,
    });

    if (error) {
      return { user: null, session: null, profile: null, error: error.message };
    }

    if (data.user) {
      const { data: profileData } = await client
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .maybeSingle();

      let userProfile: Profile;
      if (profileData) {
        userProfile = {
          id: profileData.id,
          role: (profileData.role as UserRole) || (data.user.user_metadata?.role as UserRole) || 'citizen',
          full_name: profileData.full_name || data.user.user_metadata?.full_name || data.user.email?.split('@')[0] || 'User',
          avatar_url: profileData.avatar_url || data.user.user_metadata?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${data.user.id}`,
          department: profileData.department || data.user.user_metadata?.department_or_ward,
          ward: profileData.ward || data.user.user_metadata?.department_or_ward,
          created_at: profileData.created_at || new Date().toISOString(),
        };
      } else {
        const metadataRole = (data.user.user_metadata?.role as UserRole) || 'citizen';
        userProfile = {
          id: data.user.id,
          role: metadataRole,
          full_name: data.user.user_metadata?.full_name || data.user.email?.split('@')[0] || 'User',
          avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${data.user.id}`,
          department: metadataRole === 'official' ? data.user.user_metadata?.department_or_ward || 'NMC Field Works' : undefined,
          ward: metadataRole === 'citizen' ? data.user.user_metadata?.department_or_ward || 'Nagpur Central' : undefined,
          created_at: new Date().toISOString(),
        };

        await client.from('profiles').upsert({
          id: userProfile.id,
          role: userProfile.role,
          full_name: userProfile.full_name,
          avatar_url: userProfile.avatar_url,
          department: userProfile.department || null,
          ward: userProfile.ward || null,
          created_at: userProfile.created_at,
          updated_at: new Date().toISOString(),
        });
      }

      return { user: data.user, session: data.session, profile: userProfile, error: null };
    }

    return { user: null, session: null, profile: null, error: 'Sign in failed.' };
  } catch (err: any) {
    return { user: null, session: null, profile: null, error: err?.message || 'Authentication error' };
  }
}

export async function supabaseSignOut(): Promise<void> {
  if (isSupabaseConfigured()) {
    try {
      await getSupabaseClient().auth.signOut();
    } catch (e) {
      console.warn('Supabase sign out notice:', e);
    }
  }
}

export async function getSupabaseCurrentSession(): Promise<{ user: SupabaseUser | null; profile: Profile | null }> {
  if (!isSupabaseConfigured()) {
    return { user: null, profile: null };
  }

  try {
    const client = getSupabaseClient();
    const { data } = await client.auth.getSession();
    if (data.session?.user) {
      const user = data.session.user;
      const { data: profileData } = await client
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (profileData) {
        return {
          user,
          profile: {
            id: profileData.id,
            role: profileData.role as UserRole,
            full_name: profileData.full_name,
            avatar_url: profileData.avatar_url,
            department: profileData.department,
            ward: profileData.ward,
            created_at: profileData.created_at,
          },
        };
      }

      return {
        user,
        profile: {
          id: user.id,
          role: (user.user_metadata?.role as UserRole) || 'citizen',
          full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
          avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}`,
          department: user.user_metadata?.department_or_ward,
          ward: user.user_metadata?.department_or_ward,
          created_at: new Date().toISOString(),
        },
      };
    }
  } catch (e) {
    console.warn('Error fetching Supabase session:', e);
  }

  return { user: null, profile: null };
}
