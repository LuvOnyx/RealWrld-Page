import User from '../models/User.js';
import Achievement from '../models/Achievement.js';

// XP Configuration
const XP_CONFIG = {
    // Actions
    POST_CREATED: 25,
    REPLY_CREATED: 10,
    LIKE_RECEIVED: 5,
    LIKE_GIVEN: 2,
    DAILY_LOGIN: 15,
    STREAK_BONUS: 5, // Per day of streak

    // Milestones
    ACHIEVEMENT_UNLOCKED: 50, // Base, multiplied by tier
    RANK_EARNED: 100,

    // Level formula: XP needed = BASE * (LEVEL ^ MULTIPLIER)
    LEVEL_BASE: 100,
    LEVEL_MULTIPLIER: 1.5
};

// Achievement tier XP multipliers
const TIER_MULTIPLIERS = {
    common: 1,
    uncommon: 1.5,
    rare: 2,
    epic: 3,
    legendary: 5
};

// Calculate XP needed for a specific level
export const xpForLevel = (level) => {
    return Math.floor(XP_CONFIG.LEVEL_BASE * Math.pow(level, XP_CONFIG.LEVEL_MULTIPLIER));
};

// Calculate level from total XP
export const levelFromXp = (totalXp) => {
    let level = 1;
    let xpNeeded = xpForLevel(level);

    while (totalXp >= xpNeeded) {
        level++;
        xpNeeded = xpForLevel(level);
    }

    return level;
};

// Calculate XP progress within current level
export const xpProgress = (totalXp) => {
    const currentLevel = levelFromXp(totalXp);
    const xpForCurrentLevel = currentLevel > 1 ? xpForLevel(currentLevel - 1) : 0;
    const xpForNextLevel = xpForLevel(currentLevel);

    const currentLevelXp = totalXp - xpForCurrentLevel;
    const xpNeededForNextLevel = xpForNextLevel - xpForCurrentLevel;

    return {
        current: currentLevelXp,
        needed: xpNeededForNextLevel,
        percentage: Math.min(100, Math.round((currentLevelXp / xpNeededForNextLevel) * 100))
    };
};

// Award XP to a user
export const awardXp = async (userId, amount, reason = 'activity') => {
    const user = await User.findById(userId);
    if (!user) return null;

    const oldLevel = user.level;
    user.xp += amount;
    user.level = levelFromXp(user.xp);

    const leveledUp = user.level > oldLevel;

    await user.save();

    // Check for level-based achievements
    if (leveledUp) {
        await checkAchievements(userId, 'level');
    }

    return {
        xp: user.xp,
        level: user.level,
        leveledUp,
        oldLevel,
        amount
    };
};

// Update user streak
export const updateStreak = async (userId) => {
    const user = await User.findById(userId);
    if (!user) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const lastActive = user.last_active_date ? new Date(user.last_active_date) : null;
    if (lastActive) {
        lastActive.setHours(0, 0, 0, 0);
    }

    // If it's already been logged today, skip
    if (lastActive && lastActive.getTime() === today.getTime()) {
        return { streak: user.current_streak, isNewDay: false };
    }

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    let xpBonus = XP_CONFIG.DAILY_LOGIN;

    if (lastActive && lastActive.getTime() === yesterday.getTime()) {
        // Continuing streak
        user.current_streak += 1;
        xpBonus += user.current_streak * XP_CONFIG.STREAK_BONUS;
    } else {
        // Streak broken or first login
        user.current_streak = 1;
    }

    if (user.current_streak > user.longest_streak) {
        user.longest_streak = user.current_streak;
    }

    user.last_active_date = today;
    user.total_days_active += 1;
    user.xp += xpBonus;
    user.level = levelFromXp(user.xp);

    await user.save();

    // Check streak achievements
    await checkAchievements(userId, 'streak');
    await checkAchievements(userId, 'days_active');

    return {
        streak: user.current_streak,
        longestStreak: user.longest_streak,
        xpBonus,
        isNewDay: true
    };
};

