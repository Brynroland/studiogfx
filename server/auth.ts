import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { Express, Request, Response, NextFunction } from 'express';

export type Permission = 'playout' | 'editRundown' | 'dataHub' | 'output' | 'designer' | 'manageTemplates';
export type Role = 'admin' | 'producer' | 'operator' | 'viewer';

interface StoredUser {
  username: string;
  displayName: string;
  role: Role;
  permissions: Permission[];
  salt: string;
  hash: string;
  isMaster?: boolean;
  mustChangePassword?: boolean;
  createdAt: number;
}

const ALL_PERMISSIONS: Permission[] = ['playout', 'editRundown', 'dataHub', 'output', 'designer', 'manageTemplates'];
const ROLES: Role[] = ['admin', 'producer', 'operator', 'viewer'];

// Default master administrator, applied on the first launch. Override with GFX_ADMIN_USER / GFX_ADMIN_PASS.
const DEFAULT_ADMIN_USER = process.env.GFX_ADMIN_USER || 'admin';
const DEFAULT_ADMIN_PASS = process.env.GFX_ADMIN_PASS || 'StudioGFX@2026';

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

const hashPassword = (password: string, salt: string) =>
  crypto.scryptSync(password, salt, 64).toString('hex');

const publicUser = (u: StoredUser) => ({
  username: u.username,
  displayName: u.displayName,
  role: u.role,
  permissions: u.role === 'admin' ? ALL_PERMISSIONS : u.permissions,
  isMaster: !!u.isMaster,
  mustChangePassword: !!u.mustChangePassword,
});

