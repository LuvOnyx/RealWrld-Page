import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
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
  CheckCheck,
  Smile,
} from "lucide-react";
import EmojiPicker, { Theme, EmojiStyle } from "emoji-picker-react";
import { motion, AnimatePresence } from "framer-motion";
import { format, formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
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

import { io } from "socket.io-client";

// Initialize socket
const socket = io(API_URL, {
  autoConnect: false,
  withCredentials: true,
});

export default function Messages() {
  const [currentUser, setCurrentUser] = useState(null);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [newMessage, setNewMessage] = useState("");
  const [activeTab, setActiveTab] = useState("messages"); // "messages" or "requests"
  const [isNewMessageOpen, setIsNewMessageOpen] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [otherUserTyping, setOtherUserTyping] = useState(false); // Real typing state
  const [userSearch, setUserSearch] = useState("");
  const messagesEndRef = useRef(null);
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);

  const [searchParams] = useSearchParams();
  const targetUserId = searchParams.get("userId");

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        const user = JSON.parse(storedUser);
        setCurrentUser(user);

        // Connect socket when user is loaded
        if (user && !socket.connected) {
          socket.connect();
        }
      } catch (e) {}
    }

    return () => {
      socket.disconnect();
    };
  }, []);

  // Socket Event Listeners
  useEffect(() => {
    if (!selectedConversation) return;

    // Join conversation room
    socket.emit("join_conversation", selectedConversation._id);

    const handleTyping = ({ userId }) => {
      if (userId !== currentUser?.id) {
        setOtherUserTyping(true);
      }
    };

    const handleStopTyping = ({ userId }) => {
      if (userId !== currentUser?.id) {
        setOtherUserTyping(false);
      }
    };

    const handleMessageRead = ({ messageId, userId }) => {
      // Only handle read receipts if user has them enabled
      const userReadReceipts = JSON.parse(
        localStorage.getItem("user") || "{}",
      ).read_receipts;
      if (userReadReceipts === false) return;

      // Invalidate queries to refresh read status
      if (userId !== currentUser?.id) {
        queryClient.invalidateQueries({
          queryKey: ["messages", selectedConversation._id],
        });
      }
    };

    const handleNewMessage = (message) => {
      if (message.conversation === selectedConversation._id) {
        queryClient.invalidateQueries({
          queryKey: ["messages", selectedConversation._id],
        });
        queryClient.invalidateQueries({ queryKey: ["conversations"] });
      }
      // Toast notification for new messages
      if (
        message.sender?._id !== currentUser?.id &&
        message.sender?.id !== currentUser?.id
      ) {
        toast.message(
          `💬 ${message.sender?.full_name || message.sender?.username || "New message"}`,
          {
            description: message.content?.substring(0, 80) || "Sent a message",
            duration: 5000,
            action: {
              label: "View",
              onClick: () => {
                if (message.conversation === selectedConversation?._id) return;
                queryClient.invalidateQueries({ queryKey: ["conversations"] });
              },
            },
          },
        );
      }
    };

    socket.on("typing", handleTyping);
    socket.on("stop_typing", handleStopTyping);
    socket.on("message_read", handleMessageRead);
    socket.on("new_message", handleNewMessage);

    return () => {
      socket.off("typing", handleTyping);
      socket.off("stop_typing", handleStopTyping);
      socket.off("message_read", handleMessageRead);
      socket.off("new_message", handleNewMessage);
    };
  }, [selectedConversation, currentUser, queryClient]);

  // Typing Emitter
  useEffect(() => {
    if (!selectedConversation || !currentUser) return;

    const timeoutId = setTimeout(() => {
      if (isTyping) {
        setIsTyping(false);
        socket.emit("stop_typing", {
          conversationId: selectedConversation._id,
          userId: currentUser.id || currentUser._id,
        });
      }
    }, 2000);

    return () => clearTimeout(timeoutId);
  }, [newMessage]); // Depend on newMessage to detect typing stops

  // Fetch conversations
  const { data: conversations = [], isLoading: loadingConversations } =
    useQuery({
      queryKey: ["conversations"],
      queryFn: async () => {
        const response = await api.get("/messages/conversations");
        return response.data;
      },
      enabled: !!currentUser,
    });

  // Auto-start conversation if userId is present
  useEffect(() => {
    if (
      targetUserId &&
      currentUser &&
      !selectedConversation &&
      !loadingConversations
    ) {
      // Check if we already have a conversation with this user
      const existingConv = conversations.find((c) =>
        c.participants.some(
          (p) => p._id === targetUserId || p.id === targetUserId,
        ),
      );

      if (existingConv) {
        setSelectedConversation(existingConv);
      } else {
        // Create new if not found
        startConversationMutation.mutate(targetUserId);
      }
    }
  }, [
    targetUserId,
    currentUser,
    conversations,
    selectedConversation,
    loadingConversations,
  ]);

  // Fetch messages for selected conversation
  const { data: messagesData, isLoading: loadingMessages } = useQuery({
    queryKey: ["messages", selectedConversation?._id],
    queryFn: async () => {
      const response = await api.get(
        `/messages/conversations/${selectedConversation._id}/messages`,
      );
      return response.data;
    },
    enabled: !!selectedConversation,
    refetchInterval: 5000, // Poll for new messages
  });

  // Search users
  const { data: searchResults = [] } = useQuery({
    queryKey: ["userSearch", userSearch],
    queryFn: async () => {
      if (userSearch.length < 2) return [];
      const response = await api.get(`/messages/users/search?q=${userSearch}`);
      return response.data;
    },
    enabled: userSearch.length >= 2,
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (content) => {
      const response = await api.post(
        `/messages/conversations/${selectedConversation._id}/messages`,
        { content },
      );
      return response.data;
    },
    onSuccess: (newMessageData) => {
      queryClient.invalidateQueries({
        queryKey: ["messages", selectedConversation._id],
      });
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
      setNewMessage("");
      scrollToBottom();

      // Stop typing immediately on send
      socket.emit("stop_typing", {
        conversationId: selectedConversation._id,
        userId: currentUser.id || currentUser._id,
      });
      setIsTyping(false);

      // Emit new message event so others get it instantly
      if (newMessageData) {
        socket.emit("new_message", {
          conversationId: selectedConversation._id,
          message: newMessageData,
        });
      }
    },
  });

  // Start conversation mutation
  const startConversationMutation = useMutation({
    mutationFn: async (recipientId) => {
      const response = await api.post("/messages/conversations", {
        recipientId,
      });
      return response.data;
    },
    onSuccess: (conversation) => {
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
      setSelectedConversation(conversation);
      setIsNewMessageOpen(false);
      setUserSearch("");
      if (
        conversation.status === "requested" &&
        conversation.requestedBy === (currentUser.id || currentUser._id)
      ) {
        // It's a requested conversation, we are the sender
        setActiveTab("messages");
      }
    },
    onError: (error) => {
      if (error.response?.status === 403) {
        toast.error(
          error.response.data.error ||
            "This user does not accept message requests.",
        );
      } else {
        toast.error("Failed to start conversation.");
      }
    },
  });

  const acceptRequestMutation = useMutation({
    mutationFn: async (conversationId) => {
      const response = await api.patch(
        `/messages/conversations/${conversationId}/accept`,
      );
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
      setSelectedConversation(data);
      setActiveTab("messages");
      toast.success("Message request accepted");
    },
  });

  const declineRequestMutation = useMutation({
    mutationFn: async (conversationId) => {
      const response = await api.delete(
        `/messages/conversations/${conversationId}/decline`,
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
      setSelectedConversation(null);
      toast.success("Message request declined");
    },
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
    setShowEmojiPicker(false);
  };

  const onEmojiClick = (emojiData) => {
    setNewMessage((prev) => prev + emojiData.emoji);
  };

  // Image Upload Handler
  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await api.post("/uploads", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      if (response.data && response.data.url) {
        sendMessageMutation.mutate(response.data.url);
      }
    } catch (error) {
      console.error("Upload failed", error);
      // toast.error("Failed to upload image");
    }
  };

  // Get the other participant in conversation
  const getOtherParticipant = (conversation) => {
    if (!conversation?.participants || !currentUser) return null;
    return conversation.participants.find((p) => p._id !== currentUser.id);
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
    <div className="h-[calc(100vh-120px)] flex md:gap-6 max-w-7xl mx-auto">
      {/* Sidebar: Conversations List */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className={`
          w-full md:w-[360px] shrink-0 flex flex-col gap-4
          ${selectedConversation ? "hidden md:flex" : "flex"}
        `}
      >
        {/* Search Bar (iOS Style) */}
        <div className="relative group">
          <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
            <Search className="w-5 h-5 text-gray-500 group-focus-within:text-purple-400 transition-colors" />
          </div>
          <Input
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            placeholder="Search messages"
            className="
              w-full h-12 pl-10 pr-4 rounded-full 
              bg-white/5 border-transparent 
              focus:bg-white/10 focus:border-purple-500/30 
              text-white placeholder:text-gray-500 
              transition-all duration-300
            "
          />
          <button
            onClick={() => setIsNewMessageOpen(true)}
            className="absolute inset-y-0 right-3 flex items-center text-purple-400 hover:text-purple-300 transition-colors"
          >
            <Plus className="w-6 h-6" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex bg-white/5 rounded-xl p-1 shrink-0">
          <button
            onClick={() => setActiveTab("messages")}
            className={`flex-1 py-1.5 text-sm font-medium rounded-lg transition-all ${
              activeTab === "messages"
                ? "bg-purple-500/20 text-purple-400 shadow-sm"
                : "text-gray-400 hover:text-gray-200 hover:bg-white/5"
            }`}
          >
            Messages
          </button>
          <button
            onClick={() => setActiveTab("requests")}
            className={`flex-1 py-1.5 text-sm font-medium rounded-lg transition-all relative ${
              activeTab === "requests"
                ? "bg-purple-500/20 text-purple-400 shadow-sm"
                : "text-gray-400 hover:text-gray-200 hover:bg-white/5"
            }`}
          >
            Requests
            {conversations.filter(
              (c) =>
                c.status === "requested" &&
                c.requestedBy !== (currentUser.id || currentUser._id),
            ).length > 0 && (
              <span className="absolute top-1.5 right-2 w-2 h-2 bg-purple-500 rounded-full animate-pulse" />
            )}
          </button>
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-2">
          {loadingConversations ? (
            <div className="flex items-center justify-center h-32">
              <Loader2 className="w-6 h-6 text-purple-500 animate-spin" />
            </div>
          ) : (
            (() => {
              // Filter conversations based on active tab
              const filteredConversations = conversations.filter((c) => {
                const myId = currentUser.id || currentUser._id;
                if (activeTab === "messages") {
                  return (
                    c.status === "accepted" ||
                    c.status === undefined ||
                    c.requestedBy === myId
                  );
                } else {
                  return c.status === "requested" && c.requestedBy !== myId;
                }
              });

              if (filteredConversations.length === 0) {
                return (
                  <div className="text-center py-12 opacity-50">
                    <MessageSquare className="w-12 h-12 mx-auto mb-3 text-gray-600" />
                    <p className="text-gray-400">
                      {activeTab === "messages"
                        ? "No conversations yet"
                        : "No message requests"}
                    </p>
                  </div>
                );
              }

              return filteredConversations.map((conversation) => {
                const other = getOtherParticipant(conversation);
                const unread =
                  conversation.unreadCounts?.find(
                    (u) => u.user === (currentUser.id || currentUser._id),
                  )?.count || 0;
                const isSelected =
                  selectedConversation?._id === conversation._id;

                return (
                  <button
                    key={conversation._id}
                    onClick={() => setSelectedConversation(conversation)}
                    className={`
                    w-full p-3 rounded-2xl flex items-center gap-4 text-left transition-all duration-300 group
                    ${
                      isSelected
                        ? "bg-white/10 shadow-lg shadow-purple-900/10"
                        : "hover:bg-white/5"
                    }
                  `}
                  >
                    <div className="relative shrink-0">
                      <div className="w-14 h-14 rounded-full bg-gradient-to-br from-purple-600/20 to-blue-500/20 p-0.5">
                        <div className="w-full h-full rounded-full overflow-hidden bg-gray-900">
                          {other?.avatar ? (
                            <img
                              src={other.avatar}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-white/5">
                              <span className="text-lg font-bold text-purple-400">
                                {other?.username?.[0]?.toUpperCase() || "?"}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                      {/* Online Indicator (Mock) */}
                      <div className="absolute bottom-1 right-1 w-3.5 h-3.5 bg-green-500 border-2 border-gray-950 rounded-full" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-0.5">
                        <h3
                          className={`truncate font-semibold ${isSelected ? "text-white" : "text-gray-200"}`}
                        >
                          {other?.full_name || other?.username || "Unknown"}
                        </h3>
                      </div>
                      <div className="flex items-center justify-between">
                        <p
                          className={`truncate text-sm pr-4 ${unread > 0 ? "text-white font-medium" : "text-gray-500"}`}
                        >
                          {conversation.lastMessage?.sender._id ===
                          (currentUser.id || currentUser._id)
                            ? "You: "
                            : ""}
                          {conversation.status === "requested" &&
                          activeTab === "requests"
                            ? "Wants to message you"
                            : conversation.lastMessage?.content ||
                              "No messages"}
                        </p>
                        <span className="text-xs text-gray-600 shrink-0">
                          {conversation.lastMessageAt &&
                            formatDistanceToNow(
                              new Date(conversation.lastMessageAt),
                              { addSuffix: false },
                            ).replace("about ", "")}
                        </span>
                      </div>
                    </div>

                    {unread > 0 && (
                      <div className="w-3 h-3 bg-blue-500 rounded-full shadow-[0_0_8px_rgba(59,130,246,0.6)] animate-pulse" />
                    )}
                  </button>
                );
              });
            })()
          )}
        </div>
      </motion.div>

      {/* Chat Area */}
      <GlassCard
        className={`
          flex-1 flex flex-col p-0 overflow-hidden 
          ${!selectedConversation ? "hidden md:flex items-center justify-center" : "flex"}
        `}
      >
        {!selectedConversation ? (
          <div className="text-center p-8">
            <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6">
              <MessageSquare className="w-10 h-10 text-purple-400/50" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">
              Your Messages
            </h2>
            <p className="text-gray-400 max-w-xs mx-auto">
              Select a conversation from the sidebar to start chatting or search
              for someone new.
            </p>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div className="p-4 bg-white/5 border-b border-white/5 backdrop-blur-md flex items-center gap-4 z-10 sticky top-0">
              <button
                onClick={() => setSelectedConversation(null)}
                className="md:hidden p-2 -ml-2 rounded-full hover:bg-white/10 text-gray-400"
              >
                <ArrowLeft className="w-6 h-6" />
              </button>

              {(() => {
                const other = getOtherParticipant(selectedConversation);
                return (
                  <Link
                    to={createPageUrl(`Profile?id=${other?._id || other?.id}`)}
                    className="flex items-center gap-3 hover:opacity-80 transition-opacity"
                  >
                    <div className="relative">
                      <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-800">
                        {other?.avatar ? (
                          <img
                            src={other.avatar}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <User className="w-5 h-5 text-gray-500" />
                          </div>
                        )}
                      </div>
                      <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-[#1a1b26] rounded-full" />
                    </div>
                    <div>
                      <h3 className="font-bold text-white leading-none mb-1">
                        {other?.full_name || other?.username}
                      </h3>
                      <p className="text-xs text-purple-400 font-medium">
                        Active now
                      </p>
                    </div>
                  </Link>
                );
              })()}

              <div className="ml-auto flex items-center gap-2">
                {/* Header Actions (Video, Call, Info) - Placeholders for now */}
              </div>
            </div>

            {/* Messages Feed */}
            <div className="flex-1 overflow-y-auto p-4 space-y-1 custom-scrollbar">
              {loadingMessages ? (
                <div className="flex h-full items-center justify-center">
                  <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
                </div>
              ) : (
                messagesData?.messages?.map((message, i, arr) => {
                  const isOwn = message.sender._id === currentUser.id;
                  const prevMessage = arr[i - 1];
                  const nextMessage = arr[i + 1];

                  const isSequence =
                    prevMessage &&
                    prevMessage.sender._id === message.sender._id;
                  const isLastInSequence =
                    !nextMessage ||
                    nextMessage.sender._id !== message.sender._id;

                  // Dynamic rounding for iOS feel
                  const borderRadius = isOwn
                    ? `${isSequence ? "4px" : "20px"} 20px ${isLastInSequence ? "20px" : "4px"} 20px`
                    : `20px ${isSequence ? "4px" : "20px"} 20px ${isLastInSequence ? "20px" : "4px"}`;

                  return (
                    <motion.div
                      key={message._id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex ${isOwn ? "justify-end" : "justify-start"} ${isSequence ? "mt-0.5" : "mt-4"}`}
                    >
                      {/* Avatar for received messages (only show on last in sequence) */}
                      {!isOwn && (
                        <div
                          className={`w-8 h-8 mr-2 rounded-full overflow-hidden bg-gray-800 shrink-0 ${!isLastInSequence ? "opacity-0" : ""}`}
                        >
                          {(() => {
                            const sender =
                              getOtherParticipant(selectedConversation);
                            return sender?.avatar ? (
                              <img
                                src={sender.avatar}
                                className="w-full h-full object-cover"
                              />
                            ) : null;
                          })()}
                        </div>
                      )}

                      <div
                        className={`
                          max-w-[70%] px-4 py-2.5 text-[15px] leading-relaxed relative group
                          ${
                            isOwn
                              ? "bg-gradient-to-br from-purple-600 to-blue-600 text-white"
                              : "bg-[#2A2B35] text-white"
                          }
                        `}
                        style={{ borderRadius }}
                      >
                        <span className="break-words">{message.content}</span>

                        {/* Timestamp helper */}
                        <div
                          className={`absolute bottom-0 ${isOwn ? "-left-12" : "-right-12"} opacity-0 group-hover:opacity-100 transition-opacity text-[10px] text-gray-500 py-2`}
                        >
                          {format(new Date(message.createdAt), "h:mm a")}
                        </div>

                        {/* Read Receipt (Mock) */}
                        {isOwn && isLastInSequence && i === arr.length - 1 && (
                          <div className="absolute -bottom-5 right-1 text-[10px] text-gray-500 font-medium flex items-center gap-1">
                            <span className="text-purple-400">Read</span>
                            <CheckCheck className="w-3 h-3 text-purple-400" />
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })
              )}

              {/* Typing Indicator */}
              {otherUserTyping && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex justify-start mt-4"
                >
                  <div className="w-8 h-8 mr-2 rounded-full overflow-hidden bg-gray-800 shrink-0">
                    {/* Safe avatar check */}
                    {(() => {
                      const other = getOtherParticipant(selectedConversation);
                      return (
                        other?.avatar && (
                          <img
                            src={other.avatar}
                            className="w-full h-full object-cover"
                          />
                        )
                      );
                    })()}
                  </div>
                  <div className="bg-[#2A2B35] px-4 py-3 rounded-[20px] rounded-tl-none flex gap-1 items-center">
                    <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                    <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                    <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></span>
                  </div>
                </motion.div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Input Area or Request Actions */}
            <div className="p-4 bg-white/[0.02] border-t border-white/5 backdrop-blur-lg relative">
              {selectedConversation.status === "requested" &&
              selectedConversation.requestedBy !==
                (currentUser.id || currentUser._id) ? (
                <div className="flex flex-col items-center justify-center py-4 bg-white/5 rounded-[24px] border border-white/10 shadow-lg relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-blue-500/10 pointer-events-none" />
                  <p className="text-gray-300 font-medium mb-4 z-10 text-sm">
                    {getOtherParticipant(selectedConversation)?.full_name ||
                      "This user"}{" "}
                    wants to send you a message.
                  </p>
                  <div className="flex gap-4 z-10 w-full px-6 max-w-sm">
                    <button
                      onClick={() =>
                        declineRequestMutation.mutate(selectedConversation._id)
                      }
                      disabled={declineRequestMutation.isPending}
                      className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-all border border-transparent hover:border-red-500/20"
                    >
                      {declineRequestMutation.isPending ? (
                        <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                      ) : (
                        "Decline"
                      )}
                    </button>
                    <button
                      onClick={() =>
                        acceptRequestMutation.mutate(selectedConversation._id)
                      }
                      disabled={acceptRequestMutation.isPending}
                      className="flex-1 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:shadow-[0_0_15px_rgba(168,85,247,0.5)] transition-all hover:scale-[1.02]"
                    >
                      {acceptRequestMutation.isPending ? (
                        <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                      ) : (
                        "Accept"
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <AnimatePresence>
                    {showEmojiPicker && (
                      <>
                        <div
                          className="fixed inset-0 z-40 bg-transparent"
                          onClick={() => setShowEmojiPicker(false)}
                        />
                        <motion.div
                          initial={{ opacity: 0, y: 10, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 10, scale: 0.95 }}
                          className="absolute bottom-full left-4 mb-4 z-50 shadow-2xl rounded-3xl overflow-hidden"
                        >
                          <EmojiPicker
                            theme={Theme.DARK}
                            emojiStyle={EmojiStyle.APPLE}
                            onEmojiClick={onEmojiClick}
                            autoFocusSearch={false}
                            width={320}
                            height={400}
                          />
                        </motion.div>
                      </>
                    )}
                  </AnimatePresence>

                  <form
                    onSubmit={handleSendMessage}
                    className="flex items-end gap-2 bg-white/5 rounded-[24px] p-1.5 pl-4 border border-white/5 focus-within:border-purple-500/30 transition-colors"
                  >
                    <div className="my-auto flex gap-1">
                      <input
                        type="file"
                        ref={fileInputRef}
                        className="hidden"
                        accept="image/*"
                        onChange={handleImageUpload}
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-gray-400 hover:text-purple-400 transition-colors p-1"
                      >
                        <Plus className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                        className={`text-gray-400 hover:text-yellow-400 transition-colors p-1 ${showEmojiPicker ? "text-yellow-400" : ""}`}
                      >
                        <Smile className="w-5 h-5" />
                      </button>
                    </div>

                    <Input
                      value={newMessage}
                      onChange={(e) => {
                        setNewMessage(e.target.value);
                        if (!isTyping) {
                          setIsTyping(true);
                          socket.emit("typing", {
                            conversationId: selectedConversation._id,
                            userId: currentUser.id || currentUser._id,
                          });
                        }
                      }}
                      placeholder="Message..."
                      className="
                        flex-1 bg-transparent border-none 
                        text-white placeholder:text-gray-500 
                        focus-visible:ring-0 min-h-[44px] py-3
                      "
                    />

                    <div className="my-auto pr-1 flex items-center gap-1">
                      {!newMessage.trim() && (
                        <button
                          type="button"
                          className="p-2 text-gray-400 hover:text-yellow-400 transition-colors flex my-auto"
                        >
                          <span className="text-xl leading-none">👍</span>
                        </button>
                      )}
                      <button
                        type="submit"
                        disabled={
                          !newMessage.trim() || sendMessageMutation.isPending
                        }
                        className={`
                                p-2 rounded-full transition-all duration-300 flex my-auto
                                ${
                                  newMessage.trim()
                                    ? "bg-purple-600 text-white hover:bg-purple-500 rotate-0 scale-100"
                                    : "bg-transparent text-gray-600 rotate-90 scale-0 opacity-0 hidden"
                                }
                            `}
                      >
                        {sendMessageMutation.isPending ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Send className="w-4 h-4 ml-0.5" />
                        )}
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </>
        )}
      </GlassCard>

      {/* New Message Dialog */}
      <Dialog open={isNewMessageOpen} onOpenChange={setIsNewMessageOpen}>
        <DialogContent className="bg-[#0F1115] border border-white/10 text-white sm:rounded-3xl">
          <DialogHeader>
            <DialogTitle>New Message</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <Input
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search people..."
                className="pl-10 h-12 rounded-xl bg-white/5 border-white/10 text-white"
              />
            </div>

            <div className="max-h-60 overflow-y-auto space-y-1 custom-scrollbar">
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
                    className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 transition-colors group"
                  >
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-600/30 to-blue-500/30 flex items-center justify-center overflow-hidden">
                      {user.avatar ? (
                        <img
                          src={user.avatar}
                          alt=""
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                        />
                      ) : (
                        <User className="w-5 h-5 text-purple-400" />
                      )}
                    </div>
                    <div className="flex-1 text-left">
                      <p className="font-medium text-white">
                        {user.full_name || user.username}
                      </p>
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