// Check and unlock achievements for a user
export const checkAchievements = async (userId, criteriaType = null) => {
    const user = await User.findById(userId).populate('achievements.achievement');
    if (!user) return [];

    // Get all active achievements
    let query = { isActive: true };
    if (criteriaType) {
        query['criteria.type'] = criteriaType;
    }

    const achievements = await Achievement.find(query);
    const unlockedIds = user.achievements.map(a => a.achievement?._id?.toString() || a.achievement?.toString());
    const newlyUnlocked = [];

    for (const achievement of achievements) {
        // Skip if already unlocked
        if (unlockedIds.includes(achievement._id.toString())) continue;

        let isUnlocked = false;

        switch (achievement.criteria.type) {
            case 'posts_count':
                isUnlocked = user.posts_count >= achievement.criteria.threshold;
                break;

            case 'replies_count':
                isUnlocked = user.replies_count >= achievement.criteria.threshold;
                break;

            case 'likes_received':
                isUnlocked = user.likes_received >= achievement.criteria.threshold;
                break;

            case 'likes_given':
                isUnlocked = user.likes_given >= achievement.criteria.threshold;
                break;

            case 'days_active':
                isUnlocked = user.total_days_active >= achievement.criteria.threshold;
                break;

            case 'level':
                isUnlocked = user.level >= achievement.criteria.threshold;
                break;

            case 'streak':
                isUnlocked = user.current_streak >= achievement.criteria.threshold;
                break;

            case 'rank':
                if (achievement.criteria.rankSlug) {
                    await user.populate('ranks');
                    isUnlocked = user.ranks.some(r => r.slug === achievement.criteria.rankSlug);
                }
                break;

            case 'first_action':
                // First post, first reply, etc. - threshold of 1
                const field = achievement.criteria.threshold === 1 ? 'posts_count' : 'replies_count';
                isUnlocked = user[field] >= 1;
                break;
        }

        if (isUnlocked) {
            // Unlock achievement
            user.achievements.push({
                achievement: achievement._id,
                unlockedAt: new Date()
            });

            // Award XP
            const tierMultiplier = TIER_MULTIPLIERS[achievement.tier] || 1;
            const xpReward = achievement.xpReward * tierMultiplier;
            user.xp += xpReward;
            user.level = levelFromXp(user.xp);

            newlyUnlocked.push({
                achievement,
                xpReward
            });
        }
    }

    if (newlyUnlocked.length > 0) {
        await user.save();
    }

    return newlyUnlocked;
};

// Record activity and award XP
export const recordActivity = async (userId, activityType, targetUserId = null) => {
    const result = { xpAwarded: 0, achievements: [] };

    switch (activityType) {
        case 'post_created':
            const postResult = await awardXp(userId, XP_CONFIG.POST_CREATED, 'post_created');
            result.xpAwarded = postResult?.amount || 0;
            result.leveledUp = postResult?.leveledUp;

            // Update posts_count is handled by the post route
            const postAchievements = await checkAchievements(userId, 'posts_count');
            result.achievements.push(...postAchievements);
            break;

        case 'reply_created':
            const replyResult = await awardXp(userId, XP_CONFIG.REPLY_CREATED, 'reply_created');
            result.xpAwarded = replyResult?.amount || 0;
            result.leveledUp = replyResult?.leveledUp;

            const replyAchievements = await checkAchievements(userId, 'replies_count');
            result.achievements.push(...replyAchievements);
            break;

        case 'like_given':
            await awardXp(userId, XP_CONFIG.LIKE_GIVEN, 'like_given');
            await User.findByIdAndUpdate(userId, { $inc: { likes_given: 1 } });

            const givenAchievements = await checkAchievements(userId, 'likes_given');
            result.achievements.push(...givenAchievements);
            break;

        case 'like_received':
            if (targetUserId && targetUserId !== userId) {
                await awardXp(targetUserId, XP_CONFIG.LIKE_RECEIVED, 'like_received');
                await User.findByIdAndUpdate(targetUserId, { $inc: { likes_received: 1 } });

                const receivedAchievements = await checkAchievements(targetUserId, 'likes_received');
                result.achievements.push(...receivedAchievements);
            }
            break;
    }

    return result;
};

// Get user's level info
export const getLevelInfo = (user) => {
    const progress = xpProgress(user.xp || 0);

    return {
        level: user.level || 1,
        xp: user.xp || 0,
        xpProgress: progress.current,
        xpNeeded: progress.needed,
        xpPercentage: progress.percentage,
        nextLevel: (user.level || 1) + 1
    };
};

