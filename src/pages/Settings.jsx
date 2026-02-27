import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import GlassCard from "@/components/ui/GlassCard";
import NeonButton from "@/components/ui/NeonButton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  Settings as SettingsIcon,
  Bell,
  User,
  Palette,
  Upload,
  Loader2,
  Save,
  Shield,
  AlertCircle,
  Eye,
  EyeOff,
  MessageSquare,
} from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";

const API_URL = import.meta.env.VITE_API_URL || "https://digitalrizz.com";

export default function Settings() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [formData, setFormData] = useState({
    avatar: "",
    full_name: "",
    bio: "",
    notification_email: true,
    notification_reply: true,
    notification_mention: true,
    notification_announcement: true,
    read_receipts: true,
    accepts_message_requests: true,
    show_followers: true,
    theme_preference: "default",
  });

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const token = localStorage.getItem("token");
      const storedUser = localStorage.getItem("user");

      if (!token) {
        navigate("/login");
        return;
      }

      // Load stored user immediately
      if (storedUser) {
        const userData = JSON.parse(storedUser);
        setUser(userData);
        setFormData({
          avatar: userData.avatar || "",
          full_name: userData.full_name || "",
          bio: userData.bio || "",
          notification_email: true,
          notification_reply: true,
          notification_mention: true,
          notification_announcement: true,
          read_receipts: userData.read_receipts !== false,
          accepts_message_requests: userData.accepts_message_requests !== false,
          show_followers: userData.show_followers !== false,
          theme_preference: "default",
        });
      }

      // Fetch fresh data from backend
      const response = await fetch(`${API_URL}/auth/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
        setFormData((prev) => ({
          ...prev,
          avatar: userData.avatar || "",
          full_name: userData.full_name || "",
          bio: userData.bio || "",
          read_receipts: userData.read_receipts !== false,
          accepts_message_requests: userData.accepts_message_requests !== false,
          show_followers: userData.show_followers !== false,
        }));
        localStorage.setItem("user", JSON.stringify(userData));
      } else if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
      }
    } catch (error) {
      console.error("Failed to load user:", error);
      toast.error("Failed to load settings");
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image must be less than 2MB");
      return;
    }

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast.error("File must be an image");
      return;
    }

    setUploading(true);
    try {
      // For now, show a message that image upload needs implementation
      toast.info(
        "Image upload feature coming soon! You can use your OAuth avatar or paste an image URL for now.",
      );

      // TODO: Implement image upload to your storage solution (S3, Cloudinary, etc.)
      // const formData = new FormData();
      // formData.append('file', file);
      // const response = await fetch(`${API_URL}/api/upload`, {
      //   method: 'POST',
      //   headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
      //   body: formData
      // });
      // const { url } = await response.json();
      // setFormData(prev => ({ ...prev, avatar: url }));
      // toast.success("Avatar uploaded!");
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("Failed to upload avatar");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);

    try {
      const token = localStorage.getItem("token");

      // Update profile data
      const response = await fetch(`${API_URL}/auth/update-profile`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          full_name: formData.full_name,
          bio: formData.bio,
          avatar: formData.avatar,
          read_receipts: formData.read_receipts,
          accepts_message_requests: formData.accepts_message_requests,
          show_followers: formData.show_followers,
        }),
      });

      if (response.ok) {
        const updatedUser = await response.json();
        setUser(updatedUser);
        localStorage.setItem("user", JSON.stringify(updatedUser));

        // Dispatch event to update AuthSidebar
        window.dispatchEvent(
          new CustomEvent("auth-change", {
            detail: { user: updatedUser, token },
          }),
        );

        toast.success("Settings saved successfully!");
      } else {
        const error = await response.json();
        toast.error(error.error || "Failed to save settings");
      }
    } catch (error) {
      console.error("Save error:", error);
      toast.error("Failed to save settings");
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
    toast.success("Signed out successfully");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
          <SettingsIcon className="w-8 h-8 text-purple-400" />
          Settings
        </h1>
        <p className="text-gray-400">Manage your account preferences</p>
      </motion.div>

      {/* Profile Settings */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-6">
            <User className="w-5 h-5 text-purple-400" />
            <h2 className="text-xl font-semibold text-white">Profile</h2>
          </div>

          <div className="space-y-6">
            {/* Avatar */}
            <div>
              <Label className="text-gray-300 mb-2 block">Profile Avatar</Label>
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-xl bg-gradient-to-br from-purple-600 to-blue-500 flex items-center justify-center overflow-hidden">
                  {formData.avatar ? (
                    <img
                      src={formData.avatar}
                      alt="Avatar"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.style.display = "none";
                        e.target.parentElement.innerHTML = `<span class="text-white text-2xl font-bold">${user.full_name?.[0]?.toUpperCase() || user.username?.[0]?.toUpperCase() || "?"}</span>`;
                      }}
                    />
                  ) : (
                    <span className="text-white text-2xl font-bold">
                      {user.full_name?.[0]?.toUpperCase() ||
                        user.username?.[0]?.toUpperCase() ||
                        "?"}
                    </span>
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex gap-2 mb-2">
                    <input
                      type="file"
                      id="avatar-upload"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                    <label htmlFor="avatar-upload">
                      <NeonButton
                        variant="secondary"
                        as="span"
                        disabled={uploading}
                      >
                        {uploading ? (
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        ) : (
                          <Upload className="w-4 h-4 mr-2" />
                        )}
                        Upload Avatar
                      </NeonButton>
                    </label>
                  </div>
                  <Input
                    value={formData.avatar}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        avatar: e.target.value,
                      }))
                    }
                    placeholder="Or paste avatar URL here"
                    className="bg-white/5 border-white/10 text-white"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    JPG, PNG or GIF (Max 2MB) or paste image URL
                  </p>
                </div>
              </div>
            </div>

            {/* Display Name */}
            <div>
              <Label className="text-gray-300 mb-2 block">Display Name</Label>
              <Input
                value={formData.full_name}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    full_name: e.target.value,
                  }))
                }
                placeholder="Your display name"
                maxLength={50}
                className="bg-white/5 border-white/10 text-white"
              />
              <p className="text-xs text-gray-500 mt-1">
                {formData.full_name.length}/50 characters
              </p>
            </div>

            {/* Bio */}
            <div>
              <Label className="text-gray-300 mb-2 block">Bio</Label>
              <Textarea
                value={formData.bio}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, bio: e.target.value }))
                }
                placeholder="Tell us about yourself..."
                rows={4}
                maxLength={500}
                className="bg-white/5 border-white/10 text-white resize-none"
              />
              <p className="text-xs text-gray-500 mt-1">
                {formData.bio.length}/500 characters
              </p>
            </div>

            <Separator className="bg-white/10" />

            {/* Account Info */}
            <div className="p-4 rounded-lg bg-white/5 border border-white/10">
              <p className="text-sm font-medium text-gray-400 mb-3">
                Account Information
              </p>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Email:</span>
                  <span className="text-white">{user.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Username:</span>
                  <span className="text-white">{user.username}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Provider:</span>
                  <span className="text-white capitalize">{user.provider}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Role:</span>
                  <span className="text-white capitalize">{user.role}</span>
                </div>
              </div>
            </div>

            {user.provider !== "local" && (
              <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="text-blue-400 font-medium">OAuth Account</p>
                  <p className="text-gray-400">
                    Your account is managed through {user.provider}. Your avatar
                    is automatically synced from your {user.provider} account.
                  </p>
                </div>
              </div>
            )}
          </div>
        </GlassCard>
      </motion.div>

      {/* Notification Settings */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-6">
            <Bell className="w-5 h-5 text-purple-400" />
            <h2 className="text-xl font-semibold text-white">Notifications</h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white font-medium">Email Notifications</p>
                <p className="text-sm text-gray-400">
                  Receive notifications via email
                </p>
              </div>
              <Switch
                checked={formData.notification_email}
                onCheckedChange={(checked) =>
                  setFormData((prev) => ({
                    ...prev,
                    notification_email: checked,
                  }))
                }
              />
            </div>

            <Separator className="bg-white/10" />

            <div className="flex items-center justify-between">
              <div>
                <p className="text-white font-medium">Reply Notifications</p>
                <p className="text-sm text-gray-400">
                  When someone replies to your posts
                </p>
              </div>
              <Switch
                checked={formData.notification_reply}
                onCheckedChange={(checked) =>
                  setFormData((prev) => ({
                    ...prev,
                    notification_reply: checked,
                  }))
                }
              />
            </div>

            <Separator className="bg-white/10" />

            <div className="flex items-center justify-between">
              <div>
                <p className="text-white font-medium">Mention Notifications</p>
                <p className="text-sm text-gray-400">
                  When someone mentions you
                </p>
              </div>
              <Switch
                checked={formData.notification_mention}
                onCheckedChange={(checked) =>
                  setFormData((prev) => ({
                    ...prev,
                    notification_mention: checked,
                  }))
                }
              />
            </div>

            <Separator className="bg-white/10" />

            <div className="flex items-center justify-between">
              <div>
                <p className="text-white font-medium">
                  Announcement Notifications
                </p>
                <p className="text-sm text-gray-400">
                  Important server announcements
                </p>
              </div>
              <Switch
                checked={formData.notification_announcement}
                onCheckedChange={(checked) =>
                  setFormData((prev) => ({
                    ...prev,
                    notification_announcement: checked,
                  }))
                }
              />
            </div>

            <div className="mt-4 p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
              <p className="text-xs text-yellow-400">
                Note: Notification preferences are saved locally. Backend
                persistence coming soon!
              </p>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* Privacy & Messaging */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
      >
        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-6">
            <MessageSquare className="w-5 h-5 text-purple-400" />
            <h2 className="text-xl font-semibold text-white">
              Privacy & Messaging
            </h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-start gap-3">
                <div
                  className={`p-2 rounded-lg mt-0.5 transition-colors ${
                    formData.read_receipts
                      ? "bg-purple-500/15 text-purple-400"
                      : "bg-gray-500/15 text-gray-500"
                  }`}
                >
                  {formData.read_receipts ? (
                    <Eye className="w-4 h-4" />
                  ) : (
                    <EyeOff className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <p className="text-white font-medium">Read Receipts</p>
                  <p className="text-sm text-gray-400">
                    Allow others to see when you've read their messages
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {formData.read_receipts
                      ? "Others can see when you read their messages"
                      : "Your read status is hidden from other users"}
                  </p>
                </div>
              </div>
              <Switch
                checked={formData.read_receipts}
                onCheckedChange={(checked) =>
                  setFormData((prev) => ({ ...prev, read_receipts: checked }))
                }
              />
            </div>

            <Separator className="bg-white/10" />

            <div className="flex items-center justify-between">
              <div className="flex items-start gap-3">
                <div
                  className={`p-2 rounded-lg mt-0.5 transition-colors ${
                    formData.show_followers
                      ? "bg-purple-500/15 text-purple-400"
                      : "bg-gray-500/15 text-gray-500"
                  }`}
                >
                  {formData.show_followers ? (
                    <Eye className="w-4 h-4" />
                  ) : (
                    <EyeOff className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <p className="text-white font-medium">Show Followers Tab</p>
                  <p className="text-sm text-gray-400">
                    Display your followers in a tab on your profile
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {formData.show_followers
                      ? "Anyone can see who follows you"
                      : "Your followers list is hidden from your profile"}
                  </p>
                </div>
              </div>
              <Switch
                checked={formData.show_followers}
                onCheckedChange={(checked) =>
                  setFormData((prev) => ({ ...prev, show_followers: checked }))
                }
              />
            </div>

            <Separator className="bg-white/10" />

            <div className="flex items-center justify-between">
              <div className="flex items-start gap-3">
                <div
                  className={`p-2 rounded-lg mt-0.5 transition-colors ${
                    formData.accepts_message_requests
                      ? "bg-purple-500/15 text-purple-400"
                      : "bg-gray-500/15 text-gray-500"
                  }`}
                >
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-white font-medium">Message Requests</p>
                  <p className="text-sm text-gray-400">
                    Allow people you don't follow to send you message requests
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {formData.accepts_message_requests
                      ? "Anyone can send you a message request"
                      : "Only people you follow can message you"}
                  </p>
                </div>
              </div>
              <Switch
                checked={formData.accepts_message_requests}
                onCheckedChange={(checked) =>
                  setFormData((prev) => ({
                    ...prev,
                    accepts_message_requests: checked,
                  }))
                }
              />
            </div>

            <Separator className="bg-white/10" />

            <div className="p-3 rounded-lg bg-white/5 border border-white/10">
              <p className="text-xs text-gray-400">
                <span className="text-purple-400 font-medium">Tip:</span>{" "}
                Disabling read receipts means you also won't see when others
                have read your messages.
              </p>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* Theme Settings */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-6">
            <Palette className="w-5 h-5 text-purple-400" />
            <h2 className="text-xl font-semibold text-white">Appearance</h2>
          </div>

          <div>
            <Label className="text-gray-300 mb-3 block">Theme Accent</Label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                {
                  value: "default",
                  label: "Purple & Blue",
                  colors: "from-purple-600 to-blue-500",
                },
                {
                  value: "purple",
                  label: "Purple",
                  colors: "from-purple-600 to-purple-400",
                },
                {
                  value: "blue",
                  label: "Blue",
                  colors: "from-blue-600 to-blue-400",
                },
                {
                  value: "green",
                  label: "Green",
                  colors: "from-green-600 to-emerald-500",
                },
              ].map((theme) => (
                <button
                  key={theme.value}
                  onClick={() =>
                    setFormData((prev) => ({
                      ...prev,
                      theme_preference: theme.value,
                    }))
                  }
                  className={`p-4 rounded-xl border-2 transition-all ${
                    formData.theme_preference === theme.value
                      ? "border-purple-500 bg-white/10"
                      : "border-white/10 bg-white/5 hover:bg-white/10"
                  }`}
                >
                  <div
                    className={`w-full h-12 rounded-lg bg-gradient-to-r ${theme.colors} mb-2`}
                  />
                  <p className="text-sm text-white font-medium">
                    {theme.label}
                  </p>
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-3">
              Theme preferences coming soon!
            </p>
          </div>
        </GlassCard>
      </motion.div>

      {/* Security */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-6">
            <Shield className="w-5 h-5 text-purple-400" />
            <h2 className="text-xl font-semibold text-white">Security</h2>
          </div>

          <div>
            <p className="text-white font-medium mb-2">Sign Out</p>
            <p className="text-sm text-gray-400 mb-4">
              Sign out of your account on this device
            </p>
            <NeonButton
              variant="ghost"
              onClick={handleLogout}
              className="text-red-400 hover:text-red-300"
            >
              Sign Out
            </NeonButton>
          </div>
        </GlassCard>
      </motion.div>

      {/* Save Button */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="flex justify-end"
      >
        <NeonButton onClick={handleSave} disabled={isSaving} size="lg">
          {isSaving ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
              Saving...
            </>
          ) : (
            <>
              <Save className="w-5 h-5 mr-2" />
              Save Settings
            </>
          )}
        </NeonButton>
      </motion.div>
    </div>
  );
}
