import React, { useState, useRef, useEffect } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Bold,
  Italic,
  List,
  Link as LinkIcon,
  Code,
  Smile,
  Image as ImageIcon,
  Loader2,
  X,
  Quote,
  Heading2,
  ListOrdered,
  Type,
  Eye,
  Edit3,
  AtSign,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "https://digitalrizz.com/api";

// Create axios instance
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

// Expanded emoji categories
const emojiCategories = {
  Smileys: [
    "😀",
    "😂",
    "😊",
    "😍",
    "🥰",
    "😎",
    "🤔",
    "😅",
    "🤩",
    "😇",
    "🥳",
    "😏",
    "😌",
    "🙃",
    "😶",
  ],
  Gestures: [
    "👍",
    "👎",
    "👏",
    "🙌",
    "🤝",
    "✌️",
    "🤞",
    "🤙",
    "👋",
    "💪",
    "🫡",
    "🫶",
    "🙏",
    "👊",
    "✊",
  ],
  Hearts: [
    "❤️",
    "🧡",
    "💛",
    "💚",
    "💙",
    "💜",
    "🖤",
    "🤍",
    "💕",
    "💖",
    "💗",
    "💓",
    "💝",
    "💘",
    "❣️",
  ],
  Objects: [
    "🔥",
    "✨",
    "⭐",
    "💯",
    "🚀",
    "🎮",
    "🎉",
    "🎊",
    "🏆",
    "💎",
    "🎯",
    "⚡",
    "💥",
    "🌟",
    "🔔",
  ],
};

