import axios from 'axios';

// Random avatar generation using DiceBear API (completely free, no key required)
// Returns SVG avatars in various styles

const DICEBEAR_STYLES = [
    'avataaars',        // Cartoon avatars
    'bottts',           // Robot avatars
    'identicon',        // Geometric patterns
    'initials',         // Letter initials
    'lorelei',          // Abstract faces
    'micah',            // Simple illustrated avatars
    'notionists',       // Notion-style avatars
    'open-peeps',       // Illustrated people
    'personas',         // Minimal faces
    'pixel-art',        // Pixel art characters
];

export const avatarApi = {
    // Generate a random avatar URL
    getRandom: (seed, style = 'bottts', size = 128) => {
        const validStyle = DICEBEAR_STYLES.includes(style) ? style : 'bottts';
        return `https://api.dicebear.com/7.x/${validStyle}/svg?seed=${encodeURIComponent(seed)}&size=${size}`;
    },

    // Generate avatar from username
    fromUsername: (username, style = 'bottts') => {
        return `https://api.dicebear.com/7.x/${style}/svg?seed=${encodeURIComponent(username)}`;
    },

    // Generate initials avatar
    initials: (name, backgroundColor = '8b5cf6') => {
        return `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}&backgroundColor=${backgroundColor}`;
    },

    // Get avatar with specific style
    withStyle: (seed, style) => {
        return `https://api.dicebear.com/7.x/${style}/svg?seed=${encodeURIComponent(seed)}`;
    },

    // Available styles
    styles: DICEBEAR_STYLES
};

// Discord Webhook integration
export const discordWebhook = {
    send: async (webhookUrl, message) => {
        if (!webhookUrl) {
            console.warn('Discord webhook URL not configured');
            return false;
        }

        try {
            await axios.post(webhookUrl, {
                content: message.content,
                username: message.username || 'Real-Wrld Forum',
                avatar_url: message.avatar_url,
                embeds: message.embeds
            });
            return true;
        } catch (error) {
            console.error('Discord webhook error:', error);
            return false;
        }
    },

    // Send a new post notification
    newPost: async (webhookUrl, post, author) => {
        return discordWebhook.send(webhookUrl, {
            username: 'Real-Wrld Forum',
            embeds: [{
                title: `📝 New Post: ${post.title}`,
                description: post.content?.substring(0, 200) + (post.content?.length > 200 ? '...' : ''),
                color: 0x8B5CF6,
                author: {
                    name: author.username,
                    icon_url: author.avatar || avatarApi.fromUsername(author.username)
                },
                thumbnail: post.image ? { url: post.image } : undefined,
                fields: [
                    { name: 'Category', value: post.category || 'General', inline: true }
                ],
                footer: { text: 'Real-Wrld Community Forum' },
                timestamp: new Date().toISOString()
            }]
        });
    },

    // Send application notification
    newApplication: async (webhookUrl, application) => {
        return discordWebhook.send(webhookUrl, {
            username: 'Real-Wrld Applications',
            embeds: [{
                title: '📋 New Application Received',
                color: 0xF59E0B,
                fields: [
                    { name: 'Character Name', value: application.characterName || 'N/A', inline: true },
                    { name: 'Age', value: application.age?.toString() || 'N/A', inline: true },
                    { name: 'Discord', value: application.discordId || 'N/A', inline: true }
                ],
                footer: { text: 'Real-Wrld Applications' },
                timestamp: new Date().toISOString()
            }]
        });
    }
};

// Useful free APIs for gaming communities
export const externalApis = {
    // Steam profile lookup (requires Steam API key)
    steamProfile: async (steamId, apiKey) => {
        if (!apiKey) return null;
        try {
            const response = await axios.get(
                `https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?key=${apiKey}&steamids=${steamId}`
            );
            return response.data.response.players[0];
        } catch (error) {
            console.error('Steam API error:', error);
            return null;
        }
    },

    // Random quote for loading screens
    randomQuote: async () => {
        try {
            const response = await axios.get('https://api.quotable.io/random');
            return response.data;
        } catch {
            return { content: "Welcome to Real-Wrld", author: "The Community" };
        }
    },

    // Cat fact (fun API for forums)
    catFact: async () => {
        try {
            const response = await axios.get('https://catfact.ninja/fact');
            return response.data.fact;
        } catch {
            return null;
        }
    },

    // Random joke
    randomJoke: async () => {
        try {
            const response = await axios.get('https://official-joke-api.appspot.com/random_joke');
            return response.data;
        } catch {
            return null;
        }
    }
};

// IP geolocation for user flags (free tier available)
export const geoApi = {
    getCountry: async (ip) => {
        try {
            const response = await axios.get(`https://ipapi.co/${ip}/json/`);
            return {
                country: response.data.country_name,
                countryCode: response.data.country_code,
                city: response.data.city,
                region: response.data.region
            };
        } catch {
            return null;
        }
    },

    // Get country flag emoji
    getFlag: (countryCode) => {
        if (!countryCode) return '🌍';
        const codePoints = countryCode
            .toUpperCase()
            .split('')
            .map(char => 127397 + char.charCodeAt(0));
        return String.fromCodePoint(...codePoints);
    }
};

export default {
    avatarApi,
    discordWebhook,
    externalApis,
    geoApi
};
