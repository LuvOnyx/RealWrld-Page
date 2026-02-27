import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  Check,
  MessageSquare,
  Heart,
  ThumbsUp,
  Repeat2,
  AtSign,
  UserPlus,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { formatDistanceToNow } from "date-fns";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "https://digitalrizz.com/api";

const api = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default function NotificationBell({ user }) {
  const [isOpen, setIsOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: notificationsData = { notifications: [], unreadCount: 0 } } =
    useQuery({
      queryKey: ["notifications", user?.id],
      queryFn: async () => {
        const response = await api.get("/notifications");
        return response.data;
      },
      enabled: !!user,
      refetchInterval: 30000,
    });

  const markReadMutation = useMutation({
    mutationFn: async (notificationId) => {
      await api.patch(`/notifications/${notificationId}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      await api.post("/notifications/read-all");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const getNotificationIcon = (type) => {
    switch (type) {
      case "post_like":
        return <ThumbsUp className="w-4 h-4 text-blue-400" />;
      case "post_heart":
        return <Heart className="w-4 h-4 text-red-400" />;
      case "post_retweet":
        return <Repeat2 className="w-4 h-4 text-green-400" />;
      case "post_reply":
        return <MessageSquare className="w-4 h-4 text-purple-400" />;
      case "reply_like":
        return <ThumbsUp className="w-4 h-4 text-blue-400" />;
      case "mention":
        return <AtSign className="w-4 h-4 text-yellow-400" />;
      case "follow":
        return <UserPlus className="w-4 h-4 text-green-400" />;
      case "new_message":
      case "direct_message":
        return <MessageSquare className="w-4 h-4 text-cyan-400" />;
      default:
        return <Bell className="w-4 h-4 text-gray-400" />;
    }
  };

  const notifications = notificationsData.notifications || [];
  const unreadCount = notificationsData.unreadCount || 0;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button className="relative p-2 rounded-lg hover:bg-white/5 transition-colors group">
          <Bell className="w-5 h-5 text-gray-400 group-hover:text-white transition-colors" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-gradient-to-r from-purple-600 to-blue-500 rounded-full text-[10px] font-bold text-white flex items-center justify-center shadow-lg shadow-purple-500/30 animate-pulse">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="
          w-80 md:w-96 
          bg-[#0F1115]/95 backdrop-blur-xl 
          border border-purple-500/20 
          rounded-2xl shadow-2xl shadow-purple-500/10 
          p-0 overflow-hidden
          animate-in fade-in-0 zoom-in-95
          data-[side=bottom]:slide-in-from-top-2
        "
        align="end"
        sideOffset={8}
      >
        {/* Glow Effects */}
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-purple-500/50 to-transparent opacity-50" />
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent opacity-50" />

        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-white/5 bg-[#0F1115]/50 backdrop-blur-md sticky top-0 z-10">
          <h3 className="font-bold text-white flex items-center gap-2 text-sm md:text-base">
            <div className="w-6 h-6 rounded-lg bg-purple-500/20 flex items-center justify-center">
              <Bell className="w-3.5 h-3.5 text-purple-400" />
            </div>
            Notifications
          </h3>
          {unreadCount > 0 && (
            <button
              onClick={() => markAllReadMutation.mutate()}
              className="text-xs font-medium text-purple-400 hover:text-purple-300 flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-purple-500/10 transition-colors"
            >
              <Check className="w-3 h-3" />
              Mark all read
            </button>
          )}
        </div>

        {/* Notifications List */}
        <div className="max-h-[60vh] md:max-h-96 overflow-y-auto custom-scrollbar">
          {notifications.length === 0 ? (
            <div className="p-8 text-center flex flex-col items-center justify-center min-h-[200px]">
              <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mb-4">
                <Bell className="w-8 h-8 text-gray-600" />
              </div>
              <p className="text-gray-400 font-medium">No notifications yet</p>
              <p className="text-gray-600 text-xs mt-1">
                We'll let you know when something happens
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {notifications.slice(0, 10).map((notification) => (
                <Link
                  key={notification._id}
                  to={
                    notification.type === "new_message" ||
                    notification.type === "direct_message"
                      ? createPageUrl("Messages")
                      : notification.relatedPost
                        ? createPageUrl(
                            `Post?id=${notification.relatedPost._id || notification.relatedPost}`,
                          )
                        : "#"
                  }
                  onClick={() => {
                    if (!notification.isRead) {
                      markReadMutation.mutate(notification._id);
                    }
                    setIsOpen(false);
                  }}
                  className={`
                     group flex items-start gap-3 p-4 
                     hover:bg-white/5 transition-all duration-200
                     relative overflow-hidden
                     ${!notification.isRead ? "bg-purple-500/5" : ""}
                   `}
                >
                  {/* Unread Glow Background */}
                  {!notification.isRead && (
                    <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  )}

                  {/* Icon */}
                  <div
                    className={`
                     w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border border-white/5
                     ${!notification.isRead ? "bg-white/10" : "bg-white/5"}
                     group-hover:scale-105 transition-transform duration-200
                   `}
                  >
                    {getNotificationIcon(notification.type)}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0 z-10">
                    <p
                      className={`text-xs md:text-sm line-clamp-2 mb-1 transition-colors ${!notification.isRead ? "text-white font-medium" : "text-gray-300"}`}
                    >
                      {notification.message}
                    </p>
                    <p className="text-[10px] text-gray-500 flex items-center gap-1">
                      {formatDistanceToNow(new Date(notification.createdAt), {
                        addSuffix: true,
                      })}
                    </p>
                  </div>

                  {/* Unread Dot */}
                  {!notification.isRead && (
                    <div className="w-2 h-2 rounded-full bg-purple-500 shrink-0 mt-2 shadow-[0_0_8px_rgba(168,85,247,0.5)] animate-pulse" />
                  )}
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {notifications.length > 0 && (
          <div className="p-2 border-t border-white/5 bg-[#0F1115]/80 backdrop-blur-md">
            <Link
              to={createPageUrl("Notifications")}
              onClick={() => setIsOpen(false)}
              className="
                flex items-center justify-center w-full py-2.5 
                text-xs font-semibold text-gray-400 hover:text-white 
                hover:bg-white/5 rounded-xl transition-all duration-200
                group
              "
            >
              View all notifications
              <Check className="w-3 h-3 ml-2 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300" />
            </Link>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
