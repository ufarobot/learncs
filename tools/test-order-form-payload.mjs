import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const mainJsPath = new URL('../assets/main.js', import.meta.url);
const mainJs = readFileSync(mainJsPath, 'utf8');
const helperEnd = mainJs.indexOf('\n\n(() => {');

assert.notEqual(helperEnd, -1, 'order-form serializer prelude is present');

const sandbox = { window: {} };
vm.runInNewContext(mainJs.slice(0, helperEnd), sandbox, {
  filename: 'assets/main.js',
});

const serializeOrderForm = vm.runInNewContext('serializeOrderForm', sandbox);

assert.equal(typeof serializeOrderForm, 'function');

const context = {
  page: 'http://127.0.0.1:8123/?utm_source=local-test#order',
  clientId: 'local-client',
  audience: 'prospect',
  leadId: 'local-lead',
  attribution: {
    utmSource: 'local-test',
    utmMedium: 'codex',
    utmCampaign: 'contact-method',
    utmContent: '',
    utmTerm: '',
    referrer: '',
  },
};

const normalize = (value) => JSON.parse(JSON.stringify(value));

for (const contactMethod of [
  'Telegram',
  'MAX',
  'WhatsApp',
  'звонок по телефону',
  'SMS',
  'Электронная почта',
]) {
  test(`serializes contact method: ${contactMethod}`, () => {
    const data = new FormData();
    data.set('name', '  Тест  ');
    data.set('contact', '  @test  ');
    data.set('contactMethod', contactMethod);

    assert.deepEqual(normalize(serializeOrderForm(data, context)), {
      name: 'Тест',
      contact: '@test',
      contactMethod,
      contactMethods: [contactMethod],
      page: context.page,
      comment: `Удобные способы связи: ${contactMethod}`,
      clientId: context.clientId,
      audience: context.audience,
      leadId: context.leadId,
      ...context.attribution,
    });
  });
}

test('serializes multiple contact methods', () => {
  const data = new FormData();
  data.set('name', 'Тест');
  data.set('contact', '@test');
  data.append('contactMethod', 'Telegram');
  data.append('contactMethod', 'MAX');

  const payload = normalize(serializeOrderForm(data, context));

  assert.equal(payload.contactMethod, 'Telegram, MAX');
  assert.deepEqual(payload.contactMethods, ['Telegram', 'MAX']);
  assert.equal(payload.comment, 'Удобные способы связи: Telegram, MAX');
});

test('keeps an old payload without contactMethod compatible', () => {
  const data = new FormData();
  data.set('name', 'Тест');
  data.set('contact', '@test');

  const payload = normalize(serializeOrderForm(data, context));

  assert.equal(payload.contactMethod, '');
  assert.deepEqual(payload.contactMethods, []);
  assert.equal(payload.comment, '');
});

const contactError = vm.runInNewContext('orderContactError', sandbox);
const telephone = '+1 (202) 555-0144';
const channels = ['Telegram', 'MAX', 'SMS', 'WhatsApp', 'звонок по телефону'];
const mail = 'form-check@example.invalid';
test('one formatted phone covers all the selected phone channels', () => {
  assert.equal(contactError(telephone, channels), '');
  assert.equal(contactError('8 000 000-00-00', channels), '');
  assert.equal(contactError(telephone + ', ' + mail, [...channels, 'Электронная почта']), '');
});
test('profiles can be used without exposing a phone number', () => {
  assert.equal(contactError('@example_test', ['Telegram']), '');
  assert.equal(contactError('https://t.me/example_test', ['Telegram']), '');
  assert.equal(contactError('https://max.ru/u/example_test', ['MAX']), '');
  assert.equal(contactError('@example_test, https://max.ru/u/example_test', ['Telegram', 'MAX']), '');
});
test('mail is a valid standalone method, and cannot replace a phone or a profile', () => {
  assert.equal(contactError(mail, ['Электронная почта']), '');
  for (const channel of channels) assert.ok(contactError(mail, [channel]));
  assert.ok(contactError('not-an-email', ['Электронная почта']));
  assert.ok(contactError('@example_test', ['Telegram', 'SMS']));
  assert.ok(contactError('t.me/example_test', ['MAX']));
  assert.ok(contactError(telephone, ['Электронная почта', 'WhatsApp']));
});
