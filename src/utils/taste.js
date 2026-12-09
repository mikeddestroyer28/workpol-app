// Taste learning: every swipe teaches the app which kinds of jobs you like.
// like +1, save +1.5, apply +2, pass -1  ->  each job feature (industry, region, pay level,
// accommodation, contract, agency) gets a weight. Unseen jobs are then ranked by those weights.
const ACTION_W = { like: 1, save: 1.5, apply: 2, pass: -1 };
const MULT = { ind: 1.0, reg: 0.6, city: 0.4, con: 0.3, acc: 0.5, pay: 0.6, ag: 0.3 };
const LABEL = {
  ind: (v) => `${v} jobs`, reg: (v) => `jobs in ${v}`, city: (v) => `jobs in ${v}`,
  acc: (v) => (v === "1" ? "jobs with accommodation" : "jobs without accommodation"),
  pay: (v) => `${v} pay`, con: (v) => v, ag: () => "this agency",
};

const bucket = (p) => (p < 24 ? "lower" : p < 28 ? "mid-range" : "higher");

export function featuresOf(job) {
  const f = [`ind:${job.industry}`, `reg:${job.region}`, `city:${job.city}`, `acc:${job.accommodation ? 1 : 0}`, `pay:${bucket(job.payU26)}`];
  if (job.contract) f.push(`con:${job.contract}`);
  if (job.agencyId) f.push(`ag:${job.agencyId}`);
  return f;
}

export function buildTaste(swipes, jobsById) {
  const weights = {};
  let count = 0;
  for (const [jobId, action] of Object.entries(swipes)) {
    const job = jobsById[jobId];
    if (!job || ACTION_W[action] === undefined) continue;
    count++;
    for (const f of featuresOf(job)) weights[f] = (weights[f] || 0) + ACTION_W[action];
  }
  return { weights, count };
}

function rawScore(job, taste) {
  let s = 0;
  for (const f of featuresOf(job)) s += (MULT[f.split(":")[0]] || 0.3) * (taste.weights[f] || 0);
  return s;
}

function why(job, taste) {
  const parts = featuresOf(job)
    .map((f) => { const [k, ...r] = f.split(":"); return { k, v: r.join(":"), w: (MULT[k] || 0.3) * (taste.weights[f] || 0) }; })
    .filter((x) => x.w > 0.4 && x.k !== "ag" && x.k !== "con")
    .sort((a, b) => b.w - a.w)
    .slice(0, 2);
  if (!parts.length) return null;
  return "Because you like " + parts.map((p) => LABEL[p.k](p.v)).join(" and ");
}

// returns [{ job, pct, why }] best first. Before 3 swipes it shows featured/urgent first.
export function rankDeck(jobs, taste) {
  const learned = taste.count >= 3;
  const rows = jobs.map((job) => {
    const raw = learned ? rawScore(job, taste) : 0;
    let score = raw;
    if (job.featured) score += 0.15;
    if (job.urgent) score += 0.1;
    if (learned && taste.weights[`ind:${job.industry}`] === undefined) score += 0.25; // explore new industries
    const pct = learned ? Math.round(Math.min(99, Math.max(1, 50 + 49 * Math.tanh(raw / 3)))) : null;
    return { job, score, pct, why: learned ? why(job, taste) : null };
  });
  rows.sort((a, b) => b.score - a.score || String(b.job.id).localeCompare(String(a.job.id)));
  return rows;
}
