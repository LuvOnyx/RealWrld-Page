import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import GlassCard from "@/components/ui/GlassCard";
import NeonButton from "@/components/ui/NeonButton";
import ModerationMenu from "@/components/moderation/ModerationMenu";
import RichTextEditor from "@/components/forum/RichTextEditor";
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
  Repeat2
} from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { ClickableImage } from "@/components/ui/ImageViewer";
import { FileAttachments } from "@/components/ui/FileUploader";

export default function Post() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [replyContent, setReplyContent] = useState("");
  const [replyImages, setReplyImages] = useState([]);

  const urlParams = new URLSearchParams(window.location.search);
  const postId = urlParams.get('id');

  const queryClient = useQueryClient();

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    
    if (!token || !storedUser) {
      navigate('/login');
      return;
    }

    try {
      const userData = JSON.parse(storedUser);
      setUser(userData);
    } catch (e) {
      navigate('/login');
    }
  };

  const { data: post, isLoading: loadingPost } = useQuery({
    queryKey: ['post', postId],
    queryFn: () => base44.entities.ForumPost.get(postId),
    enabled: !!postId
  });

  const { data: replies = [], isLoading: loadingReplies } = useQuery({
    queryKey: ['replies', postId],
    queryFn: () => base44.entities.Reply.list(postId),
    enabled: !!postId
  });

  // Like post mutation
  const likePostMutation = useMutation({
    mutationFn: () => base44.entities.ForumPost.like(postId),
    onSuccess: () => {
      queryClient.invalidateQueries(['post', postId]);
    }
  });

  // Heart post mutation
  const heartPostMutation = useMutation({
    mutationFn: () => base44.entities.ForumPost.heart(postId),
    onSuccess: () => {
      queryClient.invalidateQueries(['post', postId]);
    }
  });

  // Retweet post mutation
  const retweetMutation = useMutation({
    mutationFn: () => base44.entities.ForumPost.retweet(postId),
    onSuccess: () => {
      queryClient.invalidateQueries(['post', postId]);
    }
  });

  // Like reply mutation
  const likeReplyMutation = useMutation({
    mutationFn: (replyId) => base44.entities.Reply.like(replyId),
    onSuccess: () => {
      queryClient.invalidateQueries(['replies', postId]);
    }
  });

  // Create reply mutation
  const replyMutation = useMutation({
    mutationFn: (content) => base44.entities.Reply.create(postId, content),
    onSuccess: () => {
      queryClient.invalidateQueries(['replies', postId]);
      queryClient.invalidateQueries(['post', postId]);
      setReplyContent("");
      setReplyImages([]);
    }
  });

  const handleReply = () => {
    if (!replyContent.trim() || post?.isLocked) return;
    replyMutation.mutate(replyContent);
  };

  // Check if current user has liked/hearted/retweeted
  const hasLiked = post?.likes?.some(l => l._id === user?.id || l === user?.id);
  const hasHearted = post?.hearts?.some(h => h._id === user?.id || h === user?.id);
  const hasRetweeted = post?.retweets?.some(r => r.user?._id === user?.id || r.user === user?.id);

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
        <p className="text-gray-400 mb-6">This post may have been deleted or doesn't exist.</p>
        <Link to={createPageUrl("Discussions")}>
          <NeonButton>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Discussions
          </NeonButton>
        </Link>
      </GlassCard>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <Link to={createPageUrl("Discussions")} className="inline-flex items-center text-gray-400 hover:text-white transition-colors">
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Discussions
      </Link>

      {/* Main Post */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <GlassCard className="p-8" glow>
          <div className="flex items-start gap-4 mb-6">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-purple-600 to-blue-500 flex items-center justify-center text-white font-bold text-xl shrink-0 shadow-lg shadow-purple-500/30 overflow-hidden">
              {post.author?.avatar ? (
                <img src={post.author.avatar} alt="" className="w-full h-full object-cover" />
              ) : (
                post.author?.username?.[0]?.toUpperCase() || "?"
              )}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                {post.isPinned && (
                  <Pin className="w-4 h-4 text-purple-400" />
                )}
                {post.isLocked && (
                  <Lock className="w-4 h-4 text-red-400" />
                )}
                <h1 className="text-2xl font-bold text-white flex-1">{post.title}</h1>
                <ModerationMenu post={post} user={user} type="post" />
              </div>
              <div className="flex items-center gap-4 text-sm text-gray-400">
                <span className="flex items-center gap-1">
                  <User className="w-4 h-4" />
                  {post.author?.username || 'Anonymous'}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  {format(new Date(post.createdAt), "MMMM d, yyyy 'at' h:mm a")}
                </span>
                <span className="flex items-center gap-1">
                  <Eye className="w-4 h-4" />
                  {post.views || 0} views
                </span>
              </div>
            </div>
          </div>

          <div className="prose prose-invert max-w-none break-words overflow-hidden w-full">
            <div
              className="text-gray-300 leading-relaxed"
              dangerouslySetInnerHTML={{ __html: post.content }}
            />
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

          {/* File Attachments */}
          {post.attachments && post.attachments.length > 0 && (
            <div className="mt-6 pt-6 border-t border-white/10">
              <FileAttachments attachments={post.attachments} />
            </div>
          )}

          {user && (
            <div className="mt-6 pt-6 border-t border-white/10 flex items-center flex-wrap gap-3">
              {/* Like Button */}
              <button
                onClick={() => likePostMutation.mutate()}
                disabled={likePostMutation.isPending}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all border ${hasLiked
                  ? 'bg-blue-500/20 border-blue-500/30 text-blue-400 hover:bg-blue-500/30'
                  : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10 hover:text-white'
                  }`}
              >
                <ThumbsUp className={`w-4 h-4 ${hasLiked ? 'fill-current' : ''}`} />
                <span className="text-sm font-medium">{post.likes?.length || 0}</span>
              </button>

              {/* Heart Button */}
              <button
                onClick={() => heartPostMutation.mutate()}
                disabled={heartPostMutation.isPending}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all border ${hasHearted
                  ? 'bg-red-500/20 border-red-500/30 text-red-400 hover:bg-red-500/30'
                  : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10 hover:text-white'
                  }`}
              >
                <Heart className={`w-4 h-4 ${hasHearted ? 'fill-current' : ''}`} />
                <span className="text-sm font-medium">{post.hearts?.length || 0}</span>
              </button>

              {/* Retweet Button */}
              <button
                onClick={() => retweetMutation.mutate()}
                disabled={retweetMutation.isPending}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all border ${hasRetweeted
                  ? 'bg-green-500/20 border-green-500/30 text-green-400 hover:bg-green-500/30'
                  : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10 hover:text-white'
                  }`}
              >
                <Repeat2 className="w-4 h-4" />
                <span className="text-sm font-medium">{post.retweets?.length || 0}</span>
              </button>

              {/* Comments count */}
              <div className="flex items-center gap-2 px-4 py-2 text-gray-400">
                <MessageSquare className="w-4 h-4" />
                <span className="text-sm">{post.comments_count || replies.length || 0} comments</span>
              </div>
            </div>
          )}
        </GlassCard>
      </motion.div>

      {/* Replies Section */}
      <div>
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-purple-400" />
          Comments ({replies.length})
        </h2>

        <div className="space-y-4">
          {loadingReplies ? (
            <div className="flex items-center justify-center h-24">
              <Loader2 className="w-6 h-6 text-purple-500 animate-spin" />
            </div>
          ) : replies.length === 0 ? (
            <GlassCard className="p-8 text-center">
              <p className="text-gray-400">No comments yet. Be the first to respond!</p>
            </GlassCard>
          ) : (
            replies.map((reply, i) => (
              <motion.div
                key={reply._id || reply.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <GlassCard className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-600/30 to-blue-500/30 flex items-center justify-center text-purple-400 font-semibold shrink-0 border border-purple-500/20 overflow-hidden">
                      {reply.author?.avatar ? (
                        <img src={reply.author.avatar} alt="" className="w-full h-full object-cover" />
                      ) : (
                        reply.author?.username?.[0]?.toUpperCase() || "?"
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-semibold text-white">{reply.author?.username || 'Anonymous'}</span>
                        <span className="text-xs text-gray-500">
                          {format(new Date(reply.createdAt), "MMM d, yyyy 'at' h:mm a")}
                        </span>
                        {reply.isEdited && (
                          <span className="text-xs text-gray-600">(edited)</span>
                        )}
                        <div className="ml-auto">
                          <ModerationMenu post={reply} user={user} type="reply" />
                        </div>
                      </div>
                      <div
                        className="text-gray-300"
                        dangerouslySetInnerHTML={{ __html: reply.content }}
                      />

                      {/* Like Button for Reply */}
                      {user && (
                        <div className="mt-3">
                          <button
                            onClick={() => likeReplyMutation.mutate(reply._id || reply.id)}
                            disabled={likeReplyMutation.isPending}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-all border text-sm ${reply.likes?.some(l => l._id === user?.id || l === user?.id)
                              ? 'bg-blue-500/20 border-blue-500/30 text-blue-400'
                              : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
                              }`}
                          >
                            <ThumbsUp className="w-3 h-3" />
                            <span>{reply.likes?.length || 0}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Nested Replies */}
                  {reply.nestedReplies?.length > 0 && (
                    <div className="ml-14 mt-4 space-y-3 border-l-2 border-purple-500/20 pl-4">
                      {reply.nestedReplies.map((nested) => (
                        <div key={nested._id} className="flex items-start gap-3">
                          <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-400 text-sm font-semibold">
                            {nested.author?.username?.[0]?.toUpperCase() || "?"}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-medium text-white text-sm">{nested.author?.username}</span>
                              <span className="text-xs text-gray-500">
                                {format(new Date(nested.createdAt), "MMM d")}
                              </span>
                            </div>
                            <p className="text-gray-400 text-sm">{nested.content}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </GlassCard>
              </motion.div>
            ))
          )}
        </div>
      </div>

      {/* Reply Form */}
      {user && !post.isLocked ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <GlassCard className="p-6">
            <h3 className="font-semibold text-white mb-4">Write a Comment</h3>
            <RichTextEditor
              value={replyContent}
              onChange={setReplyContent}
              placeholder="Share your thoughts..."
              images={replyImages}
              onImageUpload={(urls) => setReplyImages([...replyImages, ...urls])}
              onImageRemove={(index) => setReplyImages(replyImages.filter((_, i) => i !== index))}
            />
            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-white/5 bg-black/20 -mx-6 -mb-6 px-6 py-4 rounded-b-xl">
              <button
                onClick={() => setReplyContent("")}
                disabled={!replyContent || replyMutation.isPending}
                 className="px-4 py-2 rounded-lg text-sm text-gray-400 hover:text-white hover:bg-white/5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                onClick={handleReply}
                disabled={!replyContent.trim() || replyMutation.isPending}
                className={`
                  relative overflow-hidden group px-6 py-2 rounded-xl font-bold text-white shadow-lg transition-all duration-300
                  ${(!replyContent.trim() || replyMutation.isPending) 
                    ? 'bg-gray-700 cursor-not-allowed opacity-50' 
                    : 'bg-gradient-to-r from-purple-600 to-pink-600 hover:scale-105 hover:shadow-purple-500/50 shadow-purple-500/20'}
                `}
              >
                <div className="absolute inset-0 bg-white/20 group-hover:translate-x-full transition-transform duration-700 -skew-x-12" />
                <div className="relative flex items-center gap-2">
                  {replyMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Send className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                      <span>Post Comment</span>
                    </>
                  )}
                </div>
              </button>
            </div>
          </GlassCard>
        </motion.div>
      ) : post?.isLocked ? (
        <GlassCard className="p-6 text-center border-red-500/30">
          <Lock className="w-8 h-8 text-red-400 mx-auto mb-2" />
          <p className="text-gray-400">This topic is locked. No new comments can be added.</p>
        </GlassCard>
      ) : (
        <GlassCard className="p-6 text-center">
          <p className="text-gray-400 mb-4">Sign in to comment on this post</p>
          <Link to={createPageUrl("Login")}>
            <NeonButton>
              Sign In
            </NeonButton>
          </Link>
        </GlassCard>
      )}
    </div>
  );
}
