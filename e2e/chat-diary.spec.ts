import { expect, test, type Route } from "@playwright/test";

// ── Helpers ────────────────────────────────────────────────────────────────
function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

async function mockDiaryRoute(
  page: import("@playwright/test").Page,
  responder: (reqBody: { input: string; today: string; style: string }) => Record<string, unknown>,
) {
  await page.route("**/api/diary", async (route: Route) => {
    const reqBody = JSON.parse(route.request().postData() ?? "{}");
    const body = responder(reqBody);
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(body),
    });
  });
}

test.beforeEach(async ({ page }) => {
  // Make every test start with empty browser storage.
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test("S1 — empty state shows welcome and zero stats", async ({ page }) => {
  await expect(page.getByText("안녕하세요! 오늘 있었던 일을 편하게 들려주세요.")).toBeVisible();
  await expect(page.getByText("기록한 날")).toBeVisible();
  await expect(page.getByText("연속 기록")).toBeVisible();
  await expect(page.getByText("0일 작성")).toBeVisible();
});

test("S2 — send → preview → save updates calendar and stats", async ({ page }) => {
  const key = todayKey();
  await mockDiaryRoute(page, (req) => ({
    cards: [
      {
        date: key,
        style: "narrative",
        text: `오늘은 ${req.input}. 떨렸지만 잘 마쳤다.`,
      },
    ],
  }));

  const input = page.getByLabel("일기 입력");
  await input.fill("회의에서 발표했어");
  await input.press("Enter");

  // textarea cleared after send
  await expect(input).toHaveValue("");
  // preview card with the AI-rewritten text appears
  await expect(page.getByText(/오늘은 회의에서 발표했어/).first()).toBeVisible({ timeout: 10000 });
  // save
  await page.getByRole("button", { name: /저장하기/ }).click();
  await expect(page.getByText(/저장됨 · 달력에서 확인하세요/)).toBeVisible();

  // calendar reflects: dot present and 1일 작성
  await expect(page.getByTestId(`cal-dot-${key}`)).toBeVisible();
  await expect(page.getByText("1일 작성")).toBeVisible();
});

test("S10/S13 — click saved date opens detail; delete removes dot", async ({ page }) => {
  const key = todayKey();
  await page.evaluate(
    ([k]) => {
      localStorage.setItem(
        "chatdiary:diaries",
        JSON.stringify({ [k]: { text: "오늘은 책을 읽었다.", style: "narrative" } }),
      );
    },
    [key],
  );
  await page.reload();

  await expect(page.getByTestId(`cal-dot-${key}`)).toBeVisible();
  await page.getByTestId(`cal-cell-${key}`).click();

  await expect(page.getByText("오늘은 책을 읽었다.")).toBeVisible();
  await expect(page.getByRole("button", { name: /편집/ })).toBeVisible();

  await page.getByRole("button", { name: /^삭제$/ }).click();
  await expect(page.getByText("정말 삭제할까요?")).toBeVisible();
  // confirm dialog destructive 삭제
  await page.getByRole("button", { name: "삭제" }).last().click();

  await expect(page.getByTestId(`cal-dot-${key}`)).toBeHidden();
  await expect(page.getByText("0일 작성")).toBeVisible();
});

test("S11 — clicking an empty date opens the empty modal with compose shortcut", async ({ page }) => {
  // Pick a past date in the same month (most months have a day 5)
  const past = new Date();
  past.setDate(5);
  if (past >= new Date()) past.setMonth(past.getMonth() - 1);
  const k = `${past.getFullYear()}-${String(past.getMonth() + 1).padStart(2, "0")}-${String(past.getDate()).padStart(2, "0")}`;

  await page.getByTestId(`cal-cell-${k}`).click();
  await expect(page.getByText("이 날짜에는 아직 일기가 없어요.")).toBeVisible();
  await expect(page.getByRole("button", { name: /채팅으로 들려주기/ })).toBeVisible();
});
