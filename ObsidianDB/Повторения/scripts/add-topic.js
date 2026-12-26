function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

module.exports = async ({ app }) => {
  try {
    const file = app.workspace.getActiveFile();
    if (!file || file.extension !== "md") {
      new Notice("Открой заметку, которую хочешь добавить в повторения.");
      return;
    }

    const frontmatter = app.metadataCache.getFileCache(file)?.frontmatter;
    if (frontmatter?.sr_status) {
      new Notice("Эта тема уже добавлена в повторения.");
      return;
    }

    const today = formatDate(new Date());
    await app.fileManager.processFrontMatter(file, (properties) => {
      properties.sr_due = today;
      properties.sr_last = null;
      properties.sr_interval = 0;
      properties.sr_stage = 0;
      properties.sr_reps = 0;
      properties.sr_lapses = 0;
      properties.sr_status = "learning";
    });

    new Notice(`Тема «${file.basename}» добавлена на сегодня.`);
  } catch (error) {
    console.error("Ошибка добавления темы:", error);
    new Notice(`Не удалось добавить тему: ${error.message}`);
    throw error;
  }
};
