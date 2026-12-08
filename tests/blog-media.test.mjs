import assert from 'node:assert/strict';
import test from 'node:test';
import {renderBlogBody, usedBlogMedia, validateBlogMedia} from '../src/blog-media.js';

const image = {id:'12345678-0000-4000-8000-000000000001', type:'image', source:'data:image/png;base64,AA==', label:'Class <photo>'};
const video = {id:'12345678-0000-4000-8000-000000000002', type:'video', source:'https://example.com/watch?a=1&b=2', label:'Watch the event'};
const at = item => `[[media:${item.id}]]`;
const escape = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const render = (body, media) => renderBlogBody(body, media, escape, escape);

test('blog media renders between paragraphs and escapes captions and URLs', () => {
 validateBlogMedia([image, video]);
 assert.match(render(`Before\n${at(image)}\nAfter`, [image]), /^Before\n<figure.*Class &lt;photo>.*<\/figure>\nAfter$/s);
 assert.match(render(at(video), [video]), /href="https:\/\/example\.com\/watch\?a=1&amp;b=2"/);
});

test('unused media is removed while placements in both languages are retained', () => {
 assert.deepEqual(usedBlogMedia([image, video], at(image), at(video)), [image, video]);
 assert.deepEqual(usedBlogMedia([image, video], 'Revised text', at(video)), [video]);
});

test('older posts remain readable and unsafe sources are rejected', () => {
 validateBlogMedia(undefined);
 assert.equal(render('Earlier post', undefined), 'Earlier post');
 assert.throws(() => validateBlogMedia([{...video, source:'javascript:void(0)'}]));
 assert.throws(() => validateBlogMedia([{...image, source:'data:image/svg+xml;base64,AA=='}]));
 assert.throws(() => validateBlogMedia([image, image]));
});

test('new photos and video links can be saved without labels', () => {
 const photo = {...image, label:undefined};
 const clip = {...video, label:undefined};
 validateBlogMedia([photo, clip]);
 const body = render(`${at(photo)}\n${at(clip)}`, [photo, clip]);
 assert.match(body, /<img[^>]+alt=""/);
 assert.doesNotMatch(body, /figcaption/);
 assert.match(body, />https:\/\/example\.com\/watch\?a=1&amp;b=2<\/a>/);
});

test('only recognised YouTube video links render an inline player', () => {
 const id = 'dQw4w9WgXcQ';
 for (const source of [
  `https://www.youtube.com/watch?v=${id}&t=10`,
  `https://youtu.be/${id}?si=123`,
  `https://www.youtube.com/shorts/${id}`,
  `https://www.youtube.com/live/${id}`,
 ]) {
  const preview = render(at(video), [{...video, source}]);
  assert.ok(preview.includes(`https://www.youtube-nocookie.com/embed/${id}`));
  assert.match(preview, /<iframe/);
  assert.doesNotMatch(preview, /<a /);
 }
 for (const source of [
  `https://www.youtube.com.example.org/watch?v=${id}`,
  'https://youtu.be/invalid',
 ]) {
  const link = render(at(video), [{...video, source}]);
  assert.doesNotMatch(link, /<iframe/);
  assert.match(link, /target="_blank"/);
 }
});
