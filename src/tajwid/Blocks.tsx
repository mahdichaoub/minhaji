// A lesson's text blocks, drawn as they come from the source (S33). Arabic-Indic digits show as Latin digits.
import type { ReactNode } from 'react';
import { asRuns, digitsLatin } from './logic';
import type { Block, Course, Inline as InlineText } from './types';

/** Runs (or a text with **bold**) as inline text. */
export function Inline({ t }: { t: InlineText | string }) {
  return (
    <>
      {asRuns(t).map((r, i) => (r.b ? <b key={i}>{digitsLatin(r.t)}</b> : <span key={i}>{digitsLatin(r.t)}</span>))}
    </>
  );
}

const BOX_TITLE: Record<'rule' | 'tip' | 'note' | 'warning', string> = {
  rule: 'القاعدة',
  tip: 'حيلةٌ للحفظ',
  note: 'انتبِه',
  warning: 'تنبيهٌ مهمّ',
};

export function Blocks({ blocks, rules }: { blocks: Block[]; rules: Course['rules'] }): ReactNode {
  return blocks.map((b, i) => <BlockView key={i} b={b} rules={rules} />);
}

function BlockView({ b, rules }: { b: Block; rules: Course['rules'] }) {
  switch (b.k) {
    case 'h':
      return <h3 className="tj-h"><Inline t={b.t} /></h3>;
    case 'p':
      return <p className="tj-p"><Inline t={b.t} /></p>;
    case 'quote':
      return <blockquote className="tj-quote"><Inline t={b.t} /></blockquote>;
    case 'ul':
      return <ul className="tj-list">{b.items.map((x, i) => <li key={i}><Inline t={x} /></li>)}</ul>;
    case 'ol':
      return <ol className="tj-list">{b.items.map((x, i) => <li key={i}><Inline t={x} /></li>)}</ol>;
    case 'table':
      return (
        <div className="tj-table" tabIndex={0} role="region" aria-label="جدول">
          <table>
            <thead><tr>{b.head.map((c, i) => <th key={i} scope="col"><Inline t={c} /></th>)}</tr></thead>
            <tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}><Inline t={c} /></td>)}</tr>)}</tbody>
          </table>
        </div>
      );
    case 'rule':
    case 'tip':
    case 'note':
    case 'warning':
      return (
        <aside className={`tj-box tj-${b.k}`} data-testid={b.k === 'rule' ? 'tajwid-rule' : undefined}>
          <p className="tj-box-h">{BOX_TITLE[b.k]}</p>
          <Blocks blocks={b.body} rules={rules} />
        </aside>
      );
    case 'mistake':
      return (
        <div className="tj-mistake">
          <p className="tj-wrong"><span aria-hidden="true">✗ </span><span className="tj-vh">خطأ: </span><Inline t={b.wrong} /></p>
          <p className="tj-right"><span aria-hidden="true">✓ </span><span className="tj-vh">صواب: </span><Inline t={b.right} /></p>
          <p className="tj-why"><b>لماذا؟ </b><Inline t={b.why} /></p>
        </div>
      );
    case 'letters':
      return (
        <div className="tj-letters">
          <p className="tj-box-h">{b.title} · {b.items.length}</p>
          <ul className="tj-lset" aria-label={b.title}>{b.items.map((x, i) => <li key={i} lang="ar">{x}</li>)}</ul>
          {b.mnemonic && <p className="tj-mn" lang="ar">{b.mnemonic}</p>}
          {b.note && <p className="tj-p">{digitsLatin(b.note)}</p>}
          {b.rule && rules[b.rule] && <p className="tj-chip tj-chip-rule">{rules[b.rule]}</p>}
        </div>
      );
    case 'compare':
      return (
        <div className="tj-compare">
          {b.columns.map((c, i) => (
            <div key={i} className="tj-col">
              <p className="tj-box-h">{c.title}</p>
              <ul className="tj-list">{c.points.map((x, j) => <li key={j}><Inline t={x} /></li>)}</ul>
            </div>
          ))}
        </div>
      );
  }
}
