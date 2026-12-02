import { localDateString, stepErrors, validateAll, validateStep } from '../lib/validate.js';

// The browser posts this form (it does not use fetch). FormSubmit only sends the
// customer confirmation on a normal submit with its spam check left on.
// Tests must intercept formsubmit.co and must not deliver a real submission.

export function readValues(form) {
  const data = new FormData(form);
  return {
    name: data.get('Name') || '',
    phone: data.get('Phone') || '',
    email: data.get('email') || '',
    contact: data.get('Preferred contact') || '',
    year: data.get('Vehicle year') || '',
    make: data.get('Vehicle make') || '',
    model: data.get('Vehicle model') || '',
    mileage: data.get('Mileage') || '',
    vin: data.get('VIN') || '',
    services: data.getAll('Services').map(String),
    problem: data.get('Problem') || '',
    address: data.get('Service address') || '',
    drivable: data.get('Drivable') || '',
    date: data.get('Preferred date') || '',
    time: data.get('Time window') || '',
    honey: data.get('_honey') || '',
  };
}

function getCtx(form) {
  return {
    today: new Date(),
    contactMethods: JSON.parse(form.dataset.contactMethods),
    drivableOptions: JSON.parse(form.dataset.drivableOptions),
    timeWindows: JSON.parse(form.dataset.timeWindows),
  };
}

function showErrors(form, errors) {
  form.querySelectorAll('[data-error]').forEach((el) => {
    el.hidden = true;
    el.textContent = '';
  });
  form.querySelectorAll('[aria-invalid="true"]').forEach((el) => el.removeAttribute('aria-invalid'));

  const alert = form.querySelector('[data-alert]');
  const keys = Object.keys(errors);
  if (!keys.length) {
    alert.hidden = true;
    alert.replaceChildren();
    return;
  }

  alert.hidden = false;
  const intro = document.createElement('p');
  intro.textContent = 'Please fix this before continuing:';
  const list = document.createElement('ul');
  for (const key of keys) {
    const item = document.createElement('li');
    item.textContent = errors[key];
    list.append(item);
    const message = form.querySelector(`[data-error="${key}"]`);
    if (message) {
      message.hidden = false;
      message.textContent = errors[key];
    }
    form.querySelectorAll(`[data-field="${key}"]`).forEach((el) => el.setAttribute('aria-invalid', 'true'));
    form.querySelector(`[data-field-group="${key}"]`)?.setAttribute('aria-invalid', 'true');
  }
  alert.replaceChildren(intro, list);
}

function focusKey(form, key) {
  if (!key) {
    form.querySelector('[data-alert]')?.focus();
    return;
  }
  const group = form.querySelector(`[data-field-group="${key}"]`);
  const target = group?.querySelector('[data-field]') || form.querySelector(`[data-field="${key}"]`);
  target?.focus();
}

function fillSummary(form) {
  const values = readValues(form);
  const wrap = form.querySelector('[data-summary-wrap]');
  const list = form.querySelector('[data-summary]');
  if (!wrap || !list) return;
  const vehicle = [values.year, values.make, values.model].map((part) => String(part).trim()).filter(Boolean).join(' ');
  const when = [values.date, values.time].map((part) => String(part).trim()).filter(Boolean).join(' · ');
  const rows = [
    ['Name', values.name],
    ['Phone', values.phone],
    ['Email', values.email],
    ['Contact', values.contact],
    ['Vehicle', vehicle],
    ['Mileage', String(values.mileage).trim() || 'Not provided'],
    ['VIN', String(values.vin).trim() || 'Not provided'],
    ['Services', values.services.join(', ')],
    ['Problem', values.problem],
    ['Where', values.address],
    ['Drives', values.drivable],
    ['When', when],
  ];
  list.replaceChildren();
  for (const [label, value] of rows) {
    const row = document.createElement('div');
    const term = document.createElement('dt');
    term.textContent = label;
    const detail = document.createElement('dd');
    detail.textContent = String(value || 'Not given').trim() || 'Not given';
    row.append(term, detail);
    list.append(row);
  }
  wrap.hidden = false;
}

