import { linksFromGitHub } from './links';
import { normalizeSponsorships } from './sponsors';

// Minimal GitHub client. Only called when the user has supplied a token —
// without one the app never touches the network for profile data.

const API = 'https://api.github.com';

export class GitHubError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(token, path, { method = 'GET', body, onHeaders } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  onHeaders?.(res.headers);
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const hint = res.status === 401 ? 'Token rejected — check it is valid and not expired.' : null;
    throw new GitHubError(hint || data?.message || `GitHub responded ${res.status}`, res.status);
  }
  return data;
}

const PROFILE_FIELDS = `
    login name bio location websiteUrl twitterUsername company createdAt avatarUrl url
    followers { totalCount }
    socialAccounts(first: 10) { nodes { provider url } }
    pinnedItems(first: 6, types: REPOSITORY) {
      nodes { ... on Repository { name description url stargazerCount isPrivate primaryLanguage { name } } }
    }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC,
                 orderBy: { field: PUSHED_AT, direction: DESC }) {
      nodes {
        name description url stargazerCount isArchived
        primaryLanguage { name }
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name } } }
      }
    }
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
    }
`;

const PROFILE_QUERY = `query { viewer { email ${PROFILE_FIELDS} } }`;
const PUBLIC_PROFILE_QUERY = `query ($login: String!) { user(login: $login) { ${PROFILE_FIELDS} } }`;

const toRepo = (r) => ({
  name: r.name,
  description: r.description || '',
  url: r.url,
  stars: r.stargazerCount,
  language: r.primaryLanguage?.name || '',
});

/** Fetch the token owner's profile, normalised to the shape templates consume. */
export async function fetchProfile(token) {
  const res = await request(token, '/graphql', { method: 'POST', body: { query: PROFILE_QUERY } });
  if (res?.errors?.length) throw new GitHubError(res.errors[0].message);
  return toProfile(res.data.viewer);
}

/** Anyone's public profile, in the same shape. Used by the auto-refresh action, whose token isn't the owner's. */
export async function fetchPublicProfile(token, login) {
  const res = await request(token, '/graphql', { method: 'POST', body: { query: PUBLIC_PROFILE_QUERY, variables: { login } } });
  if (res?.errors?.length) throw new GitHubError(res.errors[0].message);
  return toProfile(res.data.user);
}

function toProfile(v) {

  // Public, non-fork repos only: the README is public, so private names must never leak into it.
  const repos = v.repositories.nodes.filter((r) => r.name.toLowerCase() !== v.login.toLowerCase()).map(toRepo);
  const pinned = v.pinnedItems.nodes.filter((r) => r && !r.isPrivate).map(toRepo);
  const byStars = [...repos].sort((a, b) => b.stars - a.stars);
  const candidates = dedupeByName([...pinned, ...byStars]).slice(0, 12);

  const bytes = new Map();
  for (const repo of v.repositories.nodes) {
    for (const edge of repo.languages.edges) {
      bytes.set(edge.node.name, (bytes.get(edge.node.name) || 0) + edge.size);
    }
  }

  const days = v.contributionsCollection.contributionCalendar.weeks
    .flatMap((w) => w.contributionDays)
    .map((d) => ({ date: d.date, count: d.contributionCount }));

  return {
    source: 'github',
    login: v.login,
    name: v.name || v.login,
    headline: v.bio || '',
    intro: '',
    now: '',
    location: v.location || '',
    website: v.websiteUrl || '',
    email: v.email || '',
    links: linksFromGitHub(v.twitterUsername, v.socialAccounts.nodes),
    avatarUrl: v.avatarUrl,
    joinedYear: new Date(v.createdAt).getFullYear(),
    followers: v.followers.totalCount,
    totalStars: v.repositories.nodes.reduce((sum, r) => sum + r.stargazerCount, 0),
    repos: candidates,
    // Every repo a project README can be written to, most recently pushed first. Archived repos are read-only.
    allRepos: v.repositories.nodes.filter((r) => !r.isArchived && r.name.toLowerCase() !== v.login.toLowerCase()).map(toRepo),
    featured: candidates.slice(0, 4).map((r) => r.name),
    languages: toShares(bytes),
    contributions: { total: v.contributionsCollection.contributionCalendar.totalContributions, days },
  };
}

function dedupeByName(list) {
  const seen = new Set();
  return list.filter((r) => (seen.has(r.name) ? false : (seen.add(r.name), true)));
}

function toShares(bytes) {
  const total = [...bytes.values()].reduce((a, b) => a + b, 0) || 1;
  return [...bytes.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name, size]) => ({ name, share: size / total }));
}

const PROJECT_QUERY = `
query ($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) {
    name description url homepageUrl stargazerCount forkCount isPrivate isArchived
    licenseInfo { name spdxId }
    languages(first: 8, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name } } }
    repositoryTopics(first: 12) { nodes { topic { name } } }
    object(expression: "HEAD:") { ... on Tree { entries { name type } } }
  }
}`;

