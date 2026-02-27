import { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  Tag,
  Upload,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import FileUploader from "@/components/ui/FileUploader";
import RichTextEditor from "@/components/forum/RichTextEditor";

// Default categories if none are loaded from backend
const defaultCategories = [
  { slug: "general", name: "General", icon: MessageSquare, color: "#8B5CF6" },
  {
    slug: "announcements",
    name: "Announcements",
    icon: Megaphone,
    color: "#F59E0B",
  },
  { slug: "support", name: "Support", icon: HelpCircle, color: "#10B981" },
  { slug: "guides", name: "Guides", icon: BookOpen, color: "#3B82F6" },
  { slug: "off-topic", name: "Off-Topic", icon: Coffee, color: "#6B7280" },
];

export default function CreatePostModal({
  isOpen,
  onClose,
  categories = [],
  user,
}) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("general");
  const [imageUrl, setImageUrl] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [step, setStep] = useState(1); // 1 = form, 2 = preview

  // Hero Image state
  const [heroImage, setHeroImage] = useState(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const fileInputRef = useRef(null);

  const queryClient = useQueryClient();

  // Use provided categories or defaults
  const availableCategories =
    categories.length > 0 ? categories : defaultCategories;

  // Helper for upload
  const API_URL = import.meta.env.VITE_API_URL || "https://digitalrizz.com/api";

  const createPostMutation = useMutation({
    mutationFn: async () => {
      let finalImageUrl = imageUrl;

      // Upload hero image if it's a file
      if (heroImage && heroImage instanceof File) {
        const formData = new FormData();
        formData.append("files", heroImage);

        try {
          // Use fetch or axios. Using fetch here to avoid adding axios import if not needed,
          // but let's stick to consistent patterns. I'll use fetch for simplicity here or add axios import.
          // Actually, I'll use the existing axios if available? No.
          // Let's use fetch.
          const token = localStorage.getItem("token");
          const res = await fetch(`${API_URL}/uploads/upload`, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
            },
            body: formData,
          });

          if (!res.ok) throw new Error("Upload failed");
          const data = await res.json();

          if (data.files && data.files.length > 0) {
            finalImageUrl = `http://localhost:5000/api/uploads/download/${data.files[0].filename}`;
          }
        } catch (e) {
          console.error("Hero upload failed", e);
          // Continue without image or throw?
          // Throwing might be better to let user know
          throw new Error("Failed to upload hero image");
        }
      }

      const response = await base44.entities.ForumPost.create({
        title,
        content,
        category,
        image: finalImageUrl || null,
        attachments: attachments
          .filter((f) => f && f.filename) // Filter out invalid files
          .map((f) => ({
            filename: f.filename,
            originalName: f.originalName,
            size: f.size,
            sizeFormatted: f.sizeFormatted,
            mimetype: f.mimetype,
            category: f.category,
            icon: f.icon,
            color: f.color,
            extension: f.extension,
          })),
      });
      return response;
    },
    onSuccess: () => {
      toast.success("Post created successfully!");
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      resetForm();
      onClose();
    },
    onError: (error) => {
      toast.error(
        error.message || error.response?.data?.error || "Failed to create post",
      );
    },
  });

  const resetForm = () => {
    setTitle("");
    setContent("");
    setCategory("general");
    setImageUrl("");
    setAttachments([]);
    setStep(1);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const canSubmit = title.length >= 3 && content.length >= 10;

  const selectedCategory =
    availableCategories.find((c) => c.slug === category) ||
    availableCategories[0];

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
        setImageUrl(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUrlSubmit = () => {
    if (imageUrlInput.trim()) {
      setImageUrl(imageUrlInput.trim());
      setShowUrlInput(false);
      setImageUrlInput("");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="bg-gray-900/95 backdrop-blur-xl border border-white/10 text-white max-w-3xl max-h-[90vh] overflow-y-auto p-0">
        {/* Header with gradient */}
        <div className="bg-gradient-to-r from-purple-600/20 to-blue-600/20 p-6 border-b border-white/10">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              Create New Post
            </DialogTitle>
            <p className="text-gray-400 mt-2">
              Share your thoughts with the community
            </p>
          </DialogHeader>
        </div>

        <div className="p-6 space-y-6">
          {/* Hero Image Selection */}
          <div className="space-y-3">
            <Label className="text-gray-300 text-sm font-medium flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-purple-400" />
              Hero Image (optional)
            </Label>

            {/* Image Preview */}
            <AnimatePresence>
              {imageUrl && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="relative rounded-lg overflow-hidden mb-3"
                >
                  <img
                    src={imageUrl}
                    alt="Preview"
                    className="w-full h-48 object-cover rounded-lg"
                    onError={(e) => (e.target.style.display = "none")}
                  />
                  <button
                    onClick={() => {
                      setImageUrl("");
                      setHeroImage(null);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    className="absolute top-2 right-2 p-2 rounded-full bg-red-500/80 hover:bg-red-500 text-white transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Upload Buttons */}
            {!imageUrl && (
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
                  <div className="w-5 h-5 flex items-center justify-center">
                    <span className="text-sm font-bold text-gray-500 group-hover:text-purple-400">
                      URL
                    </span>
                  </div>
                  <span className="text-sm text-gray-500 group-hover:text-gray-300 transition-colors">
                    Link
                  </span>
                </button>
              </div>
            )}

            {/* URL Input */}
            <AnimatePresence>
              {!imageUrl && showUrlInput && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex gap-2 pt-2"
                >
                  <Input
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="https://example.com/image.jpg"
                    className="flex-1 bg-white/5 border-white/10 text-white placeholder:text-gray-500"
                    onKeyDown={(e) => e.key === "Enter" && handleUrlSubmit()}
                  />
                  <NeonButton variant="secondary" onClick={handleUrlSubmit}>
                    Add
                  </NeonButton>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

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
            <p className="text-xs text-gray-500 text-right">
              {title.length}/200
            </p>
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
                    className={`p-3 rounded-xl border transition-all flex flex-col items-center gap-2 ${
                      isSelected
                        ? "bg-purple-500/20 border-purple-500/50 text-purple-400"
                        : "bg-white/5 border-white/10 text-gray-400 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {typeof IconComponent === "function" ? (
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
            <RichTextEditor
              value={content}
              onChange={setContent}
              placeholder="Write your post content here... (supports rich text)"
              minHeight="250px"
            />
            <div className="flex justify-between text-xs text-gray-500">
              <span>Minimum 10 characters</span>
              <span
                className={
                  content.length < 10 ? "text-red-400" : "text-green-400"
                }
              >
                {content.length} characters
              </span>
            </div>
          </div>

          {/* File Attachments */}
          <div className="space-y-2">
            <Label className="text-gray-300 text-sm font-medium flex items-center gap-2">
              <Upload className="w-4 h-4 text-purple-400" />
              Attachments (optional)
            </Label>
            <FileUploader
              onFilesUploaded={setAttachments}
              maxFiles={5}
              onUploadStart={() => setIsUploading(true)}
              onUploadComplete={() => setIsUploading(false)}
            />
          </div>

          {/* Hero Image Selection */}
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
              disabled={
                !canSubmit || createPostMutation.isPending || isUploading
              }
              className="flex items-center gap-2"
            >
              {createPostMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Uploading...
                </>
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
        {!canSubmit && (title.length > 0 || content.length > 0) && (
          <div className="px-6 pb-4">
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-sm text-red-400">
              {title.length < 3 && <p>• Title must be at least 3 characters</p>}
              {content.length < 10 && (
                <p>• Content must be at least 10 characters</p>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
