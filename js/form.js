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

  // Videos picked on the portfolio page travel with the form
  try {
    const picks = Object.values(JSON.parse(localStorage.getItem('picks') || '{}')).filter(t => typeof t === 'string');
    if (picks.length) {
      document.getElementById('liked').value = picks.join('; ').slice(0, 1000);
      const note = form.querySelector('.liked');
      note.textContent = 'We\'ll also see the videos you picked: ' + picks.join(', ') + '.';
      note.hidden = false;
    }
  } catch { /* storage is off */ }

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
    send.classList.add('busy');
    status.textContent = 'Sending your project...';
  });

  // Reset the button if someone comes back with the browser's back button
  addEventListener('pageshow', () => { send.classList.remove('busy'); status.textContent = ''; showEvent(); });
}