const BLOB_QUERY = `
query ($owner: String!, $name: String!, $path: String!) {
  repository(owner: $owner, name: $name) { object(expression: $path) { ... on Blob { text oid } } }
}`;

/** One repository in detail, for a project README: its numbers, its top-level files and its current README. */
export async function fetchProject(token, owner, name) {
  const query = async (text, variables) => {
    const res = await request(token, '/graphql', { method: 'POST', body: { query: text, variables } });
    if (res?.errors?.length) throw new GitHubError(res.errors[0].message);
    return res.data.repository;
  };
  const repo = await query(PROJECT_QUERY, { owner, name });
  if (!repo || repo.isPrivate) throw new GitHubError(`${owner}/${name} isn't a public repository.`);
  const files = (repo.object?.entries || []).map((e) => ({ name: e.name, type: e.type }));

  // Written back under the same name, so a `readme.md` is replaced rather than joined by a second README.
  const readmePath = files.find((f) => f.name === 'README.md')?.name || files.find((f) => /^readme\.md$/i.test(f.name))?.name || '';
  let readme = '';
  let readmeSha = '';
  if (readmePath) {
    const blob = (await query(BLOB_QUERY, { owner, name, path: `HEAD:${readmePath}` }))?.object;
    if (typeof blob?.text !== 'string') throw new GitHubError(`Couldn't read ${readmePath} in ${owner}/${name}, so it can't be replaced safely.`);
    readme = blob.text;
    readmeSha = blob.oid;
  }

  const spdx = repo.licenseInfo?.spdxId;
  return {
    owner,
    name: repo.name,
    description: repo.description || '',
    url: repo.url,
    homepage: repo.homepageUrl || '',
    stars: repo.stargazerCount,
    forks: repo.forkCount,
    license: spdx === 'NOASSERTION' ? 'Other' : spdx || '',
    licenseName: repo.licenseInfo?.name || '',
    languages: toShares(new Map(repo.languages.edges.map((e) => [e.node.name, e.size]))),
    topics: repo.repositoryTopics.nodes.map((n) => n.topic.name),
    files,
    readme,
    readmeSha,
    readmePath: readmePath || 'README.md',
    ready: true,
  };
}

// ---------------------------------------------------------------------------
// Publishing
// ---------------------------------------------------------------------------

const SPONSORS_QUERY = `
query ($after: String) {
  viewer {
    hasSponsorsListing
    sponsorsListing { dashboardUrl activeGoal { title percentComplete } }
    sponsorshipsAsMaintainer(first: 100, after: $after, activeOnly: true, includePrivate: false) {
      pageInfo { hasNextPage endCursor }
      nodes {
        isOneTimePayment
        privacyLevel
        tier { monthlyPriceInDollars }
        sponsorEntity {
          __typename
          ... on User { login name url avatarUrl(size: 128) }
          ... on Organization { login name url avatarUrl(size: 128) }
        }
      }
    }
  }
}`;

const MAX_SPONSOR_PAGES = 5;

/**
 * The token owner's public sponsors. Separate from fetchProfile, and never throws, because a key without
 * access to sponsor data must not stop the rest of the profile from loading.
 */
export async function fetchSponsorData(token) {
  try {
    const nodes = [];
    let viewer;
    let after = null;
    for (let page = 0; page < MAX_SPONSOR_PAGES; page++) {
      const res = await request(token, '/graphql', { method: 'POST', body: { query: SPONSORS_QUERY, variables: { after } } });
      viewer = res?.data?.viewer;
      const connection = viewer?.sponsorshipsAsMaintainer;
      if (!connection) return { unavailable: true };
      nodes.push(...connection.nodes);
      if (!connection.pageInfo.hasNextPage) break;
      after = connection.pageInfo.endCursor;
    }
    return {
      hasListing: Boolean(viewer.hasSponsorsListing),
      dashboardUrl: viewer.sponsorsListing?.dashboardUrl ?? null,
      goal: viewer.sponsorsListing?.activeGoal ?? null,
      sponsors: normalizeSponsorships(nodes),
    };
  } catch {
    return { unavailable: true };
  }
}

/** Inspect <login>/<name> (the profile repo by default) without changing anything, so the user can confirm. */
export async function inspectRepo(token, login, name = login) {
  let repo;
  let scopes = null; // classic tokens list their scopes; fine-grained ones don't, so null means unknown
  const onHeaders = (headers) => {
    const list = headers.get('x-oauth-scopes');
    if (list) scopes = list.split(',').map((s) => s.trim());
  };
  const canWriteWorkflows = () => (scopes ? scopes.includes('workflow') : null);
  try {
    repo = await request(token, `/repos/${login}/${name}`, { onHeaders });
  } catch (err) {
    if (err.status === 404) return { exists: false, canWriteWorkflows: canWriteWorkflows() };
    throw err;
  }
  let readme = null;
  try {
    readme = await request(token, `/repos/${login}/${name}/readme`);
  } catch (err) {
    if (err.status !== 404) throw err;
  }
  return {
    exists: true,
    isPrivate: repo.private,
    isArchived: repo.archived,
    defaultBranch: repo.default_branch,
    url: repo.html_url,
    hasReadme: Boolean(readme),
    readmeName: readme?.path || '',
    readmeSha: readme?.sha || '',
    canWriteWorkflows: canWriteWorkflows(),
  };
}

