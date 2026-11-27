import { useEffect, useMemo, useState } from 'react';
import { Moon, Play, RotateCcw, Sun } from 'lucide-react';
import { CopyButton } from './components/CopyButton';
import {
  type ProcessResult,
  type ProcessedColumn,
  formatFinalTableTsv,
  parseTsvColumns,
  processColumns,
} from './utils/splitMove';

function ColumnBox({ col }: { col: ProcessedColumn }) {
  return (
    <article className="flex flex-col rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/40">
        <div className="flex items-center gap-2 min-w-0">
          <h3
            className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 truncate"
            title={col.name}
          >
            {col.name}
          </h3>
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
            {col.finalItems.length}
          </span>
        </div>

        <CopyButton getText={() => col.finalItems.join('\n')} />
      </div>

      <div className="h-64 overflow-y-auto px-3.5 py-2.5 bg-white dark:bg-slate-900">
        {col.finalItems.length > 0 ? (
          <pre className="bidi-lines font-mono text-xs leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-words m-0">
            {col.finalItems.join('\n')}
          </pre>
        ) : (
          <span className="font-mono text-xs text-slate-400 dark:text-slate-600 select-none">
            —
          </span>
        )}
      </div>
    </article>
  );
}

function SplitColumnSection({ col }: { col: ProcessedColumn }) {
  return (
    <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-3">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <h3 className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            {col.name}
          </h3>
          <span className="text-slate-400 dark:text-slate-600" aria-hidden="true">
            ·
          </span>
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
            {col.originalCount} items
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {col.parts.map((part) => (
          <div
            key={`${col.index}-${part.partNumber}`}
            className={`flex flex-col rounded-lg border overflow-hidden ${
              part.isMoved
                ? 'border-indigo-300 dark:border-indigo-700/70 bg-white dark:bg-slate-900'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
            }`}
          >
            <div
              className={`flex items-center justify-between gap-2 px-3 py-2 border-b ${
                part.isMoved
                  ? 'border-indigo-200/80 dark:border-indigo-800/60 bg-indigo-50/50 dark:bg-indigo-950/30'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/40'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className={`font-mono text-xs font-semibold whitespace-nowrap ${
                    part.isMoved
                      ? 'text-indigo-700 dark:text-indigo-300'
                      : 'text-slate-800 dark:text-slate-200'
                  }`}
                >
                  Part {part.partNumber}
                </span>
                {part.isMoved && (
                  <span
                    dir="ltr"
                    className="font-mono text-[11px] font-medium text-indigo-600 dark:text-indigo-400 truncate"
                    title={`moved → next column (${part.movedToName})`}
                  >
                    moved → {part.movedToName}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                  {part.items.length}
                </span>
                <CopyButton getText={() => part.items.join('\n')} />
              </div>
            </div>

            <div className="h-36 overflow-y-auto px-3 py-2 bg-white dark:bg-slate-900">
              {part.items.length > 0 ? (
                <pre className="bidi-lines font-mono text-xs leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-words m-0">
                  {part.items.join('\n')}
                </pre>
              ) : (
                <span className="font-mono text-xs text-slate-400 dark:text-slate-600 select-none">
                  —
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const [rawInput, setRawInput] = useState('');
  const [firstRowIsHeader, setFirstRowIsHeader] = useState(true);
  const [result, setResult] = useState<ProcessResult | null>(null);
  const [activeSplitFilter, setActiveSplitFilter] = useState<'all' | number>('all');

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  const [dir, setDir] = useState<'ltr' | 'rtl'>('ltr');

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  useEffect(() => {
    document.documentElement.setAttribute('dir', dir);
  }, [dir]);

  const parsedPreview = useMemo(
    () => parseTsvColumns(rawInput, firstRowIsHeader),
    [rawInput, firstRowIsHeader]
  );

  const totalParsedItems = useMemo(
    () => parsedPreview.columns.reduce((sum, col) => sum + col.items.length, 0),
    [parsedPreview]
  );

  const handleRun = () => {
    const parsed = parseTsvColumns(rawInput, firstRowIsHeader);
    setResult(processColumns(parsed));
    setActiveSplitFilter('all');
  };

  const handleReset = () => {
    setRawInput('');
    setResult(null);
    setActiveSplitFilter('all');
  };

  const filteredSplitColumns = useMemo(() => {
    if (!result) return [];
    if (activeSplitFilter === 'all') return result.columns;
    return result.columns.filter((col) => col.index === activeSplitFilter);
  }, [result, activeSplitFilter]);

  return (
    <div
      dir={dir}
      className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-150"
    >
      <header className="sticky top-0 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-8">
          <span className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
            Table Split &amp; Rotate
          </span>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400">
            <a
              href="#input-section"
              className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Input
            </a>
            <a
              href="#final-table-section"
              className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Final Table
            </a>
            <a
              href="#splits-section"
              className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Splits
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <CopyButton
              label="Copy All"
              variant="primary"
              size="md"
              disabled={!result}
              getText={() => (result ? formatFinalTableTsv(result) : '')}
            />
          </div>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-10">
        <section id="input-section" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <h1 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                Input
              </h1>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {totalParsedItems} items
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDir((prev) => (prev === 'ltr' ? 'rtl' : 'ltr'))}
                className="px-2.5 py-1.5 text-xs font-mono font-medium rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {dir.toUpperCase()}
              </button>

              <button
                type="button"
                onClick={() => setIsDark((prev) => !prev)}
                aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                className="inline-flex items-center justify-center p-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <textarea
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              dir="auto"
              spellCheck={false}
              placeholder="a&#9;b&#9;c&#9;d&#9;e&#9;f&#9;j&#9;k&#9;l&#9;m"
              className="w-full min-h-[160px] p-4 font-mono text-xs leading-relaxed bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none resize-y block"
            />

            <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRun}
                  disabled={!rawInput.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:text-slate-950 dark:hover:bg-indigo-400 transition-colors disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Run</span>
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  disabled={!rawInput && !result}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>

              <label className="inline-flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 select-none cursor-pointer">
                <input
                  type="checkbox"
                  checked={firstRowIsHeader}
                  onChange={(e) => setFirstRowIsHeader(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
                <span className="whitespace-nowrap">First row is header</span>
              </label>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <table className="w-full text-xs font-mono border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/40">
                  {parsedPreview.columns.map((col) => (
                    <th
                      key={col.index}
                      className="px-3 py-2 text-end font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap"
                    >
                      {col.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  {parsedPreview.columns.map((col) => (
                    <td
                      key={col.index}
                      className="px-3 py-2 text-end tabular-nums text-slate-800 dark:text-slate-200"
                    >
                      {col.items.length}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {result && (
          <>
            <section
              id="final-table-section"
              className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                    Final Table
                  </h2>
                  <span className="text-slate-400 dark:text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    10 columns
                  </span>
                </div>

                <CopyButton
                  label="Copy All"
                  variant="secondary"
                  size="md"
                  getText={() => formatFinalTableTsv(result)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {result.columns.map((col) => (
                  <ColumnBox key={col.index} col={col} />
                ))}
              </div>
            </section>

            <section
              id="splits-section"
              className="space-y-6 pt-2 border-t border-slate-200 dark:border-slate-800"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                    Splits
                  </h2>
                  <span className="text-slate-400 dark:text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    10 × 10 parts
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setActiveSplitFilter('all')}
                    className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeSplitFilter === 'all'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    All
                  </button>
                  {result.columns.map((col) => (
                    <button
                      key={col.index}
                      type="button"
                      onClick={() => setActiveSplitFilter(col.index)}
                      className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 max-w-[110px] truncate cursor-pointer ${
                        activeSplitFilter === col.index
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                      title={col.name}
                    >
                      {col.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-8">
                {filteredSplitColumns.map((col) => (
                  <SplitColumnSection key={col.index} col={col} />
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
