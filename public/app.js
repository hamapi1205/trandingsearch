const state = {
  health: null,
  trends: [],
  analyses: [],
  packages: [],
  selectedTrendId: null,
  selectedAnalysisId: null
};

const el = {
  status: document.querySelector('#status'),
  log: document.querySelector('#log'),
  trendList: document.querySelector('#trendList'),
  trendCount: document.querySelector('#trendCount'),
  runState: document.querySelector('#runState'),
  briefMeta: document.querySelector('#briefMeta'),
  postBrief: document.querySelector('#postBrief'),
  selectedMeta: document.querySelector('#selectedMeta'),
  selectedTrend: document.querySelector('#selectedTrend'),
  analysisMeta: document.querySelector('#analysisMeta'),
  analysisOutput: document.querySelector('#analysisOutput'),
  packageMeta: document.querySelector('#packageMeta'),
  packageOutput: document.querySelector('#packageOutput'),
  copyBriefBtn: document.querySelector('#copyBriefBtn'),
  seedBtn: document.querySelector('#seedBtn'),
  demoRunBtn: document.querySelector('#demoRunBtn'),
  redditBtn: document.querySelector('#redditBtn'),
  analyzeBtn: document.querySelector('#analyzeBtn'),
  packageBtn: document.querySelector('#packageBtn'),
  refreshBtn: document.querySelector('#refreshBtn')
};

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const json = await response.json();
  if (!response.ok || json.ok === false) {
    throw new Error(json.error || `Request failed: ${response.status}`);
  }
  return json;
}

function setLog(message) {
  el.log.textContent = message;
  el.runState.textContent = message.split('\n')[0] || 'Ready';
}

function setBusy(isBusy) {
  for (const button of [
    el.seedBtn,
    el.demoRunBtn,
    el.redditBtn,
    el.refreshBtn,
    el.analyzeBtn,
    el.packageBtn
  ]) {
    button.disabled = isBusy;
  }
  if (!isBusy) {
    el.analyzeBtn.disabled = !state.selectedTrendId;
    el.packageBtn.disabled = !state.selectedTrendId;
  }
}

function text(value) {
  if (Array.isArray(value)) return value.join('\n');
  if (value && typeof value === 'object') return JSON.stringify(value, null, 2);
  return value || '';
}

function listText(value) {
  if (!Array.isArray(value)) return text(value);
  return value
    .map((item, index) => {
      if (typeof item === 'string') return `${index + 1}. ${item}`;
      if (item?.title || item?.body) {
        return `${index + 1}. ${item.title || ''}\n   ${item.body || ''}`.trim();
      }
      return `${index + 1}. ${JSON.stringify(item)}`;
    })
    .join('\n');
}

function field(label, value) {
  return `
    <div class="field">
      <div class="field-label">${label}</div>
      <div class="field-value">${escapeHtml(text(value))}</div>
    </div>
  `;
}

function copyField(label, value) {
  const copyValue = text(value);
  return `
    <div class="asset-card">
      <div class="asset-head">
        <div class="field-label">${label}</div>
        <button class="copy-btn" data-copy="${escapeHtml(copyValue)}">Copy</button>
      </div>
      <div class="field-value">${escapeHtml(copyValue)}</div>
    </div>
  `;
}

function selectedAnalysis() {
  return state.analyses.find((item) => item.id === state.selectedAnalysisId) || state.analyses[0] || null;
}

function selectedPackage() {
  const trend = selectedTrend();
  if (!state.packages.length) return null;
  if (!trend) return state.packages[0];
  return state.packages.find((item) => item.trend_id === trend.id) || state.packages[0];
}

function scoreVerdict(score) {
  const numeric = Number(score || 0);
  if (numeric >= 82) return { label: '投稿候補', tone: 'green' };
  if (numeric >= 68) return { label: 'フック要調整', tone: 'amber' };
  return { label: '保留', tone: 'red' };
}

function briefText(trend, analysis, contentPackage) {
  if (!trend || !contentPackage) return '';
  const lines = [
    `投稿案: ${contentPackage.title || trend.title}`,
    `判断: ${scoreVerdict(analysis?.virality_score).label}`,
    `フック: ${contentPackage.hook || ''}`,
    '',
    'ナレーション:',
    contentPackage.narration_text || '',
    '',
    '字幕:',
    contentPackage.subtitle_text || '',
    '',
    'キャプション:',
    contentPackage.caption || '',
    '',
    'ハッシュタグ:',
    listText(contentPackage.hashtags || []),
    '',
    '次にやること:',
    listText(nextActions(trend, analysis, contentPackage))
  ];
  return lines.join('\n').trim();
}

function nextActions(trend, analysis, contentPackage) {
  const source = trend?.source === 'reddit' ? '元URLを開いて一次情報を確認' : 'デモではなく実ネタに差し替える';
  const format =
    contentPackage?.platform === 'instagram_reels'
      ? '9:16で30秒以内の動画下書きにする'
      : '投稿フォーマットを確認';
  const proof = analysis?.risks?.[0] || '過度な断言を避ける';
  return [
    source,
    '実際にツールを5分触って一言レビューを足す',
    format,
    proof,
    '投稿前に保存したくなるかだけ確認'
  ];
}

