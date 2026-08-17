export type UserRole = 'citizen' | 'official' | 'admin';

export type IssueStatus = 'reported' | 'verified' | 'in_progress' | 'resolved' | 'rejected';

export type IssueCategory =
  | 'road'
  | 'garbage'
  | 'water'
  | 'electricity'
  | 'traffic'
  | 'streetlight'
  | 'drainage'
  | 'public_safety'
  | 'environment'
  | 'other';

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string;
  avatar_url?: string;
  department?: string;
  ward?: string;
  created_at: string;
  updated_at?: string;
}

export interface Issue {
  id: string;
  reporter_id: string;
  reporter_name: string;
  reporter_avatar?: string;
  title: string;
  description: string;
  category: IssueCategory;
  status: IssueStatus;
  latitude: number;
  longitude: number;
  address_text?: string;
  media_url?: string;
  media_type?: 'image' | 'video';
  tagged_users?: string[];
  ai_category?: IssueCategory;
  ai_severity?: number;
  ai_urgency?: number;
  ai_impact?: number;
  ai_summary?: string;
  ai_reasoning?: string;
  priority_score: number;
  verified_by?: string;
  verified_by_name?: string;
  resolved_by?: string;
  resolved_by_name?: string;
  rejected_reason?: string;
  likes_count: number;
  comments_count: number;
  pins_count: number;
  is_liked_by_me?: boolean;
  is_pinned_by_me?: boolean;
  created_at: string;
  updated_at?: string;
}

export interface Comment {
  id: string;
  issue_id: string;
  user_id: string;
  user_name: string;
  user_avatar?: string;
  user_role?: UserRole;
  body: string;
  tagged_users?: string[];
  reply_to_user?: string;
  likes_count?: number;
  is_liked_by_me?: boolean;
  created_at: string;
}

export interface OfficialUpdate {
  id: string;
  issue_id: string;
  official_id: string;
  official_name: string;
  official_department?: string;
  update_type: 'status_change' | 'response' | 'resolution_proof';
  new_status?: IssueStatus;
  message?: string;
  proof_media_url?: string;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  issue_id?: string;
  issue_title?: string;
  type: 'status_change' | 'comment_reply' | 'official_response' | 'resolved_proof' | string;
  message: string;
  is_read: boolean;
  created_at: string;
}
