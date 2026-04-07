import { useDeferredValue, useState } from 'react';
import { Download, Search, ShieldAlert, ShieldCheck, Waypoints } from 'lucide-react';
import { FileDropzone } from '../../components/FileDropzone';
import { downloadBlob } from '../../lib/download';
import { formatCount } from '../../lib/format';
import type { MergeStrategy, ParsedCsvResult } from './password-types';
import {
  applyMergeStrategy,
  buildUnionEntries,
  diffPasswords,
  exportPasswordCsv,
  findMergeCandidates,
  getDiffStats,
  getExactPasswordMatches,
  getReusedPasswords,
  maskSecret,
  parsePasswordFile,
} from './password-utils';

type PasswordMode = 'compare' | 'merge' | 'reuse';

export function PasswordToolPage() {
  const [mode, setMode] = useState<PasswordMode>('compare');
  const [compareA, setCompareA] = useState<ParsedCsvResult | null>(null);
  const [compareB, setCompareB] = useState<ParsedCsvResult | null>(null);
  const [analysisResult, setAnalysisResult] = useState<ParsedCsvResult | null>(null);
  const [mergeStrategy, setMergeStrategy] = useState<MergeStrategy>('ROOT_DOMAIN');
  const [showSame, setShowSame] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const deferredSearchValue = useDeferredValue(searchValue);

  async function loadCompareFile(files: File[], source: 'A' | 'B') {
    const file = files[0];
    if (!file) {
      return;
    }

    const parsed = await parsePasswordFile(file, source);
    if (source === 'A') {
      setCompareA(parsed);
    } else {
      setCompareB(parsed);
    }
  }

  async function loadAnalysisFile(files: File[]) {
    const file = files[0];
    if (!file) {
      return;
    }

    const parsed = await parsePasswordFile(file, 'A');
    setAnalysisResult(parsed);
  }

  function downloadCsv(content: string, filename: string) {
    downloadBlob(new Blob([content], { type: 'text/csv;charset=utf-8' }), filename);
  }

  const compareGroups =
    compareA && compareB ? diffPasswords(compareA.entries, compareB.entries) : [];
  const compareStats = getDiffStats(compareGroups);
  const compareErrors = [...(compareA?.errors ?? []), ...(compareB?.errors ?? [])];
  const analysisEntries = analysisResult?.entries ?? [];
  const mergeGroups = findMergeCandidates(analysisEntries);
  const reusedGroups = getReusedPasswords(analysisEntries);
  const exactMatches = getExactPasswordMatches(analysisEntries, deferredSearchValue);

  return (
    <section className="workspace-grid animate-rise delayed-one">
      <aside className="panel control-panel">
        <div className="panel-heading">
          <div className="panel-copy">
            <p className="page-eyebrow">Audit Modes</p>
            <h2>工作模式</h2>
            <p className="panel-note">在对比、合并和复用审计之间切换，按当前模式导入 CSV。</p>
          </div>
          <span className="status-pill">CSV Local</span>
        </div>

        <div className="segmented vertical">
          <button className={mode === 'compare' ? 'active' : ''} onClick={() => setMode('compare')}>
            双库对比
          </button>
          <button className={mode === 'merge' ? 'active' : ''} onClick={() => setMode('merge')}>
            重复合并
          </button>
          <button className={mode === 'reuse' ? 'active' : ''} onClick={() => setMode('reuse')}>
            同密码审计
          </button>
        </div>

        {mode === 'compare' ? (
          <>
            <FileDropzone
              title="密码库 A"
              hint="支持 Chrome / Bitwarden CSV"
              accept=".csv,text/csv"
              selectedText={compareA ? `A 已解析 ${compareA.entries.length} 条` : undefined}
              onFilesSelected={(files) => loadCompareFile(files, 'A')}
            />
            <FileDropzone
              title="密码库 B"
              hint="用于和 A 做差异对比"
              accept=".csv,text/csv"
              selectedText={compareB ? `B 已解析 ${compareB.entries.length} 条` : undefined}
              onFilesSelected={(files) => loadCompareFile(files, 'B')}
            />
            <label className="toggle-row">
              <input type="checkbox" checked={showSame} onChange={(event) => setShowSame(event.target.checked)} />
              <span>显示相同密码条目</span>
            </label>
          </>
        ) : (
          <>
            <FileDropzone
              title="上传单个密码库"
              hint="用于重复项合并和同密码复用分析"
              accept=".csv,text/csv"
              selectedText={analysisResult ? `已解析 ${analysisResult.entries.length} 条记录` : undefined}
              onFilesSelected={loadAnalysisFile}
            />
            {mode === 'merge' ? (
              <div className="field-group">
                <label className="field-label" htmlFor="merge-strategy">
                  合并策略
                </label>
                <div className="segmented">
                  <button
                    className={mergeStrategy === 'ROOT_DOMAIN' ? 'active' : ''}
                    onClick={() => setMergeStrategy('ROOT_DOMAIN')}
                  >
                    根域名
                  </button>
                  <button
                    className={mergeStrategy === 'KEEP_FIRST' ? 'active' : ''}
                    onClick={() => setMergeStrategy('KEEP_FIRST')}
                  >
                    保留首项
                  </button>
                </div>
              </div>
            ) : (
              <div className="field-group">
                <label className="field-label" htmlFor="reuse-search">
                  精确查找密码
                </label>
                <div className="search-input">
                  <Search size={15} />
                  <input
                    id="reuse-search"
                    type="text"
                    value={searchValue}
                    onChange={(event) => setSearchValue(event.target.value)}
                    placeholder="输入需要定位的密码文本"
                  />
                </div>
              </div>
            )}
          </>
        )}

        <label className="toggle-row">
          <input
            type="checkbox"
            checked={showPasswords}
            onChange={(event) => setShowPasswords(event.target.checked)}
          />
          <span>显示真实密码内容</span>
        </label>

        <div className="action-stack">
          {mode === 'compare' && compareA && compareB ? (
            <button
              className="primary-action compact"
              onClick={() =>
                downloadCsv(
                  exportPasswordCsv(buildUnionEntries(compareA.entries, compareB.entries)),
                  'merged-passwords.csv',
                )
              }
            >
              <Download size={16} />
              导出合并结果
            </button>
          ) : null}

          {mode === 'merge' && analysisEntries.length ? (
            <button
              className="primary-action compact"
              onClick={() =>
                downloadCsv(
                  exportPasswordCsv(applyMergeStrategy(analysisEntries, mergeStrategy)),
                  'optimized-passwords.csv',
                )
              }
            >
              <Waypoints size={16} />
              导出优化结果
            </button>
          ) : null}
        </div>

        {compareErrors.length > 0 || analysisResult?.errors.length ? (
          <div className="notice-panel error">
            <ShieldAlert size={16} />
            <div>
              {[...compareErrors, ...(analysisResult?.errors ?? [])].map((message) => (
                <p key={message}>{message}</p>
              ))}
            </div>
          </div>
        ) : null}
      </aside>

      <section className="panel result-panel">
        <div className="panel-heading">
          <div className="panel-copy">
            <p className="page-eyebrow">Results</p>
            <h2>{mode === 'compare' ? '对比结果' : mode === 'merge' ? '可合并条目' : '复用审计'}</h2>
            <p className="panel-note">结果按当前模式组织，所有解析与筛选都在浏览器内完成。</p>
          </div>
          <div className="subtle-inline">
            <ShieldCheck size={16} />
            <span>浏览器内完成分析，不上传原始密码库</span>
          </div>
        </div>

        {mode === 'compare' ? (
          compareGroups.length === 0 ? (
            <div className="empty-state">
              <p>导入两份 CSV 后，这里会展示按域名分组的差异结果。</p>
            </div>
          ) : (
            <>
              <div className="stats-grid">
                <div className="stat-card">
                  <span>总条目</span>
                  <strong>{formatCount(compareStats.total)}</strong>
                </div>
                <div className="stat-card">
                  <span>修改</span>
                  <strong>{formatCount(compareStats.MODIFIED)}</strong>
                </div>
                <div className="stat-card">
                  <span>仅 A / 仅 B</span>
                  <strong>
                    {formatCount(compareStats.ONLY_A)} / {formatCount(compareStats.ONLY_B)}
                  </strong>
                </div>
                <div className="stat-card">
                  <span>风险域名</span>
                  <strong>{formatCount(compareStats.riskDomains)}</strong>
                </div>
              </div>

              <div className="diff-groups">
                {compareGroups.map((group) => {
                  const visibleItems = showSame
                    ? group.items
                    : group.items.filter((item) => item.status !== 'SAME');

                  if (visibleItems.length === 0) {
                    return null;
                  }

                  return (
                    <article key={group.domain} className="diff-group">
                      <header className="diff-group-header">
                        <div>
                          <strong>{group.domain || '无域名'}</strong>
                          <p>{visibleItems.length} 条记录</p>
                        </div>
                        {group.hasRisk ? <span className="status-pill warning">敏感域名</span> : null}
                      </header>

                      <div className="diff-items">
                        {visibleItems.map((item) => (
                          <div key={item.key} className="diff-item">
                            <div className="diff-item-header">
                              <span>{item.username || '无用户名'}</span>
                              <span className={`diff-status ${item.status.toLowerCase()}`}>{item.status}</span>
                            </div>
                            <div className="diff-item-body">
                              <div>
                                <label>A</label>
                                <p>{maskSecret(item.entryA?.password ?? '', showPasswords)}</p>
                              </div>
                              <div>
                                <label>B</label>
                                <p>{maskSecret(item.entryB?.password ?? '', showPasswords)}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )
        ) : mode === 'merge' ? (
          mergeGroups.length === 0 ? (
            <div className="empty-state">
              <p>上传单个密码库后，这里会列出同域名、同账号、同密码但 URL 不同的条目。</p>
            </div>
          ) : (
            <div className="stacked-list">
              {mergeGroups.map((group) => (
                <article key={`${group.domain}-${group.username}-${group.password}`} className="result-block">
                  <header className="diff-group-header">
                    <div>
                      <strong>{group.domain}</strong>
                      <p>{group.username || '无用户名'}</p>
                    </div>
                    {group.hasRisk ? <span className="status-pill warning">谨慎合并</span> : null}
                  </header>
                  <p className="secret-line">{maskSecret(group.password, showPasswords)}</p>
                  <ul className="url-list">
                    {group.entries.map((entry) => (
                      <li key={entry.id}>{entry.url || '(无 URL)'}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          )
        ) : (
          <div className="stacked-list">
            {exactMatches.length > 0 ? (
              <article className="result-block">
                <header className="diff-group-header">
                  <div>
                    <strong>精确匹配</strong>
                    <p>{exactMatches.length} 条记录</p>
                  </div>
                  <span className="status-pill success">已匹配</span>
                </header>
                <ul className="url-list">
                  {exactMatches.map((entry) => (
                    <li key={entry.id}>
                      <strong>{entry.domain || '无域名'}</strong>
                      <span>{entry.username || '无用户名'}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ) : null}

            {reusedGroups.length === 0 ? (
              <div className="empty-state">
                <p>上传密码库后，这里会展示复用次数大于 1 的密码组。</p>
              </div>
            ) : (
              reusedGroups.map((group) => (
                <article key={group.password} className="result-block">
                  <header className="diff-group-header">
                    <div>
                      <strong>{maskSecret(group.password, showPasswords)}</strong>
                      <p>复用 {formatCount(group.count)} 次</p>
                    </div>
                    <span className="status-pill warning">复用风险</span>
                  </header>
                  <ul className="url-list">
                    {group.entries.map((entry) => (
                      <li key={entry.id}>
                        <strong>{entry.domain || '无域名'}</strong>
                        <span>{entry.username || '无用户名'}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))
            )}
          </div>
        )}
      </section>
    </section>
  );
}
