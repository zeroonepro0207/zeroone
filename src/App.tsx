import React, { useState, useEffect, useRef, Fragment, Component, ReactNode } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'motion/react';
import { 
  Play, 
  Instagram, 
  Youtube, 
  Mail, 
  ChevronRight, 
  LayoutDashboard, 
  Settings, 
  Image as ImageIcon, 
  FileText, 
  Plus, 
  Trash2, 
  Save, 
  LogOut,
  Menu,
  X,
  ExternalLink,
  Monitor,
  Smartphone,
  Palette,
  Stethoscope,
  Building2,
  GraduationCap,
  LogIn,
  AlertCircle,
  Sparkles,
  ArrowRight,
  Check,
  RefreshCw,
  MessageCircle,
  ChevronUp,
  ChevronDown,
  Clock
} from 'lucide-react';
import { SiteSettings, Portfolio, Post } from './types';
import { db, auth, signInWithGoogle, logout } from './firebase';
import { DEFAULT_PORTFOLIOS, CAROUSEL_PORTFOLIOS } from './data/defaultPortfolios';
import { 
  collection, 
  onSnapshot, 
  doc, 
  getDoc, 
  setDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  orderBy,
  serverTimestamp,
  Timestamp,
  writeBatch
} from 'firebase/firestore';
import { onAuthStateChanged, User } from 'firebase/auth';

// --- Error Handling ---

