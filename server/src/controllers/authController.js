import env from '../config/env.js';
import User, { USER_ROLES } from '../models/User.js';
import ProviderProfile from '../models/ProviderProfile.js';
import { signAuthToken } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';

/**
 * POST /api/auth/register
 * Public registration for Customer/Provider; Admin registration requires valid inviteCode.
 */
export async function register(req, res, next) {
  try {
    const { name, email, phone, password, role = 'Customer', area, inviteCode } = req.body;

    if (!name || !email || !phone || !password) {
      throw new AppError('Name, email, phone, and password are required.', 400);
    }
    if (String(password).length < 6) {
      throw new AppError('Password must be at least 6 characters long.', 400);
    }
    if (!USER_ROLES.includes(role)) {
      throw new AppError('Invalid role specified.', 400);
    }

    if (role === 'Admin') {
      if (!inviteCode || inviteCode !== env.adminInviteCode) {
        throw new AppError('Valid Admin invite code is required to register as Admin.', 403);
      }
    }

    const existing = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (existing) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const passwordHash = await User.hashPassword(password);
    const initialBalance = role === 'Customer' ? 10000 : 0;

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      passwordHash,
      role,
      area: area || 'Gulshan-e-Iqbal',
      walletBalance: initialBalance,
    });

    const token = signAuthToken(user);
    return res.status(201).json({
      token,
      user,
      providerProfile: null,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/auth/login
 */
export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      throw new AppError('Email and password are required.', 400);
    }

    const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select(
      '+passwordHash'
    );
    if (!user || !(await user.comparePassword(password))) {
      throw new AppError('Invalid email or password.', 401);
    }
    if (!user.isActive) {
      throw new AppError('This account has been deactivated.', 403);
    }

    let providerProfile = null;
    if (user.role === 'Provider') {
      providerProfile = await ProviderProfile.findOne({ user: user._id });
    }

    const token = signAuthToken(user);
    return res.json({
      token,
      user: user.toJSON(),
      providerProfile,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/auth/me
 */
export async function getMe(req, res, next) {
  try {
    let providerProfile = null;
    if (req.user.role === 'Provider') {
      providerProfile = await ProviderProfile.findOne({ user: req.user._id });
    }

    return res.json({
      user: req.user,
      providerProfile,
    });
  } catch (error) {
    return next(error);
  }
}
