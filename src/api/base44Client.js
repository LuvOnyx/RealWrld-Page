import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "https://digitalrizz.com/api";

// Create axios instance with auth interceptor
const api = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
  withCredentials: true,
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    }
    return Promise.reject(error);
  },
);

// Auth helpers
const auth = {
  isAuthenticated: async () => {
    const token = localStorage.getItem("token");
    const user = localStorage.getItem("user");
    return !!(token && user);
  },
  me: async () => {
    const response = await api.get("/auth/me");
    return response.data;
  },
  updateMe: async (data) => {
    const response = await api.patch("/auth/update-profile", data);
    localStorage.setItem("user", JSON.stringify(response.data));
    return response.data;
  },
  uploadAvatar: async (formData) => {
    const response = await api.post("/uploads/avatar", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  },
  uploadCover: async (formData) => {
    const response = await api.post("/uploads/cover", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  },
};

// User API (Public)
const User = {
  list: async () => {
    const response = await api.get("/users");
    return response.data; // Assuming /users returns a list
  },
  get: async (id) => {
    const response = await api.get(`/users/${id}`);
    return response.data;
  },
  // Social / Follow System
  follow: async (userId) => {
    const response = await api.post(`/users/${userId}/follow`);
    return response.data;
  },
  unfollow: async (userId) => {
    const response = await api.delete(`/users/${userId}/follow`);
    return response.data;
  },
  getFollowers: async (userId) => {
    const response = await api.get(`/users/${userId}/followers`);
    return response.data;
  },
  getFollowing: async (userId) => {
    const response = await api.get(`/users/${userId}/following`);
    return response.data;
  },
};

// Forum Posts API
const ForumPost = {
  list: async (
    sort = "-createdAt",
    category = "all",
    page = 1,
    limit = 20,
    search = "",
  ) => {
    const response = await api.get("/posts", {
      params: { sort, category, page, limit, search },
    });
    return response.data.posts;
  },

  get: async (id) => {
    const response = await api.get(`/posts/${id}`);
    return response.data;
  },

  create: async (data) => {
    const response = await api.post("/posts", data);
    return response.data;
  },

  update: async (id, data) => {
    const response = await api.patch(`/posts/${id}`, data);
    return response.data;
  },

  delete: async (id) => {
    const response = await api.delete(`/posts/${id}`);
    return response.data;
  },

  like: async (id) => {
    const response = await api.post(`/posts/${id}/like`);
    return response.data;
  },

  heart: async (id) => {
    const response = await api.post(`/posts/${id}/heart`);
    return response.data;
  },

  retweet: async (id) => {
    const response = await api.post(`/posts/${id}/retweet`);
    return response.data;
  },

  pin: async (id) => {
    const response = await api.patch(`/posts/${id}/pin`);
    return response.data;
  },

  lock: async (id) => {
    const response = await api.patch(`/posts/${id}/lock`);
    return response.data;
  },

  getUserPosts: async (userId, page = 1, limit = 10) => {
    const response = await api.get(`/posts/user/${userId}`, {
      params: { page, limit },
    });
    return response.data;
  },
};

// Replies/Comments API
const Reply = {
  list: async (postId, page = 1, limit = 50) => {
    const response = await api.get(`/replies/post/${postId}`, {
      params: { page, limit },
    });
    return response.data.replies;
  },

  create: async (postId, content, parentReplyId = null) => {
    const response = await api.post(`/replies/post/${postId}`, {
      content,
      parentReplyId,
    });
    return response.data;
  },

  update: async (id, content) => {
    const response = await api.patch(`/replies/${id}`, { content });
    return response.data;
  },

  delete: async (id) => {
    const response = await api.delete(`/replies/${id}`);
    return response.data;
  },

  like: async (id) => {
    const response = await api.post(`/replies/${id}/like`);
    return response.data;
  },

  heart: async (id) => {
    const response = await api.post(`/replies/${id}/heart`);
    return response.data;
  },
};

// Categories API
const ForumCategory = {
  list: async () => {
    const response = await api.get("/categories");
    return response.data;
  },

  get: async (slug) => {
    const response = await api.get(`/categories/${slug}`);
    return response.data;
  },

  create: async (data) => {
    const response = await api.post("/categories", data);
    return response.data;
  },

  update: async (id, data) => {
    const response = await api.patch(`/categories/${id}`, data);
    return response.data;
  },

  delete: async (id) => {
    const response = await api.delete(`/categories/${id}`);
    return response.data;
  },

  seed: async () => {
    const response = await api.post("/categories/seed");
    return response.data;
  },
};

// Notifications API
const Notification = {
  list: async (page = 1, limit = 20, unreadOnly = false) => {
    const response = await api.get("/notifications", {
      params: { page, limit, unreadOnly },
    });
    return response.data;
  },

  filter: async (params = {}) => {
    const response = await api.get("/notifications", { params });
    return response.data.notifications;
  },

  markRead: async (id) => {
    const response = await api.patch(`/notifications/${id}/read`);
    return response.data;
  },

  markAllRead: async () => {
    const response = await api.post("/notifications/read-all");
    return response.data;
  },

  delete: async (id) => {
    const response = await api.delete(`/notifications/${id}`);
    return response.data;
  },

  update: async (id, data) => {
    // For marking as read
    return Notification.markRead(id);
  },

  create: async (data) => {
    // Notifications are created server-side only
    return data;
  },
};

// Moderation Log API
const ModerationLog = {
  list: async (sort = "-created_date", limit = 100) => {
    const response = await api.get("/admin/moderation-logs", {
      params: { sort, limit },
    });
    return response.data.logs;
  },

  filter: async (params = {}) => {
    const response = await api.get("/admin/moderation-logs", { params });
    return response.data.logs;
  },

  create: async (data) => {
    const response = await api.post("/admin/moderation-logs", data);
    return response.data;
  },
};

// App Logs (stub for compatibility)
const appLogs = {
  logUserInApp: async () => {},
};

// Export the base44-compatible interface
export const base44 = {
  auth,
  entities: {
    ForumPost,
    Reply,
    ForumCategory,
    User,
    Notification,
    ModerationLog,
  },
  appLogs,
};

export default base44;
