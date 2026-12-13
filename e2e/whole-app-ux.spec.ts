import { expect, test } from '@playwright/test';

test('parent child choice stays in sync across home, diary, reports, and fees', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open sample parent account' }).click();
  await page.getByRole('button', { name: 'Choose a child. Currently showing Aayan Sharma' }).click();
  await page.getByRole('button', { name: /Mira Sharma/ }).click();

  await page.getByRole('tab', { name: 'Diary tab' }).click();
  await expect(page.getByText('Grade 7 · Batch A').first()).toBeVisible();
  await page.getByRole('tab', { name: 'Reports tab' }).click();
  await expect(page.getByRole('button', { name: /Change child for reports\. Currently showing Mira Sharma/ })).toBeVisible();
  await page.getByRole('tab', { name: 'Fees tab' }).click();
  await expect(page.getByRole('button', { name: /Currently showing Mira Sharma/ }).last()).toBeVisible();
});

test('admin starts with whole-centre data, scopes cleanly, and resets to all classes', async ({ page }) => {
  await page.setViewportSize({ width: 1365, height: 900 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open sample admin portal' }).click();

  await expect(page.getByText('Centre overview', { exact: true }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Filter standard: All standards' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Filter batch: All batches' })).toBeVisible();
  await expect(page.getByText('Grade 9', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Grade 12', { exact: true }).first()).toBeVisible();

  await page.getByRole('button', { name: 'Filter standard: All standards' }).click();
  const standardDialog = page.getByRole('dialog', { name: 'Choose a standard' });
  await expect(standardDialog).toBeVisible();
  await standardDialog.getByRole('button', { name: 'Grade 10', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Filter standard: Grade 10' })).toBeVisible();

  await page.getByRole('button', { name: 'Filter batch: All batches' }).click();
  const batchDialog = page.getByRole('dialog', { name: 'Choose a batch' });
  await expect(batchDialog).toBeVisible();
  await batchDialog.getByRole('button', { name: 'Batch B', exact: true }).click();
  await expect(page.getByText('Grade 10', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Grade 9', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Show all classes' }).click();
  await expect(page.getByRole('button', { name: 'Filter standard: All standards' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Filter batch: All batches' })).toBeVisible();
  await expect(page.getByText('Grade 12', { exact: true }).first()).toBeVisible();
});

test('admin sidebar expands on hover and every section opens', async ({ page }) => {
  await page.setViewportSize({ width: 1365, height: 900 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open sample admin portal' }).click();

  const rail = page.getByRole('button', { name: 'Faculty', exact: true });
  await expect(rail).toBeVisible();
  await rail.hover();
  await expect(page.getByText('CENTRE WORKSPACE')).toBeVisible();
  await page.getByRole('button', { name: 'Faculty', exact: true }).click();
  await expect(page.getByText('Faculty', { exact: true }).last()).toBeVisible();

  for (const [label, heading] of [
    ['Students', 'Students'],
    ['Diary submissions', 'Diary submissions'],
    ['Timetable', 'Timetable'],
    ['Requests', 'Requests'],
    ['Fees', 'Fees'],
    ['Syllabus', 'Syllabus progress'],
    ['Announcements', 'Announcements'],
    ['Overview', 'Centre overview'],
  ]) {
    await page.getByRole('button', { name: label, exact: true }).first().click();
    await expect(page.getByText(heading, { exact: true }).first()).toBeVisible();
  }
});

test('admin faculty, student and fee workspaces expose the requested details and local actions', async ({ page }) => {
  await page.setViewportSize({ width: 1365, height: 900 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open sample admin portal' }).click();

  await page.getByRole('button', { name: 'Faculty', exact: true }).click();
  await expect(page.getByText('Teacher directory', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Mira Shah/ }).last().click();
  await expect(page.getByText('Subject syllabus progress', { exact: true })).toBeVisible();
  await expect(page.getByText('Prepare check-in', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'View published diaries' }).first().click();
  const diaryDialog = page.getByRole('dialog', { name: 'Mira Shah published diaries' });
  await expect(diaryDialog).toBeVisible();
  await expect(diaryDialog.getByText('IN CLASS', { exact: true })).toBeVisible();
  await expect(diaryDialog.getByText('HOMEWORK', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Close published diaries' }).click();

  await page.getByRole('button', { name: 'Students', exact: true }).click();
  await expect(page.getByText('92%', { exact: true })).toBeVisible();
  await expect(page.getByText('Attendance follow-up', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Reports' }).click();
  await expect(page.getByText('Student reports', { exact: true })).toBeVisible();
  await expect(page.getByText('Subject averages', { exact: true })).toBeVisible();
  await expect(page.getByText('Assessment activity', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'This week' }).click();
  await expect(page.getByText(/this week · sample results/)).toBeVisible();
  await page.getByRole('tab', { name: 'Remarks' }).click();
  await expect(page.getByText('Student remarks', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Most remarks' }).click();
  await expect(page.getByText('2 remarks', { exact: true }).first()).toBeVisible();
  await page.getByRole('tab', { name: 'Learners' }).click();
  await page.getByRole('textbox', { name: 'Search student name, roll number or class' }).fill('Sara');
  await page.getByRole('button', { name: /Sara Khan/ }).click();
  await expect(page.getByText('Academic overview', { exact: true })).toBeVisible();
  await expect(page.getByText('Fees and remarks', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Call guardian' }).click();
  await expect(page.getByText(/no call was placed/)).toBeVisible();

  await page.getByRole('button', { name: 'Fees', exact: true }).click();
  await expect(page.getByText('TOTAL FEE DEMAND', { exact: true })).toBeVisible();
  await expect(page.getByText('₹6,10,000', { exact: true })).toBeVisible();
  await expect(page.getByText('₹5,24,000', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Dual board track', exact: true }).click();
  await expect(page.getByText('₹1,45,000', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'All boards', exact: true }).click();
  const cbseCard = page.getByRole('button', { name: /CBSE NATIONAL/ }).last();
  await cbseCard.scrollIntoViewIfNeeded();
  await cbseCard.click();
  await expect(page.getByText('Batch A', { exact: true }).first()).toBeVisible();
  await page.getByRole('tab', { name: 'Critical overdue' }).click();
  await expect(page.getByText('Aarav Mehta', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Prepare reminder' }).first().click();
  await expect(page.getByText(/No SMS or WhatsApp message was sent/)).toBeVisible();
});

test('admin Students and Fees reflow without horizontal scrolling on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open sample admin portal' }).click();
  await page.getByRole('button', { name: 'Students', exact: true }).click();
  await expect(page.getByRole('tab', { name: 'Reports' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Remarks' })).toBeVisible();
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('button', { name: 'Fees', exact: true }).click();
  await expect(page.getByText('TOTAL FEE DEMAND', { exact: true })).toBeVisible();
  const documentWidth = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth));
  expect(documentWidth).toBeLessThanOrEqual(390);
});

test('teacher daily update and check-in controls complete their local preview journeys', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open sample teacher workspace' }).click();

  await expect(page.getByRole('button', { name: 'Prepare review' })).toBeVisible();
  await page.getByRole('textbox', { name: 'Manual class diary entry' }).fill('We introduced gravitational force and discussed mass.');
  await page.getByRole('textbox', { name: 'Manual class homework' }).fill('Complete questions 1 to 3.');
  await page.getByRole('textbox', { name: 'Manual syllabus review' }).fill('Review the Gravitation chapter before confirming topics.');
  await page.getByRole('textbox', { name: 'Manual student remark' }).fill('Aayan helped his group finish the exercise.');
  await page.getByRole('button', { name: 'Save manual update' }).click();
  await expect(page.getByText('Manual update saved', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Search or add a student' }).click();
  await expect(page.getByText('Choose students to add to attendance')).toBeVisible();
  await page.getByRole('textbox', { name: 'Search all students in the batch' }).fill('Sara');
  await expect(page.getByText('Sara Khan')).toBeVisible();
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Mark Sara Khan present' })).toBeVisible();
  await page.getByRole('button', { name: 'Mark Sara Khan absent' }).click();
  await page.getByRole('button', { name: 'Close student roster' }).last().click();
  await expect(page.getByText('Choose students to add to attendance')).toBeHidden();

  await page.getByRole('textbox', { name: 'Whole class update note' }).fill('Aayan and Shivam were absent. We started Gravitation. Homework: questions 1 to 3.');
  await page.getByRole('button', { name: 'Prepare review' }).click();
  await expect(page.getByText('Review and edit', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Confirm .* selected sections/ }).click();
  await expect(page.getByText('UPDATED', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Check-in' }).click();
  await page.getByRole('button', { name: 'Mark present' }).click();
  await expect(page.getByRole('button', { name: 'Present', exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'View current term plan' }).click();
  await expect(page.getByRole('button', { name: 'Edit current plan' })).toBeVisible();
  await page.getByRole('button', { name: 'Edit current plan' }).click();
  await expect(page.getByRole('button', { name: 'Save now' })).toBeDisabled();

  await page.getByRole('button', { name: 'View all' }).click();
  await expect(page.getByRole('textbox', { name: 'Search work history' })).toBeVisible();
  await page.getByRole('textbox', { name: 'Search work history' }).fill('Teacher check-in');
  await expect(page.getByText(/Teacher check-in/).first()).toBeVisible();

  await page.getByRole('button', { name: 'Write a request' }).click();
  await page.getByRole('textbox', { name: 'Leave start date, year month day' }).fill('2026-12-11');
  await page.getByRole('textbox', { name: 'Leave end date, year month day' }).fill('2026-12-12');
  await page.getByRole('textbox', { name: 'Leave request reason' }).fill('Personal appointment.');
  await page.getByRole('button', { name: 'Save leave application preview' }).click();
  await expect(page.getByText(/Leave application added to local work history/)).toBeVisible();

  await page.getByRole('button', { name: /Open announcements/ }).click();
  await expect(page.getByRole('dialog', { name: 'Announcement' })).toBeVisible();
  await page.getByRole('textbox', { name: 'Ask a question about this announcement' }).fill('Could you clarify the timing?');
  const announcementDialog = page.getByRole('dialog', { name: 'Announcement' });
  await announcementDialog.getByRole('button', { name: 'Send question' }).click();
  await expect(announcementDialog.getByText('Could you clarify the timing?')).toBeVisible();
});
