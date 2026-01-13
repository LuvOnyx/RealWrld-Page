import { useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import NeonButton from "@/components/ui/NeonButton";
import GlassCard from "@/components/ui/GlassCard";
import {
    Loader2,
    ImageIcon,
    Send,
    X,
    Sparkles,
    MessageSquare,
    HelpCircle,
    Megaphone,
    BookOpen,
    Coffee,
    Tag,
    ChevronDown,
    ChevronUp,
    Upload,
    Link as LinkIcon,
    Trash2
} from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import FileUploader from "@/components/ui/FileUploader";

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
    baseURL: API_URL,
    headers: { 'Content-Type': 'application/json' },
    withCredentials: true
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Default categories
const defaultCategories = [
    { slug: 'general', name: 'General', icon: MessageSquare, color: 'purple' },
    { slug: 'announcements', name: 'Announcements', icon: Megaphone, color: 'yellow' },
    { slug: 'support', name: 'Support', icon: HelpCircle, color: 'green' },
    { slug: 'guides', name: 'Guides', icon: BookOpen, color: 'blue' },
    { slug: 'off-topic', name: 'Off-Topic', icon: Coffee, color: 'gray' },
];

export default function InlinePostComposer({ categories = [], user, onPostCreated }) {
    const [isExpanded, setIsExpanded] = useState(false);
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [category, setCategory] = useState("general");
    const [heroImage, setHeroImage] = useState(null);
    const [heroImagePreview, setHeroImagePreview] = useState("");
    const [imageUrlInput, setImageUrlInput] = useState("");
    const [showUrlInput, setShowUrlInput] = useState(false);
    const [attachments, setAttachments] = useState([]);
    const fileInputRef = useRef(null);

    const queryClient = useQueryClient();

    const availableCategories = categories.length > 0 ? categories : defaultCategories;

    const createPostMutation = useMutation({
        mutationFn: async () => {
            // If we have a file to upload, handle it first
            let imageUrl = heroImagePreview;

            if (heroImage && heroImage instanceof File) {
                // For now, we'll use the preview URL - in production you'd upload to server
                // const formData = new FormData();
                // formData.append('image', heroImage);
                // const uploadResponse = await api.post('/upload', formData);
                // imageUrl = uploadResponse.data.url;
            }

            const response = await api.post('/posts', {
                title,
                content,
                category,
                image: imageUrl || null,
                attachments: attachments.map(f => ({
                    filename: f.filename,
                    originalName: f.originalName,
                    size: f.size,
                    sizeFormatted: f.sizeFormatted,
                    mimetype: f.mimetype,
                    category: f.category,
                    icon: f.icon,
                    color: f.color,
                    extension: f.extension
                }))
            });
            return response.data;
        },
        onSuccess: () => {
            toast.success("Post created successfully!");
            queryClient.invalidateQueries(['posts']);
            resetForm();
            setIsExpanded(false);
            onPostCreated?.();
        },
        onError: (error) => {
            toast.error(error.response?.data?.error || "Failed to create post");
        }
    });

    const resetForm = () => {
        setTitle("");
        setContent("");
        setCategory("general");
        setHeroImage(null);
        setHeroImagePreview("");
        setImageUrlInput("");
        setShowUrlInput(false);
        setAttachments([]);
    };

    const handleFileSelect = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                toast.error("Image must be less than 5MB");
                return;
            }
            setHeroImage(file);
            const reader = new FileReader();
            reader.onload = (e) => {
                setHeroImagePreview(e.target.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleUrlSubmit = () => {
        if (imageUrlInput.trim()) {
            setHeroImagePreview(imageUrlInput.trim());
            setShowUrlInput(false);
            setImageUrlInput("");
        }
    };

    const removeImage = () => {
        setHeroImage(null);
        setHeroImagePreview("");
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    const canSubmit = title.length >= 3 && content.length >= 10;

    if (!user) {
        return null;
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6"
        >
            <GlassCard className="overflow-hidden" glow={isExpanded}>
                {/* Hero Image Preview */}
                <AnimatePresence>
                    {heroImagePreview && isExpanded && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="relative"
                        >
                            <div className="h-48 md:h-64 relative overflow-hidden">
                                <img
                                    src={heroImagePreview}
                                    alt="Post hero"
                                    className="w-full h-full object-cover"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-transparent to-transparent" />
                                <button
                                    onClick={removeImage}
                                    className="absolute top-4 right-4 p-2 rounded-lg bg-red-500/80 hover:bg-red-500 text-white transition-colors"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <div className="p-5">
                    {/* Collapsed State - Quick Prompt */}
                    {!isExpanded ? (
                        <button
                            onClick={() => setIsExpanded(true)}
                            className="w-full flex items-center gap-4 text-left group"
                        >
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-600/30 to-blue-500/30 flex items-center justify-center border border-purple-500/20 shrink-0 overflow-hidden">
                                {user.avatar ? (
                                    <img src={user.avatar} alt="" className="w-full h-full object-cover" />
                                ) : (
                                    <span className="text-lg font-bold text-purple-400">
                                        {user.username?.[0]?.toUpperCase() || "?"}
                                    </span>
                                )}
                            </div>
                            <div className="flex-1 py-3 px-4 rounded-xl bg-white/5 border border-white/10 group-hover:border-purple-500/30 transition-colors">
                                <span className="text-gray-400 group-hover:text-gray-300 transition-colors">
                                    What's on your mind, {user.username || user.full_name}?
                                </span>
                            </div>
                            <div className="shrink-0">
                                <NeonButton variant="secondary" className="flex items-center gap-2">
                                    <ImageIcon className="w-4 h-4" />
                                    <span className="hidden sm:inline">Add Image</span>
                                </NeonButton>
                            </div>
                        </button>
                    ) : (
                        /* Expanded State - Full Composer */
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="space-y-5"
                        >
                            {/* Header */}
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
                                        <Sparkles className="w-5 h-5 text-white" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-white">Create New Post</h3>
                                        <p className="text-xs text-gray-500">Share your thoughts with the community</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => {
                                        resetForm();
                                        setIsExpanded(false);
                                    }}
                                    className="p-2 rounded-lg hover:bg-white/5 text-gray-400 hover:text-white transition-colors"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            {/* Title Input */}
                            <div className="space-y-2">
                                <Input
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="Give your post a title..."
                                    className="bg-white/5 border-white/10 text-white h-12 text-lg placeholder:text-gray-500 focus:border-purple-500/50"
                                    maxLength={200}
                                />
                            </div>

                            {/* Content Editor */}
                            <div className="space-y-2">
                                <Textarea
                                    value={content}
                                    onChange={(e) => setContent(e.target.value)}
                                    placeholder="Write your post content here..."
                                    className="bg-white/5 border-white/10 text-white min-h-[150px] resize-none placeholder:text-gray-500 focus:border-purple-500/50"
                                />
                            </div>

                            {/* Image Upload Section */}
                            {!heroImagePreview && (
                                <div className="space-y-3">
                                    <Label className="text-gray-400 text-sm font-medium flex items-center gap-2">
                                        <ImageIcon className="w-4 h-4" />
                                        Hero Image (optional)
                                    </Label>
                                    <div className="flex gap-3">
                                        <input
                                            type="file"
                                            ref={fileInputRef}
                                            accept="image/*"
                                            onChange={handleFileSelect}
                                            className="hidden"
                                        />
                                        <button
                                            onClick={() => fileInputRef.current?.click()}
                                            className="flex-1 flex items-center justify-center gap-3 p-4 rounded-xl border-2 border-dashed border-white/10 hover:border-purple-500/30 bg-white/[0.02] hover:bg-purple-500/5 transition-all group"
                                        >
                                            <Upload className="w-5 h-5 text-gray-500 group-hover:text-purple-400 transition-colors" />
                                            <span className="text-sm text-gray-500 group-hover:text-gray-300 transition-colors">
                                                Upload from device
                                            </span>
                                        </button>
                                        <button
                                            onClick={() => setShowUrlInput(!showUrlInput)}
                                            className="flex items-center justify-center gap-2 px-4 rounded-xl border border-white/10 hover:border-purple-500/30 bg-white/[0.02] hover:bg-purple-500/5 transition-all group"
                                        >
                                            <LinkIcon className="w-4 h-4 text-gray-500 group-hover:text-purple-400 transition-colors" />
                                            <span className="text-sm text-gray-500 group-hover:text-gray-300 transition-colors">
                                                URL
                                            </span>
                                        </button>
                                    </div>

                                    {/* URL Input */}
                                    <AnimatePresence>
                                        {showUrlInput && (
                                            <motion.div
                                                initial={{ opacity: 0, height: 0 }}
                                                animate={{ opacity: 1, height: 'auto' }}
                                                exit={{ opacity: 0, height: 0 }}
                                                className="flex gap-2"
                                            >
                                                <Input
                                                    value={imageUrlInput}
                                                    onChange={(e) => setImageUrlInput(e.target.value)}
                                                    placeholder="https://example.com/image.jpg"
                                                    className="flex-1 bg-white/5 border-white/10 text-white placeholder:text-gray-500"
                                                    onKeyDown={(e) => e.key === 'Enter' && handleUrlSubmit()}
                                                />
                                                <NeonButton variant="secondary" onClick={handleUrlSubmit}>
                                                    Add
                                                </NeonButton>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            )}

                            {/* File Attachments */}
                            <div className="space-y-2">
                                <Label className="text-gray-400 text-sm font-medium flex items-center gap-2">
                                    <Upload className="w-4 h-4" />
                                    File Attachments (optional)
                                </Label>
                                <FileUploader
                                    onFilesUploaded={setAttachments}
                                    maxFiles={5}
                                />
                            </div>

                            {/* Category Selection */}
                            <div className="space-y-2">
                                <Label className="text-gray-400 text-sm font-medium flex items-center gap-2">
                                    <Tag className="w-4 h-4" />
                                    Category
                                </Label>
                                <div className="flex flex-wrap gap-2">
                                    {availableCategories.map((cat) => {
                                        const IconComponent = cat.icon || MessageSquare;
                                        const isSelected = category === cat.slug;
                                        const colorClasses = {
                                            purple: isSelected ? 'bg-purple-500/20 border-purple-500/50 text-purple-400' : '',
                                            yellow: isSelected ? 'bg-yellow-500/20 border-yellow-500/50 text-yellow-400' : '',
                                            green: isSelected ? 'bg-green-500/20 border-green-500/50 text-green-400' : '',
                                            blue: isSelected ? 'bg-blue-500/20 border-blue-500/50 text-blue-400' : '',
                                            gray: isSelected ? 'bg-gray-500/20 border-gray-500/50 text-gray-400' : '',
                                        };

                                        return (
                                            <button
                                                key={cat.slug || cat._id}
                                                type="button"
                                                onClick={() => setCategory(cat.slug)}
                                                className={`px-4 py-2 rounded-xl border transition-all flex items-center gap-2 ${isSelected
                                                    ? colorClasses[cat.color] || 'bg-purple-500/20 border-purple-500/50 text-purple-400'
                                                    : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10 hover:text-white'
                                                    }`}
                                            >
                                                {typeof IconComponent === 'function' && (
                                                    <IconComponent className="w-4 h-4" />
                                                )}
                                                <span className="text-sm font-medium">{cat.name}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Footer - Submit */}
                            <div className="flex items-center justify-between pt-4 border-t border-white/10">
                                <div className="flex items-center gap-4 text-xs text-gray-500">
                                    <span className={title.length >= 3 ? 'text-green-400' : 'text-gray-500'}>
                                        Title: {title.length}/200
                                    </span>
                                    <span className={content.length >= 10 ? 'text-green-400' : 'text-gray-500'}>
                                        Content: {content.length} chars
                                    </span>
                                </div>
                                <NeonButton
                                    onClick={() => createPostMutation.mutate()}
                                    disabled={!canSubmit || createPostMutation.isPending}
                                    className="flex items-center gap-2"
                                >
                                    {createPostMutation.isPending ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <>
                                            <Send className="w-4 h-4" />
                                            Publish
                                        </>
                                    )}
                                </NeonButton>
                            </div>

                            {/* Validation Messages */}
                            {(!canSubmit && (title.length > 0 || content.length > 0)) && (
                                <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20 text-sm text-yellow-400">
                                    {title.length < 3 && <p>• Title must be at least 3 characters</p>}
                                    {content.length < 10 && <p>• Content must be at least 10 characters</p>}
                                </div>
                            )}
                        </motion.div>
                    )}
                </div>
            </GlassCard>
        </motion.div>
    );
}