// Default achievements to seed
export const DEFAULT_ACHIEVEMENTS = [
    // First actions
    { name: 'First Steps', slug: 'first-steps', description: 'Create your first post', icon: 'PenLine', color: '#10B981', tier: 'common', category: 'posts', xpReward: 25, criteria: { type: 'posts_count', threshold: 1 } },
    { name: 'Joining the Conversation', slug: 'first-reply', description: 'Write your first reply', icon: 'MessageSquare', color: '#3B82F6', tier: 'common', category: 'social', xpReward: 25, criteria: { type: 'replies_count', threshold: 1 } },

    // Post milestones
    { name: 'Contributor', slug: 'contributor', description: 'Create 10 posts', icon: 'FileText', color: '#8B5CF6', tier: 'uncommon', category: 'posts', xpReward: 100, criteria: { type: 'posts_count', threshold: 10 } },
    { name: 'Prolific Writer', slug: 'prolific-writer', description: 'Create 50 posts', icon: 'BookOpen', color: '#EC4899', tier: 'rare', category: 'posts', xpReward: 250, criteria: { type: 'posts_count', threshold: 50 } },
    { name: 'Forum Legend', slug: 'forum-legend', description: 'Create 100 posts', icon: 'Trophy', color: '#F59E0B', tier: 'epic', category: 'posts', xpReward: 500, criteria: { type: 'posts_count', threshold: 100 } },

    // Reply milestones
    { name: 'Helpful', slug: 'helpful', description: 'Write 25 replies', icon: 'MessageCircle', color: '#06B6D4', tier: 'uncommon', category: 'social', xpReward: 75, criteria: { type: 'replies_count', threshold: 25 } },
    { name: 'Community Pillar', slug: 'community-pillar', description: 'Write 100 replies', icon: 'Users', color: '#8B5CF6', tier: 'rare', category: 'social', xpReward: 200, criteria: { type: 'replies_count', threshold: 100 } },

    // Likes received
    { name: 'Appreciated', slug: 'appreciated', description: 'Receive 10 likes', icon: 'Heart', color: '#EF4444', tier: 'common', category: 'engagement', xpReward: 50, criteria: { type: 'likes_received', threshold: 10 } },
    { name: 'Loved', slug: 'loved', description: 'Receive 50 likes', icon: 'Heart', color: '#EC4899', tier: 'uncommon', category: 'engagement', xpReward: 100, criteria: { type: 'likes_received', threshold: 50 } },
    { name: 'Community Favorite', slug: 'community-favorite', description: 'Receive 200 likes', icon: 'Star', color: '#F59E0B', tier: 'rare', category: 'engagement', xpReward: 300, criteria: { type: 'likes_received', threshold: 200 } },

    // Streak achievements
    { name: 'On Fire', slug: 'on-fire', description: '7 day activity streak', icon: 'Flame', color: '#F97316', tier: 'uncommon', category: 'milestones', xpReward: 100, criteria: { type: 'streak', threshold: 7 } },
    { name: 'Dedicated', slug: 'dedicated', description: '30 day activity streak', icon: 'Zap', color: '#8B5CF6', tier: 'rare', category: 'milestones', xpReward: 300, criteria: { type: 'streak', threshold: 30 } },
    { name: 'Unstoppable', slug: 'unstoppable', description: '100 day activity streak', icon: 'Crown', color: '#FFD700', tier: 'legendary', category: 'milestones', xpReward: 1000, criteria: { type: 'streak', threshold: 100 } },

    // Level achievements
    { name: 'Rising Star', slug: 'rising-star', description: 'Reach level 5', icon: 'TrendingUp', color: '#10B981', tier: 'common', category: 'milestones', xpReward: 50, criteria: { type: 'level', threshold: 5 } },
    { name: 'Established', slug: 'established', description: 'Reach level 10', icon: 'Award', color: '#3B82F6', tier: 'uncommon', category: 'milestones', xpReward: 100, criteria: { type: 'level', threshold: 10 } },
    { name: 'Veteran', slug: 'veteran', description: 'Reach level 25', icon: 'Shield', color: '#8B5CF6', tier: 'rare', category: 'milestones', xpReward: 250, criteria: { type: 'level', threshold: 25 } },
    { name: 'Elite', slug: 'elite', description: 'Reach level 50', icon: 'Gem', color: '#EC4899', tier: 'epic', category: 'milestones', xpReward: 500, criteria: { type: 'level', threshold: 50 } },
    { name: 'Legendary', slug: 'legendary', description: 'Reach level 100', icon: 'Crown', color: '#FFD700', tier: 'legendary', category: 'milestones', xpReward: 1000, criteria: { type: 'level', threshold: 100 } },

    // Days active
    { name: 'Regular', slug: 'regular', description: 'Be active for 30 days', icon: 'Calendar', color: '#06B6D4', tier: 'uncommon', category: 'milestones', xpReward: 150, criteria: { type: 'days_active', threshold: 30 } },
    { name: 'Long Timer', slug: 'long-timer', description: 'Be active for 100 days', icon: 'Clock', color: '#8B5CF6', tier: 'rare', category: 'milestones', xpReward: 400, criteria: { type: 'days_active', threshold: 100 } },
    { name: 'Year One', slug: 'year-one', description: 'Be active for 365 days', icon: 'Sparkles', color: '#FFD700', tier: 'legendary', category: 'milestones', xpReward: 1000, criteria: { type: 'days_active', threshold: 365 } },
];

export default {
    XP_CONFIG,
    xpForLevel,
    levelFromXp,
    xpProgress,
    awardXp,
    updateStreak,
    checkAchievements,
    recordActivity,
    getLevelInfo,
    DEFAULT_ACHIEVEMENTS
};
