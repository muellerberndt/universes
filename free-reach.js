(() => {
  const element=document.getElementById('free-reach');
  const book=window.OPHFreeReach;
  if (!element || !book) return;
  const select=element.querySelector('#reach-opening');
  const slider=element.querySelector('#reach-block');
  const num=new Intl.NumberFormat('en-US');
  function bar(container,key,value,exact,maximum,label) {
    const text=document.createElement('div');text.className='reach-value';text.dataset.reachValue=key;
    const bold=document.createElement('strong');bold.textContent=(exact?'':'≥ ')+num.format(value);
    text.append(bold,document.createTextNode(' '+label));
    const track=document.createElement('div');track.className='reach-track';track.setAttribute('aria-hidden','true');
    const fill=document.createElement('i');fill.style.width=(100*value/maximum)+'%';track.append(fill);
    container.append(text,track);
  }
  function show() {
    const [level,opening]=select.value.split('/');
    const j=Number(slider.value);
    const small=book.levels[level+'/'+opening][j-1];
    const patch=book.levels['202/'+opening][j-1];
    const max=Math.max(small.minimumStack,patch?.minimumStack||0,1);
    element.querySelector('#reach-page').textContent=j;
    element.querySelector('#reach-clock').textContent='Page '+j+' closes on Ada’s return '+3*j+'. A home counts once on this page and can appear again on the next.';
    slider.setAttribute('aria-valuetext','Page '+j+', '+3*j+' returns');
    for(const [kind,item] of [['small',small],['patch',patch]]) {
      const card=element.querySelector('[data-reach-card="'+kind+'"]');
      const bars=card.querySelector('[data-reach-bars]');
      const proof=card.querySelector('[data-reach-proof]');
      bars.replaceChildren();
      if (kind==='small') card.querySelector('[data-reach-title]').textContent='Level '+level+' · full sphere';
      if (!item) {
        bars.textContent='Page '+j+' never closed on the patch.';
        proof.textContent='The counter walked off the patch after '+book.levels['202/'+opening].length+' full pages. What lies beyond was not run.';
      } else {
        bar(bars,'homes',item.minimumHomes,item.exact,max,'homes on this page');
        bar(bars,'stack',item.minimumStack,item.stackExact,max,'entries in the pile so far');
        if(item.exact) {
          proof.textContent=kind==='small'
            ? 'The '+num.format(item.ball)+' homes within '+j+(j===1?' link':' links')+' of Ada are certain to be on this page, however the hands start.'
            : 'Counted in full before the counter walked off the patch.';
        } else {
          proof.textContent=item.modulus===1
            ? 'The page closed, and then the counter walked off the patch before its count came home.'
            : 'The counter walked off the patch partway through the count. The digits that came home give the “at least” numbers shown.';
        }
      }
    }
  }
  select.addEventListener('change',show);slider.addEventListener('input',show);show();
})();
