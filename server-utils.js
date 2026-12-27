import jwt from 'jsonwebtoken';

export const JWT_SECRET = process.env.JWT_SECRET || 'antoc-ai-crm-secret-2026';

export function signToken(user) {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role, phone: user.phone },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

export function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function safeJsonParse(str, fallback) {
  if (!str) return fallback;
  if (typeof str !== 'string') return str;
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

export function parseIndianPrice(text) {
  const m = text.match(/(\d+(?:\.\d+)?)\s*(cr|crore|lakh|lac|l|k|thousand)/i);
  if (m) {
    const val = parseFloat(m[1]);
    const unit = m[2].toLowerCase();
    if (unit.startsWith('cr')) return Math.round(val * 10000000);
    if (unit.startsWith('l')) return Math.round(val * 100000);
    if (unit === 'k' || unit === 'thousand') return Math.round(val * 1000);
  }
  const numMatch = text.match(/\b(\d{6,9})\b/);
  return numMatch ? Number(numMatch[1]) : 0;
}

export function extractLeadFromText(text) {
  const clean = text.trim();
  const phoneMatch = clean.match(/(?:\+91[\s-]?)?([6-9]\d{9})\b/);
  const emailMatch = clean.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-z]{2,}/i);
  const bhkMatch = clean.match(/(\d+)\s*BHK/i);
  const areaSqftMatch = clean.match(/(\d{3,5})\s*(?:sq\.?\s*ft|sqft|sf)/i);
  const price = parseIndianPrice(clean);

  const cities = ['Ahmedabad', 'Gandhinagar', 'Surat', 'Mumbai', 'Nashik', 'Delhi', 'Bengaluru', 'Indore', 'Gurgaon', 'Pune'];
  const areasList = ['Bopal', 'Satellite', 'Ambawadi', 'Amraiwadi', 'Gota', 'Vastrapur', 'SG Highway', 'Infocity', 'Ashram Road', 'Adalaj', 'Thaltej', 'Prahlad Nagar', 'Shantigram'];

  const foundCity = cities.find((c) => new RegExp(`\\b${c}\\b`, 'i').test(clean)) || 'Ahmedabad';
  const foundAreas = areasList.filter((a) => new RegExp(`\\b${a}\\b`, 'i').test(clean));

  let name = '';
  const nameBefore = clean.match(/^([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\s+(?:wants|looking|needs|interested|in|budget)/i);
  const ownerAfter = clean.match(/(?:name|client|lead|by)\s*[:\-]?\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/i);
  if (nameBefore) name = nameBefore[1].trim();
  else if (ownerAfter) name = ownerAfter[1].trim();
  else {
    const firstWord = clean.replace(/[^a-zA-Z\s]/g, ' ').trim().split(/\s+/)[0];
    if (firstWord && firstWord.length > 2) name = firstWord.charAt(0).toUpperCase() + firstWord.slice(1);
  }

  const isRent = /\b(rent|lease|tenant|pg)\b/i.test(clean);
  const isCommercial = /\b(office|shop|showroom|commercial|warehouse|co-working)\b/i.test(clean);
  const isVilla = /\b(bungalow|villa|tenament|penthouse)\b/i.test(clean);

  return {
    name: name || 'New Prospect',
    phone: phoneMatch ? phoneMatch[1] : '',
    email: emailMatch ? emailMatch[0] : '',
    listing_type: isRent ? 'Rent' : 'Buy',
    property_type: isCommercial ? 'Commercial' : 'Residential',
    specific_property_type: isCommercial ? 'Office' : isVilla ? 'Bungalow' : 'Flat',
    bhk: bhkMatch ? `${bhkMatch[1]} BHK` : '2 BHK',
    city: foundCity,
    areas: foundAreas.length ? foundAreas : ['Bopal'],
    min_area: areaSqftMatch ? Math.round(Number(areaSqftMatch[1]) * 0.9) : 0,
    max_area: areaSqftMatch ? Math.round(Number(areaSqftMatch[1]) * 1.15) : 0,
    min_price: price ? Math.round(price * 0.85) : 0,
    max_price: price || 0,
    additional_requirements: clean,
  };
}

export function extractPropertyFromText(text) {
  const clean = text.trim();
  const phoneMatch = clean.match(/(?:\+91[\s-]?)?([6-9]\d{9})\b/);
  const bhkMatch = clean.match(/(\d+)\s*BHK/i);
  const sqftMatch = clean.match(/(\d{3,5})\s*(?:sq\.?\s*ft|sqft|sf)/i);
  const price = parseIndianPrice(clean);

  const cities = ['Ahmedabad', 'Gandhinagar', 'Surat', 'Mumbai', 'Pune', 'Bengaluru'];
  const areas = ['Satellite', 'Ambawadi', 'Bopal', 'Gota', 'Vastrapur', 'Infocity', 'Ashram Road', 'SG Highway', 'Shantigram'];
  const city = cities.find((c) => new RegExp(`\\b${c}\\b`, 'i').test(clean)) || 'Ahmedabad';
  const area = areas.find((a) => new RegExp(`\\b${a}\\b`, 'i').test(clean)) || 'Satellite';

  const ownerMatch = clean.match(/(?:owner|broker|contact|by)\s*[:\-]?\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/i);
  const isRent = /\b(rent|lease)\b/i.test(clean);
  const isBroker = /\b(broker|agent|dealer)\b/i.test(clean);
  const isCommercial = /\b(office|shop|commercial|showroom)\b/i.test(clean);
  const isFurnished = /\b(fully furnished|furnished)\b/i.test(clean)
    ? 'Furnished'
    : /\bsemi[\s-]?furnished\b/i.test(clean)
    ? 'Semi-furnished'
    : 'Unfurnished';

  const title = clean.split(',')[0].slice(0, 60) || `${bhkMatch ? bhkMatch[1] + ' BHK ' : ''}Property in ${area}`;
  return {
    title,
    property_by: isBroker ? 'Broker' : 'Owner',
    owner_name: ownerMatch ? ownerMatch[1] : 'Owner',
    owner_phone: phoneMatch ? phoneMatch[1] : '',
    listing_type: isRent ? 'Rent' : 'Sell',
    category: isCommercial ? 'Commercial' : 'Residential',
    property_type: isCommercial ? 'Office' : /\b(bungalow|villa)\b/i.test(clean) ? 'Bungalow' : 'Flat',
    furnishing: isFurnished,
    bhk: bhkMatch ? `${bhkMatch[1]} BHK` : '3 BHK',
    city,
    area_name: area,
    area_sqft: sqftMatch ? Number(sqftMatch[1]) : 1500,
    price: price || 7500000,
    description: clean,
  };
}

export function computePropertyMatch(lead, property) {
  const leadListing = (lead.listing_type || 'Buy').toLowerCase();
  const propListing = (property.listing_type || 'Sell').toLowerCase();
  const listingMatched =
    (leadListing === 'buy' && propListing === 'sell') ||
    (leadListing === 'rent' && propListing === 'rent') ||
    leadListing === propListing;

  const mandatoryChecks = [
    { label: 'Listing Type', matched: listingMatched },
    { label: 'Construction Status', matched: !lead.construction_type || lead.construction_type === property.construction_status },
    { label: 'Property Type', matched: !lead.property_type || lead.property_type === property.category },
    { label: 'City', matched: !lead.city || lead.city.toLowerCase() === (property.city || '').toLowerCase() },
  ];

  const leadAreas = safeJsonParse(lead.areas_json, []).map((a) => a.toLowerCase());
  const areaMatched = leadAreas.length === 0 || leadAreas.some((a) => (property.area_name || '').toLowerCase().includes(a));
  mandatoryChecks.push({ label: 'Location', matched: areaMatched });

  const optionalChecks = [
    { label: 'Specific Property Type', matched: !lead.specific_property_type || lead.specific_property_type.toLowerCase() === (property.property_type || '').toLowerCase() },
    { label: 'Price', matched: Boolean(property.price && (!lead.max_price || property.price <= lead.max_price * 1.15)) },
    { label: 'BHK', matched: Boolean(lead.bhk && property.bhk && lead.bhk.replace(/\s+/g, '').toLowerCase() === property.bhk.replace(/\s+/g, '').toLowerCase()) },
    { label: 'Square Feet', matched: Boolean(property.area_sqft && (!lead.min_area || property.area_sqft >= lead.min_area * 0.85)) },
    { label: 'Furnished Status', matched: Boolean(lead.furnishing && lead.furnishing === property.furnishing) },
  ];

  const mandatoryScore = mandatoryChecks.filter((c) => c.matched).length / mandatoryChecks.length;
  const optionalScore = optionalChecks.filter((c) => c.matched).length / optionalChecks.length;
  const totalPct = Math.round((mandatoryScore * 50 + optionalScore * 50) * 10) / 10;

  return {
    matchPct: totalPct,
    allMandatoryMatched: mandatoryChecks.every((c) => c.matched),
    mandatoryChecks,
    optionalChecks,
  };
}

export function buildCsv(headers, rows) {
  const esc = (v) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.map(esc).join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n');
}
