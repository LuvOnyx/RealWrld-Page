import passport from 'passport';
import { Strategy as DiscordStrategy } from 'passport-discord';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { Strategy as GitHubStrategy } from 'passport-github2';
import User from '../models/User.js';

// Discord Strategy - Only load if credentials exist
if (process.env.DISCORD_CLIENT_ID && process.env.DISCORD_CLIENT_SECRET) {
  passport.use(new DiscordStrategy({
    clientID: process.env.DISCORD_CLIENT_ID,
    clientSecret: process.env.DISCORD_CLIENT_SECRET,
    callbackURL: process.env.DISCORD_CALLBACK_URL,
    scope: ['identify', 'email']
  }, async (accessToken, refreshToken, profile, done) => {
    try {
      // Try to find existing user by provider and providerId
      let user = await User.findOne({ provider: 'discord', providerId: profile.id });
      
      if (!user) {
        // Check if email already exists (user might have local account)
        const existingUser = await User.findOne({ email: profile.email });
        
        if (existingUser) {
          // Link Discord to existing account
          existingUser.provider = 'discord';
          existingUser.providerId = profile.id;
          existingUser.avatar = existingUser.avatar || (profile.avatar ? `https://cdn.discordapp.com/avatars/${profile.id}/${profile.avatar}.png` : null);
          existingUser.full_name = existingUser.full_name || profile.global_name || profile.username;
          existingUser.last_login = new Date();
          await existingUser.save();
          return done(null, existingUser);
        }
        
        // Create new user
        user = await User.create({
          provider: 'discord',
          providerId: profile.id,
          email: profile.email,
          username: profile.username + '_' + profile.id.slice(-4), // Ensure unique username
          full_name: profile.global_name || profile.username,
          avatar: profile.avatar ? `https://cdn.discordapp.com/avatars/${profile.id}/${profile.avatar}.png` : null,
          last_login: new Date()
        });
      } else {
        // Update existing OAuth user
        user.last_login = new Date();
        user.avatar = profile.avatar ? `https://cdn.discordapp.com/avatars/${profile.id}/${profile.avatar}.png` : user.avatar;
        await user.save();
      }
      
      return done(null, user);
    } catch (error) {
      console.error('Discord OAuth error:', error);
      return done(error, null);
    }
  }));
} else {
  console.log('⚠️  Discord OAuth not configured - skipping Discord strategy');
}

// Google Strategy - Only load if credentials exist
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL
  }, async (accessToken, refreshToken, profile, done) => {
    try {
      let user = await User.findOne({ provider: 'google', providerId: profile.id });
      
      if (!user) {
        const existingUser = await User.findOne({ email: profile.emails[0].value });
        
        if (existingUser) {
          existingUser.provider = 'google';
          existingUser.providerId = profile.id;
          existingUser.avatar = existingUser.avatar || profile.photos[0]?.value;
          existingUser.full_name = existingUser.full_name || profile.displayName;
          existingUser.last_login = new Date();
          await existingUser.save();
          return done(null, existingUser);
        }
        
        user = await User.create({
          provider: 'google',
          providerId: profile.id,
          email: profile.emails[0].value,
          username: profile.displayName.replace(/\s+/g, '_').toLowerCase() + '_' + profile.id.slice(-4),
          full_name: profile.displayName,
          avatar: profile.photos[0]?.value,
          last_login: new Date()
        });
      } else {
        user.last_login = new Date();
        user.avatar = profile.photos[0]?.value || user.avatar;
        await user.save();
      }
      
      return done(null, user);
    } catch (error) {
      console.error('Google OAuth error:', error);
      return done(error, null);
    }
  }));
} else {
  console.log('⚠️  Google OAuth not configured - skipping Google strategy');
}

// GitHub Strategy - Only load if credentials exist
if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
  passport.use(new GitHubStrategy({
    clientID: process.env.GITHUB_CLIENT_ID,
    clientSecret: process.env.GITHUB_CLIENT_SECRET,
    callbackURL: process.env.GITHUB_CALLBACK_URL,
    scope: ['user:email']
  }, async (accessToken, refreshToken, profile, done) => {
    try {
      let user = await User.findOne({ provider: 'github', providerId: profile.id });
      
      if (!user) {
        const email = profile.emails?.[0]?.value;
        if (!email) {
          return done(new Error('No email provided by GitHub'), null);
        }
        
        const existingUser = await User.findOne({ email });
        
        if (existingUser) {
          existingUser.provider = 'github';
          existingUser.providerId = profile.id;
          existingUser.avatar = existingUser.avatar || profile.photos[0]?.value;
          existingUser.full_name = existingUser.full_name || profile.displayName || profile.username;
          existingUser.last_login = new Date();
          await existingUser.save();
          return done(null, existingUser);
        }
        
        user = await User.create({
          provider: 'github',
          providerId: profile.id,
          email: email,
          username: profile.username + '_' + profile.id.slice(-4),
          full_name: profile.displayName || profile.username,
          avatar: profile.photos[0]?.value,
          last_login: new Date()
        });
      } else {
        user.last_login = new Date();
        user.avatar = profile.photos[0]?.value || user.avatar;
        await user.save();
      }
      
      return done(null, user);
    } catch (error) {
      console.error('GitHub OAuth error:', error);
      return done(error, null);
    }
  }));
} else {
  console.log('⚠️  GitHub OAuth not configured - skipping GitHub strategy');
}

passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

export default passport;