function goTo(form, step, { focus = false } = {}) {
  const panels = [...form.querySelectorAll('[data-step]')];
  const nextStep = Math.max(0, Math.min(step, panels.length - 1));
  panels.forEach((panel, index) => panel.classList.toggle('is-active', index === nextStep));
  form.dataset.currentStep = String(nextStep);
  form.querySelector('[data-back]').hidden = nextStep === 0;
  form.querySelector('[data-next]').hidden = nextStep === panels.length - 1;
  form.querySelector('[data-submit]').classList.toggle('is-shown', nextStep === panels.length - 1);
  const bar = form.querySelector('[data-progress]');
  if (bar) bar.style.width = `${((nextStep + 1) / panels.length) * 100}%`;
  const summary = form.querySelector('[data-summary-wrap]');
  if (summary && nextStep !== panels.length - 1) summary.hidden = true;
  if (nextStep === panels.length - 1) fillSummary(form);
  if (focus) panels[nextStep].querySelector('[data-step-title]')?.focus();
}

function showLocalSuccess(form) {
  form.querySelectorAll('[data-step], .form-nav, .progress, .fine-print, [data-alert]').forEach((el) => {
    el.hidden = true;
  });
  const panel = form.querySelector('[data-local-success]');
  panel.hidden = false;
  panel.querySelector('h3')?.focus();
}

export function initForm(form) {
  if (!form || form.dataset.ready === 'true') return;
  try {
    JSON.parse(form.dataset.contactMethods);
    JSON.parse(form.dataset.drivableOptions);
    JSON.parse(form.dataset.timeWindows);
  } catch {
    document.documentElement.classList.remove('js');
    return;
  }

  form.dataset.ready = 'true';
  form.noValidate = true;
  const dateInput = form.querySelector('[data-field="date"]');
  if (dateInput) dateInput.min = localDateString(new Date());

  const onEdit = (event) => {
    const key = event.target?.getAttribute?.('data-field');
    if (!key) return;
    const message = form.querySelector(`[data-error="${key}"]`);
    if (message) {
      message.hidden = true;
      message.textContent = '';
    }
    form.querySelectorAll(`[data-field="${key}"]`).forEach((el) => el.removeAttribute('aria-invalid'));
    form.querySelector(`[data-field-group="${key}"]`)?.removeAttribute('aria-invalid');
    form.querySelector('[data-alert]').hidden = true;
  };

  form.addEventListener('input', onEdit);
  form.addEventListener('change', onEdit);
  form.querySelector('[data-next]').addEventListener('click', () => {
    const step = Number(form.dataset.currentStep || 0);
    const result = validateStep(step, readValues(form), getCtx(form));
    if (!result.ok) {
      showErrors(form, result.errors);
      focusKey(form, result.firstKey);
      return;
    }
    showErrors(form, {});
    goTo(form, step + 1, { focus: true });
  });
  form.querySelector('[data-back]').addEventListener('click', () => {
    showErrors(form, {});
    goTo(form, Number(form.dataset.currentStep || 0) - 1, { focus: true });
  });

  form.addEventListener('submit', (event) => {
    const step = Number(form.dataset.currentStep || 0);
    const total = form.querySelectorAll('[data-step]').length;
    if (step < total - 1) {
      event.preventDefault();
      form.querySelector('[data-next]').click();
      return;
    }

    const values = readValues(form);
    if (String(values.honey).trim()) {
      event.preventDefault();
      showLocalSuccess(form);
      return;
    }

    const result = validateAll(values, getCtx(form));
    if (!result.ok) {
      event.preventDefault();
      goTo(form, result.firstStep);
      showErrors(form, stepErrors(result.errors, result.firstStep));
      focusKey(form, result.firstKey);
      return;
    }

    if (form.dataset.submitting === 'true') {
      event.preventDefault();
      return;
    }
    form.dataset.submitting = 'true';

    const email = String(values.email).trim();
    const name = String(values.name).trim().replace(/[\r\n]+/g, ' ').slice(0, 80);
    const reply = form.querySelector('[name="_replyto"]');
    const subject = form.querySelector('[name="_subject"]');
    if (reply) reply.value = email;
    if (subject) subject.value = `New service request from ${name}, AT Mobile Mechanics`;
    const submit = form.querySelector('[data-submit]');
    if (submit) submit.textContent = 'Sending…';
    form.querySelector('[data-submit-error]')?.setAttribute('hidden', '');
  });

  const resetSubmit = () => {
    form.dataset.submitting = 'false';
    const submit = form.querySelector('[data-submit]');
    if (submit) submit.textContent = 'Request Service';
  };

  window.addEventListener('pageshow', (event) => {
    resetSubmit();
    if (event.persisted) {
      const submitError = form.querySelector('[data-submit-error]');
      if (submitError) submitError.hidden = false;
    }
  });

  goTo(form, 0);
}
