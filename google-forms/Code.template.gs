// Generated for AuraMC. Creates four Google Forms and a private submit-to-email trigger.
// This script never reads the Gmail inbox and sends submissions only to this address.
const AURA_RECIPIENT = 'help.graze@gmail.com';
const AURA_ROLES = __ROLES__;
const AURA_COMMON = __COMMON__;
const AURA_FINAL = __FINAL__;

function setupAuraApplications() {
  const props = PropertiesService.getScriptProperties();
  const config = {};
  Object.keys(AURA_ROLES).forEach(function(key) {
    const role = AURA_ROLES[key];
    const property = 'aura_form_' + key;
    const existing = props.getProperty(property);
    const form = existing ? FormApp.openById(existing) : FormApp.create('AuraMC — ' + role.label, false);
    if (!existing) props.setProperty(property, form.getId());
    form.setDescription(role.description + '\n\nInden du søger:\n• ' + role.requirements.join('\n• ') + '\n\nDin ansøgning gemmes i Google Forms og sendes til ' + AURA_RECIPIENT + ', så AuraMC kan behandle den og kontakte dig på Discord. Skriv ikke adgangskoder, din adresse eller andre private oplysninger.');
    form.setConfirmationMessage('Din ansøgning er gemt. Vi læser den igennem og kontakter dig på Discord, hvis vi vil gå videre.');
    form.setPublishingSummary(false);
    form.setAllowResponseEdits(false);
    form.setLimitOneResponsePerUser(false);
    form.setCollectEmail(false);
    form.setShowLinkToRespondAgain(false);
    form.setProgressBar(true);
    ensureAuraHeading(form, 'Om dig');
    AURA_COMMON.forEach(function(q) { ensureAuraQuestion(form, q, key); });
    ensureAuraHeading(form, role.label);
    role.questions.forEach(function(q) { ensureAuraQuestion(form, q, key); });
    ensureAuraHeading(form, 'Inden du sender');
    AURA_FINAL.forEach(function(q) { ensureAuraQuestion(form, q, key); });
    const installed = ScriptApp.getProjectTriggers().some(function(t) {
      return t.getHandlerFunction() === 'sendAuraApplication' && t.getTriggerSourceId() === form.getId();
    });
    if (!installed) ScriptApp.newTrigger('sendAuraApplication').forForm(form).onFormSubmit().create();
    // Publish only after all questions and the mail trigger have been installed.
    if (form.supportsAdvancedResponderPermissions()) form.setPublished(true);
    form.setAcceptingResponses(true);
    config[key] = form.getPublishedUrl();
  });
  console.log('OFFENTLIGE FORMULARLINKS — send denne JSON tilbage til hjemmesideopsætningen:');
  console.log(JSON.stringify(config, null, 2));
  return config;
}
function ensureAuraHeading(form, title) {
  const present = form.getItems().some(function(item) { return item.getTitle() === title && item.getType() === FormApp.ItemType.SECTION_HEADER; });
  if (!present) form.addSectionHeaderItem().setTitle(title);
}
function ensureAuraQuestion(form, question, key) {
  // Re-running setup does not duplicate questions or delete submitted answers.
  const exists = form.getItems().some(function(item) { return item.getTitle() === question.title && item.getType() !== FormApp.ItemType.SECTION_HEADER; });
  if (exists) return;
  let item;
  if (question.type === 'paragraph') {
    item = form.addParagraphTextItem();
    item.setValidation(FormApp.createParagraphTextValidation().requireTextLengthLessThanOrEqualTo(6000).setHelpText('Skriv højst 6000 tegn.').build());
  } else if (question.type === 'choice') {
    item = form.addMultipleChoiceItem().setChoiceValues(question.choices);
  } else if (question.type === 'checkbox') {
    item = form.addCheckboxItem().setChoiceValues(question.choices);
    item.setValidation(FormApp.createCheckboxValidation().requireSelectExactly(question.choices.length).setHelpText('Sæt kryds ved punkterne, før du sender.').build());
  } else {
    item = form.addTextItem();
    if (question.type === 'minecraft') item.setValidation(FormApp.createTextValidation().requireTextMatchesPattern('^[A-Za-z0-9_]{1,16}$').setHelpText('Skriv et gyldigt Minecraft-navn på højst 16 tegn.').build());
    else if (question.type === 'age') item.setValidation(FormApp.createTextValidation().requireTextMatchesPattern(key === 'bygger' ? '^(1[3-9]|[2-9][0-9]|1[01][0-9]|120)$' : '^([1-9]|[1-9][0-9]|1[01][0-9]|120)$').setHelpText(key === 'bygger' ? 'Du skal være fyldt 13 år for at søge som bygger.' : 'Skriv din alder som et helt tal.').build());
    else item.setValidation(FormApp.createTextValidation().requireTextLengthLessThanOrEqualTo(200).setHelpText('Skriv højst 200 tegn.').build());
  }
  item.setTitle(question.title).setRequired(question.required !== false);
  if (question.help) item.setHelpText(question.help);
}
function sendAuraApplication(event) {
  if (!event || !event.response || !event.source) throw new Error('Denne funktion køres af formularens indsendelses-trigger. Kør setupAuraApplications ved opsætning.');
  const props = PropertiesService.getScriptProperties();
  const key = Object.keys(AURA_ROLES).find(function(role) { return props.getProperty('aura_form_' + role) === event.source.getId(); });
  if (!key) throw new Error('Formularen tilhører ikke AuraMC-opsætningen.');
  const response = event.response;
  const answers = response.getItemResponses().map(function(answer) {
    const value = answer.getResponse();
    return answer.getItem().getTitle() + '\n' + (Array.isArray(value) ? value.join('\n') : String(value));
  });
  const minecraft = response.getItemResponses().find(function(answer) { return answer.getItem().getTitle() === 'Dit Minecraft-navn'; });
  const player = minecraft ? String(minecraft.getResponse()).replace(/[\r\n]/g, '').slice(0,16) : 'Ny ansøger';
  const timestamp = Utilities.formatDate(response.getTimestamp(), 'Europe/Copenhagen', 'dd.MM.yyyy HH:mm');
  const message = 'Ny ansøgning til AuraMC\nRolle: ' + AURA_ROLES[key].title + '\nModtaget: ' + timestamp + '\nReference: ' + response.getId() + '\n\n' + answers.join('\n\n────────────────────\n\n');
  MailApp.sendEmail({to: AURA_RECIPIENT, subject: '[AuraMC] ' + AURA_ROLES[key].label + ' — ' + player, body: message, name: 'AuraMC ansøgninger'});
  // The original answer remains in Forms even if a mail quota or delivery error occurs.
}
