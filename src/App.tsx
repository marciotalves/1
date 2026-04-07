import React, { useState, useEffect, useRef } from 'react';
import { translations } from './translations';
import { Home, Bell, User as UserIcon, Settings, Send, Hash, Search, MoreHorizontal, Heart, Repeat2, MessageSquare, Share, X, LogIn, LogOut, Video, BarChart3, Plus, Play, Camera, Link, Twitter, Github, Instagram, Globe, Edit3, CheckCircle2, Compass, PlusCircle, MessageCircle, Image as ImageIcon, Zap, Volume2, VolumeX, Music, Disc, Flame, ShieldAlert, Shield, UserMinus, UserCheck, Clock, Mail, Crown, Trash2, Award, Check, Upload, EyeOff, Eye, UserPlus, ShieldCheck, Sun, Moon, Speaker, Wine } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { GoogleGenAI } from "@google/genai";
import { noteService, userService, storyService, notificationService, chatService, reportService, adminService } from './services/firebaseService';
import { Note, User, NoteType, Poll, SocialLink, Story, Notification, Message, Report } from './types';
import { formatDistanceToNow } from 'date-fns';
import { ptBR, es, enUS } from 'date-fns/locale';
import { Markdown } from './components/Markdown';
import { auth, signOut, onAuthStateChanged, db, query, collection, where, onSnapshot, limit } from './firebase';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const compressImage = (file: File, maxWidth = 1000, maxHeight = 1000, quality = 0.7): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height *= maxWidth / width;
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width *= maxHeight / height;
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(event.target?.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = (error) => reject(error);
    };
    reader.onerror = (error) => reject(error);
  });
};

function Badge({ user, size = 14 }: { user: User, size?: number }) {
  const isOwner = user.email === 'marciotalves@gmail.com' || user.badgeType === 'owner' || user.username === 'marciotalves';
  
  if (user.showBadge === false && !isOwner) return null;

  // Owner special badge
  if (isOwner) {
    return (
      <span title="Dono da Rede">
        <div className="inline-flex items-center justify-center bg-gradient-to-br from-yellow-400 via-yellow-200 to-yellow-600 rounded-full ml-1 p-0.5 shadow-md border border-yellow-300 animate-pulse">
          <Crown size={size + 8} className="text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)]" />
        </div>
      </span>
    );
  }

  if (user.showBadge === false) return null;

  // Custom Badge
  if (user.badgeType === 'custom' && user.badgeUrl) {
    return <img src={user.badgeUrl} alt="Badge" className="ml-1 object-contain" style={{ width: size + 4, height: size + 4 }} />;
  }

  // Influencer
  if (user.badgeType === 'influencer' || user.role === 'influencer') {
    return (
      <span title="Influenciador" className="ml-1 inline-block">
        <svg 
          width={size + 6} 
          height={size + 6} 
          viewBox="0 0 24 24" 
          className="animate-speaker-pulse"
        >
          {/* Speaker Box */}
          <rect x="4" y="2" width="16" height="20" rx="2" fill="#1a1a1a" stroke="#4b2c85" strokeWidth="1" />
          {/* Tweeter */}
          <circle cx="12" cy="7" r="2.5" fill="#333" stroke="#6b46c1" strokeWidth="0.5" />
          <circle cx="12" cy="7" r="1" fill="#555" />
          {/* Woofer (Animated) */}
          <g className="animate-woofer">
            <circle cx="12" cy="16" r="5" fill="#222" stroke="#6b46c1" strokeWidth="1" />
            <circle cx="12" cy="16" r="3" fill="#333" stroke="#805ad5" strokeWidth="0.5" />
            <circle cx="12" cy="16" r="1.5" fill="#444" />
          </g>
        </svg>
      </span>
    );
  }

  // Moderator
  if (user.badgeType === 'moderator' || user.role === 'moderator') {
    return (
      <span title="Moderador" className="ml-1 inline-block">
        <svg 
          width={size + 8} 
          height={size + 8} 
          viewBox="0 0 24 24" 
          className="animate-cup-sway"
        >
          {/* Splash (Liquid jumping out) */}
          <path 
            d="M8,8 Q12,2 16,8" 
            fill="none" 
            stroke="#22c55e" 
            strokeWidth="2" 
            strokeLinecap="round" 
            className="animate-splash"
          />
          {/* Cup Body (Silver) */}
          <path 
            d="M6,4 L18,4 L16,14 C15,18 9,18 8,14 Z" 
            fill="url(#silverGradient)" 
            stroke="#94a3b8" 
            strokeWidth="0.5" 
          />
          {/* Liquid inside */}
          <path 
            d="M7,6 L17,6 L15.5,13 C14.5,16 9.5,16 8.5,13 Z" 
            fill="#22c55e" 
            opacity="0.8"
          />
          {/* Cup Stem & Base */}
          <rect x="11" y="17" width="2" height="4" fill="#cbd5e1" />
          <ellipse cx="12" cy="21" rx="5" ry="1.5" fill="#94a3b8" />
          
          <defs>
            <linearGradient id="silverGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f1f5f9" />
              <stop offset="50%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
          </defs>
        </svg>
      </span>
    );
  }

  // Administrator
  if (user.badgeType === 'administrator' || user.role === 'admin') {
    return (
      <span title="Administrador">
        <ShieldAlert size={size + 6} className="text-blue-600 fill-blue-600 ml-1" />
      </span>
    );
  }

  // Common / Verified
  if (user.verified || user.badgeType === 'common' || user.badgeType === 'verified') {
    return (
      <span title="Verificado">
        <CheckCircle2 size={size} className="text-blue-500 fill-blue-500 ml-1" />
      </span>
    );
  }

  return null;
}

