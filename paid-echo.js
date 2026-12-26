(() => {
  const exhibit = document.getElementById('paid-echo');
  const data = window.OPH_PAID_ECHO;
  if (!exhibit || !data) return;
  const choice = exhibit.querySelector('[name="echo-message"]');
  const order = exhibit.querySelector('[name="echo-service"]');
  const cards = exhibit.querySelectorAll('[data-echo-level]');

  function render() {
    const bit = choice.value;
    const regular = bit === '0' || bit === '1';
    order.disabled = !regular;
    for (const card of cards) {
      const book = data.levels[card.dataset.echoLevel];
      const sample = book.settings[bit];
      const entry = regular ? sample[order.value] : sample;
      const port = entry.home0EntryPort;
      for (const door of card.querySelectorAll('[data-echo-door]')) {
        const lit = Number(door.dataset.echoDoor) === port;
        door.classList.toggle('received', lit);
        if (lit) door.setAttribute('aria-current', 'true');
        else door.removeAttribute('aria-current');
      }
      const tick = entry.home0CompletionStamp;
      card.querySelector('[data-echo-result]').textContent = port === null
        ? 'No message arrived'
        : 'A ' + (port === 2 ? 'zero' : 'one') + ' arrived at mark ' + tick;
      card.querySelector('[data-echo-route]').textContent = port === null
        ? (entry.receiverPort === null ? 'Home 2 received nothing.' : 'Home 2 was empty. It kept the counter that came through its door ' + entry.receiverPort + ' and paid nobody.') + ' Nothing came back to home 14 and nothing reached Ada.'
        : 'The chain reached home 2 through its door ' + entry.receiverPort + ', came back to home 14 through its door ' + entry.replyPort + ' and ended at Ada’s door ' + port + '.';
    }
    const caption = exhibit.querySelector('[data-echo-caption]');
    caption.textContent = regular
      ? 'Now send the other message and leave “Who pays first?” alone. Ada’s mark stays the same. Only the door changes.'
      : 'The clock pile made all three marks and no message came. Ada cannot tell “nothing was sent” from “it is still on its way” unless she has a rule for when to stop waiting.';
  }

  choice.addEventListener('change', render);
  order.addEventListener('change', render);
  render();
})();
