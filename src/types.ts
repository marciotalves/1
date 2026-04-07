export interface SocialLink {
  platform: 'twitter' | 'github' | 'instagram' | 'website' | 'other';
  url: string;
}

export interface User {
  id: string;
  uid?: string; // For compatibility
  name: string;
  username: string;
  email?: string;
  avatarUrl?: string;
  bannerUrl?: string;
  bio?: string;
  socialLinks?: SocialLink[];
  role?: 'admin' | 'moderator' | 'user' | 'influencer';
  verified?: boolean;
  isFaciallyVerified?: boolean;
  birthDate?: string;
  status?: 'online' | 'offline' | 'away' | 'busy';
  statusPreference?: 'online' | 'offline' | 'away' | 'busy';
  lastSeen?: any;
  followersCount?: number;
  followingCount?: number;
  isBanned?: boolean;
  bannedUntil?: string;
  badgeUrl?: string;
  badgeType?: 'common' | 'moderator' | 'administrator' | 'influencer' | 'custom' | 'verified' | 'owner';
  showBadge?: boolean;
  theme?: 'light' | 'dark';
  isOnline?: boolean;
  createdAt?: any;
  updatedAt?: any;
}

export interface Report {
  id: string;
  reporterId: string;
  reporterName: string;
  targetId: string; // ID of the note or user being reported
  targetType: 'note' | 'user' | 'message';
  reason: string;
  status: 'pending' | 'resolved' | 'dismissed';
  createdAt: string;
  details?: any; // Contextual data (e.g., the content of the note or message)
}

export interface PollOption {
  text: string;
  votes: string[]; // Array of user IDs
}

export interface Poll {
  question: string;
  options: PollOption[];
  expiresAt: string;
}

export type NoteType = 'text' | 'video' | 'poll' | 'gif';

export interface Note {
  id: string;
  userId: string;
  user: User;
  type: NoteType;
  text: string;
  imageUrl?: string;
  videoUrl?: string;
  gifUrl?: string;
  poll?: Poll;
  createdAt: string;
  reactions: Record<string, string[]>;
  renoteCount: number;
  replyCount: number;
  parentId?: string;
  renoteId?: string; // For "Agitos" (reposts)
  renoteNote?: Note; // Original note data for reposts
  isFediverse?: boolean;
}

export interface Story {
  id: string;
  userId: string;
  user: User;
  imageUrl: string;
  createdAt: string;
  expiresAt: string;
}

export interface Notification {
  id: string;
  userId: string; // Recipient
  fromUser: User;
  type: 'like' | 'comment' | 'share' | 'follow' | 'report';
  noteId?: string;
  createdAt: string;
  read: boolean;
}

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  participants: string[];
  text: string;
  imageUrl?: string;
  createdAt: string;
  read: boolean;
}

export interface InstanceInfo {
  name: string;
  version: string;
  description: string;
  usersCount: number;
  notesCount: number;
}
