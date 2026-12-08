export function publicationWriter(kind,t){
 const article=['post','event'].includes(kind);
 return `<details class="panel">
  <summary>${t('Write with AI','Rédiger avec l’IA')}</summary>
  <label>${t('Topic or facts to include','Sujet ou faits à inclure')}<textarea data-publication-notes rows="4" maxlength="5000"></textarea></label>
  ${kind==='textbook'?'':`<label>${t('Language','Langue')}<select data-publication-language><option value="en">English</option><option value="fr">Français</option></select></label>`}
  <div class="actions">
   <button type="button" class="secondary" data-action="publication-ai" data-field="title">${t('Suggest a heading','Suggérer un titre')}</button>
   ${article?`<button type="button" class="secondary" data-action="publication-ai" data-field="body">${t('Draft the text','Rédiger le texte')}</button>`:''}
  </div>
  <p data-publication-status role="status"></p>
  <div data-publication-review hidden>
   <label>${t('Review or edit the suggestion','Relire ou modifier la suggestion')}<textarea data-publication-result rows="5"></textarea></label>
   <button type="button" class="secondary" data-action="publication-ai-insert">${t('Use suggestion','Utiliser la suggestion')}</button>
  </div>
 </details>`;
}

export async function runPublicationWriter(button,{api,t}){
 const form=button.form, panel=button.closest('details');
 const status=panel.querySelector('[data-publication-status]');
 const review=panel.querySelector('[data-publication-review]');
 const result=panel.querySelector('[data-publication-result]');
 if(button.dataset.action==='publication-ai-insert'){
  const target=form.elements[result.dataset.field];
  const draft=result.value.trim();
  if(!target||!draft)return;
  if(target.tagName==='TEXTAREA')target.value=[target.value,draft].filter(Boolean).join('\n\n');
  else target.value=draft.replace(/\s+/g,' ');
  target.focus();
  review.hidden=true;
  return;
 }
 const language=panel.querySelector('[data-publication-language]')?.value||'en';
 const field=button.dataset.field, suffix=language==='fr'?'Fr':'';
 const notes=panel.querySelector('[data-publication-notes]').value.trim();
 const heading=form.elements['title'+suffix]?.value.trim()||form.elements.title.value.trim();
 const currentText=form.elements['body'+suffix]?.value.replace(/\[\[media:[^\]]+\]\]/g,'').trim();
 const facts=[notes,heading,currentText,form.elements.date?.value,form.elements.time?.value,form.elements.location?.value,form.elements.category?.value].filter(Boolean).join('\n');
 if(!notes&&!heading&&!currentText){status.textContent=t('Enter a topic or a few facts first.','Saisissez d’abord un sujet ou quelques faits.');return;}
 const controls=panel.querySelectorAll('[data-action="publication-ai"]');
 controls.forEach(control=>control.disabled=true);
 status.textContent=t('Writing suggestion…','Rédaction en cours…');
 review.hidden=true;
 try{
  const task=field==='title'?'Suggest a single concise title on one line.':'Write concise publication text. Return the body only, without a title.';
  const {text}=await api('ai',{language,prompt:`School publication type: ${form.dataset.kind}. ${task} Use only these supplied facts:\n${facts.slice(0,7600)}`});
  if(!text?.trim())throw Error(t('The AI returned no text.','L’IA n’a renvoyé aucun texte.'));
  result.value=text.trim();
  result.dataset.field=field+suffix;
  review.hidden=false;
  status.textContent=field==='body'?t('Using this suggestion adds it to the end of the text.','La suggestion sera ajoutée à la fin du texte.'):'';
 }catch(error){status.textContent=error.message;}
 finally{controls.forEach(control=>control.disabled=false);}
}
