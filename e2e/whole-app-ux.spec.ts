import { expect, test } from "@playwright/test";

test("parent child choice stays in sync across home, diary, reports, and fees", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Open sample parent account" })
    .click();
  await page
    .getByRole("button", {
      name: "Choose a child. Currently showing Aayan Sharma",
    })
    .click();
  await page.getByRole("button", { name: /Mira Sharma/ }).click();

  await page.getByRole("tab", { name: "Diary tab" }).click();
  await expect(page.getByText("Grade 7 · Batch A").first()).toBeVisible();
  await page.getByRole("tab", { name: "Reports tab" }).click();
  await expect(
    page.getByRole("button", {
      name: /Change child for reports\. Currently showing Mira Sharma/,
    }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Fees tab" }).click();
  await expect(
    page.getByRole("button", { name: /Currently showing Mira Sharma/ }).last(),
  ).toBeVisible();
});

test("admin Overview scope filters, quick links, and summary navigation work", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1365, height: 900 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open sample admin portal" }).click();

  const overview = page.getByTestId("admin-overview-dashboard");
  await expect(page.getByText("Today’s overview", { exact: true }).first()).toBeVisible();
  await expect(overview).toBeVisible();
  await expect(overview.getByText("Action queue", { exact: true })).toBeVisible();
  await expect(overview.getByText("Today’s classes", { exact: true })).toBeVisible();
  await expect(overview.getByRole("button", { name: "Timetable ›" })).toBeVisible();
  await expect(overview.getByText("Batch health", { exact: true })).toBeVisible();
  await expect(overview.getByText("Academic performance", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Filter standard: All standards" }).click();
  const standardDialog = page.getByRole("dialog", { name: "Choose a standard" });
  await expect(standardDialog).toBeVisible();
  await standardDialog.getByRole("button", { name: "Grade 10", exact: true }).click();
  await expect(page.getByRole("button", { name: "Filter standard: Grade 10" })).toBeVisible();
  await page.getByRole("button", { name: "Filter batch: All batches" }).click();
  const batchDialog = page.getByRole("dialog", { name: "Choose a batch" });
  await expect(batchDialog).toBeVisible();
  await batchDialog.getByRole("button", { name: "Batch B", exact: true }).click();
  await expect(page.getByRole("button", { name: "Filter batch: Batch B" })).toBeVisible();
  await expect(overview.getByText(/Grade 10 · Batch B/).first()).toBeVisible();
  await expect(overview.getByText(/Grade 9 · Batch/)).toHaveCount(0);
  await page.getByRole("button", { name: "Show all classes" }).click();
  await expect(page.getByRole("button", { name: "Filter standard: All standards" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Filter batch: All batches" })).toBeVisible();
  await expect(overview.getByText(/Grade 12 · Batch/).first()).toBeVisible();

  const quickActions = page.getByTestId("admin-overview-quick-actions");
  await quickActions.getByRole("button", { name: "Open announcements" }).click();
  await expect(overview).toHaveCount(0);
  await page.getByRole("button", { name: "Overview", exact: true }).first().click();
  await expect(overview).toBeVisible();
  await overview.getByRole("button", { name: /STUDENT ATTENDANCE/ }).click();
  await expect(overview).toHaveCount(0);
});

test("admin Overview chart, audience tabs, and quick actions fit and respond at phone widths", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open sample admin portal" }).click();
  const overview = page.getByTestId("admin-overview-dashboard");
  const range = page.getByRole("radiogroup", { name: "Fee trend range" });
  await expect(range.getByRole("radio", { name: "Month" })).toHaveAttribute("aria-checked", "true");
  await range.getByRole("radio", { name: "Week" }).click();
  await expect(range.getByRole("radio", { name: "Week" })).toHaveAttribute("aria-checked", "true");
  await range.getByRole("radio", { name: "All time" }).click();
  await expect(range.getByRole("radio", { name: "All time" })).toHaveAttribute("aria-checked", "true");
  const firstPoint = page.getByRole("button", { name: /Select .* fee collection point/ }).first();
  const selectedTotal = page.getByTestId("fee-trend-selected-total");
  const latestSample = await selectedTotal.textContent();
  await firstPoint.click();
  await expect(selectedTotal).toContainText("sample");
  await expect(selectedTotal).not.toHaveText(latestSample ?? "");
  const axis = page.getByTestId("fee-trend-max-label");
  const chartArea = page.getByTestId("fee-trend-chart").locator("svg");
  const [axisBox, chartBox] = await Promise.all([axis.boundingBox(), chartArea.boundingBox()]);
  expect(axisBox).not.toBeNull();
  expect(chartBox).not.toBeNull();
  expect(axisBox!.x + axisBox!.width).toBeLessThanOrEqual(chartBox!.x + 1);

  const audienceTabs = page.getByRole("tablist", { name: "Message audience" });
  await audienceTabs.getByRole("tab", { name: "Teachers" }).click();
  await expect(overview.getByText("Schedule change", { exact: true })).toBeVisible();
  await audienceTabs.getByRole("tab", { name: "Parents" }).click();
  await expect(overview.getByText("Homework and class note", { exact: true })).toBeVisible();

  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    }));
    expect(dimensions.content, `${width}px page should not scroll horizontally`).toBeLessThanOrEqual(dimensions.viewport);
    const actions = page.getByTestId("admin-overview-quick-actions");
    const actionBox = await actions.boundingBox();
    expect(actionBox).not.toBeNull();
    expect(actionBox!.x).toBeGreaterThanOrEqual(0);
    expect(actionBox!.x + actionBox!.width).toBeLessThanOrEqual(width + 1);
    await expect(actions.getByRole("button")).toHaveCount(4);
    for (const action of await actions.getByRole("button").all()) {
      const box = await action.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(actionBox!.x - 1);
      expect(box!.x + box!.width).toBeLessThanOrEqual(actionBox!.x + actionBox!.width + 1);
    }
    await expect(overview.getByRole("button", { name: /Grade .* average from .* learner records/ }).first()).toBeVisible();
  }
});

