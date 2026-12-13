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

test('teacher sample can edit a term plan and review a partial diary topic safely', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open sample parent account' }).click();
  await page.getByRole('button', { name: 'Open account options' }).click();
  await page.getByRole('button', { name: 'Open teacher sample' }).click();

  await expect(page.getByText('Syllabus tracker')).toBeVisible();
  await expect(page.getByText('Grade 10 · Batch B').last()).toBeVisible();
  await expect(page.getByText(/15 core topics are included automatically/)).toBeVisible();
  await page.getByRole('button', { name: 'Term 2' }).click();
  await page.getByRole('button', { name: 'Save term 2 plan' }).click();
  await expect(page.getByText(/Term 2 draft saved with 1 chapter and 15 topics from \d{4}-\d{2}-\d{2}/)).toBeVisible();

  await page.getByRole('tab', { name: /Diary review/ }).click();
  const partialSuggestion = page.getByText(/We started Kepler's first law and will continue next class/);
  await expect(partialSuggestion).toBeVisible();
  await page.getByTestId('diary-review-diary-003-partial-topic').getByRole('button', { name: 'Confirm complete' }).click();
  await expect(page.getByText('Reviewed · confirmed').first()).toBeVisible();
  await page.getByRole('tab', { name: 'Term plan' }).click();
  await expect(page.getByText('13% covered')).toBeVisible();
});

test('teacher can publish a typed sample diary and see its topic match in the review queue', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open sample parent account' }).click();
  await page.getByRole('button', { name: 'Open account options' }).click();
  await page.getByRole('button', { name: 'Open teacher sample' }).click();
  await page.getByRole('tab', { name: 'Class diary' }).click();

  await page.getByRole('textbox', { name: 'Class diary lesson' }).fill("Today we taught Kepler's first law.");
  await page.getByRole('textbox', { name: 'Class diary homework' }).fill('Read the second law for the next class.');
  await page.getByRole('button', { name: 'Publish sample diary' }).click();

  await expect(page.getByRole('tab', { name: /Diary review/ })).toBeVisible();
  await expect(page.getByText("Today we taught Kepler's first law.")).toBeVisible();
  await expect(page.getByTestId(/diary-review-demo-teacher-diary-/).getByText("Kepler's first law", { exact: true })).toBeVisible();
});
