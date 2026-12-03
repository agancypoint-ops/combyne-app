// ai.js - Gemini integration for الأشيك AI features.
// Key comes from env GEMINI_API_KEY. Text/vision model and image model are configurable.
const KEY = process.env.GEMINI_API_KEY || '';
const TEXT_MODEL = process.env.GEMINI_TEXT_MODEL || 'gemini-3.5-flash-lite';
const IMAGE_MODEL = process.env.GEMINI_IMAGE_MODEL || 'gemini-3.1-flash-image';

async function gemini(model, payload) {
  if (!KEY) { const e = new Error('AI is not configured on this server'); e.code = 'no_key'; throw e; }
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY },
    body: JSON.stringify(payload),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = (d.error && d.error.message) || `AI request failed (${r.status})`;
    const e = new Error(msg);
    e.code = r.status === 429 ? 'quota' : 'api';
    throw e;
  }
  return d;
}

const textOf = (d) => (((d.candidates || [])[0] || {}).content || {}).parts
  ? d.candidates[0].content.parts.filter(p => p.text).map(p => p.text).join('')
  : '';

// Analyze a garment photo -> strict JSON fields for the upload form.
async function tagItem(dataUrl) {
  const [mime, b64] = dataUrlToParts(dataUrl);
  const d = await gemini(TEXT_MODEL, {
    contents: [{ parts: [
      { text: 'Look at this clothing/fashion item photo. Reply with ONLY a compact JSON object, no markdown: {"name": short item name in English, "brand": visible brand or "" , "category": one of tops,jeans,pants,jackets,skirts,dresses,shoes,bags,accessories, "color": one of white,black,blue,green,yellow,orange,red,pink,purple,brown,beige,gray,silver,cream}. Best guess when unsure.' },
      { inline_data: { mime_type: mime, data: b64 } },
    ] }],
  });
  const t = textOf(d).replace(/```json|```/g, '').trim();
  const s = t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1);
  return JSON.parse(s);
}

// Pick outfit items from the user's wardrobe for an occasion.
async function suggestOutfit(occasion, items) {
  const list = items.map(i => ({ id: i.id, name: i.name, brand: i.brand, category: i.category, color: i.color }));
  const d = await gemini(TEXT_MODEL, {
    contents: [{ parts: [{ text:
      `You are a fashion stylist. Wardrobe items as JSON: ${JSON.stringify(list)}. ` +
      `Occasion: "${occasion}". Pick 3-6 items that make one coherent outfit (at most one per category, shoes and one bag allowed). ` +
      'Reply ONLY with compact JSON: {"item_ids": [ids], "note": one short friendly sentence about the look}.' }] }],
  });
  const t = textOf(d).replace(/```json|```/g, '').trim();
  const s = t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1);
  return JSON.parse(s);
}

// Generate a garment image from a text prompt (needs a billed AI Studio key).
async function genImage(prompt) {
  const d = await gemini(IMAGE_MODEL, {
    contents: [{ parts: [{ text:
      `Flat product photo of: ${prompt}. Centered single clothing item on a clean soft pink studio background, no people, no mannequin face, no text or watermark.` }] }],
    generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
  });
  return imageOf(d);
}

// Remove/replace a photo's background (needs a billed AI Studio key).
async function cleanImage(dataUrl) {
  const [mime, b64] = dataUrlToParts(dataUrl);
  const d = await gemini(IMAGE_MODEL, {
    contents: [{ parts: [
      { text: 'Keep the exact same clothing item, remove the background completely and place it on a clean solid soft pink (#f7e8ec) studio background. No text, no people.' },
      { inline_data: { mime_type: mime, data: b64 } },
    ] }],
    generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
  });
  return imageOf(d);
}

function imageOf(d) {
  for (const p of (d.candidates?.[0]?.content?.parts || [])) {
    if (p.inlineData) return `data:${p.inlineData.mimeType};base64,${p.inlineData.data}`;
  }
  throw Object.assign(new Error('The AI returned no image'), { code: 'no_image' });
}
function dataUrlToParts(u) {
  const m = /^data:([^;]+);base64,(.+)$/.exec(u || '');
  if (!m) throw Object.assign(new Error('image must be a data URL'), { code: 'bad_image' });
  return [m[1], m[2]];
}

module.exports = { tagItem, suggestOutfit, genImage, cleanImage, hasKey: !!KEY };
