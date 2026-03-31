import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { eq, desc, and, like, or } from "drizzle-orm";
import {
  users, content, episodes, watchHistory, myList,
  type User, type InsertUser,
  type Content, type InsertContent,
  type Episode, type InsertEpisode,
  type WatchHistory, type InsertWatchHistory,
  type MyList, type InsertMyList,
} from "@shared/schema";

const sqlite = new Database("streamvault.db");
export const db = drizzle(sqlite);

// Run migrations / create tables
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    avatar_url TEXT
  );

  CREATE TABLE IF NOT EXISTS content (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    type TEXT NOT NULL,
    genre TEXT NOT NULL,
    year INTEGER NOT NULL,
    rating REAL NOT NULL DEFAULT 0,
    maturity_rating TEXT NOT NULL DEFAULT 'PG',
    thumbnail_url TEXT NOT NULL,
    backdrop_url TEXT,
    video_url TEXT,
    duration INTEGER,
    featured INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS episodes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    show_id INTEGER NOT NULL REFERENCES content(id),
    season INTEGER NOT NULL,
    episode INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    video_url TEXT NOT NULL,
    duration INTEGER,
    thumbnail_url TEXT
  );

  CREATE TABLE IF NOT EXISTS watch_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    content_id INTEGER NOT NULL REFERENCES content(id),
    episode_id INTEGER,
    progress INTEGER NOT NULL DEFAULT 0,
    completed INTEGER NOT NULL DEFAULT 0,
    watched_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS my_list (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    content_id INTEGER NOT NULL REFERENCES content(id),
    added_at TEXT NOT NULL
  );
`);

export interface IStorage {
  // Auth
  getUserById(id: number): User | undefined;
  getUserByEmail(email: string): User | undefined;
  getUserByUsername(username: string): User | undefined;
  createUser(data: InsertUser): User;

  // Content
  getAllContent(): Content[];
  getContentById(id: number): Content | undefined;
  getFeaturedContent(): Content[];
  getContentByType(type: "movie" | "show"): Content[];
  getContentByGenre(genre: string): Content[];
  searchContent(query: string): Content[];
  createContent(data: InsertContent): Content;
  updateContent(id: number, data: Partial<InsertContent>): Content | undefined;
  deleteContent(id: number): void;

  // Episodes
  getEpisodesByShow(showId: number): Episode[];
  getEpisodeById(id: number): Episode | undefined;
  createEpisode(data: InsertEpisode): Episode;
  deleteEpisode(id: number): void;

  // Watch History
  getWatchHistory(userId: number): (WatchHistory & { content: Content })[];
  getWatchProgress(userId: number, contentId: number, episodeId?: number): WatchHistory | undefined;
  upsertWatchHistory(data: InsertWatchHistory): WatchHistory;

  // My List
  getMyList(userId: number): (MyList & { content: Content })[];
  addToMyList(userId: number, contentId: number): MyList;
  removeFromMyList(userId: number, contentId: number): void;
  isInMyList(userId: number, contentId: number): boolean;
}

export class SQLiteStorage implements IStorage {
  getUserById(id: number): User | undefined {
    return db.select().from(users).where(eq(users.id, id)).get();
  }

  getUserByEmail(email: string): User | undefined {
    return db.select().from(users).where(eq(users.email, email)).get();
  }

  getUserByUsername(username: string): User | undefined {
    return db.select().from(users).where(eq(users.username, username)).get();
  }

  createUser(data: InsertUser): User {
    return db.insert(users).values(data).returning().get();
  }

  getAllContent(): Content[] {
    return db.select().from(content).orderBy(desc(content.id)).all();
  }

  getContentById(id: number): Content | undefined {
    return db.select().from(content).where(eq(content.id, id)).get();
  }

  getFeaturedContent(): Content[] {
    return db.select().from(content).where(eq(content.featured, true)).all();
  }

  getContentByType(type: "movie" | "show"): Content[] {
    return db.select().from(content).where(eq(content.type, type)).orderBy(desc(content.id)).all();
  }

  getContentByGenre(genre: string): Content[] {
    return db.select().from(content).where(like(content.genre, `%${genre}%`)).all();
  }

  searchContent(query: string): Content[] {
    return db.select().from(content).where(
      or(
        like(content.title, `%${query}%`),
        like(content.genre, `%${query}%`)
      )
    ).all();
  }

  createContent(data: InsertContent): Content {
    return db.insert(content).values(data).returning().get();
  }

  updateContent(id: number, data: Partial<InsertContent>): Content | undefined {
    return db.update(content).set(data).where(eq(content.id, id)).returning().get();
  }

  deleteContent(id: number): void {
    db.delete(content).where(eq(content.id, id)).run();
  }

  getEpisodesByShow(showId: number): Episode[] {
    return db.select().from(episodes)
      .where(eq(episodes.showId, showId))
      .orderBy(episodes.season, episodes.episode)
      .all();
  }

  getEpisodeById(id: number): Episode | undefined {
    return db.select().from(episodes).where(eq(episodes.id, id)).get();
  }

  createEpisode(data: InsertEpisode): Episode {
    return db.insert(episodes).values(data).returning().get();
  }

  deleteEpisode(id: number): void {
    db.delete(episodes).where(eq(episodes.id, id)).run();
  }

  getWatchHistory(userId: number): (WatchHistory & { content: Content })[] {
    const rows = db.select().from(watchHistory)
      .where(eq(watchHistory.userId, userId))
      .orderBy(desc(watchHistory.watchedAt))
      .all();

    return rows.map(row => {
      const c = db.select().from(content).where(eq(content.id, row.contentId)).get()!;
      return { ...row, content: c };
    });
  }

  getWatchProgress(userId: number, contentId: number, episodeId?: number): WatchHistory | undefined {
    if (episodeId) {
      return db.select().from(watchHistory)
        .where(and(
          eq(watchHistory.userId, userId),
          eq(watchHistory.contentId, contentId),
          eq(watchHistory.episodeId, episodeId)
        )).get();
    }
    return db.select().from(watchHistory)
      .where(and(
        eq(watchHistory.userId, userId),
        eq(watchHistory.contentId, contentId)
      )).get();
  }

  upsertWatchHistory(data: InsertWatchHistory): WatchHistory {
    const existing = this.getWatchProgress(data.userId, data.contentId, data.episodeId ?? undefined);
    if (existing) {
      return db.update(watchHistory)
        .set({ progress: data.progress, completed: data.completed, watchedAt: data.watchedAt })
        .where(eq(watchHistory.id, existing.id))
        .returning().get()!;
    }
    return db.insert(watchHistory).values(data).returning().get();
  }

  getMyList(userId: number): (MyList & { content: Content })[] {
    const rows = db.select().from(myList)
      .where(eq(myList.userId, userId))
      .orderBy(desc(myList.addedAt))
      .all();

    return rows.map(row => {
      const c = db.select().from(content).where(eq(content.id, row.contentId)).get()!;
      return { ...row, content: c };
    });
  }

  addToMyList(userId: number, contentId: number): MyList {
    return db.insert(myList).values({
      userId,
      contentId,
      addedAt: new Date().toISOString(),
    }).returning().get();
  }

  removeFromMyList(userId: number, contentId: number): void {
    db.delete(myList).where(
      and(eq(myList.userId, userId), eq(myList.contentId, contentId))
    ).run();
  }

  isInMyList(userId: number, contentId: number): boolean {
    const row = db.select().from(myList)
      .where(and(eq(myList.userId, userId), eq(myList.contentId, contentId)))
      .get();
    return !!row;
  }
}

export const storage = new SQLiteStorage();
