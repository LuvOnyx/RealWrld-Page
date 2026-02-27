import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Bell, Check, MessageSquare, Heart, ThumbsUp, Repeat2, AtSign, UserPlus } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || 'https://digitalrizz.com/api';

// Create axios instance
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

export default function NotificationsDropdown() {
    const [isOpen, setIsOpen] = useState(false);
    const queryClient = useQueryClient();

    const { data: notificationsData = { notifications: [], unreadCount: 0 } } = useQuery({
        queryKey: ['notifications'],
        queryFn: async () => {
            const response = await api.get('/notifications');
            return response.data;
        },
        refetchInterval: 30000 // Refetch every 30 seconds
    });

    const markReadMutation = useMutation({
        mutationFn: async (notificationId) => {
            await api.patch(`/notifications/${notificationId}/read`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["notifications"] });
        }
    });

    const markAllReadMutation = useMutation({
        mutationFn: async () => {
            await api.post('/notifications/read-all');
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["notifications"] });
        }
    });

    const getNotificationIcon = (type) => {
        switch (type) {
            case 'post_like':
                return <ThumbsUp className="w-4 h-4 text-blue-400" />;
            case 'post_heart':
                return <Heart className="w-4 h-4 text-red-400" />;
            case 'post_retweet':
                return <Repeat2 className="w-4 h-4 text-green-400" />;
            case 'post_reply':
                return <MessageSquare className="w-4 h-4 text-purple-400" />;
            case 'reply_like':
                return <ThumbsUp className="w-4 h-4 text-blue-400" />;
            case 'mention':
                return <AtSign className="w-4 h-4 text-yellow-400" />;
            case 'follow':
                return <UserPlus className="w-4 h-4 text-green-400" />;
            default:
                return <Bell className="w-4 h-4 text-gray-400" />;
        }
    };

    const notifications = notificationsData.notifications || [];
    const unreadCount = notificationsData.unreadCount || 0;

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
                <button className="relative p-2 rounded-lg hover:bg-white/5 transition-colors">
                    <Bell className="w-5 h-5 text-gray-400 hover:text-white transition-colors" />
                    {unreadCount > 0 && (
                        <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full text-[10px] font-bold text-white flex items-center justify-center">
                            {unreadCount > 99 ? '99+' : unreadCount}
                        </span>
                    )}
                </button>
            </PopoverTrigger>
            <PopoverContent
                className="w-80 bg-gray-900 border border-white/10 p-0 shadow-xl"
                align="end"
                sideOffset={8}
            >
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-white/10">
                    <h3 className="font-semibold text-white">Notifications</h3>
                    {unreadCount > 0 && (
                        <button
                            onClick={() => markAllReadMutation.mutate()}
                            className="text-xs text-purple-400 hover:text-purple-300 flex items-center gap-1"
                        >
                            <Check className="w-3 h-3" />
                            Mark all read
                        </button>
                    )}
                </div>

                {/* Notifications List */}
                <div className="max-h-80 overflow-y-auto">
                    {notifications.length === 0 ? (
                        <div className="p-8 text-center">
                            <Bell className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                            <p className="text-gray-500 text-sm">No notifications yet</p>
                        </div>
                    ) : (
                        notifications.slice(0, 10).map((notification) => (
                            <Link
                                key={notification._id}
                                to={notification.relatedPost ? createPageUrl(`Post?id=${notification.relatedPost._id || notification.relatedPost}`) : '#'}
                                onClick={() => {
                                    if (!notification.isRead) {
                                        markReadMutation.mutate(notification._id);
                                    }
                                    setIsOpen(false);
                                }}
                                className={`flex items-start gap-3 p-4 hover:bg-white/5 transition-colors border-b border-white/5 ${!notification.isRead ? 'bg-purple-500/5' : ''
                                    }`}
                            >
                                {/* Icon */}
                                <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                                    {getNotificationIcon(notification.type)}
                                </div>

                                {/* Content */}
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm text-white line-clamp-2">
                                        {notification.message}
                                    </p>
                                    <p className="text-xs text-gray-500 mt-1">
                                        {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                                    </p>
                                </div>

                                {/* Unread indicator */}
                                {!notification.isRead && (
                                    <div className="w-2 h-2 rounded-full bg-purple-500 shrink-0 mt-2" />
                                )}
                            </Link>
                        ))
                    )}
                </div>

                {/* Footer */}
                {notifications.length > 0 && (
                    <div className="p-3 border-t border-white/10">
                        <Link
                            to={createPageUrl("Notifications")}
                            onClick={() => setIsOpen(false)}
                            className="block text-center text-sm text-purple-400 hover:text-purple-300"
                        >
                            View all notifications
                        </Link>
                    </div>
                )}
            </PopoverContent>
        </Popover>
    );
}
