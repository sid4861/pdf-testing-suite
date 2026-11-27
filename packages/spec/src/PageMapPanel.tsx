import { useCallback, useEffect, useMemo, useState } from 'react';

import { useSpecStore } from './specStore';

/**
 * Which sheet checks which PDF page — set by hand (SR-SPEC-CHECK decision 2a).
 *
 * **Siddharth, 2026-11-27:** *"a feature where user can select on the UI what
 * page is tested against what tab in the sheet, like a 2 column layout which
 * opens on click of a button, left column sheet tabs in small rectangles,
 * right tab pdf pages in small rectangles."*
 *
 * The binding is normally the Pages List's job: a page is found by its own
 * identifying text, which survives a page being added or dropped (decision 2).
 * That is still the default and still the better answer. This is for the
 * document that is *right* while the text has moved on — a heading reworded, a
 * title translated, a cover regenerated — where the person can see in one look
 * what the matcher cannot work out.
 *
 * It writes the **same mapping the CLI's `--pages "1:2"` writes**, into the
 * same `runSpec` option. One mechanism, two ways of saying it, so a pairing
 * made here can be handed to a command line and back (L3).
 *
 * Pairing is **click one, then click the other** rather than drag and drop:
 * either column may be clicked first, it works from the keyboard with no extra
 * code, and there is no drag to begin on a touch screen. A click on an already
 * picked rectangle lets go of it.
 */
