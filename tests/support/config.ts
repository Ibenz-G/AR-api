export const config = {
  apiBaseUrl: (process.env.API_BASE_URL ?? 'http://localhost:3000').replace(/\/+$/, ''),
  rankingsPath: '/activity-rankings',
  stubPort: 4010,
  requestTimeoutMs: 10_000,
};