export default function RichTextEditor({
  value,
  onChange,
  placeholder = "Share your thoughts...",
  onImageUpload,
  images = [],
  onImageRemove,
  showMentions = true,
  onMentionsChange, // Callback to return list of mentioned user IDs
  minHeight = "150px",
}) {
  const [uploading, setUploading] = useState(false);
  const [mentionSearch, setMentionSearch] = useState("");
  const [showMentionSuggestions, setShowMentionSuggestions] = useState(false);
  const [mentionUsers, setMentionUsers] = useState([]);
  const [mentionedUserIds, setMentionedUserIds] = useState(new Set()); // Track unique IDs
  const [cursorPosition, setCursorPosition] = useState(0);
  const [isPreview, setIsPreview] = useState(false);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkText, setLinkText] = useState("");
  const [activeEmojiCategory, setActiveEmojiCategory] = useState("Smileys");
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (mentionSearch && showMentions) {
      fetchUsers();
    }
  }, [mentionSearch]);

  const fetchUsers = async () => {
    try {
      const response = await api.get(
        `/messages/users/search?q=${mentionSearch}`,
      );
      setMentionUsers(response.data.slice(0, 5));
    } catch (error) {
      console.error("Failed to fetch users:", error);
    }
  };

  const handleTextChange = (e) => {
    const newValue = e.target.value;
    const cursorPos = e.target.selectionStart;
    onChange(newValue);
    setCursorPosition(cursorPos);

    // Check for @ mention
    const textBeforeCursor = newValue.substring(0, cursorPos);
    const match = textBeforeCursor.match(/@(\w*)$/);

    if (match && showMentions) {
      setMentionSearch(match[1]);
      setShowMentionSuggestions(true);
    } else {
      setShowMentionSuggestions(false);
    }
  };

  const insertMention = (user) => {
    const textBeforeCursor = value.substring(0, cursorPosition);
    const textAfterCursor = value.substring(cursorPosition);
    const mentionMatch = textBeforeCursor.match(/@(\w*)$/);

    if (mentionMatch) {
      const beforeMention = textBeforeCursor.substring(
        0,
        textBeforeCursor.lastIndexOf("@"),
      );
      const mention = `@${user.username || user.full_name} `;
      onChange(beforeMention + mention + textAfterCursor);
      setShowMentionSuggestions(false);

      // Track mentioned user
      const newMentionedIds = new Set(mentionedUserIds);
      newMentionedIds.add(user._id || user.id);
      setMentionedUserIds(newMentionedIds);
      onMentionsChange?.(Array.from(newMentionedIds));

      setTimeout(() => {
        textareaRef.current?.focus();
      }, 0);
    }
  };

  const insertText = (before, after = "") => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = value.substring(start, end);
    const newText =
      value.substring(0, start) +
      before +
      selectedText +
      after +
      value.substring(end);

    onChange(newText);

    setTimeout(() => {
      textarea.focus();
      const newCursorPos = selectedText
        ? start + before.length + selectedText.length + after.length
        : start + before.length;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  };

  const insertEmoji = (emoji) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const newText = value.substring(0, start) + emoji + value.substring(start);
    onChange(newText);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + emoji.length, start + emoji.length);
    }, 0);
  };

  const insertLink = () => {
    if (!linkUrl) return;

    const text = linkText || linkUrl;
    const markdown = `[${text}](${linkUrl})`;
    insertText(markdown);
    setShowLinkInput(false);
    setLinkUrl("");
    setLinkText("");
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    setUploading(true);
    try {
      // For now, create object URLs - in production, upload to server
      const urls = files.map((file) => URL.createObjectURL(file));
      onImageUpload?.(urls);
      toast.success(`${files.length} image(s) attached`);
    } catch (error) {
      toast.error("Failed to attach images");
    } finally {
      setUploading(false);
    }
  };

  // Simple markdown to HTML for preview
  const renderPreview = (text) => {
    if (!text)
      return <span className="text-gray-500 italic">Nothing to preview</span>;

    let html = text
      // Bold
      .replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold">$1</strong>')
      // Italic
      .replace(/\*(.*?)\*/g, '<em class="italic">$1</em>')
      // Code
      .replace(
        /`(.*?)`/g,
        '<code class="px-1.5 py-0.5 rounded bg-white/10 font-mono text-sm">$1</code>',
      )
      // Links
      .replace(
        /\[(.*?)\]\((.*?)\)/g,
        '<a href="$2" class="text-purple-400 hover:underline" target="_blank">$1</a>',
      )
      // Headings
      .replace(
        /^## (.*?)$/gm,
        '<h2 class="text-xl font-bold mt-4 mb-2">$1</h2>',
      )
      .replace(
        /^# (.*?)$/gm,
        '<h1 class="text-2xl font-bold mt-4 mb-2">$1</h1>',
      )
      // Blockquotes
      .replace(
        /^> (.*?)$/gm,
        '<blockquote class="border-l-4 border-purple-500 pl-4 italic text-gray-400">$1</blockquote>',
      )
      // Line breaks
      .replace(/\n/g, "<br />");

    return <div dangerouslySetInnerHTML={{ __html: html }} />;
  };

  // Toolbar button component
  const ToolButton = ({ icon: Icon, onClick, active, label, disabled }) => (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      className={`p-2 rounded-lg transition-all ${
        active
          ? "bg-purple-500/20 text-purple-400"
          : "text-gray-400 hover:text-white hover:bg-white/5"
      } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
    >
      <Icon className="w-4 h-4" />
    </button>
  );

  return (
    <div className="space-y-3">
      {/* Header with Label */}
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-gray-400 flex items-center gap-2">
          <Edit3 className="w-4 h-4" />
          Write a Comment
        </label>
      </div>

      {/* Enhanced Toolbar */}
      <div className="flex flex-wrap items-center gap-1 p-2 rounded-xl bg-white/5 border border-white/10">
        {/* Text Formatting */}
        <div className="flex items-center gap-1">
          <ToolButton
            icon={Bold}
            onClick={() => insertText("**", "**")}
            label="Bold"
          />
          <ToolButton
            icon={Italic}
            onClick={() => insertText("*", "*")}
            label="Italic"
          />
          <ToolButton
            icon={Code}
            onClick={() => insertText("`", "`")}
            label="Code"
          />
          <ToolButton
            icon={Quote}
            onClick={() => insertText("> ")}
            label="Quote"
          />
        </div>

        <div className="w-px h-6 bg-white/10 mx-1" />

        {/* Lists */}
        <div className="flex items-center gap-1">
          <ToolButton
            icon={List}
            onClick={() => insertText("- ")}
            label="Bullet List"
          />
          <ToolButton
            icon={ListOrdered}
            onClick={() => insertText("1. ")}
            label="Numbered List"
          />
        </div>

        <div className="w-px h-6 bg-white/10 mx-1" />

        {/* Link */}
        <Popover open={showLinkInput} onOpenChange={setShowLinkInput}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-all"
              title="Insert Link"
            >
              <LinkIcon className="w-4 h-4" />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-80 bg-gray-900 border-white/10 p-4 space-y-3">
            <div className="space-y-2">
              <label className="text-xs text-gray-400">Link Text</label>
              <Input
                value={linkText}
                onChange={(e) => setLinkText(e.target.value)}
                placeholder="Display text"
                className="bg-white/5 border-white/10 text-white h-9"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs text-gray-400">URL</label>
              <Input
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://..."
                className="bg-white/5 border-white/10 text-white h-9"
              />
            </div>
            <Button
              type="button"
              onClick={insertLink}
              disabled={!linkUrl}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white"
            >
              Insert Link
            </Button>
          </PopoverContent>
        </Popover>

        {/* Emoji Picker */}
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-all"
              title="Insert Emoji"
            >
              <Smile className="w-4 h-4" />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-72 bg-gray-900 border-white/10 p-3">
            {/* Category Tabs */}
            <div className="flex gap-1 mb-3 pb-2 border-b border-white/10 overflow-x-auto">
              {Object.keys(emojiCategories).map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveEmojiCategory(category)}
                  className={`px-2 py-1 text-xs rounded-lg whitespace-nowrap transition-colors ${
                    activeEmojiCategory === category
                      ? "bg-purple-500/20 text-purple-400"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
            {/* Emoji Grid */}
            <div className="grid grid-cols-8 gap-1">
              {emojiCategories[activeEmojiCategory].map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => insertEmoji(emoji)}
                  className="text-xl hover:bg-white/10 rounded p-1 transition-colors"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        {/* Image Upload */}
        <input
          type="file"
          ref={fileInputRef}
          accept="image/*"
          multiple
          onChange={handleImageUpload}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-all"
          title="Attach Image"
        >
          {uploading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <ImageIcon className="w-4 h-4" />
          )}
        </button>

        <div className="flex-1" />

        {/* Preview Toggle */}
        <button
          type="button"
          onClick={() => setIsPreview(!isPreview)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            isPreview
              ? "bg-purple-500/20 text-purple-400"
              : "text-gray-400 hover:text-white hover:bg-white/5"
          }`}
        >
          {isPreview ? (
            <Edit3 className="w-3 h-3" />
          ) : (
            <Eye className="w-3 h-3" />
          )}
          {isPreview ? "Edit" : "Preview"}
        </button>

        {/* Mention Hint */}
        {showMentions && (
          <div className="hidden md:flex items-center gap-1 text-xs text-gray-500 px-2">
            <AtSign className="w-3 h-3" />
            mention users
          </div>
        )}
      </div>

      {/* Content Area */}
      <div className="relative">
        <AnimatePresence mode="wait">
          {isPreview ? (
            <motion.div
              key="preview"
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              className="p-4 rounded-xl bg-white/5 border border-white/10 text-white prose prose-invert prose-sm max-w-none"
              style={{ minHeight }}
            >
              {renderPreview(value)}
            </motion.div>
          ) : (
            <motion.div
              key="editor"
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
            >
              <Textarea
                ref={textareaRef}
                value={value}
                onChange={handleTextChange}
                placeholder={placeholder}
                className="bg-white/5 border-white/10 text-white resize-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500/50 transition-all"
                style={{ minHeight }}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mention Suggestions */}
        {showMentionSuggestions && mentionUsers.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-full mb-2 left-0 right-0 bg-gray-900 border border-white/10 rounded-xl shadow-xl max-h-48 overflow-y-auto z-50"
          >
            {mentionUsers.map((user) => (
              <button
                key={user._id}
                type="button"
                onClick={() => insertMention(user)}
                className="w-full px-4 py-2.5 text-left text-white hover:bg-white/5 transition-colors flex items-center gap-3 first:rounded-t-xl last:rounded-b-xl"
              >
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600/30 to-blue-500/30 flex items-center justify-center overflow-hidden">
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
                <div>
                  <p className="font-medium">
                    {user.full_name || user.username}
                  </p>
                  <p className="text-xs text-gray-500">@{user.username}</p>
                </div>
              </button>
            ))}
          </motion.div>
        )}
      </div>

      <div className="flex justify-between items-start px-1">
        <p className="text-xs text-gray-500">Markdown is supported</p>
      </div>

      {/* Image Preview */}
      {images?.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {images.map((url, i) => (
            <div
              key={i}
              className="relative group rounded-xl overflow-hidden border border-white/10"
            >
              <img src={url} alt="" className="w-full h-24 object-cover" />
              {onImageRemove && (
                <button
                  type="button"
                  onClick={() => onImageRemove(i)}
                  className="absolute top-2 right-2 w-6 h-6 rounded-full bg-red-500/80 hover:bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
