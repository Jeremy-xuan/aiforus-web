// 只声明本站用到的 Discourse JSON 字段
export interface ForumUser {
  id: number;
  username: string;
  name?: string;
  avatar_template?: string;
}

export interface TopicSummary {
  id: number;
  title: string;
  fancy_title?: string;
  slug: string;
  category_id: number;
  posts_count: number;
  reply_count?: number;
  views?: number;
  like_count?: number;
  created_at: string;
  bumped_at: string;
  last_posted_at?: string;
  pinned?: boolean;
  pinned_globally?: boolean;
  excerpt?: string;
  unseen?: boolean;
  unread_posts?: number;
  posters?: { user_id: number; description?: string }[];
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  color: string;
  read_restricted?: boolean;
  topic_template?: string;
  topic_url?: string;
  permission?: number | null; // 1 = 能发帖，3 = 只读
}

export interface TopicListResponse {
  users: ForumUser[];
  topic_list: { topics: TopicSummary[]; more_topics_url?: string };
}

export interface Post {
  id: number;
  post_number: number;
  username: string;
  name?: string;
  avatar_template: string;
  created_at: string;
  updated_at?: string;
  cooked: string;
  reply_count?: number;
  reply_to_post_number?: number | null;
  locked?: boolean;
  user_title?: string | null;
  raw?: string;
  can_edit?: boolean;
  can_delete?: boolean;
  yours?: boolean;
  actions_summary?: { id: number; count?: number; acted?: boolean; can_act?: boolean; can_undo?: boolean }[];
}

export interface TopicDetail {
  id: number;
  title: string;
  fancy_title?: string;
  slug: string;
  category_id: number;
  posts_count: number;
  views?: number;
  like_count?: number;
  created_at: string;
  word_count?: number;
  tags?: (string | { name: string })[];
  details?: { created_by?: ForumUser; participants?: ForumUser[] };
  post_stream: { posts: Post[]; stream: number[] };
}

export interface Notification {
  id: number;
  notification_type: number;
  read: boolean;
  created_at: string;
  topic_id?: number;
  slug?: string;
  post_number?: number;
  fancy_title?: string;
  data: { display_username?: string; topic_title?: string; message?: string; badge_name?: string };
}
