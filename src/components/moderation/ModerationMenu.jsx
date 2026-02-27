import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import NeonButton from "@/components/ui/NeonButton";
import {
  MoreVertical,
  Pin,
  Lock,
  Edit,
  Trash2,
  Shield,
  Loader2,
} from "lucide-react";
import { createPageUrl } from "@/utils";

export default function ModerationMenu({ post, user, type = "post", onEdit }) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteReason, setDeleteReason] = useState("");
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const isAdmin = user?.role === "admin";
  const isAuthor = post?.author_email === user?.email;

  if (!isAdmin && !isAuthor) return null;

  const logAction = async (action, targetType, targetId, reason = "") => {
    await base44.entities.ModerationLog.create({
      moderator_email: user.email,
      moderator_name: user.full_name || user.email,
      action,
      target_type: targetType,
      target_id: targetId,
      target_title: post.title || post.content?.substring(0, 50),
      reason,
      details: JSON.stringify({ timestamp: new Date().toISOString() }),
    });
  };

  const pinMutation = useMutation({
    mutationFn: async () => {
      await base44.entities.ForumPost.pin(post.id);
      await logAction(post.isPinned ? "unpin" : "pin", "post", post.id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["post"] });
    },
  });

  const lockMutation = useMutation({
    mutationFn: async () => {
      await base44.entities.ForumPost.lock(post.id);
      await logAction(post.isLocked ? "unlock" : "lock", "post", post.id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["post"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const entity = type === "post" ? "ForumPost" : "Reply";
      await base44.entities[entity].delete(post.id);
      await logAction(`delete_${type}`, type, post.id, deleteReason);
    },
    onMutate: async () => {
      setShowDeleteDialog(false); // Close immediately

      // Optimistic update for posts list
      await queryClient.cancelQueries(["posts"]);
      const previousPosts = queryClient.getQueryData(["posts"]);

      if (previousPosts) {
        queryClient.setQueryData(["posts"], (old) => {
          if (!old) return old;
          // Handle both array and paginated response structures if needed,
          // assuming 'pages' for infinite query or simple array.
          // Simplified check for array:
          if (Array.isArray(old)) return old.filter((p) => p.id !== post.id);
          // If it's infinite query data structure (pages array)
          if (old.pages) {
            return {
              ...old,
              pages: old.pages.map((page) => ({
                ...page,
                posts: page.posts
                  ? page.posts.filter((p) => p.id !== post.id)
                  : [],
              })),
            };
          }
          return old;
        });
      }

      return { previousPosts };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["post"] });
      queryClient.invalidateQueries({ queryKey: ["replies"] });

      if (type === "post") {
        navigate(createPageUrl("Discussions"));
      }
    },
    onError: (err, newTodo, context) => {
      // Rollback if needed
      if (context?.previousPosts) {
        queryClient.setQueryData(["posts"], context.previousPosts);
      }
      toast.error("Failed to delete");
      setShowDeleteDialog(true); // Re-open on error
    },
  });

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="p-2 rounded-lg hover:bg-white/5 transition-colors">
            <MoreVertical className="w-4 h-4 text-gray-400" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          className="bg-gray-900 border-white/10"
          align="end"
        >
          {isAdmin && type === "post" && (
            <>
              <DropdownMenuItem
                onClick={() => pinMutation.mutate()}
                className="text-white hover:bg-white/5 cursor-pointer"
              >
                <Pin className="w-4 h-4 mr-2" />
                {post.isPinned ? "Unpin" : "Pin"} Post
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onEdit && onEdit(post)}
                className="text-white hover:bg-white/5 cursor-pointer"
              >
                <Edit className="w-4 h-4 mr-2" />
                Edit Post
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => lockMutation.mutate()}
                className="text-white hover:bg-white/5 cursor-pointer"
              >
                <Lock className="w-4 h-4 mr-2" />
                {post.isLocked ? "Unlock" : "Lock"} Thread
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-white/10" />
            </>
          )}

          {(isAdmin || isAuthor) && (
            <DropdownMenuItem
              onClick={() => setShowDeleteDialog(true)}
              className="text-red-400 hover:bg-red-500/10 cursor-pointer"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Delete {type}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="bg-gray-900 border border-white/10 text-white">
          <DialogHeader>
            <DialogTitle>Delete {type}?</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-gray-400">
              This action cannot be undone. The {type} will be permanently
              deleted.
            </p>
            {isAdmin && (
              <div>
                <Label className="text-gray-300">Reason (optional)</Label>
                <Textarea
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  placeholder="Reason for deletion..."
                  className="bg-white/5 border-white/10 text-white mt-2"
                  rows={3}
                />
              </div>
            )}
            <div className="flex justify-end gap-3">
              <NeonButton
                variant="secondary"
                onClick={() => setShowDeleteDialog(false)}
                disabled={deleteMutation.isPending}
              >
                Cancel
              </NeonButton>
              <NeonButton
                onClick={() => deleteMutation.mutate()}
                className="bg-red-600 hover:bg-red-700 flex items-center gap-2"
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  "Delete"
                )}
              </NeonButton>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
