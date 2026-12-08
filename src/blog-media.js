const marker = /^\[\[media:([\da-f-]{36})\]\][ \t]*$/gm;
const imageSource = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
const mediaId = /^[\da-f-]{36}$/;

export const maxBlogMedia = 12;
export const maxBlogMediaBytes = 3_000_000;

export function videoLink(value) {
 if (typeof value !== 'string' || value.length > 2000) return '';
 try {
  const url = new URL(value);
  return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
 } catch {
  return '';
 }
}

export function usedBlogMedia(media, ...bodies) {
 const ids = new Set(bodies.flatMap(body => [...String(body || '').matchAll(marker)].map(match => match[1])));
 return media.filter(item => ids.has(item.id));
}

export function validateBlogMedia(media) {
 if (media === undefined) return;
 if (!Array.isArray(media) || media.length > maxBlogMedia) throw Error('Use up to 12 media items per post.');
 const ids = new Set();
 for (const item of media) {
  if (!item || typeof item.id !== 'string' || !mediaId.test(item.id) || ids.has(item.id) ||
      (item.label !== undefined && (typeof item.label !== 'string' || item.label.length > 240)) ||
      typeof item.source !== 'string' ||
      !(item.type === 'image' ? imageSource.test(item.source) : item.type === 'video' && videoLink(item.source))) {
   throw Error('Invalid post media. Add a JPEG, PNG or WebP image, or an HTTPS video link.');
  }
  ids.add(item.id);
 }
 if (JSON.stringify(media).length > maxBlogMediaBytes) throw Error('The post media is too large. Use smaller photos.');
}

export function renderBlogBody(body, media, readableArticle, escape) {
 const items = new Map((media || []).map(item => [item.id, item]));
 const parts = [];
 let start = 0;
 for (const match of body.matchAll(marker)) {
  const item = items.get(match[1]);
  const href = item?.type === 'video' && videoLink(item.source);
  const photo = item?.type === 'image' && imageSource.test(item.source);
  if (!photo && !href) continue;
  parts.push(readableArticle(body.slice(start, match.index)));
  const label = escape(item.label || '');
  parts.push(photo
   ? `<figure class="blog-media"><img src="${escape(item.source)}" alt="${label}" loading="lazy">${label ? `<figcaption>${label}</figcaption>` : ''}</figure>`
   : `<p class="blog-media"><a href="${escape(href)}" target="_blank" rel="noopener noreferrer">${label || escape(href)}</a></p>`);
  start = match.index + match[0].length;
 }
 parts.push(readableArticle(body.slice(start)));
 return parts.join('');
}
