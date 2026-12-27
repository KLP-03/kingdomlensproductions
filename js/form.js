{
  const form = document.getElementById('project');
  const needs = [...form.querySelectorAll('[name="needs[]"]')];
  const eventBox = document.getElementById('need-event');
  const eventRow = document.getElementById('event');
  const error = document.getElementById('need-error');
  const send = form.querySelector('button[type=submit]');
  const status = document.createElement('p');
  status.className = 'sending';
  status.setAttribute('role', 'status');
  send.after(status);

  // Event questions only show when event coverage is chosen
  const showEvent = () => {
    eventRow.hidden = !eventBox.checked;
    eventRow.querySelectorAll('input').forEach(i => { i.disabled = eventRow.hidden; });
  };

  // A link like /start/?need=Event+coverage arrives with that box ticked
  const wanted = new URLSearchParams(location.search).getAll('need');
  needs.forEach(n => { if (wanted.includes(n.value)) n.checked = true; });
  showEvent();

  // A link like /start/?offer=The+Launch+Pack says which offer they came from
  const offer = (new URLSearchParams(location.search).get('offer') || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (offer) {
    const field = document.getElementById('offer-name'), note = document.getElementById('asking');
    field.value = offer;
    field.disabled = false;
    note.querySelector('strong').textContent = offer;
    note.hidden = false;
  }

  form.addEventListener('change', e => {
    if (!needs.includes(e.target)) return;
    showEvent();
    if (needs.some(n => n.checked)) error.hidden = true;
  });

  form.addEventListener('submit', e => {
    if (!needs.some(n => n.checked)) {
      e.preventDefault();
      error.hidden = false;
      needs[0].focus();
      return;
    }
    // Each lead gets its own subject line, so Gmail doesn't stack them together
    const who = ['name', 'business'].map(id => document.getElementById(id).value.replace(/\s+/g, ' ').trim().slice(0, 60)).filter(Boolean).join(', ');
    if (who) form.querySelector('[name=subject]').value = (offer ? 'Offer request (' + offer + '): ' : 'New project request: ') + who;
    send.classList.add('busy');
    status.textContent = 'Sending your project...';
  });

  // Reset the button if someone comes back with the browser's back button
  addEventListener('pageshow', () => { send.classList.remove('busy'); status.textContent = ''; showEvent(); });
}
