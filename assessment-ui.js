(function () {
  'use strict';
  function renderChoices(items, container, prefix, startNumber = 1) {
    container.replaceChildren();
    items.forEach((item, i) => {
      const card = document.createElement('fieldset');
      card.className = 'assessment-card';
      const legend = document.createElement('legend');
      legend.textContent = `${startNumber + i}．${item.prompt}`;
      card.append(legend);
      item.options.forEach((option, index) => {
        const label = document.createElement('label');
        label.className = 'assessment-option';
        const input = document.createElement('input');
        input.type = 'radio'; input.name = `${prefix}${i}`; input.value = index;
        const span = document.createElement('span');
        span.textContent = `${'ABCD'[index]}．${option}`;
        label.append(input, span); card.append(label);
      });
      container.append(card);
    });
  }

  function renderAttitudes(items, container) {
    container.replaceChildren();
    items.forEach((item, i) => {
      const card = document.createElement('fieldset');
      card.className = 'assessment-card';
      const legend = document.createElement('legend');
      legend.textContent = `${i + 1}．${item.prompt}`;
      card.append(legend);
      const scale = document.createElement('div');
      scale.className = 'attitude-scale';
      ['非常不同意','不同意','普通','同意','非常同意'].forEach((labelText, index) => {
        const label = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'radio'; input.name = `attitude${i}`; input.value = index + 1;
        const span = document.createElement('span'); span.textContent = labelText;
        label.append(input, span); scale.append(label);
      });
      card.append(scale); container.append(card);
    });
  }

  function readChoices(prefix, count) {
    const answers = [];
    for (let i = 0; i < count; i++) {
      const selected = document.querySelector(`input[name="${prefix}${i}"]:checked`);
      if (!selected) {
        document.querySelector(`input[name="${prefix}${i}"]`)?.closest('fieldset')?.scrollIntoView({ behavior:'smooth', block:'center' });
        throw new Error(`請完成本區第 ${i + 1} 題。`);
      }
      answers.push(Number(selected.value));
    }
    return answers;
  }

  window.AssessmentUI = { renderChoices, renderAttitudes, readChoices };
})();
