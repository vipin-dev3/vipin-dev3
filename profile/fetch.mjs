/**
 * Fetches public GitHub contribution calendar, repository stats, stars, and language sizes
 * via the GitHub GraphQL API and saves the payload to profile/data/github.json.
 *
 * When GITHUB_TOKEN is missing, prints an informational notice and exits cleanly (code 0)
 * so render.mjs can fall back to clearly labeled sample data.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const configPath = path.join(__dirname, 'config.json');
const outDir = path.join(__dirname, 'data');
const outPath = path.join(outDir, 'github.json');

const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const token = process.env.GITHUB_TOKEN;

if (!token) {
  console.log(
    `[fetch] GITHUB_TOKEN is not set — skipping live GitHub GraphQL fetch for "${config.username}".`
  );
  console.log('[fetch] Run with GITHUB_TOKEN=... to fetch live metrics, or render.mjs will use Sample data.');
  process.exit(0);
}

const query = `
  query ProfileData($login: String!) {
    user(login: $login) {
      login
      name
      followers {
        totalCount
      }
      repositories(first: 100, ownerAffiliations: OWNER, isFork: false, orderBy: { field: STARGAZERS, direction: DESC }) {
        totalCount
        nodes {
          name
          stargazerCount
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
      contributionsCollection {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        totalRepositoryContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
    }
  }
`;

async function main() {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': `${config.username}-profile-cards`,
    },
    body: JSON.stringify({
      query,
      variables: { login: config.username },
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`GitHub GraphQL HTTP ${response.status}: ${body}`);
  }

  const json = await response.json();
  if (json.errors) {
    throw new Error(`GitHub GraphQL error: ${JSON.stringify(json.errors)}`);
  }

  const user = json.data?.user;
  if (!user) {
    throw new Error(`GitHub user "${config.username}" not found.`);
  }

  const repos = user.repositories.nodes || [];
  const totalStars = repos.reduce((sum, repo) => sum + (repo.stargazerCount || 0), 0);

  const languageMap = new Map();
  for (const repo of repos) {
    for (const edge of repo.languages?.edges || []) {
      const name = edge.node.name;
      const existing = languageMap.get(name) || {
        name,
        color: edge.node.color || '#8b949e',
        size: 0,
      };
      existing.size += edge.size;
      languageMap.set(name, existing);
    }
  }

  const languages = [...languageMap.values()].sort((a, b) => b.size - a.size);
  const totalLanguageBytes = languages.reduce((sum, l) => sum + (l.size || 0), 0);
  const enrichedLanguages = languages.map((l) => ({
    ...l,
    percent: totalLanguageBytes > 0 ? Math.round((l.size / totalLanguageBytes) * 100) : 0,
    share: totalLanguageBytes > 0 ? Number(((l.size / totalLanguageBytes) * 100).toFixed(1)) : 0,
  }));

  const cc = user.contributionsCollection;
  const calendar = cc.contributionCalendar;
  const days = calendar.weeks.flatMap((w) => w.contributionDays);

  let peakDay = { count: 0, date: null };
  let activeDays = 0;
  for (const day of days) {
    if (day.contributionCount > 0) activeDays += 1;
    if (day.contributionCount > peakDay.count) {
      peakDay = { count: day.contributionCount, date: day.date };
    }
  }

  // Compute current & longest streaks from daily contribution calendar
  let longestStreak = { count: 0, start: null, end: null };
  let runCount = 0;
  let runStart = null;
  for (const day of days) {
    if (day.contributionCount > 0) {
      if (runCount === 0) runStart = day.date;
      runCount += 1;
      if (runCount >= longestStreak.count) {
        longestStreak = { count: runCount, start: runStart, end: day.date };
      }
    } else {
      runCount = 0;
      runStart = null;
    }
  }

  let currentStreak = { count: 0, start: null, end: null };
  for (let i = days.length - 1; i >= 0; i -= 1) {
    const day = days[i];
    if (i === days.length - 1 && day.contributionCount === 0) {
      continue; // allow today to have 0 commits so far without resetting active streak
    }
    if (day.contributionCount > 0) {
      if (currentStreak.count === 0) currentStreak.end = day.date;
      currentStreak.start = day.date;
      currentStreak.count += 1;
    } else {
      break;
    }
  }

  const prsCount = cc.totalPullRequestContributions ?? 0;
  const commitsCount = (cc.totalCommitContributions ?? 0) + (cc.restrictedContributionsCount ?? 0);

  const payload = {
    fetchedAt: new Date().toISOString(),
    username: user.login,
    followers: user.followers.totalCount,
    stats: {
      commits: commitsCount,
      prs: prsCount,
      pullRequests: prsCount,
      issues: cc.totalIssueContributions ?? 0,
      stars: totalStars,
      repos: user.repositories.totalCount ?? 0,
      totalContributions: calendar.totalContributions ?? 0,
    },
    languages: enrichedLanguages,
    calendar: {
      totalContributions: calendar.totalContributions,
      weeks: calendar.weeks,
      longestStreak,
      currentStreak,
      peakDay,
      activeDays,
    },
    streaks: {
      current: currentStreak,
      longest: longestStreak,
    },
  };

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(payload, null, 2));
  console.log(`[fetch] Saved live GitHub data to ${path.relative(process.cwd(), outPath)}`);
}

main().catch((err) => {
  console.error('[fetch] Failed:', err.message);
  process.exit(1);
});
