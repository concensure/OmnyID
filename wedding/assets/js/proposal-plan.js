(function () {
  'use strict';

  var form = document.querySelector('[data-proposal-plan]');
  if (!form) return;

  var storageKey = 'omnyid.proposal-plan.v1';
  var handoffKey = 'omnyid.proposal-handoff.v1';
  var status = document.querySelector('[data-proposal-save-status]');
  var result = document.querySelector('[data-proposal-result]');
  var rowLimit = 5;

  function setStatus(message) {
    if (status) status.textContent = message;
  }

  function planValues() {
    var values = {};
    Array.prototype.forEach.call(form.elements, function (field) {
      if (!field.name || field.type === 'button' || field.type === 'submit' || field.type === 'reset') return;
      if (field.type === 'checkbox') {
        values[field.name] = field.checked;
      } else {
        values[field.name] = field.value;
      }
    });
    return values;
  }

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ version: 1, updated_at: new Date().toISOString(), values: planValues() }));
      setStatus('Saved privately in this browser.');
    } catch (error) {
      setStatus('Your plan is still on screen, but this browser could not save it.');
    }
  }

  function restore() {
    try {
      var stored = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (!stored || !stored.values) return;
      Object.keys(stored.values).forEach(function (name) {
        var field = form.elements[name];
        if (!field) return;
        if (field.type === 'checkbox') field.checked = Boolean(stored.values[name]);
        else field.value = stored.values[name];
      });
      setStatus('Your private plan is restored on this browser.');
    } catch (error) {
      setStatus('Start whenever you are ready.');
    }
  }

  function addRow(list, label) {
    var rows = list.querySelectorAll('.proposal-row');
    if (rows.length >= rowLimit) return;
    var index = rows.length + 1;
    var row = document.createElement('div');
    row.className = 'proposal-row';
    var input = document.createElement('input');
    input.type = 'text';
    input.name = list.getAttribute('data-row-name') + '-' + index;
    input.placeholder = label + ' ' + index;
    input.setAttribute('aria-label', label + ' ' + index);
    var remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', 'Remove ' + label + ' ' + index);
    remove.addEventListener('click', function () { row.remove(); save(); });
    row.appendChild(input);
    row.appendChild(remove);
    list.appendChild(row);
    input.focus();
  }

  document.querySelectorAll('[data-add-row]').forEach(function (button) {
    button.addEventListener('click', function () {
      var list = document.querySelector(button.getAttribute('data-add-row'));
      if (list) addRow(list, button.getAttribute('data-row-label') || 'Item');
    });
  });

  form.addEventListener('input', save);
  form.addEventListener('change', save);
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    save();
    var values = planValues();
    // The handoff deliberately omits the ring/proposal budget, names, notes and contact list.
    var handoff = {
      version: 1,
      prepared_at: new Date().toISOString(),
      proposal_window: values['proposal-window'] || '',
      location_count: Object.keys(values).filter(function (key) { return /^location-\d+$/.test(key) && values[key]; }).length,
      photographer_planned: Boolean(values['photographer-plan']),
      backup_planned: Boolean(values['backup-plan']),
      checklist_complete: Object.keys(values).filter(function (key) { return /^check-/.test(key); }).every(function (key) { return values[key] === true; })
    };
    try { localStorage.setItem(handoffKey, JSON.stringify(handoff)); } catch (error) { /* the success state is still useful */ }
    if (result) {
      result.hidden = false;
      result.focus();
      result.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
    }
  });

  document.querySelector('[data-proposal-reset]').addEventListener('click', function () {
    if (!window.confirm('Clear this proposal plan from this browser?')) return;
    form.reset();
    try { localStorage.removeItem(storageKey); localStorage.removeItem(handoffKey); } catch (error) { /* no stored data to remove */ }
    setStatus('Plan cleared from this browser.');
    if (result) result.hidden = true;
  });

  restore();
})();
