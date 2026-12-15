(function () {
  'use strict';

  var form = document.querySelector('[data-binder-form]');
  if (!form) return;

  var email = form.querySelector('input[name="email"]');
  var optIn = form.querySelector('input[name="marketing_opt_in"]');
  var company = form.querySelector('input[name="company"]');
  var submit = form.querySelector('[data-binder-submit]');
  var availability = document.getElementById('binderAvailability');
  var status = document.getElementById('binderStatus');
  var ready = document.getElementById('binderReady');
  var started = false;
  submit.type = 'submit';
  submit.disabled = true;

  function track(event, props) {
    if (window.OmnyWeddingMeasure) window.OmnyWeddingMeasure.track(event, props);
  }

  function setEnabled(enabled) {
    form.hidden = !enabled;
    submit.disabled = !enabled;
    submit.setAttribute('aria-disabled', String(!enabled));
    availability.textContent = enabled
      ? 'You can also send both links to your inbox.'
      : 'Email delivery is temporarily unavailable. Both direct downloads are ready below.';
    showDownloads({});
  }

  function acquisition() {
    var query = new URLSearchParams(window.location.search);
    var width = window.innerWidth;
    return {
      utm_source: query.get('utm_source'),
      utm_medium: query.get('utm_medium'),
      utm_campaign: query.get('utm_campaign'),
      intent: query.get('intent'),
      device_class: width < 600 ? 'mobile' : (width < 1024 ? 'tablet' : 'desktop')
    };
  }

  function safePublicUrl(value, fallbackPath) {
    if (typeof value !== "string" || !value.trim()) return fallbackPath;
    try {
      var parsed = new URL(value, window.location.origin);
      if (parsed.origin !== window.location.origin) return fallbackPath;
      return parsed.href;
    } catch (error) {
      return fallbackPath;
    }
  }

  function showDownloads(body) {
    if (!ready) return;
    var downloads = body && body.downloads ? body.downloads : {};
    var fillable = ready.querySelector('[data-binder-download="fillable"]');
    var print = ready.querySelector('[data-binder-download="print"]');
    var continueLink = ready.querySelector('[data-binder-continue]');
    if (fillable) fillable.href = safePublicUrl(downloads.fillable, '/wedding/downloads/wedding-day-binder-fillable.pdf?download=1');
    if (print) print.href = safePublicUrl(downloads.print, '/wedding/downloads/wedding-day-binder-print.pdf?download=1');
    if (continueLink) continueLink.href = safePublicUrl(body.continue_url, '/workspace/?auth=register&source=wedding');
    ready.hidden = false;
  }

  function bindDirectDownloads() {
    if (!ready || !window.URL || !window.URL.createObjectURL) return;
    ready.querySelectorAll('[data-binder-download]').forEach(function (link) {
      link.addEventListener('click', function (event) {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        var href = link.href;
        var filename = link.getAttribute('download') || 'omnyid-wedding-day-binder.pdf';
        link.setAttribute('aria-busy', 'true');
        fetch(href, { credentials: 'same-origin' })
          .then(function (response) {
            if (!response.ok) throw new Error('binder_download_failed');
            return response.blob();
          })
          .then(function (blob) {
            var objectUrl = window.URL.createObjectURL(blob);
            var download = document.createElement('a');
            download.href = objectUrl;
            download.download = filename;
            download.hidden = true;
            document.body.appendChild(download);
            download.click();
            download.remove();
            window.setTimeout(function () { window.URL.revokeObjectURL(objectUrl); }, 1000);
            track('wedding_binder_downloaded', { edition: link.dataset.binderDownload });
          })
          .catch(function () {
            // Keep the ordinary anchor behavior as the resilient fallback for
            // an offline or interrupted fetch; it remains usable without JS.
            window.location.assign(href);
          })
          .finally(function () {
            link.removeAttribute('aria-busy');
          });
      });
    });
  }

  bindDirectDownloads();

  fetch('/wedding/binder', { credentials: 'same-origin' })
    .then(function (response) { return response.ok ? response.json() : { enabled: false }; })
    .then(function (result) { setEnabled(result.enabled === true); })
    .catch(function () { setEnabled(false); });

  email.addEventListener('focus', function () {
    if (started) return;
    started = true;
    track('wedding_binder_form_started');
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (!form.reportValidity() || submit.disabled) return;
    submit.disabled = true;
    status.textContent = 'Sending your binder links…';
    var payload = acquisition();
    payload.email = email.value;
    payload.marketing_opt_in = optIn.checked;
    payload.company = company.value;
    fetch('/wedding/binder', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (body) {
        if (!response.ok) throw new Error(body.message || body.error || 'send_failed');
        return body;
      });
    }).then(function (body) {
      status.textContent = body.message || 'Check your inbox.';
      showDownloads(body);
      track('wedding_binder_submitted');
      form.reset();
    }).catch(function () {
      status.textContent = 'We could not send the binder yet. Please try again shortly.';
      track('wedding_binder_error', { error_type: 'delivery_unavailable' });
    }).finally(function () {
      fetch('/wedding/binder', { credentials: 'same-origin' })
        .then(function (response) { return response.ok ? response.json() : { enabled: false }; })
        .then(function (result) { setEnabled(result.enabled === true); })
        .catch(function () { setEnabled(false); });
    });
  });
}());
