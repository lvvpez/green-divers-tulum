/* « Plan your dives » : le formulaire demande d'abord le niveau, les plongées, les dates,
   et dit tout de suite ce qui ne correspond pas (règles = celles du site du prospect).
   L'envoi ouvre WhatsApp, la demande écrite pour Marc (Loïc, 21/12 : réserver = WhatsApp) ; l'e-mail reste en second choix. */
(function () {
  var form = document.getElementById('request-form');
  if (!form) return;
  var D = JSON.parse(document.getElementById('req-data').textContent);
  var $ = function (id) { return document.getElementById(id); };
  var f = { for: $('f-for'), cert: $('f-cert'), logged: $('f-logged'), last: $('f-last'), cave: $('f-cave'), nitrox: $('f-nitrox'),
            conf: $('f-conf'), from: $('f-from'), to: $('f-to'), people: $('f-people'), days: $('f-days'),
            name: $('f-name'), email: $('f-email'), msg: $('f-msg') };
  var gate = $('gate'), send = $('f-send'), setC = $('set-cenotes'), rowConf = $('row-conf');
  var CAVE = ['cave', 'cavern', 'intro', 'full', 'sm'];
  var a = function (key, txt) { return '<a href="' + (D.pages && D.pages[key] ? D.pages[key] : key) + '">' + txt + '</a>'; };

  // pré-remplissage depuis le bouton de la page d'origine : ?for=aow&cenote=the-pit
  var q = new URLSearchParams(location.search);
  if (q.get('for') && f.for.querySelector('option[value="' + q.get('for') + '"]')) f.for.value = q.get('for');
  if (q.get('cenote')) {
    var box = form.querySelector('input[name="cenotes"][value="' + q.get('cenote') + '"]');
    if (box) box.checked = true;
  }
  var today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  f.from.min = f.to.min = today.toISOString().slice(0, 10);

  function picked() { return Array.prototype.filter.call(form.querySelectorAll('input[name="cenotes"]'), function (b) { return b.checked; }); }

  function check() {
    var act = f.for.value, cert = +f.cert.value, cave = +f.cave.value, nx = f.nitrox.checked, msgs = [], stop = false;
    var S = function (t) { msgs.push(['stop', t]); stop = true; }, W = function (t) { msgs.push(['warn', t]); };
    setC.hidden = !(act === 'cenote' || act === 'unsure');
    rowConf.hidden = CAVE.indexOf(act) < 0;
    if (act === 'cenote') {
      if (cert < 1) S('To dive the cenotes you must be Open Water certified. Start with a ' + a('trial', 'trial dive') + ' or the ' + a('ow', 'Open Water course') + '.');
      else if (cert < 2) {
        var deep = picked().filter(function (b) { return b.dataset.need === 'aow'; }).map(function (b) { return D.cenotes[b.value]; });
        if (deep.length) S('Advanced Open Water is required for ' + deep.join(' and ') + '. Untick ' + (deep.length > 1 ? 'them' : 'it') + ', or take the ' + a('aow', 'Advanced Open Water course') + ' with us first.');
      }
    }
    if ((act === 'cenote' || act === 'unsure') && !stop && cave < 2) {
      // cénotes que Marc garde pour des plongeurs dont il connaît déjà la flottabilité (27/12) : on prévient, on ne bloque pas
      var exp = picked().filter(function (b) { return b.dataset.exp; }).map(function (b) { return D.cenotes[b.value]; });
      if (exp.length) W(exp.join(', ') + (exp.length > 1 ? ' are' : ' is') + ' for experienced divers: we go there once we know your buoyancy from other cenotes. First time with us? We start with Dos Ojos.');
    }
    if (act === 'cave') {
      if (cave < 2) S('Guided cave dives are for certified Intro to Cave or Full Cave divers. Cave training starts with the ' + a('cavern', 'TDI Cavern course') + '.');
    }
    if (act === 'trial' && cert >= 1) W('You are already certified: ' + a('cenote', 'guided cenote dives') + ' or the ' + a('refresh', 'Refresher program') + ' may suit you better.');
    if (act === 'ow' && cert >= 1) W('You are already Open Water certified: have a look at the ' + a('aow', 'Advanced Open Water course') + '.');
    if (['refresh', 'aow', 'nitrox', 'cavern', 'sm'].indexOf(act) >= 0 && cert < 1) S('This course is for certified divers. Start with a ' + a('trial', 'trial dive') + ' or the ' + a('ow', 'Open Water course') + '.');
    if (['rescue', 'deep'].indexOf(act) >= 0 && cert < 2) S('This course requires Advanced Open Water. Take the ' + a('aow', 'Advanced Open Water course') + ' first.');
    if (act === 'intro' && cave < 1) W('Intro to Cave builds on Cavern training. A combined Cavern + Intro to Cave program (at least 5 days) may be possible, depending on your experience and the instructor\'s assessment.');
    if (act === 'full' && cave < 2) S('Full Cave builds on your Intro to Cave certification. Start with the ' + a('intro', 'TDI Intro to Cave course') + '.');
    if (act === 'anx' && !nx) S('Advanced Nitrox is for certified Nitrox divers. Start with the ' + a('nitrox', 'Nitrox course') + '.');
    if (!stop && (act === 'cenote' || act === 'cave') && f.last.value === 'old') W('Last dive more than a year ago? We may suggest a ' + a('refresh', 'Refresher') + ' first, and choose your cenotes accordingly.');
    if (!stop && act && act !== 'unsure' && !msgs.length && f.logged.value) msgs.push(['ok', 'Your level matches. Add your dates and we reply with a dive plan.']);
    gate.hidden = !msgs.length;
    gate.className = 'gate ' + (msgs.length ? msgs[0][0] : '');
    gate.innerHTML = msgs.map(function (m) { return '<p style="margin:0">' + m[1] + '</p>'; }).join('');
    send.disabled = stop;
    return !stop;
  }
  form.addEventListener('change', check);
  check();

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!check()) { gate.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    var need = [f.for, f.from, f.name].filter(function (el) { return !el.value.trim(); });
    if (f.email.value && !/^\S+@\S+\.\S+$/.test(f.email.value)) need.push(f.email);
    if (need.length) { need[0].focus(); need[0].reportValidity && need[0].reportValidity(); return; }
    var opt = function (el) { return el.options[el.selectedIndex].text; };
    var cen = picked().map(function (b) { return D.cenotes[b.value]; });
    var lines = [
      'Request: ' + D.names[f.for.value],
      'Certification: ' + opt(f.cert) + (f.nitrox.checked ? ' + Nitrox' : '') + (+f.cave.value ? ' · ' + opt(f.cave) : ''),
      'Logged dives: ' + (f.logged.value || '?') + ' · last dive: ' + (f.last.value ? opt(f.last) : '?'),
      rowConf.hidden || !f.conf.value ? '' : 'Configuration: ' + f.conf.value,
      cen.length ? 'Cenotes wished: ' + cen.join(', ') : '',
      'Dates: ' + f.from.value + (f.to.value ? ' to ' + f.to.value : '') + ' · ' + (opt(f.days) === '1' ? '1 day' : opt(f.days) + ' days') + ' of diving',
      'Divers: ' + opt(f.people),
      'Name: ' + f.name.value + (f.email.value ? ' · ' + f.email.value : ''),
      f.msg.value ? '\n' + f.msg.value : ''
    ].filter(Boolean).join('\n');
    var subject = 'Dive request – ' + D.names[f.for.value] + ' – ' + f.from.value;
    var href = 'https://wa.me/' + D.wa + '?text=' + encodeURIComponent('Hi Marc!\n\n' + lines);
    var mail = 'mailto:' + D.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent('Hi Marc,\n\n' + lines + '\n');
    var done = $('req-done');
    done.innerHTML = '<h2 style="margin-top:0">Thank you, ' + f.name.value.replace(/[<>&]/g, '') + '!</h2>' +
      '<p>WhatsApp opens with this request, written out for Marc. Send it and he replies with a plan.</p>' +
      '<pre></pre><div class="btn-row"><a class="btn btn-primary" href="' + href + '" target="_blank" rel="noopener">Open WhatsApp again</a>' +
      '<a class="btn btn-ghost" href="' + mail + '">Send it by e-mail instead</a>' +
      '<button class="btn btn-ghost" type="button" id="req-edit">Edit my request</button></div>';
    done.querySelector('pre').textContent = lines;
    form.hidden = true; done.hidden = false;
    $('req-edit').onclick = function () { done.hidden = true; form.hidden = false; };
    done.scrollIntoView({ behavior: 'smooth', block: 'start' });
    var w = window.open(href, '_blank');
    if (w) { try { w.opener = null; } catch (err) {} } else location.href = href;
  });
})();
