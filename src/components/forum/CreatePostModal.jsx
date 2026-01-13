import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import NeonButton from "@/components/ui/NeonButton";
import {
    Loader2,
    FileText,
    ImageIcon,
    Send,
    X,
    Sparkles,
    MessageSquare,
    HelpCircle,
    Megaphone,
    BookOpen,
    Coffee,
    Tag
} from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

// Default categories if none are loaded from backend
const defaultCategories = [
    { slug: 'general', name: 'General', icon: MessageSquare, color: '#8B5CF6' },
    { slug: 'announcements', name: 'Announcements', icon: Megaphone, color: '#F59E0B' },
    { slug: 'support', name: 'Support', icon: HelpCircle, color: '#10B981' },
    { slug: 'guides', name: 'Guides', icon: BookOpen, color: '#3B82F6' },
    { slug: 'off-topic', name: 'Off-Topic', icon: Coffee, color: '#6B7280' },
];

export default function CreatePostModal({ isOpen, onClose, categories = [], user }) {
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [category, setCategory] = useState("general");
    const [imageUrl, setImageUrl] = useState("");
    const [step, setStep] = useState(1); // 1 = form, 2 = preview

    const queryClient = useQueryClient();

    // Use provided categories or defaults
    const availableCategories = categories.length > 0
        ? categories
        : defaultCategories;

    const createPostMutation = useMutation({
        mutationFn: async () => {
            const response = await base44.entities.ForumPost.create({
                title,
                content,
                category,
                image: imageUrl || null
            });
            return response;
        },
        onSuccess: () => {
            toast.success("Post created successfully!");
            queryClient.invalidateQueries(['posts']);
            resetForm();
            onClose();
        },
        onError: (error) => {
            toast.error(error.response?.data?.error || "Failed to create post");
        }
    });

    const resetForm = () => {
        setTitle("");
        setContent("");
        setCategory("general");
        setImageUrl("");
        setStep(1);
    };

    const handleClose = () => {
        resetForm();
        onClose();
    };

    const canSubmit = title.length >= 3 && content.length >= 10;

    const selectedCategory = availableCategories.find(c => c.slug === category) || availableCategories[0];

    return (
        <Dialog open={isOpen} onOpenChange={handleClose}>
            <DialogContent className="bg-gray-900/95 backdrop-blur-xl border border-white/10 text-white max-w-2xl max-h-[90vh] overflow-y-auto p-0">
                {/* Header with gradient */}
                <div className="bg-gradient-to-r from-purple-600/20 to-blue-600/20 p-6 border-b border-white/10">
                    <DialogHeader>
                        <DialogTitle className="text-2xl font-bold flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
                                <Sparkles className="w-5 h-5 text-white" />
                            </div>
                            Create New Post
                        </DialogTitle>
                        <p className="text-gray-400 mt-2">Share your thoughts with the community</p>
                    </DialogHeader>
                </div>

                <div className="p-6 space-y-6">
                    {/* Title Input */}
                    <div className="space-y-2">
                        <Label className="text-gray-300 text-sm font-medium flex items-center gap-2">
                            <FileText className="w-4 h-4 text-purple-400" />
                            Title
                        </Label>
                        <Input
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Give your post a catchy title..."
                            className="bg-white/5 border-white/10 text-white h-12 text-lg placeholder:text-gray-500"
                            maxLength={200}
                        />
                        <p className="text-xs text-gray-500 text-right">{title.length}/200</p>
                    </div>

                    {/* Category Selection */}
                    <div className="space-y-2">
                        <Label className="text-gray-300 text-sm font-medium flex items-center gap-2">
                            <Tag className="w-4 h-4 text-purple-400" />
                            Category
                        </Label>
                        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                            {availableCategories.map((cat) => {
                                const IconComponent = cat.icon || MessageSquare;
                                const isSelected = category === cat.slug;
                                return (
                                    <button
                                        key={cat.slug || cat._id}
                                        type="button"
                                        onClick={() => setCategory(cat.slug)}
                                        className={`p-3 rounded-xl border transition-all flex flex-col items-center gap-2 ${isSelected
                                                ? 'bg-purple-500/20 border-purple-500/50 text-purple-400'
                                                : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10 hover:text-white'
                                            }`}
                                    >
                                        {typeof IconComponent === 'function' ? (
                                            <IconComponent className="w-5 h-5" />
                                        ) : (
                                            <MessageSquare className="w-5 h-5" />
                                        )}
                                        <span className="text-xs font-medium">{cat.name}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Content Editor */}
                    <div className="space-y-2">
                        <Label className="text-gray-300 text-sm font-medium flex items-center gap-2">
                            <MessageSquare className="w-4 h-4 text-purple-400" />
                            Content
                        </Label>
                        <Textarea
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            placeholder="Write your post content here... (supports basic formatting)"
                            className="bg-white/5 border-white/10 text-white min-h-[200px] resize-none placeholder:text-gray-500"
                        />
                        <div className="flex justify-between text-xs text-gray-500">
                            <span>Minimum 10 characters</span>
                            <span className={content.length < 10 ? 'text-red-400' : 'text-green-400'}>
                                {content.length} characters
                            </span>
                        </div>
                    </div>

                    {/* Image URL (optional) */}
                    <div className="space-y-2">
                        <Label className="text-gray-300 text-sm font-medium flex items-center gap-2">
                            <ImageIcon className="w-4 h-4 text-purple-400" />
                            Image URL (optional)
                        </Label>
                        <Input
                            value={imageUrl}
                            onChange={(e) => setImageUrl(e.target.value)}
                            placeholder="https://example.com/image.jpg"
                            className="bg-white/5 border-white/10 text-white placeholder:text-gray-500"
                        />
                        {imageUrl && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                className="relative rounded-lg overflow-hidden mt-2"
                            >
                                <img
                                    src={imageUrl}
                                    alt="Preview"
                                    className="w-full h-32 object-cover rounded-lg"
                                    onError={(e) => e.target.style.display = 'none'}
                                />
                                <button
                                    onClick={() => setImageUrl("")}
                                    className="absolute top-2 right-2 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </motion.div>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-white/10 bg-black/20 flex justify-between items-center">
                    <button
                        onClick={handleClose}
                        className="px-4 py-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
                    >
                        Cancel
                    </button>

                    <div className="flex gap-3">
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
                                    Publish Post
                                </>
                            )}
                        </NeonButton>
                    </div>
                </div>

                {/* Validation Messages */}
                {(!canSubmit && (title.length > 0 || content.length > 0)) && (
                    <div className="px-6 pb-4">
                        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-sm text-red-400">
                            {title.length < 3 && <p>• Title must be at least 3 characters</p>}
                            {content.length < 10 && <p>• Content must be at least 10 characters</p>}
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