function renderPostBrief() {
  const trend = selectedTrend();
  const analysis = selectedAnalysis();
  const contentPackage = selectedPackage();

  if (!trend || !contentPackage) {
    el.briefMeta.textContent = 'No package selected';
    el.copyBriefBtn.disabled = true;
    el.postBrief.className = 'empty';
    el.postBrief.innerHTML = 'Run a flow to create the first post brief.';
    return;
  }

  const verdict = scoreVerdict(analysis?.virality_score);
  const score = analysis?.virality_score ?? 'demo';
  el.briefMeta.textContent = `${verdict.label} / score ${score}`;
  el.copyBriefBtn.disabled = false;
  el.copyBriefBtn.dataset.copy = briefText(trend, analysis, contentPackage);
  el.postBrief.className = 'brief-grid';
  el.postBrief.innerHTML = `
    <section class="decision-card ${verdict.tone}">
      <div class="field-label">Decision</div>
      <strong>${escapeHtml(verdict.label)}</strong>
      <span>Score ${escapeHtml(score)}</span>
    </section>
    <section class="brief-main">
      <div class="field-label">Hook</div>
      <h3>${escapeHtml(contentPackage.hook || trend.title)}</h3>
      <p>${escapeHtml(contentPackage.production_notes || analysis?.angle || '')}</p>
    </section>
    <section class="next-card">
      <div class="field-label">Next human actions</div>
      <ol>${nextActions(trend, analysis, contentPackage)
        .map((item) => `<li>${escapeHtml(item)}</li>`)
        .join('')}</ol>
    </section>
  `;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function renderStatus() {
  const health = state.health;
  if (!health) {
    el.status.textContent = 'Loading';
    return;
  }
  el.status.textContent = `Storage: ${health.storage} | AI: ${health.ai}`;
}

function renderTrends() {
  el.trendCount.textContent = `${state.trends.length} items`;
  if (!state.trends.length) {
    el.trendList.innerHTML = '<div class="empty">No trends yet. Seed demo trends first.</div>';
    return;
  }

  el.trendList.innerHTML = state.trends
    .map((trend) => {
      const active = trend.id === state.selectedTrendId ? ' active' : '';
      return `
        <button class="trend-item${active}" data-trend-id="${trend.id}">
          <span class="score">${Number(trend.score || 0)}</span>
          <span>
            <span class="trend-title">${escapeHtml(trend.title)}</span>
            <span class="trend-meta">
              <span class="tag">${escapeHtml(trend.source || 'source')}</span>
              <span class="tag">${escapeHtml(trend.category || 'general')}</span>
              <span class="tag">${Number(trend.comments || 0)} comments</span>
            </span>
          </span>
        </button>
      `;
    })
    .join('');

  for (const button of document.querySelectorAll('[data-trend-id]')) {
    button.addEventListener('click', () => selectTrend(button.dataset.trendId));
  }
}

function selectedTrend() {
  return state.trends.find((trend) => trend.id === state.selectedTrendId) || null;
}

function renderSelectedTrend() {
  const trend = selectedTrend();
  el.analyzeBtn.disabled = !trend;
  el.packageBtn.disabled = !trend;

  if (!trend) {
    el.selectedMeta.textContent = 'No trend selected';
    el.selectedTrend.className = 'empty';
    el.selectedTrend.innerHTML = 'Select a trend to inspect it.';
    return;
  }

  el.selectedMeta.textContent = `${trend.source} / ${trend.category}`;
  el.selectedTrend.className = 'data-block';
  el.selectedTrend.innerHTML = `
    ${field('Title', trend.title)}
    ${field('Summary', trend.summary)}
    ${field('Score', `${trend.score} upvotes / ${trend.comments} comments`)}
    <div class="field">
      <div class="field-label">URL</div>
      <div class="field-value"><a href="${escapeHtml(trend.url)}" target="_blank" rel="noreferrer">${escapeHtml(trend.url)}</a></div>
    </div>
  `;
}

function renderAnalysis() {
  const trend = selectedTrend();
  const analysis = selectedAnalysis();

  if (!trend || !analysis) {
    el.analysisMeta.textContent = 'No analysis yet';
    el.analysisOutput.className = 'empty';
    el.analysisOutput.innerHTML = 'Run analysis to see the scoring and angles.';
    renderPostBrief();
    return;
  }

  state.selectedAnalysisId = analysis.id;
  const verdict = scoreVerdict(analysis.virality_score);
  el.analysisMeta.textContent = `${verdict.label} / ${analysis.provider}`;
  el.analysisOutput.className = 'data-block';
  el.analysisOutput.innerHTML = `
    <div class="tag-row">
      <span class="pill ${verdict.tone}">Score ${escapeHtml(analysis.virality_score)}</span>
      <span class="pill amber">${escapeHtml(analysis.recommended_format || 'format')}</span>
    </div>
    ${field('Audience', analysis.audience)}
    ${field('Angle', analysis.angle)}
    ${field('Why now', analysis.why_now)}
    ${field('Hooks', listText(analysis.hooks))}
    ${field('Risks', listText(analysis.risks))}
  `;
  renderPostBrief();
}

function renderPackages() {
  if (!state.packages.length) {
    el.packageMeta.textContent = 'No packages yet';
    el.packageOutput.className = 'empty';
    el.packageOutput.innerHTML =
      'Generate a package to get narration, captions, carousel copy, and production notes.';
    renderPostBrief();
    return;
  }

  const related = selectedPackage();

  el.packageMeta.textContent = `${state.packages.length} total packages`;
  el.packageOutput.className = 'data-block';
  el.packageOutput.innerHTML = `
    <div class="tag-row">
      <span class="pill blue">${escapeHtml(related.platform)}</span>
      <span class="pill amber">${escapeHtml(related.created_at || '')}</span>
    </div>
    ${copyField('Title', related.title)}
    ${copyField('Hook', related.hook)}
    ${copyField('Narration', related.narration_text)}
    ${copyField('Subtitles', related.subtitle_text)}
    ${copyField('Caption', related.caption)}
    ${copyField('Hashtags', listText(related.hashtags))}
    ${copyField('Carousel', listText(related.carousel_slides))}
    ${copyField('B-roll', listText(related.broll_shots))}
    ${copyField('CTA', related.cta)}
    ${copyField('Production notes', related.production_notes)}
  `;
  attachCopyHandlers();
  renderPostBrief();
}

async function refreshHealth() {
  state.health = await api('/api/health');
  renderStatus();
}

async function refreshTrends() {
  const json = await api('/api/trends');
  state.trends = json.items;
  if (!state.selectedTrendId && state.trends[0]) {
    state.selectedTrendId = state.trends[0].id;
  }
  renderTrends();
  renderSelectedTrend();
}

async function refreshAnalyses() {
  if (!state.selectedTrendId) {
    state.analyses = [];
    renderAnalysis();
    return;
  }
  const json = await api(`/api/analyses?trend_id=${encodeURIComponent(state.selectedTrendId)}`);
  state.analyses = json.items;
  state.selectedAnalysisId = state.analyses[0]?.id || null;
  renderAnalysis();
}

async function refreshPackages() {
  const json = await api('/api/packages');
  state.packages = json.items;
  renderPackages();
}

async function refreshAll() {
  await refreshHealth();
  await refreshTrends();
  await refreshAnalyses();
  await refreshPackages();
}

async function selectTrend(trendId) {
  state.selectedTrendId = trendId;
  state.selectedAnalysisId = null;
  renderTrends();
  renderSelectedTrend();
  await refreshAnalyses();
  renderPackages();
}

async function runAction(label, fn) {
  try {
    setBusy(true);
    setLog(`${label}...`);
    const result = await fn();
    setLog(`${label} complete.`);
    await refreshAll();
  } catch (error) {
    setLog(`${label} failed.\n${error.message}`);
  } finally {
    setBusy(false);
  }
}

async function copyValue(value, button = null) {
  await navigator.clipboard.writeText(value || '');
  if (!button) return;
  const previous = button.textContent;
  button.textContent = 'Copied';
  window.setTimeout(() => {
    button.textContent = previous;
  }, 900);
}

function attachCopyHandlers() {
  for (const button of document.querySelectorAll('[data-copy]')) {
    button.addEventListener('click', () => copyValue(button.dataset.copy, button));
  }
}

el.seedBtn.addEventListener('click', () =>
  runAction('Seed demo trends', () => api('/api/seed', { method: 'POST' }))
);

el.demoRunBtn.addEventListener('click', () =>
  runAction('Run demo flow', () => api('/api/demo-run', { method: 'POST' }))
);

el.redditBtn.addEventListener('click', () =>
  runAction('Import Reddit', () => api('/api/import-reddit', { method: 'POST' }))
);

el.analyzeBtn.addEventListener('click', () =>
  runAction('Analyze selected', () =>
    api('/api/analyze', {
      method: 'POST',
      body: JSON.stringify({ trendId: state.selectedTrendId })
    })
  )
);

el.packageBtn.addEventListener('click', () =>
  runAction('Generate package', () =>
    api('/api/package', {
      method: 'POST',
      body: JSON.stringify({
        trendId: state.selectedTrendId,
        analysisId: state.selectedAnalysisId,
        platform: 'instagram_reels'
      })
    })
  )
);

el.refreshBtn.addEventListener('click', () => runAction('Refresh', refreshAll));
el.copyBriefBtn.addEventListener('click', () =>
  copyValue(el.copyBriefBtn.dataset.copy || '', el.copyBriefBtn)
);

refreshAll().catch((error) => {
  setLog(`Initial load failed.\n${error.message}`);
});
