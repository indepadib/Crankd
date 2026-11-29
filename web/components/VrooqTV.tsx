'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthProvider';
import { 
    Heart, 
    MessageCircle, 
    Share2, 
    ChevronUp, 
    ChevronDown, 
    Send, 
    Play, 
    Pause, 
    Volume2, 
    VolumeX,
    X,
} from 'lucide-react';

export function VrooqTV() {
    const { user, loading, recovering } = useAuth();
    if (loading || recovering) return <p role="status" className="py-12 text-center text-sm text-zinc-400">Chargement de VROOQ TV…</p>;
    return <VideoFeed key={user?.id || 'guest'} />;
}

// Remount on identity change so private likes and unfinished drafts cannot cross accounts.
function VideoFeed() {
    const { user } = useAuth();
    const [videoStack, setVideoStack] = useState<any[]>([]);
    const [activeIdx, setActiveIdx] = useState(0);
    const [isPlaying, setIsPlaying] = useState(true);
    const [isMuted, setIsMuted] = useState(true);
    const [videoError, setVideoError] = useState(false);
    const [feedStatus, setFeedStatus] = useState<'loading' | 'ready' | 'error'>('loading');
    const [retryCount, setRetryCount] = useState(0);

    // Track user-liked status per video
    const [likedVideos, setLikedVideos] = useState<Record<string, boolean>>({});
    const [likeStatus, setLikeStatus] = useState<'loading' | 'ready' | 'error'>('loading');
    const [likeRetry, setLikeRetry] = useState(0);
    const [likeMessage, setLikeMessage] = useState('');
    const likeLock = useRef(false);
    // Local comments state per video
    const [videoComments, setVideoComments] = useState<Record<string, any[]>>({});
    const [commentInput, setCommentInput] = useState('');
    const [commentLoad, setCommentLoad] = useState<{ postId: string; status: 'loading' | 'ready' | 'error' } | null>(null);
    const [commentRetry, setCommentRetry] = useState(0);
    const [commentSending, setCommentSending] = useState(false);
    const commentSendLock = useRef(false);
    const [commentSendError, setCommentSendError] = useState<{ postId: string; message: string } | null>(null);

    // UI overlays
    const [showComments, setShowComments] = useState(false);
    const [likeExplosion, setLikeExplosion] = useState(false);

    // Ref for HTML video element
    const videoRef = useRef<HTMLVideoElement | null>(null);

    const activeVideo = videoStack[activeIdx] || null;
    const activeVideoId = activeVideo?.id;
    const activeVideoUrl = activeVideo?.url;
    const videoIdsKey = videoStack.map(v => v.id).join(',');
    const draftRevision = useRef(0);

    useEffect(() => {
        let cancelled = false;
        const fetchReels = async () => {
            setFeedStatus('loading');
            let dbVideos: any[] = [];
            try {
                // Fetch videos from Supabase
                const { data, error } = await supabase
                    .from('posts')
                    .select('*, author:profiles(username, avatar_url)')
                    .eq('content_type', 'video')
                    .order('created_at', { ascending: false })
                    .limit(30);
                if (error) throw error;
                if (data) {
                    dbVideos = data;
                }
            } catch (err) {
                console.warn('Failed to fetch video posts from database:', err);
                if (!cancelled) setFeedStatus('error');
                return;
            }

            const formatted = dbVideos.map(post => {
                let description = '';
                if (post.body) {
                    try {
                        const parsed = JSON.parse(post.body);
                        description = parsed.text || post.body;
                    } catch (e) {
                        description = post.body;
                    }
                }
                const username = post.author?.username || post.author_username || 'Driver';
                const cleanUsername = username.startsWith('@') ? username.slice(1) : username;

                return {
                    id: post.id,
                    title: post.title || 'Vrooq Clip',
                    description: description,
                    url: post.image_url || '',
                    tags: Array.isArray(post.tags) ? post.tags : [],
                    author: {
                        username: cleanUsername,
                        avatar: cleanUsername.substring(0, 2).toUpperCase()
                    },
                    likes: post.like_count || 0,
                    comments: post.comment_count || 0,
                    marketplaceItem: null
                };
            });

            if (cancelled) return;
            setVideoStack(formatted.filter(item => Boolean(item.url)));
            setActiveIdx(0);
            setFeedStatus('ready');
        };

        void fetchReels();
        return () => { cancelled = true; };
    }, [retryCount]);

    useEffect(() => {
        if (!user?.id || !videoIdsKey) {
            setLikedVideos({});
            setLikeStatus('ready');
            return;
        }
        let cancelled = false;
        setLikeStatus('loading');
        const loadLikes = async () => {
            try {
                const { data, error } = await supabase.from('post_interactions')
                    .select('post_id')
                    .eq('user_id', user.id)
                    .eq('interaction_type', 'like')
                    .in('post_id', videoIdsKey.split(','));
                if (cancelled) return;
                if (error) throw error;
                setLikedVideos(Object.fromEntries((data || []).map(row => [row.post_id, true])));
                setLikeStatus('ready');
            } catch {
                if (!cancelled) setLikeStatus('error');
            }
        };
        void loadLikes();
        return () => { cancelled = true; };
    }, [user?.id, videoIdsKey, likeRetry]);

    useEffect(() => {
        setVideoError(false);
        const video = videoRef.current;
        if (!video) return;
        let cancelled = false;
        video.load();
        const shouldAutoplay = !document.hidden && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (shouldAutoplay) {
            void video.play().then(() => { if (!cancelled) setIsPlaying(true); }).catch(() => { if (!cancelled) setIsPlaying(false); });
        } else {
            video.pause();
            setIsPlaying(false);
        }
        setShowComments(false);
        return () => { cancelled = true; };
    }, [activeVideoId, activeVideoUrl]);

    useEffect(() => {
        const pauseWhenHidden = () => {
            if (document.hidden) {
                videoRef.current?.pause();
                setIsPlaying(false);
            }
        };
        document.addEventListener('visibilitychange', pauseWhenHidden);
        return () => document.removeEventListener('visibilitychange', pauseWhenHidden);
    }, []);

    useEffect(() => {
        ++draftRevision.current;
        setCommentInput('');
        setCommentSendError(null);
        setLikeMessage('');
    }, [activeVideo?.id]);

    useEffect(() => {
        if (!showComments || !activeVideo?.id) return;
        const postId = activeVideo.id;
        let cancelled = false;
        setCommentLoad({ postId, status: 'loading' });
        const loadComments = async () => {
            try {
                const { data, error } = await supabase.from('post_comments')
                    .select('id,author_username,comment_text,created_at')
                    .eq('post_id', postId)
                    .order('created_at', { ascending: false });
                if (cancelled) return;
                if (error) throw error;
                setVideoComments(prev => ({
                    ...prev,
                    [postId]: (data || []).map(row => ({
                        id: row.id,
                        username: '@' + (row.author_username || 'membre').replace(/^@/, ''),
                        text: row.comment_text,
                        created_at: row.created_at
                    }))
                }));
                setCommentLoad({ postId, status: 'ready' });
            } catch {
                if (!cancelled) setCommentLoad({ postId, status: 'error' });
            }
        };
        void loadComments();
        return () => { cancelled = true; };
    }, [showComments, activeVideo?.id, commentRetry]);

    const commentsReady = Boolean(activeVideo && commentLoad?.postId === activeVideo.id && commentLoad?.status === 'ready');

    const togglePlayback = () => {
        if (!videoRef.current) return;
        if (isPlaying) {
            videoRef.current.pause();
            setIsPlaying(false);
        } else {
            videoRef.current.play().then(() => {
                setVideoError(false);
                setIsPlaying(true);
            }).catch(() => setIsPlaying(false));
        }
    };

    const handleNext = () => {
        if (videoStack.length === 0) return;
        ++draftRevision.current;
        setActiveIdx(prev => (prev + 1) % videoStack.length);
    };

    const handleBack = () => {
        if (videoStack.length === 0) return;
        ++draftRevision.current;
        setActiveIdx(prev => (prev - 1 + videoStack.length) % videoStack.length);
    };

    const [likePending, setLikePending] = useState(false);

    const handleLike = async () => {
        if (!activeVideo || likeLock.current || likeStatus !== 'ready') return;
        if (!user?.id) {
            setLikeMessage('Connecte-toi pour aimer cette vidéo.');
            return;
        }
        const id = activeVideo.id;
        const wasLiked = Boolean(likedVideos[id]);
        likeLock.current = true;
        setLikePending(true);
        setLikeMessage('');
        try {
            if (wasLiked) {
                const { error } = await supabase.from('post_interactions')
                    .delete().eq('post_id', id).eq('user_id', user.id)
                    .eq('interaction_type', 'like');
                if (error) throw error;
            } else {
                const { error } = await supabase.from('post_interactions')
                    .insert({ post_id: id, user_id: user.id, interaction_type: 'like' });
                if (error) throw error;
            }
            setLikedVideos(prev => ({ ...prev, [id]: !wasLiked }));
            if (!wasLiked) {
                setLikeExplosion(true);
                setTimeout(() => setLikeExplosion(false), 800);
            }
            const { data: refreshed } = await supabase.from('posts')
                .select('like_count').eq('id', id).single();
            if (refreshed) {
                setVideoStack(prev => prev.map(v => v.id === id
                    ? { ...v, likes: refreshed.like_count ?? v.likes } : v));
            }
        } catch {
            setLikeMessage('Enregistrement non confirmé. Vérifie ton like avant de réessayer.');
            setLikeStatus('error');
        } finally {
            likeLock.current = false;
            setLikePending(false);
        }
    };

    const getCommentsList = () => {
        if (!activeVideo) return [];
        
        // 1. If in videoComments state, return it
        if (videoComments[activeVideo.id]) {
            return videoComments[activeVideo.id];
        }

        return [];
    };

    const handleSendComment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!commentInput.trim() || !activeVideo || !user || !commentsReady || commentSendLock.current) return;
        const text = commentInput.trim();
        const postId = activeVideo.id;
        const revision = draftRevision.current;
        if (text.length > 2000) {
            setCommentSendError({ postId, message: 'Le commentaire ne doit pas dépasser 2 000 caractères.' });
            return;
        }
        commentSendLock.current = true;
        setCommentSending(true);
        setCommentSendError(null);
        try {
            const { data: profile, error: profileError } = await supabase.from('profiles').select('username').eq('id', user.id).single();
            if (profileError || !profile?.username) throw new Error('Profil indisponible');
            const { data, error } = await supabase.from('post_comments').insert({
                post_id: postId,
                author_id: user.id,
                author_username: profile.username,
                comment_text: text
            }).select('id,author_username,comment_text,created_at').single();
            if (error || !data) throw new Error('Commentaire non confirmé');
            setVideoComments(prev => ({
                ...prev,
                [postId]: [{
                    id: data.id,
                    username: '@' + data.author_username.replace(/^@/, ''),
                    text: data.comment_text,
                    created_at: data.created_at
                }, ...(prev[postId] || []).filter(row => row.id !== data.id)]
            }));
            setVideoStack(prev => prev.map(v => v.id === postId
                ? { ...v, comments: v.comments + 1 } : v));
            if (draftRevision.current === revision) setCommentInput(prev => prev.trim() === text ? '' : prev);
        } catch {
            if (draftRevision.current === revision) setCommentSendError({ postId, message: 'Enregistrement non confirmé. Vérifie les commentaires avant de réessayer.' });
        } finally {
            commentSendLock.current = false;
            setCommentSending(false);
        }
    };

    return (
        <div className="flex flex-col items-center justify-center py-6 w-full select-none">
            
            {/* Center: Beautiful centered iPhone style mockup */}
            <div className="relative flex w-full max-w-lg items-center justify-center gap-3 md:gap-6">
                
                {/* Desktop navigation left (ChevronUp) */}
                <button 
                    onClick={handleBack}
                    aria-label="Vidéo précédente"
                    disabled={videoStack.length < 2}
                    className="hidden md:flex p-3 rounded-full bg-steel border border-white/5 text-zinc-400 hover:text-signal-orange hover:border-signal-orange/20 transition-all active:scale-90"
                >
                    <ChevronUp className="h-5 w-5" />
                </button>

                {/* Vertical Reels Phone Chassis */}
                <div className="relative w-full max-w-[352px] min-w-0 aspect-[9/16] rounded-3xl border-2 border-steel-light bg-black shadow-2xl overflow-hidden glass-panel flex flex-col justify-between sm:rounded-[36px] sm:border-4">
                    
                    {/* Top Notch Bezel Speaker */}
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-28 h-4 bg-steel-light rounded-b-2xl z-30 flex items-center justify-center">
                        <div className="w-12 h-1 bg-zinc-850 rounded-full" />
                    </div>

                    {/* Autoplay loop video element */}
                    {activeVideo ? (
                        <div className="absolute inset-0 z-0 bg-zinc-950 cursor-pointer" onClick={togglePlayback}>
                            <video
                                ref={videoRef}
                                src={activeVideo.url}
                                loop
                                preload="metadata"
                                onError={() => { setVideoError(true); setIsPlaying(false); }}
                                onPlay={() => setIsPlaying(true)}
                                onPause={() => setIsPlaying(false)}
                                muted={isMuted}
                                playsInline
                                className="w-full h-full object-cover"
                            />
                            {videoError && <div role="alert" className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-zinc-950/90 p-6 text-center text-white"><p>Impossible de lire cette vidéo.</p><button type="button" className="rounded-xl border border-white/30 px-4 py-2" onClick={e => { e.stopPropagation(); setVideoError(false); videoRef.current?.load(); void videoRef.current?.play().then(() => setIsPlaying(true)).catch(() => setVideoError(true)); }}>Réessayer</button></div>}
                            {/* Cinematic shadow overlays */}
                            <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/85 pointer-events-none" />
                        </div>
                    ) : (
                        <div className="absolute inset-0 bg-zinc-950 z-0 flex items-center justify-center font-mono text-zinc-600 text-xs">
                            {feedStatus === 'loading' ? <p role="status">Chargement des vidéos…</p> : feedStatus === 'error' ? <div role="alert" className="flex flex-col items-center gap-3 p-6 text-center text-white"><p>Impossible de charger les vidéos.</p><button type="button" className="rounded-xl border border-white/30 px-4 py-2" onClick={() => setRetryCount(n => n + 1)}>Réessayer</button></div> : 'Aucune vidéo publiée pour le moment.'}
                        </div>
                    )}

                    {/* Mute toggle button */}
                    <div className="absolute top-6 left-6 z-10">
                        <button 
                            onClick={(e) => { e.stopPropagation(); setIsMuted(!isMuted); }}
                            aria-label={isMuted ? 'Activer le son' : 'Couper le son'}
                            disabled={!activeVideo}
                            className="p-2 bg-black/40 border border-white/10 rounded-full backdrop-blur text-white hover:bg-black/60 transition-all"
                        >
                            {isMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                        </button>
                    </div>

                    {activeVideo && <button type="button" onClick={togglePlayback} aria-label={isPlaying ? 'Mettre en pause' : 'Lire la vidéo'} className="absolute right-4 top-6 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">{isPlaying ? <Pause className="h-4 w-4"/> : <Play className="h-4 w-4"/>}</button>}

                    {/* Big Pause Overlay indicator */}
                    {activeVideo && !isPlaying && (
                        <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                            <div className="p-4 bg-black/60 rounded-full text-white backdrop-blur-md">
                                <Play className="h-6 w-6 text-signal-orange" />
                            </div>
                        </div>
                    )}

                    {/* Pulsing heart explosion on double click / like */}
                    <AnimatePresence>
                        {likeExplosion && (
                            <motion.div 
                                initial={{ scale: 0.5, opacity: 0 }}
                                animate={{ scale: [1, 1.4, 1], opacity: [1, 1, 0] }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.5 }}
                                className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none text-signal-orange"
                            >
                                <Heart className="h-16 w-16 fill-signal-orange text-signal-orange drop-shadow-[0_0_20px_#f97316]" />
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Immersive overlay UI */}
                    <div className="relative z-10 flex flex-col justify-between h-full p-5 pt-8 select-none pointer-events-none">
                        
                        {/* Feed title */}
                        <div className="flex justify-center gap-4 text-[10px] font-black text-white/50 tracking-wider">
                            <span className="text-white border-b-2 border-signal-orange pb-0.5 font-mono">VROOQ TV</span>
                        </div>

                        {/* Description & Action panel */}
                        <div className="flex justify-between items-end w-full mt-auto">
                            
                            {/* Info Block */}
                            <div className="space-y-3 flex-1 pr-3 pointer-events-auto">
                                <div>
                                    <p className="text-xs font-bold text-white uppercase font-mono">{activeVideo ? '@' + activeVideo.author.username : ''}</p>
                                    <p className="text-[10px] text-white/95 line-clamp-2 mt-1 leading-normal font-semibold font-mono">{activeVideo?.description}</p>
                                    <div className="flex flex-wrap gap-1 mt-1.5">
                                        {activeVideo?.tags.map((t: string) => (
                                            <span key={t} className="text-[8px] font-mono text-signal-orange bg-signal-orange/10 px-1.5 py-0.5 rounded font-black uppercase">
                                                #{t}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                            </div>

                            {/* Vertically stacked action buttons */}
                            <div className="flex flex-col items-center gap-4 pointer-events-auto shrink-0 pl-1">
                                <div className="flex flex-col items-center">
                                    <button 
                                        onClick={(e) => { e.stopPropagation(); void handleLike(); }}
                                        disabled={likePending || !activeVideo || likeStatus !== 'ready'}
                                        aria-label={likedVideos[activeVideo?.id] ? 'Retirer le like' : 'Aimer cette vidéo'}
                                        aria-pressed={Boolean(likedVideos[activeVideo?.id])}
                                        className="h-10 w-10 bg-black/40 hover:bg-black/60 text-white rounded-full flex items-center justify-center backdrop-blur border border-white/10 active:scale-90 transition-all"
                                    >
                                        <Heart className={`h-4.5 w-4.5 transition-colors ${likedVideos[activeVideo?.id] ? 'text-signal-orange fill-signal-orange' : 'text-white'}`} />
                                    </button>
                                    <span className="text-[9px] font-mono font-bold text-white mt-1 drop-shadow-md">{activeVideo?.likes}</span>
                                </div>

                                <div className="flex flex-col items-center">
                                    <button 
                                        onClick={(e) => { e.stopPropagation(); setShowComments(true); }}
                                        aria-label="Afficher les commentaires"
                                        disabled={!activeVideo}
                                        className="h-10 w-10 bg-black/40 hover:bg-black/60 text-white rounded-full flex items-center justify-center backdrop-blur border border-white/10 active:scale-90 transition-all"
                                    >
                                        <MessageCircle className="h-4.5 w-4.5 text-white" />
                                    </button>
                                    <span className="text-[9px] font-mono font-bold text-white mt-1 drop-shadow-md">{activeVideo?.comments}</span>
                                </div>

                                <button 
                                    aria-label="Partager cette vidéo"
                                    disabled={!activeVideo?.id}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        if (!activeVideo?.id) return;
                                        const url = new URL('/feed', window.location.origin);
                                        url.searchParams.set('post', activeVideo.id);
                                        void (async () => {
                                            try {
                                                if (typeof navigator.share === 'function') {
                                                    try {
                                                        await navigator.share({ title: 'VROOQ TV', url: url.href });
                                                        return;
                                                    } catch (error) {
                                                        if (error instanceof Error && error.name === 'AbortError') return;
                                                    }
                                                }
                                                if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
                                                await navigator.clipboard.writeText(url.href);
                                                alert('Lien de la vidéo copié.');
                                            } catch {
                                                alert('Impossible de partager cette vidéo.');
                                            }
                                        })();
                                    }}
                                    className="h-10 w-10 bg-black/40 hover:bg-black/60 text-white rounded-full flex items-center justify-center backdrop-blur border border-white/10 active:scale-90 transition-all"
                                >
                                    <Share2 className="h-4.5 w-4.5 text-white" />
                                </button>
                            </div>
                        </div>

                    </div>

                    {/* Nested Slide-up Comments Drawer */}
                    <AnimatePresence>
                        {showComments && (
                            <motion.div 
                                initial={{ y: '100%' }}
                                animate={{ y: 0 }}
                                exit={{ y: '100%' }}
                                className="absolute inset-x-0 bottom-0 h-[65%] bg-carbon border-t border-white/10 rounded-t-[32px] z-20 p-4 flex flex-col justify-between pointer-events-auto"
                            >
                                <div className="flex items-center justify-between border-b border-white/5 pb-2">
                                    <span className="text-[10px] font-black text-white font-mono uppercase">Commentaires ({activeVideo?.comments})</span>
                                    <button onClick={() => setShowComments(false)} aria-label="Fermer les commentaires" className="p-1 hover:bg-white/10 rounded-lg text-zinc-500 hover:text-white transition-all">
                                        <X className="h-4 w-4" />
                                    </button>
                                </div>

                                <div className="flex-1 overflow-y-auto py-3 space-y-3 custom-scrollbar text-[10px]">
                                    {!commentsReady && (commentLoad?.postId === activeVideo?.id && commentLoad?.status === 'error' ? <div role="alert" className="text-zinc-300 text-center py-4"><p>Impossible de charger les commentaires.</p><button type="button" onClick={() => setCommentRetry(n => n + 1)} className="mt-2 underline">Réessayer</button></div> : <p role="status" className="text-zinc-400 text-center py-6">Chargement des commentaires…</p>)}
                                    {commentsReady && getCommentsList().length === 0 && <p className="text-zinc-400 text-center py-6">Aucun commentaire pour le moment.</p>}
                                    {commentsReady && getCommentsList().map((c: any) => (
                                        <div key={c.id} className="bg-white/2 p-2 rounded-lg border border-white/5">
                                            <p className="font-bold text-signal-orange">{c.username}</p>
                                            <p className="text-zinc-300 mt-0.5">{c.text}</p>
                                        </div>
                                    ))}
                                </div>

                                {commentSendError?.postId === activeVideo?.id && <p role="alert" className="text-xs text-amber-200">{commentSendError?.message}</p>}
                                <form onSubmit={handleSendComment} className="flex gap-1.5 border-t border-white/5 pt-2">
                                    <input 
                                        type="text" 
                                        value={commentInput}
                                        onChange={e => setCommentInput(e.target.value)}
                                        aria-label="Ton commentaire"
                                        maxLength={2000}
                                        disabled={commentSending || !commentsReady || !user}
                                        placeholder="Écrire un commentaire…" 
                                        className="flex-1 bg-white/5 border border-white/8 rounded-xl px-3 py-2 text-white placeholder-text-muted text-[10px] focus:outline-none focus:border-signal-orange/30"
                                    />
                                    <button type="submit" aria-label="Envoyer le commentaire" disabled={!user || !commentInput.trim() || !commentsReady || commentSending} className="p-2 bg-signal-orange hover:bg-orange-600 text-white rounded-xl active:scale-95 transition-all">
                                        <Send className="h-3.5 w-3.5" />
                                    </button>
                                </form>
                            </motion.div>
                        )}
                    </AnimatePresence>


                </div>

                {/* Desktop navigation right (ChevronDown) */}
                <button 
                    onClick={handleNext}
                    aria-label="Vidéo suivante"
                    disabled={videoStack.length < 2}
                    className="hidden md:flex p-3 rounded-full bg-steel border border-white/5 text-zinc-400 hover:text-signal-orange hover:border-signal-orange/20 transition-all active:scale-90"
                >
                    <ChevronDown className="h-5 w-5" />
                </button>

            </div>
            {likeMessage && <p role="status" className="mt-2 max-w-[352px] text-center text-sm text-amber-200">{likeMessage}</p>}
            {user && likeStatus === 'error' && <button type="button" disabled={likePending} onClick={() => { setLikeMessage(''); setLikeRetry(n => n + 1); }} className="mt-2 min-h-11 rounded-xl border border-amber-400/40 px-4 text-sm text-amber-200">Vérifier mes likes</button>}
            {activeVideo && <nav aria-label="Navigation des vidéos" className="mt-3 flex w-full max-w-[352px] items-center justify-between gap-2 md:hidden">
                <button type="button" onClick={handleBack} disabled={videoStack.length < 2} className="flex min-h-11 items-center gap-1 rounded-xl border border-white/15 px-3 text-xs font-semibold text-white disabled:opacity-40"><ChevronUp className="h-4 w-4"/> Précédente</button>
                <span role="status" className="text-xs tabular-nums text-zinc-400">{activeIdx + 1} / {videoStack.length}</span>
                <button type="button" onClick={handleNext} disabled={videoStack.length < 2} className="flex min-h-11 items-center gap-1 rounded-xl border border-white/15 px-3 text-xs font-semibold text-white disabled:opacity-40">Suivante <ChevronDown className="h-4 w-4"/></button>
            </nav>}

        </div>
    );
}
