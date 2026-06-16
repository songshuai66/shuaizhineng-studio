function getAttrBonus(filename, product) {
  const clean = (s) => (s || '').toLowerCase().replace(/[^a-z0-9一-鿿]/g, '');
  const fname = clean(filename);
  let attrs = {};
  try {
    attrs = typeof product.variant_attrs === 'string'
      ? JSON.parse(product.variant_attrs)
      : (product.variant_attrs || {});
  } catch {}
  let bonus = 0;
  for (const val of Object.values(attrs)) {
    const cleanVal = clean(String(val));
    if (cleanVal.length >= 2 && fname.includes(cleanVal)) {
      bonus += 25;
    }
  }
  return bonus;
}

export default function fuzzyMatch(filename, product) {
  const clean = (s) => (s || '').toLowerCase().replace(/[^a-z0-9一-鿿]/g, '');
  const fname = clean(filename);
  const pname = clean(product.name);
  const pmodel = clean(product.model || '');

  if (!fname || !pname) return 0;

  const attrBonus = getAttrBonus(filename, product);

  if (fname === pname) return Math.min(100, 100 + attrBonus);
  if (pname.includes(fname) || fname.includes(pname)) return Math.min(100, 90 + attrBonus);
  if (pmodel && (fname === pmodel || fname.includes(pmodel) || pmodel.includes(fname))) return Math.min(100, 85 + attrBonus);

  let maxOverlap = 0, currentOverlap = 0;
  for (let i = 0; i < fname.length; i++) {
    const idx = pname.indexOf(fname.substring(i, i + 3));
    if (idx >= 0) { currentOverlap = 3; i += 2; maxOverlap = Math.max(maxOverlap, currentOverlap); }
    else currentOverlap = 0;
  }
  if (maxOverlap >= 6) return Math.min(100, 70 + attrBonus);
  if (maxOverlap >= 3) return Math.min(100, 50 + attrBonus);

  const nameParts = pname.replace(/([A-Z])/g, ' $1').split(/[\s\-_/]+/).filter(Boolean);
  const matchedParts = nameParts.filter(p => p.length >= 2 && fname.includes(p));
  if (matchedParts.length >= 2) return Math.min(100, 60 + attrBonus);
  if (matchedParts.length === 1 && matchedParts[0].length >= 4) return Math.min(100, 40 + attrBonus);

  return attrBonus;
}