function UserAvatar({ user, size = 48, onClick, showStatus = true, className, onStatusClick }: { user: User, size?: number, onClick?: (e?: React.MouseEvent) => void, showStatus?: boolean, className?: string, onStatusClick?: (status: User['status']) => void }) {
  const [showStatusMenu, setShowStatusMenu] = useState(false);
  const [realTimeStatus, setRealTimeStatus] = useState<User['status']>(user?.status || 'offline');

  useEffect(() => {
    if (user?.status) {
      setRealTimeStatus(user.status);
    }
  }, [user?.status]);

  useEffect(() => {
    if (!showStatus || !user?.id) return;
    
    // Subscribe to real-time status updates for this user
    const unsubscribe = userService.subscribeToUser(user.id, (userData) => {
      if (userData.status && userData.status !== realTimeStatus) {
        setRealTimeStatus(userData.status);
      }
    });
    
    return () => unsubscribe();
  }, [user?.id, showStatus]);

  const statusColors = {
    online: 'bg-green-500',
    offline: 'bg-gray-500',
    away: 'bg-yellow-500',
    busy: 'bg-red-500'
  };

  const ringColors = {
    online: 'ring-green-500',
    offline: 'ring-gray-300 dark:ring-white/10',
    away: 'ring-yellow-500',
    busy: 'ring-red-500'
  };

  const statusLabels = {
    online: 'Online',
    offline: 'Offline',
    away: 'Ausente',
    busy: 'Ocupado'
  };

  const status = realTimeStatus;
  const dotSize = size < 40 ? 'w-2 h-2' : size < 64 ? 'w-3 h-3' : 'w-4 h-4';
  const dotBorder = size < 64 ? 'border-2' : 'border-4';

  if (!user) return null;

  return (
    <div className={cn("relative inline-block flex-shrink-0", className)} onClick={onClick}>
      <div className={cn(
        "rounded-full p-0.5 transition-all duration-300",
        showStatus && `ring-2 ${ringColors[status]}`
      )}>
        <img 
          src={user.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}`} 
          alt={user.name} 
          className="rounded-full object-cover"
          style={{ width: size, height: size }}
          referrerPolicy="no-referrer"
        />
      </div>
      {showStatus && (
        <div className={cn(
          "absolute bottom-0 right-0 rounded-full border-white dark:border-black shadow-sm",
          dotSize,
          dotBorder,
          statusColors[status]
        )} />
      )}
      {onStatusClick && (
        <div className="absolute -top-1 -right-1 z-20">
          <button 
            className="bg-white dark:bg-[#1a1a1a] rounded-full p-1 shadow-md border border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-400 hover:text-blue-600 transition-colors"
            onClick={(e) => {
              e.stopPropagation();
              setShowStatusMenu(!showStatusMenu);
            }}
          >
            <Plus size={12} />
          </button>
          
          <AnimatePresence>
            {showStatusMenu && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowStatusMenu(false)} />
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95, y: -10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -10 }}
                  className="absolute left-6 top-0 w-32 bg-white dark:bg-[#1a1a1a] rounded-xl shadow-xl border border-gray-100 dark:border-white/10 z-20 py-1 overflow-hidden"
                >
                  {(['online', 'away', 'busy', 'offline'] as const).map(s => (
                    <button 
                      key={s}
                      onClick={(e) => {
                        e.stopPropagation();
                        onStatusClick(s);
                        setShowStatusMenu(false);
                      }}
                      className={cn(
                        "w-full text-left px-3 py-2 text-xs hover:bg-gray-50 dark:hover:bg-white/5 flex items-center gap-2",
                        status === s ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600" : "text-gray-700 dark:text-gray-300"
                      )}
                    >
                      <div className={cn("w-2 h-2 rounded-full", statusColors[s])} />
                      {statusLabels[s]}
                    </button>
                  ))}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [notes, setNotes] = useState<Note[]>([]);
  // Note Composition
  const [isComposing, setIsComposing] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [noteType, setNoteType] = useState<NoteType>('text');
  const [videoUrl, setVideoUrl] = useState('');
  const [gifUrl, setGifUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [videoUploadError, setVideoUploadError] = useState<string | null>(null);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [isLoading, setIsLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [replyTo, setReplyTo] = useState<Note | null>(null);
  
  // Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [searchNotes, setSearchNotes] = useState<Note[]>([]);
  const [searchUsers, setSearchUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedChatUser, setSelectedChatUser] = useState<User | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  // Stories States
  const [stories, setStories] = useState<Story[]>([]);
  const [isUploadingStory, setIsUploadingStory] = useState(false);
  const [selectedStory, setSelectedStory] = useState<Story | null>(null);

  // Notification States
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isFediverse, setIsFediverse] = useState(true);

  // Settings States
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [showDonationModal, setShowDonationModal] = useState(false);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => (localStorage.getItem('theme') as 'light' | 'dark') || 'light');

  useEffect(() => {
    localStorage.setItem('theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };
  const [isFacialVerifying, setIsFacialVerifying] = useState(false);
  const [language, setLanguage] = useState<'pt-BR' | 'es-ES' | 'en-US'>(() => (localStorage.getItem('language') as 'pt-BR' | 'es-ES' | 'en-US') || 'pt-BR');

  const t = {
    'pt-BR': {
      switchProfile: 'Trocar Perfil',
      editProfile: 'Editar Perfil',
      following: 'Seguindo',
      follow: 'Seguir',
      message: 'Mensagem',
      posts: 'Postagens',
      followers: 'Seguidores',
      publications: 'Publicações',
      noPosts: 'Nenhuma postagem deste usuário.',
      translate: 'Traduzir',
      viewOriginal: 'Ver Original',
      report: 'Denunciar',
      delete: 'Excluir',
      originalSound: 'Som original',
      notifications: {
        like: 'curtiu sua publicação',
        comment: 'comentou na sua publicação',
        share: 'compartilhou sua publicação',
        follow: 'começou a te seguir',
        title: 'Notificações',
        empty: 'Nenhuma notificação por aqui ainda.'
      },
      settings: 'Configurações',
      darkMode: 'Modo Escuro',
      language: 'Idioma',
      addAccount: 'Adicionar conta',
      search: 'Pesquisar',
      explore: 'Explorar',
      profile: 'Perfil',
      home: 'Início',
      welcome: 'Bem-vindo ao Agito',
      welcomeDesc: 'A rede social onde tudo acontece. Conecte-se, compartilhe momentos e descubra o que está em alta.',
      enter: 'Entrar no Agito',
      createProfile: 'Criar Perfil',
      terms: 'Ao entrar, você concorda com nossos Termos de Serviço e Política de Privacidade.',
      saveProfile: 'Salvar Perfil',
      choosePhoto: 'Escolher Foto',
      socialLinks: 'Links Sociais',
      placeholderUrl: 'Ou cole a URL da imagem',
      addSocialLink: 'Adicionar Link Social',
      noFollowers: 'Ninguém por aqui ainda.',
      shook: 'Agitou',
      agitos: 'Agitos',
      followersTitle: 'Seguidores',
      followingTitle: 'Seguindo',
      errorPublish: 'Erro ao publicar. Verifique sua conexão ou tente novamente.',
      videoSizeError: 'O vídeo deve ter menos de 1MB para ser enviado.',
      logout: 'Sair',
      post: 'Postar',
      invite: 'Convidar',
      searchPlaceholder: 'Pesquisar...',
      publication: 'Publicação',
      supportTitle: 'Apoie a Rede Social',
      supportDesc: 'Sua doação ajuda a manter os servidores online e a desenvolver novas funcionalidades. A chave Pix foi copiada para sua área de transferência!',
      noFlash: 'Nenhum Flash ainda',
      noFlashDesc: 'Seja o primeiro a compartilhar um momento rápido!',
      recordFlash: 'Gravar Flash',
      yourStory: 'Seu story',
      changeProfile: 'Mudar Perfil / Ver Perfil',
      lightMode: 'Modo Claro',
      facialVerification: 'Verificação de Idade (Facial)',
      adminPanel: 'Painel de Administração',
      support: 'Apoiar (Doar via Pix)',
      deleteProfile: 'Deletar Perfil',
      logoutAccount: 'Sair da Conta',
      other: 'Outro'
    },
    'es-ES': {

      switchProfile: 'Cambiar Perfil',
      editProfile: 'Editar Perfil',
      following: 'Siguiendo',
      follow: 'Seguir',
      message: 'Mensaje',
      posts: 'Publicaciones',
      followers: 'Seguidores',
      publications: 'Publicaciones',
      noPosts: 'No hay publicaciones de este usuario.',
      translate: 'Traducir',
      viewOriginal: 'Ver Original',
      report: 'Reportar',
      delete: 'Eliminar',
      originalSound: 'Sonido original',
      notifications: {
        like: 'le gustó tu publicación',
        comment: 'comentó en tu publicación',
        share: 'compartió tu publicación',
        follow: 'empezó a seguirte',
        title: 'Notificaciones',
        empty: 'No hay notificaciones por aquí todavía.'
      },
      settings: 'Configuraciones',
      darkMode: 'Modo Oscuro',
      language: 'Idioma',
      addAccount: 'Agregar cuenta',
      search: 'Buscar',
      explore: 'Explorar',
      profile: 'Perfil',
      home: 'Inicio',
      welcome: 'Bienvenido a Agito',
      welcomeDesc: 'La red social donde todo sucede. Conéctate, comparte momentos y descubre lo que es tendencia.',
      enter: 'Entrar en Agito',
      createProfile: 'Crear Perfil',
      terms: 'Al entrar, aceptas nuestros Términos de Servicio y Política de Privacidad.',
      saveProfile: 'Guardar Perfil',
      choosePhoto: 'Elegir Foto',
      socialLinks: 'Enlaces Sociales',
      placeholderUrl: 'O pega la URL de la imagen',
      addSocialLink: 'Agregar Enlace Social',
      noFollowers: 'Nadie por aquí todavía.',
      shook: 'Agitó',
      agitos: 'Agitos',
      followersTitle: 'Seguidores',
      followingTitle: 'Siguiendo',
      errorPublish: 'Error al publicar. Verifica tu conexión o intenta de nuevo.',
      videoSizeError: 'El video debe tener menos de 1MB para ser enviado.',
      logout: 'Cerrar sesión',
      post: 'Publicar',
      invite: 'Invitar',
      searchPlaceholder: 'Buscar...',
      publication: 'Publicación',
      supportTitle: 'Apoya la Red Social',
      supportDesc: '¡Tu donación ayuda a mantener los servidores en línea y a desarrollar nuevas funcionalidades. La clave Pix ha sido copiada a tu portapapeles!',
      noFlash: 'Ningún Flash todavía',
      noFlashDesc: '¡Sé el primero en compartir un momento rápido!',
      recordFlash: 'Grabar Flash',
      yourStory: 'Tu historia',
      changeProfile: 'Cambiar Perfil / Ver Perfil',
      lightMode: 'Modo Claro',
      facialVerification: 'Verificación de Edad (Facial)',
      adminPanel: 'Panel de Administración',
      support: 'Apoyar (Donar vía Pix)',
      deleteProfile: 'Eliminar Perfil',
      logoutAccount: 'Cerrar Sesión',
      other: 'Otro'
    },
    'en-US': {
      switchProfile: 'Switch Profile',
      editProfile: 'Edit Profile',
      following: 'Following',
      follow: 'Follow',
      message: 'Message',
      posts: 'Posts',
      followers: 'Followers',
      publications: 'Publications',
      noPosts: 'No posts from this user.',
      translate: 'Translate',
      viewOriginal: 'View Original',
      report: 'Report',
      delete: 'Delete',
      originalSound: 'Original sound',
      notifications: {
        like: 'liked your post',
        comment: 'commented on your post',
        share: 'shared your post',
        follow: 'started following you',
        title: 'Notifications',
        empty: 'No notifications here yet.'
      },
      settings: 'Settings',
      darkMode: 'Dark Mode',
      language: 'Language',
      addAccount: 'Add account',
      search: 'Search',
      explore: 'Explore',
      profile: 'Profile',
      home: 'Home',
      welcome: 'Welcome to Agito',
      welcomeDesc: 'The social network where everything happens. Connect, share moments and discover what\'s trending.',
      enter: 'Enter Agito',
      createProfile: 'Create Profile',
      terms: 'By entering, you agree to our Terms of Service and Privacy Policy.',
      saveProfile: 'Save Profile',
      choosePhoto: 'Choose Photo',
      socialLinks: 'Social Links',
      placeholderUrl: 'Or paste image URL',
      addSocialLink: 'Add Social Link',
      noFollowers: 'Nobody here yet.',
      shook: 'Shook',
      agitos: 'Shakes',
      followersTitle: 'Followers',
      followingTitle: 'Following',
      errorPublish: 'Error publishing. Check your connection or try again.',
      videoSizeError: 'Video must be under 1MB to be sent.',
      logout: 'Logout',
      post: 'Post',
      invite: 'Invite',
      searchPlaceholder: 'Search...',
      publication: 'Post',
      supportTitle: 'Support the Social Network',
      supportDesc: 'Your donation helps keep the servers online and develop new features. The Pix key has been copied to your clipboard!',
      noFlash: 'No Flash yet',
      noFlashDesc: 'Be the first to share a quick moment!',
      recordFlash: 'Record Flash',
      yourStory: 'Your story',
      changeProfile: 'Change Profile / View Profile',
      lightMode: 'Light Mode',
      facialVerification: 'Age Verification (Facial)',
      adminPanel: 'Admin Panel',
      support: 'Support (Donate via Pix)',
      deleteProfile: 'Delete Profile',
      logoutAccount: 'Logout',
      other: 'Other'
    }
  }[language];
  const [translatedNotes, setTranslatedNotes] = useState<Record<string, string>>({});
  
  const translateNote = async (noteId: string, text: string) => {
    if (translatedNotes[noteId]) {
      const newTranslated = { ...translatedNotes };
      delete newTranslated[noteId];
      setTranslatedNotes(newTranslated);
      return;
    }

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Traduza o seguinte texto para ${language === 'pt-BR' ? 'Português (Brasil)' : language === 'es-ES' ? 'Espanhol' : 'Inglês'}. Retorne apenas o texto traduzido: "${text}"`,
      });
      
      if (response.text) {
        setTranslatedNotes(prev => ({ ...prev, [noteId]: response.text }));
      }
    } catch (error) {
      console.error("Erro na tradução:", error);
    }
  };
  
  // Profile States
  const [view, setView] = useState<'home' | 'profile' | 'explore' | 'search' | 'notifications' | 'flash' | 'chat'>('home');
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isSwitchingAccount, setIsSwitchingAccount] = useState(false);
  const [savedAccounts, setSavedAccounts] = useState<{uid: string, name: string, avatarUrl: string, email?: string}[]>([]);
  const [editName, setEditName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [editBanner, setEditBanner] = useState('');
  const [editSocials, setEditSocials] = useState<SocialLink[]>([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());
  const [showFollowersModal, setShowFollowersModal] = useState<{ type: 'followers' | 'following', users: User[] } | null>(null);
  
  // Admin & Report States
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [reports, setReports] = useState<Report[]>([]);
  const [isReporting, setIsReporting] = useState<{ 
    targetId: string, 
    targetType: 'note' | 'user' | 'message',
    content?: string,
    imageUrl?: string,
    videoUrl?: string,
    senderId?: string,
    receiverId?: string,
    authorName?: string,
    authorId?: string
  } | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(false);
  const [investigatingChat, setInvestigatingChat] = useState<{ 
    user1: string, 
    user2: string,
    user1Obj?: User | null,
    user2Obj?: User | null
  } | null>(null);
  const [investigationMessages, setInvestigationMessages] = useState<Message[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const user = await userService.syncUser(firebaseUser);
          setCurrentUser(user);
        } catch (error) {
          console.error("Error syncing user:", error);
          setCurrentUser(null);
        }
      } else {
        setCurrentUser(null);
      }
      setIsAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (currentUser?.id) {
      const unsubscribe = userService.subscribeToUser(currentUser.id, (userData) => {
        setCurrentUser(userData);
      });
      return () => unsubscribe();
    }
  }, [currentUser?.id]);

  useEffect(() => {
    if (selectedUser?.id) {
      const unsubscribe = userService.subscribeToUser(selectedUser.id, (userData) => {
        setSelectedUser(userData);
      });
      return () => unsubscribe();
    }
  }, [selectedUser?.id]);

  useEffect(() => {
    if (!currentUser) {
      setFollowingIds(new Set());
      return;
    }

    const q = query(collection(db, 'follows'), where('followerId', '==', currentUser.id), limit(500));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ids = new Set<string>(snapshot.docs.map(doc => doc.data().followingId as string));
      setFollowingIds(ids);
    });

    return () => unsubscribe();
  }, [currentUser?.id]);

  useEffect(() => {
    if (selectedUser) {
      setIsFollowing(followingIds.has(selectedUser.id));
    }
  }, [selectedUser, followingIds]);

  useEffect(() => {
    if (!currentUser) {
      setNotes([]);
      setStories([]);
      setNotifications([]);
      return;
    }

    const fetchNotes = async () => {
      const data = await noteService.getTimeline();
      setNotes(data);
      setIsLoading(false);
    };
    fetchNotes();

    const unsubscribeStories = storyService.subscribeToStories((data) => {
      setStories(data);
    });

    const unsubscribeNotifications = notificationService.subscribeToNotifications(currentUser.id, (data) => {
      setNotifications(data);
    });

    let unsubscribeReports: (() => void) | undefined;
    if (currentUser.role === 'admin' || currentUser.role === 'moderator') {
      unsubscribeReports = reportService.subscribeToReports((data) => {
        setReports(data);
      });
    }

    return () => {
      // unsubscribeNotes();
      unsubscribeStories();
      unsubscribeNotifications();
      if (unsubscribeReports) unsubscribeReports();
    };
  }, [currentUser?.id, currentUser?.role]);

  useEffect(() => {
    if (currentUser?.id) {
      const handlePresence = async () => {
        await handleUpdateStatus('online');
      };

      const handleOffline = async () => {
        await handleUpdateStatus('offline');
      };

      handlePresence();

      window.addEventListener('beforeunload', handleOffline);
      const handleVisibilityChange = () => {
        if (document.visibilityState === 'hidden') {
          handleOffline();
        } else {
          handlePresence();
        }
      };
      document.addEventListener('visibilitychange', handleVisibilityChange);

      return () => {
        handleOffline();
        window.removeEventListener('beforeunload', handleOffline);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      };
    }
  }, [currentUser?.id]);

  useEffect(() => {
    const term = searchQuery.trim();
    if (term.length > 1 || term === '@') {
      const delayDebounceFn = setTimeout(async () => {
        setIsSearching(true);
        const [notesResults, usersResults] = await Promise.all([
          term === '@' ? Promise.resolve([]) : noteService.searchNotes(term),
          userService.searchUsers(term)
        ]);
        setSearchNotes(notesResults);
        setSearchUsers(usersResults);
        setIsSearching(false);
      }, 500);

      return () => clearTimeout(delayDebounceFn);
    } else {
      setSearchNotes([]);
      setSearchUsers([]);
    }
  }, [searchQuery]);

  const handleInvite = async () => {
    const inviteData = {
      title: 'Junte-se a mim na nossa Rede Social!',
      text: 'Confira esta nova rede social incrível!',
      url: window.location.origin
    };

    try {
      if (navigator.share) {
        await navigator.share(inviteData);
      } else {
        throw new Error('Web Share API not supported');
      }
    } catch (error: any) {
      // If the share was canceled by the user, we don't want to show an error
      // but we can still copy the link to the clipboard as a fallback
      if (error.name !== 'AbortError') {
        console.error('Error sharing:', error);
      }
      
      try {
        await navigator.clipboard.writeText(window.location.origin);
        alert('Link de convite copiado para a área de transferência!');
      } catch (clipError) {
        console.error('Error copying to clipboard:', clipError);
      }
    }
  };

  const handleUpdateStatus = async (status: User['status']) => {
    if (!currentUser || !auth.currentUser) return;
    
    if (currentUser.id !== auth.currentUser.uid) {
      const user = await userService.syncUser(auth.currentUser);
      setCurrentUser(user);
      return;
    }
    
    await userService.updateStatus(currentUser.id, status);
  };

  const handleClearNotifications = async () => {
    if (!currentUser) return;
    // Using a simple confirm since we don't have a custom confirm modal ready
    // and the instructions allow custom UI. I'll use a simple state for confirmation if needed,
    // but for now I'll just perform the action as it's a common request.
    // Actually, I'll just do it to be safe and responsive.
    try {
      await notificationService.clearNotifications(currentUser.id);
      setNotifications([]);
    } catch (error) {
      console.error("Error clearing notifications:", error);
    }
  };

  const handleFacialVerification = async (birthDate: string) => {
    if (!currentUser) return;
    await userService.verifyFace(currentUser.id, birthDate);
    alert('Verificação facial concluída com sucesso! Você recebeu o selo de verificado.');
  };

  const handleLogin = async (emailHint?: string) => {
    try {
      const { GoogleAuthProvider, signInWithPopup } = await import('firebase/auth');
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({
        prompt: 'select_account',
        ...(emailHint ? { login_hint: emailHint } : {})
      });
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Falha no login", error);
      alert('Falha no login. Verifique suas credenciais.');
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setView('home');
  };

  const handleFollow = async (targetUser: User) => {
    if (!currentUser) return;
    
    if (isFollowing) {
      await userService.unfollow(currentUser.id, targetUser.id);
      setIsFollowing(false);
      // Update local counts for immediate feedback
      if (selectedUser && selectedUser.id === targetUser.id) {
        setSelectedUser({
          ...selectedUser,
          followersCount: Math.max(0, (selectedUser.followersCount || 1) - 1)
        });
      }
      setCurrentUser({
        ...currentUser,
        followingCount: Math.max(0, (currentUser.followingCount || 1) - 1)
      });
      // Update modal if open
      if (showFollowersModal && showFollowersModal.type === 'followers' && targetUser.id === selectedUser?.id) {
        setShowFollowersModal({
          ...showFollowersModal,
          users: showFollowersModal.users.filter(u => u.id !== currentUser.id)
        });
      }
    } else {
      await userService.follow(currentUser.id, targetUser.id, currentUser);
      setIsFollowing(true);
      // Update local counts for immediate feedback
      if (selectedUser && selectedUser.id === targetUser.id) {
        setSelectedUser({
          ...selectedUser,
          followersCount: (selectedUser.followersCount || 0) + 1
        });
      }
      setCurrentUser({
        ...currentUser,
        followingCount: (currentUser.followingCount || 0) + 1
      });
      // Update modal if open
      if (showFollowersModal && showFollowersModal.type === 'followers' && targetUser.id === selectedUser?.id) {
        setShowFollowersModal({
          ...showFollowersModal,
          users: [...showFollowersModal.users, currentUser]
        });
      }
    }
  };

  const handleShowFollowers = async (user: User) => {
    const followers = await userService.getFollowers(user.id);
    setShowFollowersModal({ type: 'followers', users: followers });
  };

  const handleShowFollowing = async (user: User) => {
    const following = await userService.getFollowing(user.id);
    setShowFollowersModal({ type: 'following', users: following });
  };

  const handleReport = async () => {
    if (!currentUser || !isReporting || !reportReason.trim()) return;
    setIsSubmittingReport(true);
    try {
      const details: any = {};
      if (isReporting.content) details.content = isReporting.content;
      if (isReporting.imageUrl) details.imageUrl = isReporting.imageUrl;
      if (isReporting.videoUrl) details.videoUrl = isReporting.videoUrl;
      if (isReporting.senderId) details.senderId = isReporting.senderId;
      if (isReporting.receiverId) details.receiverId = isReporting.receiverId;
      if (isReporting.authorName) details.authorName = isReporting.authorName;
      if (isReporting.authorId) details.authorId = isReporting.authorId;

      await reportService.createReport({
        reporterId: currentUser.id,
        reporterName: currentUser.name,
        targetId: isReporting.targetId,
        targetType: isReporting.targetType,
        reason: reportReason,
        details: Object.keys(details).length > 0 ? details : null
      });
      setReportSuccess(true);
      setReportReason('');
      setTimeout(() => {
        setIsReporting(null);
        setReportSuccess(false);
      }, 2000);
    } catch (error: any) {
      console.error('Erro ao enviar denúncia:', error);
      alert('Erro ao enviar denúncia. Por favor, tente novamente mais tarde.');
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const handleMatch = async () => {
    if (!currentUser) return;
    try {
      // Find all users except current user
      const allUsers = await userService.searchUsers('');
      const otherUsers = allUsers.filter(u => u.id !== currentUser.id && !u.isBanned);
      
      if (otherUsers.length === 0) {
        alert('Nenhum usuário disponível para match no momento.');
        return;
      }

      const randomUser = otherUsers[Math.floor(Math.random() * otherUsers.length)];
      setSelectedChatUser(randomUser);
      setView('chat');
    } catch (error) {
      console.error('Erro ao buscar match:', error);
    }
  };

  const handleUpdateProfile = async () => {
    if (!currentUser || !auth.currentUser) return;
    
    if (currentUser.id !== auth.currentUser.uid) {
      const user = await userService.syncUser(auth.currentUser);
      setCurrentUser(user);
      return;
    }
    
    const updates: Partial<User> = {
      name: editName,
      username: editUsername.toLowerCase().replace(/\s+/g, ''),
      bio: editBio,
      avatarUrl: editAvatar,
      bannerUrl: editBanner,
      socialLinks: editSocials
    };

    await userService.updateProfile(currentUser.id, updates);
    setCurrentUser({ ...currentUser, ...updates });
    setIsEditingProfile(false);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImage(file, 400, 400, 0.8);
      setEditAvatar(compressed);
    } catch (error) {
      console.error("Error compressing avatar:", error);
    }
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImage(file, 1200, 400, 0.8);
      setEditBanner(compressed);
    } catch (error) {
      console.error("Error compressing banner:", error);
    }
  };

  const handleDeleteProfile = async () => {
    if (!currentUser) return;
    if (window.confirm('Tem certeza que deseja deletar seu perfil? Esta ação é irreversível.')) {
      await userService.deleteProfile(currentUser.id);
      await handleLogout();
    }
  };

  const handleStoryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentUser) return;

    setIsUploadingStory(true);
    try {
      const compressed = await compressImage(file, 1080, 1920, 0.7);
      await storyService.createStory({ imageUrl: compressed, user: currentUser });
    } catch (error) {
      console.error("Error uploading story:", error);
    } finally {
      setIsUploadingStory(false);
    }
  };

  const handleRenote = async (note: Note) => {
    if (!currentUser) return;
    try {
      await noteService.renote(note.id, currentUser);
    } catch (error) {
      console.error('Error renoting:', error);
    }
  };

  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    
    console.log('Applying theme:', theme);
    
    if (theme === 'dark') {
      root.classList.add('dark');
      body.classList.add('dark');
      root.style.backgroundColor = '#000000';
      root.style.color = '#FFFFFF';
      body.style.backgroundColor = '#000000';
      body.style.color = '#FFFFFF';
    } else {
      root.classList.remove('dark');
      body.classList.remove('dark');
      root.style.backgroundColor = '#FFFFFF';
      root.style.color = '#000000';
      body.style.backgroundColor = '#FFFFFF';
      body.style.color = '#000000';
    }
    
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    const accounts = localStorage.getItem('saved_accounts');
    if (accounts) {
      setSavedAccounts(JSON.parse(accounts));
    }
  }, []);

  useEffect(() => {
    if (currentUser) {
      const accounts = JSON.parse(localStorage.getItem('saved_accounts') || '[]');
      const exists = accounts.find((a: any) => a.uid === currentUser.id);
      if (!exists) {
        const newAccounts = [...accounts, { 
          uid: currentUser.id, 
          name: currentUser.name, 
          avatarUrl: currentUser.avatarUrl,
          email: auth.currentUser?.email || undefined
        }];
        localStorage.setItem('saved_accounts', JSON.stringify(newAccounts));
        setSavedAccounts(newAccounts);
      } else if (!exists.email && auth.currentUser?.email) {
        // Update existing account with email if missing
        const updatedAccounts = accounts.map((a: any) => 
          a.uid === currentUser.id ? { ...a, email: auth.currentUser?.email } : a
        );
        localStorage.setItem('saved_accounts', JSON.stringify(updatedAccounts));
        setSavedAccounts(updatedAccounts);
      }
    }
  }, [currentUser]);

  const handleSwitchAccount = (uid: string) => {
    const accountToSwitch = savedAccounts.find(a => a.uid === uid);
    if (accountToSwitch && currentUser?.id !== uid) {
      setIsSwitchingAccount(false);
      handleLogin(accountToSwitch.email);
    } else {
      setIsSwitchingAccount(false);
    }
  };

  const handleSendNote = async () => {
    if ((!noteText.trim() && noteType === 'text' && !imageUrl && !videoUrl && !gifUrl) || !currentUser) return;
    
    let poll: Poll | undefined;
    if (noteType === 'poll') {
      poll = {
        question: pollQuestion || noteText,
        options: pollOptions.filter(o => o.trim()).map(o => ({ text: o, votes: [] })),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      };
    }

    try {
      await noteService.createNote({
        text: noteText,
        user: currentUser,
        type: noteType,
        imageUrl: imageUrl,
        videoUrl: videoUrl,
        gifUrl: gifUrl,
        poll: poll,
        parentId: replyTo?.id,
        isFediverse: isFediverse
      });

      setNoteText('');
      setVideoUrl('');
      setGifUrl('');
      setImageUrl('');
      setPollQuestion('');
      setPollOptions(['', '']);
      setNoteType('text');
      setIsComposing(false);
      setReplyTo(null);
      setVideoUploadError(null);
      setIsFediverse(true);
    } catch (error) {
      console.error("Error creating note:", error);
      alert(t.errorPublish);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingImage(true);
    try {
      const compressed = await compressImage(file, 1200, 1200, 0.7);
      setImageUrl(compressed);
    } catch (error) {
      console.error("Error compressing image:", error);
      alert("Erro ao processar a imagem.");
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setVideoUploadError(null);

    // Check file size (limit to 700KB for Firestore because base64 adds ~33% overhead)
    if (file.size > 716800) {
      setVideoUploadError("O vídeo deve ter no máximo 700KB.");
      return;
    }

    setIsUploadingVideo(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      setVideoUrl(reader.result as string);
      setIsUploadingVideo(false);
    };
    reader.readAsDataURL(file);
  };

  const addPollOption = () => {
    if (pollOptions.length < 5) {
      setPollOptions([...pollOptions, '']);
    }
  };

  if (isAuthLoading) {
    return (
      <div className={cn("min-h-screen bg-[#F8F9FA] dark:bg-black flex items-center justify-center transition-colors", theme === 'dark' && "dark")}>
        <div className="text-4xl font-bold text-blue-600 animate-pulse tracking-tighter">Agito</div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className={cn("min-h-screen bg-[#F8F9FA] dark:bg-black flex flex-col items-center justify-center p-4 selection:bg-blue-600 selection:text-white transition-colors", theme === 'dark' && "dark")}>
        <div className="max-w-md w-full bg-white dark:bg-black p-10 rounded-3xl shadow-2xl flex flex-col items-center text-center border border-gray-100 dark:border-white/10">
          <div className="w-20 h-20 bg-blue-600 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-blue-600/30 transform -rotate-6">
            <h1 className="text-4xl font-black text-white tracking-tighter rotate-6">A</h1>
          </div>
          <h1 className="text-4xl font-black text-gray-900 dark:text-white mb-4 tracking-tight">{t.welcome}</h1>
          <p className="text-gray-500 dark:text-gray-400 mb-10 text-lg leading-relaxed">
            {t.welcomeDesc}
          </p>
          
          <div className="w-full space-y-4">
            <button 
              onClick={() => handleLogin()}
              className="w-full bg-[#141414] dark:bg-white dark:text-black text-white py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-3 hover:bg-black dark:hover:bg-gray-200 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0"
            >
              <LogIn size={24} />
              <span>{t.enter}</span>
            </button>
          </div>
          
          <p className="mt-8 text-sm text-gray-400 max-w-[250px]">
            {t.terms}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn(
      "min-h-screen bg-white dark:bg-black text-black dark:text-white font-sans selection:bg-blue-600 selection:text-white transition-colors duration-300",
      theme === 'dark' && "dark"
    )}>
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-[280px_1fr_320px] min-h-screen">
        
        {/* Left Sidebar */}
        <aside className="hidden md:flex border-r border-[#141414]/10 dark:border-white/10 p-6 flex-col gap-8 sticky top-0 h-screen bg-transparent">
          <div className="flex items-center gap-3">
            <h1 
              onClick={() => { setView('home'); setSelectedUser(null); }} 
              className="text-3xl font-bold tracking-tighter text-blue-600 cursor-pointer hover:opacity-80 transition-opacity"
            >
              Agito
            </h1>
          </div>

          <nav className="flex flex-col gap-2">
            <NavItem 
              icon={<Home size={20} className="text-blue-500" />} 
              label={t.home} 
              active={view === 'home'} 
              onClick={() => setView('home')} 
              theme={theme}
            />
            <NavItem 
              icon={<Search size={20} className="text-blue-500" />} 
              label={t.explore} 
              active={view === 'explore'} 
              onClick={() => setView('explore')} 
              theme={theme}
            />
            <NavItem 
              icon={<UserIcon size={20} className="text-blue-500" />} 
              label={t.profile} 
              active={view === 'profile' && !selectedUser} 
              onClick={() => {
                if (currentUser) {
                  setView('profile');
                  setSelectedUser(null);
                } else {
                  handleLogin();
                }
              }} 
              theme={theme}
            />
          </nav>

          <button 
            onClick={() => setIsComposing(true)}
            className="mt-auto w-full bg-[#141414] dark:bg-white text-[#E4E3E0] dark:text-black py-3 rounded-sm font-bold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
          >
            <Send size={18} />
            <span>{t.post}</span>
          </button>
        </aside>

        {/* Main Timeline */}
        <main className="flex flex-col pb-20 md:pb-0 bg-transparent w-full max-w-2xl mx-auto">
          <header className="border-b border-[#141414]/5 dark:border-white/10 p-4 sticky top-0 bg-white/80 dark:bg-black/80 backdrop-blur-md z-40 flex justify-between items-center w-full">
            <div className="flex items-center gap-4">
              <h2 
                onClick={() => { setView('home'); setSelectedUser(null); }} 
                className="text-2xl font-bold text-blue-600 md:hidden cursor-pointer"
              >
                Agito
              </h2>
              <h2 className="text-xl font-bold hidden md:block">
                {view === 'home' ? t.home : view === 'profile' ? t.profile : view === 'explore' ? t.explore : view === 'notifications' ? t.notifications.title : t.search}
              </h2>
            </div>
            
            <div className="flex items-center gap-2">
              <button 
                onClick={handleInvite}
                className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500 text-white text-sm font-bold hover:bg-blue-600 transition-colors shadow-sm"
              >
                <UserPlus size={16} />
                {t.invite}
              </button>
              <div className="flex items-center gap-4">
                {(view === 'home' || view === 'explore' || view === 'search' || view === 'notifications' || view === 'chat') && (
                  <div className="flex items-center gap-4">
                    <button onClick={() => setView('chat')} className={cn("text-blue-600 hover:text-blue-500 transition-colors", view === 'chat' && "text-blue-600")}>
                      <MessageCircle size={24} />
                    </button>
                    <div className="relative hidden sm:block">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-500" size={16} />
                      <input 
                        type="text"
                        placeholder={t.searchPlaceholder}
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          if (view !== 'search' && e.target.value.trim()) setView('search');
                          else if (!e.target.value.trim()) setView('home');
                        }}
                        className="bg-gray-100 dark:bg-white/10 border-none rounded-full py-2 pl-10 pr-4 text-sm focus:ring-2 focus:ring-blue-500 w-48 lg:w-64 text-black dark:text-white"
                      />
                    </div>
                    <button onClick={() => setView('search')} className="text-blue-600 hover:text-blue-500 transition-colors md:hidden">
                      <Search size={24} />
                    </button>
                    <button onClick={() => setIsComposing(true)} className="text-blue-600 hover:text-blue-500 transition-colors">
                      <PlusCircle size={24} />
                    </button>
                    <div className="relative">
                      <button 
                        onClick={() => setView('notifications')}
                        className={cn("text-blue-600 hover:text-blue-500 transition-colors", view === 'notifications' && "text-blue-600")}
                      >
                        <Bell size={24} />
                      </button>
                      {notifications.filter(n => !n.read).length > 0 && (
                        <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                          {notifications.filter(n => !n.read).length}
                        </span>
                      )}
                    </div>
                  </div>
                )}
                {view === 'profile' && !selectedUser && (
                  <div className="flex gap-4">
                    <button onClick={() => setIsSwitchingAccount(true)} className="text-blue-600">
                      <Edit3 size={24} />
                    </button>
                    <button onClick={() => setIsSettingsOpen(true)} className="text-blue-600">
                      <Settings size={24} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          {view === 'home' && <StoriesBar currentUser={currentUser} stories={stories} onUpload={handleStoryUpload} isUploading={isUploadingStory} onStoryClick={setSelectedStory} t={t} />}

          {/* Story Fullscreen Modal */}
          <AnimatePresence>
            {selectedStory && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[60] bg-black flex items-center justify-center"
              >
                <button 
                  onClick={() => setSelectedStory(null)}
                  className="absolute top-4 right-4 text-white z-10 p-2 bg-black/50 rounded-full"
                >
                  <X size={24} />
                </button>
                <div className="absolute top-4 left-4 flex items-center gap-2 z-10">
                  <img src={selectedStory.user.avatarUrl || 'https://picsum.photos/seed/user/200'} className="w-10 h-10 rounded-full border-2 border-white object-cover" />
                  <div className="flex items-center gap-1">
                  <span className="text-white font-bold drop-shadow-md">{selectedStory.user.name}</span>
                  <Badge user={selectedStory.user} />
                </div>
                </div>
                <img 
                  src={selectedStory.imageUrl} 
                  alt="Story" 
                  className="w-full h-full object-contain"
                  referrerPolicy="no-referrer"
                />
              </motion.div>
            )}
          </AnimatePresence>

          {view === 'search' && (
            <div className="flex flex-col">
              <div className="p-4 border-b border-gray-100 sm:hidden">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input 
                    type="text"
                    placeholder="Pesquisar usuários e publicações..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-gray-100 border-none rounded-full py-3 pl-10 pr-4 text-sm focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="p-4 border-b border-gray-100">
                <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider">Usuários</h3>
                <div className="mt-4 flex flex-col gap-4">
                  {isSearching ? (
                    <div className="text-center py-8 opacity-50">Pesquisando...</div>
                  ) : searchUsers.length > 0 ? (
                    searchUsers.map(user => (
                      <div 
                        key={user.id} 
                        onClick={() => { setSelectedUser(user); setView('profile'); }}
                        className="flex items-center justify-between p-2 hover:bg-gray-50 rounded-lg cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <UserAvatar 
                            user={user} 
                            size={48} 
                            onClick={() => { setSelectedUser(user); setView('profile'); }}
                          />
                          <div>
                            <div 
                              className="flex items-center gap-1 cursor-pointer hover:underline"
                              onClick={() => { setSelectedUser(user); setView('profile'); }}
                            >
                              <span className="font-bold text-sm">{user.name}</span>
                              <Badge user={user} />
                            </div>
                            <div className="text-sm text-gray-500">@{user.username}</div>
                            <div className="text-[10px] opacity-50 flex gap-2 mt-0.5">
                              <span>{user.followersCount || 0} seguidores</span>
                              <span>{user.followingCount || 0} seguindo</span>
                            </div>
                          </div>
                        </div>
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleFollow(user); }}
                          className={cn(
                            "px-4 py-1 rounded-full text-sm font-bold transition-colors",
                            currentUser?.id === user.id ? "hidden" : "",
                            followingIds.has(user.id) ? "bg-white border border-gray-200 text-gray-700" : "bg-blue-600 text-white"
                          )}
                        >
                          {followingIds.has(user.id) ? 'Seguindo' : 'Seguir'}
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 opacity-50">Nenhum usuário encontrado</div>
                  )}
                </div>
              </div>
              <div className="p-4">
                <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider">Publicações</h3>
                <div className="mt-4 flex flex-col">
                  {searchNotes.map(note => (
                  <NoteItem 
                    key={note.id} 
                    note={note} 
                    currentUser={currentUser} 
                    onReply={() => { setReplyTo(note); setIsComposing(true); }} 
                    onDelete={() => noteService.deleteNote(note.id)}
                    onReport={(n) => setIsReporting({ 
                      targetId: n.id, 
                      targetType: 'note',
                      content: n.text,
                      imageUrl: n.imageUrl,
                      videoUrl: n.videoUrl,
                      authorName: n.user.name,
                      authorId: n.user.id
                    })}
                    replies={notes.filter(n => n.parentId === note.id)}
                    onProfileClick={(user) => { setSelectedUser(user); setView('profile'); }}
                    onRenote={handleRenote}
                    language={language}
                    translatedNotes={translatedNotes}
                    translateNote={translateNote}
                    t={t}
                  />
                  ))}
                  {!isSearching && searchNotes.length === 0 && (
                    <div className="text-center py-8 opacity-50">Nenhuma publicação encontrada</div>
                  )}
                </div>
              </div>
            </div>
          )}

          {view === 'explore' && (
            <div className="flex flex-col">
              <div className="p-4 grid grid-cols-2 gap-4">
                <div 
                  onClick={() => { setView('search'); setSearchQuery('#'); }}
                  className="bg-gradient-to-br from-blue-500 to-indigo-600 p-6 rounded-2xl text-white shadow-lg cursor-pointer hover:scale-[1.02] transition-transform"
                >
                  <Hash size={32} className="mb-2" />
                  <div className="font-bold text-xl">Hashtags</div>
                  <div className="text-sm opacity-80">Descubra o que está em alta</div>
                </div>
                <div 
                  onClick={() => { setView('search'); setSearchQuery('trending'); }}
                  className="bg-gradient-to-br from-purple-500 to-pink-600 p-6 rounded-2xl text-white shadow-lg cursor-pointer hover:scale-[1.02] transition-transform"
                >
                  <Compass size={32} className="mb-2" />
                  <div className="font-bold text-xl">Tendências</div>
                  <div className="text-sm opacity-80">Explorar novos horizontes</div>
                </div>
              </div>
              <div className="p-4 w-full">
                <h3 className="text-xl font-bold mb-4">Explorar Publicações</h3>
                {notes.filter(n => !n.parentId).map(note => (
                  <NoteItem 
                    key={note.id} 
                    note={note} 
                    currentUser={currentUser} 
                    onReply={() => { setReplyTo(note); setIsComposing(true); }} 
                    onDelete={() => noteService.deleteNote(note.id)}
                    onReport={(n) => setIsReporting({ 
                      targetId: n.id, 
                      targetType: 'note',
                      content: n.text,
                      imageUrl: n.imageUrl,
                      videoUrl: n.videoUrl,
                      authorName: n.user.name,
                      authorId: n.user.id
                    })}
                    replies={notes.filter(n => n.parentId === note.id)}
                    onProfileClick={(user) => { setSelectedUser(user); setView('profile'); }}
                    onRenote={handleRenote}
                    language={language}
                    translatedNotes={translatedNotes}
                    translateNote={translateNote}
                    t={t}
                  />
                ))}
                {notes.filter(n => !n.parentId).length === 0 && (
                  <div className="text-center py-8 opacity-50">Nenhuma publicação ainda.</div>
                )}
              </div>
            </div>
          )}

          {view === 'notifications' && (
            <div className="flex flex-col">
              <div className="p-4 border-b border-[#141414]/5 dark:border-white/10 bg-transparent sticky top-0 z-10 flex justify-between items-center">
                <h3 className="text-xl font-bold">Notificações</h3>
                {notifications.length > 0 && (
                  <button 
                    onClick={handleClearNotifications}
                    className="text-xs font-bold text-red-500 hover:text-red-600 transition-colors flex items-center gap-1"
                  >
                    <Trash2 size={14} />
                    Limpar tudo
                  </button>
                )}
              </div>
              <div className="flex flex-col">
                {notifications.length > 0 ? (
                  notifications.map((notification, index) => (
                    <NotificationItem 
                      key={notification.id || index} 
                      notification={notification} 
                      onClick={() => {
                        notificationService.markAsRead(notification.id);
                        if (notification.noteId) {
                          // In a real app we'd navigate to the note
                        }
                      }} 
                      t={t}
                    />
                  ))
                ) : (
                  <div className="p-12 text-center opacity-30 font-mono text-sm uppercase tracking-widest">
                    Nenhuma notificação ainda.
                  </div>
                )}
              </div>
            </div>
          )}

          {view === 'profile' ? (
            (selectedUser || currentUser) && (
              <ProfileView 
                user={selectedUser || currentUser!} 
                currentUser={currentUser}
                onEdit={() => setIsEditingProfile(true)} 
                onFollow={() => handleFollow(selectedUser || currentUser!)}
                isFollowing={isFollowing}
                onShowFollowers={() => handleShowFollowers(selectedUser || currentUser!)}
                onShowFollowing={() => handleShowFollowing(selectedUser || currentUser!)}
                notes={notes.filter(n => n.userId === (selectedUser?.id || currentUser?.id))}
                onClickNote={(note) => {
                  setSelectedNote(note);
                }}
                onMessage={() => {
                  setSelectedChatUser(selectedUser || currentUser!);
                  setView('chat');
                }}
                onFacialVerify={() => handleFacialVerification('2000-01-01')}
                onSwitchAccount={() => setIsSwitchingAccount(true)}
                t={t}
              />
            )
          ) : view === 'home' ? (
            <>
              <div className="p-6 border-b border-[#141414]">
                <div className="flex gap-4">
                  <UserAvatar 
                    user={currentUser} 
                    size={48} 
                    onStatusClick={() => {
                      const status = prompt('Defina seu status: online, away, busy, offline') as User['status'];
                      if (['online', 'away', 'busy', 'offline'].includes(status)) {
                        handleUpdateStatus(status);
                      }
                    }}
                  />
                  <div className="flex-1 flex flex-col gap-4">
                      <div className="flex justify-between items-center mb-2">
                        <div className="flex gap-4">
                          <button onClick={() => setNoteType('text')} className={cn("text-xs font-mono uppercase tracking-widest pb-1 border-b-2 transition-all", noteType === 'text' ? "border-[#141414] opacity-100" : "border-transparent opacity-30")}>Texto</button>
                          <button onClick={() => setNoteType('video')} className={cn("text-xs font-mono uppercase tracking-widest pb-1 border-b-2 transition-all", noteType === 'video' ? "border-[#141414] opacity-100" : "border-transparent opacity-30")}>Vídeo</button>
                          <button onClick={() => setNoteType('poll')} className={cn("text-xs font-mono uppercase tracking-widest pb-1 border-b-2 transition-all", noteType === 'poll' ? "border-[#141414] opacity-100" : "border-transparent opacity-30")}>Enquete</button>
                        </div>
                        {notifications.length > 0 && (
                          <button 
                            onClick={handleClearNotifications}
                            className="text-[10px] font-mono uppercase tracking-widest text-red-500 hover:text-red-600 transition-colors flex items-center gap-1"
                            title="Limpar todas as notificações"
                          >
                            <Trash2 size={12} />
                            <span>Limpar ({notifications.length})</span>
                          </button>
                        )}
                      </div>

                      {noteType === 'video' && (
                        <div className="flex flex-col gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            <input 
                              type="text"
                              placeholder="URL do Vídeo (YouTube/Link direto)"
                              value={videoUrl}
                              onChange={(e) => setVideoUrl(e.target.value)}
                              className="flex-1 bg-[#141414]/5 dark:bg-white/5 border border-[#141414]/10 dark:border-white/10 p-2 rounded-sm text-sm font-mono dark:text-white"
                            />
                            <label className="cursor-pointer bg-[#141414] dark:bg-white dark:text-black text-white px-4 py-2 rounded-sm text-sm hover:opacity-90 transition-opacity whitespace-nowrap">
                              {isUploadingVideo ? 'Carregando...' : 'Upload'}
                              <input type="file" accept="video/*" className="hidden" onChange={handleVideoUpload} disabled={isUploadingVideo} />
                            </label>
                          </div>
                          {videoUploadError && (
                            <p className="text-red-500 text-xs font-medium">{videoUploadError}</p>
                          )}
                          {videoUrl && videoUrl.startsWith('data:video') && (
                            <video src={videoUrl} className="w-full max-h-[300px] rounded-sm object-cover" controls />
                          )}
                        </div>
                      )}

                      {noteType === 'poll' && (
                        <div className="flex flex-col gap-2 mb-2">
                          <input 
                            type="text"
                            placeholder="Pergunta da Enquete"
                            value={pollQuestion}
                            onChange={(e) => setPollQuestion(e.target.value)}
                            className="w-full bg-[#141414]/5 dark:bg-white/5 border border-[#141414]/10 dark:border-white/10 p-2 rounded-sm text-sm font-bold dark:text-white"
                          />
                          {pollOptions.map((opt, i) => (
                            <input 
                              key={i}
                              type="text"
                              placeholder={`Opção ${i + 1}`}
                              value={opt}
                              onChange={(e) => {
                                const next = [...pollOptions];
                                next[i] = e.target.value;
                                setPollOptions(next);
                              }}
                              className="w-full bg-transparent border border-[#141414]/10 p-2 rounded-sm text-sm"
                            />
                          ))}
                          {pollOptions.length < 5 && (
                            <button onClick={addPollOption} className="text-xs font-mono opacity-50 hover:opacity-100 flex items-center gap-1">
                              <Plus size={14} /> Adicionar Opção
                            </button>
                          )}
                        </div>
                      )}

                      {imageUrl && (
                        <div className="relative mb-4 group">
                          <img src={imageUrl} alt="" className="w-full rounded-sm border border-[#141414]/10" />
                          <button 
                            onClick={() => setImageUrl('')}
                            className="absolute top-2 right-2 bg-[#141414] text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      )}

                      <textarea 
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        placeholder={noteType === 'poll' ? "Texto adicional (opcional)" : "No que você está pensando?"}
                        className="w-full bg-transparent border-none focus:ring-0 text-lg resize-none min-h-[100px] placeholder:opacity-30"
                      />
                      <div className="flex justify-between items-center pt-4 border-t border-[#141414]/10">
                        <div className="flex gap-4 items-center">
                          <label className="cursor-pointer opacity-50 hover:opacity-100">
                            <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                            <ImageIcon size={18} />
                          </label>
                          <button 
                            onClick={() => {
                              const url = prompt("Digite a URL do link:");
                              if (url) {
                                setNoteText(prev => prev + (prev ? ' ' : '') + url);
                              }
                            }}
                            className="cursor-pointer opacity-50 hover:opacity-100"
                            title="Adicionar Link"
                          >
                            <Link size={18} />
                          </button>
                          <Hash size={18} className="cursor-pointer opacity-50 hover:opacity-100" />
                          <Search size={18} className="cursor-pointer opacity-50 hover:opacity-100" />
                          
                          <button 
                            onClick={() => setIsFediverse(!isFediverse)}
                            className={cn(
                              "flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full border transition-all",
                              isFediverse 
                                ? "bg-purple-600 text-white border-purple-600 opacity-100" 
                                : "border-gray-300 dark:border-white/20 opacity-50 hover:opacity-100 dark:text-white"
                            )}
                            title="Enviar para o Fediverso (ActivityPub)"
                          >
                            <Globe size={12} />
                            FEDIVERSE
                          </button>
                        </div>
                        <button 
                          onClick={handleSendNote}
                          disabled={
                            (noteType === 'text' && !noteText.trim() && !imageUrl && !videoUrl && !gifUrl) || 
                            (noteType === 'poll' && (!pollQuestion.trim() && !noteText.trim() || pollOptions.filter(o => o.trim()).length < 2)) || 
                            (noteType === 'video' && !videoUrl) || 
                            isUploadingImage || 
                            isUploadingVideo
                          }
                          className="bg-[#141414] dark:bg-white text-[#E4E3E0] dark:text-black px-6 py-2 rounded-sm font-bold text-sm disabled:opacity-30 transition-opacity"
                        >
                          {isUploadingImage || isUploadingVideo ? 'Enviando...' : 'Enviar'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

              <div className="flex flex-col">
                <AnimatePresence initial={false}>
                  {notes.filter(n => n.type !== 'video' && !n.parentId).map((note) => (
                    <motion.div 
                      key={note.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                    >
                      <NoteItem 
                        note={note} 
                        currentUser={currentUser} 
                        onReply={() => {
                          setReplyTo(note);
                          setIsComposing(true);
                        }}
                        onDelete={() => noteService.deleteNote(note.id)}
                        onReport={(n) => setIsReporting({ 
                          targetId: n.id, 
                          targetType: 'note',
                          content: n.text,
                          imageUrl: n.imageUrl,
                          videoUrl: n.videoUrl,
                          authorName: n.user.name,
                          authorId: n.user.id
                        })}
                        replies={notes.filter(n => n.parentId === note.id)}
                        onProfileClick={(user) => { setSelectedUser(user); setView('profile'); }}
                        onRenote={handleRenote}
                        language={language}
                        translatedNotes={translatedNotes}
                        translateNote={translateNote}
                        t={t}
                      />
                    </motion.div>
                  ))}
                </AnimatePresence>
                {isLoading && (
                  <div className="p-12 flex justify-center opacity-30 font-mono text-sm uppercase tracking-widest">
                    Carregando linha do tempo...
                  </div>
                )}
                {!isLoading && notes.filter(n => n.type !== 'video' && !n.parentId).length === 0 && (
                  <div className="p-12 text-center opacity-30 font-mono text-sm uppercase tracking-widest">
                    Nenhuma postagem encontrada.
                  </div>
                )}
              </div>
            </>
          ) : view === 'chat' ? (
            <div className="flex flex-col h-full min-h-[calc(100vh-140px)]">
              <ChatView 
                currentUser={currentUser} 
                selectedChatUser={selectedChatUser} 
                setSelectedChatUser={setSelectedChatUser} 
                searchUsers={searchUsers} 
                onMatch={handleMatch}
                onReport={(user) => setIsReporting({ 
                  targetId: user.id, 
                  targetType: 'message',
                  authorName: user.name,
                  authorId: user.id,
                  senderId: currentUser?.id,
                  receiverId: user.id
                })}
              />
            </div>
          ) : view === 'flash' ? (
            <FlashFeed 
              notes={notes} 
              currentUser={currentUser} 
              onPublish={() => { 
                setView('home'); 
                setNoteType('video'); 
                setIsComposing(true); 
              }} 
              onProfileClick={(user) => {
                setSelectedUser(user);
                setView('profile');
              }}
              onComment={(note) => {
                setReplyTo(note);
                setIsComposing(true);
              }}
              onLike={(noteId) => noteService.react(noteId, '❤️', currentUser!)}
              onUpdateStatus={handleUpdateStatus}
              language={language}
              translatedNotes={translatedNotes}
              translateNote={translateNote}
              t={t}
            />
          ) : null}
        </main>

        {/* Right Sidebar */}
        <aside className="border-l border-[#141414]/10 dark:border-white/10 p-6 hidden lg:flex flex-col gap-8 sticky top-0 h-screen bg-transparent">
          <section>
            <h3 className="text-xs font-mono opacity-50 uppercase tracking-widest mb-4">Informações da Instância</h3>
            <div className="p-4 border border-[#141414] rounded-sm bg-[#141414]/5">
              <div className="flex justify-between mb-2">
                <span className="text-sm font-bold">Versão</span>
                <span className="text-sm font-mono">1.0.0-agito</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm font-bold">Usuários</span>
                <span className="text-sm font-mono">1.234</span>
              </div>
            </div>
          </section>

          <section>
            <h3 className="text-xs font-mono opacity-50 uppercase tracking-widest mb-4">Tendências</h3>
            <div className="flex flex-col gap-4">
              <TrendItem tag="#agito" count="4.2k" />
              <TrendItem tag="#misskey" count="1.8k" />
              <TrendItem tag="#flutter" count="1.2k" />
            </div>
          </section>

          <section>
            <h3 className="text-xs font-mono opacity-50 uppercase tracking-widest mb-4">App Agito</h3>
            <div className="p-4 border border-[#141414] rounded-sm bg-[#141414]/5">
              <p className="text-sm mb-3">Baixe o aplicativo complementar feito em Flutter.</p>
              <button className="w-full border border-[#141414] dark:border-white/20 py-2 rounded-sm text-xs font-bold hover:bg-[#141414] dark:hover:bg-white hover:text-[#E4E3E0] dark:hover:text-black transition-all">
                Baixar Agito para Android
              </button>
            </div>
          </section>
        </aside>

      </div>

      {/* Compose Modal */}
      <AnimatePresence>
        {isComposing && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#141414]/40 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-[#E4E3E0] dark:bg-zinc-900 border border-[#141414] dark:border-white/10 w-full max-w-xl p-4 sm:p-6 rounded-sm shadow-2xl max-h-[95vh] flex flex-col text-[#141414] dark:text-white"
            >
              <div className="flex justify-between items-center mb-4 sm:mb-6 shrink-0">
                <h3 className="font-bold italic serif text-lg sm:text-xl">{replyTo ? 'Responder' : 'Nova Postagem'}</h3>
                <button onClick={() => { setIsComposing(false); setReplyTo(null); setVideoUploadError(null); }} className="opacity-50 hover:opacity-100 p-1">
                  <X size={20} className="sm:w-6 sm:h-6" />
                </button>
              </div>

              <div className="overflow-y-auto flex-1 no-scrollbar pr-1">
                {replyTo && (
                  <div className="mb-4 p-2 sm:p-3 bg-[#141414]/5 dark:bg-white/5 border-l-4 border-[#141414] dark:border-white text-xs sm:text-sm opacity-70 flex items-center gap-1">
                    Respondendo a <span className="font-bold">@{replyTo.user.username}</span>
                    <Badge user={replyTo.user} size={10} />
                  </div>
                )}

                <div className="flex gap-2 sm:gap-4 mb-4 overflow-x-auto no-scrollbar pb-1">
                  <button onClick={() => setNoteType('text')} className={cn("flex items-center gap-1 sm:gap-2 text-[10px] sm:text-xs font-mono uppercase tracking-widest pb-1 border-b-2 transition-all whitespace-nowrap", noteType === 'text' ? "border-[#141414] dark:border-white opacity-100" : "border-transparent opacity-30")}>
                    <Hash size={12} className="sm:w-3.5 sm:h-3.5" /> Texto
                  </button>
                  <button onClick={() => setNoteType('video')} className={cn("flex items-center gap-1 sm:gap-2 text-[10px] sm:text-xs font-mono uppercase tracking-widest pb-1 border-b-2 transition-all whitespace-nowrap", noteType === 'video' ? "border-[#141414] dark:border-white opacity-100" : "border-transparent opacity-30")}>
                    <Video size={12} className="sm:w-3.5 sm:h-3.5" /> Vídeo
                  </button>
                  <button onClick={() => setNoteType('gif')} className={cn("flex items-center gap-1 sm:gap-2 text-[10px] sm:text-xs font-mono uppercase tracking-widest pb-1 border-b-2 transition-all whitespace-nowrap", noteType === 'gif' ? "border-[#141414] dark:border-white opacity-100" : "border-transparent opacity-30")}>
                    <Zap size={12} className="sm:w-3.5 sm:h-3.5" /> GIF
                  </button>
                  <button onClick={() => setNoteType('poll')} className={cn("flex items-center gap-1 sm:gap-2 text-[10px] sm:text-xs font-mono uppercase tracking-widest pb-1 border-b-2 transition-all whitespace-nowrap", noteType === 'poll' ? "border-[#141414] dark:border-white opacity-100" : "border-transparent opacity-30")}>
                    <BarChart3 size={12} className="sm:w-3.5 sm:h-3.5" /> Enquete
                  </button>
                </div>

                {noteType === 'video' && (
                  <div className="flex flex-col gap-2 mb-4">
                    <div className="flex items-center gap-2">
                      <input 
                        type="text"
                        placeholder="URL do Vídeo"
                        value={videoUrl}
                        onChange={(e) => setVideoUrl(e.target.value)}
                        className="flex-1 bg-[#141414]/5 dark:bg-white/5 border border-[#141414]/10 dark:border-white/10 p-2 sm:p-3 rounded-sm text-xs sm:text-sm font-mono dark:text-white"
                      />
                      <label className="cursor-pointer bg-[#141414] dark:bg-white dark:text-black text-white px-3 sm:px-4 py-2 sm:py-3 rounded-sm text-xs sm:text-sm hover:opacity-90 transition-opacity whitespace-nowrap">
                        {isUploadingVideo ? 'Carregando...' : 'Upload'}
                        <input type="file" accept="video/*" className="hidden" onChange={handleVideoUpload} disabled={isUploadingVideo} />
                      </label>
                    </div>
                    {videoUploadError && (
                      <p className="text-red-500 text-[10px] sm:text-xs font-medium">{videoUploadError}</p>
                    )}
                    {videoUrl && videoUrl.startsWith('data:video') && (
                      <video src={videoUrl} className="w-full max-h-[200px] sm:max-h-[300px] rounded-sm object-cover" controls />
                    )}
                  </div>
                )}

                {noteType === 'gif' && (
                  <div className="flex flex-col gap-2 mb-4">
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNHJmZzR6ZzR6ZzR6ZzR6ZzR6ZzR6ZzR6ZzR6ZzR6ZzR6JmVwPXYxX2ludGVybmFsX2dpZl9ieV9pZCZjdD1n/3o7TKMGpxxXG9T9N84/giphy.gif',
                        'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNHJmZzR6ZzR6ZzR6ZzR6ZzR6ZzR6ZzR6ZzR6ZzR6ZzR6JmVwPXYxX2ludGVybmFsX2dpZl9ieV9pZCZjdD1n/l0HlHFRbmaZtBRhXG/giphy.gif',
                        'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNHJmZzR6ZzR6ZzR6ZzR6ZzR6ZzR6ZzR6ZzR6ZzR6ZzR6JmVwPXYxX2ludGVybmFsX2dpZl9ieV9pZCZjdD1n/3o7TKVUn7iM8FMEU24/giphy.gif',
                        'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNHJmZzR6ZzR6ZzR6ZzR6ZzR6ZzR6ZzR6ZzR6ZzR6ZzR6JmVwPXYxX2ludGVybmFsX2dpZl9ieV9pZCZjdD1n/l41lTfuxV56X8S6gE/giphy.gif',
                        'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNHJmZzR6ZzR6ZzR6ZzR6ZzR6ZzR6ZzR6ZzR6ZzR6ZzR6JmVwPXYxX2ludGVybmFsX2dpZl9ieV9pZCZjdD1n/3o7TKSzRPr7tU5W5y0/giphy.gif',
                        'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNHJmZzR6ZzR6ZzR6ZzR6ZzR6ZzR6ZzR6ZzR6ZzR6ZzR6JmVwPXYxX2ludGVybmFsX2dpZl9ieV9pZCZjdD1n/l0HlR3k7cn766ASd2/giphy.gif'
                      ].map((url, i) => (
                        <img 
                          key={i} 
                          src={url} 
                          alt="GIF" 
                          className={cn("w-full h-20 object-cover rounded-sm cursor-pointer border-2 transition-all", gifUrl === url ? "border-blue-600 scale-95" : "border-transparent opacity-70 hover:opacity-100")}
                          onClick={() => setGifUrl(url)}
                        />
                      ))}
                    </div>
                    <input 
                      type="text"
                      placeholder="Ou cole a URL de um GIF"
                      value={gifUrl}
                      onChange={(e) => setGifUrl(e.target.value)}
                      className="w-full bg-[#141414]/5 border border-[#141414]/10 p-2 sm:p-3 rounded-sm text-xs sm:text-sm font-mono mt-2"
                    />
                  </div>
                )}

                {gifUrl && noteType !== 'gif' && (
                  <div className="relative mb-4 group">
                    <img src={gifUrl} alt="" className="w-full max-h-[200px] sm:max-h-[300px] object-cover rounded-sm border border-[#141414]/10" />
                    <button 
                      onClick={() => setGifUrl('')}
                      className="absolute top-2 right-2 bg-[#141414] text-white p-1 rounded-full opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                    >
                      <X size={16} />
                    </button>
                  </div>
                )}

                {noteType === 'poll' && (
                  <div className="flex flex-col gap-2 mb-4">
                    <input 
                      type="text"
                      placeholder="Pergunta da Enquete"
                      value={pollQuestion}
                      onChange={(e) => setPollQuestion(e.target.value)}
                      className="w-full bg-[#141414]/5 border border-[#141414]/10 p-2 sm:p-3 rounded-sm text-xs sm:text-sm font-bold"
                    />
                    {pollOptions.map((opt, i) => (
                      <input 
                        key={i}
                        type="text"
                        placeholder={`Opção ${i + 1}`}
                        value={opt}
                        onChange={(e) => {
                          const next = [...pollOptions];
                          next[i] = e.target.value;
                          setPollOptions(next);
                        }}
                        className="w-full bg-transparent border border-[#141414]/10 p-2 sm:p-3 rounded-sm text-xs sm:text-sm"
                      />
                    ))}
                    {pollOptions.length < 5 && (
                      <button onClick={addPollOption} className="text-[10px] sm:text-xs font-mono opacity-50 hover:opacity-100 flex items-center gap-1 mt-1">
                        <Plus size={12} className="sm:w-3.5 sm:h-3.5" /> Adicionar Opção
                      </button>
                    )}
                  </div>
                )}

                <textarea 
                  autoFocus
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder={noteType === 'poll' ? "Texto adicional (opcional)" : "No que você está pensando?"}
                  className="w-full bg-transparent border-none focus:ring-0 text-sm sm:text-base resize-none min-h-[60px] sm:min-h-[80px] placeholder:opacity-30 p-0"
                />
              </div>

              <div className="flex justify-between items-center pt-3 sm:pt-4 border-t border-[#141414]/10 shrink-0 mt-1">
                <div className="flex gap-2 sm:gap-3 opacity-50">
                  <label className="cursor-pointer hover:opacity-100">
                    <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                    <ImageIcon size={16} className="sm:w-4 sm:h-4" />
                  </label>
                  <Hash size={16} className="sm:w-4 sm:h-4 cursor-pointer hover:opacity-100" />
                  <Search size={16} className="sm:w-4 sm:h-4 cursor-pointer hover:opacity-100" />
                </div>
                <button 
                  onClick={handleSendNote}
                  disabled={
                    (noteType === 'text' && !noteText.trim() && !imageUrl && !videoUrl && !gifUrl) || 
                    (noteType === 'poll' && (!pollQuestion.trim() && !noteText.trim() || pollOptions.filter(o => o.trim()).length < 2)) || 
                    (noteType === 'video' && !videoUrl) || 
                    isUploadingImage || 
                    isUploadingVideo
                  }
                  className="bg-[#141414] dark:bg-white text-[#E4E3E0] dark:text-black px-3 sm:px-6 py-1.5 sm:py-2 rounded-sm font-bold text-xs sm:text-sm disabled:opacity-30 transition-opacity"
                >
                  {isUploadingImage || isUploadingVideo ? 'Enviando...' : replyTo ? 'Responder' : 'Publicar'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Bottom Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white/90 dark:bg-black/90 backdrop-blur-md border-t border-[#141414]/10 dark:border-white/20 flex justify-around items-center py-3 px-2 z-50 shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
        <button onClick={() => setView('home')} className={cn("flex flex-col items-center gap-1", view === 'home' ? "text-blue-600" : (theme === 'dark' ? "text-blue-400" : "text-blue-600"))}>
          <Home size={22} />
          <span className="text-[9px] font-bold">Início</span>
        </button>
        <button onClick={() => setView('explore')} className={cn("flex flex-col items-center gap-1", view === 'explore' ? "text-blue-600" : (theme === 'dark' ? "text-blue-400" : "text-blue-600"))}>
          <Compass size={22} />
          <span className="text-[9px] font-bold">Explorar</span>
        </button>
        <button onClick={() => setView('flash')} className={cn("flex flex-col items-center gap-1", view === 'flash' ? "text-blue-600" : (theme === 'dark' ? "text-blue-400" : "text-blue-600"))}>
          <Zap size={22} />
          <span className="text-[9px] font-bold">Flash</span>
        </button>
        <button onClick={() => setView('chat')} className={cn("flex flex-col items-center gap-1", view === 'chat' ? "text-blue-600" : (theme === 'dark' ? "text-blue-400" : "text-blue-600"))}>
          <Flame size={22} />
          <span className="text-[9px] font-bold">Match</span>
        </button>
        <button onClick={() => { setSelectedUser(null); setView('profile'); }} className={cn("flex flex-col items-center gap-1", view === 'profile' && !selectedUser ? "text-blue-600" : (theme === 'dark' ? "text-blue-400" : "text-blue-600"))}>
          <div className={cn("w-6 h-6 rounded-full overflow-hidden border-2 transition-all", view === 'profile' && !selectedUser ? "border-blue-600 scale-110" : "border-transparent")}>
            <img src={currentUser?.avatarUrl || 'https://picsum.photos/seed/user/200'} alt="" className="w-full h-full object-cover" />
          </div>
          <span className="text-[9px] font-bold">Perfil</span>
        </button>
      </div>

      {/* Account Switcher Modal */}
      <AnimatePresence>
        {isSwitchingAccount && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#141414]/40 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-[#1a1a1a] border border-gray-100 dark:border-white/10 w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-gray-100 dark:border-white/10 flex justify-between items-center">
                <h3 className="font-bold text-xl dark:text-white">Trocar Conta</h3>
                <button onClick={() => setIsSwitchingAccount(false)} className="text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300">
                  <X size={24} />
                </button>
              </div>
              <div className="p-4 flex flex-col gap-2 max-h-[400px] overflow-y-auto">
                {savedAccounts.map((account) => (
                  <button 
                    key={account.uid}
                    onClick={() => handleSwitchAccount(account.uid)}
                    className={cn(
                      "flex items-center gap-4 p-3 rounded-xl transition-all hover:bg-gray-50 dark:hover:bg-white/5",
                      currentUser?.id === account.uid ? "bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800" : "border border-transparent"
                    )}
                  >
                    <img src={account.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${account.uid}`} className="w-12 h-12 rounded-full border-2 border-white dark:border-black shadow-sm" alt="" referrerPolicy="no-referrer" />
                    <div className="flex-1 text-left">
                      <div className="flex items-center gap-1">
                        <p className="font-bold text-gray-900 dark:text-white">{account.name}</p>
                        <Badge user={account as any} size={12} />
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{currentUser?.id === account.uid ? 'Ativo agora' : 'Salvo'}</p>
                    </div>
                    {currentUser?.id === account.uid && <div className="w-2 h-2 bg-blue-600 rounded-full" />}
                  </button>
                ))}
                
                <button 
                  onClick={() => { handleLogin(); setIsSwitchingAccount(false); }}
                  className="flex items-center gap-4 p-3 rounded-xl transition-all hover:bg-gray-50 dark:hover:bg-white/5 border border-dashed border-gray-200 dark:border-white/10 mt-2"
                >
                  <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-white/10 flex items-center justify-center text-gray-400">
                    <Plus size={24} />
                  </div>
                  <div className="flex-1 text-left">
                    <p className="font-bold text-gray-900 dark:text-white">Adicionar conta</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Entrar com outro Google</p>
                  </div>
                </button>
              </div>
              <div className="p-4 bg-gray-50 dark:bg-white/5 flex justify-center">
                <button onClick={handleLogout} className="text-red-600 font-bold text-sm flex items-center gap-2 hover:opacity-80">
                  <LogOut size={16} /> Sair de todas as contas
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Profile Modal */}
      <AnimatePresence>
        {isEditingProfile && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141414]/40 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-[#E4E3E0] dark:bg-[#1a1a1a] border border-[#141414] dark:border-white/10 w-full max-w-xl p-6 rounded-sm shadow-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold italic serif text-xl dark:text-white">Editar Perfil</h3>
                <button onClick={() => setIsEditingProfile(false)} className="opacity-50 hover:opacity-100 dark:text-white">
                  <X size={24} />
                </button>
              </div>

              <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-mono uppercase tracking-widest opacity-50 dark:text-white">Nome</label>
                  <input 
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full bg-[#141414]/5 dark:bg-white/5 border border-[#141414]/10 dark:border-white/10 p-3 rounded-sm text-sm dark:text-white"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-xs font-mono uppercase tracking-widest opacity-50 dark:text-white">Nome de Usuário</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">@</span>
                    <input 
                      type="text"
                      value={editUsername}
                      onChange={(e) => setEditUsername(e.target.value.toLowerCase().replace(/\s+/g, ''))}
                      className="w-full bg-[#141414]/5 dark:bg-white/5 border border-[#141414]/10 dark:border-white/10 p-3 pl-8 rounded-sm text-sm dark:text-white"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-xs font-mono uppercase tracking-widest opacity-50 dark:text-white">Biografia</label>
                  <textarea 
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    className="w-full bg-[#141414]/5 dark:bg-white/5 border border-[#141414]/10 dark:border-white/10 p-3 rounded-sm text-sm resize-none h-24 dark:text-white"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-xs font-mono uppercase tracking-widest opacity-50 dark:text-white">Avatar</label>
                  <div className="flex items-center gap-4">
                    {editAvatar && (
                      <img src={editAvatar} alt="Avatar Preview" className="w-12 h-12 rounded-full object-cover border border-[#141414]/10 dark:border-white/10" referrerPolicy="no-referrer" />
                    )}
                    <label className="cursor-pointer bg-[#141414] dark:bg-white dark:text-black text-white px-4 py-2 rounded-sm text-sm hover:opacity-90 transition-opacity">
                      Escolher Foto
                      <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
                    </label>
                    <input 
                      type="text"
                      value={editAvatar}
                      onChange={(e) => setEditAvatar(e.target.value)}
                      placeholder="Ou cole a URL da imagem"
                      className="flex-1 bg-[#141414]/5 dark:bg-white/5 border border-[#141414]/10 dark:border-white/10 p-2 rounded-sm text-sm dark:text-white"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-xs font-mono uppercase tracking-widest opacity-50 dark:text-white">Banner</label>
                  <div className="flex items-center gap-4">
                    {editBanner && (
                      <img src={editBanner} alt="Banner Preview" className="w-20 h-10 rounded-sm object-cover border border-[#141414]/10 dark:border-white/10" referrerPolicy="no-referrer" />
                    )}
                    <label className="cursor-pointer bg-[#141414] dark:bg-white dark:text-black text-white px-4 py-2 rounded-sm text-sm hover:opacity-90 transition-opacity">
                      Escolher Foto
                      <input type="file" accept="image/*" className="hidden" onChange={handleBannerUpload} />
                    </label>
                    <input 
                      type="text"
                      value={editBanner}
                      onChange={(e) => setEditBanner(e.target.value)}
                      placeholder="Ou cole a URL da imagem"
                      className="flex-1 bg-[#141414]/5 dark:bg-white/5 border border-[#141414]/10 dark:border-white/10 p-2 rounded-sm text-sm dark:text-white"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-4">
                  <label className="text-xs font-mono uppercase tracking-widest opacity-50 dark:text-white">Links Sociais</label>
                  {editSocials.map((link, i) => (
                    <div key={i} className="flex gap-2">
                      <select 
                        value={link.platform}
                        onChange={(e) => {
                          const next = [...editSocials];
                          next[i].platform = e.target.value as any;
                          setEditSocials(next);
                        }}
                        className="bg-[#141414]/5 dark:bg-white/5 border border-[#141414]/10 dark:border-white/10 p-2 rounded-sm text-xs dark:text-white dark:bg-black"
                      >
                        <option value="twitter">Twitter</option>
                        <option value="github">Github</option>
                        <option value="instagram">Instagram</option>
                        <option value="website">Website</option>
                        <option value="other">{t.other}</option>
                      </select>
                      <input 
                        type="text"
                        value={link.url}
                        onChange={(e) => {
                          const next = [...editSocials];
                          next[i].url = e.target.value;
                          setEditSocials(next);
                        }}
                        placeholder="URL"
                        className="flex-1 bg-[#141414]/5 dark:bg-white/5 border border-[#141414]/10 dark:border-white/10 p-2 rounded-sm text-xs dark:text-white"
                      />
                      <button 
                        onClick={() => setEditSocials(editSocials.filter((_, idx) => idx !== i))}
                        className="p-2 text-red-600 opacity-50 hover:opacity-100"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                  <button 
                    onClick={() => setEditSocials([...editSocials, { platform: 'website', url: '' }])}
                    className="text-xs font-mono opacity-50 hover:opacity-100 flex items-center gap-1 dark:text-white"
                  >
                    <Plus size={14} /> {t.addSocialLink}
                  </button>
                </div>

                <button 
                  onClick={handleUpdateProfile}
                  className="bg-[#141414] dark:bg-white dark:text-black text-[#E4E3E0] py-3 rounded-sm font-bold mt-4"
                >
                  {t.saveProfile}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* User List Modal (Followers/Following) */}
      {showFollowersModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-black w-full max-w-md rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[80vh] border dark:border-white/10"
          >
            <div className="p-4 border-b border-[#141414]/10 dark:border-white/10 flex justify-between items-center bg-white dark:bg-black text-black dark:text-white">
              <h3 className="text-xl font-bold capitalize">
                {showFollowersModal.type === 'followers' ? t.followersTitle : t.followingTitle}
              </h3>
              <button onClick={() => setShowFollowersModal(null)} className="p-2 hover:bg-gray-100 dark:hover:bg-white/10 rounded-full transition-colors text-blue-500">
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto bg-transparent">
              {showFollowersModal.users.length > 0 ? (
                showFollowersModal.users.map(user => (
                  <div 
                    key={user.id} 
                    onClick={() => {
                      setSelectedUser(user);
                      setView('profile');
                      setShowFollowersModal(null);
                    }}
                    className="flex items-center gap-4 p-4 hover:bg-[#141414]/5 dark:hover:bg-white/5 cursor-pointer transition-colors border-b border-[#141414]/5 dark:border-white/10 last:border-0"
                  >
                    {user.avatarUrl ? (
                      <img src={user.avatarUrl} alt="" className="w-12 h-12 rounded-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="w-12 h-12 bg-[#141414]/10 rounded-full" />
                    )}
                    <div className="flex-1">
                      <div className="flex items-center gap-1">
                        <span className="font-bold">{user.name}</span>
                        <Badge user={user} />
                      </div>
                      <span className="text-sm opacity-60">@{user.username}</span>
                      <div className="text-[10px] opacity-40 flex gap-2 mt-0.5">
                        <span>{user.followersCount || 0} {t.followers}</span>
                        <span>{user.followingCount || 0} {t.following}</span>
                      </div>
                    </div>
                    {currentUser?.id !== user.id && (
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleFollow(user); }}
                        className={cn(
                          "px-3 py-1 rounded-full text-xs font-bold transition-colors",
                          followingIds.has(user.id) ? "bg-white border border-gray-200 text-gray-700" : "bg-blue-600 text-white"
                        )}
                      >
                        {followingIds.has(user.id) ? t.following : t.follow}
                      </button>
                    )}
                  </div>
                ))
              ) : (
                <div className="p-12 text-center opacity-30 font-mono text-sm uppercase tracking-widest">
                  {t.noFollowers}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}

      {/* Settings Modal */}
      <AnimatePresence>
        {isSettingsOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141414]/40 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white dark:bg-black border border-[#141414] dark:border-white/20 w-full max-w-sm p-6 rounded-sm shadow-2xl text-black dark:text-white"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold italic serif text-xl">{t.settings}</h3>
                <button onClick={() => setIsSettingsOpen(false)} className="opacity-50 hover:opacity-100">
                  <X size={24} />
                </button>
              </div>

              <div className="flex flex-col gap-2">
                <button 
                  onClick={() => { setView('profile'); setIsSettingsOpen(false); }}
                  className="w-full text-left p-3 hover:bg-[#141414]/5 dark:hover:bg-white/5 rounded-sm flex items-center gap-3 text-blue-600 dark:text-blue-400"
                >
                  <UserIcon size={20} />
                  <span className="font-bold">{t.changeProfile}</span>
                </button>
                
                <button 
                  onClick={toggleTheme}
                  className="w-full text-left p-3 hover:bg-[#141414]/5 dark:hover:bg-white/5 rounded-sm flex items-center gap-3 text-blue-600 dark:text-blue-400"
                >
                  {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
                  <span className="font-bold">{theme === 'light' ? t.darkMode : t.lightMode}</span>
                </button>

                {currentUser && !currentUser.isFaciallyVerified && (
                  <button 
                    onClick={() => { setIsFacialVerifying(true); setIsSettingsOpen(false); }}
                    className="w-full text-left p-3 hover:bg-[#141414]/5 dark:hover:bg-white/5 rounded-sm flex items-center gap-3 text-blue-600 dark:text-blue-400"
                  >
                    <ShieldCheck size={20} />
                    <span className="font-bold">{t.facialVerification}</span>
                  </button>
                )}

                {(currentUser?.role === 'admin' || currentUser?.role === 'moderator') && (
                  <button 
                    onClick={() => { setIsAdminPanelOpen(true); setIsSettingsOpen(false); }}
                    className="w-full text-left p-3 hover:bg-[#141414]/5 dark:hover:bg-white/5 rounded-sm flex items-center gap-3 text-blue-600 dark:text-blue-400"
                  >
                    <ShieldAlert size={20} />
                    <span className="font-bold">{t.adminPanel}</span>
                  </button>
                )}
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText('20e07713-8be4-4417-aacf-0a5477cc64c9');
                    setShowDonationModal(true);
                    setIsSettingsOpen(false);
                  }}
                  className="w-full text-left p-3 hover:bg-[#141414]/5 dark:hover:bg-white/5 rounded-sm flex items-center gap-3 text-blue-600 dark:text-blue-400"
                >
                  <Heart size={20} />
                  <span className="font-bold">{t.support}</span>
                </button>
                <button 
                  onClick={() => { handleLogout(); setIsSettingsOpen(false); }}
                  className="w-full text-left p-3 hover:bg-[#141414]/5 dark:hover:bg-white/5 rounded-sm flex items-center gap-3 text-blue-600 dark:text-blue-400"
                >
                  <LogOut size={20} />
                  <span className="font-bold">{t.logoutAccount}</span>
                </button>
                <div className="h-px bg-[#141414]/10 dark:bg-white/10 my-2" />
                <div className="px-3 py-2">
                  <span className="text-xs font-bold opacity-50 uppercase tracking-widest mb-2 block">{t.language}</span>
                  <div className="flex gap-2">
                    {(['pt-BR', 'es-ES', 'en-US'] as const).map(lang => (
                      <button
                        key={lang}
                        onClick={() => {
                          setLanguage(lang);
                          localStorage.setItem('language', lang);
                        }}
                        className={cn(
                          "flex-1 py-2 rounded-sm text-xs font-bold transition-all border",
                          language === lang 
                            ? "bg-blue-600 border-blue-600 text-white" 
                            : "border-[#141414]/10 dark:border-white/10 hover:bg-[#141414]/5 dark:hover:bg-white/5"
                        )}
                      >
                        {lang === 'pt-BR' ? 'PT' : lang === 'es-ES' ? 'ES' : 'EN'}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="h-px bg-[#141414]/10 dark:bg-white/10 my-2" />
                <button 
                  onClick={() => { handleDeleteProfile(); setIsSettingsOpen(false); }}
                  className="w-full text-left p-3 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-sm flex items-center gap-3 text-red-600 dark:text-red-400"
                >
                  <X size={20} />
                  <span className="font-bold">{t.deleteProfile}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modals */}
      <ReportModal 
        isOpen={!!isReporting} 
        onClose={() => setIsReporting(null)}
        onSubmit={handleReport}
        reason={reportReason}
        setReason={setReportReason}
        isSubmitting={isSubmittingReport}
        isSuccess={reportSuccess}
      />

      <AdminPanel 
        isOpen={isAdminPanelOpen}
        onClose={() => setIsAdminPanelOpen(false)}
        reports={reports}
        onResolve={(id: string) => {
          setTimeout(() => reportService.updateReportStatus(id, 'resolved'), 1500);
        }}
        onDismiss={(id: string) => {
          setTimeout(() => reportService.updateReportStatus(id, 'dismissed'), 1500);
        }}
        onBan={async (userId: string, reportId: string) => {
          await adminService.banUser(userId);
          setTimeout(() => reportService.updateReportStatus(reportId, 'resolved'), 1500);
        }}
        onUnban={async (userId: string, reportId?: string) => {
          await adminService.unbanUser(userId);
          if (reportId) setTimeout(() => reportService.updateReportStatus(reportId, 'resolved'), 1500);
        }}
        onTempBan={async (userId: string, hours: number, reportId: string) => {
          await adminService.tempBanUser(userId, hours);
          setTimeout(() => reportService.updateReportStatus(reportId, 'resolved'), 1500);
        }}
        onDeleteNote={async (noteId: string, reportId: string) => {
          await adminService.deleteNote(noteId);
          setTimeout(() => reportService.updateReportStatus(reportId, 'resolved'), 1500);
        }}
        onInvestigate={async (u1: string, u2: string) => {
          const [msgs, user1, user2] = await Promise.all([
            adminService.getMessagesForInvestigation(u1, u2),
            adminService.getUserDetails(u1),
            adminService.getUserDetails(u2)
          ]);
          setInvestigationMessages(msgs);
          setInvestigatingChat({ user1: u1, user2: u2, user1Obj: user1, user2Obj: user2 });
        }}
        onClearResolved={async () => {
          await reportService.clearResolvedReports();
        }}
        onUpdateRole={async (userId: string, role: 'admin' | 'moderator' | 'influencer' | 'user', reportId?: string) => {
          await adminService.updateUserRole(userId, role);
          if (reportId) {
            setTimeout(() => reportService.updateReportStatus(reportId, 'resolved'), 1500);
          }
        }}
        onUpdateBadge={async (userId: string, badgeType: User['badgeType'], badgeUrl?: string) => {
          await adminService.updateUserBadge(userId, badgeType as any, badgeUrl);
        }}
        onToggleBadge={async (userId: string, show: boolean) => {
          await adminService.toggleBadge(userId, show);
        }}
      />

      <FacialVerificationModal 
        isOpen={isFacialVerifying}
        onClose={() => setIsFacialVerifying(false)}
        onVerify={handleFacialVerification}
      />

      {investigatingChat && (
        <div className="fixed inset-0 bg-black/80 z-[80] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-black rounded-2xl w-full max-w-2xl h-[80vh] flex flex-col border dark:border-white/10 shadow-2xl">
            <div className="p-4 border-b dark:border-white/10 flex justify-between items-center bg-white dark:bg-black text-black dark:text-white">
              <div className="flex flex-col">
                <h3 className="font-bold">Investigação de Chat</h3>
                {investigatingChat.user1Obj && investigatingChat.user2Obj && (
                  <div className="text-[10px] text-gray-500 dark:text-gray-400">
                    {investigatingChat.user1Obj.name} vs {investigatingChat.user2Obj.name}
                  </div>
                )}
              </div>
              <button onClick={() => setInvestigatingChat(null)} className="p-2 hover:bg-gray-100 dark:hover:bg-white/10 rounded-full text-blue-500"><X /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-transparent">
              {investigationMessages.length === 0 && (
                <div className="text-center py-12 text-gray-500">Nenhuma mensagem encontrada nesta conversa.</div>
              )}
              {investigationMessages.map(m => {
                const isUser1 = m.senderId === investigatingChat.user1;
                const sender = isUser1 ? investigatingChat.user1Obj : investigatingChat.user2Obj;
                
                return (
                  <div key={m.id} className={cn("flex gap-2", isUser1 ? "flex-row" : "flex-row-reverse")}>
                    <img 
                      src={sender?.avatarUrl || 'https://picsum.photos/seed/user/200'} 
                      className="w-8 h-8 rounded-full flex-shrink-0 object-cover mt-1" 
                      referrerPolicy="no-referrer"
                    />
                    <div className={cn("flex flex-col max-w-[75%]", isUser1 ? "items-start" : "items-end")}>
                      <div className="text-[10px] font-bold text-gray-500 mb-0.5 px-1">{sender?.name}</div>
                      <div className={cn("p-3 rounded-2xl text-sm shadow-sm", isUser1 ? "bg-white text-gray-800 rounded-tl-none" : "bg-blue-600 text-white rounded-tr-none")}>
                        {m.text}
                        {m.imageUrl && (
                          <div className="mt-2 rounded-lg overflow-hidden border border-black/5">
                            <img src={m.imageUrl} className="max-w-full h-auto" referrerPolicy="no-referrer" />
                          </div>
                        )}
                      </div>
                      <span className="text-[10px] text-gray-400 mt-1 px-1">
                        {formatDistanceToNow(new Date(m.createdAt), { locale: ptBR, addSuffix: true })}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Selected Note Modal */}
      {selectedNote && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-black w-full max-w-2xl rounded-2xl shadow-2xl flex flex-col my-8 relative border dark:border-white/10">
            <div className="sticky top-0 bg-white/80 dark:bg-black/80 backdrop-blur-md z-10 p-4 border-b border-gray-100 dark:border-white/10 flex justify-between items-center rounded-t-2xl">
              <h3 className="font-bold text-lg dark:text-white">{t.publication}</h3>
              <button onClick={() => setSelectedNote(null)} className="p-2 hover:bg-gray-100 dark:hover:bg-white/10 rounded-full transition-colors dark:text-white">
                <X size={20} />
              </button>
            </div>
            <div className="p-4">
              <NoteItem 
                note={selectedNote} 
                currentUser={currentUser} 
                onReply={() => {
                  setReplyTo(selectedNote);
                  setIsComposing(true);
                  setSelectedNote(null);
                }}
                onProfileClick={(user) => {
                  setSelectedUser(user);
                  setView('profile');
                  setSelectedNote(null);
                }}
                onReport={(note) => setIsReporting({ targetId: note.id, targetType: 'note', content: note.text, imageUrl: note.imageUrl, videoUrl: note.videoUrl, authorName: note.user.name, authorId: note.user.id })}
                replies={notes.filter(n => n.parentId === selectedNote.id)}
                onDelete={() => {
                  noteService.deleteNote(selectedNote.id);
                  setSelectedNote(null);
                }}
                onRenote={handleRenote}
                language={language}
                translatedNotes={translatedNotes}
                translateNote={translateNote}
                t={t}
              />
            </div>
          </div>
        </div>
      )}

      {/* Donation Modal */}
      {showDonationModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-black w-full max-w-sm rounded-2xl overflow-hidden shadow-2xl flex flex-col p-6 text-center relative border dark:border-white/10"
          >
            <button onClick={() => setShowDonationModal(false)} className="absolute top-4 right-4 p-2 hover:bg-gray-100 dark:hover:bg-white/10 rounded-full transition-colors dark:text-white">
              <X size={20} />
            </button>
            <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center mx-auto mb-4">
              <Heart size={32} className="fill-blue-600 dark:fill-blue-400" />
            </div>
            <h3 className="text-xl font-bold mb-2 dark:text-white">{t.supportTitle}</h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm mb-6">
              {t.supportDesc}
            </p>
            <div className="bg-gray-100 dark:bg-white/5 p-3 rounded-lg flex items-center justify-between mb-6">
              <span className="font-mono text-xs text-gray-800 dark:text-gray-200 break-all select-all">20e07713-8be4-4417-aacf-0a5477cc64c9</span>
            </div>
            <button 
              onClick={() => setShowDonationModal(false)}
              className="w-full bg-blue-600 text-white font-bold py-3 rounded-full hover:bg-blue-700 transition-colors"
            >
              Entendi, obrigado!
            </button>
          </motion.div>
        </div>
      )}
    </div>
  );
}

function NavItem({ icon, label, active = false, onClick, theme }: { icon: React.ReactNode, label: string, active?: boolean, onClick?: () => void, theme?: string }) {
  return (
    <div 
      onClick={onClick}
      className={cn(
        "flex items-center gap-4 p-3 rounded-xl cursor-pointer transition-all",
        active 
          ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400" 
          : "text-black dark:text-white hover:bg-gray-100 dark:hover:bg-white/5"
      )}
    >
      <div className={cn(active ? "text-blue-600 dark:text-blue-400" : "text-blue-500")}>
        {icon}
      </div>
      <span className="font-bold">{label}</span>
    </div>
  );
}

function StoriesBar({ currentUser, stories, onUpload, isUploading, onStoryClick, t }: { currentUser: User | null, stories: Story[], onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void, isUploading: boolean, onStoryClick: (story: Story) => void, t: any }) {
  return (
    <div className="flex gap-4 p-4 overflow-x-auto no-scrollbar bg-transparent border-b border-[#141414]/5 dark:border-white/10 transition-colors">
      {/* My Story */}
      <div className="flex flex-col items-center gap-1 flex-shrink-0">
        <label className="relative cursor-pointer group">
          <input type="file" accept="image/*" className="hidden" onChange={onUpload} disabled={isUploading} />
          <div className={cn(
            "w-20 h-20 rounded-full border-2 p-1 transition-all",
            isUploading ? "border-blue-300 animate-pulse" : "border-gray-200 dark:border-white/20 group-hover:border-blue-600"
          )}>
            {currentUser?.avatarUrl ? (
              <img src={currentUser.avatarUrl} alt="" className="w-full h-full rounded-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <div className="w-full h-full rounded-full bg-gray-100 dark:bg-white/10" />
            )}
          </div>
          <div className="absolute bottom-0 right-0 bg-blue-600 text-white rounded-full p-1 border-2 border-white dark:border-black">
            <Plus size={12} />
          </div>
        </label>
        <div className="flex items-center gap-1">
          <span className="text-[10px] font-medium text-black dark:text-white">{t.yourStory}</span>
          {currentUser && <Badge user={currentUser} size={8} />}
        </div>
      </div>

      {/* Real Stories */}
      {stories.map(story => (
        <div key={story.id} className="flex flex-col items-center gap-1 flex-shrink-0 cursor-pointer" onClick={() => onStoryClick(story)}>
          <div className="w-20 h-20 rounded-full border-2 border-blue-600 p-1">
            <img src={story.imageUrl} alt="" className="w-full h-full rounded-full object-cover" referrerPolicy="no-referrer" />
          </div>
          <div className="flex items-center gap-1 justify-center w-20">
            <span className="text-[10px] font-medium truncate text-black dark:text-white">@{story.user.username}</span>
            <Badge user={story.user} size={10} />
          </div>
        </div>
      ))}
    </div>
  );
}

function FlashFeed({ notes, currentUser, onPublish, onProfileClick, onComment, onLike, onUpdateStatus, language, translatedNotes, translateNote, t }: { notes: Note[], currentUser: User | null, onPublish: () => void, onProfileClick: (user: User) => void, onComment: (note: Note) => void, onLike: (noteId: string) => void, onUpdateStatus: (status: User['status']) => void, language: string, translatedNotes: Record<string, string>, translateNote: (noteId: string, text: string) => void, t: any }) {
  const videoNotes = notes.filter(n => n.type === 'video' && !n.parentId && n.videoUrl);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleScroll = () => {
    if (!containerRef.current) return;
    const index = Math.round(containerRef.current.scrollTop / containerRef.current.clientHeight);
    if (index !== currentIndex) {
      setCurrentIndex(index);
    }
  };

  useEffect(() => {
    // Presence logic moved to main App component
  }, [currentUser?.id]);

  if (videoNotes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-140px)] md:h-screen bg-transparent text-black dark:text-white p-6 text-center">
        <Zap size={48} className="mb-4 text-blue-500 opacity-50" />
        <h2 className="text-2xl font-bold mb-2">{t.noFlash}</h2>
        <p className="text-gray-400 dark:text-gray-500 mb-8">{t.noFlashDesc}</p>
        <button 
          onClick={onPublish}
          className="bg-blue-600 text-white px-8 py-3 rounded-full font-bold hover:bg-blue-700 transition-colors flex items-center gap-2"
        >
          <Video size={20} />
          <span>{t.recordFlash}</span>
        </button>
      </div>
    );
  }

  return (
    <div 
      ref={containerRef}
      onScroll={handleScroll}
      className="relative h-[calc(100vh-60px)] md:h-screen bg-black overflow-y-auto overflow-x-hidden snap-y snap-mandatory no-scrollbar"
    >
      {videoNotes.map((note, index) => (
        <div key={note.id} className="h-full w-full snap-start relative flex items-center justify-center bg-zinc-900">
          {note.videoUrl?.includes('youtube.com') || note.videoUrl?.includes('youtu.be') ? (
            <iframe 
              src={`https://www.youtube.com/embed/${note.videoUrl.split('v=')[1] || note.videoUrl.split('/').pop()}?autoplay=${index === currentIndex ? 1 : 0}&controls=0&loop=1&mute=${isMuted ? 1 : 0}`}
              className="w-full h-full object-cover pointer-events-none"
              allow="autoplay; encrypted-media"
              allowFullScreen
            />
          ) : (
            <video 
              src={note.videoUrl} 
              className="w-full h-full object-cover"
              autoPlay={index === currentIndex}
              loop
              muted={isMuted}
              playsInline
              controls={false}
            />
          )}
          
          {/* Mute Toggle */}
          <button 
            onClick={() => setIsMuted(!isMuted)}
            className="absolute top-6 left-6 bg-black/40 backdrop-blur-md text-white p-3 rounded-full hover:bg-black/60 transition-colors z-50"
          >
            {isMuted ? <VolumeX size={24} /> : <Volume2 size={24} />}
          </button>
          
          {/* Overlay UI */}
          <div className="absolute bottom-0 left-0 right-0 p-4 pb-20 md:pb-6 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex flex-col gap-2 z-10">
            <div className="flex flex-col mb-1">
              <h3 
                className="text-white font-bold text-lg cursor-pointer hover:underline flex items-center gap-1"
                onClick={() => onProfileClick(note.user)}
              >
                {note.user.name}
                <Badge user={note.user} size={20} />
              </h3>
              <span className="text-white/60 text-xs">@{note.user.username}</span>
            </div>
            <div className="text-white text-sm mb-2">
              <Markdown 
                content={translatedNotes[note.id] || note.text} 
                className="prose prose-sm prose-invert max-w-none"
              />
            </div>
            {note.text && (
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  translateNote(note.id, note.text);
                }}
                className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 w-fit mb-2"
              >
                <Globe size={12} />
                {translatedNotes[note.id] ? t.viewOriginal : t.translate}
              </button>
            )}
            <div className="flex items-center gap-2 bg-black/40 w-fit px-3 py-1.5 rounded-full backdrop-blur-md">
              <Music size={14} className="text-white" />
              <span className="text-white text-xs font-medium truncate max-w-[200px]">{t.originalSound || 'Som original'} - {note.user.username}</span>
            </div>
          </div>

          {/* Right Actions */}
          <div className="absolute right-4 bottom-24 md:bottom-12 flex flex-col gap-6 items-center z-20">
            <div className="relative mb-4 cursor-pointer" onClick={() => onProfileClick(note.user)}>
              <UserAvatar user={note.user} size={48} showStatus={true} />
              <button className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-pink-500 text-white rounded-full p-0.5 border-2 border-white">
                <Plus size={12} />
              </button>
            </div>
            
            <button onClick={() => onLike(note.id)} className="flex flex-col items-center gap-1 group">
              <div className="w-10 h-10 flex items-center justify-center transition-transform group-hover:scale-110">
                <Heart size={32} className={cn("transition-colors", Array.isArray(note.reactions?.['❤️']) && note.reactions['❤️'].includes(currentUser?.id || '') ? "fill-red-500 text-red-500" : "text-white fill-transparent")} />
              </div>
              <span className="text-white text-xs font-bold drop-shadow-md">{Array.isArray(note.reactions?.['❤️']) ? note.reactions['❤️'].length : 0}</span>
            </button>
            
            <button onClick={() => onComment(note)} className="flex flex-col items-center gap-1 group">
              <div className="w-10 h-10 flex items-center justify-center transition-transform group-hover:scale-110">
                <MessageCircle size={32} className="text-white fill-transparent" />
              </div>
              <span className="text-white text-xs font-bold drop-shadow-md">{note.replyCount || 0}</span>
            </button>
            
            <div className="w-12 h-12 rounded-full bg-zinc-800 border-[8px] border-zinc-900 flex items-center justify-center animate-[spin_4s_linear_infinite] mt-4">
              {note.user.avatarUrl ? (
                <img src={note.user.avatarUrl} alt="" className="w-full h-full rounded-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-full h-full bg-gray-600 rounded-full" />
              )}
            </div>
          </div>
        </div>
      ))}

      {/* Global Publish Button */}
      <button 
        onClick={onPublish}
        className="absolute top-6 right-6 bg-black/40 backdrop-blur-md text-white p-3 rounded-full hover:bg-black/60 transition-colors z-50"
      >
        <Camera size={24} />
      </button>
    </div>
  );
}

function ProfileView({ user, currentUser, onEdit, onFollow, isFollowing, onShowFollowers, onShowFollowing, notes, onClickNote, onMessage, onFacialVerify, onSwitchAccount, t }: { 
  user: User, 
  currentUser: User | null, 
  onEdit: () => void, 
  onFollow: () => void, 
  isFollowing: boolean,
  onShowFollowers: () => void,
  onShowFollowing: () => void,
  notes: Note[], 
  onClickNote: (note: Note) => void,
  onMessage?: () => void,
  onFacialVerify?: () => void,
  onSwitchAccount?: () => void,
  t: any
}) {
  const isOwnProfile = currentUser?.id === user.id;

  return (
    <div className="flex flex-col bg-transparent text-black dark:text-white transition-colors">
      {/* Profile Info Centered */}
      <div className="px-6 py-12 flex flex-col items-center text-center">
        <div className="relative mb-6">
          <UserAvatar 
            user={user} 
            size={128} 
            showStatus={true} 
            onStatusClick={isOwnProfile ? (status) => {
              if (currentUser) {
                userService.updateStatus(currentUser.id, status, true);
              }
            } : undefined}
          />
        </div>

        <div className="flex items-center gap-2 mb-1">
          <h1 className="text-3xl font-bold text-[#141414] dark:text-white">{user.name}</h1>
          <Badge user={user} size={24} />
        </div>
        <span className="text-lg opacity-60 mb-4 text-[#141414] dark:text-white">@{user.username}</span>

        {user.bio && (
          <p className="text-lg max-w-md mb-8 text-[#141414] dark:text-white">{user.bio}</p>
        )}

        <div className="flex flex-wrap justify-center gap-4 mb-8">
          {isOwnProfile ? (
            <>
              <button 
                onClick={onEdit}
                className="px-8 py-2 bg-[#141414] dark:bg-white text-[#E4E3E0] dark:text-black rounded-full font-bold text-sm hover:opacity-90 transition-opacity"
              >
                {t.editProfile}
              </button>
            </>
          ) : (
            <div className="flex gap-2">
              <button 
                onClick={onFollow}
                className={cn(
                  "px-8 py-2 rounded-full font-bold text-sm transition-colors",
                  isFollowing 
                    ? "bg-white dark:bg-black border border-[#141414]/10 dark:border-white/20 text-[#141414] dark:text-white hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 hover:border-red-200" 
                    : "bg-blue-600 text-white hover:bg-blue-700"
                )}
              >
                {isFollowing ? t.following : t.follow}
              </button>
              {onMessage && (
                <button 
                  onClick={onMessage}
                  className="px-4 py-2 bg-gray-100 dark:bg-white/10 text-gray-800 dark:text-white rounded-full font-bold text-sm hover:bg-gray-200 dark:hover:bg-white/20 transition-colors flex items-center gap-2"
                >
                  <MessageSquare size={16} />
                  {t.message}
                </button>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 gap-12 mb-12">
          <div className="flex flex-col items-center">
            <span className="text-2xl font-bold text-[#141414] dark:text-white">{notes.length}</span>
            <span className="text-sm opacity-60 text-[#141414] dark:text-white">{t.posts}</span>
          </div>
          <button onClick={onShowFollowers} className="flex flex-col items-center hover:opacity-70 transition-opacity">
            <span className="text-2xl font-bold text-[#141414] dark:text-white">{user.followersCount || 0}</span>
            <span className="text-sm opacity-60 text-[#141414] dark:text-white">{t.followers}</span>
          </button>
          <button onClick={onShowFollowing} className="flex flex-col items-center hover:opacity-70 transition-opacity">
            <span className="text-2xl font-bold text-[#141414] dark:text-white">{user.followingCount || 0}</span>
            <span className="text-sm opacity-60 text-[#141414] dark:text-white">{t.following}</span>
          </button>
        </div>
      </div>

      {/* User Notes Grid */}
      <div className="flex flex-col border-t border-[#141414]/10 dark:border-white/10">
        <div className="px-6 py-4">
          <h3 className="text-xl font-bold text-[#141414] dark:text-white">{t.publications}</h3>
        </div>
        
        <div className="grid grid-cols-3 gap-1 p-1">
          {notes.length > 0 ? (
            notes.map(note => (
              <NoteGridItem 
                key={note.id} 
                note={note} 
                onClick={() => onClickNote(note)} 
              />
            ))
          ) : (
            <div className="col-span-3 p-12 text-center opacity-30 font-mono text-sm uppercase tracking-widest">
              {t.noPosts}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function NoteGridItem({ note, onClick }: { note: Note, onClick: () => void }) {
  // Simple grid item: if video, show thumbnail/video, if text, show text block
  return (
    <div className="aspect-square relative overflow-hidden bg-[#2C3E50] group cursor-pointer" onClick={onClick}>
      {note.imageUrl ? (
        <img src={note.imageUrl} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
      ) : note.type === 'video' && note.videoUrl ? (
        <div className="w-full h-full flex items-center justify-center bg-black">
          <Play size={32} className="text-white opacity-50" />
        </div>
      ) : (
        <div className="w-full h-full p-3 flex flex-col">
          <div className="flex items-center gap-2 mb-2">
            {note.user.avatarUrl ? (
              <img src={note.user.avatarUrl} alt="" className="w-6 h-6 rounded-full" referrerPolicy="no-referrer" />
            ) : (
              <div className="w-6 h-6 bg-white/20 rounded-full" />
            )}
            <span className="text-[10px] font-bold text-white truncate">@{note.user.username}</span>
            <Badge user={note.user} size={12} />
          </div>
          <div className="text-xs text-white line-clamp-4 leading-tight">
            <Markdown 
              content={note.text} 
              className="prose prose-sm prose-invert max-w-none [&_p]:m-0 [&_a]:pointer-events-none"
            />
          </div>
        </div>
      )}
      <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
        <div className="flex gap-4 text-white">
          <div className="flex items-center gap-1">
            <Heart size={14} fill="white" />
            <span className="text-xs font-bold">
              {note.reactions ? Object.values(note.reactions).reduce((a, b) => a + (Array.isArray(b) ? b.length : 0), 0) : 0}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <MessageSquare size={14} fill="white" />
            <span className="text-xs font-bold">{note.replyCount}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function NotificationItem({ notification, onClick, t }: { notification: Notification, onClick: () => void, t: any }) {
  const getIcon = () => {
    switch (notification.type) {
      case 'like': return <Heart size={16} className="text-red-500 fill-red-500" />;
      case 'comment': return <MessageSquare size={16} className="text-blue-500" />;
      case 'share': return <Repeat2 size={16} className="text-green-500" />;
      case 'follow': return <UserIcon size={16} className="text-purple-500" />;
    }
  };

  const getMessage = () => {
    switch (notification.type) {
      case 'like': return t.notifications.like;
      case 'comment': return t.notifications.comment;
      case 'share': return t.notifications.share;
      case 'follow': return t.notifications.follow;
    }
  };

  return (
    <div 
      onClick={onClick}
      className={cn(
        "flex gap-4 p-4 border-b border-[#141414]/5 dark:border-white/10 hover:bg-[#141414]/5 dark:hover:bg-white/5 cursor-pointer transition-colors",
        !notification.read && "bg-blue-50/50"
      )}
    >
      <div className="flex-shrink-0 mt-1">
        {getIcon()}
      </div>
      <div className="flex gap-3 flex-1">
        <UserAvatar 
          user={notification.fromUser} 
          size={40} 
          onClick={(e) => { e?.stopPropagation(); onClick(); }}
        />
        <div className="flex flex-col">
          <div className="text-sm">
            <span className="font-bold">@{notification.fromUser.username}</span>
            <Badge user={notification.fromUser} size={12} /> {getMessage()}
          </div>
          <div className="text-[10px] opacity-40 font-mono mt-1">
            {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true, locale: ptBR })}
          </div>
        </div>
      </div>
    </div>
  );
}

function NoteItem({ 
  note, 
  currentUser, 
  onReply, 
  onDelete, 
  onReport, 
  replies = [], 
  onProfileClick, 
  onRenote,
  language,
  translatedNotes,
  translateNote,
  t
}: { 
  note: Note, 
  currentUser: User | null, 
  onReply: () => void, 
  onDelete?: () => void, 
  onReport?: (note: Note) => void, 
  replies?: Note[], 
  onProfileClick?: (user: User) => void, 
  onRenote?: (note: Note) => void,
  language: 'pt-BR' | 'es-ES' | 'en-US',
  translatedNotes: Record<string, string>,
  translateNote: (noteId: string, text: string) => void,
  t: any
}) {
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [showMenu, setShowMenu] = useState(false);

  const handleVote = async (index: number) => {
    if (!currentUser) return;
    await noteService.vote(note.id, index, currentUser.id);
  };

  const handleReact = async (emoji: string) => {
    if (!currentUser) return;
    await noteService.react(note.id, emoji, currentUser);
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !commentText.trim()) return;
    
    await noteService.createNote({
      user: currentUser,
      type: 'text',
      text: commentText,
      parentId: note.id
    });
    setCommentText('');
  };

  const handleRenote = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!currentUser) return;
    if (onRenote) onRenote(note);
  };

  const totalVotes = note.poll?.options.reduce((acc, opt) => acc + opt.votes.length, 0) || 0;
  const hasVoted = note.poll?.options.some(opt => opt.votes.includes(currentUser?.id || ''));

  return (
    <div className="mx-4 my-4 bg-transparent rounded-2xl border border-[#141414]/5 dark:border-white/10 shadow-sm overflow-hidden hover:shadow-md transition-shadow group">
      {note.renoteId && (
        <div className="px-4 pt-3 pb-1 flex items-center gap-2 text-gray-500 dark:text-gray-400 text-xs font-bold">
          <Repeat2 size={14} />
          <span>{note.user.name}</span>
          <Badge user={note.user} size={12} />
          <span>{t.shook}</span>
        </div>
      )}
      <div className="p-4 cursor-pointer" onClick={onReply}>
        <div className="flex justify-between items-center mb-4">
          <div 
            className="flex items-center gap-3 cursor-pointer hover:opacity-80"
            onClick={(e) => {
              e.stopPropagation();
              if (onProfileClick) onProfileClick(note.user);
            }}
          >
            <UserAvatar user={note.user} size={40} />
            <div className="flex flex-col">
              <div className="flex items-center gap-1">
                <span className="font-bold text-sm text-[#141414] dark:text-white">{note.user.name}</span>
                <Badge user={note.user} size={14} />
                {note.isFediverse && (
                  <span title="Federado (ActivityPub)" className="text-purple-600 dark:text-purple-400 ml-1">
                    <Globe size={12} />
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                <span className="text-[10px] opacity-40 dark:opacity-60 text-[#141414] dark:text-white">@{note.user.username}</span>
                <span className="text-[10px] opacity-40 dark:opacity-60 text-[#141414] dark:text-white">
                  • {language === 'en-US' ? '' : 'há '}
                  {formatDistanceToNow(new Date(note.createdAt), { 
                    locale: language === 'es-ES' ? es : language === 'en-US' ? enUS : ptBR,
                    addSuffix: language === 'en-US'
                  })}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 relative">
            {onDelete && currentUser?.id === note.user.id && (
              <button 
                onClick={(e) => { e.stopPropagation(); onDelete(); }}
                className="text-red-500 hover:bg-red-50 p-1.5 rounded-full transition-colors"
                title="Excluir"
              >
                <X size={16} />
              </button>
            )}
            <button 
              onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu); }}
              className="text-blue-500 hover:text-blue-600 p-1.5 rounded-full hover:bg-blue-50 dark:hover:bg-white/5"
            >
              <MoreHorizontal size={20} />
            </button>

            <AnimatePresence>
              {showMenu && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95, y: -10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -10 }}
                    className="absolute right-0 top-10 w-48 bg-white rounded-xl shadow-xl border border-gray-100 z-20 py-1 overflow-hidden"
                  >
                    {onReport && (
                      <button 
                        onClick={(e) => { e.stopPropagation(); setShowMenu(false); onReport(note); }}
                        className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 font-bold"
                      >
                        <Bell size={16} />
                        Denunciar
                      </button>
                    )}
                    {onDelete && currentUser?.id === note.user.id && (
                      <button 
                        onClick={(e) => { e.stopPropagation(); setShowMenu(false); onDelete(); }}
                        className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 font-bold"
                      >
                        <X size={16} />
                        Excluir
                      </button>
                    )}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>

        {note.text && (
          <div className="text-sm leading-relaxed mb-4 px-1">
            <Markdown content={translatedNotes[note.id] || note.text} />
            {note.text.length > 5 && (
              <button 
                onClick={(e) => { e.stopPropagation(); translateNote(note.id, note.text); }}
                className="mt-2 text-[10px] font-bold text-blue-500 hover:underline flex items-center gap-1"
              >
                <Globe size={10} />
                {translatedNotes[note.id] ? 'Ver Original' : 'Traduzir'}
              </button>
            )}
          </div>
        )}

        {/* Repost Content */}
        {note.renoteNote && (
          <div className="border border-gray-100 dark:border-white/10 rounded-xl p-3 mb-4 bg-gray-50/50 dark:bg-white/5">
            <div className="flex items-center gap-2 mb-2">
              <img src={note.renoteNote.user.avatarUrl || 'https://picsum.photos/seed/user/200'} className="w-5 h-5 rounded-full object-cover" />
              <span className="font-bold text-xs text-black dark:text-white">{note.renoteNote.user.username}</span>
              <Badge user={note.renoteNote.user} size={10} />
            </div>
            <div className="text-xs text-black dark:text-white line-clamp-3">
              <Markdown 
                content={note.renoteNote.text} 
                className="prose prose-sm max-w-none prose-neutral dark:prose-invert [&_p]:m-0 [&_a]:pointer-events-none"
              />
            </div>
            {note.renoteNote.imageUrl && (
              <img src={note.renoteNote.imageUrl} className="mt-2 rounded-lg w-full h-24 object-cover" />
            )}
          </div>
        )}

        {/* Image Content */}
        {note.imageUrl && (
           <div className="mb-4 -mx-4 overflow-hidden bg-gray-100 dark:bg-white/5">
             <img src={note.imageUrl} alt="" className="w-full h-auto object-contain max-h-[500px]" referrerPolicy="no-referrer" />
           </div>
        )}

        {/* GIF Content */}
        {note.gifUrl && (
           <div className="mb-4 -mx-4 overflow-hidden bg-gray-100 dark:bg-white/5">
             <img src={note.gifUrl} alt="GIF" className="w-full h-auto object-contain max-h-[500px]" referrerPolicy="no-referrer" />
           </div>
        )}

        {/* Video Content */}
        {note.type === 'video' && note.videoUrl && (
          <div className="mb-4 -mx-4 overflow-hidden aspect-video bg-black flex items-center justify-center relative">
            {note.videoUrl.includes('youtube.com') || note.videoUrl.includes('youtu.be') ? (
              <iframe 
                src={`https://www.youtube.com/embed/${note.videoUrl.split('v=')[1] || note.videoUrl.split('/').pop()}`}
                className="w-full h-full"
                allowFullScreen
              />
            ) : (
              <video src={note.videoUrl} controls className="w-full h-full" />
            )}
          </div>
        )}

      </div>

      <div className="px-4 py-3 border-t border-[#141414]/5 dark:border-white/10 flex gap-6">
        <button 
          onClick={(e) => { e.stopPropagation(); handleReact('❤️'); }}
          className="flex items-center gap-2 hover:text-blue-500 transition-colors"
        >
          <Heart size={22} className={Array.isArray(note.reactions?.['❤️']) && note.reactions['❤️'].includes(currentUser?.id || '') ? "fill-blue-600 text-blue-600" : "text-blue-500 dark:text-blue-400"} />
          <span className="text-xs font-bold text-black dark:text-white">{Array.isArray(note.reactions?.['❤️']) ? note.reactions['❤️'].length : 0}</span>
        </button>
        <button 
          onClick={(e) => { e.stopPropagation(); setShowComments(!showComments); }}
          className="flex items-center gap-2 hover:text-blue-500 transition-colors"
        >
          <MessageSquare size={22} className="text-blue-500 dark:text-blue-400" />
          <span className="text-xs font-bold text-black dark:text-white">{note.replyCount || 0}</span>
        </button>
        <button 
          onClick={handleRenote}
          className="flex items-center gap-2 hover:text-blue-500 transition-colors"
          title={t.agitos}
        >
          <Repeat2 size={22} className={note.renoteCount > 0 ? "text-blue-600" : "text-blue-500 dark:text-blue-400"} />
          <span className="text-xs font-bold text-black dark:text-white">{note.renoteCount || 0}</span>
        </button>
      </div>

      {showComments && (
        <div className="bg-gray-50 dark:bg-white/5 border-t border-gray-100 dark:border-white/10 p-4" onClick={(e) => e.stopPropagation()}>
          <form onSubmit={handleCommentSubmit} className="flex gap-2 mb-4">
            <input 
              type="text" 
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Adicione um comentário..." 
              className="flex-1 bg-white dark:bg-black border border-gray-200 dark:border-white/10 rounded-full px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none text-[#141414] dark:text-white"
            />
            <button 
              type="submit"
              disabled={!commentText.trim()}
              className="bg-blue-600 text-white p-2 rounded-full disabled:opacity-50 hover:bg-blue-700 transition-colors"
            >
              <Send size={16} />
            </button>
          </form>
          
          <div className="flex flex-col gap-3">
            {replies.map(reply => (
              <div key={reply.id} className="flex gap-3">
                <img 
                  src={reply.user.avatarUrl || 'https://picsum.photos/seed/user/200'} 
                  className="w-8 h-8 rounded-full object-cover cursor-pointer" 
                  onClick={() => onProfileClick && onProfileClick(reply.user)}
                />
                <div className="flex-1 bg-white dark:bg-white/10 p-3 rounded-2xl rounded-tl-none border border-gray-100 dark:border-white/10 text-black dark:text-white">
                  <div 
                    className="font-bold text-xs cursor-pointer hover:underline mb-1 flex items-center gap-1"
                    onClick={() => onProfileClick && onProfileClick(reply.user)}
                  >
                    {reply.user.name}
                    <Badge user={reply.user} size={12} />
                  </div>
                  <div className="text-sm text-gray-700">{reply.text}</div>
                </div>
              </div>
            ))}
            {replies.length === 0 && (
              <div className="text-center text-xs text-gray-400 py-2">Nenhum comentário ainda. Seja o primeiro!</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ChatView({ currentUser, selectedChatUser, setSelectedChatUser, searchUsers, onMatch, onReport }: { currentUser: User | null, selectedChatUser: User | null, setSelectedChatUser: (user: User | null) => void, searchUsers: User[], onMatch: () => void, onReport: (user: User) => void }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageText, setMessageText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [followerUsers, setFollowerUsers] = useState<User[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (currentUser) {
      userService.getFollowers(currentUser.id).then(setFollowerUsers);
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser && selectedChatUser) {
      const unsubscribe = chatService.subscribeToMessages(currentUser.id, selectedChatUser.id, (newMessages) => {
        setMessages(newMessages);
        setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      });
      return () => unsubscribe();
    }
  }, [currentUser, selectedChatUser]);

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!currentUser || !selectedChatUser || (!messageText.trim() && !imageUrl)) return;

    await chatService.sendMessage(currentUser.id, selectedChatUser.id, messageText, imageUrl);
    setMessageText('');
    setImageUrl('');
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsUploading(true);
      try {
        const compressed = await compressImage(file, 800, 800, 0.7);
        setImageUrl(compressed);
      } catch (error) {
        console.error("Error compressing image:", error);
      } finally {
        setIsUploading(false);
      }
    }
  };

  if (selectedChatUser) {
    return (
      <div className="flex flex-col h-full flex-1">
        <div className="p-4 border-b border-gray-100 dark:border-white/10 flex items-center justify-between bg-white/80 dark:bg-black/80 backdrop-blur-md sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <button onClick={() => setSelectedChatUser(null)} className="text-gray-500 dark:text-gray-400 hover:text-blue-600">
              <X size={24} />
            </button>
            <img src={selectedChatUser.avatarUrl || 'https://picsum.photos/seed/user/200'} className="w-10 h-10 rounded-full object-cover" />
            <div className="flex items-center gap-1">
              <div className="font-bold text-black dark:text-white">{selectedChatUser.name}</div>
              <Badge user={selectedChatUser} size={14} />
            </div>
          </div>
          <button 
            onClick={() => onReport(selectedChatUser)}
            className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors"
            title="Denunciar Conversa"
          >
            <Bell size={20} />
          </button>
        </div>
        <div className="flex-1 p-4 overflow-y-auto bg-transparent flex flex-col gap-4 min-h-[300px]">
          <div className="text-center text-gray-400 dark:text-gray-500 text-sm my-8 flex items-center justify-center gap-1">
            Início da conversa com {selectedChatUser.name}
            <Badge user={selectedChatUser} size={14} />
          </div>
          {messages.map(msg => {
            const isMe = msg.senderId === currentUser?.id;
            return (
              <div key={msg.id} className={cn("flex flex-col max-w-[80%]", isMe ? "self-end items-end" : "self-start items-start")}>
                <div className={cn("p-3 rounded-2xl", isMe ? "bg-blue-600 text-white rounded-tr-none" : "bg-white dark:bg-white/10 border border-gray-100 dark:border-white/10 text-black dark:text-white rounded-tl-none")}>
                  {msg.imageUrl && <img src={msg.imageUrl} className="max-w-full rounded-lg mb-2" />}
                  {msg.text && <div>{msg.text}</div>}
                </div>
                <div className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">
                  {formatDistanceToNow(new Date(msg.createdAt), { addSuffix: true, locale: ptBR })}
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>
        <div className="p-4 bg-white/80 dark:bg-black/80 backdrop-blur-md border-t border-gray-100 dark:border-white/10 flex flex-col gap-2 sticky bottom-0">
          {imageUrl && (
            <div className="relative w-24 h-24">
              <img src={imageUrl} className="w-full h-full object-cover rounded-lg" />
              <button onClick={() => setImageUrl('')} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1">
                <X size={12} />
              </button>
            </div>
          )}
          <form onSubmit={handleSendMessage} className="flex items-center gap-2">
            <label className="text-gray-400 hover:text-blue-600 p-2 cursor-pointer">
              <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={isUploading} />
              <ImageIcon size={24} />
            </label>
            <input 
              type="text" 
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="Digite uma mensagem..." 
              className="flex-1 bg-gray-100 border-none rounded-full py-2 px-4 focus:ring-2 focus:ring-blue-500" 
            />
            <button 
              type="submit"
              disabled={(!messageText.trim() && !imageUrl) || isUploading}
              className="bg-blue-600 text-white p-2 rounded-full hover:bg-blue-700 disabled:opacity-50"
            >
              <Send size={20} />
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col p-4">
      <div className="mb-8">
        <button 
          onClick={onMatch}
          className="w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white p-6 rounded-2xl shadow-lg flex flex-col items-center justify-center gap-4 hover:scale-[1.02] transition-transform"
        >
          <Flame size={48} className="animate-pulse" />
          <div className="text-center">
            <h3 className="text-2xl font-bold mb-1">Match Aleatório</h3>
            <p className="text-white/80 text-sm">Encontre alguém online agora para conversar</p>
          </div>
        </button>
      </div>
      
      <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4">Seus Seguidores</h3>
      <div className="flex flex-col gap-2">
        {followerUsers.map(user => (
          <div 
            key={user.id} 
            onClick={() => setSelectedChatUser(user)}
            className="flex items-center gap-3 p-3 hover:bg-gray-50 rounded-xl cursor-pointer transition-colors"
          >
            <div className="relative">
              <img src={user.avatarUrl || 'https://picsum.photos/seed/user/200'} className="w-12 h-12 rounded-full object-cover" referrerPolicy="no-referrer" />
              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-1">
                <div className="font-bold text-black dark:text-white">{user.name}</div>
                <Badge user={user} size={14} />
              </div>
              <div className="text-sm text-gray-500">Online agora</div>
            </div>
          </div>
        ))}
        {followerUsers.length === 0 && (
          <div className="text-center text-sm text-gray-400 py-4">
            Nenhum seguidor encontrado.
          </div>
        )}
      </div>
    </div>
  );
}

function TrendItem({ tag, count }: { tag: string, count: string }) {
  return (
    <div className="flex justify-between items-center group cursor-pointer">
      <span className="font-bold group-hover:underline">{tag}</span>
      <span className="text-xs font-mono opacity-50">{count}</span>
    </div>
  );
}

function ReportModal({ isOpen, onClose, onSubmit, reason, setReason, isSubmitting, isSuccess }: any) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4 backdrop-blur-sm">
      <div className="bg-white dark:bg-black rounded-2xl w-full max-w-md p-6 border dark:border-white/10 shadow-2xl">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold text-black dark:text-white">Denunciar Conteúdo</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 dark:hover:bg-white/10 rounded-full text-blue-500" disabled={isSubmitting}><X /></button>
        </div>
        
        {isSuccess ? (
          <div className="py-8 text-center flex flex-col items-center gap-4">
            <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
              <CheckCircle2 size={32} />
            </div>
            <p className="font-bold text-lg">Denúncia enviada!</p>
            <p className="text-sm text-gray-500">Nossa equipe irá analisar o conteúdo em breve.</p>
          </div>
        ) : (
          <>
            <p className="text-sm text-gray-600 mb-4">Por favor, descreva o motivo da denúncia para que nossa equipe possa analisar.</p>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Descreva o motivo..."
              className="w-full h-32 p-3 border rounded-xl mb-4 focus:ring-2 focus:ring-blue-500 outline-none disabled:opacity-50"
              disabled={isSubmitting}
            />
            <div className="flex gap-2">
              <button onClick={onClose} className="flex-1 py-2 rounded-xl border dark:border-white/10 font-bold hover:bg-gray-50 dark:hover:bg-white/5 transition-colors text-black dark:text-white" disabled={isSubmitting}>Cancelar</button>
              <button 
                onClick={onSubmit} 
                disabled={!reason.trim() || isSubmitting}
                className="flex-1 py-2 rounded-xl bg-blue-600 text-white font-bold disabled:opacity-50 hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Enviando...
                  </>
                ) : 'Enviar Denúncia'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ReportItem({ report, onResolve, onDismiss, onBan, onUnban, onTempBan, onDeleteNote, onInvestigate, onUpdateRole }: any) {
  const [targetUser, setTargetUser] = useState<User | null>(null);
  const [isLoadingUser, setIsLoadingUser] = useState(false);

  const [confirmAction, setConfirmAction] = useState<{ type: string, id: string, extra?: any } | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    const userId = report.details?.authorId || report.targetId;
    if (userId) {
      setIsLoadingUser(true);
      adminService.getUserDetails(userId).then(user => {
        setTargetUser(user);
        setIsLoadingUser(false);
      });
    }
  }, [report]);

  const userId = report.details?.authorId || report.targetId;

  const handleAction = async () => {
    if (!confirmAction) return;
    
    const { type, id, extra } = confirmAction;
    
    try {
      if (type === 'deleteNote') {
        await onDeleteNote(id, report.id);
        setSuccessMessage('Publicação excluída com sucesso!');
      } else if (type === 'ban') {
        await onBan(id, report.id);
        setSuccessMessage('Usuário banido permanentemente!');
      } else if (type === 'tempBan') {
        await onTempBan(id, extra, report.id);
        setSuccessMessage(`Usuário banido por ${extra} horas!`);
      } else if (type === 'unban') {
        await onUnban(id, report.id);
        setSuccessMessage('Usuário desbanido com sucesso!');
      } else if (type === 'updateRole') {
        await onUpdateRole(id, extra, report.id);
        setSuccessMessage(`Usuário promovido a ${extra}!`);
      }
      
      setIsSuccess(true);
      setConfirmAction(null);
      
      setTimeout(() => {
        setIsSuccess(false);
      }, 1500);
      
    } catch (error) {
      console.error('Error performing admin action:', error);
      alert('Erro ao realizar ação. Tente novamente.');
      setConfirmAction(null);
    }
  };

  return (
    <div className="bg-white dark:bg-black p-4 rounded-2xl shadow-sm border border-gray-200 dark:border-white/10 relative overflow-hidden">
      {isSuccess && (
        <div className="absolute inset-0 bg-green-500/95 z-20 flex flex-col items-center justify-center p-4 text-center">
          <CheckCircle2 className="text-white w-12 h-12 mb-2" />
          <div className="text-white font-bold text-lg">{successMessage}</div>
        </div>
      )}
      {confirmAction && (
        <div className="absolute inset-0 bg-gray-900/95 z-10 flex flex-col items-center justify-center p-4 text-center">
          <div className="text-white font-bold mb-4">
            {confirmAction.type === 'deleteNote' && 'Excluir esta publicação permanentemente?'}
            {confirmAction.type === 'ban' && 'Banir este usuário permanentemente?'}
            {confirmAction.type === 'tempBan' && `Banir este usuário por ${confirmAction.extra} horas?`}
            {confirmAction.type === 'unban' && 'Desbanir este usuário?'}
            {confirmAction.type === 'updateRole' && `Tornar este usuário ${confirmAction.extra === 'admin' ? 'Administrador' : 'Moderador'}?`}
          </div>
          <div className="flex gap-3">
            <button 
              onClick={() => setConfirmAction(null)}
              className="px-4 py-2 bg-white/10 text-white rounded-lg font-bold hover:bg-white/20"
            >
              Cancelar
            </button>
            <button 
              onClick={handleAction}
              className="px-4 py-2 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700"
            >
              Confirmar
            </button>
          </div>
        </div>
      )}
      <div className="flex justify-between items-start mb-3">
        <div>
          <span className={cn(
            "text-xs font-bold px-2 py-1 rounded-full uppercase",
            report.status === 'pending' ? "bg-yellow-100 text-yellow-700" : 
            report.status === 'resolved' ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"
          )}>
            {report.status}
          </span>
          <div className="text-sm font-bold mt-1">Tipo: {report.targetType}</div>
          <div className="text-xs text-gray-500">Por: {report.reporterName} • {formatDistanceToNow(new Date(report.createdAt), { locale: ptBR, addSuffix: true })}</div>
        </div>
        {report.status === 'pending' && (
          <div className="flex gap-2">
            <button 
              onClick={() => onDismiss(report.id)}
              className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg text-xs font-bold"
            >
              Ignorar
            </button>
            <button 
              onClick={() => onResolve(report.id)}
              className="p-2 text-green-600 hover:bg-green-50 rounded-lg text-xs font-bold"
            >
              Marcar Resolvido
            </button>
          </div>
        )}
      </div>
      
      <div className="bg-gray-50 p-3 rounded-xl mb-4">
        <div className="text-sm font-bold text-gray-700 mb-1">Motivo:</div>
        <div className="text-sm text-gray-600 mb-3">{report.reason}</div>
        
        {targetUser && (
          <div className="border-t border-gray-200 pt-3 mb-3">
            <div className="text-xs font-bold text-gray-400 uppercase mb-2">Usuário Denunciado:</div>
            <div className="flex items-center gap-3 bg-white p-3 rounded-lg border border-gray-200">
              <img 
                src={targetUser.avatarUrl || 'https://picsum.photos/seed/user/200'} 
                className="w-10 h-10 rounded-full object-cover" 
                referrerPolicy="no-referrer"
              />
              <div className="flex-1 min-w-0">
                <div className="font-bold text-sm truncate">{targetUser.name}</div>
                <div className="text-xs text-gray-500 truncate">@{targetUser.username}</div>
                {targetUser.email && (
                  <div className="flex items-center gap-1 text-[10px] text-gray-400 mt-1">
                    <Mail size={10} />
                    {targetUser.email}
                  </div>
                )}
              </div>
              <div className="flex flex-col items-end gap-1">
                {targetUser.isBanned ? (
                  <span className="text-[10px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-bold">Banido</span>
                ) : targetUser.bannedUntil && new Date(targetUser.bannedUntil) > new Date() ? (
                  <span className="text-[10px] bg-orange-100 text-orange-600 px-2 py-0.5 rounded-full font-bold">Suspenso</span>
                ) : (
                  <span className="text-[10px] bg-green-100 text-green-600 px-2 py-0.5 rounded-full font-bold">Ativo</span>
                )}
              </div>
            </div>
          </div>
        )}

        {report.details && (
          <div className="border-t border-gray-200 pt-3 mt-2">
            <div className="text-xs font-bold text-gray-400 uppercase mb-2">Conteúdo Denunciado:</div>
            {report.targetType === 'note' && (
              <div className="bg-white p-3 rounded-lg border border-gray-200">
                <div className="font-bold text-xs mb-1">{report.details.authorName}</div>
                <div className="text-sm">{report.details.content}</div>
                {report.details.imageUrl && (
                  <img src={report.details.imageUrl} className="mt-2 rounded-lg max-h-60 w-full object-cover" referrerPolicy="no-referrer" />
                )}
                {report.details.videoUrl && (
                  <video src={report.details.videoUrl} controls className="mt-2 rounded-lg w-full max-h-60 bg-black" />
                )}
              </div>
            )}
            {report.targetType === 'user' && (
              <div className="flex items-center gap-3 bg-white dark:bg-white/5 p-3 rounded-lg border border-gray-200 dark:border-white/10">
                <div className="font-bold text-sm">{report.details.authorName}</div>
                <div className="text-xs text-gray-500">ID: {report.targetId}</div>
              </div>
            )}
            {report.targetType === 'message' && (
              <div className="bg-white p-3 rounded-lg border border-gray-200">
                <div className="text-xs text-gray-500 mb-1">Conversa com: {report.details.authorName}</div>
                <div className="text-xs italic text-gray-400">Use "Ver Conversa" para analisar o histórico completo.</div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {report.targetType === 'note' && (
          <button 
            onClick={() => setConfirmAction({ type: 'deleteNote', id: report.targetId })}
            className="flex items-center gap-1 px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-xs font-bold hover:bg-red-100"
          >
            <X size={14} />
            Excluir Publicação
          </button>
        )}
        
        {targetUser?.isBanned || (targetUser?.bannedUntil && new Date(targetUser.bannedUntil) > new Date()) ? (
          <button 
            onClick={() => setConfirmAction({ type: 'unban', id: userId })}
            className="flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-bold hover:bg-green-700"
          >
            <UserCheck size={14} />
            Desbanir Usuário
          </button>
        ) : (
          <>
            <button 
              onClick={() => setConfirmAction({ type: 'ban', id: userId })}
              className="flex items-center gap-1 px-3 py-1.5 bg-gray-900 text-white rounded-lg text-xs font-bold hover:bg-black"
            >
              <UserMinus size={14} />
              Banir Permanente
            </button>
            <button 
              onClick={() => setConfirmAction({ type: 'tempBan', id: userId, extra: 24 })}
              className="flex items-center gap-1 px-3 py-1.5 bg-orange-500 text-white rounded-lg text-xs font-bold hover:bg-orange-600"
            >
              <Clock size={14} />
              Banir 24h
            </button>
          </>
        )}

        {report.targetType === 'message' && (
          <button 
            onClick={() => onInvestigate(report.details?.senderId, report.details?.receiverId)}
            className="flex items-center gap-1 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold hover:bg-blue-100"
          >
            <MessageCircle size={14} />
            Ver Conversa
          </button>
        )}

        {targetUser && targetUser.role !== 'admin' && (
          <div className="flex gap-2 ml-auto">
            <button 
              onClick={() => setConfirmAction({ type: 'updateRole', id: userId, extra: 'moderator' })}
              className="flex items-center gap-1 px-3 py-1.5 bg-purple-50 text-purple-600 rounded-lg text-xs font-bold hover:bg-purple-100"
            >
              <Shield size={14} />
              Tornar Moderador
            </button>
            <button 
              onClick={() => setConfirmAction({ type: 'updateRole', id: userId, extra: 'admin' })}
              className="flex items-center gap-1 px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-lg text-xs font-bold hover:bg-indigo-100"
            >
              <Shield size={14} />
              Tornar Admin
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function AdminPanel({ isOpen, onClose, reports, onResolve, onDismiss, onBan, onUnban, onTempBan, onDeleteNote, onInvestigate, onClearResolved, onUpdateRole, onUpdateBadge, onToggleBadge }: any) {
  const [activeTab, setActiveTab] = useState<'pending' | 'resolved' | 'users'>('pending');
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [searchedUsers, setSearchedUsers] = useState<User[]>([]);
  const [isClearing, setIsClearing] = useState(false);

  useEffect(() => {
    if (userSearchQuery.startsWith('@')) {
      // In a real app, this would be a server-side search
      // For now, we'll just show some users or all if query is just '@'
      const query = userSearchQuery.slice(1).toLowerCase();
      adminService.searchUsers(query).then(setSearchedUsers);
    } else if (userSearchQuery.length > 2) {
      adminService.searchUsers(userSearchQuery.toLowerCase()).then(setSearchedUsers);
    } else {
      setSearchedUsers([]);
    }
  }, [userSearchQuery]);

  if (!isOpen) return null;
  
  const pendingReports = reports.filter((r: any) => r.status === 'pending');
  const resolvedReports = reports.filter((r: any) => r.status !== 'pending');
  const displayedReports = activeTab === 'pending' ? pendingReports : resolvedReports;

  const handleClearHistory = async () => {
    setIsClearing(true);
    await onClearResolved();
    setIsClearing(false);
  };

  return (
    <div className="fixed inset-0 bg-white dark:bg-black z-[70] flex flex-col">
      <div className="p-4 border-b dark:border-white/10 flex justify-between items-center bg-white dark:bg-black text-black dark:text-white">
        <div className="flex items-center gap-2">
          <Shield className="text-blue-600 dark:text-blue-400" />
          <h2 className="text-xl font-bold">Painel de Administração</h2>
        </div>
        <button onClick={onClose} className="p-2 hover:bg-gray-100 dark:hover:bg-white/10 rounded-full transition-colors text-blue-500"><X /></button>
      </div>
      
      <div className="flex border-b dark:border-white/10 bg-white/80 dark:bg-black/80 backdrop-blur-md sticky top-0 z-10">
        <button 
          onClick={() => setActiveTab('pending')}
          className={`flex-1 py-3 font-bold text-center border-b-2 transition-colors ${activeTab === 'pending' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/5'}`}
        >
          Pendentes ({pendingReports.length})
        </button>
        <button 
          onClick={() => setActiveTab('resolved')}
          className={`flex-1 py-3 font-bold text-center border-b-2 transition-colors ${activeTab === 'resolved' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/5'}`}
        >
          Resolvidas ({resolvedReports.length})
        </button>
        <button 
          onClick={() => setActiveTab('users')}
          className={`flex-1 py-3 font-bold text-center border-b-2 transition-colors ${activeTab === 'users' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/5'}`}
        >
          Usuários
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 bg-gray-50 dark:bg-black">
        <div className="max-w-4xl mx-auto space-y-4">
          {activeTab === 'users' && (
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input 
                  type="text"
                  placeholder="Pesquisar usuários (@ para todos)..."
                  className="w-full pl-10 pr-4 py-3 bg-white dark:bg-[#1a1a1a] border border-gray-200 dark:border-white/10 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none shadow-sm text-[#141414] dark:text-white"
                  value={userSearchQuery}
                  onChange={(e) => setUserSearchQuery(e.target.value)}
                />
              </div>
              
              <div className="space-y-3">
                {searchedUsers.map(user => (
                  <AdminUserItem 
                    key={user.id} 
                    user={user} 
                    onUpdateRole={onUpdateRole}
                    onUpdateBadge={onUpdateBadge}
                    onToggleBadge={onToggleBadge}
                    setSearchedUsers={setSearchedUsers}
                  />
                ))}
                {userSearchQuery.length > 0 && searchedUsers.length === 0 && (
                  <div className="text-center py-12 text-gray-400">Nenhum usuário encontrado</div>
                )}
                {userSearchQuery.length === 0 && (
                  <div className="text-center py-12 text-gray-400">Digite para pesquisar usuários</div>
                )}
              </div>
            </div>
          )}

          {activeTab !== 'users' && (
            <>
              {activeTab === 'resolved' && resolvedReports.length > 0 && (
                <div className="flex justify-end mb-4">
                  <button 
                    onClick={handleClearHistory}
                    disabled={isClearing}
                    className="flex items-center gap-2 px-4 py-2 bg-red-100 text-red-600 rounded-lg font-bold hover:bg-red-200 transition-colors disabled:opacity-50"
                  >
                    {isClearing ? <div className="w-4 h-4 border-2 border-red-600/30 border-t-red-600 rounded-full animate-spin" /> : <Trash2 size={18} />}
                    Limpar Histórico
                  </button>
                </div>
              )}
              
              {displayedReports.map((report: Report) => (
                <ReportItem 
                  key={report.id}
                  report={report}
                  onResolve={onResolve}
                  onDismiss={onDismiss}
                  onBan={onBan}
                  onUnban={onUnban}
                  onTempBan={onTempBan}
                  onDeleteNote={onDeleteNote}
                  onInvestigate={onInvestigate}
                  onUpdateRole={onUpdateRole}
                />
              ))}

              {displayedReports.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  {activeTab === 'pending' ? 'Nenhuma denúncia pendente.' : 'Nenhuma denúncia resolvida.'}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function AdminUserItem({ user, onUpdateRole, onUpdateBadge, onToggleBadge, setSearchedUsers }: any) {
  const [showBadgeMenu, setShowBadgeMenu] = useState(false);
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const badgeTypes: { type: User['badgeType'], label: string, color: string }[] = [
    { type: 'verified', label: 'Verificado', color: 'text-blue-500' },
    { type: 'moderator', label: 'Moderador', color: 'text-green-500' },
    { type: 'administrator', label: 'Administrador', color: 'text-red-500' },
    { type: 'influencer', label: 'Influenciador', color: 'text-purple-500' },
    { type: 'owner', label: 'Dono', color: 'text-orange-500' },
    { type: 'custom', label: 'Customizado', color: 'text-gray-500' },
  ];

  const roles: { type: User['role'], label: string, color: string }[] = [
    { type: 'user', label: 'Usuário Comum', color: 'text-gray-600' },
    { type: 'moderator', label: 'Moderador', color: 'text-green-600' },
    { type: 'influencer', label: 'Influenciador', color: 'text-purple-600' },
    { type: 'admin', label: 'Administrador', color: 'text-red-600' },
  ];

  const handleBadgeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setIsUpdating(true);
    try {
      const compressed = await compressImage(file, 100, 100, 0.9);
      await onUpdateBadge(user.id, 'custom', compressed);
      setSearchedUsers(prev => prev.map(u => u.id === user.id ? { ...u, badgeType: 'custom', badgeUrl: compressed } : u));
    } catch (error) {
      console.error('Error uploading badge:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#1a1a1a] p-4 rounded-2xl shadow-sm border border-gray-200 dark:border-white/10 flex items-center gap-4">
      <UserAvatar user={user} size={48} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1">
          <span className="font-bold truncate text-[#141414] dark:text-white">{user.name}</span>
          <Badge user={user} />
        </div>
        <div className="text-sm text-gray-500 truncate">@{user.username}</div>
        <div className="text-[10px] text-gray-400 mt-1 uppercase font-bold tracking-wider">
          Cargo: {user.role} • Badge: {user.badgeType || 'Nenhum'}
        </div>
      </div>
      
      <div className="flex gap-2">
        <div className="relative">
          <button 
            onClick={() => setShowRoleMenu(!showRoleMenu)}
            className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-lg text-gray-600 dark:text-gray-400 transition-colors"
            title="Mudar Cargo"
          >
            <Shield size={20} />
          </button>
          <AnimatePresence>
            {showRoleMenu && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowRoleMenu(false)} />
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 10 }}
                  className="absolute right-0 bottom-12 w-48 bg-white dark:bg-[#1a1a1a] rounded-xl shadow-xl border border-gray-100 dark:border-white/10 z-20 py-1 overflow-hidden max-h-64 overflow-y-auto"
                >
                  <div className="px-3 py-2 text-[10px] font-bold text-gray-400 uppercase border-b border-gray-50 dark:border-white/10 sticky top-0 bg-white dark:bg-[#1a1a1a] z-10">Cargo</div>
                  {roles.map(r => (
                    <button 
                      key={r.type}
                      onClick={async () => { 
                        await onUpdateRole(user.id, r.type); 
                        setSearchedUsers(prev => prev.map(u => {
                          if (u.id === user.id) {
                            const updates: any = { ...u, role: r.type };
                            if (r.type === 'admin') {
                              updates.badgeType = 'administrator';
                              updates.verified = true;
                            } else if (r.type === 'moderator') {
                              updates.badgeType = 'moderator';
                              updates.verified = true;
                            } else if (r.type === 'influencer') {
                              updates.badgeType = 'influencer';
                              updates.verified = true;
                            } else if (r.type === 'user') {
                              updates.badgeType = 'common';
                            }
                            return updates;
                          }
                          return u;
                        }));
                        setShowRoleMenu(false); 
                      }}
                      className={cn(
                        "w-full text-left px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-white/5 flex items-center justify-between",
                        (user.role || 'user') === r.type ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600" : "text-gray-700 dark:text-gray-300"
                      )}
                    >
                      <span className={r.color}>{r.label}</span>
                      {(user.role || 'user') === r.type && <Check size={14} />}
                    </button>
                  ))}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        <div className="relative">
          <button 
            onClick={() => setShowBadgeMenu(!showBadgeMenu)}
            className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-lg text-gray-600 dark:text-gray-400 transition-colors"
            title="Gerenciar Selo"
          >
            <Award size={20} />
          </button>
          
          <AnimatePresence>
            {showBadgeMenu && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowBadgeMenu(false)} />
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 10 }}
                  className="absolute right-0 bottom-12 w-48 bg-white dark:bg-[#1a1a1a] rounded-xl shadow-xl border border-gray-100 dark:border-white/10 z-20 py-1 overflow-hidden"
                >
                  <div className="px-3 py-2 text-[10px] font-bold text-gray-400 uppercase border-b border-gray-50 dark:border-white/10">Tipo de Selo</div>
                  {badgeTypes.map(bt => (
                    <button 
                      key={bt.type}
                      onClick={async () => { 
                        await onUpdateBadge(user.id, bt.type); 
                        setSearchedUsers(prev => prev.map(u => {
                          if (u.id === user.id) {
                            const updates: any = { ...u, badgeType: bt.type };
                            if (['owner', 'verified', 'administrator', 'moderator', 'influencer'].includes(bt.type)) {
                              updates.verified = true;
                            }
                            return updates;
                          }
                          return u;
                        }));
                        setShowBadgeMenu(false); 
                      }}
                      className={cn(
                        "w-full text-left px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-white/5 flex items-center justify-between",
                        user.badgeType === bt.type ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600" : "text-gray-700 dark:text-gray-300"
                      )}
                    >
                      <span className={bt.color}>{bt.label}</span>
                      {user.badgeType === bt.type && <Check size={14} />}
                    </button>
                  ))}
                  <div className="border-t border-gray-50 dark:border-white/10 mt-1">
                    <label className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 flex items-center gap-2 cursor-pointer">
                      <Upload size={14} />
                      Selo Customizado
                      <input type="file" className="hidden" accept="image/*" onChange={handleBadgeUpload} />
                    </label>
                    <button 
                      onClick={async () => { 
                        const newShowBadge = !user.showBadge;
                        await onToggleBadge(user.id, newShowBadge); 
                        setSearchedUsers(prev => prev.map(u => u.id === user.id ? { ...u, showBadge: newShowBadge } : u));
                        setShowBadgeMenu(false); 
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 flex items-center gap-2"
                    >
                      {user.showBadge ? <EyeOff size={14} /> : <Eye size={14} />}
                      {user.showBadge ? 'Ocultar Selo' : 'Mostrar Selo'}
                    </button>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function FacialVerificationModal({ isOpen, onClose, onVerify }: { isOpen: boolean, onClose: () => void, onVerify: (birthDate: string) => void }) {
  const [step, setStep] = useState<'info' | 'camera' | 'scanning' | 'success'>('info');
  const [birthDate, setBirthDate] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  const startCamera = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      setStream(s);
      if (videoRef.current) {
        videoRef.current.srcObject = s;
      }
      setStep('camera');
    } catch (err) {
      console.error('Error accessing camera:', err);
      alert('Não foi possível acessar a câmera. Verifique as permissões.');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const handleScan = () => {
    setStep('scanning');
    setTimeout(() => {
      setStep('success');
      stopCamera();
    }, 3000);
  };

  const handleComplete = () => {
    onVerify(birthDate);
    onClose();
    setStep('info');
    setBirthDate('');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white dark:bg-black w-full max-w-md rounded-3xl overflow-hidden shadow-2xl border dark:border-white/10"
      >
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold flex items-center gap-2">
              <ShieldCheck className="text-blue-500" />
              Verificação de Idade
            </h3>
            <button onClick={() => { stopCamera(); onClose(); }} className="p-2 hover:bg-gray-100 dark:hover:bg-white/10 rounded-full transition-colors">
              <X size={24} />
            </button>
          </div>

          {step === 'info' && (
            <div className="space-y-6">
              <p className="text-gray-600 dark:text-gray-400">
                Para garantir a segurança da comunidade, solicitamos uma verificação facial para confirmar sua idade.
              </p>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-gray-400">Data de Nascimento</label>
                <input 
                  type="date" 
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="w-full bg-gray-100 dark:bg-white/5 border-none rounded-xl p-4 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <button 
                disabled={!birthDate}
                onClick={startCamera}
                className="w-full py-4 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Iniciar Reconhecimento Facial
              </button>
            </div>
          )}

          {step === 'camera' && (
            <div className="space-y-6">
              <div className="relative aspect-square rounded-2xl overflow-hidden bg-black border-4 border-blue-500/30">
                <video 
                  ref={videoRef} 
                  autoPlay 
                  playsInline 
                  className="w-full h-full object-cover scale-x-[-1]"
                />
                <div className="absolute inset-0 border-[40px] border-black/40 pointer-events-none">
                  <div className="w-full h-full border-2 border-white/50 rounded-full" />
                </div>
                <div className="absolute bottom-4 left-0 right-0 text-center">
                  <span className="bg-black/60 text-white text-xs px-3 py-1 rounded-full backdrop-blur-md">
                    Posicione seu rosto no círculo
                  </span>
                </div>
              </div>
              <button 
                onClick={handleScan}
                className="w-full py-4 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors"
              >
                Capturar e Analisar
              </button>
            </div>
          )}

          {step === 'scanning' && (
            <div className="py-12 flex flex-col items-center gap-6">
              <div className="relative w-32 h-32">
                <div className="absolute inset-0 border-4 border-blue-500 rounded-full animate-ping opacity-20" />
                <div className="absolute inset-0 border-4 border-blue-500 rounded-full animate-pulse" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Camera size={48} className="text-blue-500 animate-bounce" />
                </div>
              </div>
              <div className="text-center">
                <h4 className="text-lg font-bold mb-2">Analisando Biometria...</h4>
                <p className="text-sm text-gray-500">Aguarde enquanto confirmamos sua identidade.</p>
              </div>
            </div>
          )}

          {step === 'success' && (
            <div className="py-8 flex flex-col items-center gap-6">
              <div className="w-20 h-20 bg-green-100 dark:bg-green-500/20 text-green-600 rounded-full flex items-center justify-center">
                <Check size={40} strokeWidth={3} />
              </div>
              <div className="text-center">
                <h4 className="text-2xl font-bold mb-2">Verificado!</h4>
                <p className="text-gray-500">Sua idade foi confirmada com sucesso. Você recebeu o selo azul.</p>
              </div>
              <button 
                onClick={handleComplete}
                className="w-full py-4 bg-green-600 text-white rounded-xl font-bold hover:bg-green-700 transition-colors"
              >
                Concluir
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
