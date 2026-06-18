import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function signAccess(payload: object): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  } as jwt.SignOptions);
}

function signRefresh(payload: object): string {
  const secret = env.REFRESH_JWT_SECRET ?? env.JWT_SECRET;
  return jwt.sign(payload, secret, {
    expiresIn: env.REFRESH_JWT_EXPIRES_IN,
  } as jwt.SignOptions);
}

function setRefreshCookie(res: Response, token: string): void {
  res.cookie('refresh_token', token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: '/api/auth',
  });
}

// ─── Controllers ─────────────────────────────────────────────────────────────

export async function login(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body as { email?: string; password?: string };

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }

  const user = await User.findOne({ email: email.toLowerCase(), isActive: true });
  if (!user) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }

  const payload = { userId: user._id.toString(), email: user.email, role: user.role };
  const token = signAccess(payload);
  const refreshToken = signRefresh(payload);

  setRefreshCookie(res, refreshToken);
  res.json({ token, role: user.role, email: user.email });
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const refreshToken = req.cookies?.['refresh_token'] as string | undefined;
  if (!refreshToken) {
    res.status(401).json({ error: 'No refresh token' });
    return;
  }

  try {
    const secret = env.REFRESH_JWT_SECRET ?? env.JWT_SECRET;
    const payload = jwt.verify(refreshToken, secret) as { userId: string; email: string; role: string };
    const token = signAccess({ userId: payload.userId, email: payload.email, role: payload.role });
    res.json({ token });
  } catch {
    res.status(401).json({ error: 'Invalid or expired refresh token' });
  }
}

export async function logout(_req: Request, res: Response): Promise<void> {
  res.clearCookie('refresh_token', { path: '/api/auth' });
  res.json({ success: true });
}

export async function register(req: Request, res: Response): Promise<void> {
  const { email, password, role } = req.body as { email?: string; password?: string; role?: string };

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters' });
    return;
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    res.status(409).json({ error: 'Email already registered' });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    email: email.toLowerCase(),
    passwordHash,
    role: role === 'admin' ? 'admin' : 'viewer',
  });

  res.status(201).json({ _id: user._id, email: user.email, role: user.role });
}

export async function listUsers(_req: Request, res: Response): Promise<void> {
  const users = await User.find({}, { passwordHash: 0, apiKeys: 0 }).sort({ createdAt: -1 });
  res.json(users);
}

export async function updateApiKeys(req: Request, res: Response): Promise<void> {
  const userId = (req as Request & { admin?: { userId?: string } }).admin?.userId;
  if (!userId) { res.status(401).json({ error: 'Unauthorized' }); return; }

  const { openai, groq, elevenlabs } = req.body as Record<string, string | undefined>;
  const apiKeys: Record<string, string | undefined> = {};
  if (openai !== undefined) apiKeys['openai'] = openai || undefined;
  if (groq !== undefined) apiKeys['groq'] = groq || undefined;
  if (elevenlabs !== undefined) apiKeys['elevenlabs'] = elevenlabs || undefined;

  await User.findByIdAndUpdate(userId, { $set: { apiKeys } });
  res.json({ success: true });
}
