import { expect, test } from '@playwright/test';

test('parent can compare progress and inspect assessment results', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open sample parent account' }).click();
  await page.getByRole('tab', { name: 'Reports tab' }).click();

  await expect(page.getByText('Progress, at a glance.')).toBeVisible();
  await expect(page.getByText('OVERALL ASSESSMENT AVERAGE', { exact: true })).toBeVisible();
  await expect(page.getByText('78', { exact: true })).toBeVisible();
  await expect(page.getByText('A stronger recent stretch')).toBeVisible();
  await expect(page.getByText('+6 pts')).toBeVisible();
  await expect(page.getByText('75%', { exact: true })).toBeVisible();
  await expect(page.getByText('81%', { exact: true })).toBeVisible();
  await expect(page.getByText('18 of 31 units')).toBeVisible();
  await expect(page.getByText('Syllabus progress', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('58%', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'View detailed syllabus progress' }).click();
  const syllabusDetails = page.getByRole('dialog', { name: 'Syllabus coverage' });
  await expect(syllabusDetails.getByText('18 / 31 units')).toBeVisible();
  await syllabusDetails.getByRole('tab', { name: 'This month' }).click();
  await expect(syllabusDetails.getByRole('tab', { name: 'This month, selected' })).toBeVisible();
  await page.getByRole('button', { name: 'Close syllabus details' }).click();
  await expect(page.getByText('Aayan 78%', { exact: true })).toHaveCount(0);

  await page.getByRole('button', { name: 'Exams' }).click();
  const exam = page.getByRole('button', { name: 'English, Reading assessment, scored 37 out of 50' });
  await expect(exam).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mathematics, Unit check, scored 31 out of 40' })).toHaveCount(0);
  await page.getByRole('button', { name: 'All', exact: true }).click();
  const termPicker = page.getByRole('button', { name: /Assessment term: All terms/ });
  await termPicker.click();
  await page.getByRole('button', { name: 'Term 1', exact: true }).click();
  await expect(page.getByRole('button', { name: /Assessment term: Term 1/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Term 1', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Mathematics, Unit check, scored 25 out of 40' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'English, Reading assessment, scored 37 out of 50' })).toHaveCount(0);
  await page.getByRole('button', { name: /Assessment term: Term 1/ }).click();
  await page.getByRole('button', { name: 'All terms', exact: true }).click();
  await exam.click();
  await expect(page.getByText('Aayan’s score 74% · batch average 76%')).toBeVisible();

  await page.getByRole('button', { name: 'All', exact: true }).click();
  await page.getByRole('button', { name: /View Term 2 results/ }).click();
  const termSheet = page.getByRole('dialog', { name: 'Term 2 results' });
  await expect(termSheet).toBeVisible();
  await expect(termSheet.getByRole('button', { name: 'Mathematics, Unit check, scored 31 out of 40' })).toBeVisible();
  await page.getByRole('button', { name: 'Close details' }).click();
  await page.getByRole('button', { name: 'View all results' }).click();
  const resultsSheet = page.getByRole('dialog', { name: 'Assessment results' });
  await expect(resultsSheet).toBeVisible();
  await expect(resultsSheet.getByRole('button', { name: 'Mathematics, Unit check, scored 25 out of 40' })).toBeVisible();
  await expect(resultsSheet.getByText('TODAY', { exact: true })).toBeVisible();
  await expect(resultsSheet.getByText('YESTERDAY', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Close details' }).click();

  await page.getByRole('button', { name: 'View past results' }).click();
  const pastResultsSheet = page.getByRole('dialog', { name: 'Past results' });
  await expect(pastResultsSheet).toBeVisible();
  await expect(page.getByText('+12 percentage points up')).toBeVisible();
  await expect(page.getByText('Aayan · Batch average 75% → 83%')).toBeVisible();
  await page.getByRole('button', { name: 'Close details' }).click();

  await expect(page.getByText('Aayan explained the last two algebra examples clearly and helped a classmate check their work.').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'View all teacher remarks' })).toBeVisible();
  await page.getByRole('button', { name: 'View all teacher remarks' }).click();
  const remarksSheet = page.getByRole('dialog', { name: 'Teacher remarks' });
  await expect(remarksSheet).toBeVisible();
  const latestRemark = remarksSheet.getByText('Aayan explained the last two algebra examples clearly and helped a classmate check their work.');
  const olderRemark = remarksSheet.getByText('Aayan stayed focused through the reading activity and supported his group discussion.');
  await expect(olderRemark).toBeVisible();
  expect((await latestRemark.boundingBox())?.y).toBeLessThan((await olderRemark.boundingBox())?.y ?? 0);
  await page.getByRole('button', { name: 'Close details' }).click();
  await expect(page.getByText('See what’s happening in class', { exact: true })).toHaveCount(0);
});
