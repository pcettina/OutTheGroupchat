import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { captureException } from '@/lib/sentry';
import { authRateLimiter, checkRateLimit, getRateLimitHeaders } from '@/lib/rate-limit';

const BetaSignupSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).optional(),
});

// API Key validation (read per-request to support test stubbing)
function validateApiKey(request: Request): boolean {
  const apiKey = request.headers.get('x-api-key');
  return apiKey === process.env.N8N_API_KEY;
}

/** Best-effort client IP from proxy headers (Vercel sets x-forwarded-for). */
function getClientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) {
    const first = fwd.split(',')[0];
    if (first && first.trim()) return first.trim();
  }
  const real = req.headers.get('x-real-ip');
  return real && real.trim() ? real.trim() : 'unknown';
}

export async function POST(req: Request) {
  try {
    // Validate API key
    if (!validateApiKey(req)) {
      return NextResponse.json(
        { error: 'Unauthorized - Invalid API key' },
        { status: 401 }
      );
    }

    // This route is session-less and creates User rows, so an unthrottled caller
    // could flood the database with accounts. Throttle by client IP with the
    // strict auth limiter (same shared limiter + IP keying used by the sibling
    // /api/beta/initialize-password route) BEFORE parsing or touching the DB.
    const ip = getClientIp(req);
    const rl = await checkRateLimit(authRateLimiter, `beta-signup-ip:${ip}`);
    if (!rl.success) {
      logger.warn({ ip, context: 'BETA_SIGNUP' }, 'Rate limit exceeded');
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429, headers: getRateLimitHeaders(rl) }
      );
    }

    const body = await req.json();
    const parseResult = BetaSignupSchema.safeParse(body);
    if (!parseResult.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: parseResult.error.issues },
        { status: 400 }
      );
    }
    const { email, name } = parseResult.data;

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existingUser) {
      // User exists - update beta signup date if not set
      if (!existingUser.betaSignupDate) {
        const updatedUser = await prisma.user.update({
          where: { id: existingUser.id },
          data: {
            betaSignupDate: new Date(),
            name: name || existingUser.name,
          },
        });

        logger.info({ userId: updatedUser.id, email }, 'Updated existing user with beta signup date');
        
        return NextResponse.json({
          success: true,
          user: {
            id: updatedUser.id,
            email: updatedUser.email,
            name: updatedUser.name,
            betaSignupDate: updatedUser.betaSignupDate,
            passwordInitialized: !!updatedUser.password,
          },
        });
      }

      // User already has beta signup
      return NextResponse.json({
        success: true,
        user: {
          id: existingUser.id,
          email: existingUser.email,
          name: existingUser.name,
          betaSignupDate: existingUser.betaSignupDate,
          passwordInitialized: !!existingUser.password,
        },
      });
    }

    // Create new user without password
    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        name: name || null,
        password: null, // No password yet
        betaSignupDate: new Date(),
        passwordInitialized: false,
        newsletterSubscribed: false, // Default to false, use newsletter endpoint separately
      },
    });

    logger.info({ userId: user.id, email }, 'Created new beta signup user');

    return NextResponse.json(
      {
        success: true,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          betaSignupDate: user.betaSignupDate,
          passwordInitialized: false,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    captureException(error, { route: 'api/beta/signup', method: 'POST' });
    logger.error({ err: error, context: 'BETA_SIGNUP' }, 'Error during beta signup');
    
    if (error instanceof Error) {
      if (error.message.includes('Unique constraint')) {
        return NextResponse.json(
          { error: 'Email already exists' },
          { status: 400 }
        );
      }
    }
    
    return NextResponse.json(
      { error: 'Unable to process signup. Please try again.' },
      { status: 500 }
    );
  }
}

