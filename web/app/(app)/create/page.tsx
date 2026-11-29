'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/context/AuthProvider';
import { VehicleMakeModelPicker } from '@/components/VehicleMakeModelPicker';
import { supabase } from '@/lib/supabase';
import { ImageUpload } from '@/components/ui/ImageUpload';
import { MOCK_COMMUNITIES } from '@/lib/constants';
import { 
    Image as ImageIcon, 
    Car, 
    Calendar, 
    ArrowUpRight, 
    X, 
    Upload, 
    Sparkles, 
    ArrowRight,
    MapPin,
    DollarSign,
    Gauge,
    Info,
    Check,
    Clock,
    Shield
} from 'lucide-react';

const OPTIONS = [
    {
        id: 'post',
        title: 'New Build Post',
        description: 'Share a build update, track day, or media from your garage.',
        icon: ImageIcon,
        accent: 'from-blue-500 to-indigo-600',
        shadow: 'shadow-blue-500/20'
    },
    {
        id: 'listing',
        title: 'List Vehicle',
        description: 'Sell your machine or parts directly to other enthusiasts.',
        icon: Car,
        accent: 'from-orange-500 to-red-600',
        shadow: 'shadow-orange-500/20'
    },
    {
        id: 'event',
        title: 'Host Convoy Event',
        description: 'Organize a canyon run, local car meet, or track day.',
        icon: Calendar,
        accent: 'from-emerald-500 to-teal-600',
        shadow: 'shadow-emerald-500/20'
    }
];

const PRESET_IMAGES = [
    'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800&q=80',
    'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800&q=80',
    'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?w=800&q=80',
    'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800&q=80',
    'https://images.unsplash.com/photo-1583121274602-3e2820c69888?w=800&q=80'
];

function CreateFormContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { user } = useAuth();
    const [selectedForm, setSelectedForm] = useState<string | null>(() => {
        const requested = searchParams.get('type');
        return requested && ['post', 'listing', 'event'].includes(requested) ? requested : null;
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [userVehicles, setUserVehicles] = useState<any[]>([]);

    // General states
    const [title, setTitle] = useState('');
    const [body, setBody] = useState('');
    const [tags, setTags] = useState('');
    const [imageUrl, setImageUrl] = useState('');
    const [customImageUrl, setCustomImageUrl] = useState('');

    // Video states
    const [postMediaType, setPostMediaType] = useState<'photo' | 'video'>('photo');
    const [videoFile, setVideoFile] = useState<File | null>(null);
    const [customVideoUrl, setCustomVideoUrl] = useState('');
    const [videoPreview, setVideoPreview] = useState('');
    const postLock = useRef(false);
    const pendingPost = useRef<{ id: string; author_id: string; title: string; body: string; image_url: string; content_type: 'media' | 'video'; tags: string[]; community_id: string | null } | null>(null);
    const [publicationPending, setPublicationPending] = useState(false);
    const [recoveryId, setRecoveryId] = useState<string | null>(null);
    const [recoveryMissing, setRecoveryMissing] = useState(false);
    const receiptKey = user ? 'vrooq-publication-receipt-v1-' + user.id : '';
    useEffect(() => {
        if (!receiptKey) return;
        try {
            const id = localStorage.getItem(receiptKey);
            if (id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) setRecoveryId(id);
        } catch { /* Storage disabled: same-form retry remains available. */ }
    }, [receiptKey]);

    function clearReceipt() {
        try { if (receiptKey) localStorage.removeItem(receiptKey); } catch { /* Best effort. */ }
        setRecoveryId(null);
        setRecoveryMissing(false);
    }

    async function checkPreviousPublication() {
        if (!user || !recoveryId || postLock.current) return;
        postLock.current = true;
        setLoading(true);
        setRecoveryMissing(false);
        setError(null);
        try {
            const { data, error: readError } = await supabase.from('posts').select('id')
                .eq('id', recoveryId).eq('author_id', user.id).maybeSingle();
            if (readError) throw readError;
            if (data) {
                clearReceipt();
                router.push('/feed?post=' + encodeURIComponent(data.id));
            } else {
                setRecoveryMissing(true);
            }
        } catch {
            setError('Impossible de vérifier la publication précédente. Réessaie quand la connexion est stable.');
        } finally {
            setLoading(false);
            postLock.current = false;
        }
    }
    useEffect(() => {
        const preview = videoFile ? URL.createObjectURL(videoFile) : '';
        setVideoPreview(preview);
        return () => { if (preview) URL.revokeObjectURL(preview); };
    }, [videoFile]);

    // Community / Tribe states
    const [communityId, setCommunityId] = useState('');
    const [communityName, setCommunityName] = useState('');
    const [availableCommunities, setAvailableCommunities] = useState<any[]>([]);

    // Load available communities and pre-populate query parameters
    useEffect(() => {
        const defaultCommId = searchParams.get('communityId') || '';
        const defaultCommName = searchParams.get('communityName') || '';
        
        if (defaultCommId) {
            setCommunityId(defaultCommId);
        }
        if (defaultCommName) {
            setCommunityName(decodeURIComponent(defaultCommName));
        }

        const fetchCommunities = async () => {
            let dbCommunities: any[] = [];
            try {
                const { data } = await supabase
                    .from('communities')
                    .select('*');
                if (data) dbCommunities = data;
            } catch (e) {}

            const savedLocal = localStorage.getItem('local-communities');
            const localList = savedLocal ? JSON.parse(savedLocal) : [];

            // Combine DB and local storage
            const combined = [...localList, ...dbCommunities];
            
            // Filter duplicates by name or ID
            const unique = combined.reduce((acc: any[], current) => {
                const exists = acc.find(item => item.name.toLowerCase() === current.name.toLowerCase() || item.id === current.id);
                if (!exists) {
                    return acc.concat([current]);
                }
                return acc;
            }, []);

            setAvailableCommunities(unique);
        };

        fetchCommunities();
    }, [searchParams]);

    // Build Post specific states
    const [chassisCode, setChassisCode] = useState('');
    const [dynoHp, setDynoHp] = useState('');
    const [modList, setModList] = useState('');
    const [modCost, setModCost] = useState('');

    // Listing specific states
    const [make, setMake] = useState('');
    const [model, setModel] = useState('');
    const [year, setYear] = useState('');
    const [price, setPrice] = useState('');
    const [mileage, setMileage] = useState('');
    const [location, setLocation] = useState('');
    const [vin, setVin] = useState('');
    const [engine, setEngine] = useState('');
    const [transmission, setTransmission] = useState('Manual');
    const [extColor, setExtColor] = useState('');
    const [intColor, setIntColor] = useState('');
    const [listingMods, setListingMods] = useState('');
    const [selectedVehicleId, setSelectedVehicleId] = useState('');

    // Convoy specific states
    const [convoyStep, setConvoyStep] = useState(1);
    const [startPoint, setStartPoint] = useState('');
    const [endPoint, setEndPoint] = useState('');
    const [eventDate, setEventDate] = useState('');
    const [eventTime, setEventTime] = useState('');
    const [driverLimit, setDriverLimit] = useState('');
    const [eligibleCars, setEligibleCars] = useState('');
    const [cruiseStyle, setCruiseStyle] = useState('Canyon Run');
    const [pace, setPace] = useState('Spirited');
    const [requiredGear, setRequiredGear] = useState<string[]>([]);

    useEffect(() => {
        const fetchUserVehicles = async () => {
            if (!user) return;
            
            let dbVehicles: any[] = [];
            try {
                const { data } = await supabase
                    .from('vehicles')
                    .select('*')
                    .eq('owner_id', user.id);
                if (data) dbVehicles = data;
            } catch (e) {}

            // Load local vehicles
            const localSaved = localStorage.getItem('local-vehicles');
            const localList = localSaved ? JSON.parse(localSaved) : [];

            const combined = [
                ...localList.filter((v: any) => v.owner_id === user.id),
                ...dbVehicles
            ];
            setUserVehicles(combined);
        };
        fetchUserVehicles();
    }, [user]);

    const handleAutofillListing = (vehicleId: string) => {
        if (!vehicleId) {
            setSelectedVehicleId('');
            return;
        }
        const selected = userVehicles.find(v => v.id === vehicleId);
        if (!selected) return;

        setSelectedVehicleId(selected.id);

        setMake(selected.make || '');
        setModel(selected.model || '');
        setYear((selected.year || '').toString());
        
        const img = selected.image_url || selected.image || PRESET_IMAGES[0];
        if (PRESET_IMAGES.includes(img)) {
            setImageUrl(img);
            setCustomImageUrl('');
        } else {
            setCustomImageUrl(img);
        }

        // Fetch specs from registry
        const saved = localStorage.getItem(`vehicle-specs-${selected.id}`);
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                setVin(parsed.vin || '');
                setEngine(parsed.engine || '');
                setTransmission(parsed.transmission || 'Manual');
                setExtColor(parsed.color || '');
                setIntColor(parsed.interiorColor || '');
                setMileage(parsed.mileage || '');
                setListingMods(parsed.mods || '');
            } catch (e) {}
        }
    };

    const handleVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file || postLock.current) return;
        if (!['video/mp4', 'video/webm', 'video/quicktime'].includes(file.type) || file.size === 0 || file.size > 15 * 1024 * 1024) {
            setError('Choisis une vidéo MP4, WebM ou MOV de 15 Mo maximum.');
            return;
        }
        setError(null);
        setVideoFile(file);
        setCustomVideoUrl('');
    };

    // Reuse the same ID and confirmed media URL on a retry. A lost HTTP response
    // must not cause a second database row or re-upload an already stored file.
    const handlePublishPost = async (e: React.FormEvent) => {
        e.preventDefault();
        if (postLock.current || recoveryId) return;
        if (!user) { setError('Connecte-toi pour publier.'); return; }
        if (pendingPost.current && pendingPost.current.author_id !== user.id) {
            setError('Le compte a changé. Reviens au fil avant de publier.');
            return;
        }
        if (!pendingPost.current && (!title.trim() || !body.trim())) {
            setError('Renseigne le titre et la description.'); return;
        }
        const isVideo = postMediaType === 'video';
        const media = isVideo ? customVideoUrl.trim() : customImageUrl.trim();
        if (!pendingPost.current && !(isVideo && videoFile) && !media) {
            setError('Ajoute ta photo ou ta vidéo avant de publier.');
            return;
        }
        postLock.current = true;
        setLoading(true);
        setError(null);
        const wasPending = !!pendingPost.current;
        try {
            if (!pendingPost.current) {
                let persistedImage = media;
                const postId = crypto.randomUUID();
                if (isVideo && videoFile) {
                    const ext = videoFile.type === 'video/webm' ? 'webm' : videoFile.type === 'video/quicktime' ? 'mov' : 'mp4';
                    const path = user.id + '/' + postId + '.' + ext;
                    const bucket = supabase.storage.from('vrooq-post-videos');
                    const { error: uploadError } = await bucket.upload(path, videoFile, { contentType: videoFile.type, upsert: false });
                    if (uploadError) throw uploadError;
                    persistedImage = bucket.getPublicUrl(path).data.publicUrl;
                } else if (!isVideo && media.startsWith('data:image/')) {
                    const blob = await (await fetch(media)).blob();
                    const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : blob.type === 'image/jpeg' ? 'jpg' : '';
                    if (!ext || !blob.size || blob.size > 5 * 1024 * 1024) throw new Error('Format photo non accepté');
                    const path = user.id + '/' + postId + '.' + ext;
                    const bucket = supabase.storage.from('vrooq-post-media');
                    const { error: uploadError } = await bucket.upload(path, blob, { contentType: blob.type, upsert: false });
                    if (uploadError) throw uploadError;
                    persistedImage = bucket.getPublicUrl(path).data.publicUrl;
                } else {
                    const parsed = new URL(media);
                    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) throw new Error('URL non autorisée');
                }
                const cleanTags = [...new Set(tags.split(',').map(t => t.trim()).filter(Boolean))];
                if (communityName && !cleanTags.includes(communityName)) cleanTags.push(communityName);
                const richBody = JSON.stringify({ chassis: chassisCode, hp: dynoHp, mods: modList, cost: modCost, text: body.trim() });
                pendingPost.current = {
                    id: postId, author_id: user.id, title: title.trim(), body: richBody, image_url: persistedImage,
                    content_type: isVideo ? 'video' : 'media', tags: cleanTags, community_id: communityId || null,
                };
                setPublicationPending(true);
                // Persist only an opaque receipt, never the text, media or credentials.
                try { if (receiptKey) localStorage.setItem(receiptKey, postId); } catch { /* Same-form retry still works. */ }
            }

            const payload = pendingPost.current;
            const verifyExisting = async () => {
                const { data, error: readError } = await supabase.from('posts').select('id,author_id')
                    .eq('id', payload.id).eq('author_id', payload.author_id).maybeSingle();
                if (readError) throw readError;
                return !!data;
            };
            if (wasPending && await verifyExisting()) {
                clearReceipt();
                router.push('/feed?post=' + encodeURIComponent(payload.id));
                return;
            }
            const { error: insertError } = await supabase.from('posts').insert(payload);
            if (insertError && !(await verifyExisting())) throw insertError;
            clearReceipt();
            router.push('/feed?post=' + encodeURIComponent(payload.id));
        } catch {
            setError(pendingPost.current
                ? 'Publication non confirmée. Utilise « Vérifier et réessayer » : le même identifiant et le média déjà envoyé seront réutilisés.'
                : 'Impossible d’envoyer le média. Vérifie le fichier ou le lien et réessaie.');
            setLoading(false);
            postLock.current = false;
        }
    };


    const handlePublishListing = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) {
            setError('You must be logged in to list a vehicle.');
            return;
        }

        setLoading(true);
        setError(null);

        const finalImg = customImageUrl.trim() || imageUrl;

        const richDescription = JSON.stringify({
            vin,
            engine,
            transmission,
            exteriorColor: extColor,
            interiorColor: intColor,
            mods: listingMods,
            text: body,
            vehicleId: selectedVehicleId || null
        });

        try {
            const { error } = await supabase.from('listings').insert({
                seller_id: user.id,
                make,
                model,
                year: parseInt(year),
                price: parseFloat(price),
                currency: 'MAD',
                mileage: parseInt(mileage),
                mileage_unit: 'km',
                location,
                description: richDescription,
                images: [finalImg]
            });

            if (error) throw error;
        } catch (cause: unknown) {
            console.error('[VROOQ] Publication failed', cause);
            setError("Publication impossible pour le moment. Rien n’a été mis en ligne. Vérifie ta connexion et réessaie.");
            setLoading(false);
            return;
        }

        router.push('/marketplace');
    };

    const handlePublishEvent = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) {
            setError('You must be logged in to host an event.');
            return;
        }

        if (convoyStep === 1) {
            setConvoyStep(2);
            return;
        }

        setLoading(true);
        setError(null);

        const eventTags = tags.split(',').map(t => t.trim()).filter(Boolean);
        const finalImg = customImageUrl.trim() || imageUrl;
        const formattedDateTime = `${eventDate} • ${eventTime}`;

        const richBody = JSON.stringify({
            location,
            startPoint,
            endPoint,
            dateTime: formattedDateTime,
            driverLimit,
            eligibleCars,
            cruiseStyle,
            pace,
            requiredGear,
            text: body
        });

        try {
            const { error } = await supabase.from('posts').insert({
                author_id: user.id,
                title,
                body: richBody,
                image_url: finalImg,
                content_type: 'convoy',
                tags: eventTags.length > 0 ? eventTags : ['Convoy', 'Drive']
            });

            if (error) throw error;
        } catch (cause: unknown) {
            console.error('[VROOQ] Publication failed', cause);
            setError("Publication impossible pour le moment. Rien n’a été mis en ligne. Vérifie ta connexion et réessaie.");
            setLoading(false);
            return;
        }

        router.push('/feed');
    };

    const resetForms = () => {
        setSelectedForm(null);
        setConvoyStep(1);
        setError(null);
        setTitle('');
        setBody('');
        setTags('');
        setMake('');
        setModel('');
        setYear('');
        setPrice('');
        setMileage('');
        setLocation('');
        setChassisCode('');
        setDynoHp('');
        setModList('');
        setModCost('');
        setVin('');
        setEngine('');
        setTransmission('Manual');
        setExtColor('');
        setIntColor('');
        setListingMods('');
        setStartPoint('');
        setEndPoint('');
        setEventDate('');
        setEventTime('');
        setDriverLimit('');
        setEligibleCars('');
        setCruiseStyle('Canyon Run');
        setPace('Spirited');
        setRequiredGear([]);
        setCustomImageUrl('');
        setImageUrl('');
        setPostMediaType('photo');
        setVideoFile(null);
        setCustomVideoUrl('');
    };

    const toggleGear = (item: string) => {
        if (requiredGear.includes(item)) {
            setRequiredGear(requiredGear.filter(g => g !== item));
        } else {
            setRequiredGear([...requiredGear, item]);
        }
    };

    return (
        <div className="space-y-8 max-w-3xl mx-auto pb-12">
            {recoveryId && <section aria-label="Publication précédente" className="space-y-3 rounded-2xl border border-amber-400/30 bg-amber-400/5 p-4 text-sm text-amber-100">
                <h2 className="font-bold text-white">Une publication reste à vérifier</h2>
                <p>La dernière publication n’a peut-être pas été confirmée. Vérifie son état avant d’en créer une nouvelle.</p>
                <button type="button" disabled={loading} onClick={() => void checkPreviousPublication()} className="min-h-11 rounded-xl bg-orange-500 px-4 font-bold text-black disabled:opacity-50">{loading ? 'Vérification…' : 'Vérifier ma publication'}</button>
                {recoveryMissing && <div className="space-y-2"><p role="status">Aucune publication trouvée pour cet identifiant. Le contenu précédent n’a pas été conservé sur cet appareil.</p><button type="button" disabled={loading} onClick={() => { clearReceipt(); setError(null); }} className="min-h-11 rounded-xl border border-white/20 px-4 text-white">Commencer une nouvelle publication</button></div>}
                {error && <p role="alert">{error}</p>}
            </section>}
            
            {/* Header Row */}
            <div className="flex justify-between items-start">
                <div>
                    <p className="text-text-dim text-sm font-bold uppercase tracking-wider mb-1 font-mono">
                        {selectedForm ? 'Create Panel' : 'System Ready'}
                    </p>
                    <h1 className="text-4xl font-black text-white tracking-tighter uppercase italic">
                        {selectedForm ? 'Details' : 'Create'}<span className="text-signal-orange">.</span>
                    </h1>
                </div>

                {selectedForm && (
                    <button
                        onClick={resetForms}
                        disabled={loading || publicationPending}
                        className="group relative h-10 px-4 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center gap-2 hover:border-white/30 transition-all text-xs font-bold text-white uppercase font-mono"
                    >
                        ← Back
                    </button>
                )}
            </div>

            <AnimatePresence mode="wait">
                {/* 1. SELECTION CARDS */}
                {!selectedForm && (
                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -12 }}
                        className="grid grid-cols-1 md:grid-cols-3 gap-6"
                    >
                        {OPTIONS.map(opt => {
                            const Icon = opt.icon;
                            return (
                                <button
                                    key={opt.id}
                                    onClick={() => setSelectedForm(opt.id)}
                                    className="block w-full text-left rounded-3xl bg-[#0a0a0a]/90 border border-white/5 p-6 hover:border-signal-orange/40 hover:shadow-[0_0_25px_rgba(249,115,22,0.06)] transition-all group relative overflow-hidden"
                                >
                                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${opt.accent} p-[1px] mb-6`}>
                                        <div className="w-full h-full bg-black/40 rounded-[11px] flex items-center justify-center">
                                            <Icon className="h-5 w-5 text-white" />
                                        </div>
                                    </div>
                                    <h3 className="text-xl font-black text-white italic tracking-tight mb-2 group-hover:text-signal-orange transition-colors uppercase">
                                        {opt.title}
                                    </h3>
                                    <p className="text-xs text-text-dim leading-relaxed">
                                        {opt.description}
                                    </p>
                                    <ArrowUpRight className="absolute top-6 right-6 h-4 w-4 text-white/20 group-hover:text-white transition-colors" />
                                </button>
                            );
                        })}
                    </motion.div>
                )}

                {/* 2. POST FORM */}
                {selectedForm === 'post' && (
                    <motion.form
                        onSubmit={handlePublishPost}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -12 }}
                        className="glass-panel p-6 rounded-3xl border border-white/8 space-y-6 shadow-xl"
                    >
                        <fieldset disabled={loading || publicationPending || !!recoveryId} className="min-w-0 space-y-6 disabled:opacity-70">
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Build Title</label>
                            <input
                                type="text"
                                value={title}
                                onChange={e => setTitle(e.target.value)}
                                required
                                placeholder="e.g. HKS Exhaust & Coilover Installation"
                                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm focus:outline-none focus:border-signal-orange/40 transition-all font-semibold"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono block">Post to Tribe (Optional)</label>
                            <select
                                value={communityId}
                                onChange={e => {
                                    const selectedId = e.target.value;
                                    setCommunityId(selectedId);
                                    const match = availableCommunities.find(c => c.id === selectedId);
                                    setCommunityName(match ? match.name : '');
                                }}
                                className="w-full px-4 py-3 bg-[#0a0a0c] border border-white/10 rounded-xl text-white text-xs focus:outline-none focus:border-signal-orange/40 font-semibold"
                            >
                                <option value="" className="text-zinc-500">-- None / Post to Global Feed --</option>
                                {availableCommunities.map(c => (
                                    <option key={c.id} value={c.id} className="text-white">
                                        {c.name} ({c.category})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Chassis / Engine Code</label>
                                <input
                                    type="text"
                                    value={chassisCode}
                                    onChange={e => setChassisCode(e.target.value)}
                                    placeholder="e.g. FD3S / 13B-REW"
                                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm focus:outline-none"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Dyno Horsepower (WHP)</label>
                                <input
                                    type="text"
                                    value={dynoHp}
                                    onChange={e => setDynoHp(e.target.value)}
                                    placeholder="e.g. 420 WHP"
                                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm focus:outline-none"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Mods List (comma separated)</label>
                            <input
                                type="text"
                                value={modList}
                                onChange={e => setModList(e.target.value)}
                                placeholder="Garrett G30-770, HKS Manifold, KW V3"
                                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm focus:outline-none"
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Modification Cost ($)</label>
                                <input
                                    type="text"
                                    value={modCost}
                                    onChange={e => setModCost(e.target.value)}
                                    placeholder="e.g. 6500"
                                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm focus:outline-none"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Tags (comma separated)</label>
                                <input
                                    type="text"
                                    value={tags}
                                    onChange={e => setTags(e.target.value)}
                                    placeholder="BMW, M3, Coilover, Exhaust"
                                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm focus:outline-none"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Story & Dyno Targets</label>
                            <textarea
                                value={body}
                                onChange={e => setBody(e.target.value)}
                                required
                                rows={5}
                                placeholder="Describe the process, parts used, dyno targets, etc..."
                                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm focus:outline-none resize-none"
                            />
                        </div>

                        <div className="space-y-4">
                            {/* Photo vs Video Selection Tabs */}
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono block">Media Type</label>
                                <div className="flex gap-2 p-1 bg-white/2 border border-white/5 rounded-xl">
                                    <button
                                        type="button"
                                        onClick={() => setPostMediaType('photo')}
                                        className={`flex-1 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all font-mono ${
                                            postMediaType === 'photo'
                                                ? 'bg-signal-orange text-white shadow-lg shadow-orange-500/10'
                                                : 'text-zinc-500 hover:text-white'
                                        }`}
                                    >
                                        Photo Post
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setPostMediaType('video')}
                                        disabled={loading}
                                        className={`flex-1 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all font-mono ${
                                            postMediaType === 'video'
                                                ? 'bg-signal-orange text-white shadow-lg shadow-orange-500/10'
                                                : 'text-zinc-500 hover:text-white'
                                        }`}
                                    >
                                        Video / Vrooq TV Reel
                                    </button>
                                </div>
                            </div>

                            {postMediaType === 'photo' ? (
                                <ImageUpload value={customImageUrl} onChange={setCustomImageUrl} label="Ajouter ma photo" />
                            ) : (
                                <>
                                    <div className="space-y-3">
                                        <label htmlFor="post-video-file" className="block text-sm font-semibold text-white">Ajouter ta vidéo</label>
                                        <input id="post-video-file" type="file" accept="video/mp4,video/webm,video/quicktime" onChange={handleVideoFileChange} disabled={loading} className="w-full rounded-xl border border-white/15 p-3 text-xs text-zinc-300 file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-white" />
                                        <p className="text-xs text-zinc-400">MP4, WebM ou MOV · 15 Mo maximum · MP4 recommandé.</p>
                                        {videoFile && <div className="space-y-2"><video src={videoPreview || undefined} controls playsInline preload="metadata" className="mx-auto max-h-56 w-full rounded-xl bg-black"/><p className="break-all text-xs text-zinc-300">{videoFile.name}</p><button type="button" disabled={loading} onClick={() => setVideoFile(null)} className="min-h-11 text-sm text-red-300 underline">Retirer la vidéo</button></div>}
                                        <label htmlFor="post-video-url" className="block text-xs text-zinc-400">Ou lien vidéo HTTPS public</label>
                                        <input id="post-video-url" type="url" value={customVideoUrl} onChange={e => { setCustomVideoUrl(e.target.value); setVideoFile(null); }} disabled={loading} placeholder="https://…" className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white"/>
                                    </div>
                                </>
                            )}
                        </div>

                        </fieldset>

                        {error && <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-xs font-bold font-mono">{error}</div>}

                        <button
                            type="submit"
                            disabled={loading || !!recoveryId}
                            className="w-full py-3 bg-signal-orange text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 hover:bg-signal-orange-dim transition-all active:scale-[0.98] disabled:opacity-50"
                        >
                            {loading ? 'Publication en cours…' : <>{publicationPending ? 'Vérifier et réessayer' : 'Publier'} <ArrowRight className="h-4 w-4" /></>}
                        </button>
                    </motion.form>
                )}

                {/* 3. LISTING FORM */}
                {selectedForm === 'listing' && (
                    <motion.form
                        onSubmit={handlePublishListing}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -12 }}
                        className="glass-panel p-6 rounded-3xl border border-white/8 space-y-6 shadow-xl"
                    >
                        {/* Pre-fill Selector */}
                        {userVehicles.length > 0 && (
                            <div className="space-y-1.5 p-4 bg-white/2 border border-white/5 rounded-2xl">
                                <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest font-mono block">Pre-fill Specs from Garage</label>
                                <select
                                    onChange={e => handleAutofillListing(e.target.value)}
                                    defaultValue=""
                                    className="w-full px-3 py-3 bg-[#0a0a0c] border border-white/10 rounded-xl text-white text-xs focus:outline-none"
                                >
                                    <option value="" className="text-zinc-500">-- Select from your Garage Collection --</option>
                                    {userVehicles.map(v => (
                                        <option key={v.id} value={v.id} className="text-white">
                                            {v.year} {v.make} {v.model}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <div className="grid grid-cols-3 gap-4">
                            <div className="col-span-2">
                                <VehicleMakeModelPicker make={make} model={model} onMakeChange={setMake} onModelChange={setModel} />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Year</label>
                                <input
                                    type="number"
                                    value={year}
                                    onChange={e => setYear(e.target.value)}
                                    required
                                    placeholder="2012"
                                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm focus:outline-none"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Prix (DH)</label>
                                <input
                                    type="number"
                                    value={price}
                                    onChange={e => setPrice(e.target.value)}
                                    required
                                    placeholder="145000"
                                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm focus:outline-none"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Kilométrage (km)</label>
                                <input
                                    type="number"
                                    value={mileage}
                                    onChange={e => setMileage(e.target.value)}
                                    required
                                    placeholder="28000"
                                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm focus:outline-none"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Ville (Maroc)</label>
                                <input
                                    type="text"
                                    value={location}
                                    onChange={e => setLocation(e.target.value)}
                                    required
                                    placeholder="Casablanca, Maroc"
                                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm focus:outline-none"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">VIN / Chassis Code</label>
                                <input
                                    type="text"
                                    value={vin}
                                    onChange={e => setVin(e.target.value)}
                                    placeholder="WBA333X..."
                                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm focus:outline-none"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Engine Config</label>
                                <input
                                    type="text"
                                    value={engine}
                                    onChange={e => setEngine(e.target.value)}
                                    placeholder="e.g. 3.2L S54 Inline-6"
                                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm focus:outline-none"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Transmission</label>
                                <input
                                    type="text"
                                    value={transmission}
                                    onChange={e => setTransmission(e.target.value)}
                                    placeholder="e.g. 6-Speed Manual"
                                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm focus:outline-none"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Exterior Color</label>
                                <input
                                    type="text"
                                    value={extColor}
                                    onChange={e => setExtColor(e.target.value)}
                                    placeholder="e.g. Chalk Grey"
                                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm focus:outline-none"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Interior Color</label>
                                <input
                                    type="text"
                                    value={intColor}
                                    onChange={e => setIntColor(e.target.value)}
                                    placeholder="e.g. Black Alcantara"
                                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm focus:outline-none"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Upgraded Modifications (comma separated)</label>
                            <input
                                type="text"
                                value={listingMods}
                                onChange={e => setListingMods(e.target.value)}
                                placeholder="KW V3 Coilovers, Brembo brakes, carbon intake"
                                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm focus:outline-none"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono font-bold">Narrative Description</label>
                            <textarea
                                value={body}
                                onChange={e => setBody(e.target.value)}
                                required
                                rows={4}
                                placeholder="Describe vehicle condition, mods, service status..."
                                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm focus:outline-none resize-none font-medium"
                            />
                        </div>

                        <div className="space-y-4">
                            <ImageUpload 
                                value={customImageUrl} 
                                onChange={setCustomImageUrl} 
                                label="Upload Listing Cover Image" 
                            />
                            
                            <div className="space-y-2">
                                <label className="text-[9px] font-black text-zinc-500 uppercase font-mono block">Or select from presets</label>
                                <div className="flex gap-2 overflow-x-auto py-1">
                                    {PRESET_IMAGES.map((img, idx) => (
                                        <button
                                            key={idx}
                                            type="button"
                                            onClick={() => {
                                                setImageUrl(img);
                                                setCustomImageUrl('');
                                            }}
                                            className={`relative w-12 h-12 rounded-lg overflow-hidden border-2 flex-shrink-0 ${imageUrl === img && !customImageUrl ? 'border-signal-orange' : 'border-transparent'}`}
                                        >
                                            <img src={img} alt="preset" className="w-full h-full object-cover" />
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {error && <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-xs font-bold font-mono">{error}</div>}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-3 bg-signal-orange text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 hover:bg-signal-orange-dim transition-all active:scale-[0.98] disabled:opacity-50"
                        >
                            {loading ? 'Creating Listing...' : <>List Vehicle <ArrowRight className="h-4 w-4" /></>}
                        </button>
                    </motion.form>
                )}

                {/* 4. EVENT FORM (2-Step Wizard) */}
                {selectedForm === 'event' && (
                    <motion.form
                        onSubmit={handlePublishEvent}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -12 }}
                        className="glass-panel p-6 rounded-3xl border border-white/8 space-y-6 shadow-xl"
                    >
                        {/* Wizard Progress Stepper */}
                        <div className="flex items-center gap-2 pb-3 border-b border-white/5">
                            <span className="text-[9px] font-mono text-signal-orange font-bold uppercase tracking-widest">Host Convoy</span>
                            <span className="text-zinc-600 font-mono text-xs">•</span>
                            <span className="text-xs font-bold text-white font-mono">Step {convoyStep} of 2</span>
                        </div>

                        {convoyStep === 1 ? (
                            /* ── STEP 1: CONVOY ESSENTIALS ── */
                            <div className="space-y-5 animate-in fade-in duration-300">
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Event Title</label>
                                    <input
                                        type="text"
                                        value={title}
                                        onChange={e => setTitle(e.target.value)}
                                        required
                                        placeholder="e.g. Angeles Crest Canyon Cruise"
                                        className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm focus:outline-none font-bold"
                                    />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">General Location Hub</label>
                                        <input
                                            type="text"
                                            value={location}
                                            onChange={e => setLocation(e.target.value)}
                                            required
                                            placeholder="e.g. LA, California / Paris, FR"
                                            className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm focus:outline-none"
                                        />
                                    </div>

                                    {/* Date & Time Pickers */}
                                    <div className="grid grid-cols-2 gap-2">
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Date</label>
                                            <input
                                                type="date"
                                                value={eventDate}
                                                onChange={e => setEventDate(e.target.value)}
                                                required
                                                className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-xs focus:outline-none font-bold"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Meeting Time</label>
                                            <input
                                                type="time"
                                                value={eventTime}
                                                onChange={e => setEventTime(e.target.value)}
                                                required
                                                className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-xs focus:outline-none font-bold"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <ImageUpload 
                                        value={customImageUrl} 
                                        onChange={setCustomImageUrl} 
                                        label="Upload Event Banner Image" 
                                    />
                                    
                                    <div className="space-y-2">
                                        <label className="text-[9px] font-black text-zinc-500 uppercase font-mono block">Or select from presets</label>
                                        <div className="flex gap-2 overflow-x-auto py-1">
                                            {PRESET_IMAGES.map((img, idx) => (
                                                <button
                                                    key={idx}
                                                    type="button"
                                                    onClick={() => {
                                                        setImageUrl(img);
                                                        setCustomImageUrl('');
                                                    }}
                                                    className={`relative w-12 h-12 rounded-lg overflow-hidden border-2 flex-shrink-0 ${imageUrl === img && !customImageUrl ? 'border-signal-orange scale-102' : 'border-transparent'}`}
                                                >
                                                    <img src={img} alt="preset" className="w-full h-full object-cover" />
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            /* ── STEP 2: ROUTE, CHECKLIST & RULES ── */
                            <div className="space-y-5 animate-in fade-in duration-300">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Starting Point Address</label>
                                        <input
                                            type="text"
                                            value={startPoint}
                                            onChange={e => setStartPoint(e.target.value)}
                                            required
                                            placeholder="Shell Station, La Cañada"
                                            className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm focus:outline-none font-bold"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Ending Destination</label>
                                        <input
                                            type="text"
                                            value={endPoint}
                                            onChange={e => setEndPoint(e.target.value)}
                                            required
                                            placeholder="Newcomb's Ranch Peak"
                                            className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm focus:outline-none font-bold"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    {/* Cruise Style Pills */}
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono block">Cruise Style</label>
                                        <div className="grid grid-cols-2 gap-1.5">
                                            {['Canyon Run', 'Cars & Coffee', 'Track Day', 'Scenic Tour'].map(opt => (
                                                <button
                                                    key={opt}
                                                    type="button"
                                                    onClick={() => setCruiseStyle(opt)}
                                                    className={`py-2 px-1 text-center font-bold text-[9px] rounded-lg border transition-all ${
                                                        cruiseStyle === opt 
                                                            ? 'border-signal-orange bg-signal-orange/10 text-white' 
                                                            : 'border-white/8 bg-white/2 text-zinc-400'
                                                    }`}
                                                >
                                                    {opt}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Pace Intensity Pills */}
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono block">Pace Intensity</label>
                                        <div className="grid grid-cols-3 gap-1">
                                            {[
                                                { label: 'Chill', color: 'border-emerald-500/20 text-emerald-400 bg-emerald-500/5' },
                                                { label: 'Spirited', color: 'border-signal-orange/20 text-signal-orange bg-signal-orange/5' },
                                                { label: 'Hot Laps', color: 'border-red-500/20 text-red-400 bg-red-500/5' }
                                            ].map(opt => (
                                                <button
                                                    key={opt.label}
                                                    type="button"
                                                    onClick={() => setPace(opt.label)}
                                                    className={`py-2 text-center font-bold text-[9px] rounded-lg border transition-all ${
                                                        pace === opt.label 
                                                            ? 'border-white bg-white text-carbon shadow-lg' 
                                                            : opt.color
                                                    }`}
                                                >
                                                    {opt.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* Checklist of required gear */}
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono block">Required gear & safety checklist</label>
                                    <div className="grid grid-cols-2 gap-2">
                                        {[
                                            'Walkie-Talkie (Comms)',
                                            'Toll Pass Active',
                                            'Performance / Winter Tires',
                                            'Full Tank of Gas'
                                        ].map(item => {
                                            const active = requiredGear.includes(item);
                                            return (
                                                <button
                                                    key={item}
                                                    type="button"
                                                    onClick={() => toggleGear(item)}
                                                    className={`flex items-center gap-2 p-2.5 rounded-xl border text-left text-xs font-bold transition-all ${
                                                        active 
                                                            ? 'border-signal-orange bg-signal-orange/5 text-white' 
                                                            : 'border-white/8 bg-white/2 text-zinc-400 hover:border-white/15'
                                                    }`}
                                                >
                                                    <div className={`h-4 w-4 rounded border flex items-center justify-center ${active ? 'bg-signal-orange border-signal-orange text-white' : 'border-white/20'}`}>
                                                        {active && <Check className="h-3 w-3" />}
                                                    </div>
                                                    {item}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="grid grid-cols-3 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Driver Limit</label>
                                        <input
                                            type="number"
                                            value={driverLimit}
                                            onChange={e => setDriverLimit(e.target.value)}
                                            placeholder="e.g. 25"
                                            className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm focus:outline-none"
                                        />
                                    </div>
                                    <div className="space-y-1.5 col-span-2">
                                        <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Eligible Cars</label>
                                        <input
                                            type="text"
                                            value={eligibleCars}
                                            onChange={e => setEligibleCars(e.target.value)}
                                            placeholder="e.g. All classes / JDM Only"
                                            className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono font-bold">Event Details & Cruise Rules</label>
                                    <textarea
                                        value={body}
                                        onChange={e => setBody(e.target.value)}
                                        required
                                        rows={3}
                                        placeholder="Rules, speeds, radio frequency PMR channels, rest points, lunch stops..."
                                        className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm focus:outline-none resize-none font-medium"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Tags (comma separated)</label>
                                    <input
                                        type="text"
                                        value={tags}
                                        onChange={e => setTags(e.target.value)}
                                        placeholder="CanyonRun, JDM, Porsche, WeekendCruise"
                                        className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-text-muted text-sm"
                                    />
                                </div>
                            </div>
                        )}

                        {error && <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-xs font-bold font-mono">{error}</div>}

                        {/* Navigation buttons */}
                        <div className="flex gap-3 pt-3 border-t border-white/5">
                            {convoyStep === 2 && (
                                <button
                                    type="button"
                                    onClick={() => setConvoyStep(1)}
                                    className="px-5 py-3 border border-white/10 hover:border-white/20 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all font-mono"
                                >
                                    Back
                                </button>
                            )}
                            <button
                                type="submit"
                                disabled={loading}
                                className="flex-1 py-3 bg-signal-orange text-white font-bold rounded-xl text-xs uppercase tracking-wider hover:bg-orange-600 transition-all active:scale-[0.98] font-mono"
                            >
                                {loading 
                                    ? 'Processing...' 
                                    : convoyStep === 1 
                                        ? 'Next: Route & Checklist →' 
                                        : 'Publish Convoy Event'}
                            </button>
                        </div>
                    </motion.form>
                )}
            </AnimatePresence>

        </div>
    );
}

export default function CreatePage() {
    const { user } = useAuth();
    return (
        <Suspense fallback={<div className="py-20 text-center text-zinc-500 font-mono uppercase tracking-widest animate-pulse">Loading creation console...</div>}>
            <CreateFormContent key={user?.id || 'guest'} />
        </Suspense>
    );
}
