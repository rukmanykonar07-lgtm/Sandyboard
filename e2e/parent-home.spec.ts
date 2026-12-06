import { expect, test } from '@playwright/test';
import { summarizeSyllabusUnits } from '../apps/mobile/src/features/home/syllabus-utils';
import { getSyllabusPercent, summarizeSyllabusProgress } from '../apps/mobile/src/features/home/syllabus-math';

test('syllabus coverage counts completed units and shows the current unit separately', () => {
  const summary = summarizeSyllabusUnits('math', 'Mathematics', [
    { id: '1', unit_code: '2.1', title: 'Polynomials', status: 'completed', completed_on: '2026-12-02' },
    { id: '2', unit_code: '2.2', title: 'Polynomials practice', status: 'in_progress', completed_on: null },
    { id: '3', unit_code: '3.1', title: 'Linear equations', status: 'planned', completed_on: null },
  ]);

  expect(summary).toEqual({
    id: 'math',
    subjectName: 'Mathematics',
    completedUnits: 1,
    totalUnits: 3,
    percentComplete: 33,
    currentUnit: '2.2 · Polynomials practice',
    completedUnitDates: ['2026-12-02'],
    topics: [
      { id: '1', code: '2.1', title: 'Polynomials', status: 'completed', completedOn: '2026-12-02' },
      { id: '2', code: '2.2', title: 'Polynomials practice', status: 'in_progress', completedOn: null },
      { id: '3', code: '3.1', title: 'Linear equations', status: 'planned', completedOn: null },
    ],
    termNumber: null,
  });
  expect(summarizeSyllabusUnits('empty', 'English', [])).toBeNull();
  expect(getSyllabusPercent(7, 12)).toBe(58);
  expect(getSyllabusPercent(12, 12)).toBe(100);
  expect(getSyllabusPercent(13, 12)).toBeNull();
  expect(getSyllabusPercent(0, 0)).toBeNull();
  expect(summarizeSyllabusProgress([{ completedUnits: 7, totalUnits: 12 }, { completedUnits: 6, totalUnits: 10 }, { completedUnits: 5, totalUnits: 9 }]))
    .toEqual({ completedUnits: 18, totalUnits: 31, percent: 58 });
});

test('parent can review a learner’s weekly and monthly attendance', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open sample parent account' }).click();

  await expect(page.getByText('Sample parent view')).toBeVisible();
  await expect(page.getByText('Aayan Sharma', { exact: true })).toBeVisible();
  await expect(page.getByText('WEEKLY ATTENDANCE')).toBeVisible();
  await expect(page.getByText('Syllabus progress', { exact: true })).toBeVisible();
  await expect(page.getByText('58%', { exact: true })).toBeVisible();
  await expect(page.getByText('7 of 12 topics covered')).toBeVisible();

  await page.getByRole('button', { name: 'View syllabus coverage details' }).click();
  const syllabusSheet = page.getByRole('dialog', { name: 'Syllabus coverage' });
  await expect(syllabusSheet).toBeVisible();
  await expect(syllabusSheet.getByText('18')).toBeVisible();
  await expect(syllabusSheet.getByText('Recent coverage', { exact: true })).toBeVisible();
  const mathRow = syllabusSheet.getByRole('button', { name: /Mathematics: 7 of 12 topics covered/ });
  await expect(mathRow).toBeVisible();
  await expect(syllabusSheet.getByRole('progressbar', { name: 'Mathematics: 7 of 12 topics covered overall, 58%' })).toBeVisible();
  await mathRow.click();
  await expect(syllabusSheet.getByText('Covered · 7')).toBeVisible();
  await expect(syllabusSheet.getByText('To be covered · 4')).toBeVisible();
  await syllabusSheet.getByRole('tab', { name: 'Today' }).click();
  await expect(syllabusSheet.getByText('1 recent', { exact: true })).toBeVisible();
  await syllabusSheet.getByRole('tab', { name: 'This month' }).click();
  await expect(syllabusSheet.getByRole('tab', { name: 'This month, selected' })).toBeVisible();
  await page.getByRole('button', { name: 'Close syllabus details' }).click();

  await page.getByRole('button', { name: 'View monthly details' }).click();
  const monthLabel = page.getByText(/^[A-Za-z]+ \d{4}$/);
  await expect(monthLabel).toBeVisible();
  await expect(page.getByText('Recorded this month')).toBeVisible();

  const currentMonth = await monthLabel.textContent();
  const [monthName, yearText] = (currentMonth ?? '').split(' ');
  const currentMonthDate = new Date(`${monthName} 1, ${yearText}`);
  const nextMonth = new Date(currentMonthDate.getFullYear(), currentMonthDate.getMonth() + 1, 1);
  const expectedNextMonth = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(nextMonth);
  await page.getByRole('button', { name: 'Next month' }).click();
  await expect(monthLabel).toHaveText(expectedNextMonth);
  await page.getByRole('button', { name: 'Previous month' }).click();
  await expect(monthLabel).toHaveText(currentMonth ?? '');

  const daysAtGlance = page.getByText('Days at a glance');
  await daysAtGlance.scrollIntoViewIfNeeded();
  await expect(daysAtGlance).toBeVisible();
  await expect(page.getByText('Present', { exact: true }).last()).toBeVisible();
  await expect(page.getByText('Absent', { exact: true }).last()).toBeVisible();

  await page.getByRole('button', { name: 'Close details' }).click();
  await expect(page.getByRole('button', { name: /Centre updates, unread updates/ })).toBeVisible();
  await page.getByRole('button', { name: /Centre updates/ }).click();
  await expect(page.getByText('Parent–teacher check-in').last()).toBeVisible();
  await expect(page.getByText('NEW · TAP WHEN READ')).toBeVisible();
  await page.getByRole('button', { name: /Parent–teacher check-in\. Unread/ }).click();
  await expect(page.getByRole('button', { name: /Centre updates, no unread updates/ })).toBeVisible();
  await page.getByRole('button', { name: 'Close announcements' }).click();
});

test('sample records are clearly labelled and can be exited', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open sample parent account' }).click();
  await expect(page.getByText('These records are for preview only.')).toBeVisible();

  await page.getByRole('button', { name: 'Open account options' }).click();
  await expect(page.getByText('Previewing sample records on this development build.')).toBeVisible();
  await page.getByRole('button', { name: 'Exit sample view' }).last().click();
  await expect(page.getByRole('button', { name: 'Open sample parent account' })).toBeVisible();
});

test('parent can switch between linked siblings', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open sample parent account' }).click();
  await page.getByRole('button', { name: 'Choose a child. Currently showing Aayan Sharma' }).click();
  await expect(page.getByText('Choose a child', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Mira Sharma/ }).click();
  await expect(page.getByRole('button', { name: /Currently showing Mira Sharma/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Currently showing Mira Sharma/ }).getByText('Grade 7 · Batch A', { exact: true })).toBeVisible();
});

test('home All notes opens the full remarks list', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open sample parent account' }).click();
  await page.getByRole('button', { name: 'Open full teacher remarks list' }).click();
  const remarksSheet = page.getByRole('dialog', { name: 'Teacher remarks' });
  await expect(remarksSheet).toBeVisible();
  await expect(remarksSheet.getByText('Aayan explained the last two algebra examples clearly and helped a classmate check their work.')).toBeVisible();
  await expect(remarksSheet.getByText('Aayan stayed focused through the reading activity and supported his group discussion.')).toBeVisible();
});