export default function PageMapPanel() {
  const open = useSpecStore((s) => s.mapOpen);
  const setMapOpen = useSpecStore((s) => s.setMapOpen);
  const applyPageMap = useSpecStore((s) => s.applyPageMap);
  const pageMap = useSpecStore((s) => s.pageMap);
  const spec = useSpecStore((s) => s.spec);
  const extraction = useSpecStore((s) => s.extraction);
  const report = useSpecStore((s) => s.report);
  const pdfPageCount = useSpecStore((s) => s.pdfPageCount);
  const running = useSpecStore((s) => s.running);

  /**
   * The edit in progress.
   *
   * A draft, not the store: an unfinished pairing must not reach the checker,
   * and backing out has to leave the report exactly as it was found.
   */
  const [draft, setDraft] = useState<Record<number, number>>(pageMap);
  const [picked, setPicked] = useState<{ side: 'sheet' | 'pdf'; n: number } | null>(null);

  // Opening starts from what is in force, never from the last abandoned edit.
  useEffect(() => {
    if (open) {
      setDraft(pageMap);
      setPicked(null);
    }
  }, [open, pageMap]);

  const close = useCallback(() => setMapOpen(false), [setMapOpen]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close]);

  /** One row per spec page: its sheet tab, its name, and where it is checked. */
  const sheets = useMemo(() => (spec?.pages ?? []).map((p) => {
    // `page` is the Pages List position, so it indexes the extracted list.
    // Falling back to the number keeps a spec JSON — which has no workbook and
    // therefore no tabs — usable rather than blank.
    const entry = extraction?.pages?.[p.page - 1];
    return {
      specPage: p.page,
      tab: entry?.tab || String(p.page),
      name: entry?.name || p.name || '',
      kind: p.kind,
      identifying: p.identifyingText ?? entry?.identifyingText ?? '',
      /** Where the last run put it, which is what "automatic" means here. */
      auto: report?.pages.find((r) => r.specPage === p.page)?.page ?? null,
    };
  }), [spec, extraction, report]);

  /** The rendered page images the last run already produced — free thumbnails. */
  const thumbs = useMemo(() => {
    const m = new Map<number, string>();
    for (const p of report?.pages ?? []) if (p.dataUrl) m.set(p.page, p.dataUrl);
    return m;
  }, [report]);

  const pdfPages = useMemo(
    () => Array.from({ length: pdfPageCount }, (_, i) => i + 1),
    [pdfPageCount],
  );

  /** Which sheets claim a PDF page, by hand in this draft or automatically. */
  const claims = useMemo(() => {
    const byHand = new Map<number, string[]>();
    const auto = new Map<number, string[]>();
    for (const s of sheets) {
      const at = draft[s.specPage];
      if (at != null) {
        byHand.set(at, [...(byHand.get(at) ?? []), s.tab]);
      } else if (s.auto != null) {
        auto.set(s.auto, [...(auto.get(s.auto) ?? []), s.tab]);
      }
    }
    return { byHand, auto };
  }, [sheets, draft]);

  const pair = (specPage: number, pdfPage: number) => {
    setDraft((d) => ({ ...d, [specPage]: pdfPage }));
    setPicked(null);
  };

  const unpair = (specPage: number) => setDraft((d) => {
    const next = { ...d };
    delete next[specPage];
    return next;
  });

  const clickSheet = (specPage: number) => {
    if (picked?.side === 'pdf') return pair(specPage, picked.n);
    return setPicked(
      picked?.side === 'sheet' && picked.n === specPage ? null : { side: 'sheet', n: specPage },
    );
  };

  const clickPdf = (pdfPage: number) => {
    if (picked?.side === 'sheet') return pair(picked.n, pdfPage);
    return setPicked(
      picked?.side === 'pdf' && picked.n === pdfPage ? null : { side: 'pdf', n: pdfPage },
    );
  };

  /** The command line for the same pairing, which is the proof it is one thing. */
  const asFlag = useMemo(() => Object.entries(draft)
    .map(([a, b]) => [Number(a), b] as const)
    .sort((x, y) => x[0] - y[0])
    .map(([a, b]) => `${a}:${b}`)
    .join(','), [draft]);

  const same = useMemo(() => {
    const norm = (m: Record<number, number>) => Object.entries(m)
      .map(([a, b]) => `${a}:${b}`).sort().join(',');
    return norm(draft) === norm(pageMap);
  }, [draft, pageMap]);

  if (!open || !spec) return null;

  const hint = picked?.side === 'sheet'
    ? `Now pick the PDF page that sheet ${sheets.find((s) => s.specPage === picked.n)?.tab ?? ''} describes.`
    : picked?.side === 'pdf'
      ? `Now pick the sheet that describes PDF page ${picked.n}.`
      : 'Click a sheet, then the PDF page it describes — or the other way round.';

  return (
    <div className="sp-map-backdrop" onClick={close} role="presentation">
      <div
        className="sp-map"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sp-map-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="sp-map-head">
          <div>
            <h2 id="sp-map-title">Pair sheets with PDF pages</h2>
            <p>
              Pages are normally found by their <strong>identifying text</strong>, which keeps
              working when a page is added or dropped. Pair them here when that text has
              changed but the document is right.
            </p>
          </div>
          <button className="sp-map-x" onClick={close} title="Close (Esc)" aria-label="Close">✕</button>
        </header>

        <p className="sp-map-hint" aria-live="polite">{hint}</p>

        <div className="sp-map-cols">
          <section className="sp-map-col" aria-label="Sheets in the workbook">
            <h3>Sheet <span className="sp-map-n">{sheets.length}</span></h3>
            <div className="sp-map-grid">
              {sheets.map((s) => {
                const at = draft[s.specPage];
                const on = picked?.side === 'sheet' && picked.n === s.specPage;
                const lit = picked?.side === 'pdf'
                  ? at === picked.n
                  : picked?.side === 'sheet' && picked.n === s.specPage;
                return (
                  <div
                    key={s.specPage}
                    className={`sp-map-cell sheet ${on ? 'picked' : ''} ${lit ? 'lit' : ''} ${at != null ? 'byhand' : ''}`}
                  >
                    <button
                      className="sp-map-hit"
                      onClick={() => clickSheet(s.specPage)}
                      aria-pressed={on}
                      title={s.identifying
                        ? `Identifying text: “${s.identifying}”`
                        : 'This page has no identifying text, so it can only be found by its position.'}
                    >
                      <span className="sp-map-tab">{s.tab}</span>
                      <span className="sp-map-name">{s.name || `Page ${s.specPage}`}</span>
                      <span className={`sp-map-to ${at != null ? 'byhand' : ''}`}>
                        {at != null
                          ? `→ PDF page ${at}`
                          : s.auto != null
                            ? `→ page ${s.auto} by its text`
                            // Before the first run there is no binding to
                            // report, and saying "not found" of a page nobody
                            // has looked for yet is simply untrue.
                            : report ? 'not found in this PDF' : 'not checked yet'}
                      </span>
                    </button>
                    {at != null && (
                      <button
                        className="sp-map-undo"
                        onClick={() => unpair(s.specPage)}
                        title="Back to finding it by its identifying text"
                        aria-label={`Unpair sheet ${s.tab}`}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <section className="sp-map-col" aria-label="Pages in the PDF">
            <h3>PDF page <span className="sp-map-n">{pdfPageCount}</span></h3>
            <div className="sp-map-grid pages">
              {pdfPages.map((n) => {
                const hand = claims.byHand.get(n) ?? [];
                const auto = claims.auto.get(n) ?? [];
                const on = picked?.side === 'pdf' && picked.n === n;
                const lit = picked?.side === 'sheet'
                  ? draft[picked.n] === n
                  : on;
                const thumb = thumbs.get(n);
                return (
                  <button
                    key={n}
                    className={`sp-map-cell page ${on ? 'picked' : ''} ${lit ? 'lit' : ''} ${hand.length ? 'byhand' : ''}`}
                    onClick={() => clickPdf(n)}
                    aria-pressed={on}
                    title={hand.length
                      ? `Paired by hand with sheet ${hand.join(', ')}`
                      : auto.length
                        ? `Found by the identifying text of sheet ${auto.join(', ')}`
                        : 'No sheet checks this page'}
                  >
                    <span
                      className="sp-map-thumb"
                      style={thumb ? { backgroundImage: `url(${thumb})` } : undefined}
                    >
                      {!thumb && <span className="sp-map-blank">{n}</span>}
                    </span>
                    <span className="sp-map-pn">{n}</span>
                    <span className={`sp-map-claim ${hand.length ? 'byhand' : auto.length ? '' : 'none'}`}>
                      {/* Named, not a bare number: under a page number, a
                          lone "2" reads as another page number. */}
                      {hand.length
                        ? `sheet ${hand.join(', ')}`
                        : auto.length
                          ? `sheet ${auto.join(', ')}`
                          : 'unchecked'}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <footer className="sp-map-foot">
          {/* The same pairing as the command line takes it. It is here because
              it is true, not as a curiosity: a pairing worked out by eye in
              the app is the thing a person then puts in a script. */}
          <code className="sp-map-flag" title="The same pairing on the command line">
            {asFlag ? `pdfsuite spec … --pages "${asFlag}"` : 'every page found by its identifying text'}
          </code>
          <div className="sp-map-acts">
            <button
              className="btn quiet"
              onClick={() => setDraft({})}
              disabled={!Object.keys(draft).length}
            >
              Reset to automatic
            </button>
            <button className="btn quiet" onClick={close}>{same ? 'Close' : 'Cancel'}</button>
            <button
              className="btn"
              onClick={() => applyPageMap(draft)}
              disabled={same || running}
              title={same ? 'Nothing has changed' : 'Pair them and check again'}
            >
              Apply and check
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
