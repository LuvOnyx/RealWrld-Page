export const PERMISSIONS = {
  // Post Permissions
  POST_CREATE: "post:create",
  POST_DELETE_OWN: "post:delete:own",
  POST_DELETE_ANY: "post:delete:any",
  POST_EDIT_OWN: "post:edit:own",
  POST_EDIT_ANY: "post:edit:any",
  POST_PIN: "post:pin",
  POST_LOCK: "post:lock",

  // User Permissions
  USER_BAN: "user:ban",
  USER_MUTE: "user:mute",
  USER_VIEW_IP: "user:view_ip",

  // System Permissions
  SYSTEM_ACCESS_ADMIN: "system:access_admin",
  SYSTEM_MANAGE_ROLES: "system:manage_roles",
};

export const ROLES = {
  owner: {
    id: "role_owner",
    name: "Owner",
    slug: "owner", // Matches API role string if possible, or we map 'admin' -> 'owner' here
    permissions: [
      PERMISSIONS.POST_CREATE,
      PERMISSIONS.POST_DELETE_ANY,
      PERMISSIONS.POST_EDIT_ANY,
      PERMISSIONS.POST_PIN,
      PERMISSIONS.POST_LOCK,
      PERMISSIONS.USER_BAN,
      PERMISSIONS.USER_MUTE,
      PERMISSIONS.SYSTEM_ACCESS_ADMIN,
      PERMISSIONS.SYSTEM_MANAGE_ROLES,
    ],
    badge: {
      name: "Owner",
      icon: "Crown",
      style: "animated",
      color: "#ef4444",
      gradientFrom: "#f59e0b",
      gradientTo: "#ef4444",
      glowColor: "#f59e0b",
      description: "Platform Owner & Administrator",
    },
    priority: 100, // Higher number = higher rank
  },

  admin: {
    id: "role_admin",
    name: "Admin",
    slug: "admin",
    permissions: [
      PERMISSIONS.POST_CREATE,
      PERMISSIONS.POST_DELETE_ANY,
      PERMISSIONS.POST_EDIT_ANY,
      PERMISSIONS.POST_PIN,
      PERMISSIONS.POST_LOCK,
      PERMISSIONS.USER_BAN,
      PERMISSIONS.USER_MUTE,
      PERMISSIONS.SYSTEM_ACCESS_ADMIN,
    ],
    badge: {
      name: "Admin",
      icon: "ShieldCheck",
      style: "glow",
      color: "#a855f7",
      glowColor: "#a855f7",
      description: "Administrator",
    },
    priority: 90,
  },

  moderator: {
    id: "role_mod",
    name: "Moderator",
    slug: "moderator",
    permissions: [
      PERMISSIONS.POST_CREATE,
      PERMISSIONS.POST_DELETE_ANY, // Maybe?
      PERMISSIONS.POST_LOCK,
      PERMISSIONS.USER_MUTE,
    ],
    badge: {
      name: "Moderator",
      icon: "Shield",
      style: "outline",
      color: "#22c55e",
      description: "Community Moderator",
    },
    priority: 50,
  },

  vip: {
    id: "role_vip",
    name: "VIP",
    slug: "vip",
    permissions: [
      PERMISSIONS.POST_CREATE,
      PERMISSIONS.POST_EDIT_OWN,
      PERMISSIONS.POST_DELETE_OWN,
    ],
    badge: {
      name: "VIP",
      icon: "Gem",
      style: "gradient",
      gradientFrom: "#ec4899",
      gradientTo: "#8b5cf6",
      color: "#ec4899",
      description: "VIP Member",
    },
    priority: 20,
  },

  user: {
    id: "role_user",
    name: "User",
    slug: "user",
    permissions: [
      PERMISSIONS.POST_CREATE,
      PERMISSIONS.POST_EDIT_OWN,
      PERMISSIONS.POST_DELETE_OWN,
    ],
    badge: null, // Basic users have no badge by default
    priority: 0,
  },
};

/**
 * Resolves a Role Object from a user's role string/object.
 * Handles the 'admin' -> 'owner' override requested by user.
 */
export const getRoleDefinition = (userRole) => {
  if (!userRole) return ROLES.user;

  // Passthrough: If userRole is already a visual Badge object (has color/icon), maintain it
  // This allows backend-customized ranks to still appear if they don't match a known slug
  if (
    typeof userRole === "object" &&
    (userRole.color || userRole.icon) &&
    !userRole.slug
  ) {
    return {
      ...ROLES.user,
      id: "role_custom",
      name: userRole.name || "Custom",
      badge: userRole,
    };
  }

  // Handle if userRole is an object with a slug (e.g. from database)
  const roleSlug =
    typeof userRole === "string"
      ? userRole.toLowerCase()
      : userRole?.slug || "user";

  // Override: If user has 'admin' role string, give them the 'Owner' definition if intended?
  // The user said: "Maybe there isnt a proper "Owner" Role so it places me in admin."
  // So we map 'admin' string -> ROLES.owner for now.
  if (roleSlug === "admin") return ROLES.owner;
  if (roleSlug === "owner") return ROLES.owner;
  if (roleSlug === "mod" || roleSlug === "moderator") return ROLES.moderator;
  if (roleSlug === "vip") return ROLES.vip;

  return ROLES.user;
};

export const hasPermission = (userRole, permission) => {
  const roleDef = getRoleDefinition(userRole);
  return roleDef.permissions?.includes(permission) || false;
};
