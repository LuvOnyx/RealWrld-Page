import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import GlassCard from "@/components/ui/GlassCard";
import NeonButton from "@/components/ui/NeonButton";
import ModerationMenu from "@/components/moderation/ModerationMenu";
import RichTextEditor from "@/components/forum/RichTextEditor";
import DownloadModal from "@/components/forum/DownloadModal";
import FileUploader, { FileAttachments } from "@/components/ui/FileUploader";
import RankBadge from "@/components/ui/RankBadge";
import {
  ArrowLeft,
  MessageSquare,
  Clock,
  User,
  Eye,
  Send,
  Loader2,
  Pin,
  Lock,
  Heart,
  ThumbsUp,
  Repeat2,
  Download,
  CloudOff,
  FileText,
} from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { ClickableImage } from "@/components/ui/ImageViewer";
import LevelBadge from "@/components/gamification/LevelBadge";
import { calculateLevel } from "@/utils/levelUtils";

const API_URL = import.meta.env.VITE_API_URL || "https://digitalrizz.com";

export default function Post() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [replyContent, setReplyContent] = useState("");

  const [replyImages, setReplyImages] = useState([]);

  // Inline reply-to-comment state
  const [replyingTo, setReplyingTo] = useState(null); // reply ID being replied to
  const [inlineReplyContent, setInlineReplyContent] = useState("");

  // Edit Mode State
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editAttachments, setEditAttachments] = useState([]);
  const [isUploadingAttachments, setIsUploadingAttachments] = useState(false);

  // Download Modal State
  const [isDownloadOpen, setIsDownloadOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);

  const urlParams = new URLSearchParams(window.location.search);
  const postId = urlParams.get("id");

  const queryClient = useQueryClient();

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = localStorage.getItem("token");
    const storedUser = localStorage.getItem("user");

    if (!token || !storedUser) {
      navigate("/login");
      return;
    }

    try {
      const userData = JSON.parse(storedUser);
      setUser(userData);
    } catch (e) {
      navigate("/login");
    }
  };

  const { data: post, isLoading: loadingPost } = useQuery({
    queryKey: ["post", postId],
    queryFn: () => base44.entities.ForumPost.get(postId),
    enabled: !!postId,
  });

  const { data: replies = [], isLoading: loadingReplies } = useQuery({
    queryKey: ["replies", postId],
    queryFn: () => base44.entities.Reply.list(postId),
    enabled: !!postId,
  });

  // Like post mutation
  const likePostMutation = useMutation({
    mutationFn: () => base44.entities.ForumPost.like(postId),
    onMutate: async () => {
      await queryClient.cancelQueries(["post", postId]);
      const previousPost = queryClient.getQueryData(["post", postId]);

      queryClient.setQueryData(["post", postId], (old) => {
        if (!old || !user) return old;
        const isLiked = old.likes?.some(
          (l) => l === user.id || l._id === user.id,
        );
        let newLikes = old.likes ? [...old.likes] : [];

        if (isLiked) {
          newLikes = newLikes.filter((l) =>
            typeof l === "object" ? l._id !== user.id : l !== user.id,
          );
        } else {
          newLikes.push(user.id);
        }

        return { ...old, likes: newLikes };
      });

      return { previousPost };
    },
    onError: (err, newTodo, context) => {
      if (context?.previousPost) {
        queryClient.setQueryData(["post", postId], context.previousPost);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["post", postId] });
    },
  });

  // Heart post mutation
  const heartPostMutation = useMutation({
    mutationFn: () => base44.entities.ForumPost.heart(postId),
    onMutate: async () => {
      await queryClient.cancelQueries(["post", postId]);
      const previousPost = queryClient.getQueryData(["post", postId]);

      queryClient.setQueryData(["post", postId], (old) => {
        if (!old || !user) return old;
        const isHearted = old.hearts?.some(
          (h) => h === user.id || h._id === user.id,
        );
        let newHearts = old.hearts ? [...old.hearts] : [];

        if (isHearted) {
          newHearts = newHearts.filter((h) =>
            typeof h === "object" ? h._id !== user.id : h !== user.id,
          );
        } else {
          newHearts.push(user.id);
        }

        return { ...old, hearts: newHearts };
      });

      return { previousPost };
    },
    onError: (err, newTodo, context) => {
      if (context?.previousPost) {
        queryClient.setQueryData(["post", postId], context.previousPost);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["post", postId] });
    },
  });

  // Retweet post mutation
  const retweetMutation = useMutation({
    mutationFn: () => base44.entities.ForumPost.retweet(postId),
    onMutate: async () => {
      await queryClient.cancelQueries(["post", postId]);
      const previousPost = queryClient.getQueryData(["post", postId]);

      queryClient.setQueryData(["post", postId], (old) => {
        if (!old || !user) return old;
        const isRetweeted = old.retweets?.some(
          (r) => r.user === user.id || r.user?._id === user.id,
        );
        let newRetweets = old.retweets ? [...old.retweets] : [];

        if (isRetweeted) {
          newRetweets = newRetweets.filter(
            (r) => (r.user?._id || r.user) !== user.id,
          );
        } else {
          newRetweets.push({
            user: user.id,
            createdAt: new Date().toISOString(),
          });
        }

        return { ...old, retweets: newRetweets };
      });

      return { previousPost };
    },
    onError: (err, newTodo, context) => {
      if (context?.previousPost) {
        queryClient.setQueryData(["post", postId], context.previousPost);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["post", postId] });
    },
  });

  // Like reply mutation
  const likeReplyMutation = useMutation({
    mutationFn: (replyId) => base44.entities.Reply.like(replyId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["replies", postId] });
    },
  });

  // Heart reply mutation
  const heartReplyMutation = useMutation({
    mutationFn: (replyId) => base44.entities.Reply.heart(replyId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["replies", postId] });
    },
  });

  // Reply to a specific comment (nested reply)
  const replyToCommentMutation = useMutation({
    mutationFn: ({ content, parentReplyId }) =>
      base44.entities.Reply.create(postId, content, parentReplyId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["replies", postId] });
      queryClient.invalidateQueries({ queryKey: ["post", postId] });
      setReplyingTo(null);
      setInlineReplyContent("");
    },
  });

  // Create reply mutation
  const replyMutation = useMutation({
    mutationFn: (content) => base44.entities.Reply.create(postId, content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["post", postId] });
      queryClient.invalidateQueries({ queryKey: ["replies", postId] });
      setReplyContent("");
      setReplyImages([]);
    },
  });

  // Update post mutation
  const updatePostMutation = useMutation({
    mutationFn: (data) => base44.entities.ForumPost.update(postId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["post", postId] });
      setIsEditing(false);
    },
  });

  const handleUpdatePost = () => {
    if (!editTitle.trim() || !editContent.trim()) return;

    updatePostMutation.mutate({
      title: editTitle,
      content: editContent,
      attachments: editAttachments.filter((f) => f && f.filename), // Send updated attachments (sanitized)
    });
  };

  const startEditing = () => {
    setEditTitle(post.title);
    setEditContent(post.content);
    setEditAttachments(post.attachments || []); // Load existing attachments
    setIsEditing(true);
  };

  const handleReply = () => {
    if (!replyContent.trim() || post?.isLocked) return;
    replyMutation.mutate(replyContent);
  };

  // Check if current user has liked/hearted/retweeted
  const hasLiked = post?.likes?.some(
    (l) => l._id === user?.id || l === user?.id,
  );
  const hasHearted = post?.hearts?.some(
    (h) => h._id === user?.id || h === user?.id,
  );
  const hasRetweeted = post?.retweets?.some(
    (r) => r.user?._id === user?.id || r.user === user?.id,
  );

  useEffect(() => {
    if (post?.author) {
      console.log("DEBUG: Post Author Data:", post.author);
    }
  }, [post]);

  if (loadingPost) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
      </div>
    );
  }

  if (!post) {
    return (
      <GlassCard className="p-12 text-center">
        <MessageSquare className="w-16 h-16 text-gray-600 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Post Not Found</h2>
        <p className="text-gray-400 mb-6">
          This post may have been deleted or doesn't exist.
        </p>
        <Link to={createPageUrl("Discussions")}>
          <NeonButton>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Discussions
          </NeonButton>
        </Link>
      </GlassCard>
    );
  }

  // Helper for download modal
  const hasAttachment = post.attachments && post.attachments.length > 0;

  const handleDownloadClick = () => {
    if (hasAttachment) {
      setSelectedFile(post.attachments[0]);
      setIsDownloadOpen(true);
    }
  };

  const handleAttachmentClick = (file) => {
    setSelectedFile(file);
    setIsDownloadOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Download Modal */}
      <DownloadModal
        isOpen={isDownloadOpen}
        onClose={() => setIsDownloadOpen(false)}
        file={selectedFile}
      />

      {/* Back Button */}
      <Link
        to={createPageUrl("Discussions")}
        className="inline-flex items-center text-gray-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Discussions
      </Link>

      {/* Main Post */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <GlassCard className="p-4 sm:p-8" glow>
          {/* Header: User Info & Actions */}
          {/* Header: User Info & Actions */}
          <div className="flex items-start justify-between gap-y-0 gap-x-2 mb-6 relative px-1">
            <div className="flex items-start gap-2 flex-1 min-w-0 pt-1">
              {/* Avatar */}
              {post.author?._id || post.author?.id ? (
                <Link
                  to={`/Profile/user/${post.author?._id || post.author?.id}`}
                  className="shrink-0 block group relative"
                >
                  <div className="absolute inset-0 bg-purple-500 rounded-xl blur-md opacity-50 group-hover:opacity-100 transition-opacity duration-500 animate-pulse"></div>
                  <div className="relative w-12 h-12 sm:w-16 sm:h-16 rounded-xl bg-gradient-to-br from-purple-600 to-blue-500 flex items-center justify-center text-white font-bold text-base sm:text-lg shadow-lg shadow-purple-500/50 overflow-hidden ring-2 ring-transparent group-hover:ring-purple-400 transition-all">
                    {post.author?.avatar ? (
                      <img
                        src={post.author.avatar}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      post.author?.username?.[0]?.toUpperCase() || "?"
                    )}
                  </div>
                </Link>
              ) : (
                <div className="shrink-0 w-12 h-12 sm:w-16 sm:h-16 rounded-xl bg-gradient-to-br from-purple-600 to-blue-500 flex items-center justify-center text-white font-bold text-base sm:text-lg shadow-lg shadow-purple-500/30 overflow-hidden">
                  {post.author?.avatar ? (
                    <img
                      src={post.author.avatar}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    post.author?.username?.[0]?.toUpperCase() || "?"
                  )}
                </div>
              )}

              {/* User Metadata */}
              <div className="flex flex-col min-w-0 flex-1 pt-0.5">
                {/* Rank Badge & Level - Now Above Username */}
                <div className="flex items-center gap-2 mb-1">
                  <LevelBadge
                    level={calculateLevel(post.author?.xp || 0) || 1}
                    size="sm"
                  />
                  {(post.author?.primaryRank ||
                    post.author?.rank ||
                    post.author?.role) && (
                    <div className="shrink-0 scale-90 origin-left">
                      <RankBadge
                        rank={
                          post.author.primaryRank ||
                          post.author.rank ||
                          post.author.role
                        }
                        size="sm"
                      />
                    </div>
                  )}
                </div>

                {/* Username Link */}
                {post.author?._id || post.author?.id ? (
                  <Link
                    to={`/Profile/user/${post.author?._id || post.author?.id}`}
                    className="font-bold text-white text-lg hover:text-purple-400 transition-colors flex items-center gap-2 group w-full"
                  >
                    <User className="w-4 h-4 text-purple-500 shrink-0 group-hover:text-purple-400 transition-colors drop-shadow-[0_0_8px_rgba(168,85,247,0.5)]" />
                    <span className="truncate block max-w-full">
                      {post.author?.username || "Anonymous"}
                    </span>
                  </Link>
                ) : (
                  <span className="font-bold text-white text-lg flex items-center gap-2 w-full">
                    <User className="w-4 h-4 text-purple-500 shrink-0 drop-shadow-[0_0_8px_rgba(168,85,247,0.5)]" />
                    <span className="truncate block max-w-full">
                      {post.author?.username || "Anonymous"}
                    </span>
                  </span>
                )}

                <div className="flex items-center flex-wrap gap-x-4 gap-y-1 text-sm font-medium">
                  <span className="flex items-center gap-1.5 shrink-0 text-cyan-400/80">
                    <Clock className="w-4 h-4 text-cyan-400" />
                    {format(new Date(post.createdAt), "MMM d, yyyy")}
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0 text-pink-400/80">
                    <Eye className="w-4 h-4 text-pink-400" />
                    {post.views || 0} views
                  </span>
                </div>
              </div>
            </div>

            {/* Actions: Pin/Lock - Absolute Top Right */}
            <div className="absolute -top-1 right-0 flex items-center gap-2">
              {post.isPinned && (
                <Pin className="w-4 h-4 text-purple-400 drop-shadow-[0_0_8px_rgba(168,85,247,0.5)]" />
              )}
              {post.isLocked && (
                <Lock className="w-4 h-4 text-red-500 drop-shadow-[0_0_8px_rgba(239,68,68,0.5)]" />
              )}
            </div>

            {/* Menu - Pushed down slightly to account for absolute icons */}
            <div className="shrink-0 pt-6">
              <ModerationMenu
                post={post}
                user={user}
                type="post"
                onEdit={startEditing}
              />
            </div>
          </div>

          {/* Title Section */}
          <div className="mb-6">
            {isEditing ? (
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white font-bold text-xl focus:outline-none focus:border-purple-500/50"
              />
            ) : (
              <h1 className="text-2xl sm:text-4xl font-black text-white break-words leading-tight tracking-tight">
                {post.title}
              </h1>
            )}
          </div>

          <div className="prose prose-invert max-w-none break-words overflow-hidden w-full text-sm sm:text-base">
            {isEditing ? (
              <div className="space-y-4">
                <RichTextEditor
                  value={editContent}
                  onChange={setEditContent}
                  placeholder="Edit your post..."
                />

                {/* File Uploader in Edit Mode */}
                <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <h3 className="text-sm font-bold text-gray-300 mb-3 flex items-center gap-2">
                    <Download className="w-4 h-4 text-purple-400" />
                    Manage Attachments
                  </h3>
                  <FileUploader
                    onFilesUploaded={setEditAttachments}
                    maxFiles={5}
                    initialFiles={editAttachments}
                    onUploadStart={() => setIsUploadingAttachments(true)}
                    onUploadComplete={() => setIsUploadingAttachments(false)}
                  />
                </div>

                <div className="flex justify-end gap-3">
                  <NeonButton
                    variant="secondary"
                    onClick={() => setIsEditing(false)}
                  >
                    Cancel
                  </NeonButton>
                  <NeonButton
                    onClick={handleUpdatePost}
                    disabled={
                      updatePostMutation.isPending || isUploadingAttachments
                    }
                  >
                    {updatePostMutation.isPending || isUploadingAttachments ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      "Save Changes"
                    )}
                  </NeonButton>
                </div>
              </div>
            ) : (
              <div
                className="text-gray-300 leading-relaxed"
                dangerouslySetInnerHTML={{ __html: post.content }}
              />
            )}
          </div>

          {/* Post Image */}
          {post.image && (
            <div className="mt-6">
              <ClickableImage
                src={post.image}
                alt={post.title}
                className="rounded-lg max-w-full hover:opacity-90 transition-opacity"
              />
            </div>
          )}

          {/* File Attachments (View Mode) */}
          {!isEditing && post.attachments && post.attachments.length > 0 && (
            <div className="mt-6 pt-6 border-t border-white/10">
              <FileAttachments
                attachments={post.attachments}
                onFileClick={handleAttachmentClick}
              />
            </div>
          )}

          {user && (
            <div className="mt-6 pt-6 border-t border-white/10 flex flex-col gap-4">
              {/* Row 1: Action Buttons */}
              <div className="flex items-center gap-2 w-full">
                {/* Like Button */}
                <button
                  onClick={() => likePostMutation.mutate()}
                  disabled={likePostMutation.isPending}
                  aria-label={hasLiked ? "Unlike post" : "Like post"}
                  className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg transition-all border ${
                    hasLiked
                      ? "bg-blue-500/20 border-blue-500/30 text-blue-400 hover:bg-blue-500/30"
                      : "bg-white/5 border-white/10 text-gray-400 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <ThumbsUp
                    className={`w-4 h-4 ${hasLiked ? "fill-current" : ""}`}
                  />
                  <span className="text-xs sm:text-sm font-medium">
                    {post.likes?.length || 0}
                  </span>
                </button>

                {/* Heart Button */}
                <button
                  onClick={() => heartPostMutation.mutate()}
                  disabled={heartPostMutation.isPending}
                  aria-label={hasHearted ? "Unheart post" : "Heart post"}
                  className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg transition-all border ${
                    hasHearted
                      ? "bg-red-500/20 border-red-500/30 text-red-400 hover:bg-red-500/30"
                      : "bg-white/5 border-white/10 text-gray-400 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${hasHearted ? "fill-current" : ""}`}
                  />
                  <span className="text-xs sm:text-sm font-medium">
                    {post.hearts?.length || 0}
                  </span>
                </button>

                {/* Retweet Button */}
                <button
                  onClick={() => retweetMutation.mutate()}
                  disabled={retweetMutation.isPending}
                  aria-label={hasRetweeted ? "Undo retweet" : "Retweet post"}
                  className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg transition-all border ${
                    hasRetweeted
                      ? "bg-green-500/20 border-green-500/30 text-green-400 hover:bg-green-500/30"
                      : "bg-white/5 border-white/10 text-gray-400 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Repeat2 className="w-4 h-4" />
                  <span className="text-xs sm:text-sm font-medium">
                    {post.retweets?.length || 0}
                  </span>
                </button>
              </div>

              {/* Row 2: Download Button */}
              <button
                onClick={handleDownloadClick}
                disabled={!hasAttachment}
                className={`
                    w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl transition-all border font-bold tracking-wide
                    ${
                      hasAttachment
                        ? "bg-gradient-to-r from-purple-600/20 to-blue-600/20 border-purple-500/30 text-purple-300 hover:text-white hover:border-purple-500/50 hover:bg-purple-600/30 shadow-lg shadow-purple-900/20"
                        : "bg-white/5 border-white/5 text-gray-600 cursor-not-allowed opacity-60"
                    }
                  `}
              >
                {hasAttachment ? (
                  <Download className="w-4 h-4 animate-pulse" />
                ) : (
                  <CloudOff className="w-4 h-4" />
                )}
                <span className="text-sm">
                  {hasAttachment ? "DOWNLOAD" : "NO DOWNLOAD"}
                </span>
              </button>
            </div>
          )}
        </GlassCard>
      </motion.div>

      {/* Replies Section */}
      <div>
        <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-purple-400" />
          Comments ({replies.length})
        </h2>

        {/* Comments List */}
        <div className="space-y-3 mb-6">
          {loadingReplies ? (
            <div className="flex items-center justify-center h-24">
              <Loader2 className="w-6 h-6 text-purple-500 animate-spin" />
            </div>
          ) : replies.length === 0 ? (
            <GlassCard className="p-8 text-center" hover={false}>
              <MessageSquare className="w-10 h-10 text-gray-600 mx-auto mb-3" />
              <p className="text-gray-400">
                No comments yet. Be the first to start the conversation!
              </p>
            </GlassCard>
          ) : (
            replies.map((reply, i) => (
              <CommentCard
                key={reply._id || reply.id}
                reply={reply}
                user={user}
                postId={postId}
                index={i}
                isLocked={post?.isLocked}
                likeReplyMutation={likeReplyMutation}
                heartReplyMutation={heartReplyMutation}
                replyToCommentMutation={replyToCommentMutation}
                replyingTo={replyingTo}
                setReplyingTo={setReplyingTo}
                inlineReplyContent={inlineReplyContent}
                setInlineReplyContent={setInlineReplyContent}
              />
            ))
          )}
        </div>

        {/* Write a Comment Form — Bottom */}
        {user && !post.isLocked ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6"
          >
            <GlassCard
              className="p-4 sm:p-6 border-purple-500/20"
              hover={false}
            >
              <div className="flex items-start gap-3">
                <Link
                  to={createPageUrl(`profile?id=${user.id}`)}
                  className="shrink-0"
                >
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-purple-600/30 to-blue-500/30 flex items-center justify-center overflow-hidden border border-purple-500/20 hover:border-purple-500/50 transition-colors">
                    {user.avatar ? (
                      <img
                        src={user.avatar}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-sm font-bold text-purple-400">
                        {user.username?.[0]?.toUpperCase() || "?"}
                      </span>
                    )}
                  </div>
                </Link>
                <div className="flex-1 min-w-0">
                  <RichTextEditor
                    value={replyContent}
                    onChange={setReplyContent}
                    placeholder="Write a comment..."
                    images={replyImages}
                    onImageUpload={(urls) =>
                      setReplyImages([...replyImages, ...urls])
                    }
                    onImageRemove={(index) =>
                      setReplyImages(replyImages.filter((_, i) => i !== index))
                    }
                  />
                  <div className="flex justify-end gap-2 mt-3">
                    {replyContent.trim() && (
                      <button
                        onClick={() => setReplyContent("")}
                        className="px-3 py-1.5 rounded-lg text-xs text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      onClick={handleReply}
                      disabled={!replyContent.trim() || replyMutation.isPending}
                      className={`
                        relative overflow-hidden group px-5 py-1.5 rounded-xl font-semibold text-sm text-white shadow-lg transition-all duration-300
                        ${
                          !replyContent.trim() || replyMutation.isPending
                            ? "bg-gray-700 cursor-not-allowed opacity-50"
                            : "bg-gradient-to-r from-purple-600 to-blue-600 hover:scale-[1.02] hover:shadow-purple-500/30 shadow-purple-500/10"
                        }
                      `}
                    >
                      <div className="absolute inset-0 bg-white/20 group-hover:translate-x-full transition-transform duration-700 -skew-x-12" />
                      <div className="relative flex items-center gap-2">
                        {replyMutation.isPending ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <>
                            <Send className="w-3.5 h-3.5" />
                            <span>Comment</span>
                          </>
                        )}
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            </GlassCard>
          </motion.div>
        ) : post?.isLocked ? (
          <GlassCard className="p-6 text-center border-red-500/30 mt-6">
            <Lock className="w-8 h-8 text-red-400 mx-auto mb-2" />
            <p className="text-gray-400">
              This topic is locked. No new comments can be added.
            </p>
          </GlassCard>
        ) : !user ? (
          <GlassCard className="p-6 text-center mt-6">
            <p className="text-gray-400 mb-4">
              Sign in to comment on this post
            </p>
            <Link to={createPageUrl("Login")}>
              <NeonButton>Sign In</NeonButton>
            </Link>
          </GlassCard>
        ) : null}
      </div>
    </div>
  );
}

/* ─── Comment Card Component ─── */
function CommentCard({
  reply,
  user,
  postId,
  index,
  isLocked,
  likeReplyMutation,
  heartReplyMutation,
  replyToCommentMutation,
  replyingTo,
  setReplyingTo,
  inlineReplyContent,
  setInlineReplyContent,
  isNested = false,
}) {
  const replyId = reply._id || reply.id;
  const authorId = reply.author?._id || reply.author?.id;
  const hasLiked = reply.likes?.some(
    (l) => l._id === user?.id || l === user?.id,
  );
  const hasHearted = reply.hearts?.some(
    (h) => h._id === user?.id || h === user?.id,
  );
  const isReplyingHere = replyingTo === replyId;

  const handleInlineReply = () => {
    if (!inlineReplyContent.trim()) return;
    replyToCommentMutation.mutate({
      content: inlineReplyContent,
      parentReplyId: replyId,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: isNested ? 0 : index * 0.04 }}
    >
      <div
        className={`
          relative group
          ${
            isNested
              ? "pl-4 sm:pl-5 border-l-2 border-purple-500/20 hover:border-purple-500/40 transition-colors"
              : ""
          }
        `}
      >
        <GlassCard
          className={`
            ${isNested ? "p-3 sm:p-4" : "p-4 sm:p-5"}
            hover:border-purple-500/20 transition-all duration-300
          `}
          hover={false}
        >
          {/* Comment Header */}
          <div className="flex items-start gap-2.5 sm:gap-3">
            {/* Avatar — Clickable */}
            <Link
              to={authorId ? createPageUrl(`profile?id=${authorId}`) : "#"}
              className="shrink-0 group/avatar"
            >
              <div
                className={`
                ${isNested ? "w-7 h-7 sm:w-8 sm:h-8" : "w-9 h-9 sm:w-10 sm:h-10"}
                rounded-xl bg-gradient-to-br from-purple-600/30 to-blue-500/30 
                flex items-center justify-center overflow-hidden 
                border border-purple-500/20 group-hover/avatar:border-purple-500/50 
                group-hover/avatar:scale-105 transition-all duration-200
                ring-0 group-hover/avatar:ring-2 group-hover/avatar:ring-purple-500/30
              `}
              >
                {reply.author?.avatar ? (
                  <img
                    src={reply.author.avatar}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span
                    className={`font-bold text-purple-400 ${isNested ? "text-xs" : "text-sm"}`}
                  >
                    {reply.author?.username?.[0]?.toUpperCase() || "?"}
                  </span>
                )}
              </div>
            </Link>

            {/* Content */}
            <div className="flex-1 min-w-0">
              {/* Author Line */}
              <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 mb-1.5">
                <LevelBadge
                  level={calculateLevel(reply.author?.xp || 0) || 1}
                  size="sm"
                />
                {(reply.author?.primaryRank ||
                  reply.author?.rank ||
                  reply.author?.role) && (
                  <div className="shrink-0 scale-[0.8] sm:scale-[0.85] origin-left">
                    <RankBadge
                      rank={
                        reply.author.primaryRank ||
                        reply.author.rank ||
                        reply.author.role
                      }
                      size="sm"
                    />
                  </div>
                )}
                {/* Username — Clickable */}
                <Link
                  to={authorId ? createPageUrl(`profile?id=${authorId}`) : "#"}
                  className="font-semibold text-white text-sm sm:text-[15px] hover:text-purple-400 transition-colors truncate max-w-[140px] sm:max-w-none"
                >
                  {reply.author?.username || "Anonymous"}
                </Link>
                <span className="text-[10px] sm:text-xs text-gray-500 shrink-0">
                  {format(new Date(reply.createdAt), "MMM d")}
                  <span className="hidden sm:inline">
                    {" "}
                    at {format(new Date(reply.createdAt), "h:mm a")}
                  </span>
                </span>
                {reply.isEdited && (
                  <span className="text-[10px] text-gray-600 italic">
                    (edited)
                  </span>
                )}
                <div className="ml-auto">
                  <ModerationMenu post={reply} user={user} type="reply" />
                </div>
              </div>

              {/* Reply-to indicator */}
              {reply.parentReply && (
                <div className="flex items-center gap-1.5 mb-1.5 text-xs text-purple-400/70">
                  <svg
                    className="w-3 h-3 rotate-180"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3 10h10a5 5 0 015 5v4M3 10l4-4M3 10l4 4"
                    />
                  </svg>
                  <span>
                    replying to{" "}
                    <span className="font-medium text-purple-400">
                      {reply.parentReply?.author?.username || "someone"}
                    </span>
                  </span>
                </div>
              )}

              {/* Comment Body */}
              <div
                className="text-gray-300 text-sm sm:text-[15px] leading-relaxed break-words"
                dangerouslySetInnerHTML={{ __html: reply.content }}
              />

              {/* Action Buttons */}
              {user && (
                <div className="flex items-center gap-1 mt-2.5 -ml-1">
                  {/* Like */}
                  <button
                    onClick={() => likeReplyMutation.mutate(replyId)}
                    disabled={likeReplyMutation.isPending}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-all text-xs font-medium ${
                      hasLiked
                        ? "bg-blue-500/15 text-blue-400 hover:bg-blue-500/25"
                        : "text-gray-500 hover:bg-white/5 hover:text-gray-300"
                    }`}
                  >
                    <ThumbsUp
                      className={`w-3.5 h-3.5 ${hasLiked ? "fill-current" : ""}`}
                    />
                    {(reply.likes?.length || 0) > 0 && (
                      <span>{reply.likes.length}</span>
                    )}
                  </button>

                  {/* Heart */}
                  <button
                    onClick={() => heartReplyMutation.mutate(replyId)}
                    disabled={heartReplyMutation.isPending}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-all text-xs font-medium ${
                      hasHearted
                        ? "bg-red-500/15 text-red-400 hover:bg-red-500/25"
                        : "text-gray-500 hover:bg-white/5 hover:text-gray-300"
                    }`}
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${hasHearted ? "fill-current" : ""}`}
                    />
                    {(reply.hearts?.length || 0) > 0 && (
                      <span>{reply.hearts.length}</span>
                    )}
                  </button>

                  {/* Reply Button */}
                  {!isLocked && (
                    <button
                      onClick={() => {
                        if (isReplyingHere) {
                          setReplyingTo(null);
                          setInlineReplyContent("");
                        } else {
                          setReplyingTo(replyId);
                          setInlineReplyContent("");
                        }
                      }}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-all text-xs font-medium ${
                        isReplyingHere
                          ? "bg-purple-500/15 text-purple-400"
                          : "text-gray-500 hover:bg-white/5 hover:text-gray-300"
                      }`}
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Reply</span>
                    </button>
                  )}
                </div>
              )}

              {/* Inline Reply Form */}
              {isReplyingHere && user && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-3 pt-3 border-t border-white/5"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-purple-600/30 to-blue-500/30 flex items-center justify-center overflow-hidden border border-purple-500/20 shrink-0">
                      {user.avatar ? (
                        <img
                          src={user.avatar}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xs font-bold text-purple-400">
                          {user.username?.[0]?.toUpperCase() || "?"}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[10px] text-purple-400/70 mb-1.5 flex items-center gap-1">
                        <svg
                          className="w-3 h-3 rotate-180"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M3 10h10a5 5 0 015 5v4M3 10l4-4M3 10l4 4"
                          />
                        </svg>
                        Replying to{" "}
                        <span className="font-medium">
                          {reply.author?.username}
                        </span>
                      </div>
                      <textarea
                        autoFocus
                        value={inlineReplyContent}
                        onChange={(e) => setInlineReplyContent(e.target.value)}
                        placeholder={`Reply to ${reply.author?.username || "this comment"}...`}
                        rows={2}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/20 resize-none transition-all"
                      />
                      <div className="flex justify-end gap-2 mt-2">
                        <button
                          onClick={() => {
                            setReplyingTo(null);
                            setInlineReplyContent("");
                          }}
                          className="px-3 py-1 rounded-lg text-xs text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleInlineReply}
                          disabled={
                            !inlineReplyContent.trim() ||
                            replyToCommentMutation.isPending
                          }
                          className={`flex items-center gap-1.5 px-4 py-1 rounded-xl text-xs font-semibold text-white transition-all ${
                            !inlineReplyContent.trim() ||
                            replyToCommentMutation.isPending
                              ? "bg-gray-700 opacity-50 cursor-not-allowed"
                              : "bg-gradient-to-r from-purple-600 to-blue-600 hover:shadow-lg hover:shadow-purple-500/20"
                          }`}
                        >
                          {replyToCommentMutation.isPending ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <>
                              <Send className="w-3 h-3" />
                              Reply
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </GlassCard>

        {/* Nested Replies */}
        {reply.nestedReplies?.length > 0 && (
          <div className="mt-2 ml-6 sm:ml-10 space-y-2">
            {reply.nestedReplies.map((nested, ni) => (
              <CommentCard
                key={nested._id || nested.id}
                reply={nested}
                user={user}
                postId={postId}
                index={ni}
                likeReplyMutation={likeReplyMutation}
                heartReplyMutation={heartReplyMutation}
                replyToCommentMutation={replyToCommentMutation}
                replyingTo={replyingTo}
                setReplyingTo={setReplyingTo}
                inlineReplyContent={inlineReplyContent}
                setInlineReplyContent={setInlineReplyContent}
                isNested={true}
              />
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
