(() => {
  const root = document.getElementById('results');
  const find = selector => root.querySelector(selector);
  const tabs = find('.rs-tabs');
  const panel = find('.rs-panel');
  const chart = find('.rs-chart');
  const note = find('.rs-note');
  const count = find('.rs-count');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const direct = 'Direct π0.5';
  const instruction = 'Instruction success';
  const interaction = 'Interaction success';

  const directSetup = 'The LIBERO-trained π0.5 policy takes the current observations and the full revised instruction directly, without switching fine-tuning or the agent harness.';
  const training = 'SHINE uses the Hard-Aug. π0.5 executor. Starting from the official LIBERO checkpoint, we trained for 30,000 updates with 744 switching demonstrations and a 1∶3 mix of LIBERO and revision samples.';
  const qa = 'QA success';
  // Rows store the two displayed systems in baseline, SHINE order. Additional
  // metrics carry their own denominators when they differ from the main score.
  const studies = [
    {
      id: 'lgs', name: 'Goal-Switch', fullName: 'LIBERO-Goal-Switch',
      metric: instruction, baseline: direct, overall: [9.74, 73.57, 1540],
      title: 'SHINE follows the full revision in 1,133 of 1,540 episodes.',
      protocol: 'Direct π0.5 executes the complete revision. SHINE uses an executor fine-tuned for switching and an agent harness.',
      source: 'Table 1 · Tables A3 and C3 · Appendix D.4',
      setup: [
        directSetup,
        training + ' The harness plans subgoals, grounds image points using images and memory, and verifies each stage. Simulator state helps validate cached locations and determine when to stop.',
        'Each of 308 configurations has five switch states. Both methods continue from the inherited state for up to 1,200 control steps. Instruction success requires the revised goal and all constraints. Overall pools episodes, while Macro weights the six categories equally.'
      ],
      rows: [
        ['Direct retargeting', 45.71, 81.90, 105, 'The gripper is empty when the instruction changes. The robot must abandon the old task and pursue the new goal.'],
        ['In-hand retargeting', 72.50, 82.50, 40, 'Redirect the held object to its new destination while maintaining the grasp until placement.'],
        ['State preservation', 7.98, 73.66, 915, 'Keep an existing condition intact, such as leaving the cheese in the bowl while moving the bowl.'],
        ['Object restoration', 0, 73.88, 245, 'Return and release the original object before reaching the revised goal.'],
        ['Fixture rollback', 0, 79.43, 175, 'Undo a fixture change, such as opening a drawer, before reaching the new goal.'],
        ['Ordered composition', 0, 33.33, 60, 'Complete the required operations in order. This remains the hardest category for SHINE.']
      ],
      extras: [['Overall', 'Target success', 1540, 18.64, 81.43], ['Macro', instruction, '6 types', 21.03, 70.78]]
    },
    {
      id: 'aud', name: 'Audio-Switch', fullName: 'Audio-Switch',
      metric: interaction, baseline: 'ASR + Agent', overall: [54.64, 95.83, 840],
      title: 'SHINE handles 346 more spoken interactions correctly.',
      protocol: 'Whisper large-v3 transcribes speech. One Qwen3.8-27B agent receives oracle points and stage feedback. SHINE uses the same fine-tuned π0.5 executor and grounds points from images.',
      source: 'Table 2 · Section 4.1 · Appendices A.2, B.2 and D.4',
      setup: [
        'Whisper large-v3 transcribes speech for one Qwen3.8-27B agent with dialogue memory and lightweight task management. The agent chooses the stages. The simulator supplies the image point for its chosen entity and time, plus stage completion feedback.',
        'Both systems use the same fine-tuned π0.5 executor. SHINE uses Qwen-Omni for speech and four Qwen3.8-27B agent roles for wording, planning, verification and recovery. Images determine spatial references and their validity. The simulator supports preparation, triggers, final completion feedback and scoring.',
        'The first seven types each use 10 scripts × 4 acoustic conditions × 3 runs with synthesized English speech. Interaction success measures task management and responses separately from physical execution. Concurrent QA uses 90 separate trials. Its score requires a timely, accurate answer without unauthorized control or a change of task.'
      ],
      rows: [
        ['Spoken execution', 82.50, 100, 120, 'Accept a complete spoken command and start the requested task while idle.', [['Target success',120,90,100]]],
        ['Pause and resume', 54.17, 92.50, 120, 'Pause on request, then resume the original task from the paused state.', [['Target success',120,88.33,97.50],[instruction,120,65,85]]],
        ['Goal revision', 6.67, 95, 120, 'Switch to the revised task during execution. This category shows the largest gain in interaction success.', [['Target success',120,53.33,88.33],[instruction,120,51.67,88.33]]],
        ['Contextual reference', 65.83, 95, 120, 'Use the preceding task to resolve references such as “it,” “that bowl” or “there.”', [['Target success',120,64.17,85.83],[instruction,120,60.83,85.83]]],
        ['Clarify and confirm', 52.50, 98.33, 120, 'Resolve missing information and wait for authorization before starting the task.', [['Target success',108,70.37,99.07],[instruction,108,69.44,99.07]]],
        ['Deferred execution', 34.17, 90, 120, 'Retain a pending request and wait until it is time to act.', [['Target success',120,47.50,90.83],[instruction,120,41.67,82.50]]],
        ['Non-command handling', 86.67, 100, 120, 'Avoid unintended actions when a user acknowledges, quotes or negates a command.', [['Target success',84,95.24,100],['Speech–action separation',24,95.83,100]]],
        ['Concurrent QA', 77.78, 96.67, 90, 'SHINE answers 87 of 90 questions correctly, compared with 70 for ASR + Agent. These trials are excluded from the interaction score.', [], qa]
      ]
    },
    {
      id: 'plus', name: 'Plus-Switch', fullName: 'LIBERO-Plus-Switch',
      metric: instruction, baseline: direct, overall: [8.08, 61.25, 1200],
      title: 'SHINE performs best under wording changes and struggles most with camera changes.',
      protocol: 'Direct π0.5 receives current observations and the revised text. SHINE also uses source-task history, calibrated RGB-D observations and a fine-tuned executor.',
      source: 'Table G1 · Appendix G',
      setup: [
        directSetup + ' Direct execution stops at the native goal or the step limit.',
        training + ' The harness also uses source history and calibrated RGB-D observations. It checks stored locations against simulator poses and contacts. A simulator monitor tracks the revised goal and constraints to decide when to stop.',
        'Each method faces 80 configurations × 5 variants per factor, with up to 1,200 control steps after the switch. Scoring uses the original goal regions. One indeterminate layout episode for SHINE counts as a failure.'
      ],
      rows: [
        ['Scene layout', 9.50, 56, 400, '240 episodes add distractors and 160 reposition objects.', [['Target success',400,16.50,57]]],
        ['Camera view', 10, 48.75, 400, 'The viewpoint changes in orientation, position or distance and stays fixed across the switch.', [['Target success',400,14.75,49.75]]],
        ['Wording', 4.75, 79, 400, 'The revised goal is paraphrased while its constraints and physical switch state stay fixed.', [['Target success',400,9.25,81.75]]]
      ]
    }
  ];
  const unit = study => study.id === 'aud' ? 'trials' : 'episodes';
  const number = value => value.toLocaleString('en-US');
  const rate = value => value.toFixed(2) + '%';

  function comparison(study) {
    const names = [study.baseline, 'SHINE-π0.5', 'Evaluation'];
    return `<section class="rs-compare">
      <h4>${study.fullName} <small>${study.source}</small></h4>
      <dl>${study.setup.map((text,i) => `<div><dt>${names[i]}</dt><dd>${text}</dd></div>`).join('')}</dl>
    </section>`;
  }

  function fullTable(study) {
    const [from, to, n] = study.overall;
    const rows = [['Overall',study.metric,n,from,to], ...(study.extras || [])];
    for (const [name,x,y,total,,extra = [],metric = study.metric] of study.rows) {
      rows.push([name,metric,total,x,y], ...extra.map(row => [name,...row]));
    }
    return `<div class="rs-table"><table>
      <caption>${study.fullName} · ${study.source}</caption>
      <thead><tr><th scope="col">Task</th><th scope="col">Metric</th><th scope="col">N</th><th scope="col">${study.baseline}</th><th scope="col">SHINE-π0.5</th></tr></thead>
      <tbody>${rows.map(([name,metric,total,x,y],i) => `<tr class="${name !== rows[i-1]?.[0] ? 'rs-start' : ''}">
        <th scope="row">${name}</th><td>${metric}</td><td>${number(total)}</td><td>${rate(x)}</td><td>${rate(y)}</td>
      </tr>`).join('')}</tbody></table></div>`;
  }

  const pages = [{id: 'overview', name: 'Overview'}, ...studies];
  const twoDigits = n => String(n).padStart(2, '0');
  let current = 0;
  const selected = pages.map(() => 0);
  let groups;

  function group(study, row, overview = false) {
    const [label, from, to, n, description,,metric = study.metric] = row;
    const sample = number(n) + ' ' + unit(study);
    const digits = 2;
    const delta = (Math.round(to * 100) - Math.round(from * 100)) / 100;
    const gain = delta.toFixed(digits);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = metric === qa ? 'rs-group rs-qa' : 'rs-group';
    button.setAttribute('aria-label', `${label}, ${metric}. ${study.baseline} ${from}%, SHINE ${to}%, gain ${gain} percentage points.`);
    button.innerHTML = `
      <span class="rs-plot">
        <span class="rs-column rs-base" style="height:${from}%">
          <b>${from.toFixed(digits)}</b>
          ${overview ? `<span class="rs-tag">${study.baseline}</span>` : ''}
        </span>
        <span class="rs-column rs-shine" style="height:${to}%">
          <b>${to.toFixed(digits)}</b>
        </span>
        <span class="rs-gain" style="bottom:calc(${to}% + var(--label-gap))">+${gain} pp</span>
      </span>
      <span class="rs-name">${label}<small>${overview ? study.baseline + ' · ' + metric + ' (%)' : metric === qa ? 'QA success · 90 trials' : sample}</small></span>`;
    return {button, heading: overview ? study.fullName + " · " + sample : label, description};
  }

  function highlight(index, active = true) {
    chart.classList.toggle('rs-active', active);
    groups.forEach(({button}, i) => {
      button.classList.toggle('rs-picked', i === index);
      button.setAttribute('aria-pressed', String(i === selected[current]));
    });
    const {heading, description} = groups[index];
    note.innerHTML = `<strong>${heading}.</strong> ${description}`;
  }

  function show(index, animate = true) {
    const previous = current;
    current = (index + pages.length) % pages.length;
    const page = pages[current];
    count.textContent = `${twoDigits(current + 1)} / ${twoDigits(pages.length)}`;
    Array.from(tabs.children).forEach((button, i) => {
      button.setAttribute('aria-selected', String(i === current));
      button.tabIndex = i === current ? 0 : -1;
    });
    panel.setAttribute('aria-labelledby', 'rs-' + page.id);
    panel.dataset.view = page.id;
    find('.rs-title').textContent = page.title || 'Success across three simulation benchmarks';
    find('.rs-base-name').textContent = page.baseline || 'Baseline';
    find('.rs-metric').textContent = current ? (page.id === 'aud' ? 'Interaction / QA success' : page.metric) + ' (%)' : '';
    const summary = find('.rs-summary');
    if (current) {
      const [from,to,n] = page.overall;
      const scope = page.id === 'aud' ? '7 types · 840 trials' : number(n) + ' episodes';
      summary.innerHTML = `<strong>${page.fullName}</strong><span>${scope}</span><span>${page.metric} <b>${rate(from)} → ${rate(to)}</b></span>`
        + (page.id === 'aud' ? '<span class="rs-qa-key">QA scored separately · 90 trials</span>' : '');
    } else {
      summary.textContent = '';
    }
    find('.rs-settings').open = false;
    find('.rs-settings summary').textContent = current
      ? page.baseline + ' vs. SHINE-π0.5 · Configuration'
      : 'Baseline and SHINE configurations';
    find('.rs-config').innerHTML = (current ? [page] : studies).map(comparison).join('');
    find('.rs-values').hidden = !current;
    find('.rs-values').open = false;
    find('.rs-data').innerHTML = current ? fullTable(page) : '';
    groups = current === 0
      ? studies.map(study => group(study, [study.name, ...study.overall, study.protocol], true))
      : page.rows.map(row => group(page, row));
    chart.replaceChildren(...groups.map(({button}, i) => {
      button.onpointerenter = event => { if (event.pointerType === 'mouse') highlight(i); };
      button.onfocus = () => highlight(i);
      button.onclick = () => { selected[current] = i; highlight(i); };
      return button;
    }));
    highlight(selected[current], false);
    if (animate && previous !== current && !reduced.matches) {
      const direction = index > previous ? 1 : -1;
      panel.getAnimations().forEach(animation => animation.cancel());
      panel.animate([{opacity: .35, transform: `translateX(${direction * 12}px)`}, {opacity: 1, transform: 'none'}],
        {duration: 260, easing: 'ease-out'});
    }
  }

  pages.forEach((page, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('role', 'tab');
    btn.id = 'rs-' + page.id;
    btn.setAttribute('aria-controls', 'rs-panel');
    btn.innerHTML = `<small>${twoDigits(i + 1)}</small>${page.name}`;
    btn.onclick = () => show(i);
    tabs.append(btn);
  });
  find('.rs-prev').onclick = () => show(current - 1);
  find('.rs-next').onclick = () => show(current + 1);
  tabs.onkeydown = event => {
    const next = {ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: pages.length - 1}[event.key];
    if (next == null) return;
    event.preventDefault();
    show(next);
    tabs.children[current].focus({preventScroll: true});
  };
  chart.onpointerleave = () => highlight(selected[current], false);
  chart.onfocusout = event => {
    if (!chart.contains(event.relatedTarget)) highlight(selected[current], false);
  };
  let start;
  panel.ontouchstart = event => { start = event.touches.length === 1 && !event.target.closest('details') ? event.touches[0] : null; };
  panel.ontouchcancel = () => { start = null; };
  panel.ontouchend = event => {
    if (!start) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.clientX;
    const dy = touch.clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) show(current + (dx < 0 ? 1 : -1));
  };

  document.querySelectorAll('#coreBars [data-result]').forEach(link => {
    const i = pages.findIndex(page => page.id === link.dataset.result);
    if (i >= 0) link.addEventListener('click', () => show(i, false));
  });
  show(0, false);
})();
