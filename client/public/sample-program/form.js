const form = document.querySelector('form');
const status = document.getElementById('status');
const requestId = crypto.randomUUID();
const params = new URLSearchParams(location.search);
const button = form.querySelector('button[type=submit]');
const buttonLabel = button.textContent;

// Carry over only known choices. All fields remain editable and consent is manual.
for (const name of ['product', 'volume']) {
  const select = form.elements.namedItem(name);
  const value = params.get(name);
  if (select instanceof HTMLSelectElement && value && Array.from(select.options).some(o => o.value === value)) {
    select.value = value;
  }
}

const choice = document.getElementById('sample-choice');
if (choice) {
  const showSelection = () => {
    choice.textContent = [form.elements.product.value, form.elements.volume.value].filter(Boolean).join(' · ');
    choice.hidden = !choice.textContent;
  };
  showSelection();
  form.addEventListener('change', showSelection);
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (button.disabled || !form.reportValidity()) return;
  const data = Object.fromEntries(new FormData(form));
  data.consent = form.elements.consent.checked;
  data.request_id = requestId;
  data.campaign = (params.get('utm_source') || 'direct').slice(0, 200);
  button.disabled = true;
  button.textContent = 'Saving…';
  status.className = 'status';
  status.textContent = '';
  try {
    const response = await fetch('/api/sample-requests', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(data),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || !result?.success) {
      throw new Error(result?.error || 'We could not confirm your submission. Please try again.');
    }
    form.querySelectorAll('fieldset, .check, button, .form-note, h2').forEach(el => el.hidden = true);
    status.className = 'status success';
    status.tabIndex = -1;
    status.textContent = data.kind === 'feedback'
      ? 'Thank you. Your feedback has been received. Our team will review it and follow up if you requested help.'
      : 'Your sample request is in. Our team will review your project and contact you to confirm the product, quantity, and any shipping or delivery costs before fulfillment. No payment is due now.';
    status.focus();
  } catch (error) {
    status.className = 'status error';
    status.tabIndex = -1;
    status.textContent = error instanceof TypeError ? 'Connection interrupted. Please try again.' : error.message;
    button.disabled = false;
    button.textContent = buttonLabel;
    status.focus();
  }
});
button.disabled = false;
