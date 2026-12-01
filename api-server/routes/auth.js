const crypto = require("crypto");
const express = require("express");
const jwt = require("jsonwebtoken");
const prisma = require("../prismaClient");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
const API_BASE_URL = process.env.API_BASE_URL || "http://localhost:9000";

function setOAuthStateCookie(res) {
  const state = crypto.randomBytes(16).toString("hex");
  res.cookie("oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 10 * 60 * 1000,
  });
  return state;
}

function issueSession(res, user) {
  const token = jwt.sign(
    { userId: user.id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: "7d" },
  );
  res.cookie("token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  if (process.env.FRONTEND_URL) {
    // Send user straight to /dashboard after OAuth login succeeds
    const baseUrl = process.env.FRONTEND_URL.replace(/\/$/, "");
    return res.redirect(`${baseUrl}/dashboard`);
  }
  return res.json({ user: { id: user.id, email: user.email }, token });
}

// --- GitHub OAuth ---

router.get("/github", (req, res) => {
  const state = setOAuthStateCookie(res);
  const params = new URLSearchParams({
    client_id: process.env.GITHUB_CLIENT_ID || "",
    redirect_uri: `${API_BASE_URL}/auth/github/callback`,
    scope: "read:user user:email",
    state,
  });
  return res.redirect(`https://github.com/login/oauth/authorize?${params}`);
});

router.get("/github/callback", async (req, res) => {
  try {
    const { code, state } = req.query;
    const savedState = req.cookies?.oauth_state;
    res.clearCookie("oauth_state");

    if (!code || !state || state !== savedState) {
      return res.status(400).json({ error: "Invalid OAuth state or code" });
    }

    const tokenRes = await fetch(
      "https://github.com/login/oauth/access_token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          client_id: process.env.GITHUB_CLIENT_ID,
          client_secret: process.env.GITHUB_CLIENT_SECRET,
          code,
          redirect_uri: `${API_BASE_URL}/auth/github/callback`,
        }),
      },
    );

    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      return res
        .status(401)
        .json({ error: "Failed to get github access token" });
    }

    const emailsRes = await fetch("https://api.github.com/user/emails", {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "vercel-clone",
      },
    });

    const emails = await emailsRes.json();
    const primaryEmail =
      Array.isArray(emails) &&
      (emails.find((e) => e.primary && e.verified) ||
        emails.find((e) => e.verified));

    if (!primaryEmail?.email) {
      return res.status(400).json({ error: "No verified GitHub email found" });
    }

    const user = await prisma.user.upsert({
      where: { email: primaryEmail.email },
      update: { githubAccessToken: tokenData.access_token },
      create: {
        email: primaryEmail.email,
        githubAccessToken: tokenData.access_token,
      },
    });

    return issueSession(res, user);
  } catch (err) {
    console.error("GitHub OAuth error:", err);
    return res.status(500).json({ error: "GitHub authentication failed" });
  }
});

// --- Google OAuth ---
router.get("/google", (req, res) => {
  const state = setOAuthStateCookie(res);
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID || "",
    redirect_uri: `${API_BASE_URL}/auth/google/callback`,
    response_type: "code",
    scope: "openid email profile",
    state,
  });
  return res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
});

router.get("/google/callback", async (req, res) => {
  try {
    const { code, state } = req.query;
    const savedState = req.cookies?.oauth_state;
    res.clearCookie("oauth_state");

    if (!code || !state || state !== savedState) {
      return res.status(400).json({ error: "Invalid OAuth state or code" });
    }

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID || "",
        client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
        code: String(code),
        grant_type: "authorization_code",
        redirect_uri: `${API_BASE_URL}/auth/google/callback`,
      }),
    });

     const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      return res.status(401).json({ error: "Failed to get Google access token" });
    }

    const userInfoRes = await fetch(
      "https://openidconnect.googleapis.com/v1/userinfo",
      {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      }
    );
    const profile = await userInfoRes.json();

    if (!profile.email || !profile.email_verified) {
      return res.status(400).json({ error: "Google account email not verified" });
    }

    const user = await prisma.user.upsert({
      where: { email: profile.email },
      update: {},
      create: { email: profile.email },
    });

    return issueSession(res, user);
  } catch (err) {
    console.error("Google OAuth error:", err);
    return res.status(500).json({ error: "Google authentication failed" });
  }
});

// --- Session ---
router.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.userId },
    select: {
      id: true,
      email: true,
      githubAccessToken: true,
      createdAt: true,
    },
  });

  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  return res.json({
    id: user.id,
    email: user.email,
    hasGithubConnected: Boolean(user.githubAccessToken),
    createdAt: user.createdAt,
  });
});

router.post("/logout", (req, res) => {
  res.clearCookie("token");
  return res.json({ ok: true });
});

module.exports = router;
