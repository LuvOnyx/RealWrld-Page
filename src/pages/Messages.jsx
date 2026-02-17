import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import GlassCard from "@/components/ui/GlassCard";
import NeonButton from "@/components/ui/NeonButton";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  MessageSquare,
  Send,
  Search,
  Loader2,
  ArrowLeft,
  Plus,
  User,
  Check,
  CheckCheck
} from "lucide-react";
import { motion } from "framer-motion";
import { format, formatDistanceToNow } from "date-fns";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || 'https://digitalrizz.com/api';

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

export default function Messages() {
  const [currentUser, setCurrentUser] = useState(null);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [newMessage, setNewMessage] = useState("");
  const [isNewMessageOpen, setIsNewMessageOpen] = useState(false);
  const [userSearch, setUserSearch] = useState("");
  const messagesEndRef = useRef(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        setCurrentUser(JSON.parse(storedUser));
      } catch (e) { }
    }
  }, []);

  // Fetch conversations
  const { data: conversations = [], isLoading: loadingConversations } = useQuery({
    queryKey: ['conversations'],
    queryFn: async () => {
      const response = await api.get('/messages/conversations');
      return response.data;
    },
    enabled: !!currentUser
  });

  // Fetch messages for selected conversation
  const { data: messagesData, isLoading: loadingMessages } = useQuery({
    queryKey: ['messages', selectedConversation?._id],
    queryFn: async () => {
      const response = await api.get(`/messages/conversations/${selectedConversation._id}/messages`);
      return response.data;
    },
    enabled: !!selectedConversation,
    refetchInterval: 5000 // Poll for new messages
  });

  // Search users
  const { data: searchResults = [] } = useQuery({
    queryKey: ['userSearch', userSearch],
    queryFn: async () => {
      if (userSearch.length < 2) return [];
      const response = await api.get(`/messages/users/search?q=${userSearch}`);
      return response.data;
    },
    enabled: userSearch.length >= 2
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (content) => {
      const response = await api.post(`/messages/conversations/${selectedConversation._id}/messages`, { content });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['messages', selectedConversation._id]);
      queryClient.invalidateQueries(['conversations']);
      setNewMessage("");
      scrollToBottom();
    }
  });

  // Start conversation mutation
  const startConversationMutation = useMutation({
    mutationFn: async (recipientId) => {
      const response = await api.post('/messages/conversations', { recipientId });
      return response.data;
    },
    onSuccess: (conversation) => {
      queryClient.invalidateQueries(['conversations']);
      setSelectedConversation(conversation);
      setIsNewMessageOpen(false);
      setUserSearch("");
    }
  });

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  useEffect(() => {
    if (messagesData?.messages) {
      scrollToBottom();
    }
  }, [messagesData?.messages]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    sendMessageMutation.mutate(newMessage.trim());
  };

  // Get the other participant in conversation
  const getOtherParticipant = (conversation) => {
    if (!conversation?.participants || !currentUser) return null;
    return conversation.participants.find(p => p._id !== currentUser.id);
  };

  if (!currentUser) {
    return (
      <GlassCard className="p-12 text-center" glow>
        <MessageSquare className="w-16 h-16 text-gray-600 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Sign In Required</h2>
        <p className="text-gray-400 mb-6">Please sign in to access messages.</p>
        <Link to={createPageUrl("Login")}>
          <NeonButton>Sign In</NeonButton>
        </Link>
      </GlassCard>
    );
  }

  return (
    <div className="h-[calc(100vh-200px)] flex md:gap-4">
      {/* Conversations List */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className={`w-full md:w-80 shrink-0 ${selectedConversation ? 'hidden md:block' : ''}`}
      >
        <GlassCard className="h-full flex flex-col p-0 overflow-hidden">
          {/* Header */}
          <div className="p-4 border-b border-white/10 flex items-center justify-between">
            <h2 className="font-bold text-white flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-purple-400" />
              Messages
            </h2>
            <button
              onClick={() => setIsNewMessageOpen(true)}
              className="p-2 rounded-lg bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Conversations */}
          <div className="flex-1 overflow-y-auto">
            {loadingConversations ? (
              <div className="flex items-center justify-center h-32">
                <Loader2 className="w-6 h-6 text-purple-500 animate-spin" />
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-8 text-center">
                <MessageSquare className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                <p className="text-gray-500 text-sm">No conversations yet</p>
                <button
                  onClick={() => setIsNewMessageOpen(true)}
                  className="text-purple-400 text-sm mt-2 hover:underline"
                >
                  Start a conversation
                </button>
              </div>
            ) : (
              conversations.map((conversation) => {
                const other = getOtherParticipant(conversation);
                const unread = conversation.unreadCounts?.find(u => u.user === currentUser.id)?.count || 0;
                const isSelected = selectedConversation?._id === conversation._id;

                return (
                  <button
                    key={conversation._id}
                    onClick={() => setSelectedConversation(conversation)}
                    className={`w-full p-4 text-left hover:bg-white/5 transition-colors border-b border-white/5 flex items-center gap-3 ${isSelected ? 'bg-purple-500/10 border-l-2 border-l-purple-500' : ''
                      }`}
                  >
                    {/* Avatar */}
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-600/30 to-blue-500/30 flex items-center justify-center shrink-0 overflow-hidden">
                      {other?.avatar ? (
                        <img src={other.avatar} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-sm font-bold text-purple-400">
                          {other?.username?.[0]?.toUpperCase() || "?"}
                        </span>
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-white truncate">
                          {other?.full_name || other?.username || "User"}
                        </span>
                        <span className="text-xs text-gray-500">
                          {format(new Date(conversation.lastMessageAt), "MMM d")}
                        </span>
                      </div>
                      <p className="text-sm text-gray-400 truncate">
                        {conversation.lastMessage?.content || "No messages yet"}
                      </p>
                    </div>

                    {/* Unread badge */}
                    {unread > 0 && (
                      <span className="w-5 h-5 rounded-full bg-purple-500 text-[10px] font-bold text-white flex items-center justify-center">
                        {unread}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </GlassCard>
      </motion.div>

      {/* Messages Area */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className={`flex-1 h-full ${!selectedConversation ? 'hidden md:block' : ''}`}
      >
        <GlassCard className="h-full flex flex-col p-0 overflow-hidden">
          {!selectedConversation ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <MessageSquare className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                <p className="text-gray-400">Select a conversation to start messaging</p>
              </div>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b border-white/10 flex items-center gap-3">
                <button
                  onClick={() => setSelectedConversation(null)}
                  className="lg:hidden p-2 rounded-lg hover:bg-white/5"
                >
                  <ArrowLeft className="w-5 h-5 text-gray-400" />
                </button>
                {(() => {
                  const other = getOtherParticipant(selectedConversation);
                  return (
                    <>
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-600/30 to-blue-500/30 flex items-center justify-center overflow-hidden">
                        {other?.avatar ? (
                          <img src={other.avatar} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-sm font-bold text-purple-400">
                            {other?.username?.[0]?.toUpperCase() || "?"}
                          </span>
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-white">{other?.full_name || other?.username}</p>
                        <p className="text-xs text-gray-500">@{other?.username}</p>
                      </div>
                    </>
                  );
                })()}
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {loadingMessages ? (
                  <div className="flex items-center justify-center h-32">
                    <Loader2 className="w-6 h-6 text-purple-500 animate-spin" />
                  </div>
                ) : (
                  messagesData?.messages?.map((message) => {
                    const isOwn = message.sender._id === currentUser.id;
                    return (
                      <div
                        key={message._id}
                        className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[70%] p-3 rounded-2xl ${isOwn
                              ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-br-md'
                              : 'bg-white/10 text-white rounded-bl-md'
                            }`}
                        >
                          <p className="text-sm">{message.content}</p>
                          <div className={`flex items-center gap-1 mt-1 text-[10px] ${isOwn ? 'text-white/60' : 'text-gray-500'}`}>
                            <span>{format(new Date(message.createdAt), "h:mm a")}</span>
                            {isOwn && (
                              message.isRead ? <CheckCheck className="w-3 h-3" /> : <Check className="w-3 h-3" />
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <form onSubmit={handleSendMessage} className="p-4 border-t border-white/10">
                <div className="flex gap-2">
                  <Input
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 bg-white/5 border-white/10 text-white"
                  />
                  <NeonButton
                    type="submit"
                    disabled={!newMessage.trim() || sendMessageMutation.isPending}
                  >
                    {sendMessageMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                  </NeonButton>
                </div>
              </form>
            </>
          )}
        </GlassCard>
      </motion.div>

      {/* New Message Dialog */}
      <Dialog open={isNewMessageOpen} onOpenChange={setIsNewMessageOpen}>
        <DialogContent className="bg-gray-900 border border-white/10 text-white">
          <DialogHeader>
            <DialogTitle>New Message</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <Input
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search for a user..."
                className="pl-10 bg-white/5 border-white/10 text-white"
              />
            </div>

            <div className="max-h-60 overflow-y-auto space-y-2">
              {userSearch.length < 2 ? (
                <p className="text-center text-gray-500 text-sm py-4">
                  Type at least 2 characters to search
                </p>
              ) : searchResults.length === 0 ? (
                <p className="text-center text-gray-500 text-sm py-4">
                  No users found
                </p>
              ) : (
                searchResults.map((user) => (
                  <button
                    key={user._id}
                    onClick={() => startConversationMutation.mutate(user._id)}
                    disabled={startConversationMutation.isPending}
                    className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-white/5 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-600/30 to-blue-500/30 flex items-center justify-center overflow-hidden">
                      {user.avatar ? (
                        <img src={user.avatar} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-5 h-5 text-purple-400" />
                      )}
                    </div>
                    <div className="flex-1 text-left">
                      <p className="font-medium text-white">{user.full_name || user.username}</p>
                      <p className="text-xs text-gray-500">@{user.username}</p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
