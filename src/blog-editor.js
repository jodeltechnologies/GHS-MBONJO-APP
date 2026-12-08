import {renderBlogBody, usedBlogMedia, validateBlogMedia, videoLink} from './blog-media.js';

const edits = new WeakMap();

export function blogMediaFields(t) {
 return `<fieldset class="blog-media-tools">
  <legend>${t('Post media','Médias de l’article')}</legend>
  <p>${t('Click where the media should appear in the English or French text, then add it below. Move or delete its marker to change the placement.','Cliquez dans le texte anglais ou français à l’endroit voulu, puis ajoutez le média. Déplacez ou supprimez son repère pour modifier sa position.')}</p>
  <div class="form-grid">
   <label>${t('Photo description or video title','Description de la photo ou titre de la vidéo')}<input data-blog-label maxlength="240"></label>
   <label>${t('Photo (JPEG, PNG or WebP, up to 1 MB)','Photo (JPEG, PNG ou WebP, 1 Mo maximum)')}<input type="file" data-blog-photo accept="image/jpeg,image/png,image/webp"></label>
   <label>${t('Video link (HTTPS)','Lien vidéo (HTTPS)')}<input data-blog-video inputmode="url"></label>
  </div>
  <div class="actions">
   <button type="button" class="secondary" data-blog-add="image">${t('Insert photo','Insérer la photo')}</button>
   <button type="button" class="secondary" data-blog-add="video">${t('Insert video link','Insérer le lien vidéo')}</button>
   <button type="button" class="secondary" data-blog-preview>${t('Preview selected language','Aperçu de la langue sélectionnée')}</button>
  </div>
  <p data-blog-message role="status"></p>
  <div data-blog-preview-body class="prose" hidden></div>
 </fieldset>`;
}

export function blogMediaForSave(form, data) {
 return usedBlogMedia(edits.get(form) || [], data.body, data.bodyFr);
}

export function bindBlogEditor(form, savedMedia, {t, readImage, readableArticle, escape}) {
 let media = savedMedia || [];
 edits.set(form, media);
 const english = form.elements.body;
 const french = form.elements.bodyFr;
 let body = english;
 let busy = false;
 const message = form.querySelector('[data-blog-message]');
 const preview = form.querySelector('[data-blog-preview-body]');
 const tools = form.querySelector('.blog-media-tools');
 const submit = form.querySelector('button:not([type])');

 for (const field of [english, french]) {
  field.addEventListener('focus', () => {
   body = field;
   message.textContent = field === english ? t('Placement in English text','Placement dans le texte anglais') : t('Placement in French text','Placement dans le texte français');
  });
  field.addEventListener('input', () => { preview.hidden = true; });
 }

 tools.addEventListener('click', async event => {
  const button = event.target.closest('button');
  if (!button || busy) return;
  if (button.hasAttribute('data-blog-preview')) {
   preview.innerHTML = renderBlogBody(body.value, media, readableArticle, escape);
   preview.hidden = false;
   return;
  }
  const type = button.dataset.blogAdd;
  const label = tools.querySelector('[data-blog-label]');
  const photo = tools.querySelector('[data-blog-photo]');
  const video = tools.querySelector('[data-blog-video]');
  const target = body;
  const position = target.selectionEnd;
  try {
   if (!label.value.trim()) throw Error(t('Enter a photo description or video title.','Saisissez une description de la photo ou un titre de vidéo.'));
   if (type === 'image' && !photo.files[0]) throw Error(t('Choose a photo first.','Choisissez d’abord une photo.'));
   busy = submit.disabled = button.disabled = true;
   const source = type === 'image' ? await readImage(photo.files[0]) : videoLink(video.value.trim());
   const id = crypto.randomUUID();
   const nextMedia = [...usedBlogMedia(media, english.value, french.value), {id, type, label:label.value.trim(), source}];
   validateBlogMedia(nextMedia);
   if (!form.isConnected) return;
   const before = target.value.charAt(position - 1);
   const after = target.value.charAt(position);
   target.setRangeText(`${before && before !== '\n' ? '\n' : ''}[[media:${id}]]${after !== '\n' ? '\n' : ''}`, position, position, 'end');
   media = nextMedia;
   edits.set(form, media);
   message.textContent = t('Media inserted. Use Preview to check its position.','Média inséré. Vérifiez sa position dans l’aperçu.');
   preview.hidden = true;
   label.value = photo.value = video.value = '';
  } catch (error) {
   message.textContent = error.message;
  } finally {
   busy = submit.disabled = button.disabled = false;
  }
 });
}