export function registerAuthRoutes(app: Express, dataDir: string) {
  const file = path.join(dataDir, 'users.json');
  let users: StoredUser[] = [];
  let firstRun = false;
  const sessions = new Map<string, { username: string; expires: number }>();
  const attempts = new Map<string, { count: number; until: number }>();

  const save = () => {
    try {
      fs.writeFileSync(file, JSON.stringify({ users }, null, 2), 'utf-8');
    } catch (error) {
      console.error('[Auth] Could not save users.json', error);
    }
  };

  const makeUser = (
    username: string,
    password: string,
    role: Role,
    displayName: string,
    permissions: Permission[] = [],
    extra: Partial<StoredUser> = {}
  ): StoredUser => {
    const salt = crypto.randomBytes(16).toString('hex');
    return {
      username,
      displayName,
      role,
      permissions,
      salt,
      hash: hashPassword(password, salt),
      createdAt: Date.now(),
      ...extra,
    };
  };

  try {
    if (fs.existsSync(file)) users = JSON.parse(fs.readFileSync(file, 'utf-8')).users || [];
  } catch {
    users = [];
  }
  if (!users.some((u) => u.isMaster)) {
    firstRun = users.length === 0;
    users.unshift(
      makeUser(DEFAULT_ADMIN_USER, DEFAULT_ADMIN_PASS, 'admin', 'Master Administrator', ALL_PERMISSIONS, {
        isMaster: true,
        mustChangePassword: true,
      })
    );
    save();
  }

  const findUser = (username: string) =>
    users.find((u) => u.username.toLowerCase() === String(username || '').trim().toLowerCase());

  const verify = (u: StoredUser, password: string) => {
    const a = Buffer.from(hashPassword(String(password || ''), u.salt), 'hex');
    const b = Buffer.from(u.hash, 'hex');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  };

  const tokenOf = (req: Request) => {
    const header = String(req.headers.authorization || '');
    return header.startsWith('Bearer ') ? header.slice(7) : '';
  };

  const currentUser = (req: Request): StoredUser | null => {
    const token = tokenOf(req);
    const session = token ? sessions.get(token) : undefined;
    if (!session) return null;
    if (session.expires < Date.now()) {
      sessions.delete(token);
      return null;
    }
    return findUser(session.username) || null;
  };

  const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
    const user = currentUser(req);
    if (!user) return res.status(401).json({ error: 'Not signed in.' });
    if (user.role !== 'admin') return res.status(403).json({ error: 'Administrator access required.' });
    next();
  };

  app.get('/api/auth/status', (_req, res) => {
    res.json({ firstRun, defaultAdminUsername: DEFAULT_ADMIN_USER });
  });

  app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body || {};
    const key = `${req.ip}|${String(username || '').toLowerCase()}`;
    const entry = attempts.get(key);
    if (entry && entry.until > Date.now()) {
      return res.status(429).json({ error: 'Too many attempts. Try again in a minute.' });
    }
    const user = findUser(username);
    if (!user || !verify(user, password)) {
      const count = (entry?.count || 0) + 1;
      attempts.set(key, { count, until: count >= 5 ? Date.now() + 60_000 : 0 });
      return res.status(401).json({ error: 'Invalid username or password.' });
    }
    attempts.delete(key);
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, { username: user.username, expires: Date.now() + SESSION_TTL_MS });
    firstRun = false;
    res.json({ token, user: publicUser(user) });
  });

  app.post('/api/auth/logout', (req, res) => {
    sessions.delete(tokenOf(req));
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req, res) => {
    const user = currentUser(req);
    if (!user) return res.status(401).json({ error: 'Not signed in.' });
    res.json({ user: publicUser(user) });
  });

  app.post('/api/auth/change-password', (req, res) => {
    const user = currentUser(req);
    if (!user) return res.status(401).json({ error: 'Not signed in.' });
    const { currentPassword, newPassword } = req.body || {};
    if (!verify(user, currentPassword)) return res.status(400).json({ error: 'Current password is incorrect.' });
    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }
    user.salt = crypto.randomBytes(16).toString('hex');
    user.hash = hashPassword(newPassword, user.salt);
    user.mustChangePassword = false;
    save();
    res.json({ user: publicUser(user) });
  });

  app.get('/api/auth/users', requireAdmin, (_req, res) => {
    res.json({ users: users.map(publicUser) });
  });

  const cleanPermissions = (value: any): Permission[] =>
    Array.isArray(value) ? ALL_PERMISSIONS.filter((p) => value.includes(p)) : [];

  app.post('/api/auth/users', requireAdmin, (req, res) => {
    const { username, password, displayName, role, permissions } = req.body || {};
    const name = String(username || '').trim();
    if (!/^[A-Za-z0-9_.-]{3,32}$/.test(name)) {
      return res.status(400).json({ error: 'Username must be 3-32 letters, numbers, . _ or -.' });
    }
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }
    if (findUser(name)) return res.status(409).json({ error: 'That username already exists.' });
    const newRole: Role = ROLES.includes(role) ? role : 'operator';
    const user = makeUser(name, password, newRole, String(displayName || name), cleanPermissions(permissions));
    users.push(user);
    save();
    res.json({ user: publicUser(user) });
  });

  app.patch('/api/auth/users/:username', requireAdmin, (req, res) => {
    const user = findUser(req.params.username);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    const { password, displayName, role, permissions } = req.body || {};
    if (typeof displayName === 'string' && displayName.trim()) user.displayName = displayName.trim();
    if (!user.isMaster) {
      if (ROLES.includes(role)) user.role = role;
      if (permissions !== undefined) user.permissions = cleanPermissions(permissions);
    }
    if (typeof password === 'string' && password) {
      if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
      user.salt = crypto.randomBytes(16).toString('hex');
      user.hash = hashPassword(password, user.salt);
      user.mustChangePassword = false;
    }
    save();
    res.json({ user: publicUser(user) });
  });

  app.delete('/api/auth/users/:username', requireAdmin, (req, res) => {
    const user = findUser(req.params.username);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    if (user.isMaster) return res.status(400).json({ error: 'The master administrator cannot be deleted.' });
    users = users.filter((u) => u !== user);
    for (const [token, s] of sessions) if (s.username === user.username) sessions.delete(token);
    save();
    res.json({ ok: true });
  });
}