enum OperationType {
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
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends React.Component<any, any> {
  state = { hasError: false, error: null as any };

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  render() {
    const { hasError, error } = this.state;
    if (hasError) {
      let errorMessage = "알 수 없는 오류가 발생했습니다.";
      try {
        if (error?.message) {
          const parsed = JSON.parse(error.message);
          if (parsed.error && parsed.error.includes("permissions")) {
            errorMessage = "권한이 없거나 접근이 거부되었습니다. 관리자 계정으로 로그인되어 있는지 확인해주세요.";
          }
        }
      } catch (e) {
        // Not JSON
      }

      return (
        <div className="min-h-screen bg-black flex items-center justify-center p-6">
          <div className="max-w-md w-full p-8 rounded-3xl bg-white/5 border border-white/10 text-center">
            <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-6" />
            <h2 className="text-2xl font-bold mb-4">오류 발생</h2>
            <p className="text-white/60 mb-8">{errorMessage}</p>
            <button 
              onClick={() => window.location.reload()}
              className="px-8 py-3 bg-[#0A5C36] rounded-full font-bold hover:bg-[#0c7042] transition-all"
            >
              새로고침
            </button>
          </div>
        </div>
      );
    }
    return (this as any).props.children;
  }
}

// --- Components ---

const Navbar = ({ 
  onAdminClick, 
  isAdmin, 
  showAdminAccess, 
}: { 
  onAdminClick: () => void, 
  isAdmin: boolean,
  showAdminAccess: boolean,
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const scrollTo = (id: string) => {
    if (isAdmin) onAdminClick(); // Exit admin mode if clicking a nav link
    setIsMobileMenuOpen(false);
    
    setTimeout(() => {
      if (id === 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const element = document.getElementById(id);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-black/80 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 md:h-20 flex items-center justify-between md:justify-center relative gap-4">
        {/* Brand Logo (좌측 배치 - 클릭 시 최상단 이동) */}
        <button
          type="button"
          onClick={() => scrollTo('home')}
          aria-label="제로원프로덕션 홈으로 이동"
          className="md:absolute md:left-6 flex items-center shrink-0 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22c55e] rounded-md py-1"
        >
          <img
            src="/assets/logo.png"
            alt="ZERO ONE Production"
            referrerPolicy="no-referrer"
            className="h-6 sm:h-7 md:h-8 w-auto object-contain brightness-0 invert transition-all duration-200 group-hover:drop-shadow-[0_0_10px_rgba(34,197,94,0.45)]"
          />
        </button>

        {/* Desktop Menu - 화면 정중앙 정렬 유지 */}
        <div className="hidden md:flex items-center justify-center gap-8 lg:gap-10 text-sm font-medium text-white/70">
          <button onClick={() => scrollTo('home')} className="hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0">홈</button>
          <button onClick={() => scrollTo('services')} className="hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0">서비스</button>
          <button onClick={() => scrollTo('portfolio')} className="hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0">포트폴리오</button>
          <button onClick={() => scrollTo('pricing')} className="hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0">가격안내</button>
          <button onClick={() => scrollTo('contact')} className="hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0">문의하기</button>
        </div>

        {/* Desktop Admin Access Toggle (우측 절대 배치) */}
        {showAdminAccess && (
          <div className="hidden md:block absolute right-6">
            <button 
              onClick={onAdminClick}
              className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 rounded-full border border-white/10 transition-all text-white text-sm cursor-pointer whitespace-nowrap shrink-0"
            >
              {isAdmin ? <LogOut size={16} /> : <LayoutDashboard size={16} />}
              {isAdmin ? '나가기' : '관리자'}
            </button>
          </div>
        )}

        {/* Mobile Menu Toggle (우측 정렬) */}
        <div className="md:hidden flex items-center justify-end gap-2 sm:gap-3 shrink-0">
          {showAdminAccess && (
            <button 
              onClick={onAdminClick}
              className="p-2 bg-white/5 rounded-full border border-white/10 text-white cursor-pointer"
              aria-label={isAdmin ? '관리자 나가기' : '관리자 열기'}
            >
              {isAdmin ? <LogOut size={18} /> : <LayoutDashboard size={18} />}
            </button>
          )}
          <button 
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-2 text-white cursor-pointer"
            aria-label="메뉴 열기"
          >
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-black border-b border-white/10 overflow-hidden"
          >
            <div className="px-6 py-8 flex flex-col items-center gap-6 text-lg font-medium">
              <button onClick={() => scrollTo('home')} className="hover:text-[#0A5C36] transition-colors cursor-pointer">홈</button>
              <button onClick={() => scrollTo('services')} className="hover:text-[#0A5C36] transition-colors cursor-pointer">서비스</button>
              <button onClick={() => scrollTo('portfolio')} className="hover:text-[#0A5C36] transition-colors cursor-pointer">포트폴리오</button>
              <button onClick={() => scrollTo('pricing')} className="hover:text-[#0A5C36] transition-colors cursor-pointer">가격안내</button>
              <button onClick={() => scrollTo('contact')} className="hover:text-[#0A5C36] transition-colors cursor-pointer">문의하기</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

const getYoutubeId = (url?: string): string | null => {
  if (!url) return null;
  const trimmed = url.trim();
  const regExp = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:shorts\/|live\/|embed\/|v\/|watch\?(?:.*&)?v=))([a-zA-Z0-9_-]{11})(?:[?&#/]|$)/;
  const match = trimmed.match(regExp);
  if (match && match[1]) {
    return match[1];
  }
  return null;
};

const getYoutubeThumbnailCandidates = (videoUrl?: string): string[] => {
  const id = getYoutubeId(videoUrl);
  if (!id) return [];
  return [
    `https://img.youtube.com/vi/${id}/maxresdefault.jpg`,
    `https://img.youtube.com/vi/${id}/sddefault.jpg`,
    `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
    `https://img.youtube.com/vi/${id}/mqdefault.jpg`,
  ];
};

const PortfolioThumbnail = ({
  videoUrl,
  thumbnail,
  alt,
  className = "w-full h-full object-cover object-center",
}: {
  videoUrl?: string;
  thumbnail?: string;
  alt: string;
  className?: string;
}) => {
  const ytId = getYoutubeId(videoUrl);
  const hasCustomThumb = Boolean(
    thumbnail &&
    !thumbnail.includes('picsum.photos') &&
    !thumbnail.includes('img.youtube.com') &&
    !thumbnail.includes('i.ytimg.com')
  );

  const candidates = ytId && !hasCustomThumb
    ? getYoutubeThumbnailCandidates(videoUrl)
    : (thumbnail && !thumbnail.includes('picsum.photos') ? [thumbnail] : []);

  const [candidateIdx, setCandidateIdx] = useState(0);

  useEffect(() => {
    setCandidateIdx(0);
  }, [ytId, thumbnail]);

  const currentSrc = candidates[candidateIdx];

  const handleNextCandidate = () => {
    if (candidateIdx < candidates.length - 1) {
      setCandidateIdx(prev => prev + 1);
    }
  };

  if (!currentSrc) {
    return (
      <div className="w-full h-full bg-neutral-900 flex items-center justify-center text-white/20">
        <Youtube size={28} />
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      className={className}
      referrerPolicy="no-referrer"
      onError={handleNextCandidate}
      onLoad={(e) => {
        if (ytId && e.currentTarget.naturalWidth <= 120 && candidateIdx < candidates.length - 1) {
          handleNextCandidate();
        }
      }}
    />
  );
};

const Hero = ({ settings }: { settings: SiteSettings }) => {
  const [hasVideoError, setHasVideoError] = useState(false);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const videoUrl = settings.hero_video_url || '/hero-video.mp4';
  const ytId = getYoutubeId(videoUrl);

  useEffect(() => {
    setHasVideoError(false);
    if (videoRef.current) {
      videoRef.current.play().catch(() => {
        // Autoplay policy handled silently
      });
    }
  }, [videoUrl]);

  return (
    <section className="relative h-screen flex items-center justify-center overflow-hidden bg-black">
      {/* Background Video Player */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        {ytId ? (
          <div className="absolute inset-0 w-full h-full pointer-events-none flex items-center justify-center overflow-hidden">
            <iframe
              src={`https://www.youtube.com/embed/${ytId}?autoplay=1&mute=1&loop=1&playlist=${ytId}&controls=0&showinfo=0&rel=0&modestbranding=1&playsinline=1`}
              title="Hero Background Video"
              className="w-[150vw] h-[150vh] min-w-full min-h-full object-cover scale-125 opacity-70 pointer-events-none"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              loop
              muted
              playsInline
              onError={() => setHasVideoError(true)}
              className="w-full h-full object-cover opacity-75"
              src={videoUrl}
            />
            {/* Fallback subtle motion grid if video not yet found */}
            {hasVideoError && (
              <div className="absolute inset-0 z-0 opacity-25">
                <div className="grid grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-2 p-2 grayscale">
                  {[...Array(24)].map((_, i) => (
                    <div key={i} className="aspect-video bg-white/5 rounded-lg overflow-hidden border border-white/5">
                      <img 
                        src={`https://picsum.photos/seed/hospital-${i}/400/225`} 
                        className="w-full h-full object-cover"
                        alt="Thumbnail"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* Cinematic dark gradients over the video */}
        <div className="absolute inset-0 bg-black/40" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/60" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,black_85%)]" />

        {/* Viewfinder Overlay */}
        <div className="absolute inset-8 md:inset-12 border border-white/10 pointer-events-none">
          <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-[#0A5C36]" />
          <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-[#0A5C36]" />
          <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-[#0A5C36]" />
          <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-[#0A5C36]" />
          <div className="absolute top-4 left-1/2 -translate-x-1/2 flex items-center gap-2">
            <div className="w-2 h-2 bg-red-600 rounded-full animate-pulse" />
            <span className="text-[10px] font-mono tracking-[0.3em] text-white/50 uppercase">REC 00:00:01:24</span>
          </div>
        </div>
      </div>

      {/* Action Buttons placed right above SCROLL Indicator */}
      <div className="absolute bottom-8 md:bottom-12 left-0 right-0 z-10 flex flex-col items-center gap-6 md:gap-7 px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="flex flex-row items-center justify-center gap-3 sm:gap-4.5"
        >
          {/* (포트폴리오) 버튼 */}
          <button 
            onClick={() => document.getElementById('portfolio')?.scrollIntoView({ behavior: 'smooth' })}
            className="px-6 sm:px-9 py-3 sm:py-3.5 bg-black/40 border border-white/20 hover:border-[#22c55e] text-white font-bold text-sm sm:text-base rounded-full transition-all duration-300 backdrop-blur-md cursor-pointer hover:shadow-[0_0_25px_rgba(34,197,94,0.75)] active:scale-95 whitespace-nowrap select-none"
          >
            포트폴리오
          </button>

          {/* (플랜보기) 버튼 - 클릭 시 가격안내(#pricing)로 스크롤 */}
          <button 
            onClick={() => document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' })}
            className="px-6 sm:px-9 py-3 sm:py-3.5 bg-black/40 border border-emerald-500/80 sm:border-white/20 shadow-[0_0_18px_rgba(34,197,94,0.45)] sm:shadow-none hover:border-[#22c55e] text-white font-bold text-sm sm:text-base rounded-full transition-all duration-300 backdrop-blur-md cursor-pointer hover:shadow-[0_0_25px_rgba(34,197,94,0.75)] active:scale-95 whitespace-nowrap select-none"
          >
            플랜보기
          </button>
        </motion.div>

        {/* Scroll Indicator with breathing glow effect */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="flex flex-col items-center gap-2 pointer-events-none"
        >
          <motion.span 
            animate={{
              opacity: [0.35, 1, 0.35],
              textShadow: [
                "0 0 4px rgba(255,255,255,0.2), 0 0 10px rgba(10,92,54,0.3)",
                "0 0 15px rgba(255,255,255,1), 0 0 25px rgba(52,211,153,0.9), 0 0 35px rgba(10,92,54,0.9)",
                "0 0 4px rgba(255,255,255,0.2), 0 0 10px rgba(10,92,54,0.3)"
              ]
            }}
            transition={{
              duration: 2.2,
              repeat: Infinity,
              ease: "easeInOut"
            }}
            className="text-[10px] sm:text-[11px] font-extrabold tracking-[0.55em] text-white uppercase select-none pl-1"
          >
            SCROLL
          </motion.span>
          <motion.div 
            animate={{
              opacity: [0.3, 1, 0.3],
              boxShadow: [
                "0 0 4px rgba(10,92,54,0.2)",
                "0 0 12px rgba(52,211,153,0.9)",
                "0 0 4px rgba(10,92,54,0.2)"
              ]
            }}
            transition={{
              duration: 2.2,
              repeat: Infinity,
              ease: "easeInOut"
            }}
            className="w-[1.5px] h-7 sm:h-9 bg-gradient-to-b from-white via-[#0A5C36] to-transparent rounded-full" 
          />
        </motion.div>
      </div>
    </section>
  );
};

interface SubMetric {
  id: string;
  target: number;
  suffix: string;
  hasPlus: boolean;
  label: string;
}

const SUB_TRACK_METRICS: SubMetric[] = [
  { id: 'medical', target: 450, suffix: '편', hasPlus: true, label: '병의원 유튜브 제작 편수' },
  { id: 'corporate', target: 100, suffix: '편', hasPlus: true, label: '기업·기관 유튜브 제작 편수' },
  { id: 'lecture', target: 40, suffix: '편', hasPlus: false, label: '온라인 강의 제작 편수' },
];

const INITIAL_VIEW_TARGET = 9152605;
const ODOMETER_REEL = Array.from({ length: 20 }, (_, i) => i % 10);
const ODOMETER_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const OdometerDigit: React.FC<{
  digit: number;
  hasEntered: boolean;
  isLiveMode: boolean;
  reelIndex: number;
  prefersReducedMotion: boolean;
}> = ({ digit, hasEntered, isLiveMode, reelIndex, prefersReducedMotion }) => {
  const [animState, setAnimState] = useState<{
    current: number;
    prev: number | null;
    version: number;
  }>({ current: digit, prev: null, version: 0 });
  const initialDigitRef = useRef(digit);

  useEffect(() => {
    if (!isLiveMode) return;
    setAnimState((state) => {
      if (state.current === digit) return state;
      return {
        current: digit,
        prev: state.current,
        version: state.version + 1,
      };
    });
  }, [digit, isLiveMode]);

  useEffect(() => {
    if (animState.prev === null) return;
    const clearId = window.setTimeout(() => {
      setAnimState((state) =>
        state.version === animState.version ? { ...state, prev: null } : state
      );
    }, 600);
    return () => clearTimeout(clearId);
  }, [animState.prev, animState.version]);

  if (prefersReducedMotion) {
    return (
      <span className="relative inline-block overflow-hidden h-[1.08em] leading-none text-center tabular-nums">
        <span aria-hidden="true" className="invisible block h-full leading-none">
          8
        </span>
        <span className="absolute inset-0 flex items-center justify-center leading-none">
          {digit}
        </span>
      </span>
    );
  }

  return (
    <span className="relative inline-block overflow-hidden h-[1.08em] leading-none text-center tabular-nums">
      {/* Spacer locks slot width to true tabular-nums digit width */}
      <span aria-hidden="true" className="invisible block h-full leading-none">
        8
      </span>

      {!isLiveMode ? (
        <motion.span
          aria-hidden="true"
          className="absolute inset-0 flex flex-col h-full w-full will-change-transform"
          initial={{ y: '0%' }}
          animate={{ y: hasEntered ? `-${(10 + initialDigitRef.current) * 100}%` : '0%' }}
          transition={{
            duration: 1.15 + reelIndex * 0.07,
            delay: reelIndex * 0.09,
            ease: ODOMETER_EASE,
          }}
        >
          {ODOMETER_REEL.map((num, idx) => (
            <span
              key={idx}
              className="h-full w-full shrink-0 flex items-center justify-center leading-none"
            >
              {num}
            </span>
          ))}
        </motion.span>
      ) : (
        <>
          {animState.prev !== null && (
            <motion.span
              key={`out-${animState.version}`}
              aria-hidden="true"
              className="absolute inset-0 flex items-center justify-center leading-none will-change-transform"
              initial={{ y: '0%' }}
              animate={{ y: '-100%' }}
              transition={{ duration: 0.52, ease: ODOMETER_EASE }}
            >
              {animState.prev}
            </motion.span>
          )}
          <motion.span
            key={`in-${animState.version}`}
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center leading-none will-change-transform"
            initial={{ y: animState.prev !== null ? '100%' : '0%' }}
            animate={{ y: '0%' }}
            transition={{ duration: 0.52, ease: ODOMETER_EASE }}
          >
            {animState.current}
          </motion.span>
        </>
      )}
    </span>
  );
};

const OdometerNumber: React.FC<{
  value: number;
  hasEntered: boolean;
  isLiveMode: boolean;
  prefersReducedMotion: boolean;
}> = ({ value, hasEntered, isLiveMode, prefersReducedMotion }) => {
  const formatted = value.toLocaleString('ko-KR');
  const chars = formatted.split('');
  let digitOrder = 0;

  return (
    <span
      className="inline-flex items-center justify-center tabular-nums leading-none"
      aria-label={`${formatted}+`}
    >
      {chars.map((char, idx) => {
        const placeKey = `place-${chars.length - 1 - idx}`;
        if (char >= '0' && char <= '9') {
          const currentReelIndex = digitOrder;
          digitOrder += 1;
          return (
            <OdometerDigit
              key={placeKey}
              digit={Number(char)}
              hasEntered={hasEntered}
              isLiveMode={isLiveMode}
              reelIndex={currentReelIndex}
              prefersReducedMotion={prefersReducedMotion}
            />
          );
        }
        return (
          <span
            key={`sep-${chars.length - 1 - idx}`}
            aria-hidden="true"
            className="inline-flex items-center justify-center h-[1.08em] leading-none"
          >
            {char}
          </span>
        );
      })}
    </span>
  );
};

const TrackRecordSection = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const [viewCount, setViewCount] = useState<number>(INITIAL_VIEW_TARGET);
  const [hasEntered, setHasEntered] = useState<boolean>(false);
  const [isLiveMode, setIsLiveMode] = useState<boolean>(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false);
  const [subCounts, setSubCounts] = useState<number[]>(() => SUB_TRACK_METRICS.map(() => 0));
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || hasAnimatedRef.current) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setPrefersReducedMotion(reducedMotion);

    let frameId = 0;
    let enterFrameId = 0;
    let liveStartTimeoutId: number | undefined;
    let upCountTimeoutId: number | undefined;
    let isCancelled = false;

    const scheduleNextUpCount = () => {
      if (isCancelled) return;
      const delay = 1500 + Math.floor(Math.random() * 2001); // 1.5s ~ 3.5s
      upCountTimeoutId = window.setTimeout(() => {
        if (isCancelled) return;
        const increment = 1 + Math.floor(Math.random() * 4); // +1 ~ +4
        setViewCount((prev) => prev + increment);
        scheduleNextUpCount();
      }, delay);
    };

    const startCountUp = () => {
      if (hasAnimatedRef.current) return;
      hasAnimatedRef.current = true;

      if (reducedMotion) {
        setHasEntered(true);
        setIsLiveMode(true);
        setSubCounts(SUB_TRACK_METRICS.map((m) => m.target));
        scheduleNextUpCount();
        return;
      }

      // Ensure initial 0% reel position paints before triggering roll-up
      enterFrameId = requestAnimationFrame(() => {
        if (!isCancelled) {
          setHasEntered(true);
        }
      });

      // Hand off to live per-digit upward roll right after last reel settles
      const initialDigitCount = INITIAL_VIEW_TARGET.toString().length;
      const lastIndex = Math.max(0, initialDigitCount - 1);
      const settleMs = Math.round((lastIndex * 0.09 + 1.15 + lastIndex * 0.07) * 1000) + 90;
      liveStartTimeoutId = window.setTimeout(() => {
        if (isCancelled) return;
        setIsLiveMode(true);
        scheduleNextUpCount();
      }, settleMs);

      const duration = 1500;
      const startTime = performance.now();

      const tick = (now: number) => {
        if (isCancelled) return;
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);

        setSubCounts(SUB_TRACK_METRICS.map((m) => Math.round(m.target * eased)));

        if (progress < 1) {
          frameId = requestAnimationFrame(tick);
        } else {
          setSubCounts(SUB_TRACK_METRICS.map((m) => m.target));
        }
      };

      frameId = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            startCountUp();
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(el);

    return () => {
      isCancelled = true;
      observer.disconnect();
      if (frameId) cancelAnimationFrame(frameId);
      if (enterFrameId) cancelAnimationFrame(enterFrameId);
      if (liveStartTimeoutId !== undefined) clearTimeout(liveStartTimeoutId);
      if (upCountTimeoutId !== undefined) clearTimeout(upCountTimeoutId);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-label="누적 성과 지표"
      className="relative z-10 bg-black pt-10 pb-2 sm:pt-12 sm:pb-4 px-4 sm:px-6"
    >
      <div className="max-w-7xl mx-auto">
        <div className="bg-zinc-900/60 backdrop-blur-md border border-white/10 rounded-2xl shadow-[0_12px_36px_rgba(0,0,0,0.45)] overflow-hidden">
          {/* Top Row: Hero Cumulative Views (9,152,605+ odometer rolling up-count) */}
          <div className="py-7 sm:py-9 px-4 sm:px-6 flex flex-col items-center justify-center text-center border-b border-white/10 bg-gradient-to-b from-[#22c55e]/[0.06] to-transparent">
            <div className="flex items-center justify-center gap-2 mb-3">
              <span
                aria-hidden="true"
                className="w-2 h-2 rounded-full bg-[#22c55e] animate-pulse shadow-[0_0_10px_#22c55e]"
              />
              <span className="text-xs sm:text-sm font-semibold text-zinc-300 tracking-wide">
                누적 조회수
              </span>
            </div>
            <div className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight tabular-nums whitespace-nowrap leading-none flex items-center justify-center">
              <OdometerNumber
                value={viewCount}
                hasEntered={hasEntered}
                isLiveMode={isLiveMode}
                prefersReducedMotion={prefersReducedMotion}
              />
              <span
                aria-hidden="true"
                className="text-[#22c55e] font-black ml-1 h-[1.08em] inline-flex items-center leading-none drop-shadow-[0_0_18px_rgba(34,197,94,0.6)] shrink-0"
              >
                +
              </span>
            </div>
          </div>

          {/* Bottom Row: 3 Production Count Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/10">
            {SUB_TRACK_METRICS.map((metric, idx) => (
              <div
                key={metric.id}
                className="py-5 sm:py-6 px-4 sm:px-6 flex flex-col items-center justify-center text-center"
              >
                <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight tabular-nums whitespace-nowrap leading-none flex items-baseline justify-center">
                  <span>{subCounts[idx].toLocaleString('ko-KR')}</span>
                  <span className="text-[0.68em] font-bold text-white/95 ml-0.5">{metric.suffix}</span>
                  {metric.hasPlus && (
                    <span className="text-[#22c55e] font-black ml-0.5 drop-shadow-[0_0_10px_rgba(34,197,94,0.45)]">+</span>
                  )}
                </div>
                <p className="mt-2 text-xs sm:text-[13px] font-medium text-zinc-400 break-keep leading-snug">
                  {metric.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

const fetchYoutubeTitle = async (url: string): Promise<string | null> => {
  if (!url) return null;
  try {
    const id = getYoutubeId(url);
    const targetUrl = id ? `https://www.youtube.com/watch?v=${id}` : url;
    const res = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(targetUrl)}&format=json`);
    if (!res.ok) return null;
    const data = await res.json();
    return data.title || null;
  } catch {
    return null;
  }
};

const sortPortfoliosByOrder = <T extends { is_featured?: number; order?: number }>(items: T[]): T[] => {
  return [...items].sort((a, b) => {
    const featDiff = (b.is_featured || 0) - (a.is_featured || 0);
    if (featDiff !== 0) return featDiff;
    const orderA = typeof a.order === 'number' ? a.order : Number.MAX_SAFE_INTEGER;
    const orderB = typeof b.order === 'number' ? b.order : Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;
    return 0;
  });
};

const sortPortfoliosByCategoryOrder = <T extends { categoryOrder?: number }>(items: T[]): T[] => {
  return [...items].sort((a, b) => {
    const orderA = typeof a.categoryOrder === 'number' ? a.categoryOrder : Number.MAX_SAFE_INTEGER;
    const orderB = typeof b.categoryOrder === 'number' ? b.categoryOrder : Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;
    return 0;
  });
};

const PortfolioGrid = ({ portfolios, settings }: { portfolios: Portfolio[], settings: SiteSettings }) => {
  // Use ONLY portfolios registered by the user in the admin dashboard (Firestore).
  // Fall back to DEFAULT_PORTFOLIOS only when the database is completely empty.
  const displayPortfolios = portfolios.length > 0 ? portfolios : DEFAULT_PORTFOLIOS;
  const sortedPortfolios = sortPortfoliosByOrder(displayPortfolios);

  const [activeCategory, setActiveCategory] = useState('ALL');
  const [selectedVideo, setSelectedVideo] = useState<{ title: string; video_url: string } | null>(null);

  // Extract all categories available from settings and uploaded portfolios
  const rawCategories = (settings.categories ?? '')
    .split(',')
    .map(c => c.trim())
    .filter(Boolean);
  
  const portfolioCategories = Array.from(new Set(displayPortfolios.map(p => p.category).filter(Boolean)));
  const combinedCategories = Array.from(new Set([...rawCategories, ...portfolioCategories]));
  const categories = ['ALL', ...combinedCategories];

  // ALL tab: featured + order; specific category tab: categoryOrder ascending (fallback to registration order)
  const filteredItems = activeCategory === 'ALL'
    ? sortedPortfolios
    : sortPortfoliosByCategoryOrder(displayPortfolios.filter(p => p.category === activeCategory));

  // 9 main video cards for the 3x3 grid
  const gridItems = filteredItems.slice(0, 9);

  // Flowing ticker items: ONLY from the user's admin portfolios
  const userTickerPortfolios = sortedPortfolios.filter(p => p.is_ticker === 1 || p.is_ticker === (true as any));
  const rawTickerItems = userTickerPortfolios.length > 0 ? userTickerPortfolios : sortedPortfolios;

  // Duplicate items cleanly for a seamless infinite marquee loop without any third-party/temporary videos
  const tickerItems = rawTickerItems.length > 0
    ? (rawTickerItems.length < 6 
        ? [...rawTickerItems, ...rawTickerItems, ...rawTickerItems, ...rawTickerItems].slice(0, 12) 
        : rawTickerItems)
    : [];

  return (
    <section id="portfolio" className="py-24 sm:py-32 px-4 sm:px-6 bg-black overflow-hidden">
      <div className="max-w-7xl mx-auto">
        {/* Section Header: Title + Category Tabs */}
        <div className="mb-10 sm:mb-14 flex flex-col md:flex-row md:items-center justify-between gap-5 border-b border-white/5 pb-8">
          <div>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-white">PORTFOLIO</h2>
          </div>

          {/* Category Tabs */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            {categories.map((cat) => {
              const isActive = activeCategory === cat;
              return (
                <motion.button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  className={`px-5 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all duration-200 border cursor-pointer select-none ${
                    isActive
                      ? 'bg-[#0A5C36] border-[#0A5C36] text-white shadow-[0_0_20px_rgba(10,92,54,0.4)]'
                      : 'bg-white/5 border-white/10 text-white/50 hover:text-white hover:border-white/30 hover:bg-white/10'
                  }`}
                >
                  {cat}
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* 3 Rows x 3 Columns Main Grid with Responsive Category Transitions */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeCategory}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 min-h-[300px]"
          >
            {gridItems.length > 0 ? (
              gridItems.map((item, idx) => (
                <motion.div 
                  key={item.id || idx}
                  initial={{ opacity: 0, y: 20, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ 
                    duration: 0.35, 
                    delay: idx * 0.045, 
                    ease: [0.16, 1, 0.3, 1] 
                  }}
                  whileHover={{ y: -6, transition: { duration: 0.2, ease: "easeOut" } }}
                  whileTap={{ scale: 0.98 }}
                  className="group cursor-pointer flex flex-col"
                  onClick={() => setSelectedVideo({ title: item.title, video_url: item.video_url })}
                >
                  {/* 16:9 Thumbnail Container */}
                  <div className="relative aspect-video w-full overflow-hidden rounded-xl sm:rounded-2xl bg-neutral-900 border border-white/5 transition-all duration-300 group-hover:border-white/20 group-hover:shadow-[0_12px_36px_rgba(0,0,0,0.8)]">
                    <PortfolioThumbnail
                      videoUrl={item.video_url}
                      thumbnail={item.thumbnail}
                      alt={item.title}
                      className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                    
                    {/* Top-Right Circular Play Badge */}
                    <div className="absolute top-3 right-3 w-8 h-8 sm:w-9 sm:h-9 bg-white rounded-full flex items-center justify-center shadow-lg pointer-events-none transition-transform duration-300 group-hover:scale-110">
                      <Play className="fill-black text-black ml-0.5" size={14} />
                    </div>

                    {/* Dark hover overlay */}
                    <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                  </div>

                  {/* Video Title Below Thumbnail (exact title from Admin page) */}
                  <div className="mt-3 px-1">
                    <h3 className="text-[14px] sm:text-[15px] font-medium text-white/95 leading-snug group-hover:text-white transition-colors line-clamp-2">
                      {item.title}
                    </h3>
                  </div>
                </motion.div>
              ))
            ) : (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="col-span-full py-20 text-center text-white/40 flex flex-col items-center justify-center"
              >
                <p className="text-base font-medium">해당 카테고리에 등록된 영상이 없습니다.</p>
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Continuous Flowing Marquee Ticker (우에서 좌로 계속 흘러가는 영상들 - 관리자 포트폴리오 영상만 노출) */}
        {tickerItems.length > 0 && (
          <div className="mt-16 sm:mt-20 pt-10 border-t border-white/10 relative">
            <div className="relative overflow-hidden w-full py-2">
              {/* Left / Right gradient masks for smooth edge fade */}
              <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-16 sm:w-28 bg-gradient-to-r from-black to-transparent z-10" />
              <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-16 sm:w-28 bg-gradient-to-l from-black to-transparent z-10" />

              {/* Continuous Marquee Track (flows from right to left) */}
              <div className="flex animate-marquee gap-4 sm:gap-6">
                {/* First Track Copy */}
                {tickerItems.map((item, idx) => (
                  <div
                    key={`track1-${item.id || idx}`}
                    onClick={() => setSelectedVideo({ title: item.title, video_url: item.video_url })}
                    className="flex-shrink-0 w-[220px] sm:w-[260px] md:w-[290px] cursor-pointer group flex flex-col"
                  >
                    <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-neutral-900 border border-white/10 group-hover:border-white/30 transition-all duration-300">
                      <PortfolioThumbnail
                        videoUrl={item.video_url}
                        thumbnail={item.thumbnail}
                        alt={item.title}
                        className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/10 transition-colors">
                        <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-md transition-transform group-hover:scale-110">
                          <Play className="fill-black text-black ml-0.5" size={12} />
                        </div>
                      </div>
                    </div>
                    <p className="mt-2 text-xs sm:text-[13px] font-medium text-white/75 group-hover:text-white truncate transition-colors px-1">
                      {item.title}
                    </p>
                  </div>
                ))}

                {/* Second Track Copy for seamless infinite loop */}
                {tickerItems.map((item, idx) => (
                  <div
                    key={`track2-${item.id || idx}`}
                    onClick={() => setSelectedVideo({ title: item.title, video_url: item.video_url })}
                    className="flex-shrink-0 w-[220px] sm:w-[260px] md:w-[290px] cursor-pointer group flex flex-col"
                  >
                    <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-neutral-900 border border-white/10 group-hover:border-white/30 transition-all duration-300">
                      <PortfolioThumbnail
                        videoUrl={item.video_url}
                        thumbnail={item.thumbnail}
                        alt={item.title}
                        className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/10 transition-colors">
                        <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-md transition-transform group-hover:scale-110">
                          <Play className="fill-black text-black ml-0.5" size={12} />
                        </div>
                      </div>
                    </div>
                    <p className="mt-2 text-xs sm:text-[13px] font-medium text-white/75 group-hover:text-white truncate transition-colors px-1">
                      {item.title}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Video Player Modal */}
      <AnimatePresence>
        {selectedVideo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
            onClick={() => setSelectedVideo(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl bg-neutral-950 rounded-2xl overflow-hidden border border-white/15 shadow-2xl flex flex-col"
            >
              <div className="p-4 flex items-center justify-between border-b border-white/10">
                <h4 className="text-sm sm:text-base font-bold text-white truncate pr-4">
                  {selectedVideo.title}
                </h4>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {selectedVideo.video_url && (
                    <a
                      href={selectedVideo.video_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/75 hover:text-white transition-colors flex items-center gap-1.5 text-xs font-medium"
                    >
                      <span>유튜브에서 보기</span>
                      <ExternalLink size={13} />
                    </a>
                  )}
                  <button
                    onClick={() => setSelectedVideo(null)}
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-colors"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              <div className="relative aspect-video w-full bg-black">
                {getYoutubeId(selectedVideo.video_url) ? (
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${getYoutubeId(selectedVideo.video_url)}?autoplay=1&rel=0`}
                    title={selectedVideo.title}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
                    <p className="text-white/80 font-medium mb-4 max-w-md">{selectedVideo.title}</p>
                    <a
                      href={selectedVideo.video_url || "https://youtube.com"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-6 py-3 rounded-full bg-[#0A5C36] hover:bg-[#0c7042] text-white font-bold text-sm inline-flex items-center gap-2 transition-all shadow-lg"
                    >
                      <Play size={16} fill="white" />
                      <span>YouTube에서 시청하기</span>
                    </a>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

type PlanKey = 'A' | 'B' | 'C';
type PlanName = 'Plan A' | 'Plan B' | 'Plan C';

interface PricingPlanData {
  id: string;
  planKey: PlanKey;
  name: PlanName;
  price: string;
  vatInfo: string;
  badge: string;
  tagline: string;
  highlights: string[];
  ctaText: string;
}

const PRICING_PLANS: PricingPlanData[] = [
  {
    id: 'plan-a',
    planKey: 'A',
    name: 'Plan A',
    price: '월 160만 원~',
    vatInfo: 'VAT 별도 · 포함 176만 원',
    badge: '[STARTER] 부담 제로',
    tagline: '주제만 준비되면 바로 시작하는 제작 집중 패키지',
    highlights: [
      '현장 촬영 및 디렉팅',
      '롱폼·숏폼 편집 제작',
      '채널 세팅 및 정기 업로드',
    ],
    ctaText: '맞춤 제안서 받아보기',
  },
  {
    id: 'plan-b',
    planKey: 'B',
    name: 'Plan B',
    price: '월 300만 원~',
    vatInfo: 'VAT 별도 · 포함 330만 원',
    badge: '[BEST] 가장 인기',
    tagline: '기획부터 제작·초기 확산까지 전담하는 성장 패키지',
    highlights: [
      '맞춤 기획',
      '촬영·제작 물량 2배 확대',
      '초기 확산 광고 운영',
      '채널 관리 및 데이터 분석',
    ],
    ctaText: '맞춤 제안서 받아보기',
  },
  {
    id: 'plan-c',
    planKey: 'C',
    name: 'Plan C',
    price: '월 450만 원~',
    vatInfo: 'VAT 별도 · 포함 495만 원',
    badge: '[PREMIUM] 빠른 성장',
    tagline: '조회수 보장 광고로 유입을 극대화하는 올인원 패키지',
    highlights: [
      'Plan B 전 항목 포함',
      '조회수 성과보장형 광고 집행',
      '댓글·반응 최적화 운영',
      '월간 성과 리포트 및 피드백',
    ],
    ctaText: '맞춤 제안서 받아보기',
  }
];

const PricingSection = ({ onSelectPlan }: { onSelectPlan: (planKey: PlanKey) => void }) => {
  const [activePlan, setActivePlan] = useState<PlanName>('Plan B');
  const [expandedPlan, setExpandedPlan] = useState<PlanName | null>(null);
  const lastSelectedPlanRef = useRef<PlanName>('Plan B');

  const handleCardClick = (planName: PlanName) => {
    lastSelectedPlanRef.current = planName;
    setActivePlan(planName);
    setExpandedPlan((prev) => (prev === planName ? null : planName));
  };

  return (
    <section id="pricing" className="py-16 sm:py-24 lg:py-32 px-4 sm:px-6 bg-[#050505] border-t border-white/5 relative">
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-12 lg:mb-14">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight">
            <span className="text-white">PRODUCTION </span>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#22c55e] to-emerald-400">PLANS</span>
          </h2>
        </div>

        {/* Pricing Cards Grid: items-start keeps collapsed cards slim on desktop */}
        <LayoutGroup id="production-plans">
          <div
            onMouseLeave={() => {
              if (expandedPlan === null) {
                setActivePlan(lastSelectedPlanRef.current);
              }
            }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-5 lg:gap-6 xl:gap-7 items-start mb-8 sm:mb-10"
          >
            {PRICING_PLANS.map((plan) => {
              const isActive = activePlan === plan.name;
              const isExpanded = expandedPlan === plan.name;

              return (
                <div
                  key={plan.id}
                  role="button"
                  tabIndex={0}
                  aria-expanded={isExpanded}
                  onMouseEnter={() => {
                    if (expandedPlan === null) {
                      setActivePlan(plan.name);
                    }
                  }}
                  onClick={() => handleCardClick(plan.name)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleCardClick(plan.name);
                    }
                  }}
                  className={`group rounded-2xl sm:rounded-3xl px-4 py-4 sm:p-6 lg:p-5 xl:p-7 flex flex-col transition-colors duration-300 ease-out relative select-none sm:select-auto bg-white/[0.025] border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22c55e] ${
                    isActive ? 'border-transparent' : 'border-white/10 shadow-lg hover:border-white/20'
                  }`}
                >
                  {/* Active Gradient Surface */}
                  <div
                    aria-hidden="true"
                    className={`absolute inset-0 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#22c55e]/15 via-[#0c140e] to-[#060606] transition-opacity duration-300 ease-out pointer-events-none ${
                      isActive ? 'opacity-100' : 'opacity-0'
                    }`}
                  />

                  {/* Sliding Neon Green Frame Box */}
                  {isActive && (
                    <motion.div
                      layoutId="pricing-neon-frame"
                      transition={{ type: 'spring', stiffness: 320, damping: 30 }}
                      className="absolute inset-0 rounded-2xl sm:rounded-3xl border-[2px] sm:border-[2.5px] border-[#22c55e] shadow-[0_0_32px_rgba(34,197,94,0.28)] ring-1 ring-[#22c55e]/30 pointer-events-none z-10"
                    />
                  )}

                  {/* Top-Right Rising Badge per Plan */}
                  <div
                    className={`absolute -top-3 right-4 sm:right-6 px-3 py-1 sm:px-3.5 sm:py-1.5 bg-[#22c55e] text-black text-[10.5px] sm:text-xs font-black rounded-full shadow-[0_0_18px_rgba(34,197,94,0.55)] tracking-wider flex items-center gap-1 z-20 whitespace-nowrap transition-all duration-300 ease-out ${
                      isActive
                        ? 'opacity-100 translate-y-0'
                        : 'opacity-0 translate-y-3 pointer-events-none'
                    }`}
                  >
                    <Sparkles size={12} className="fill-black text-black" />
                    <span>{plan.badge}</span>
                  </div>

                  {/* Compact Always-Visible Header & Price Summary */}
                  <div className="relative z-10 flex items-center justify-between gap-2 sm:gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`w-1.5 h-5 rounded-full inline-block transition-all duration-300 ${
                            isActive
                              ? 'bg-[#22c55e] shadow-[0_0_12px_#22c55e]'
                              : 'bg-[#2B6CB0]'
                          }`}
                        />
                        <h3 className="text-lg sm:text-xl lg:text-2xl font-extrabold text-white tracking-tight whitespace-nowrap">
                          {plan.name}
                        </h3>
                      </div>

                      <div className="flex flex-col gap-0.5 pl-3.5">
                        <span className="text-[22px] min-[375px]:text-2xl sm:text-3xl lg:text-[22px] xl:text-[28px] font-black text-white tracking-tight whitespace-nowrap leading-tight">
                          {plan.price}
                        </span>
                        <span className="text-[11px] sm:text-xs font-medium text-white/50 whitespace-nowrap">
                          {plan.vatInfo}
                        </span>
                      </div>
                    </div>

                    {/* Expand / Collapse Toggle Indicator */}
                    <div
                      className={`shrink-0 flex items-center gap-1 text-xs sm:text-[13px] px-2.5 py-1.5 rounded-full border transition-all duration-300 whitespace-nowrap ${
                        isExpanded
                          ? 'text-white/80 border-white/15 bg-white/5'
                          : isActive
                          ? 'text-[#22c55e] font-bold border-[#22c55e]/40 bg-[#22c55e]/10 shadow-[0_0_14px_rgba(34,197,94,0.22)]'
                          : 'text-white/55 font-medium border-white/10 bg-white/[0.03] group-hover:text-white/85 group-hover:border-white/20'
                      }`}
                    >
                      <span>{isExpanded ? '접기' : '펼쳐보기'}</span>
                      <ChevronDown
                        size={15}
                        className={`transition-transform duration-300 ease-out ${
                          isExpanded ? 'rotate-180' : 'rotate-0'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Accordion Expanded Content */}
                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        key="expanded-body"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden relative z-10"
                      >
                        <div className="pt-4 mt-4 border-t border-white/10 space-y-4">
                          {/* One-line tagline */}
                          <p className="text-[13px] sm:text-sm text-neutral-300 leading-relaxed break-keep">
                            {plan.tagline}
                          </p>

                          {/* Core Summary List */}
                          <div className="rounded-xl bg-black/50 border border-white/10 p-4 space-y-2.5">
                            <div className="text-[11px] font-bold text-[#22c55e] tracking-wider">
                              핵심 요약
                            </div>
                            <ul className="space-y-2">
                              {plan.highlights.map((item) => (
                                <li
                                  key={item}
                                  className="flex items-start gap-2.5 text-[13px] sm:text-sm text-white/90 font-medium break-keep leading-snug"
                                >
                                  <Check
                                    size={15}
                                    className="text-[#22c55e] shrink-0 mt-0.5 stroke-[2.5]"
                                  />
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {/* CTA Button (stops card collapse propagation) */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectPlan(plan.planKey);
                            }}
                            className={`w-full px-4 py-3.5 rounded-xl sm:rounded-2xl font-bold text-[13px] sm:text-sm md:text-[15px] transition-all duration-300 ease-out flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
                              isActive
                                ? 'bg-[#22c55e] hover:bg-[#16a34a] text-black font-extrabold shadow-[0_0_25px_rgba(34,197,94,0.45)] hover:shadow-[0_0_35px_rgba(34,197,94,0.65)] hover:scale-[1.01] active:scale-95'
                                : 'bg-white/10 hover:bg-white/15 text-white border border-white/10 active:scale-95'
                            }`}
                          >
                            <span>{plan.ctaText}</span>
                            <ArrowRight size={16} className={isActive ? 'text-black stroke-[2.5] shrink-0' : 'text-white/80 shrink-0'} />
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </LayoutGroup>

        {/* Common Footer Notes (2 lines) */}
        <div className="mt-6 sm:mt-8 text-center text-[11.5px] sm:text-xs text-white/45 max-w-2xl mx-auto leading-relaxed space-y-1 break-keep">
          <p>• 월 제작 편수와 촬영 일정은 채널 목표에 맞춰 상담 후 맞춤 제안드립니다.</p>
          <p>• 표기 금액은 VAT 별도이며, 광고 매체비 및 성과보장 기준은 사전 상담 시 투명하게 안내합니다.</p>
        </div>
      </div>
    </section>
  );
};

const CONTACT_PACKAGE_MAP: Record<PlanKey, string> = {
  A: 'Plan A (촬영·편집 집중)',
  B: 'Plan B (맞춤 기획 · 2배 제작 · 초기 광고)',
  C: 'Plan C (올인원 · 조회수 성과보장형 광고)',
};

const CONTACT_PACKAGE_OPTIONS = [
  CONTACT_PACKAGE_MAP.A,
  CONTACT_PACKAGE_MAP.B,
  CONTACT_PACKAGE_MAP.C,
  '아직 미정(상담 후 맞춤 제안)',
];

const ContactSection = ({
  settings,
  selectedPlanTrigger,
}: {
  settings: SiteSettings;
  selectedPlanTrigger?: { planKey: PlanKey; nonce: number } | null;
}) => {
  const [hospitalName, setHospitalName] = useState('');
  const [selectedPackages, setSelectedPackages] = useState<string[]>([]);
  const [contactPerson, setContactPerson] = useState('');
  const [phone1, setPhone1] = useState('010');
  const [phone2, setPhone2] = useState('');
  const [phone3, setPhone3] = useState('');
  const [videoStyle, setVideoStyle] = useState('');
  const [memo, setMemo] = useState('');
  const [privacyAgreed, setPrivacyAgreed] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  const phone2Ref = useRef<HTMLInputElement>(null);
  const phone3Ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (selectedPlanTrigger) {
      setSelectedPackages([CONTACT_PACKAGE_MAP[selectedPlanTrigger.planKey]]);
    }
  }, [selectedPlanTrigger]);

  const togglePackage = (pkg: string) => {
    setSelectedPackages(prev => 
      prev.includes(pkg) ? prev.filter(p => p !== pkg) : [...prev, pkg]
    );
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    if (!hospitalName.trim()) {
      e.preventDefault();
      alert('병원명 / 기업명을 입력해주세요.');
      return;
    }
    if (!contactPerson.trim()) {
      e.preventDefault();
      alert('담당자 성함을 입력해주세요.');
      return;
    }
    if (!phone1.trim() || !phone2.trim() || !phone3.trim()) {
      e.preventDefault();
      alert('연락처 3자리를 모두 입력해주세요.');
      return;
    }
    if (!privacyAgreed) {
      e.preventDefault();
      alert('개인정보 수집 및 이용에 동의해주세요.');
      return;
    }
  };

  const combinedPackages = selectedPackages.join(', ');

  return (
    <section id="contact" className="py-24 sm:py-32 px-6 bg-black">
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row gap-12 lg:gap-20 items-start">
        {/* Left Side: Editorial Title Anchor */}
        <div className="lg:w-5/12 lg:sticky lg:top-36 pt-1">
          <div className="w-12 h-1 bg-[#22c55e] rounded-full mb-6 shadow-[0_0_12px_rgba(34,197,94,0.5)]" />
          <h2 className="text-4xl md:text-5xl font-bold leading-tight tracking-tight break-keep">
            프로젝트를 함께<br />시작해볼까요?
          </h2>
          <div className="mt-5 inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-full bg-zinc-900/70 backdrop-blur-md border border-white/10 text-[11.5px] sm:text-[13px] font-medium text-zinc-200 whitespace-nowrap shadow-[0_6px_20px_rgba(0,0,0,0.35)]">
            <Clock size={14} className="text-[#22c55e] shrink-0" />
            <span>영업시간 기준 2시간 이내 담당 PD 직접 회신</span>
          </div>
        </div>

        {/* Right Side: Lead Capture Form */}
        <div className="lg:w-7/12 w-full">
          <form 
            action="https://formspree.io/f/mojkjdwq" 
            method="POST"
            onSubmit={handleSubmit}
            className="space-y-7"
          >
            {/* Hidden inputs to format Formspree email submission cleanly */}
            <input type="hidden" name="병원명 / 기업명" value={hospitalName} />
            <input type="hidden" name="희망패키지" value={combinedPackages} />
            <input type="hidden" name="담당자 성함" value={contactPerson} />
            <input type="hidden" name="연락처" value={`${phone1}-${phone2}-${phone3}`} />
            <input type="hidden" name="희망하는 영상 스타일" value={videoStyle} />
            <input type="hidden" name="남기고 싶은 메모" value={memo} />
            <input type="hidden" name="개인정보수집 동의" value={privacyAgreed ? '동의함' : '미동의'} />

            {/* 1. 병원명 / 기업명 • */}
            <div className="space-y-2">
              <label className="text-[15px] font-medium text-white flex items-center">
                병원명 / 기업명 <span className="text-[#E05656] ml-1 text-sm font-bold">•</span>
              </label>
              <input 
                type="text" 
                name="raw_hospital"
                required
                value={hospitalName}
                onChange={(e) => setHospitalName(e.target.value)}
                className="w-full bg-black border border-white/20 rounded-md px-4 py-3 text-white text-sm focus:border-white outline-none transition-colors"
              />
            </div>

            {/* 2. 희망패키지 (선택) */}
            <div className="space-y-3">
              <label className="text-[15px] font-medium text-white flex items-center">
                희망패키지 <span className="text-white/45 ml-1.5 text-xs font-normal">(선택)</span>
              </label>
              <div className="space-y-3 pt-0.5">
                {CONTACT_PACKAGE_OPTIONS.map((pkg) => {
                  const isChecked = selectedPackages.includes(pkg);
                  return (
                    <div 
                      key={pkg} 
                      onClick={() => togglePackage(pkg)}
                      className="flex items-center gap-3 cursor-pointer select-none text-[15px] text-white font-medium group"
                    >
                      <div className={`w-[22px] h-[22px] rounded-[5px] border flex items-center justify-center transition-colors flex-shrink-0 ${
                        isChecked ? 'bg-[#22c55e] border-[#22c55e] text-black' : 'border-white/40 bg-transparent group-hover:border-white'
                      }`}>
                        {isChecked && <Check size={14} className="stroke-[3]" />}
                      </div>
                      <span className="break-keep">{pkg}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 3. 담당자 성함 • */}
            <div className="space-y-2">
              <label className="text-[15px] font-medium text-white flex items-center">
                담당자 성함 <span className="text-[#E05656] ml-1 text-sm font-bold">•</span>
              </label>
              <input 
                type="text" 
                name="raw_name"
                required
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                className="w-full bg-black border border-white/20 rounded-md px-4 py-3 text-white text-sm focus:border-white outline-none transition-colors"
              />
            </div>

            {/* 4. 연락처 • (3 separate compact inputs) */}
            <div className="space-y-2">
              <label className="text-[15px] font-medium text-white flex items-center">
                연락처 <span className="text-[#E05656] ml-1 text-sm font-bold">•</span>
              </label>
              <div className="flex items-center gap-2.5">
                <input 
                  type="tel"
                  maxLength={4}
                  required
                  value={phone1}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9]/g, '');
                    setPhone1(val);
                    if (val.length >= 3) phone2Ref.current?.focus();
                  }}
                  className="w-20 sm:w-24 bg-black border border-white/20 rounded-md px-3 py-3 text-white text-center text-sm focus:border-white outline-none transition-colors"
                />
                <input 
                  ref={phone2Ref}
                  type="tel"
                  maxLength={4}
                  required
                  value={phone2}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9]/g, '');
                    setPhone2(val);
                    if (val.length >= 4) phone3Ref.current?.focus();
                  }}
                  className="w-24 sm:w-28 bg-black border border-white/20 rounded-md px-3 py-3 text-white text-center text-sm focus:border-white outline-none transition-colors"
                />
                <input 
                  ref={phone3Ref}
                  type="tel"
                  maxLength={4}
                  required
                  value={phone3}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9]/g, '');
                    setPhone3(val);
                  }}
                  className="w-24 sm:w-28 bg-black border border-white/20 rounded-md px-3 py-3 text-white text-center text-sm focus:border-white outline-none transition-colors"
                />
              </div>
            </div>

            {/* 5. 희망하는 영상 스타일 (레퍼런스가 있으신 경우 링크를 남겨주세요) */}
            <div className="space-y-2">
              <label className="text-[15px] font-medium text-white block">
                희망하는 영상 스타일 (레퍼런스가 있으신 경우 링크를 남겨주세요)
              </label>
              <input 
                type="text"
                name="raw_video_style"
                value={videoStyle}
                onChange={(e) => setVideoStyle(e.target.value)}
                className="w-full bg-black border border-white/20 rounded-md px-4 py-3 text-white text-sm focus:border-white outline-none transition-colors"
              />
            </div>

            {/* 6. 남기고 싶은 메모 (예 : 상담은 오후 2시 이후 가능) */}
            <div className="space-y-2">
              <label className="text-[15px] font-medium text-white block">
                남기고 싶은 메모 (예 : 상담은 오후 2시 이후 가능)
              </label>
              <input 
                type="text"
                name="raw_memo"
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                className="w-full bg-black border border-white/20 rounded-md px-4 py-3 text-white text-sm focus:border-white outline-none transition-colors"
              />
            </div>

            {/* 7. 개인정보수집 동의 • */}
            <div className="space-y-2 pt-2">
              <label className="text-[15px] font-medium text-white flex items-center">
                개인정보수집 동의 <span className="text-[#E05656] ml-1 text-sm font-bold">•</span>
              </label>
              <div className="flex items-center gap-3 select-none text-[15px] text-white">
                <div 
                  onClick={() => setPrivacyAgreed(!privacyAgreed)}
                  className={`w-[22px] h-[22px] rounded-[5px] border flex items-center justify-center transition-colors cursor-pointer flex-shrink-0 ${
                    privacyAgreed ? 'bg-[#22c55e] border-[#22c55e] text-black' : 'border-white/40 bg-transparent hover:border-white'
                  }`}
                >
                  {privacyAgreed && <Check size={14} className="stroke-[3]" />}
                </div>
                <span>
                  <strong className="font-bold">(필수)</strong>{' '}
                  <button 
                    type="button"
                    onClick={() => setShowPrivacyModal(true)}
                    className="underline hover:text-white/80 cursor-pointer font-bold inline"
                  >
                    개인정보 수집 및 이용
                  </button>
                  에 동의합니다.
                </span>
              </div>
            </div>

            {/* 8. CTA 제출 버튼 */}
            <div className="pt-6 flex justify-center">
              <button 
                type="submit"
                className="w-full sm:w-auto sm:min-w-[300px] px-8 py-4 rounded-2xl bg-[#22c55e] hover:bg-[#4ade80] text-black font-extrabold text-sm sm:text-base tracking-tight shadow-[0_0_25px_rgba(34,197,94,0.4)] hover:shadow-[0_0_38px_rgba(34,197,94,0.65)] hover:scale-[1.01] active:scale-[0.98] transition-all duration-200 cursor-pointer flex items-center justify-center whitespace-nowrap"
              >
                맞춤 제안서 신청하기
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Privacy Policy Modal */}
      {showPrivacyModal && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setShowPrivacyModal(false)}
        >
          <div 
            className="bg-[#121212] border border-white/20 rounded-2xl max-w-md w-full p-6 text-white space-y-4 shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-bold">개인정보 수집 및 이용 동의</h3>
              <button 
                type="button" 
                onClick={() => setShowPrivacyModal(false)}
                className="text-white/50 hover:text-white p-1 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="text-xs text-white/70 space-y-2.5 leading-relaxed max-h-[60vh] overflow-y-auto pr-1">
              <p><strong>1. 수집 항목:</strong> 병원명 / 기업명, 희망 패키지, 담당자 성함, 연락처, 희망 영상 스타일, 메모</p>
              <p><strong>2. 수집 목적:</strong> 유튜브 채널 맞춤 견적 산정 및 상담 연락</p>
              <p><strong>3. 보유 기간:</strong> 문의 접수일로부터 1년간 보관 후 지체 없이 안전하게 파기</p>
              <p><strong>4. 동의 거부권:</strong> 개인정보 수집 및 이용 동의를 거부하실 수 있으나, 미동의 시 상담 및 견적 안내가 제한될 수 있습니다.</p>
            </div>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setPrivacyAgreed(true);
                  setShowPrivacyModal(false);
                }}
                className="px-5 py-2 bg-white text-black font-bold text-xs rounded-lg hover:bg-white/90 transition-all cursor-pointer"
              >
                동의하고 닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

const Footer = ({ 
  settings, 
  onContactClick 
}: { 
  settings: SiteSettings; 
  onContactClick?: () => void;
}) => {
  const [contactClickCount, setContactClickCount] = useState(0);

  const handleContactClick = () => {
    const next = contactClickCount + 1;
    setContactClickCount(next);
    if (next >= 5) {
      setContactClickCount(0);
      if (onContactClick) {
        onContactClick();
      }
    }
    setTimeout(() => setContactClickCount(0), 2000);
  };

  return (
    <footer className="py-20 px-6 border-t border-white/10">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start gap-12">
        <div className="hidden md:block" aria-hidden="true" />
        <div className="grid grid-cols-1 gap-16">
          <div>
            <h4 
              onClick={handleContactClick}
              className="font-bold mb-6 text-sm tracking-widest cursor-pointer select-none hover:text-white transition-colors"
              title="CONTACT"
            >
              CONTACT
            </h4>
            <ul className="space-y-3 text-sm text-white/50">
              <li>상호명 : {settings.company_name || '제로원프로덕션'}</li>
              <li>대표자 : {settings.representative || '유한슬'}</li>
              <li>사업자번호 : {settings.business_number || '574-78-00188'}</li>
              <li>
                이메일 :{' '}
                <a
                  href="mailto:zeroonepro0207@gmail.com"
                  className="hover:text-white transition-colors underline-offset-4 hover:underline"
                >
                  zeroonepro0207@gmail.com
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div className="max-w-7xl mx-auto mt-20 pt-8 border-t border-white/5 text-center text-[10px] text-white/20 tracking-widest">
        © 2026 ZERO ONE PRODUCTION. ALL RIGHTS RESERVED.
      </div>
    </footer>
  );
};

const KakaoFloatingButton = () => {
  return (
    <div className="fixed right-4 sm:right-6 bottom-5 sm:bottom-6 z-50 flex items-center gap-2 sm:gap-2.5">
      <motion.a
        href="http://pf.kakao.com/_VeVTX/chat"
        target="_blank"
        rel="noopener noreferrer"
        initial={{ opacity: 0, x: 8, scale: 0.95 }}
        animate={{ opacity: 1, x: 0, scale: 1 }}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.96 }}
        transition={{ type: 'spring', stiffness: 320, damping: 24, delay: 0.15 }}
        className="relative flex items-center gap-1.5 sm:gap-2 bg-white text-neutral-900 px-2.5 sm:px-3.5 py-2 rounded-full border border-black/10 shadow-[0_8px_24px_rgba(0,0,0,0.35)] hover:shadow-[0_10px_28px_rgba(0,0,0,0.45)] cursor-pointer select-none whitespace-nowrap"
        aria-label="365일 언제든 빠른 답변 - 카카오톡 상담 바로가기"
      >
        <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
        </span>
        <span className="text-[11px] sm:text-xs font-bold tracking-tight leading-none">
          365일 · 언제든 빠른 답변
        </span>
        <span
          aria-hidden="true"
          className="absolute -right-1 top-1/2 -translate-y-1/2 w-2 h-2 bg-white rotate-45 border-t border-r border-black/10"
        />
      </motion.a>
      <motion.a
        href="http://pf.kakao.com/_VeVTX/chat"
        target="_blank"
        rel="noopener noreferrer"
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 350, damping: 20 }}
        className="flex items-center gap-2 bg-[#FEE500] text-[#191919] px-3.5 sm:px-4.5 py-2.5 sm:py-3.5 rounded-full shadow-[0_10px_25px_rgba(0,0,0,0.4)] hover:shadow-[0_12px_30px_rgba(254,229,0,0.45)] cursor-pointer group select-none border border-black/5 shrink-0"
        aria-label="카카오톡 1:1 상담 바로가기"
      >
        <MessageCircle size={20} className="sm:w-[22px] sm:h-[22px] fill-[#191919] text-[#191919] flex-shrink-0" />
        <span className="text-[13.5px] sm:text-[15px] font-bold tracking-tight whitespace-nowrap text-[#191919]">
          카톡 상담
        </span>
      </motion.a>
    </div>
  );
};

// --- Admin Components ---

const getYoutubeThumbnail = (url: string) => {
  const id = getYoutubeId(url);
  if (id) {
    return `https://img.youtube.com/vi/${id}/maxresdefault.jpg`;
  }
  return '';
};

interface AdminPortfolioCardProps {
  item: Portfolio;
  displayRank: number;
  totalInList: number;
  isMainGridItem: boolean;
  orderMode?: 'main' | 'category' | 'general';
  categoriesList: string[];
  onMoveUp: () => void;
  onMoveDown: () => void;
  onSetRank: (newRank: number) => void;
  onUpdatePortfolio: (id: string, updates: Partial<Portfolio>) => void;
  onLinkChange: (id: string, url: string) => void;
  onToggleFeatured: (item: Portfolio) => void;
  onDeletePortfolio: (id: string) => void;
}

const AdminPortfolioCard: React.FC<AdminPortfolioCardProps> = ({
  item,
  displayRank,
  totalInList,
  isMainGridItem,
  orderMode = isMainGridItem ? 'main' : 'general',
  categoriesList,
  onMoveUp,
  onMoveDown,
  onSetRank,
  onUpdatePortfolio,
  onLinkChange,
  onToggleFeatured,
  onDeletePortfolio,
}) => {
  const [orderDraft, setOrderDraft] = useState(String(displayRank));

  useEffect(() => {
    setOrderDraft(String(displayRank));
  }, [displayRank]);

  const commitOrderDraft = () => {
    const parsed = parseInt(orderDraft, 10);
    if (!isNaN(parsed) && parsed !== displayRank) {
      const clamped = Math.max(1, Math.min(totalInList, parsed));
      onSetRank(clamped);
    } else {
      setOrderDraft(String(displayRank));
    }
  };

  const isCategoryMode = orderMode === 'category';
  const isWithinTopNine = (isMainGridItem || isCategoryMode) && displayRank <= 9;
  const isOverflowFeatured = (isMainGridItem || isCategoryMode) && displayRank > 9;
  const selectOptions = item.category && !categoriesList.includes(item.category)
    ? [...categoriesList, item.category]
    : categoriesList;

  return (
    <div
      className={`p-3.5 sm:p-4 rounded-2xl border transition-all ${
        isCategoryMode
          ? isWithinTopNine
            ? 'bg-emerald-500/[0.06] border-emerald-500/50'
            : 'bg-white/[0.04] border-white/15'
          : isWithinTopNine
          ? 'bg-[#0A5C36]/[0.08] border-[#0A5C36]/70'
          : isOverflowFeatured
          ? 'bg-amber-500/[0.04] border-amber-500/40'
          : 'bg-white/[0.04] border-white/10'
      }`}
    >
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3.5">
        {/* Left: Rank Badge & Reorder Controls */}
        <div className="flex md:flex-col items-center justify-between md:justify-center gap-1.5 bg-black/50 border border-white/10 rounded-xl px-3 py-2 md:px-2 md:py-2 md:w-[70px] flex-shrink-0">
          <div
            className={`px-2 py-0.5 rounded-md text-xs font-black tracking-tight whitespace-nowrap ${
              isWithinTopNine
                ? 'bg-[#22c55e] text-black shadow-[0_0_12px_rgba(34,197,94,0.4)]'
                : isOverflowFeatured
                ? 'bg-amber-500 text-black'
                : 'bg-white/10 text-white/70'
            }`}
            title={
              isCategoryMode
                ? `카테고리 내 노출 순번 #${displayRank}`
                : isMainGridItem
                ? `메인 노출 순번 #${displayRank}`
                : `목록 순번 #${displayRank}`
            }
          >
            #{displayRank}
          </div>

          <div className="flex md:flex-col items-center gap-1">
            <button
              type="button"
              onClick={onMoveUp}
              disabled={displayRank <= 1}
              title="순서 위로"
              aria-label="위로 이동"
              className="w-7 h-6 rounded bg-white/5 hover:bg-[#0A5C36] disabled:opacity-25 disabled:hover:bg-white/5 text-white flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronUp size={14} />
            </button>
            <input
              type="number"
              min={1}
              max={totalInList}
              value={orderDraft}
              onChange={(e) => setOrderDraft(e.target.value)}
              onBlur={commitOrderDraft}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.currentTarget.blur();
                }
              }}
              title="순번 직접 입력 후 Enter"
              aria-label="노출 순번 입력"
              className="w-11 h-6 bg-black/80 border border-white/15 focus:border-[#22c55e] rounded text-center text-xs font-bold text-white outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
            <button
              type="button"
              onClick={onMoveDown}
              disabled={displayRank >= totalInList}
              title="순서 아래로"
              aria-label="아래로 이동"
              className="w-7 h-6 rounded bg-white/5 hover:bg-[#0A5C36] disabled:opacity-25 disabled:hover:bg-white/5 text-white flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronDown size={14} />
            </button>
          </div>
        </div>

        {/* Thumbnail Preview */}
        <div className="w-full md:w-44 aspect-video bg-black rounded-xl overflow-hidden border border-white/10 relative flex-shrink-0">
          <PortfolioThumbnail
            videoUrl={item.video_url}
            thumbnail={item.thumbnail}
            alt={item.title}
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute top-2 left-2 flex flex-wrap gap-1 z-10">
            {isCategoryMode ? (
              <span
                className={`px-2 py-0.5 text-[10px] font-bold rounded-full shadow ${
                  displayRank <= 9 ? 'bg-[#22c55e] text-black' : 'bg-amber-500 text-black'
                }`}
              >
                {displayRank <= 9 ? `${item.category} #${displayRank}` : `대기 #${displayRank}`}
              </span>
            ) : (
              item.is_featured === 1 && (
                <span
                  className={`px-2 py-0.5 text-[10px] font-bold rounded-full shadow ${
                    isWithinTopNine ? 'bg-[#0A5C36] text-white' : 'bg-amber-500 text-black'
                  }`}
                >
                  {isWithinTopNine ? `메인 #${displayRank}` : `대기 #${displayRank}`}
                </span>
              )
            )}
            {(item.is_ticker === 1 || item.is_ticker === (true as any)) && (
              <span className="px-2 py-0.5 bg-amber-500/90 text-black text-[10px] font-bold rounded-full shadow">
                롤링
              </span>
            )}
          </div>
        </div>

        {/* Compact Form Controls */}
        <div className="flex-1 min-w-0 space-y-2.5">
          {/* Top Row: Title + Category + Status Toggles + Delete */}
          <div className="flex flex-col xl:flex-row xl:items-center gap-2.5">
            <div className="flex-1 min-w-0 flex flex-col sm:flex-row gap-2">
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[10px] font-bold text-white/35 uppercase tracking-wider">제목</label>
                  {item.video_url && (
                    <button
                      type="button"
                      onClick={async () => {
                        const title = await fetchYoutubeTitle(item.video_url);
                        if (title) {
                          onUpdatePortfolio(item.id, { title });
                        }
                      }}
                      className="text-[10px] text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw size={10} /> 실제 유튜브 제목 적용
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) => onUpdatePortfolio(item.id, { title: e.target.value })}
                  className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-1.5 text-sm focus:border-[#0A5C36] outline-none"
                />
              </div>

              <div className="sm:w-36 flex-shrink-0">
                <label className="text-[10px] font-bold text-white/35 uppercase tracking-wider block mb-1">카테고리</label>
                <select
                  value={item.category}
                  onChange={(e) => onUpdatePortfolio(item.id, { category: e.target.value })}
                  className="w-full bg-[#141414] border border-white/10 rounded-lg px-2.5 py-1.5 text-sm text-white focus:border-[#0A5C36] outline-none"
                >
                  {selectOptions.map((cat) => (
                    <option key={cat} value={cat} className="bg-[#141414] text-white">
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Action Toggles + Delete */}
            <div className="flex items-center gap-1.5 xl:pt-4 flex-wrap">
              <button
                type="button"
                onClick={() => onToggleFeatured(item)}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold transition-all border whitespace-nowrap cursor-pointer ${
                  item.is_featured
                    ? 'bg-[#0A5C36] border-[#0A5C36] text-white shadow-sm'
                    : 'bg-white/5 border-white/10 text-white/45 hover:border-white/30'
                }`}
              >
                <Check size={12} className={item.is_featured ? 'opacity-100' : 'opacity-30'} />
                {item.is_featured ? '메인 9개 노출 중' : '메인 9개 노출'}
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdatePortfolio(item.id, {
                    is_ticker: item.is_ticker === 1 || item.is_ticker === (true as any) ? 0 : 1,
                  })
                }
                className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold transition-all border whitespace-nowrap cursor-pointer ${
                  item.is_ticker === 1 || item.is_ticker === (true as any)
                    ? 'bg-amber-500/20 border-amber-500/80 text-amber-300'
                    : 'bg-white/5 border-white/10 text-white/45 hover:border-white/30'
                }`}
              >
                <Sparkles size={12} />
                {item.is_ticker === 1 || item.is_ticker === (true as any) ? '하단 롤링 노출 중' : '하단 롤링 노출'}
              </button>

              <button
                type="button"
                onClick={() => onDeletePortfolio(item.id)}
                title="삭제"
                aria-label="포트폴리오 삭제"
                className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-all cursor-pointer ml-auto xl:ml-0"
              >
                <Trash2 size={17} />
              </button>
            </div>
          </div>

          {/* Bottom Row: YouTube URL + Compact Description */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <div className="flex items-center gap-2 bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 focus-within:border-[#0A5C36]">
              <span className="text-[10px] font-bold text-white/35 uppercase whitespace-nowrap">유튜브</span>
              <input
                type="text"
                value={item.video_url}
                onChange={(e) => onLinkChange(item.id, e.target.value)}
                placeholder="https://youtube.com/watch?v=... 또는 /shorts/..."
                className="flex-1 min-w-0 bg-transparent text-xs text-white focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2 bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 focus-within:border-[#0A5C36]">
              <span className="text-[10px] font-bold text-white/35 uppercase whitespace-nowrap">설명</span>
              <input
                type="text"
                value={item.description}
                onChange={(e) => onUpdatePortfolio(item.id, { description: e.target.value })}
                placeholder="영상 간단 설명 (선택)"
                className="flex-1 min-w-0 bg-transparent text-xs text-white/85 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const AdminDashboard = ({ 
  settings, 
  portfolios, 
  posts, 
  onUpdateSettings,
  onAddPortfolio,
  onDeletePortfolio,
  onUpdatePortfolio,
  onReorderPortfolios,
  onAddPost,
  onDeletePost
}: { 
  settings: SiteSettings, 
  portfolios: Portfolio[], 
  posts: Post[],
  onUpdateSettings: (s: Partial<SiteSettings>) => void,
  onAddPortfolio: (p: Partial<Portfolio>) => void,
  onDeletePortfolio: (id: string) => void,
  onUpdatePortfolio: (id: string, p: Partial<Portfolio>) => void,
  onReorderPortfolios: (updates: { id: string; order?: number; categoryOrder?: number }[]) => void,
  onAddPost: (p: Partial<Post>) => void,
  onDeletePost: (id: string) => void
}) => {
  const [activeTab, setActiveTab] = useState<'general' | 'portfolio' | 'news'>('general');
  const [portfolioFilter, setPortfolioFilter] = useState<'all' | 'featured' | 'ticker'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [localSettings, setLocalSettings] = useState(settings);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (!isEditing) {
      setLocalSettings(settings);
    }
  }, [settings, isEditing]);

  const handleSaveSettings = () => {
    onUpdateSettings(localSettings);
    setIsEditing(false);
  };

  const handleChange = (updates: Partial<SiteSettings>) => {
    setLocalSettings(prev => ({ ...prev, ...updates }));
    setIsEditing(true);
  };

  const handlePortfolioLinkChange = async (id: string, url: string) => {
    const thumbnail = getYoutubeThumbnail(url);
    onUpdatePortfolio(id, { video_url: url, thumbnail });
    const realTitle = await fetchYoutubeTitle(url);
    if (realTitle) {
      onUpdatePortfolio(id, { title: realTitle });
    }
  };

  const categoriesList = (settings.categories ?? '')
    .split(',')
    .map(c => c.trim())
    .filter(Boolean);

  useEffect(() => {
    if (categoryFilter !== 'ALL' && !categoriesList.includes(categoryFilter)) {
      setCategoryFilter('ALL');
    }
  }, [settings.categories, categoryFilter]);

  const sortGroupByOrder = (list: Portfolio[]) =>
    [...list].sort((a, b) => {
      const oa = typeof a.order === 'number' ? a.order : Number.MAX_SAFE_INTEGER;
      const ob = typeof b.order === 'number' ? b.order : Number.MAX_SAFE_INTEGER;
      if (oa !== ob) return oa - ob;
      return 0;
    });

  const featuredPortfolios = sortGroupByOrder(portfolios.filter(p => p.is_featured === 1));
  const nonFeaturedPortfolios = sortGroupByOrder(portfolios.filter(p => p.is_featured !== 1));
  const tickerPortfolios = sortPortfoliosByOrder(
    portfolios.filter(p => p.is_ticker === 1 || p.is_ticker === (true as any))
  );

  const categoryBaseList =
    portfolioFilter === 'featured'
      ? portfolios.filter(p => p.is_featured === 1)
      : portfolioFilter === 'ticker'
      ? portfolios.filter(p => p.is_ticker === 1 || p.is_ticker === (true as any))
      : portfolios;

  const categoryFilteredPortfolios =
    categoryFilter === 'ALL'
      ? []
      : sortPortfoliosByCategoryOrder(
          categoryBaseList.filter(p => p.category === categoryFilter)
        );

  const reorderList = (list: Portfolio[], fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || toIdx < 0 || toIdx >= list.length) return;
    const next = [...list];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    const updates = next
      .map((p, index) => ({ id: p.id, order: index + 1, prevOrder: p.order }))
      .filter(u => u.order !== u.prevOrder)
      .map(({ id, order }) => ({ id, order }));
    if (updates.length > 0) {
      onReorderPortfolios(updates);
    }
  };

  const reorderCategoryList = (list: Portfolio[], fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || toIdx < 0 || toIdx >= list.length) return;
    const next = [...list];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    const updates = next
      .map((p, index) => ({ id: p.id, categoryOrder: index + 1, prevOrder: p.categoryOrder }))
      .filter(u => u.categoryOrder !== u.prevOrder)
      .map(({ id, categoryOrder }) => ({ id, categoryOrder }));
    if (updates.length > 0) {
      onReorderPortfolios(updates);
    }
  };

  const handleToggleFeatured = (item: Portfolio) => {
    if (item.is_featured === 1) {
      onUpdatePortfolio(item.id, { is_featured: 0 });
    } else {
      const nextOrder = featuredPortfolios.length + 1;
      onUpdatePortfolio(item.id, { is_featured: 1, order: nextOrder });
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] pt-20">
      <div className="max-w-7xl mx-auto px-6 py-12 flex flex-col lg:flex-row gap-12">
        {/* Sidebar */}
        <aside className="w-full lg:w-64 space-y-2">
          <button 
            onClick={() => setActiveTab('general')}
            className={`w-full flex items-center gap-3 px-6 py-4 rounded-2xl transition-all ${activeTab === 'general' ? 'bg-[#0A5C36] text-white' : 'hover:bg-white/5 text-white/50'}`}
          >
            <Settings size={20} />
            <span className="font-bold">기본 설정</span>
          </button>
          <button 
            onClick={() => setActiveTab('portfolio')}
            className={`w-full flex items-center gap-3 px-6 py-4 rounded-2xl transition-all ${activeTab === 'portfolio' ? 'bg-[#0A5C36] text-white' : 'hover:bg-white/5 text-white/50'}`}
          >
            <ImageIcon size={20} />
            <span className="font-bold">포트폴리오 관리</span>
          </button>
          <button 
            onClick={() => setActiveTab('news')}
            className={`w-full flex items-center gap-3 px-6 py-4 rounded-2xl transition-all ${activeTab === 'news' ? 'bg-[#0A5C36] text-white' : 'hover:bg-white/5 text-white/50'}`}
          >
            <FileText size={20} />
            <span className="font-bold">게시글 관리</span>
          </button>
        </aside>

        {/* Content */}
        <main className="flex-1">
          <AnimatePresence mode="wait">
            {activeTab === 'general' && (
              <motion.div 
                key="general"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-3xl font-bold">기본 설정</h2>
                  <button 
                    onClick={handleSaveSettings}
                    className="flex items-center gap-2 px-6 py-3 bg-[#0A5C36] rounded-full font-bold hover:bg-[#0c7042] transition-all"
                  >
                    <Save size={18} /> 저장하기
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <label className="block text-sm font-bold text-white/50 uppercase tracking-widest">사이트 이름</label>
                    <input 
                      type="text" 
                      value={localSettings.site_name}
                      onChange={e => handleChange({ site_name: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-[#0A5C36] outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-4">
                    <label className="block text-sm font-bold text-white/50 uppercase tracking-widest">포인트 컬러</label>
                    <div className="flex gap-4">
                      <input 
                        type="color" 
                        value={localSettings.primary_color}
                        onChange={e => handleChange({ primary_color: e.target.value })}
                        className="w-12 h-12 bg-transparent border-none outline-none cursor-pointer"
                      />
                      <input 
                        type="text" 
                        value={localSettings.primary_color}
                        onChange={e => handleChange({ primary_color: e.target.value })}
                        className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-[#0A5C36] outline-none transition-all"
                      />
                    </div>
                  </div>
                  <div className="md:col-span-2 space-y-4">
                    <label className="block text-sm font-bold text-white/50 uppercase tracking-widest">메인 타이틀 (Hero Title)</label>
                    <textarea 
                      rows={2}
                      value={localSettings.hero_title}
                      onChange={e => handleChange({ hero_title: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-[#0A5C36] outline-none transition-all resize-none"
                    />
                  </div>
                  <div className="md:col-span-2 space-y-4">
                    <label className="block text-sm font-bold text-white/50 uppercase tracking-widest">서브 타이틀 (Hero Subtitle)</label>
                    <textarea 
                      rows={2}
                      value={localSettings.hero_subtitle}
                      onChange={e => handleChange({ hero_subtitle: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-[#0A5C36] outline-none transition-all resize-none"
                    />
                  </div>
                  <div className="space-y-4">
                    <label className="block text-sm font-bold text-white/50 uppercase tracking-widest">문의 이메일</label>
                    <input 
                      type="email" 
                      value={localSettings.contact_email}
                      onChange={e => handleChange({ contact_email: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-[#0A5C36] outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-4">
                    <label className="block text-sm font-bold text-white/50 uppercase tracking-widest">문의 연락처</label>
                    <input 
                      type="text" 
                      value={localSettings.contact_phone}
                      onChange={e => handleChange({ contact_phone: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-[#0A5C36] outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-4">
                    <label className="block text-sm font-bold text-white/50 uppercase tracking-widest">문의 주소</label>
                    <input 
                      type="text" 
                      value={localSettings.contact_address}
                      onChange={e => handleChange({ contact_address: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-[#0A5C36] outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-4">
                    <label className="block text-sm font-bold text-white/50 uppercase tracking-widest">상호명</label>
                    <input 
                      type="text" 
                      value={localSettings.company_name ?? '제로원프로덕션'}
                      onChange={e => handleChange({ company_name: e.target.value })}
                      placeholder="제로원프로덕션"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-[#0A5C36] outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-4">
                    <label className="block text-sm font-bold text-white/50 uppercase tracking-widest">대표자</label>
                    <input 
                      type="text" 
                      value={localSettings.representative ?? '유한슬'}
                      onChange={e => handleChange({ representative: e.target.value })}
                      placeholder="유한슬"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-[#0A5C36] outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-4">
                    <label className="block text-sm font-bold text-white/50 uppercase tracking-widest">사업자번호</label>
                    <input 
                      type="text" 
                      value={localSettings.business_number ?? '574-78-00188'}
                      onChange={e => handleChange({ business_number: e.target.value })}
                      placeholder="574-78-00188"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-[#0A5C36] outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-4">
                    <label className="block text-sm font-bold text-white/50 uppercase tracking-widest">유튜브 URL</label>
                    <input 
                      type="text" 
                      value={localSettings.youtube_url}
                      onChange={e => handleChange({ youtube_url: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-[#0A5C36] outline-none transition-all"
                    />
                  </div>
                  <div className="md:col-span-2 space-y-4">
                    <label className="block text-sm font-bold text-white/50 uppercase tracking-widest">
                      메인 배경 영상 URL (동영상 파일 경로 또는 유튜브 링크)
                    </label>
                    <input 
                      type="text" 
                      value={localSettings.hero_video_url || ''}
                      placeholder="/hero-video.mp4 또는 https://youtube.com/watch?v=..."
                      onChange={e => handleChange({ hero_video_url: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-[#0A5C36] outline-none transition-all font-mono text-sm"
                    />
                    <p className="text-xs text-white/40">
                      * 로컬 영상 파일을 직접 사용하시려면 프로젝트의 <span className="text-[#0A5C36] font-mono font-bold">public/hero-video.mp4</span> 경로에 파일을 넣으시면 자동으로 무한 반복 재생됩니다. 또는 유튜브 링크나 온라인 MP4 링크를 입력하셔도 됩니다.
                    </p>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'portfolio' && (
              <motion.div 
                key="portfolio"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-12"
              >
                {/* Category Management */}
                <div className="p-8 rounded-[2rem] bg-white/5 border border-white/10 space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold">카테고리 관리</h3>
                    <button 
                      onClick={handleSaveSettings}
                      className="flex items-center gap-2 px-4 py-2 bg-[#0A5C36]/20 text-[#0A5C36] rounded-full text-xs font-bold hover:bg-[#0A5C36] hover:text-white transition-all"
                    >
                      <Save size={14} /> 카테고리 저장
                    </button>
                  </div>
                  <div className="space-y-4">
                    <label className="block text-[10px] font-bold text-white/30 uppercase tracking-widest">카테고리 목록 (쉼표로 구분)</label>
                    <input 
                      type="text" 
                      value={localSettings.categories}
                      onChange={e => handleChange({ categories: e.target.value })}
                      placeholder="시술 정보, 트렌드/이슈, 원장님 토크, 리얼 후기"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-[#0A5C36] outline-none transition-all"
                    />
                    <p className="text-[10px] text-white/20 leading-relaxed">
                      * 카테고리를 추가하거나 삭제한 후 반드시 '카테고리 저장' 버튼을 눌러주세요.<br />
                      * 포트폴리오 섹션의 상단 필터 탭에 즉시 반영됩니다.
                    </p>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h2 className="text-3xl font-bold">포트폴리오 관리</h2>
                      <p className="text-white/40 text-sm mt-1">
                        상단 메인 3×3 그리드(<span className="text-[#22c55e] font-bold">최대 9개</span>)와 
                        하단 롤링 영상(<span className="text-amber-400 font-bold">티커</span>)을 구분하여 노출 여부와 순서를 바로 관리할 수 있습니다.
                      </p>
                    </div>
                    <button 
                      onClick={() => onAddPortfolio({
                        title: '새로운 프로젝트',
                        description: '',
                        thumbnail: '',
                        video_url: '',
                        category: categoryFilter !== 'ALL' ? categoryFilter : (categoriesList[0] || '시술 정보'),
                        is_featured: 0,
                        is_ticker: 1,
                        order: portfolios.length + 1
                      })}
                      className="flex items-center gap-2 px-5 py-2.5 bg-[#0A5C36] rounded-full font-bold hover:bg-[#0c7042] transition-all cursor-pointer whitespace-nowrap self-start md:self-auto"
                    >
                      <Plus size={18} /> 추가하기
                    </button>
                  </div>

                  {/* Primary Status Filter Tabs Bar */}
                  <div className="space-y-3 border-b border-white/10 pb-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPortfolioFilter('all')}
                        className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all border cursor-pointer ${
                          portfolioFilter === 'all'
                            ? 'bg-white text-black border-white'
                            : 'bg-white/5 text-white/60 border-white/10 hover:text-white hover:border-white/25'
                        }`}
                      >
                        전체 보기 ({portfolios.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setPortfolioFilter('featured')}
                        className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all border cursor-pointer ${
                          portfolioFilter === 'featured'
                            ? 'bg-[#0A5C36] text-white border-[#22c55e] shadow-[0_0_15px_rgba(34,197,94,0.25)]'
                            : 'bg-white/5 text-white/60 border-white/10 hover:text-white hover:border-white/25'
                        }`}
                      >
                        메인 9개 노출 중 (현재 {featuredPortfolios.length}/9개)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPortfolioFilter('ticker')}
                        className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all border cursor-pointer ${
                          portfolioFilter === 'ticker'
                            ? 'bg-amber-500 text-black border-amber-400'
                            : 'bg-white/5 text-white/60 border-white/10 hover:text-white hover:border-white/25'
                        }`}
                      >
                        하단 롤링 노출 중 ({tickerPortfolios.length})
                      </button>
                    </div>

                    {/* Dynamic Category Filter Bar (synced with '카테고리 관리') */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[11px] font-bold text-white/40 mr-1 whitespace-nowrap">
                        카테고리별 순서:
                      </span>
                      <button
                        type="button"
                        onClick={() => setCategoryFilter('ALL')}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all border cursor-pointer ${
                          categoryFilter === 'ALL'
                            ? 'bg-white/15 text-white border-white/40'
                            : 'bg-white/[0.03] text-white/50 border-white/10 hover:text-white hover:border-white/25'
                        }`}
                      >
                        전체 카테고리
                      </button>
                      {categoriesList.map((cat) => {
                        const countInCat = categoryBaseList.filter(p => p.category === cat).length;
                        const isSelected = categoryFilter === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setCategoryFilter(cat)}
                            className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all border cursor-pointer ${
                              isSelected
                                ? 'bg-[#22c55e] text-black border-[#22c55e] shadow-[0_0_12px_rgba(34,197,94,0.3)]'
                                : 'bg-white/[0.03] text-white/60 border-white/10 hover:text-white hover:border-white/25'
                            }`}
                          >
                            {cat} ({countInCat})
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {categoryFilter === 'ALL' && featuredPortfolios.length > 9 && (
                    <div className="px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-medium">
                      * 현재 '메인 9개 노출'이 {featuredPortfolios.length}개 선택되어 있습니다. 실제 홈페이지 상단 3×3 그리드에는 순번 #1 ~ #9까지 9개만 노출됩니다.
                    </div>
                  )}

                  {/* Category-Specific Ordering View */}
                  {categoryFilter !== 'ALL' ? (
                    <div className="space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
                        <div className="flex items-center gap-2.5">
                          <span className="w-2 h-2 rounded-full bg-[#22c55e] shadow-[0_0_8px_#22c55e]" />
                          <h3 className="text-base font-bold text-white">
                            [{categoryFilter}] 카테고리 내 노출 순서 ({categoryFilteredPortfolios.length}개)
                          </h3>
                        </div>
                        <span className="text-xs text-emerald-300/80">
                          ▲ / ▼ 또는 순번 입력 시 해당 카테고리 탭 순서(#1~#9 노출)가 저장됩니다
                        </span>
                      </div>

                      {categoryFilteredPortfolios.length > 0 ? (
                        <div className="space-y-3">
                          {categoryFilteredPortfolios.map((item, idx) => (
                            <AdminPortfolioCard
                              key={item.id}
                              item={item}
                              displayRank={idx + 1}
                              totalInList={categoryFilteredPortfolios.length}
                              isMainGridItem={item.is_featured === 1}
                              orderMode="category"
                              categoriesList={categoriesList}
                              onMoveUp={() => reorderCategoryList(categoryFilteredPortfolios, idx, idx - 1)}
                              onMoveDown={() => reorderCategoryList(categoryFilteredPortfolios, idx, idx + 1)}
                              onSetRank={(rank) => reorderCategoryList(categoryFilteredPortfolios, idx, rank - 1)}
                              onUpdatePortfolio={onUpdatePortfolio}
                              onLinkChange={handlePortfolioLinkChange}
                              onToggleFeatured={handleToggleFeatured}
                              onDeletePortfolio={onDeletePortfolio}
                            />
                          ))}
                        </div>
                      ) : (
                        <div className="py-12 rounded-2xl bg-white/[0.02] border border-dashed border-white/10 text-center text-white/40 text-sm">
                          [{categoryFilter}] 카테고리에 해당하는 영상이 없습니다.
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      {/* Filtered Views (All Categories) */}
                      {portfolioFilter === 'all' && (
                        <div className="space-y-8">
                          {/* Section 1: Main 3x3 Grid Featured List */}
                          <div className="space-y-3">
                            <div className="flex items-center justify-between px-1">
                              <div className="flex items-center gap-2.5">
                                <span className="w-2 h-2 rounded-full bg-[#22c55e] shadow-[0_0_8px_#22c55e]" />
                                <h3 className="text-base font-bold text-white">
                                  메인 3×3 그리드 노출 목록 ({Math.min(featuredPortfolios.length, 9)}/9)
                                </h3>
                              </div>
                              <span className="text-xs text-white/40">▲ / ▼ 버튼 또는 숫자 입력으로 즉시 순서 변경</span>
                            </div>

                            {featuredPortfolios.length > 0 ? (
                              <div className="space-y-3">
                                {featuredPortfolios.map((item, idx) => (
                                  <AdminPortfolioCard
                                    key={item.id}
                                    item={item}
                                    displayRank={idx + 1}
                                    totalInList={featuredPortfolios.length}
                                    isMainGridItem={true}
                                    orderMode="main"
                                    categoriesList={categoriesList}
                                    onMoveUp={() => reorderList(featuredPortfolios, idx, idx - 1)}
                                    onMoveDown={() => reorderList(featuredPortfolios, idx, idx + 1)}
                                    onSetRank={(rank) => reorderList(featuredPortfolios, idx, rank - 1)}
                                    onUpdatePortfolio={onUpdatePortfolio}
                                    onLinkChange={handlePortfolioLinkChange}
                                    onToggleFeatured={handleToggleFeatured}
                                    onDeletePortfolio={onDeletePortfolio}
                                  />
                                ))}
                              </div>
                            ) : (
                              <div className="py-8 px-4 rounded-2xl bg-white/[0.02] border border-dashed border-white/10 text-center text-white/40 text-sm">
                                메인 9개 노출로 선택된 영상이 없습니다. 아래 목록에서 '메인 9개 노출' 버튼을 눌러 지정해주세요.
                              </div>
                            )}
                          </div>

                          {/* Section 2: Non-Featured / Rolling-Only List */}
                          <div className="space-y-3 pt-2 border-t border-white/10">
                            <div className="flex items-center justify-between px-1">
                              <div className="flex items-center gap-2.5">
                                <span className="w-2 h-2 rounded-full bg-white/40" />
                                <h3 className="text-base font-bold text-white/80">
                                  일반 / 하단 롤링 전용 목록 ({nonFeaturedPortfolios.length})
                                </h3>
                              </div>
                            </div>

                            {nonFeaturedPortfolios.length > 0 ? (
                              <div className="space-y-3">
                                {nonFeaturedPortfolios.map((item, idx) => (
                                  <AdminPortfolioCard
                                    key={item.id}
                                    item={item}
                                    displayRank={idx + 1}
                                    totalInList={nonFeaturedPortfolios.length}
                                    isMainGridItem={false}
                                    orderMode="general"
                                    categoriesList={categoriesList}
                                    onMoveUp={() => reorderList(nonFeaturedPortfolios, idx, idx - 1)}
                                    onMoveDown={() => reorderList(nonFeaturedPortfolios, idx, idx + 1)}
                                    onSetRank={(rank) => reorderList(nonFeaturedPortfolios, idx, rank - 1)}
                                    onUpdatePortfolio={onUpdatePortfolio}
                                    onLinkChange={handlePortfolioLinkChange}
                                    onToggleFeatured={handleToggleFeatured}
                                    onDeletePortfolio={onDeletePortfolio}
                                  />
                                ))}
                              </div>
                            ) : (
                              <div className="py-6 px-4 rounded-2xl bg-white/[0.02] border border-dashed border-white/10 text-center text-white/40 text-sm">
                                그 외 등록된 영상이 없습니다.
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {portfolioFilter === 'featured' && (
                        <div className="space-y-3">
                          {featuredPortfolios.length > 0 ? (
                            featuredPortfolios.map((item, idx) => (
                              <AdminPortfolioCard
                                key={item.id}
                                item={item}
                                displayRank={idx + 1}
                                totalInList={featuredPortfolios.length}
                                isMainGridItem={true}
                                orderMode="main"
                                categoriesList={categoriesList}
                                onMoveUp={() => reorderList(featuredPortfolios, idx, idx - 1)}
                                onMoveDown={() => reorderList(featuredPortfolios, idx, idx + 1)}
                                onSetRank={(rank) => reorderList(featuredPortfolios, idx, rank - 1)}
                                onUpdatePortfolio={onUpdatePortfolio}
                                onLinkChange={handlePortfolioLinkChange}
                                onToggleFeatured={handleToggleFeatured}
                                onDeletePortfolio={onDeletePortfolio}
                              />
                            ))
                          ) : (
                            <div className="py-12 rounded-2xl bg-white/[0.02] border border-dashed border-white/10 text-center text-white/40 text-sm">
                              메인 9개 노출 중인 영상이 없습니다.
                            </div>
                          )}
                        </div>
                      )}

                      {portfolioFilter === 'ticker' && (
                        <div className="space-y-3">
                          {tickerPortfolios.length > 0 ? (
                            tickerPortfolios.map((item, idx) => (
                              <AdminPortfolioCard
                                key={item.id}
                                item={item}
                                displayRank={idx + 1}
                                totalInList={tickerPortfolios.length}
                                isMainGridItem={item.is_featured === 1}
                                orderMode="general"
                                categoriesList={categoriesList}
                                onMoveUp={() => reorderList(tickerPortfolios, idx, idx - 1)}
                                onMoveDown={() => reorderList(tickerPortfolios, idx, idx + 1)}
                                onSetRank={(rank) => reorderList(tickerPortfolios, idx, rank - 1)}
                                onUpdatePortfolio={onUpdatePortfolio}
                                onLinkChange={handlePortfolioLinkChange}
                                onToggleFeatured={handleToggleFeatured}
                                onDeletePortfolio={onDeletePortfolio}
                              />
                            ))
                          ) : (
                            <div className="py-12 rounded-2xl bg-white/[0.02] border border-dashed border-white/10 text-center text-white/40 text-sm">
                              하단 롤링 노출 중인 영상이 없습니다.
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </motion.div>
            )}

            {activeTab === 'news' && (
              <motion.div 
                key="news"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-3xl font-bold">게시글 관리</h2>
                  <button 
                    onClick={() => onAddPost({
                      title: '새로운 공지사항',
                      content: '내용을 입력하세요.',
                      author: '관리자'
                    })}
                    className="flex items-center gap-2 px-6 py-3 bg-[#0A5C36] rounded-full font-bold hover:bg-[#0c7042] transition-all"
                  >
                    <Plus size={18} /> 작성하기
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  {posts.map(post => (
                    <div key={post.id} className="p-6 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between">
                      <div>
                        <h4 className="font-bold text-lg mb-1">{post.title}</h4>
                        <p className="text-white/40 text-sm">
                          {post.created_at instanceof Timestamp 
                            ? post.created_at.toDate().toLocaleDateString() 
                            : new Date(post.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <button 
                        onClick={() => onDeletePost(post.id)}
                        className="p-3 text-red-500 hover:bg-red-500/10 rounded-xl transition-all"
                      >
                        <Trash2 size={20} />
                      </button>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<{ planKey: PlanKey; nonce: number } | null>(null);
  const [settings, setSettings] = useState<SiteSettings>({
    site_name: "제로원프로덕션",
    company_name: "제로원프로덕션",
    representative: "유한슬",
    business_number: "574-78-00188",
    hero_title: "세상을 바꾸는 단 하나의 영상\n제로원프로덕션",
    hero_subtitle: "최고의 퀄리티로 당신의 브랜드 가치를 높여드립니다.",
    hero_video_url: "/hero-video.mp4",
    primary_color: "#0A5C36",
    bg_color: "#000000",
    contact_email: "contact@zeroone.pro",
    contact_phone: "010-7788-9757",
    contact_address: "서울특별시 마포구 월드컵북로 179, 208호",
    youtube_url: "https://youtube.com/@zeroone",
    instagram_url: "https://instagram.com/zeroone",
    categories: "시술 정보,트렌드/이슈,원장님 토크,리얼 후기"
  });
  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdminAccess, setShowAdminAccess] = useState(false);

  useEffect(() => {
    // Check URL for ?admin or pathname /admin
    const params = new URLSearchParams(window.location.search);
    if (params.has('admin') || window.location.pathname === '/admin') {
      setShowAdminAccess(true);
      setIsAdmin(true);
    }

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setUser(user);
      // If already logged in as admin, always show access
      if (user?.email === 'zeroonepro0207@gmail.com') {
        setShowAdminAccess(true);
      }
    });

    const isAdminUser = (u: User | null) => u?.email === 'zeroonepro0207@gmail.com';

    console.log("Current Domain for Firebase Auth:", window.location.hostname);

    // Real-time settings
    const unsubscribeSettings = onSnapshot(doc(db, 'settings', 'site'), (docSnap) => {
      if (docSnap.exists()) {
        setSettings(docSnap.data() as SiteSettings);
      } else if (isAdminUser(auth.currentUser)) {
        // Seed initial settings if missing AND user is admin
        setDoc(doc(db, 'settings', 'site'), settings).catch(err => handleFirestoreError(err, OperationType.WRITE, 'settings/site'));
      }
    }, (err) => handleFirestoreError(err, OperationType.GET, 'settings/site'));

    // Real-time portfolios
    const qPortfolios = query(collection(db, 'portfolios'), orderBy('created_at', 'desc'));
    const unsubscribePortfolios = onSnapshot(qPortfolios, (snapshot) => {
      const items = snapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data() 
      })) as Portfolio[];
      setPortfolios(items);
      
      // Seed initial portfolios if empty AND user is admin
      if (items.length === 0 && isAdminUser(auth.currentUser)) {
        const initialPortfolios = DEFAULT_PORTFOLIOS.map((p, idx) => ({
          title: p.title,
          description: p.description,
          thumbnail: p.thumbnail,
          video_url: p.video_url,
          category: p.category || '시술 정보',
          is_featured: p.is_featured,
          is_ticker: p.is_ticker || 1,
          order: idx + 1,
          created_at: serverTimestamp()
        }));
        initialPortfolios.forEach(p => addDoc(collection(db, 'portfolios'), p).catch(err => handleFirestoreError(err, OperationType.CREATE, 'portfolios')));
      }
    }, (err) => handleFirestoreError(err, OperationType.GET, 'portfolios'));

    // Real-time posts
    const qPosts = query(collection(db, 'posts'), orderBy('created_at', 'desc'));
    const unsubscribePosts = onSnapshot(qPosts, (snapshot) => {
      const items = snapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data() 
      })) as Post[];
      setPosts(items);
      setLoading(false);
    }, (err) => handleFirestoreError(err, OperationType.GET, 'posts'));

    return () => {
      unsubscribeAuth();
      unsubscribeSettings();
      unsubscribePortfolios();
      unsubscribePosts();
    };
  }, []);

  const handleUpdateSettings = async (updates: Partial<SiteSettings>) => {
    try {
      await updateDoc(doc(db, 'settings', 'site'), updates);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'settings/site');
    }
  };

  const handleAddPortfolio = async (portfolio: Partial<Portfolio>) => {
    try {
      await addDoc(collection(db, 'portfolios'), {
        ...portfolio,
        created_at: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'portfolios');
    }
  };

  const handleDeletePortfolio = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'portfolios', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `portfolios/${id}`);
    }
  };

  const handleUpdatePortfolio = async (id: string, updates: Partial<Portfolio>) => {
    try {
      await updateDoc(doc(db, 'portfolios', id), updates);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `portfolios/${id}`);
    }
  };

  const handleReorderPortfolios = async (
    updates: { id: string; order?: number; categoryOrder?: number }[]
  ) => {
    try {
      const batch = writeBatch(db);
      updates.forEach(({ id, ...fields }) => {
        batch.update(doc(db, 'portfolios', id), fields);
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'portfolios');
    }
  };

  const handleAddPost = async (post: Partial<Post>) => {
    try {
      await addDoc(collection(db, 'posts'), {
        ...post,
        created_at: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'posts');
    }
  };

  const handleDeletePost = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'posts', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `posts/${id}`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-[#0A5C36] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-black text-white font-sans selection:bg-[#0A5C36] selection:text-white">
        <Navbar 
          onAdminClick={() => setIsAdmin(!isAdmin)} 
          isAdmin={isAdmin}
          showAdminAccess={showAdminAccess}
        />
        
        <main>
          {isAdmin ? (
            user ? (
              user.email === 'zeroonepro0207@gmail.com' ? (
                <AdminDashboard 
                  settings={settings}
                  portfolios={portfolios}
                  posts={posts}
                  onUpdateSettings={handleUpdateSettings}
                  onAddPortfolio={handleAddPortfolio}
                  onDeletePortfolio={handleDeletePortfolio}
                  onUpdatePortfolio={handleUpdatePortfolio}
                  onReorderPortfolios={handleReorderPortfolios}
                  onAddPost={handleAddPost}
                  onDeletePost={handleDeletePost}
                />
              ) : (
                <div className="min-h-screen flex items-center justify-center p-6">
                  <div className="max-w-md w-full p-12 rounded-[2.5rem] bg-white/5 border border-white/10 backdrop-blur-xl text-center">
                    <div className="w-20 h-20 bg-red-500/20 rounded-3xl flex items-center justify-center mx-auto mb-8">
                      <AlertCircle size={40} className="text-red-500" />
                    </div>
                    <h2 className="text-3xl font-bold mb-4 tracking-tight">접근 거부</h2>
                    <p className="text-white/40 mb-10 leading-relaxed">
                      관리자 권한이 없는 계정입니다.<br />({user.email})
                    </p>
                    <div className="flex flex-col gap-4">
                      <button 
                        onClick={() => auth.signOut()}
                        className="w-full py-4 bg-white/10 text-white font-bold rounded-2xl hover:bg-white/20 transition-all"
                      >
                        다른 계정으로 로그인
                      </button>
                      <button 
                        onClick={() => setIsAdmin(false)}
                        className="w-full py-4 text-white/40 font-bold rounded-2xl hover:text-white transition-all"
                      >
                        홈으로 돌아가기
                      </button>
                    </div>
                  </div>
                </div>
              )
            ) : (
              <div className="min-h-screen flex items-center justify-center p-6">
                <div className="max-w-md w-full p-12 rounded-[2.5rem] bg-white/5 border border-white/10 backdrop-blur-xl text-center">
                  <div className="w-20 h-20 bg-[#0A5C36]/20 rounded-3xl flex items-center justify-center mx-auto mb-8">
                    <LayoutDashboard size={40} className="text-[#0A5C36]" />
                  </div>
                  <h2 className="text-3xl font-bold mb-4 tracking-tight">관리자 로그인</h2>
                  <p className="text-white/40 mb-10 leading-relaxed">
                    포트폴리오와 사이트 설정을 관리하려면<br />로그인이 필요합니다.
                    <br />
                    <span className="text-[10px] mt-2 block text-white/20">
                      * 배포 환경에서 로그인이 되지 않을 경우, Firebase 콘솔의 '승인된 도메인'에 현재 URL이 등록되어 있는지 확인해주세요.
                    </span>
                  </p>
                  <button 
                    onClick={async () => {
                      try {
                        await signInWithGoogle();
                      } catch (error: any) {
                        console.error("Login failed:", error);
                        alert(`로그인에 실패했습니다: ${error.message || '알 수 없는 오류'}\n\n브라우저의 팝업 차단 설정을 확인하거나, Firebase 콘솔에서 현재 도메인이 승인되었는지 확인해주세요.`);
                      }
                    }}
                    className="w-full py-5 bg-white text-black font-bold rounded-2xl hover:bg-white/90 transition-all flex items-center justify-center gap-3"
                  >
                    <LogIn size={20} /> 구글로 로그인하기
                  </button>
                </div>
              </div>
            )
          ) : (
            <>
              <Hero settings={settings} />
              <TrackRecordSection />
              <section id="services" className="pt-16 pb-24 sm:pt-20 sm:pb-32 px-4 sm:px-6 border-b border-white/5">
                <div className="max-w-7xl mx-auto">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-7 lg:gap-8">
                    {[
                      {
                        num: '01',
                        icon: Stethoscope,
                        title: '병원 유튜브',
                        description: '병원 전문 브랜딩을 위한 유튜브 채널 기획부터 촬영, 편집까지. 신뢰감을 주는 고퀄리티 의료 콘텐츠를 제작합니다.',
                        tags: ['#채널기획·브랜딩', '#롱폼·숏폼', '#의료법심의준수'],
                      },
                      {
                        num: '02',
                        icon: Building2,
                        title: '기관·기업 유튜브',
                        description: '브랜드와 기관의 메시지를 신뢰감 있게 전달하는 맞춤형 유튜브 채널을 기획부터 촬영·편집까지 운영합니다. 타깃에 최적화된 고퀄리티 콘텐츠로 브랜드 가치를 극대화합니다.',
                        tags: ['#채널기획·운영', '#기업브랜딩', '#4K고화질촬영'],
                      },
                      {
                        num: '03',
                        icon: GraduationCap,
                        title: '온라인 강의영상',
                        description: '전달력을 높이는 깔끔한 편집과 자막 디자인으로 학습 효율을 극대화하는 전문 교육 및 강의 영상을 제작합니다.',
                        tags: ['#모션자막디자인', '#멀티캠촬영', '#고음질수음'],
                      },
                    ].map((service) => {
                      const IconComponent = service.icon;
                      return (
                        <div
                          key={service.num}
                          className="service-card relative overflow-hidden bg-zinc-900/60 backdrop-blur-md border border-white/10 rounded-2xl p-7 sm:p-8 flex flex-col justify-between group"
                        >
                          {/* Subtle Top-Right Number Watermark */}
                          <span
                            aria-hidden="true"
                            className="absolute top-4 right-6 text-6xl sm:text-7xl font-black tracking-tighter text-white/[0.04] select-none pointer-events-none leading-none"
                          >
                            {service.num}
                          </span>

                          <div className="relative z-10 space-y-5">
                            {/* Jewel-like Icon Box */}
                            <div className="service-card-icon w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-gradient-to-br from-[#22c55e]/20 via-[#0A5C36]/25 to-emerald-950/60 border border-green-500/30 flex items-center justify-center text-[#4ade80] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_20px_rgba(34,197,94,0.12)]">
                              <IconComponent size={28} className="sm:w-[30px] sm:h-[30px]" />
                            </div>

                            <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight break-keep">
                              {service.title}
                            </h3>

                            <p className="text-neutral-300/80 text-[14.5px] sm:text-[15px] leading-relaxed break-keep">
                              {service.description}
                            </p>
                          </div>

                          {/* Bottom Core Keyword Tags */}
                          <div className="relative z-10 border-t border-white/10 pt-5 mt-7 flex flex-wrap gap-2">
                            {service.tags.map((tag) => (
                              <span
                                key={tag}
                                className="bg-white/5 border border-white/10 text-xs text-neutral-300 rounded-full px-3 py-1 whitespace-nowrap"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
              <PortfolioGrid portfolios={portfolios} settings={settings} />
              <PricingSection onSelectPlan={(planKey) => {
                setSelectedPlan({ planKey, nonce: Date.now() });
                setTimeout(() => {
                  const element = document.getElementById('contact');
                  if (element) {
                    element.scrollIntoView({ behavior: 'smooth' });
                  }
                }, 50);
              }} />
              <ContactSection settings={settings} selectedPlanTrigger={selectedPlan} />
            </>
          )}
        </main>

        <Footer 
          settings={settings} 
          onContactClick={() => {
            setShowAdminAccess(true);
            setIsAdmin(true);
          }}
        />

        {!isAdmin && <KakaoFloatingButton />}
      </div>
    </ErrorBoundary>
  );
}
