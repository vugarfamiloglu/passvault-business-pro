import 'server-only';

/** Runtime configuration, sourced from environment with safe demo defaults. */
export const config = {
  passcode: process.env.PASSVAULT_PASSCODE || 'open-the-vault',
  secret: process.env.APP_SECRET || 'passvault-dev-secret-change-me',
  vaultKey: process.env.VAULT_KEY || '',
  weakThreshold: Number(process.env.WEAK_THRESHOLD || 50),
  staleDays: Number(process.env.STALE_DAYS || 180),
  dataDir: process.env.DATA_DIR || 'data',
};