test("admin sidebar expands on hover and every section opens", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1365, height: 900 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open sample admin portal" }).click();

  const rail = page.getByRole("button", { name: "Faculty", exact: true });
  await expect(rail).toBeVisible();
  await rail.hover();
  await expect(page.getByText("CENTRE WORKSPACE")).toBeVisible();
  await page.getByRole("button", { name: "Faculty", exact: true }).click();
  await expect(page.getByText("Faculty", { exact: true }).last()).toBeVisible();

  for (const [label, heading] of [
    ["Students", "Students"],
    ["Diary submissions", "Diary submissions"],
    ["Timetable", "Timetable"],
    ["Requests", "Requests"],
    ["Fees", "Fees"],
    ["Syllabus", "Syllabus progress"],
    ["Announcements", "Announcements"],
    ["Overview", "Today’s overview"],
  ]) {
    await page
      .getByRole("button", { name: label, exact: true })
      .first()
      .click();
    await expect(
      page.getByText(heading, { exact: true }).first(),
    ).toBeVisible();
  }
});

test("admin faculty, student and fee workspaces expose the requested details and local actions", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1365, height: 900 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open sample admin portal" }).click();

  await page.getByRole("button", { name: "Faculty", exact: true }).click();
  await expect(
    page.getByText("Faculty directory", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: /Mira Shah/ })
    .last()
    .click();
  await expect(page.getByText("Remarks", { exact: true })).toBeVisible();
  await expect(page.getByText("Alerts sent", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Request decisions", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Published class diary", { exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByText("Prepare check-in", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close teacher profile" }).click();
  await page.getByRole("tab", { name: "Class diary" }).click();
  await page.getByRole("button", { name: "View Anaya Rao published class diary" }).click();
  const diaryDialog = page.getByRole("dialog", {
    name: "Anaya Rao published diaries",
  });
  await expect(diaryDialog).toBeVisible();
  await expect(
    diaryDialog.getByText("IN CLASS", { exact: true }),
  ).toBeVisible();
  await expect(
    diaryDialog.getByText("HOMEWORK", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close published diaries" }).click();

  await page
    .getByRole("button", { name: "Students", exact: true })
    .first()
    .click();
  await expect(page.getByText("92%", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Attendance by class", { exact: true })).toBeVisible();
  await expect(page.getByText("APPROVED LEAVE", { exact: true })).toBeVisible();
  await expect(page.getByText("Approved leave is not counted as an absence.", { exact: true })).toBeVisible();
  await expect(page.getByText("Unexcused", { exact: true })).toBeVisible();
  await expect(page.getByText("PRESENT", { exact: true }).first()).toBeVisible();
  await expect(
    page.getByText("Attendance follow-up", { exact: true }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Reports" }).click();
  await expect(
    page.getByText("Student reports", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Subject averages", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Assessment activity", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "This week" }).click();
  await expect(page.getByText(/this week · results/)).toBeVisible();
  await page.getByRole("button", { name: /Aarav Mehta, Mathematics, 82 of 100/ }).click();
  await expect(page.getByRole("dialog", { name: "Aarav Mehta student profile" })).toBeVisible();
  await page.getByRole("button", { name: "Close student profile" }).click();
  await page.getByRole("tab", { name: "Remarks" }).click();
  await expect(
    page.getByText("Student remarks", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Most remarks" }).click();
  await expect(
    page.getByRole("button", { name: /Open student profile/ }).first(),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Timetable" }).click();
  await expect(page.getByTestId("student-timetable-summary")).toContainText("3 lessons");
  await page.getByRole("tab", { name: "Student directory" }).click();
  await expect(page.getByText("Attendance 96% · Average 82% · Fees due ₹3,500", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Leave requests" }).click();
  await expect(page.getByRole("button", { name: /Sara Khan/ })).toBeVisible();
  await page.getByRole("button", { name: "Needs follow-up" }).click();
  await expect(page.getByRole("button", { name: /Sara Khan/ })).toBeVisible();
  await page.getByRole("button", { name: "All students" }).click();
  await page
    .getByRole("textbox", { name: "Search students by name or roll number" })
    .fill("Sara");
  await page.getByRole("button", { name: /Sara Khan/ }).click();
  await page.getByRole("textbox", { name: "Search students by name or roll number" }).fill("Aarav");
  await expect(page.getByRole("button", { name: /Remove Aarav Mehta from selected students/ })).toBeVisible();
  await expect(
    page.getByText("Selected students", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "View details for selected students" }),
  ).toBeVisible();
  const selectedStudentsPanel = page.getByTestId("selected-students-panel");
  const selectedPanelBottom = await selectedStudentsPanel.evaluate((el) =>
    el.getBoundingClientRect().bottom,
  );
  const lastSelectedCardBottom = Math.max(
    await page.getByTestId("selected-student-card-S-014").evaluate((el) =>
      el.getBoundingClientRect().bottom,
    ),
    await page.getByTestId("selected-student-card-S-051").evaluate((el) =>
      el.getBoundingClientRect().bottom,
    ),
  );
  expect(selectedPanelBottom).toBeGreaterThanOrEqual(lastSelectedCardBottom - 1);
  await expect(
    page.getByRole("button", { name: "View details", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "View details for selected students" })
    .click();
  await expect(
    page.getByText("Academic progress", { exact: true }).last(),
  ).toBeVisible();
  await expect(
    page.getByText("Fees and wellbeing", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Next student" }),
  ).toBeVisible();
  await expect(page.getByRole("img", { name: /Attendance:/ })).toBeVisible();
  const studentDialog = page.getByRole("dialog", { name: /student profile/ });
  const currentStudentLabel = await studentDialog.getAttribute("aria-label");
  await page.getByRole("button", { name: "Next student" }).click();
  await expect(studentDialog).not.toHaveAttribute("aria-label", currentStudentLabel ?? "");
  await page.getByRole("button", { name: "Previous student" }).click();
  await expect(studentDialog).toHaveAttribute("aria-label", currentStudentLabel ?? "");
  await page.getByRole("button", { name: "Call guardian" }).click();
  await expect(page.getByText(/no call was placed/)).toBeVisible();

  await page.getByRole("button", { name: "Fees", exact: true }).click();
  await expect(
    page.getByText("Billed this term", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("₹6,10,000", { exact: true })).toBeVisible();
  await expect(page.getByText("₹5,24,000", { exact: true })).toBeVisible();
  const receiptSearch = page.getByRole("textbox", {
    name: "Search by receipt number, student or roll",
  });
  await receiptSearch.fill("RCPT-S051-2026");
  await expect(
    page.getByRole("button", { name: "View receipt for Sara Khan" }),
  ).toBeVisible();
  await receiptSearch.fill("");
  await expect(
    page.getByRole("button", { name: /Pending verification ₹1,500/ }),
  ).toBeVisible();
  await expect(
    page.getByText("Outstanding balance", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "CBSE national", exact: true }).click();
  await expect(
    page.getByRole("button", { name: /Pending verification ₹0/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "All boards", exact: true }).click();
  await page
    .getByRole("button", { name: /Pending verification ₹1,500/ })
    .click();
  const verificationDialog = page.getByRole("dialog", {
    name: "Pending verification student accounts",
  });
  await expect(verificationDialog.getByText("Ishaan Rao")).toBeVisible();
  await page.getByRole("button", { name: "Close fee account list" }).click();
  await expect(
    page.getByRole("button", { name: "Dual board track", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "All boards", exact: true }).click();
  const cbseCard = page.getByRole("button", { name: /CBSE NATIONAL/ }).last();
  await cbseCard.scrollIntoViewIfNeeded();
  await cbseCard.click();
  await expect(
    page.getByText("Batch A", { exact: true }).first(),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Critical overdue" }).click();
  await expect(
    page.getByText("Aarav Mehta", { exact: true }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Prepare reminder" }).first().click();
  await expect(
    page.getByText(/No SMS or WhatsApp message was sent/),
  ).toBeVisible();
  await page.getByText("Payment reminder plan", { exact: true }).scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: "Select all unpaid" }).click();
  await expect(page.getByText("4 of 4 unpaid accounts selected")).toBeVisible();
  await page.getByRole("button", { name: "Weekly", exact: true }).click();
  await page.getByRole("switch").click();
  await expect(page.getByText(/Reminder plan enabled for 4 selected accounts/)).toBeVisible();
  await page.getByRole("button", { name: "Apply to selected" }).click();
  await expect(page.getByText("Weekly reminders prepared for 4 selected accounts. No message was sent.")).toBeVisible();
  await page.getByRole("button", { name: "Daily for all unpaid" }).click();
  await expect(page.getByText("Daily reminders prepared for all 4 unpaid accounts. No message was sent.")).toBeVisible();
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(page.getByText("0 of 4 unpaid accounts selected")).toBeVisible();
  await page.getByRole("switch").click();
  await expect(page.getByText(/Reminder plan paused for 0 selected accounts/)).toBeVisible();
});

test("admin Students and Fees reflow without horizontal scrolling on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open sample admin portal" }).click();
  await page
    .getByRole("button", { name: "Students", exact: true })
    .first()
    .click();
  await expect(page.getByRole("tab", { name: "Reports" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Remarks" })).toBeVisible();
  await page.getByRole("tab", { name: "Student directory" }).click();
  await page
    .getByRole("textbox", { name: "Search students by name or roll number" })
    .fill("Sara");
  await page.getByRole("button", { name: /Sara Khan/ }).click();
  await page
    .getByRole("button", { name: "View details for selected students" })
    .click();
  await expect(page.getByRole("img", { name: /Attendance:/ })).toBeVisible();
  const studentDetailWidth = await page.evaluate(() =>
    Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
  );
  expect(studentDetailWidth).toBeLessThanOrEqual(390);
  await page.getByRole("button", { name: "Close student profile" }).click();
  await page
    .getByRole("textbox", { name: "Search students by name or roll number" })
    .fill("");
  const phoneTabs = [
    ["Overview", "Attendance by class"],
    ["Reports", "Student reports"],
    ["Remarks", "Student remarks"],
    ["Timetable", "Class timetable"],
  ] as const;
  for (const [tabName, heading] of phoneTabs) {
    const tab = page.getByRole("tab", { name: tabName });
    await tab.click();
    await expect(page.getByText(heading, { exact: true })).toBeVisible();
    const tabWidth = await page.evaluate(() =>
      Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    );
    expect(tabWidth, `${tabName} should fit the phone viewport`).toBeLessThanOrEqual(390);
  }
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByRole("button", { name: "Fees", exact: true }).click();
  await expect(
    page.getByText("Billed this term", { exact: true }),
  ).toBeVisible();
  const documentWidth = await page.evaluate(() =>
    Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
  );
  expect(documentWidth).toBeLessThanOrEqual(390);
});

test("admin faculty compensation, recipient search, and report filter dialogs are operable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1105, height: 536 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open sample admin portal" }).click();

  await page.getByRole("button", { name: "Faculty", exact: true }).click();
  const directoryPanel = page.getByTestId("faculty-directory-panel");
  await page.mouse.move(700, 300); // leave the hover-expanding sidebar before measuring
  await page.waitForTimeout(600);
  const directoryHeight = await directoryPanel.evaluate((el) =>
    el.getBoundingClientRect().height,
  );
  const directoryBottom = await directoryPanel.evaluate((el) =>
    el.getBoundingClientRect().bottom,
  );
  const lastTeacherBottom = await page
    .getByRole("button", { name: "Open Anaya Rao faculty profile" })
    .evaluate((el) => el.getBoundingClientRect().bottom);
  expect(directoryBottom).toBeGreaterThanOrEqual(lastTeacherBottom - 1);
  await page.getByRole("button", { name: "+ Add faculty member" }).click();
  await page.getByRole("textbox", { name: "Faculty member name" }).fill("Nisha Iyer");
  await page.getByRole("textbox", { name: "Subject taught" }).fill("Chemistry");
  await page.getByRole("button", { name: "Save faculty member" }).click();
  await expect(page.getByRole("button", { name: "Open Nisha Iyer faculty profile" })).toBeVisible();
  const expandedDirectoryHeight = await directoryPanel.evaluate((el) =>
    el.getBoundingClientRect().height,
  );
  expect(expandedDirectoryHeight).toBeGreaterThan(directoryHeight + 40);
  await page.getByRole("button", { name: "Open Mira Shah faculty profile" }).click();
  const facultyProfile = page.getByRole("dialog", { name: "Mira Shah faculty profile" });
  await expect(facultyProfile.getByText("Attendance", { exact: true })).toBeVisible();
  await expect(facultyProfile.getByText("Assigned subjects", { exact: true })).toBeVisible();
  await expect(facultyProfile.getByText("Request decisions")).toBeVisible();
  await facultyProfile.getByRole("button", { name: "Close teacher profile" }).click();

  await page.getByRole("tab", { name: /Attendance/ }).click();
  const attendancePanel = page.getByTestId("faculty-attendance-panel");
  const attendanceBottom = await attendancePanel.evaluate((el) =>
    el.getBoundingClientRect().bottom,
  );
  const lastAttendanceBottom = await page
    .getByText("Anaya Rao", { exact: true })
    .last()
    .evaluate((el) => el.getBoundingClientRect().bottom);
  expect(attendanceBottom).toBeGreaterThanOrEqual(lastAttendanceBottom - 1);

  await page.getByRole("tab", { name: /Class diary/ }).click();
  await expect(page.getByTestId("faculty-diary-panel")).toBeVisible();
  await expect(page.getByText("2", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Filter class diaries, currently All" }).click();
  const diaryFilter = page.getByRole("dialog", { name: "Filter class diaries" });
  await diaryFilter.getByRole("radio", { name: /Published/ }).click();
  await page.getByRole("button", { name: "View Anaya Rao published class diary" }).click();
  await expect(page.getByRole("dialog", { name: "Anaya Rao published diaries" })).toBeVisible();
  await page.getByRole("button", { name: "Close published diaries" }).click();

  await page.getByRole("tab", { name: /Salary/ }).click();
  await expect(page.getByText("Faculty salary", { exact: true })).toBeVisible();
  const salaryPanel = page.getByTestId("faculty-salary-panel");
  const salaryPanelBounds = await salaryPanel.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return { height: rect.height, scrollHeight: el.scrollHeight };
  });
  expect(salaryPanelBounds.height).toBeGreaterThanOrEqual(salaryPanelBounds.scrollHeight - 1);
  const salaryPanelBottom = await salaryPanel.evaluate((el) =>
    el.getBoundingClientRect().bottom,
  );
  const salaryReceiptsPanel = page.getByTestId("salary-receipts-panel");
  expect(
    await salaryReceiptsPanel.evaluate((el) => el.getBoundingClientRect().bottom),
  ).toBeLessThanOrEqual(salaryPanelBottom + 1);
  await expect(
    page.getByRole("button", { name: /Record salary for Mira Shah/ }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: /Record salary for Mira Shah/ })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Record salary payment for Mira Shah" }),
  ).toBeVisible();
  await page.getByRole("textbox", { name: "Amount paid in rupees" }).fill("10000");
  await page.getByRole("button", { name: "Record payment and issue receipt" }).click();
  await expect(page.getByText(/Demo salary receipt created for Mira Shah/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Record salary for Mira Shah/ }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: /Record salary for Mira Shah/ })
    .click();
  const salaryDialog = page.getByRole("dialog", {
    name: "Record salary payment for Mira Shah",
  });
  await expect(salaryDialog.getByText("₹22,000", { exact: true })).toBeVisible();
  await salaryDialog.getByRole("textbox", { name: "Amount paid in rupees" }).fill("22000");
  await salaryDialog.getByRole("button", { name: "Record payment and issue receipt" }).click();
  await expect(
    page.getByRole("button", { name: /Salary recorded for Mira Shah/ }),
  ).toBeDisabled();
  await expect(page.getByText("Issued receipts", { exact: true })).toBeVisible();
  await expect(page.getByText(/₹10,000 paid of ₹32,000/)).toBeVisible();
  await expect(page.getByText(/₹22,000 paid of ₹32,000/)).toBeVisible();
  await page.getByRole("button", { name: "View salary receipt for Mira Shah" }).last().click();
  const receiptDialog = page.getByRole("dialog", { name: "Salary receipt" });
  await expect(receiptDialog).toBeVisible();
  await expect(receiptDialog.getByText("₹10,000", { exact: true })).toBeVisible();
  await expect(receiptDialog.getByText(/Payment method: UPI/)).toBeVisible();
  await receiptDialog.getByRole("button", { name: "Close salary receipt" }).click();

  await page
    .getByRole("button", { name: "Announcements", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Faculty", exact: true })
    .last()
    .click();
  await page.getByRole("button", { name: "Search recipients" }).click();
  await page.getByRole("textbox", { name: "Search recipients" }).fill("Mira");
  await expect(page.getByRole("checkbox", { name: "Mira Shah" })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Anaya Rao" })).toHaveCount(
    0,
  );
  await page.getByRole("button", { name: "Students", exact: true }).last().click();
  await page.getByRole("textbox", { name: "Search recipients" }).fill("Sara");
  await expect(page.getByRole("checkbox", { name: "Sara Khan" })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Aarav Mehta" })).toHaveCount(
    0,
  );
  const announcementPanel = page.getByTestId("announcements-panel");
  const announcementBottom = await announcementPanel.evaluate((el) =>
    el.getBoundingClientRect().bottom,
  );
  const recipientBottom = await page
    .getByRole("checkbox", { name: "Sara Khan" })
    .evaluate((el) => el.getBoundingClientRect().bottom);
  expect(announcementBottom).toBeGreaterThanOrEqual(recipientBottom - 1);

  await page
    .getByRole("button", { name: "Students", exact: true })
    .first()
    .click();
  await page.getByRole("tab", { name: "Reports" }).click();
  await page.getByRole("button", { name: /Subject & result filters/ }).click();
  const filterDialog = page.getByRole("dialog", { name: "Assessment filters" });
  await expect(filterDialog).toBeVisible();
  await expect(filterDialog.getByRole("button", { name: "Good progress" })).toBeVisible();
  await expect(filterDialog.getByRole("button", { name: "Making progress" })).toBeVisible();
  await filterDialog.getByRole("button", { name: "Needs support" }).click();
  await filterDialog.getByRole("button", { name: "Apply filters" }).click();
  await expect(
    page.getByRole("button", { name: "Subject & result filters, 1 active" }),
  ).toBeVisible();

  await page.goto("/");
  await page.getByRole("button", { name: "Open sample teacher workspace" }).click();
  await page.getByRole("button", { name: "Check-in" }).click();
  await expect(page.getByText("Salary issued", { exact: true })).toBeVisible();
  await expect(page.getByText("₹22,000", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "View receipt" }).first().click();
  await expect(page.getByText("RECEIPT DETAILS", { exact: true })).toBeVisible();
});

test("teacher daily update and check-in controls complete their local preview journeys", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Open sample teacher workspace" })
    .click();

  await expect(
    page.getByRole("button", { name: "Prepare review" }),
  ).toBeVisible();
  await page
    .getByRole("textbox", { name: "Manual class diary entry" })
    .fill("We introduced gravitational force and discussed mass.");
  await page
    .getByRole("textbox", { name: "Manual class homework" })
    .fill("Complete questions 1 to 3.");
  await page
    .getByRole("textbox", { name: "Manual syllabus review" })
    .fill("Review the Gravitation chapter before confirming topics.");
  await page
    .getByRole("textbox", { name: "Manual student remark" })
    .fill("Aayan helped his group finish the exercise.");
  await page.getByRole("button", { name: "Save manual update" }).click();
  await expect(
    page.getByText("Manual update saved", { exact: true }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Search or add a student" }).click();
  await expect(
    page.getByText("Choose students to add to attendance"),
  ).toBeVisible();
  await page
    .getByRole("textbox", { name: "Search all students in the batch" })
    .fill("Sara");
  await expect(page.getByText("Sara Khan")).toBeVisible();
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Mark Sara Khan present" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Mark Sara Khan absent" }).click();
  await page
    .getByRole("button", { name: "Close student roster" })
    .last()
    .click();
  await expect(
    page.getByText("Choose students to add to attendance"),
  ).toBeHidden();

  await page
    .getByRole("textbox", { name: "Whole class update note" })
    .fill(
      "Aayan and Shivam were absent. We started Gravitation. Homework: questions 1 to 3.",
    );
  await page.getByRole("button", { name: "Prepare review" }).click();
  await expect(
    page.getByText("Review and edit", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: /Confirm .* selected sections/ })
    .click();
  await expect(page.getByText("UPDATED", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Check-in" }).click();
  await page.getByRole("button", { name: "Mark present" }).click();
  await expect(
    page.getByRole("button", { name: "Present", exact: true }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "View current term plan" }).click();
  await expect(
    page.getByRole("button", { name: "Edit current plan" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Edit current plan" }).click();
  await expect(page.getByRole("button", { name: "Save now" })).toBeDisabled();

  await page.getByRole("button", { name: "View all" }).click();
  await expect(
    page.getByRole("textbox", { name: "Search work history" }),
  ).toBeVisible();
  await page
    .getByRole("textbox", { name: "Search work history" })
    .fill("Teacher check-in");
  await expect(page.getByText(/Teacher check-in/).first()).toBeVisible();

  await page.getByRole("button", { name: "Write a request" }).click();
  const [leaveStart, leaveEnd] = await page.evaluate(() => {
    const start = new Date();
    start.setDate(start.getDate() + 1);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    const toDateInputValue = (date: Date) =>
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    return [toDateInputValue(start), toDateInputValue(end)];
  });
  await page
    .getByRole("textbox", { name: "Leave start date, year month day" })
    .fill(leaveStart);
  await page
    .getByRole("textbox", { name: "Leave end date, year month day" })
    .fill(leaveEnd);
  await page
    .getByRole("textbox", { name: "Leave request reason" })
    .fill("Personal appointment.");
  await page
    .getByRole("button", { name: "Save leave application preview" })
    .click();
  await expect(
    page.getByText(/Leave application added to local work history/),
  ).toBeVisible();

  await page.getByRole("button", { name: /Open announcements/ }).click();
  await expect(
    page.getByRole("dialog", { name: "Announcement" }),
  ).toBeVisible();
  await page
    .getByRole("textbox", { name: "Ask a question about this announcement" })
    .fill("Could you clarify the timing?");
  const announcementDialog = page.getByRole("dialog", { name: "Announcement" });
  await announcementDialog
    .getByRole("button", { name: "Send question" })
    .click();
  await expect(
    announcementDialog.getByText("Could you clarify the timing?"),
  ).toBeVisible();
  await announcementDialog.getByRole("button", { name: "Close announcement" }).click();
  await expect(page.getByText("Salary issued", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "All dates" }).click();
  await expect(page.getByText("No salary receipts in this period")).toBeVisible();
});

test("admin timetable add-class and diary submission layout actions work", async ({ page }) => {
  await page.setViewportSize({ width: 1365, height: 900 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open sample admin portal" }).click();
  await page.getByRole("button", { name: "Timetable", exact: true }).click();
  await expect(page.getByText("Week at a glance", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Add class", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Class, batch and subject" })).toBeVisible();
  await page.getByRole("textbox", { name: "Class time" }).fill("12:15 pm – 1:15 pm");
  await page.getByRole("textbox", { name: "Lesson or topic" }).fill("Conflict check");
  await page.getByRole("button", { name: "Add to timetable" }).click();
  await expect(page.getByText("This time overlaps another class on Mon.", { exact: true })).toBeVisible();
  await page.getByRole("textbox", { name: "Class time" }).fill("1:00 – 2:00 pm");
  await page.getByRole("textbox", { name: "Lesson or topic" }).fill("Practice and review");
  await page.getByRole("button", { name: "Add to timetable" }).click();
  await expect(page.getByText("Class added to Mon.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Diary submissions", exact: true }).click();
  await expect(page.getByText("Needs attention", { exact: true })).toBeVisible();
});
