const storyId = '[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}';
export const storyRoute = new RegExp(`^story/(${storyId})$`, 'i');
export const validStoryId = new RegExp(`^${storyId}$`, 'i');
export const escapeStoryHtml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function storyPhoto(post) {
 return Array.isArray(post.media) ? post.media.find(item => item?.type === 'image' && typeof item.source === 'string' && /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(item.source)) : undefined;
}

export function storyHead(post, url, image) {
 const title = String(post.title || post.titleFr || 'School news');
 const description = String(post.body || post.bodyFr || '').replace(/\[\[media:[^\]]+\]\]/g, '').replace(/\*\*|^#{1,6} /gm, '').replace(/\s+/g,' ').trim().slice(0, 200) || 'News from Government High School Mbonjo Limbe.';
 const meta = (attr, key, content) => `<meta ${attr}="${key}" content="${escapeStoryHtml(content)}">`;
 return [
  `<title>${escapeStoryHtml(title)} | GHS Mbonjo Limbe</title>`,
  `<link rel="canonical" href="${escapeStoryHtml(url)}">`,
  meta('name','description',description),
  meta('property','og:type','article'),
  meta('property','og:site_name','GHS Mbonjo Limbe'),
  ...Object.entries({title,description,url,image}).flatMap(([key,value]) => [
   meta('property',`og:${key}`,value),
   ...(key === 'url' ? [] : [meta('name',`twitter:${key}`,value)])
  ]),
  meta('name','twitter:card','summary_large_image')
 ].join('');
}
