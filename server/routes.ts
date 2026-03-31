import type { Express, Request, Response } from "express";
import type { Server } from "http";
import bcrypt from "bcrypt";
import { storage } from "./storage";
import { insertUserSchema, insertContentSchema, insertEpisodeSchema } from "@shared/schema";
import { z } from "zod";

// Simple session user type
declare module "express-session" {
  interface SessionData {
    userId?: number;
  }
}

// Middleware: require auth
function requireAuth(req: Request, res: Response, next: Function) {
  if (!req.session.userId) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  next();
}

// Middleware: require admin
function requireAdmin(req: Request, res: Response, next: Function) {
  if (!req.session.userId) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  const user = storage.getUserById(req.session.userId);
  if (!user || user.role !== "admin") {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
}

export function registerRoutes(httpServer: Server, app: Express) {
  // ─── Auth ──────────────────────────────────────────────────────────────────
  app.post("/api/auth/register", async (req, res) => {
    try {
      const data = insertUserSchema.parse(req.body);

      if (storage.getUserByEmail(data.email)) {
        return res.status(409).json({ error: "Email already in use" });
      }
      if (storage.getUserByUsername(data.username)) {
        return res.status(409).json({ error: "Username already taken" });
      }

      const hashed = await bcrypt.hash(data.password, 10);
      const user = storage.createUser({ ...data, password: hashed });
      req.session.userId = user.id;

      const { password: _, ...safe } = user;
      res.json({ user: safe });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = z.object({
        email: z.string().email(),
        password: z.string(),
      }).parse(req.body);

      const user = storage.getUserByEmail(email);
      if (!user) return res.status(401).json({ error: "Invalid credentials" });

      const valid = await bcrypt.compare(password, user.password);
      if (!valid) return res.status(401).json({ error: "Invalid credentials" });

      req.session.userId = user.id;
      const { password: _, ...safe } = user;
      res.json({ user: safe });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy(() => {
      res.json({ ok: true });
    });
  });

  app.get("/api/auth/me", (req, res) => {
    if (!req.session.userId) return res.json({ user: null });
    const user = storage.getUserById(req.session.userId);
    if (!user) return res.json({ user: null });
    const { password: _, ...safe } = user;
    res.json({ user: safe });
  });

  // ─── Content ───────────────────────────────────────────────────────────────
  app.get("/api/content", (req, res) => {
    const { type, genre, search, featured } = req.query as Record<string, string>;

    if (search) return res.json(storage.searchContent(search));
    if (featured === "true") return res.json(storage.getFeaturedContent());
    if (type === "movie" || type === "show") return res.json(storage.getContentByType(type));
    if (genre) return res.json(storage.getContentByGenre(genre));
    res.json(storage.getAllContent());
  });

  app.get("/api/content/:id", (req, res) => {
    const item = storage.getContentById(Number(req.params.id));
    if (!item) return res.status(404).json({ error: "Not found" });
    res.json(item);
  });

  app.post("/api/content", requireAdmin, (req, res) => {
    try {
      const data = insertContentSchema.parse(req.body);
      const item = storage.createContent(data);
      res.json(item);
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.patch("/api/content/:id", requireAdmin, (req, res) => {
    const item = storage.updateContent(Number(req.params.id), req.body);
    if (!item) return res.status(404).json({ error: "Not found" });
    res.json(item);
  });

  app.delete("/api/content/:id", requireAdmin, (req, res) => {
    storage.deleteContent(Number(req.params.id));
    res.json({ ok: true });
  });

  // ─── Episodes ──────────────────────────────────────────────────────────────
  app.get("/api/content/:id/episodes", (req, res) => {
    const eps = storage.getEpisodesByShow(Number(req.params.id));
    res.json(eps);
  });

  app.post("/api/content/:id/episodes", requireAdmin, (req, res) => {
    try {
      const data = insertEpisodeSchema.parse({ ...req.body, showId: Number(req.params.id) });
      const ep = storage.createEpisode(data);
      res.json(ep);
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.delete("/api/episodes/:id", requireAdmin, (req, res) => {
    storage.deleteEpisode(Number(req.params.id));
    res.json({ ok: true });
  });

  // ─── Watch History ─────────────────────────────────────────────────────────
  app.get("/api/history", requireAuth, (req, res) => {
    const history = storage.getWatchHistory(req.session.userId!);
    res.json(history);
  });

  app.post("/api/history", requireAuth, (req, res) => {
    const { contentId, episodeId, progress, completed } = req.body;
    const entry = storage.upsertWatchHistory({
      userId: req.session.userId!,
      contentId,
      episodeId: episodeId ?? null,
      progress: progress ?? 0,
      completed: completed ?? false,
      watchedAt: new Date().toISOString(),
    });
    res.json(entry);
  });

  app.get("/api/history/:contentId", requireAuth, (req, res) => {
    const progress = storage.getWatchProgress(
      req.session.userId!,
      Number(req.params.contentId)
    );
    res.json(progress ?? null);
  });

  // ─── My List ───────────────────────────────────────────────────────────────
  app.get("/api/mylist", requireAuth, (req, res) => {
    const list = storage.getMyList(req.session.userId!);
    res.json(list);
  });

  app.post("/api/mylist", requireAuth, (req, res) => {
    const { contentId } = req.body;
    if (!contentId) return res.status(400).json({ error: "contentId required" });

    if (storage.isInMyList(req.session.userId!, contentId)) {
      return res.status(409).json({ error: "Already in list" });
    }
    const item = storage.addToMyList(req.session.userId!, contentId);
    res.json(item);
  });

  app.delete("/api/mylist/:contentId", requireAuth, (req, res) => {
    storage.removeFromMyList(req.session.userId!, Number(req.params.contentId));
    res.json({ ok: true });
  });

  app.get("/api/mylist/:contentId/check", requireAuth, (req, res) => {
    const inList = storage.isInMyList(req.session.userId!, Number(req.params.contentId));
    res.json({ inList });
  });

  // ─── Seed demo data ────────────────────────────────────────────────────────
  // Seed is open (no auth) — only seeds if DB is empty, safe for public use
  app.post("/api/seed", (req, res) => {
    // Create default admin user if no users exist
    const existingAdmin = storage.getUserByEmail("admin@streamvault.com");
    if (!existingAdmin) {
      const adminHash = bcrypt.hashSync("admin123", 10);
      storage.createUser({ username: "admin", email: "admin@streamvault.com", password: adminHash, role: "admin", avatarUrl: null });
    }

    const existing = storage.getAllContent();
    if (existing.length > 0) return res.json({ message: "Already seeded" });

    const demos: Parameters<typeof storage.createContent>[0][] = [
      {
        title: "Cosmos: A Spacetime Odyssey",
        description: "An exploration of our discovery of the laws of nature and coordinates in space and time.",
        type: "show",
        genre: "Documentary,Science",
        year: 2014,
        rating: 9.3,
        maturityRating: "PG",
        thumbnailUrl: "https://images.unsplash.com/photo-1446776877081-d282a0f896e2?w=400&q=80",
        backdropUrl: "https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?w=1200&q=80",
        videoUrl: null,
        duration: null,
        featured: true,
      },
      {
        title: "The Grand Heist",
        description: "A master thief assembles a ragtag crew for the most daring bank robbery in history.",
        type: "movie",
        genre: "Action,Thriller",
        year: 2023,
        rating: 7.8,
        maturityRating: "15",
        thumbnailUrl: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=400&q=80",
        backdropUrl: "https://images.unsplash.com/photo-1524985069026-dd778a71c7b4?w=1200&q=80",
        videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
        duration: 112,
        featured: true,
      },
      {
        title: "Midnight in Kyoto",
        description: "A foreign journalist falls for a local chef while uncovering a political conspiracy.",
        type: "movie",
        genre: "Romance,Drama",
        year: 2022,
        rating: 7.2,
        maturityRating: "12",
        thumbnailUrl: "https://images.unsplash.com/photo-1528360983277-13d401cdc186?w=400&q=80",
        backdropUrl: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=1200&q=80",
        videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
        duration: 98,
        featured: false,
      },
      {
        title: "Darknet",
        description: "A cybercrime unit investigates a shadowy hacking collective with ties to global governments.",
        type: "show",
        genre: "Thriller,Crime,Tech",
        year: 2023,
        rating: 8.5,
        maturityRating: "18",
        thumbnailUrl: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=400&q=80",
        backdropUrl: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=1200&q=80",
        videoUrl: null,
        duration: null,
        featured: true,
      },
      {
        title: "The Last Ascent",
        description: "A solo mountaineer attempts to summit K2 in winter with no Sherpa support.",
        type: "movie",
        genre: "Adventure,Drama",
        year: 2021,
        rating: 8.1,
        maturityRating: "PG",
        thumbnailUrl: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=400&q=80",
        backdropUrl: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&q=80",
        videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
        duration: 127,
        featured: false,
      },
      {
        title: "Silicon Dreams",
        description: "The untold story of three friends who built a startup during the dot-com boom.",
        type: "show",
        genre: "Drama,Tech",
        year: 2023,
        rating: 8.7,
        maturityRating: "15",
        thumbnailUrl: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=400&q=80",
        backdropUrl: "https://images.unsplash.com/photo-1504639725590-34d0984388bd?w=1200&q=80",
        videoUrl: null,
        duration: null,
        featured: false,
      },
      {
        title: "Ocean's Fury",
        description: "A devastating storm traps a crew of deep-sea researchers miles below the Pacific.",
        type: "movie",
        genre: "Action,Sci-Fi",
        year: 2023,
        rating: 6.9,
        maturityRating: "12",
        thumbnailUrl: "https://images.unsplash.com/photo-1505118380757-91f5f5632de0?w=400&q=80",
        backdropUrl: "https://images.unsplash.com/photo-1505142468610-359e7d316be0?w=1200&q=80",
        videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4",
        duration: 103,
        featured: false,
      },
      {
        title: "The Cartographer",
        description: "An 18th-century mapmaker discovers a secret that could reshape the known world.",
        type: "movie",
        genre: "Adventure,History",
        year: 2022,
        rating: 7.4,
        maturityRating: "PG",
        thumbnailUrl: "https://images.unsplash.com/photo-1524661135-423995f22d0b?w=400&q=80",
        backdropUrl: "https://images.unsplash.com/photo-1486325212027-8081e485255e?w=1200&q=80",
        videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
        duration: 138,
        featured: false,
      },
    ];

    for (const demo of demos) {
      storage.createContent(demo);
    }

    // Add sample episodes for Darknet (show id 4) and Silicon Dreams (show id 6)
    const allContent = storage.getAllContent();
    const darknet = allContent.find(c => c.title === "Darknet");
    const silicon = allContent.find(c => c.title === "Silicon Dreams");

    if (darknet) {
      storage.createEpisode({ showId: darknet.id, season: 1, episode: 1, title: "Zero Day", description: "The unit intercepts a suspicious encrypted packet that unravels a global scheme.", videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4", duration: 52, thumbnailUrl: null });
      storage.createEpisode({ showId: darknet.id, season: 1, episode: 2, title: "Phantom Node", description: "A mole inside the agency compromises their first lead.", videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4", duration: 49, thumbnailUrl: null });
      storage.createEpisode({ showId: darknet.id, season: 1, episode: 3, title: "The Hydra Protocol", description: "Every lead they shut down spawns two more.", videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4", duration: 54, thumbnailUrl: null });
    }

    if (silicon) {
      storage.createEpisode({ showId: silicon.id, season: 1, episode: 1, title: "Garage Days", description: "Three friends drop out of Stanford to chase a crazy idea.", videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4", duration: 46, thumbnailUrl: null });
      storage.createEpisode({ showId: silicon.id, season: 1, episode: 2, title: "Seed Round", description: "First investor meeting doesn't go as planned.", videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4", duration: 48, thumbnailUrl: null });
    }

    res.json({ message: "Seeded successfully", count: demos.length });
  });
}