/** A text file on the default branch as { text, sha }, or null when there isn't one. */
export async function readFile(token, login, name, path) {
  try {
    const file = await request(token, `/repos/${login}/${name}/contents/${path}`);
    const bytes = Uint8Array.from(atob((file.content || '').replace(/\s/g, '')), (ch) => ch.charCodeAt(0));
    return { text: new TextDecoder().decode(bytes), sha: file.sha };
  } catch (err) {
    if (err.status === 404) return null;
    throw err;
  }
}

/** path → Git SHA for every file on the default branch. */
export async function listFiles(token, login, name) {
  const tree = await request(token, `/repos/${login}/${name}/git/trees/HEAD?recursive=1`);
  return new Map(tree.tree.filter((e) => e.type === 'blob').map((e) => [e.path, e.sha]));
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Write every file to a repo in a single commit. files: [{ path, content }] — UTF-8 text, or null to delete.
 * The profile repo (<login>/<login>, the default) is created if it's missing; any other repo must exist.
 */
export async function publishFiles(token, { login, name = login, files, message }, onStep = () => {}) {
  const isProfile = name === login;
  const base = `/repos/${login}/${name}`;
  let repo;
  try {
    repo = await request(token, base);
  } catch (err) {
    if (err.status !== 404) throw err;
    if (!isProfile) throw new GitHubError(`${login}/${name} wasn't found, or this key can't reach it.`);
    onStep(`Creating ${login}/${login}`);
    repo = await request(token, '/user/repos', {
      method: 'POST',
      body: { name: login, description: 'GitHub profile README', auto_init: true, private: false },
    });
  }
  if (repo.private) {
    throw new GitHubError(
      isProfile
        ? `${login}/${login} is private. Profile READMEs only show from a public repo — make it public first.`
        : `${login}/${name} is private. This app only writes to public repos.`
    );
  }
  const branch = repo.default_branch;

  onStep('Reading current branch');
  let ref = null;
  for (let attempt = 0; attempt < 4 && !ref; attempt++) {
    try {
      ref = await request(token, `${base}/git/ref/heads/${branch}`);
    } catch (err) {
      // 409 = empty repo; 404 = auto_init still settling. Retry briefly, then fall back.
      if (err.status !== 404 && err.status !== 409) throw err;
      await sleep(700);
    }
  }
  if (!ref) return publishFileByFile(token, base, repo, files, message, onStep, isProfile);

  onStep('Writing files');
  const parent = await request(token, `${base}/git/commits/${ref.object.sha}`);
  const tree = await request(token, `${base}/git/trees`, {
    method: 'POST',
    body: {
      base_tree: parent.tree.sha,
      tree: files.map((f) => ({ path: f.path, mode: '100644', type: 'blob', ...(f.content === null ? { sha: null } : { content: f.content }) })),
    },
  });
  onStep('Committing');
  const commit = await request(token, `${base}/git/commits`, {
    method: 'POST',
    body: { message, tree: tree.sha, parents: [ref.object.sha] },
  });
  await request(token, `${base}/git/refs/heads/${branch}`, { method: 'PATCH', body: { sha: commit.sha } });

  return { viewUrl: isProfile ? `https://github.com/${login}` : repo.html_url, repoUrl: repo.html_url, commitUrl: commit.html_url };
}

// Empty repos have no ref to build a tree on; the contents API can seed them one file at a time.
async function publishFileByFile(token, base, repo, files, message, onStep, isProfile) {
  let last;
  for (const file of files.filter((f) => f.content !== null)) {
    onStep(`Writing ${file.path}`);
    let sha;
    try {
      sha = (await request(token, `${base}/contents/${file.path}`)).sha;
    } catch (err) {
      if (err.status !== 404) throw err;
    }
    last = await request(token, `${base}/contents/${file.path}`, {
      method: 'PUT',
      body: { message, content: toBase64(file.content), ...(sha ? { sha } : {}) },
    });
  }
  return { viewUrl: isProfile ? `https://github.com/${repo.owner.login}` : repo.html_url, repoUrl: repo.html_url, commitUrl: last?.commit?.html_url };
}

/** The SHA Git gives a text file, so a file just written can be recognised without reading it back. */
export async function blobSha(text) {
  const body = new TextEncoder().encode(text);
  const head = new TextEncoder().encode(`blob ${body.length}\0`);
  const bytes = new Uint8Array(head.length + body.length);
  bytes.set(head);
  bytes.set(body, head.length);
  const hash = await crypto.subtle.digest('SHA-1', bytes);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function toBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}
