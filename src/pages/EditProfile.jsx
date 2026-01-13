import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import GlassCard from "@/components/ui/GlassCard";
import NeonButton from "@/components/ui/NeonButton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  ArrowLeft,
  User,
  Upload,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Eye,
  Trophy,
  Shield,
  BarChart3,
  Palette,
  Image
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function EditProfile() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const avatarInputRef = useRef(null);
  const coverInputRef = useRef(null);
  const [formData, setFormData] = useState({
    username: "",
    full_name: "",
    bio: "",
    avatar: "",
    cover_image: "",
    card_glow_color: "#8B5CF6",
    glow_opacity: 0.7,
    show_achievements: true,
    show_level: true,
    show_stats: true
  });

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const token = localStorage.getItem('token');
      const storedUser = localStorage.getItem('user');

      if (!token) {
        navigate('/login');
        return;
      }

      if (storedUser) {
        const userData = JSON.parse(storedUser);
        setUser(userData);
        setFormData({
          username: userData.username || "",
          full_name: userData.full_name || "",
          bio: userData.bio || "",
          avatar: userData.avatar || "",
          cover_image: userData.cover_image || "",
          card_glow_color: userData.card_glow_color || "#8B5CF6",
          glow_opacity: userData.glow_opacity ?? 0.7,
          show_achievements: userData.show_achievements !== false,
          show_level: userData.show_level !== false,
          show_stats: userData.show_stats !== false
        });
      }

      const response = await fetch(`${API_URL}/api/auth/me`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
        setFormData({
          username: userData.username || "",
          full_name: userData.full_name || "",
          bio: userData.bio || "",
          avatar: userData.avatar || "",
          cover_image: userData.cover_image || "",
          card_glow_color: userData.card_glow_color || "#8B5CF6",
          glow_opacity: userData.glow_opacity ?? 0.7,
          show_achievements: userData.show_achievements !== false,
          show_level: userData.show_level !== false,
          show_stats: userData.show_stats !== false
        });
        localStorage.setItem('user', JSON.stringify(userData));
      } else if (response.status === 401 || response.status === 403) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login');
      }
    } catch (error) {
      console.error('Failed to load user:', error);
      toast.error("Failed to load profile");
    } finally {
      setIsLoading(false);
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
    if (!file.type.startsWith('image/')) {
      toast.error("File must be an image");
      return;
    }

    setUploading(true);
    try {
      const uploadFormData = new FormData();
      uploadFormData.append('avatar', file);

      const response = await fetch(`${API_URL}/api/uploads/avatar`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: uploadFormData
      });

      const data = await response.json();
      if (response.ok) {
        const newAvatarUrl = data.avatar;
        setFormData(prev => ({ ...prev, avatar: newAvatarUrl }));

        // Update localStorage immediately
        const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
        storedUser.avatar = newAvatarUrl;
        localStorage.setItem('user', JSON.stringify(storedUser));
        setUser(storedUser);

        // Notify other components
        window.dispatchEvent(new CustomEvent('auth-change', {
          detail: { user: storedUser, token: localStorage.getItem('token') }
        }));

        toast.success("Avatar uploaded!");
      } else {
        toast.error(data.error || "Failed to upload avatar");
      }
    } catch (error) {
      console.error('Upload error:', error);
      toast.error("Failed to upload avatar");
    } finally {
      setUploading(false);
    }
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Cover image must be less than 5MB");
      return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error("File must be an image");
      return;
    }

    setUploading(true);
    try {
      const uploadFormData = new FormData();
      uploadFormData.append('cover', file);

      const response = await fetch(`${API_URL}/api/uploads/cover`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: uploadFormData
      });

      const data = await response.json();
      if (response.ok) {
        const newCoverUrl = data.cover_image;
        setFormData(prev => ({ ...prev, cover_image: newCoverUrl }));

        // Update localStorage immediately
        const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
        storedUser.cover_image = newCoverUrl;
        localStorage.setItem('user', JSON.stringify(storedUser));
        setUser(storedUser);

        // Notify other components
        window.dispatchEvent(new CustomEvent('auth-change', {
          detail: { user: storedUser, token: localStorage.getItem('token') }
        }));

        toast.success("Cover image uploaded!");
      } else {
        toast.error(data.error || "Failed to upload cover image");
      }
    } catch (error) {
      console.error('Cover upload error:', error);
      toast.error("Failed to upload cover image");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation
    if (formData.full_name.trim().length === 0) {
      toast.error("Display name cannot be empty");
      return;
    }

    if (formData.full_name.length > 50) {
      toast.error("Display name must be 50 characters or less");
      return;
    }

    if (formData.bio.length > 500) {
      toast.error("Bio must be 500 characters or less");
      return;
    }

    setIsSaving(true);

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(`${API_URL}/api/auth/update-profile`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        const apiUser = await response.json();

        // Merge with existing user data to preserve cover_image, avatar, etc.
        const existingUser = JSON.parse(localStorage.getItem('user') || '{}');
        const updatedUser = {
          ...existingUser,
          ...apiUser,
          // Ensure these are preserved from existing or API response
          cover_image: apiUser.cover_image || existingUser.cover_image,
          avatar: apiUser.avatar || existingUser.avatar
        };

        localStorage.setItem('user', JSON.stringify(updatedUser));
        setUser(updatedUser);

        // Dispatch event to update AuthSidebar
        window.dispatchEvent(new CustomEvent('auth-change', {
          detail: { user: updatedUser, token }
        }));

        toast.success("Profile updated successfully!");
        setTimeout(() => navigate(createPageUrl("Profile")), 1000);
      } else {
        const error = await response.json();
        toast.error(error.error || "Failed to update profile");
      }
    } catch (error) {
      console.error('Update failed:', error);
      toast.error("Failed to update profile");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <GlassCard className="p-12 text-center" glow>
        <User className="w-16 h-16 text-gray-600 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Sign In Required</h2>
        <p className="text-gray-400 mb-6">Please sign in to edit your profile.</p>
        <NeonButton onClick={() => navigate('/login')}>
          Sign In
        </NeonButton>
      </GlassCard>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back Button */}
      <Link to={createPageUrl("Profile")} className="inline-flex items-center text-gray-400 hover:text-white transition-colors">
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Profile
      </Link>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Form Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <GlassCard className="p-8" glow>
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-600 to-blue-500 flex items-center justify-center shadow-lg shadow-purple-500/30">
                  <User className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-white">Edit Profile</h1>
                  <p className="text-gray-400">Customize your forum presence</p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Avatar Upload */}
                <div>
                  <Label className="text-gray-300 mb-2 block">Profile Avatar</Label>
                  <div className="flex items-start gap-4">
                    <div className="w-24 h-24 rounded-xl overflow-hidden bg-gradient-to-br from-purple-600 to-blue-500 flex items-center justify-center flex-shrink-0 border-2 border-purple-500/30 shadow-lg">
                      {formData.avatar ? (
                        <img
                          src={formData.avatar}
                          alt="Avatar"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.parentElement.innerHTML = `<span class="text-white text-3xl font-bold">${(formData.full_name || user.username)?.[0]?.toUpperCase() || 'U'}</span>`;
                          }}
                        />
                      ) : (
                        <span className="text-white text-3xl font-bold">
                          {(formData.full_name || user.username)?.[0]?.toUpperCase() || 'U'}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 space-y-2">
                      <div className="flex gap-2">
                        <input
                          type="file"
                          ref={avatarInputRef}
                          accept="image/*"
                          onChange={handleAvatarUpload}
                          className="hidden"
                        />
                        <NeonButton
                          variant="secondary"
                          type="button"
                          onClick={() => avatarInputRef.current?.click()}
                          disabled={uploading}
                          className=""
                        >
                          {uploading ? (
                            <Loader2 className="w-4 h-4 animate-spin mr-2" />
                          ) : (
                            <Upload className="w-4 h-4 mr-2" />
                          )}
                          Upload Image
                        </NeonButton>
                      </div>
                      <Input
                        value={formData.avatar}
                        onChange={(e) => setFormData(prev => ({ ...prev, avatar: e.target.value }))}
                        placeholder="Or paste image URL here"
                        className="bg-white/5 border-white/10 text-white"
                      />
                      <p className="text-xs text-gray-500">
                        JPG, PNG or GIF (Max 2MB). Synced from your {user.provider} account by default.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Profile Card Customization */}
                <div className="p-4 rounded-lg bg-gradient-to-r from-purple-500/10 to-blue-500/10 border border-purple-500/20">
                  <div className="flex items-center gap-2 mb-4">
                    <Palette className="w-4 h-4 text-purple-400" />
                    <Label className="text-white font-medium">Profile Card Customization</Label>
                  </div>

                  {/* Cover Image Preview */}
                  <div className="mb-4">
                    <div
                      className="h-24 rounded-xl overflow-hidden relative border border-white/10"
                      style={{
                        background: formData.cover_image
                          ? `url(${formData.cover_image}) center/cover`
                          : `linear-gradient(135deg, ${formData.card_glow_color}40, ${formData.card_glow_color}10)`,
                        boxShadow: `0 0 30px ${formData.card_glow_color}30`
                      }}
                    >
                      <div className="absolute inset-0 bg-gradient-to-t from-gray-900/80 to-transparent" />
                      <div className="absolute bottom-2 left-3 text-xs text-white/70">Preview</div>
                    </div>
                  </div>

                  {/* Cover Image Upload & URL */}
                  <div className="mb-4">
                    <Label className="text-gray-400 text-sm mb-2 block">Cover Image</Label>

                    {/* Upload Button */}
                    <div className="flex gap-2 mb-2">
                      <input
                        type="file"
                        ref={coverInputRef}
                        accept="image/*"
                        onChange={handleCoverUpload}
                        className="hidden"
                      />
                      <NeonButton
                        variant="secondary"
                        type="button"
                        onClick={() => coverInputRef.current?.click()}
                        disabled={uploading}
                        className=""
                      >
                        {uploading ? (
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        ) : (
                          <Upload className="w-4 h-4 mr-2" />
                        )}
                        Upload Cover Image
                      </NeonButton>
                      {formData.cover_image && (
                        <button
                          type="button"
                          onClick={() => setFormData(prev => ({ ...prev, cover_image: '' }))}
                          className="px-3 py-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors text-sm"
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    {/* URL Input */}
                    <Input
                      value={formData.cover_image}
                      onChange={(e) => setFormData(prev => ({ ...prev, cover_image: e.target.value }))}
                      placeholder="Or paste image URL here"
                      className="bg-white/5 border-white/10 text-white"
                    />
                    <p className="text-xs text-gray-500 mt-1">JPG, PNG or GIF (Max 5MB). Leave empty for gradient background.</p>
                  </div>

                  {/* Glow Color Presets */}
                  <div>
                    <Label className="text-gray-400 text-sm mb-2 block">Neon Glow Color</Label>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {[
                        { color: '#8B5CF6', name: 'Purple' },
                        { color: '#3B82F6', name: 'Blue' },
                        { color: '#06B6D4', name: 'Cyan' },
                        { color: '#10B981', name: 'Green' },
                        { color: '#F59E0B', name: 'Amber' },
                        { color: '#EF4444', name: 'Red' },
                        { color: '#EC4899', name: 'Pink' },
                        { color: '#F97316', name: 'Orange' },
                        { color: '#FFD700', name: 'Gold' },
                      ].map((preset) => (
                        <button
                          key={preset.color}
                          type="button"
                          onClick={() => {
                            setFormData(prev => ({ ...prev, card_glow_color: preset.color }));
                            // Real-time update for sidebar
                            const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
                            storedUser.card_glow_color = preset.color;
                            localStorage.setItem('user', JSON.stringify(storedUser));
                            window.dispatchEvent(new CustomEvent('auth-change', {
                              detail: { user: storedUser, token: localStorage.getItem('token') }
                            }));
                          }}
                          className={`w-8 h-8 rounded-lg transition-all hover:scale-110 ${formData.card_glow_color === preset.color
                            ? 'ring-2 ring-white ring-offset-2 ring-offset-gray-900'
                            : ''
                            }`}
                          style={{
                            backgroundColor: preset.color,
                            boxShadow: `0 0 15px ${preset.color}60`
                          }}
                          title={preset.name}
                        />
                      ))}
                      {/* Custom color picker */}
                      <input
                        type="color"
                        value={formData.card_glow_color}
                        onChange={(e) => {
                          setFormData(prev => ({ ...prev, card_glow_color: e.target.value }));
                          // Real-time update for sidebar
                          const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
                          storedUser.card_glow_color = e.target.value;
                          localStorage.setItem('user', JSON.stringify(storedUser));
                          window.dispatchEvent(new CustomEvent('auth-change', {
                            detail: { user: storedUser, token: localStorage.getItem('token') }
                          }));
                        }}
                        className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border border-white/20"
                        title="Custom color"
                      />
                    </div>
                  </div>

                  {/* Glow Opacity Slider */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between mb-2">
                      <Label className="text-gray-400 text-sm">Glow Strength</Label>
                      <span className="text-sm font-medium" style={{ color: formData.card_glow_color }}>
                        {Math.round(formData.glow_opacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={formData.glow_opacity * 100}
                      onChange={(e) => {
                        const opacity = e.target.value / 100;
                        setFormData(prev => ({ ...prev, glow_opacity: opacity }));
                        // Real-time update for sidebar
                        const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
                        storedUser.glow_opacity = opacity;
                        localStorage.setItem('user', JSON.stringify(storedUser));
                        window.dispatchEvent(new CustomEvent('auth-change', {
                          detail: { user: storedUser, token: localStorage.getItem('token') }
                        }));
                      }}
                      className="w-full h-2 rounded-lg appearance-none cursor-pointer"
                      style={{
                        background: `linear-gradient(to right, ${formData.card_glow_color} ${formData.glow_opacity * 100}%, rgba(255,255,255,0.1) ${formData.glow_opacity * 100}%)`
                      }}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Controls how visible the color overlay is on your profile card
                    </p>
                  </div>
                </div>

                {/* Username */}
                <div>
                  <Label className="text-gray-300 mb-2 block">Username</Label>
                  <div className="flex items-center gap-2">
                    <span className="text-gray-500">@</span>
                    <Input
                      value={formData.username}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        username: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '')
                      }))}
                      placeholder="your_username"
                      maxLength={30}
                      className="bg-white/5 border-white/10 text-white flex-1"
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Only lowercase letters, numbers, and underscores. Max 30 characters.
                  </p>
                </div>

                {/* Display Name */}
                <div>
                  <Label className="text-gray-300 mb-2 block">Display Name *</Label>
                  <Input
                    value={formData.full_name}
                    onChange={(e) => setFormData(prev => ({ ...prev, full_name: e.target.value }))}
                    placeholder="Your display name"
                    maxLength={50}
                    required
                    className="bg-white/5 border-white/10 text-white"
                  />
                  <div className="flex items-center justify-between mt-1">
                    <p className="text-xs text-gray-500">
                      {formData.full_name.length}/50 characters
                    </p>
                    {formData.full_name.length > 40 && (
                      <p className="text-xs text-yellow-400 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        Approaching limit
                      </p>
                    )}
                  </div>
                </div>

                {/* Bio */}
                <div>
                  <Label className="text-gray-300 mb-2 block">Bio</Label>
                  <Textarea
                    value={formData.bio}
                    onChange={(e) => setFormData(prev => ({ ...prev, bio: e.target.value }))}
                    placeholder="Tell the community about yourself..."
                    rows={5}
                    maxLength={500}
                    className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 resize-none"
                  />
                  <div className="flex items-center justify-between mt-1">
                    <p className="text-xs text-gray-500">
                      {formData.bio.length}/500 characters
                    </p>
                    {formData.bio.length > 450 && (
                      <p className="text-xs text-yellow-400 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        Approaching limit
                      </p>
                    )}
                  </div>
                </div>

                {/* Privacy Settings */}
                <div className="p-4 rounded-lg bg-purple-500/5 border border-purple-500/20">
                  <div className="flex items-center gap-2 mb-4">
                    <Shield className="w-4 h-4 text-purple-400" />
                    <p className="text-sm font-medium text-white">Privacy Settings</p>
                  </div>
                  <p className="text-xs text-gray-400 mb-4">Choose what others can see on your profile</p>

                  <div className="space-y-3">
                    <label className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer">
                      <div className="flex items-center gap-3">
                        <Trophy className="w-4 h-4 text-yellow-400" />
                        <div>
                          <p className="text-sm text-white">Show Achievements</p>
                          <p className="text-xs text-gray-500">Display your earned achievements</p>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={formData.show_achievements}
                        onChange={(e) => setFormData(prev => ({ ...prev, show_achievements: e.target.checked }))}
                        className="w-5 h-5 rounded bg-white/10 border-white/20 text-purple-500 focus:ring-purple-500/50"
                      />
                    </label>

                    <label className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer">
                      <div className="flex items-center gap-3">
                        <BarChart3 className="w-4 h-4 text-blue-400" />
                        <div>
                          <p className="text-sm text-white">Show Level & XP</p>
                          <p className="text-xs text-gray-500">Display your level and progress</p>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={formData.show_level}
                        onChange={(e) => setFormData(prev => ({ ...prev, show_level: e.target.checked }))}
                        className="w-5 h-5 rounded bg-white/10 border-white/20 text-purple-500 focus:ring-purple-500/50"
                      />
                    </label>

                    <label className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer">
                      <div className="flex items-center gap-3">
                        <Eye className="w-4 h-4 text-green-400" />
                        <div>
                          <p className="text-sm text-white">Show Activity Stats</p>
                          <p className="text-xs text-gray-500">Display posts, replies, and likes count</p>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={formData.show_stats}
                        onChange={(e) => setFormData(prev => ({ ...prev, show_stats: e.target.checked }))}
                        className="w-5 h-5 rounded bg-white/10 border-white/20 text-purple-500 focus:ring-purple-500/50"
                      />
                    </label>
                  </div>
                </div>

                {/* Account Info */}
                <div className="p-4 rounded-lg bg-white/5 border border-white/10">
                  <p className="text-sm font-medium text-gray-400 mb-3">Account Information</p>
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
                  </div>
                </div>

                {user.provider !== 'local' && (
                  <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <p className="text-blue-400 font-medium">OAuth Account</p>
                      <p className="text-gray-400">
                        Your account is managed through {user.provider}. You can customize your display name and bio here.
                      </p>
                    </div>
                  </div>
                )}

                {/* Submit */}
                <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                  <Link to={createPageUrl("Profile")}>
                    <NeonButton variant="secondary" type="button">
                      Cancel
                    </NeonButton>
                  </Link>
                  <NeonButton type="submit" disabled={isSaving}>
                    {isSaving ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 mr-2" />
                        Save Changes
                      </>
                    )}
                  </NeonButton>
                </div>
              </form>
            </GlassCard>
          </motion.div>
        </div>

        {/* Preview Column */}
        <div className="lg:col-span-1">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="sticky top-6"
          >
            <GlassCard className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <Eye className="w-4 h-4 text-purple-400" />
                <h3 className="text-lg font-semibold text-white">Preview</h3>
              </div>

              {/* Profile Preview */}
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-gradient-to-br from-purple-600 to-blue-500 flex items-center justify-center flex-shrink-0">
                    {formData.avatar ? (
                      <img
                        src={formData.avatar}
                        alt="Preview"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.parentElement.innerHTML = `<span class="text-white text-xl font-bold">${(formData.full_name || user.username)?.[0]?.toUpperCase() || 'U'}</span>`;
                        }}
                      />
                    ) : (
                      <span className="text-white text-xl font-bold">
                        {(formData.full_name || user.username)?.[0]?.toUpperCase() || 'U'}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-white truncate">
                      {formData.full_name || "Your Name"}
                    </p>
                    <p className="text-xs text-gray-400 truncate">{user.email}</p>
                  </div>
                </div>

                {formData.bio && (
                  <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                    <p className="text-xs text-gray-400 mb-1">Bio</p>
                    <p className="text-sm text-gray-300 line-clamp-3">
                      {formData.bio}
                    </p>
                  </div>
                )}

                <div className="pt-3 border-t border-white/10">
                  <p className="text-xs text-gray-500 mb-2">This is how others will see you</p>
                  <div className="grid grid-cols-2 gap-2 text-center">
                    <div className="p-2 rounded-lg bg-white/5">
                      <p className="text-lg font-bold text-white">{user.posts_count || 0}</p>
                      <p className="text-xs text-gray-500">Posts</p>
                    </div>
                    <div className="p-2 rounded-lg bg-white/5">
                      <p className="text-lg font-bold text-white">{user.replies_count || 0}</p>
                      <p className="text-xs text-gray-500">Replies</p>
                    </div>
                  </div>
                </div>
              </div>
            </GlassCard>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
