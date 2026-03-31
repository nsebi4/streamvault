import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ─── Users ────────────────────────────────────────────────────────────────────
export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("user"), // "user" | "admin"
  avatarUrl: text("avatar_url"),
});

export const insertUserSchema = createInsertSchema(users).omit({ id: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// ─── Content (movies + shows) ─────────────────────────────────────────────────
export const content = sqliteTable("content", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  description: text("description").notNull(),
  type: text("type").notNull(), // "movie" | "show"
  genre: text("genre").notNull(), // comma-separated e.g. "Action,Drama"
  year: integer("year").notNull(),
  rating: real("rating").notNull().default(0), // 0–10
  maturityRating: text("maturity_rating").notNull().default("PG"),
  thumbnailUrl: text("thumbnail_url").notNull(),
  backdropUrl: text("backdrop_url"),
  videoUrl: text("video_url"), // S3 URL for movies (null for shows)
  duration: integer("duration"), // minutes (for movies)
  featured: integer("featured", { mode: "boolean" }).notNull().default(false),
});

export const insertContentSchema = createInsertSchema(content).omit({ id: true });
export type InsertContent = z.infer<typeof insertContentSchema>;
export type Content = typeof content.$inferSelect;

// ─── Episodes (for shows) ──────────────────────────────────────────────────────
export const episodes = sqliteTable("episodes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  showId: integer("show_id").notNull().references(() => content.id),
  season: integer("season").notNull(),
  episode: integer("episode").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  videoUrl: text("video_url").notNull(), // S3 URL
  duration: integer("duration"), // minutes
  thumbnailUrl: text("thumbnail_url"),
});

export const insertEpisodeSchema = createInsertSchema(episodes).omit({ id: true });
export type InsertEpisode = z.infer<typeof insertEpisodeSchema>;
export type Episode = typeof episodes.$inferSelect;

// ─── Watch History ─────────────────────────────────────────────────────────────
export const watchHistory = sqliteTable("watch_history", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().references(() => users.id),
  contentId: integer("content_id").notNull().references(() => content.id),
  episodeId: integer("episode_id"), // null for movies
  progress: integer("progress").notNull().default(0), // seconds watched
  completed: integer("completed", { mode: "boolean" }).notNull().default(false),
  watchedAt: text("watched_at").notNull(),
});

export const insertWatchHistorySchema = createInsertSchema(watchHistory).omit({ id: true });
export type InsertWatchHistory = z.infer<typeof insertWatchHistorySchema>;
export type WatchHistory = typeof watchHistory.$inferSelect;

// ─── My List (watchlist) ───────────────────────────────────────────────────────
export const myList = sqliteTable("my_list", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().references(() => users.id),
  contentId: integer("content_id").notNull().references(() => content.id),
  addedAt: text("added_at").notNull(),
});

export const insertMyListSchema = createInsertSchema(myList).omit({ id: true });
export type InsertMyList = z.infer<typeof insertMyListSchema>;
export type MyList = typeof myList.$inferSelect;
