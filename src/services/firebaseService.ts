import { 
  db, 
  auth, 
  collection, 
  addDoc, 
  query, 
  orderBy, 
  limit,
  onSnapshot, 
  serverTimestamp, 
  doc, 
  setDoc, 
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  increment,
  where,
  arrayUnion,
  arrayRemove
} from '../firebase';
import { Note, User, NoteType, Poll, Story, Notification, Message, Report } from '../types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errorMessage = error instanceof Error ? error.message : String(error);
  
  // Check for quota exceeded error
  if (errorMessage.includes('Quota limit exceeded') || errorMessage.includes('quota exceeded')) {
    const quotaMsg = "Limite diário de uso atingido. O aplicativo voltará ao normal em breve (reset diário do Google).";
    console.warn('Firestore Quota Exceeded:', errorMessage);
    // We don't throw a raw JSON error for quota issues to avoid crashing the UI
    // Instead we can show a toast or alert if needed, but for now we just log it gracefully
    return; 
  }

  const errInfo: FirestoreErrorInfo = {
    error: errorMessage,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  // Don't throw if it's a quota error (redundant check but safe)
  if (!errorMessage.includes('Quota limit exceeded')) {
    throw new Error(JSON.stringify(errInfo));
  }
}

export const noteService = {
  subscribeToTimeline(callback: (notes: Note[]) => void) {
    const path = 'notes';
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(20));
    
    return onSnapshot(q, (snapshot) => {
      const notes = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
      } as Note));
      callback(notes);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });
  },

  async getTimeline(): Promise<Note[]> {
    const path = 'notes';
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(20));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
      } as Note));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async deleteNote(noteId: string): Promise<void> {
    const path = `notes/${noteId}`;
    try {
      await deleteDoc(doc(db, 'notes', noteId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async createNote(params: {
    text: string, 
    user: User, 
    type?: NoteType, 
    videoUrl?: string, 
    gifUrl?: string,
    imageUrl?: string,
    poll?: Poll,
    parentId?: string,
    isFediverse?: boolean
  }): Promise<void> {
    const path = 'notes';
    try {
      const docRef = await addDoc(collection(db, path), {
        userId: params.user.id,
        user: {
          id: params.user.id,
          name: params.user.name,
          username: params.user.username,
          email: params.user.email,
          avatarUrl: params.user.avatarUrl || '',
          verified: params.user.verified || false,
          role: params.user.role || 'user',
          badgeUrl: params.user.badgeUrl || null,
          badgeType: params.user.badgeType || null,
          showBadge: params.user.showBadge ?? true,
          status: params.user.status || 'offline'
        },
        type: params.type || 'text',
        text: params.text,
        videoUrl: params.videoUrl || null,
        gifUrl: params.gifUrl || null,
        imageUrl: params.imageUrl || null,
        poll: params.poll || null,
        parentId: params.parentId || null,
        isFediverse: params.isFediverse || false,
        createdAt: serverTimestamp(),
        reactions: {},
        renoteCount: 0,
        replyCount: 0,
      });

      if (params.parentId) {
        const parentRef = doc(db, 'notes', params.parentId);
        const parentSnap = await getDoc(parentRef);
        if (parentSnap.exists()) {
          const parentData = parentSnap.data() as Note;
          await updateDoc(parentRef, {
            replyCount: increment(1)
          });

          // Trigger notification for comment
          if (parentData.userId !== params.user.id) {
            await notificationService.createNotification({
              userId: parentData.userId,
              fromUser: params.user,
              type: 'comment',
              noteId: docRef.id
            });
          }
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async vote(noteId: string, optionIndex: number, userId: string): Promise<void> {
    const path = `notes/${noteId}`;
    try {
      const noteRef = doc(db, 'notes', noteId);
      const noteSnap = await getDoc(noteRef);
      if (!noteSnap.exists()) return;
      
      const note = noteSnap.data() as Note;
      if (!note.poll) return;

      const newOptions = [...note.poll.options];
      // Remove previous vote if any
      newOptions.forEach(opt => {
        opt.votes = opt.votes.filter(id => id !== userId);
      });
      // Add new vote
      newOptions[optionIndex].votes.push(userId);

      await updateDoc(noteRef, {
        'poll.options': newOptions
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async react(noteId: string, emoji: string, fromUser: User): Promise<void> {
    const path = `notes/${noteId}`;
    try {
      const noteRef = doc(db, 'notes', noteId);
      const noteSnap = await getDoc(noteRef);
      if (!noteSnap.exists()) return;
      
      const noteData = noteSnap.data() as Note;
      const rawReactions = noteData.reactions?.[emoji];
      const currentReactions = Array.isArray(rawReactions) ? rawReactions : [];
      const hasReacted = currentReactions.includes(fromUser.id);
      
      if (hasReacted) {
        await updateDoc(noteRef, {
          [`reactions.${emoji}`]: arrayRemove(fromUser.id)
        });
      } else {
        await updateDoc(noteRef, {
          [`reactions.${emoji}`]: arrayUnion(fromUser.id)
        });

        // Trigger notification for like/reaction
        if (noteData.userId !== fromUser.id) {
          await notificationService.createNotification({
            userId: noteData.userId,
            fromUser: fromUser,
            type: 'like',
            noteId: noteId
          });
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async renote(noteId: string, fromUser: User): Promise<void> {
    const path = 'notes';
    try {
      const noteRef = doc(db, 'notes', noteId);
      const noteSnap = await getDoc(noteRef);
      if (!noteSnap.exists()) return;
      
      const data = noteSnap.data();
      const originalNote = {
        id: noteSnap.id,
        ...data,
        createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
      } as Note;

      await addDoc(collection(db, path), {
        userId: fromUser.id,
        user: {
          id: fromUser.id,
          name: fromUser.name,
          username: fromUser.username,
          email: fromUser.email,
          avatarUrl: fromUser.avatarUrl || '',
          verified: fromUser.verified || false,
          role: fromUser.role || 'user',
          badgeUrl: fromUser.badgeUrl || '',
          badgeType: fromUser.badgeType || 'common',
          showBadge: fromUser.showBadge ?? true,
          status: fromUser.status || 'offline'
        },
        type: 'text',
        text: '',
        renoteId: noteId,
        renoteNote: originalNote,
        createdAt: serverTimestamp(),
        reactions: {},
        renoteCount: 0,
        replyCount: 0,
      });

      await updateDoc(noteRef, {
        renoteCount: increment(1)
      });

      // Trigger notification for share/Agitos
      if (originalNote.userId !== fromUser.id) {
        await notificationService.createNotification({
          userId: originalNote.userId,
          fromUser: fromUser,
          type: 'share',
          noteId: noteId
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async searchNotes(searchTerm: string): Promise<Note[]> {
    const path = 'notes';
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(20));
      const snapshot = await getDocs(q);
      const allNotes = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
      } as Note));
      
      const lowerSearch = searchTerm.toLowerCase();
      return allNotes.filter(note => 
        note.text.toLowerCase().includes(lowerSearch) || 
        note.user.username.toLowerCase().includes(lowerSearch) ||
        note.user.name.toLowerCase().includes(lowerSearch)
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  }
};

export const storyService = {
  subscribeToStories(callback: (stories: Story[]) => void) {
    const path = 'stories';
    const now = new Date().toISOString();
    const q = query(
      collection(db, path), 
      where('expiresAt', '>', now),
      orderBy('expiresAt', 'asc'),
      limit(10)
    );

    return onSnapshot(q, (snapshot) => {
      const stories = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
      } as Story));
      callback(stories);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });
  },

  async createStory(params: { imageUrl: string, user: User }): Promise<void> {
    const path = 'stories';
    try {
      await addDoc(collection(db, path), {
        userId: params.user.id,
        user: {
          id: params.user.id,
          name: params.user.name,
          username: params.user.username,
          avatarUrl: params.user.avatarUrl || '',
          verified: params.user.verified || false,
          role: params.user.role || 'user',
          badgeType: params.user.badgeType || 'common',
          badgeUrl: params.user.badgeUrl || null,
          showBadge: params.user.showBadge ?? true
        },
        imageUrl: params.imageUrl,
        createdAt: serverTimestamp(),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 hours
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
};

export const chatService = {
  subscribeToMessages(userId1: string, userId2: string, callback: (messages: Message[]) => void) {
    const path = 'messages';
    const q = query(
      collection(db, path),
      where('participants', 'array-contains', userId1),
      orderBy('createdAt', 'desc'),
      limit(20)
    );

    return onSnapshot(q, (snapshot) => {
      const messages = snapshot.docs
        .map(doc => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
        } as Message))
        .filter(m => (m.senderId === userId1 && m.receiverId === userId2) || (m.senderId === userId2 && m.receiverId === userId1))
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      callback(messages);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });
  },

  async sendMessage(senderId: string, receiverId: string, text: string, imageUrl?: string) {
    const path = 'messages';
    try {
      await addDoc(collection(db, path), {
        senderId,
        receiverId,
        participants: [senderId, receiverId],
        text,
        imageUrl: imageUrl || null,
        createdAt: serverTimestamp(),
        read: false
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
};

export const notificationService = {
  subscribeToNotifications(userId: string, callback: (notifications: Notification[]) => void) {
    const path = 'notifications';
    const q = query(
      collection(db, path),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(20)
    );

    return onSnapshot(q, (snapshot) => {
      const notifications = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
      } as Notification));
      callback(notifications);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });
  },

  async createNotification(params: {
    userId: string,
    fromUser: User,
    type: 'like' | 'comment' | 'share' | 'follow' | 'report',
    noteId?: string
  }): Promise<void> {
    const path = 'notifications';
    try {
      await addDoc(collection(db, path), {
        userId: params.userId,
        fromUser: {
          id: params.fromUser.id,
          name: params.fromUser.name,
          username: params.fromUser.username,
          avatarUrl: params.fromUser.avatarUrl || '',
          verified: params.fromUser.verified || false,
          role: params.fromUser.role || 'user',
          badgeType: params.fromUser.badgeType || 'common',
          badgeUrl: params.fromUser.badgeUrl || null,
          showBadge: params.fromUser.showBadge ?? true
        },
        type: params.type,
        noteId: params.noteId || null,
        createdAt: serverTimestamp(),
        read: false
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async markAsRead(notificationId: string): Promise<void> {
    const path = `notifications/${notificationId}`;
    try {
      await updateDoc(doc(db, 'notifications', notificationId), {
        read: true
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async clearNotifications(userId: string): Promise<void> {
    const path = 'notifications';
    try {
      const q = query(collection(db, path), where('userId', '==', userId));
      const snapshot = await getDocs(q);
      const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
      await Promise.all(deletePromises);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
};

export const userService = {
  async syncUser(firebaseUser: any): Promise<User> {
    const path = `users/${firebaseUser.uid}`;
    try {
      const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
      if (!userDoc.exists()) {
        const isAdmin = firebaseUser.email === 'marciotalves@gmail.com' || firebaseUser.email === 'loadingnerdyou@gmail.com';
        const newUser: User = {
          id: firebaseUser.uid,
          name: firebaseUser.displayName || 'Anônimo',
          username: firebaseUser.email?.split('@')[0] || 'user',
          email: firebaseUser.email || '',
          avatarUrl: firebaseUser.photoURL || '',
          role: isAdmin ? 'admin' : 'user',
          verified: isAdmin,
          isBanned: false,
          badgeType: isAdmin ? 'owner' : 'common',
          showBadge: true,
          status: 'online',
          lastSeen: serverTimestamp(),
          theme: 'light',
          isOnline: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        };
        await setDoc(doc(db, 'users', firebaseUser.uid), newUser);
        return newUser;
      }
      const userData = userDoc.data() as User;
      
      // Update email if missing
      if (!userData.email && firebaseUser.email) {
        userData.email = firebaseUser.email;
        await updateDoc(doc(db, 'users', firebaseUser.uid), { email: firebaseUser.email, updatedAt: serverTimestamp() });
      }

      // Ensure admin role is set for the specific email even if document exists
      if (firebaseUser.email === 'marciotalves@gmail.com' && userData.role !== 'admin') {
        userData.role = 'admin';
        userData.verified = true;
        userData.badgeType = 'owner';
        await updateDoc(doc(db, 'users', firebaseUser.uid), { 
          role: 'admin', 
          verified: true,
          badgeType: 'owner',
          updatedAt: serverTimestamp()
        });
      }

      // Set online status on sync
      await updateDoc(doc(db, 'users', firebaseUser.uid), { 
        status: userData.statusPreference || 'online',
        lastSeen: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      if (userData.isBanned) {
        throw new Error('Sua conta foi banida permanentemente por violação dos termos de uso.');
      }

      if (userData.bannedUntil && new Date(userData.bannedUntil) > new Date()) {
        const date = new Date(userData.bannedUntil).toLocaleString('pt-BR');
        throw new Error(`Sua conta está suspensa temporariamente até ${date} por cometer uma infração.`);
      }

      return { ...userData, status: userData.statusPreference || 'online' };
    } catch (error) {
      if (error instanceof Error && (error.message.includes('banida') || error.message.includes('suspensa'))) throw error;
      handleFirestoreError(error, OperationType.WRITE, path);
      throw error;
    }
  },

  lastStatusUpdate: {} as Record<string, number>,

  async updateStatus(userId: string, status: User['status'], isPreference: boolean = false): Promise<void> {
    const path = `users/${userId}`;
    const now = Date.now();
    const lastUpdate = this.lastStatusUpdate[userId] || 0;
    const diffMinutes = (now - lastUpdate) / (1000 * 60);

    // Only update if status changed OR more than 5 minutes passed since last update
    // We don't do a getDoc here to save quota. We just try to update.
    if (diffMinutes < 2 && !isPreference) return; // Throttle to 2 minutes minimum for non-preference updates

    try {
      const updates: any = { status, lastSeen: serverTimestamp() };
      if (isPreference) updates.statusPreference = status;
      await updateDoc(doc(db, 'users', userId), updates);
      this.lastStatusUpdate[userId] = now;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async verifyFace(userId: string, birthDate: string): Promise<void> {
    const path = `users/${userId}`;
    try {
      await updateDoc(doc(db, 'users', userId), {
        isFaciallyVerified: true,
        verified: true,
        badgeType: 'verified',
        birthDate
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async updateProfile(userId: string, updates: Partial<User>): Promise<void> {
    const path = `users/${userId}`;
    try {
      await updateDoc(doc(db, 'users', userId), {
        ...updates,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async searchUsers(searchTerm: string): Promise<User[]> {
    const path = 'users';
    try {
      let q;
      const term = searchTerm.trim().toLowerCase();
      
      if (term === '@' || term === '') {
        q = query(
          collection(db, path),
          orderBy('name', 'asc'),
          limit(20)
        );
      } else {
        const cleanTerm = term.startsWith('@') ? term.slice(1) : term;
        q = query(
          collection(db, path),
          where('username', '>=', cleanTerm),
          where('username', '<=', cleanTerm + '\uf8ff'),
          limit(20)
        );
      }
      
      const snapshot = await getDocs(q);
      return snapshot.docs
        .map(doc => doc.data() as User)
        .filter(user => !user.isBanned);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async follow(userId: string, targetUserId: string, fromUser: User): Promise<void> {
    if (userId === targetUserId) return;
    const path = `users/${targetUserId}`;
    try {
      const followId = `${userId}_${targetUserId}`;
      const followDoc = await getDoc(doc(db, 'follows', followId));
      
      if (followDoc.exists()) return;

      await setDoc(doc(db, 'follows', followId), {
        followerId: userId,
        followingId: targetUserId,
        createdAt: serverTimestamp()
      });

      await updateDoc(doc(db, 'users', targetUserId), {
        followersCount: increment(1)
      });
      await updateDoc(doc(db, 'users', userId), {
        followingCount: increment(1)
      });

      await notificationService.createNotification({
        userId: targetUserId,
        fromUser: fromUser,
        type: 'follow'
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async unfollow(userId: string, targetUserId: string): Promise<void> {
    if (userId === targetUserId) return;
    const path = `users/${targetUserId}`;
    try {
      const followId = `${userId}_${targetUserId}`;
      const followRef = doc(db, 'follows', followId);
      const followDoc = await getDoc(followRef);
      
      if (!followDoc.exists()) return;

      await deleteDoc(followRef);

      await updateDoc(doc(db, 'users', targetUserId), {
        followersCount: increment(-1)
      });
      await updateDoc(doc(db, 'users', userId), {
        followingCount: increment(-1)
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async isFollowing(userId: string, targetUserId: string): Promise<boolean> {
    if (!userId || !targetUserId) return false;
    try {
      const followId = `${userId}_${targetUserId}`;
      const followDoc = await getDoc(doc(db, 'follows', followId));
      return followDoc.exists();
    } catch (error) {
      return false;
    }
  },

  async getProfile(userId: string): Promise<User | null> {
    const path = `users/${userId}`;
    try {
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (userDoc.exists()) {
        return userDoc.data() as User;
      }
      return null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
      return null;
    }
  },

  async getUser(userId: string): Promise<User | null> {
    return this.getProfile(userId);
  },

  async deleteProfile(userId: string): Promise<void> {
    const path = `users/${userId}`;
    try {
      await deleteDoc(doc(db, 'users', userId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async isUsernameAvailable(username: string): Promise<boolean> {
    const q = query(collection(db, 'users'), where('username', '==', username.toLowerCase()));
    const snapshot = await getDocs(q);
    return snapshot.empty;
  },

  subscribeToUser(userId: string, callback: (user: User) => void): () => void {
    return onSnapshot(doc(db, 'users', userId), (doc) => {
      if (doc.exists()) {
        callback(doc.data() as User);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${userId}`);
    });
  },

  async getFollowers(userId: string): Promise<User[]> {
    const path = 'follows';
    try {
      const q = query(collection(db, path), where('followingId', '==', userId), limit(50));
      const snapshot = await getDocs(q);
      const followerIds = snapshot.docs.map(doc => doc.data().followerId);
      
      if (followerIds.length === 0) return [];
      
      const users: User[] = [];
      for (let i = 0; i < followerIds.length; i += 30) {
        const chunk = followerIds.slice(i, i + 30);
        const usersQuery = query(collection(db, 'users'), where('id', 'in', chunk));
        const usersSnapshot = await getDocs(usersQuery);
        users.push(...usersSnapshot.docs.map(doc => doc.data() as User));
      }
      return users;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async getFollowing(userId: string): Promise<User[]> {
    const path = 'follows';
    try {
      const q = query(collection(db, path), where('followerId', '==', userId), limit(50));
      const snapshot = await getDocs(q);
      const followingIds = snapshot.docs.map(doc => doc.data().followingId);
      
      if (followingIds.length === 0) return [];
      
      const users: User[] = [];
      for (let i = 0; i < followingIds.length; i += 30) {
        const chunk = followingIds.slice(i, i + 30);
        const usersQuery = query(collection(db, 'users'), where('id', 'in', chunk));
        const usersSnapshot = await getDocs(usersQuery);
        users.push(...usersSnapshot.docs.map(doc => doc.data() as User));
      }
      return users;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  }
};

export const reportService = {
  async createReport(params: {
    reporterId: string,
    reporterName: string,
    targetId: string,
    targetType: 'note' | 'user' | 'message',
    reason: string,
    details?: any
  }): Promise<void> {
    const path = 'reports';
    try {
      await addDoc(collection(db, path), {
        ...params,
        status: 'pending',
        createdAt: serverTimestamp()
      });

      // Notify admins and moderators (limit to 10 to save reads)
      const adminsQuery = query(collection(db, 'users'), where('role', 'in', ['admin', 'moderator']), limit(10));
      const adminsSnap = await getDocs(adminsQuery);
      
      for (const adminDoc of adminsSnap.docs) {
        await notificationService.createNotification({
          userId: adminDoc.id,
          fromUser: { id: params.reporterId, name: params.reporterName, username: 'reporter' } as User,
          type: 'report'
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  subscribeToReports(callback: (reports: Report[]) => void) {
    const path = 'reports';
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
    return onSnapshot(q, (snapshot) => {
      const reports = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
      } as Report));
      callback(reports);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });
  },

  async updateReportStatus(reportId: string, status: 'resolved' | 'dismissed'): Promise<void> {
    const path = `reports/${reportId}`;
    try {
      await updateDoc(doc(db, 'reports', reportId), { status });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async clearResolvedReports(): Promise<void> {
    const path = 'reports';
    try {
      const q = query(collection(db, path), where('status', 'in', ['resolved', 'dismissed']));
      const snapshot = await getDocs(q);
      const batch = snapshot.docs.map(doc => deleteDoc(doc.ref));
      await Promise.all(batch);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
};

export const adminService = {
  async getUserDetails(userId: string): Promise<User | null> {
    const path = `users/${userId}`;
    try {
      const userSnap = await getDoc(doc(db, 'users', userId));
      if (userSnap.exists()) {
        return userSnap.data() as User;
      }
      return null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
      return null;
    }
  },

  async banUser(userId: string): Promise<void> {
    const path = `users/${userId}`;
    try {
      await updateDoc(doc(db, 'users', userId), { isBanned: true, bannedUntil: null });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async tempBanUser(userId: string, hours: number): Promise<void> {
    const path = `users/${userId}`;
    try {
      const bannedUntil = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
      await updateDoc(doc(db, 'users', userId), { bannedUntil });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async unbanUser(userId: string): Promise<void> {
    const path = `users/${userId}`;
    try {
      await updateDoc(doc(db, 'users', userId), { isBanned: false, bannedUntil: null });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async searchUsers(searchTerm: string): Promise<User[]> {
    const path = 'users';
    try {
      const q = query(
        collection(db, path),
        where('username', '>=', searchTerm.toLowerCase()),
        where('username', '<=', searchTerm.toLowerCase() + '\uf8ff'),
        limit(20)
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async updateUserRole(userId: string, role: 'admin' | 'moderator' | 'user' | 'influencer'): Promise<void> {
    const path = `users/${userId}`;
    try {
      const updates: any = { role };
      
      // Update badgeType automatically based on role
      if (role === 'admin') {
        updates.badgeType = 'administrator';
        updates.verified = true;
      } else if (role === 'moderator') {
        updates.badgeType = 'moderator';
        updates.verified = true;
      } else if (role === 'influencer') {
        updates.badgeType = 'influencer';
        updates.verified = true;
      } else if (role === 'user') {
        updates.badgeType = 'common';
      }
      
      await updateDoc(doc(db, 'users', userId), updates);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async updateUserBadge(userId: string, badgeType: 'common' | 'moderator' | 'administrator' | 'influencer' | 'verified' | 'owner' | 'custom', badgeUrl?: string | null): Promise<void> {
    const path = `users/${userId}`;
    try {
      const updates: any = { badgeType };
      if (badgeUrl !== undefined) updates.badgeUrl = badgeUrl;
      
      // Auto-verify if badge is owner, verified, administrator, moderator, or influencer
      if (['owner', 'verified', 'administrator', 'moderator', 'influencer'].includes(badgeType)) {
        updates.verified = true;
      }
      
      await updateDoc(doc(db, 'users', userId), updates);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async toggleBadge(userId: string, show: boolean): Promise<void> {
    const path = `users/${userId}`;
    try {
      await updateDoc(doc(db, 'users', userId), { showBadge: show });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async deleteNote(noteId: string): Promise<void> {
    await noteService.deleteNote(noteId);
  },

  async getMessagesForInvestigation(userId1: string, userId2: string): Promise<Message[]> {
    const path = 'messages';
    try {
      const q = query(
        collection(db, path),
        where('participants', 'array-contains', userId1)
      );
      const snapshot = await getDocs(q);
      const messages = snapshot.docs
        .map(doc => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
        } as Message))
        .filter(m => m.participants.includes(userId2));
      
      return messages.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  }
};
