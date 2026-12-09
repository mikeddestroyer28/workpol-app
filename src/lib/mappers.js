export function timeAgo(iso) {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))} min ago`;
  if (s < 86400) { const h = Math.floor(s / 3600); return `${h} hour${h > 1 ? "s" : ""} ago`; }
  const d = Math.floor(s / 86400);
  return `${d} day${d > 1 ? "s" : ""} ago`;
}

export function dbToJob(r) {
  const ag = r.agencies || {};
  return {
    id: r.id, agencyId: r.agency_id, title: r.title,
    agency: ag.name || "Agency", agencyVerified: !!ag.verified,
    industry: r.industry, industryIcon: r.industry_icon || "💼",
    region: r.region, city: r.city,
    schedule: r.schedule || "To be confirmed", start: r.start_text || "Immediate",
    payU26: Number(r.pay_u26), pay26: Number(r.pay_26),
    contract: r.contract || "", accommodation: !!r.accommodation, accommodationNote: r.accommodation_note || null,
    gender: r.gender || "Any gender", docs: r.docs || [], description: r.description || "",
    highlights: r.highlights || [], urgent: !!r.urgent, featured: !!r.featured,
    status: r.status, views: r.views || 0, applicants: r.applicants || 0,
    posted: timeAgo(r.created_at), createdAt: r.created_at,
  };
}
