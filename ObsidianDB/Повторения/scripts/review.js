const INTERVALS = [1, 3, 7, 14, 30, 60, 120, 240, 365];
const DAILY_FOLDER = "Дневник";
const DAILY_TEMPLATE = "Повторения/Шаблоны/Дневник.md";

const RATINGS = {
  "Не помню": { key: "forgot", label: "не помню" },
  "Трудно": { key: "hard", label: "трудно" },
  "Хорошо": { key: "good", label: "хорошо" },
  "Легко": { key: "easy", label: "легко" },
};

function nextSchedule(rating, currentStage) {
  const lastStage = INTERVALS.length;
  const stage = Math.min(lastStage, Math.max(0, currentStage));

  switch (rating) {
    case "forgot":
      return { stage: 0, interval: INTERVALS[0] };
    case "hard": {
      const nextStage = Math.max(1, stage);
      return { stage: nextStage, interval: INTERVALS[nextStage - 1] };
    }
    case "good": {
      const nextStage = Math.min(lastStage, stage + 1);
      return { stage: nextStage, interval: INTERVALS[nextStage - 1] };
    }
    case "easy": {
      const nextStage = Math.min(lastStage, stage + 2);
      return { stage: nextStage, interval: INTERVALS[nextStage - 1] };
    }
    default:
      throw new Error(`Неизвестная оценка: ${rating}`);
  }
}

function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

async function ensureFolder(app, path) {
  if (!path || await app.vault.adapter.exists(path)) return;
  const parent = path.split("/").slice(0, -1).join("/");
  await ensureFolder(app, parent);
  await app.vault.createFolder(path);
}

async function appendToDailyNote(app, line) {
  const now = new Date();
  const path = `${DAILY_FOLDER}/${formatDate(now)}.md`;
  await ensureFolder(app, DAILY_FOLDER);

  let file = app.vault.getAbstractFileByPath(path);
  if (!file) {
    let content = `# ${formatDate(now)}\n\n## Повторения\n`;
    const template = app.vault.getAbstractFileByPath(DAILY_TEMPLATE);
    if (template) {
      content = await app.vault.read(template);
      content = content
        .replaceAll("{{date}}", formatDate(now))
        .replaceAll("{{time}}", now.toTimeString().slice(0, 5));
    }
    file = await app.vault.create(path, content);
  }

  await app.vault.process(file, (content) => {
    let updated = content.trimEnd();
    if (!/^## Повторения\s*$/m.test(updated)) {
      updated += "\n\n## Повторения";
    }
    return `${updated}\n${line}\n`;
  });
}

module.exports = async (params) => {
  const { app, quickAddApi } = params;

  try {
    const file = app.workspace.getActiveFile();
    if (!file || file.extension !== "md") {
      new Notice("Открой заметку темы перед оценкой повторения.");
      return;
    }

    const cache = app.metadataCache.getFileCache(file);
    const frontmatter = cache?.frontmatter;
    if (!frontmatter?.sr_status) {
      new Notice("Сначала выполни «Добавить тему в повторения».");
      return;
    }

    const selected = await quickAddApi.suggester(
      Object.keys(RATINGS),
      Object.keys(RATINGS),
      `Как ты вспомнил тему «${file.basename}»?`,
      false
    );
    if (!selected) return;

    const rating = RATINGS[selected];
    const previousStage = Math.max(0, Number(frontmatter.sr_stage) || 0);
    const { stage, interval } = nextSchedule(rating.key, previousStage);
    const now = new Date();
    const today = formatDate(now);
    const due = formatDate(addDays(now, interval));
    const previousLapses = Math.max(0, Number(frontmatter.sr_lapses) || 0);

    await app.fileManager.processFrontMatter(file, (properties) => {
      properties.sr_due = due;
      properties.sr_last = today;
      properties.sr_interval = interval;
      properties.sr_stage = stage;
      properties.sr_reps = Math.max(0, Number(frontmatter.sr_reps) || 0) + 1;
      properties.sr_lapses = previousLapses + (rating.key === "forgot" ? 1 : 0);
      properties.sr_status = "review";
    });

    const link = `[[${file.path.replace(/\.md$/, "")}|${file.basename}]]`;
    const time = now.toTimeString().slice(0, 5);
    await appendToDailyNote(
      app,
      `- ${time} — ${link} — ${rating.label} — интервал ${interval} дн. — следующее: ${due}`
    );

    new Notice(`Следующее повторение: ${due} (через ${interval} дн.)`);
  } catch (error) {
    if (error?.name === "MacroAbortError") return;
    console.error("Ошибка оценки повторения:", error);
    new Notice(`Не удалось сохранить повторение: ${error.message}`);
    throw error;
  }
};
