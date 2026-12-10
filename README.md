# Python SDK AI-agent — презентация SDK-05

15 слайдов в оформлении Study Agent. Исходный проект: https://github.com/gregkorneev-BMSTU/python_sdk_AI-agent. Зафиксированная версия SDK: 792df8c545e25e3f8c9be85ed3c8ce62cf621be1. Старые снимки DEMO-01 и серия SDK-03B обозначены отдельно. Основные слайды дополнены DAG, resume, контекстом, консолидацией, SQLite Mock и RESEARCH-02.

## Запуск одним HTML-файлом

Откройте `presentation.html` двойным щелчком в Chrome или Edge. В файл встроены все 15 слайдов, изображения, шрифты, стили и JavaScript. Для обычного показа не нужны Node.js, интернет и локальный сервер. Стрелки или пробел — переходы, F — полноэкранный режим, S — заметки докладчика. Живая демонстрация самого SDK запускается отдельно.

Для разработчика: `npm ci`, затем `npm run build:standalone` и `npm run verify:standalone`. Сборка также формируется и проверяется GitHub Actions (артефакт `standalone-html`).

## Запуск для разработки

В WSL Ubuntu с Node.js 24 LTS:
```bash
npm ci
npm run dev
```
Откройте показанный локальный адрес. Стрелки или пробел — переходы, F — полноэкранный режим, S — заметки докладчика.

```bash
npx playwright install chromium
npm run verify
npm run export:pdf
npm run present
```
При необходимости задайте CHROMIUM_PATH к установленному Chromium. Сборка dist имеет относительную базу ./ и не требует CDN. PDF — 15 страниц; автоматический экспорт и проверка предусмотрены в CI. Для живого показа используйте отдельное приложение SDK по docs/LIVE_DEMO.md.

## Материалы
- [Заметки докладчика](docs/SPEAKER_NOTES.md) (источник текста — src/data/notes.js)
- [Live demo](docs/LIVE_DEMO.md)
- [Технический аудит и источники](docs/TECHNICAL_ACCURACY_AUDIT.md)
- [Проверки](docs/TEST_REPORT.md)

Сохранены пять оригинальных аватаров и согласованные роли, палитра и оригинальный общий CSS. Inter поставляется через npm, Liquid Glass применяется при доступности WebGL/браузерной реализации с CSS fallback. Код и изображения эталона и SDK переиспользуются для учебной защиты; перед дальнейшим публичным распространением проверьте разрешения правообладателей (явного LICENSE эталона ранее не найдено). GitHub Pages не публикуются автоматически.
