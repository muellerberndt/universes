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
        ? 'No message in the settled book'
        : 'Bit ' + (port === 2 ? '0' : '1') + ' arrived at mark ' + tick;
      card.querySelector('[data-echo-route]').textContent = port === null
        ? (entry.receiverPort === null ? 'Home 2 received nothing.' : 'Home 2 received the payment at door ' + entry.receiverPort + ' and kept it.') + ' Home 14 heard no reply.'
        : 'Home 2 heard door ' + entry.receiverPort + '. Home 14 heard its reply at door ' + entry.replyPort + '. Ada heard door ' + port + '.';
    }
    const caption = exhibit.querySelector('[data-echo-caption]');
    caption.textContent = regular
      ? 'Try the other bit with the same payment order. Ada’s mark stays the same. The door that rings changes.'
      : 'The clock made all three marks. Ada’s book has no message entry to stamp. An observer waiting for a reply would need a separate rule for when to stop waiting.';
  }

  choice.addEventListener('change', render);
  order.addEventListener('change', render);
  render();
})();
