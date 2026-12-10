import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SalaryDeductionCard, SalaryScale, salaryDeductionText } from '@/components/report/SalaryDeduction';
import { scoringConfig } from '@/lib/report';

const text = (html: string) => html.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');

describe('"How scoring works" salary deduction card', () => {
  const html = renderToStaticMarkup(<SalaryDeductionCard />);

  it('renders the title, intro, salary note and one-deduction line', () => {
    expect(html).toContain(salaryDeductionText.title);
    expect(html).toContain(salaryDeductionText.intro);
    expect(html).toContain('This amount will be deducted from your total salary.');
    expect(html).toContain(salaryDeductionText.oneOnly);
  });

  it('renders the 5 rows from config', () => {
    expect(html.match(/<tr>/g)).toHaveLength(5); // body rows (the header row has a class)
    const t = text(html);
    for (const row of [
      '4.00 or above|No deduction',
      'Below 4|−500 PKR',
      'Below 3.5|−1,000 PKR',
      'Below 3|−1,500 PKR',
      'Below 2.5|−2,000 PKR',
    ])
      expect(t).toContain(row);
  });

  it('follows config changes instead of hard-coded rows', () => {
    const cfg = { ...scoringConfig, salaryDeductionTiers: [{ below: 4.2, deductPKR: 750 }] };
    const t = text(renderToStaticMarkup(<SalaryDeductionCard config={cfg} />));
    expect(t).toContain('4.20 or above|No deduction');
    expect(t).toContain('Below 4.2|−750 PKR');
    expect(t).not.toContain('Below 3.5');
  });

  it('never mentions the removed rules', () => {
    const all = html + renderToStaticMarkup(<SalaryScale />);
    expect(all).not.toMatch(/4\.5|student is removed|count half/i);
  });
});

describe('salary scale', () => {
  it('shows the band ticks and amounts, with no personal marker', () => {
    const t = text(renderToStaticMarkup(<SalaryScale />));
    for (const tick of ['|1|', '|2.5|', '|3|', '|3.5|', '|4|', '|5|']) expect(t).toContain(tick);
    for (const amount of ['−2,000', '−1,500', '−1,000', '−500', 'None']) expect(t).toContain(amount);
    expect(t).not.toMatch(/You /);
  });
});
