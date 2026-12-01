const OWNER_PROFILE = Object.freeze({
  role: "owner",
  rank: 100,
  username: "berra",
  email: "berramouhcine13@gmail.com"
});

const FREE_QUOTA_LIMIT = 5;

function sanitizeText(input) {
  return String(input || "")
    .replace(/[<>"'`]/g, "")
    .trim()
    .slice(0, 160);
}

function isOwnerAccount(account = {}) {
  const email = String(account.email || "").trim().toLowerCase();
  const username = String(account.username || "").trim().toLowerCase();
  return email === OWNER_PROFILE.email && (username === "" || username === OWNER_PROFILE.username);
}

function resolveSession(rawAccount = {}, usageCount = 0) {
  if (isOwnerAccount(rawAccount)) {
    return {
      authenticated: true,
      role: "owner",
      rank: 100,
      ownerName: OWNER_PROFILE.username,
      ownerEmail: OWNER_PROFILE.email,
      plan: "lifetime_owner",
      unlimited: true,
      remainingFreeQuota: Infinity,
      canAccessNews: true,
      canAccessPredictions: true,
      canManagePlatform: true,
      paymentReady: true
    };
  }

  const plan = ["monthly", "yearly"].includes(rawAccount.plan) ? rawAccount.plan : "free";
  if (plan !== "free") {
    return {
      authenticated: true,
      role: "subscriber",
      rank: 50,
      plan,
      unlimited: true,
      remainingFreeQuota: Infinity,
      canAccessNews: true,
      canAccessPredictions: true,
      canManagePlatform: false,
      paymentReady: true
    };
  }

  const safeUsed = Math.max(0, Number(usageCount) || 0);
  const remaining = Math.max(0, FREE_QUOTA_LIMIT - safeUsed);
  return {
    authenticated: false,
    role: "guest",
    rank: 10,
    plan: "free",
    unlimited: false,
    remainingFreeQuota: remaining,
    canAccessNews: true,
    canAccessPredictions: remaining > 0,
    canManagePlatform: false,
    paymentReady: true
  };
}

module.exports = {
  OWNER_PROFILE,
  FREE_QUOTA_LIMIT,
  sanitizeText,
  isOwnerAccount,
  resolveSession
};
