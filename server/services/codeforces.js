import axios from 'axios';

// In-memory cache for all Codeforces problems
let cachedProblems = [];
let lastCacheTime = null;
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Fetches all problems from the Codeforces API and caches them in memory.
 */
export async function initProblemCache() {
  try {
    console.log('Fetching problems from Codeforces API to build cache...');
    const response = await axios.get('https://codeforces.com/api/problemset.problems', {
      timeout: 15000 // 15s timeout
    });

    if (response.data && response.data.status === 'OK') {
      const { problems } = response.data.result;
      
      // Filter out problems that don't have a rating, contestId, or index
      cachedProblems = problems.filter(
        (p) => p.rating !== undefined && p.contestId !== undefined && p.index !== undefined
      );

      lastCacheTime = Date.now();
      console.log(`Successfully cached ${cachedProblems.length} rated problems.`);
      return true;
    } else {
      throw new Error(response.data?.comment || 'Unknown Codeforces API error');
    }
  } catch (error) {
    console.error('Failed to initialize Codeforces problem cache:', error.message);
    return false;
  }
}

/**
 * Returns problems from cache, refreshing if necessary or empty.
 */
async function getProblems() {
  const needsRefresh = !lastCacheTime || (Date.now() - lastCacheTime > CACHE_DURATION);
  if (cachedProblems.length === 0 || needsRefresh) {
    await initProblemCache();
  }
  return cachedProblems;
}

/**
 * Parse rating range string (e.g. "800-1200", "1200-1600", "1600+")
 * @param {string} rangeStr 
 * @returns {{min: number, max: number}}
 */
function parseRatingRange(rangeStr) {
  if (rangeStr.endsWith('+')) {
    const min = parseInt(rangeStr.replace('+', ''), 10);
    return { min: min || 0, max: 4000 };
  }
  const parts = rangeStr.split('-');
  if (parts.length === 2) {
    return {
      min: parseInt(parts[0], 10) || 0,
      max: parseInt(parts[1], 10) || 4000
    };
  }
  // Default fallback
  return { min: 800, max: 1200 };
}

/**
 * Picks random distinct problems within the specified rating range.
 * @param {string} ratingRange - e.g. "800-1200"
 * @param {number} count - number of problems (3 or 5)
 */
export async function getRandomProblems(ratingRange, count = 5) {
  const problems = await getProblems();
  const { min, max } = parseRatingRange(ratingRange);

  // Filter problems matching the rating bounds
  const eligibleProblems = problems.filter(
    (p) => p.rating >= min && p.rating <= max
  );

  if (eligibleProblems.length < count) {
    throw new Error(`Not enough problems found in rating range ${ratingRange}. Found: ${eligibleProblems.length}, Requested: ${count}`);
  }

  // Shuffle and pick distinct problems
  const shuffled = [...eligibleProblems].sort(() => 0.5 - Math.random());
  const selected = [];
  const seenTitles = new Set();

  for (const prob of shuffled) {
    if (!seenTitles.has(prob.name.toLowerCase())) {
      selected.push(prob);
      seenTitles.add(prob.name.toLowerCase());
    }
    if (selected.length === count) break;
  }

  // If we couldn't find enough unique names, fallback to raw selections
  if (selected.length < count) {
    for (const prob of shuffled) {
      if (!selected.some(s => s.contestId === prob.contestId && s.index === prob.index)) {
        selected.push(prob);
      }
      if (selected.length === count) break;
    }
  }

  // Sort selected problems by rating in ascending order
  selected.sort((a, b) => a.rating - b.rating);

  // Map to duel problems with points (e.g. 100, 200, 300, 400, 500)
  return selected.map((prob, index) => ({
    contestId: prob.contestId,
    index: prob.index,
    name: prob.name,
    rating: prob.rating,
    tags: prob.tags || [],
    points: (index + 1) * 100,
    solvedBy: null,
    solvedTime: null
  }));
}

/**
 * Checks a user's recent submissions for correct answers to the room's problems
 * submitted after the duel started.
 * @param {string} handle - Codeforces handle
 * @param {number} startTimeMs - Match start time (timestamp in milliseconds)
 * @returns {Promise<Array<{contestId: number, index: string, creationTimeSeconds: number}>>} Correct submissions
 */
export async function checkUserSubmissions(handle, startTimeMs) {
  try {
    const response = await axios.get(`https://codeforces.com/api/user.status`, {
      params: {
        handle: handle,
        from: 1,
        count: 15
      },
      timeout: 10000
    });

    if (response.data && response.data.status === 'OK') {
      const submissions = response.data.result;
      const startTimeSec = Math.floor(startTimeMs / 1000);

      // Filter submissions that:
      // 1. Have verdict "OK" (Correct Answer)
      // 2. Were created after the match start time
      const solvedSubmissions = submissions.filter((sub) => {
        const isOk = sub.verdict === 'OK';
        const isAfterStart = sub.creationTimeSeconds >= startTimeSec;
        return isOk && isAfterStart;
      });

      return solvedSubmissions.map((sub) => ({
        contestId: sub.problem.contestId,
        index: sub.problem.index,
        creationTimeSeconds: sub.creationTimeSeconds
      }));
    } else {
      console.warn(`Codeforces API status not OK for handle ${handle}:`, response.data?.comment);
      return [];
    }
  } catch (error) {
    console.error(`Error checking submissions for ${handle}:`, error.message);
    return [];
  }
}
