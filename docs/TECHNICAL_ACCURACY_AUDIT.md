# Актуализация SDK-05

Проверенный SHA: 792df8c545e25e3f8c9be85ed3c8ce62cf621be1. Источник: https://github.com/gregkorneev-BMSTU/python_sdk_AI-agent/tree/792df8c545e25e3f8c9be85ed3c8ce62cf621be1

| Слайды | Утверждение | Источник в SDK |
| --- | --- | --- |
| 1–3 | SDK, память и граница внешнего хранилища | docs/PROJECT_STATUS.md |
| 4 | WorkflowEngine, RoleRunner, ContextBuilder, RunMemory, Checkpoint, MemoryConsolidator, EmbeddingProvider, MetagraphClient | docs/diagrams/components.mmd; docs/decisions/0005-retrieval-context.md; docs/decisions/0007-runtime.md |
| 5 | Python 3.9+, urllib, SQLite Mock, Ollama | pyproject.toml; docs/reports/SDK-05.md; docs/decisions/0008-persistent-mock-and-credentials.md |
| 6 | Этапы разработки; SDK-04 открыт | docs/ROADMAP.md |
| 7 | Отбор, бюджет, диагностика | docs/reports/DEMO-02.md; docs/decisions/0005-retrieval-context.md; docs/reports/screenshots/sdk05/context.png |
| 8 | DAG, отказ Analyst, повторное использование Planner и Executor | docs/reports/DEMO-02.md; docs/reports/RUNTIME-01-03.md; docs/reports/screenshots/sdk05/failure.png и workflow.png |
| 9 | Три типа, координаты, консолидация с оператором, исторический снимок | docs/ARCHITECTURE.md; docs/reports/MEM-03-04.md; docs/reports/screenshots/sdk05/consolidation.png; docs/screenshots/memory-revisions.png (DEMO-01) |
| 10 | Маршруты и сводка, не полный сетевой анализатор | docs/API_COVERAGE.md; docs/screenshots/api-inspector.png (DEMO-01); docs/reports/DEMO-02.md |
| 11–12 | Два режима моделей, embedding-провайдер и демонстрация | docs/reports/DEMO-02.md; docs/reports/MEM-01-02.md |
| 13 | SDK-03B A/B/C 16,7/100/100%; RESEARCH-02 0/6/6/12/30/30 из 48 положительных запросов | docs/research/RESULTS.md; docs/research/advanced-memory/RESULTS.md |
| 14–15 | SDK 0.1.0, 16 операций, 162 теста из отчёта, результаты SDK-05 | pyproject.toml; docs/API_COVERAGE.md; docs/reports/SDK-05.md |

Ограничения: Mock локальный, SQLite не заменяет центральное хранилище; серверный ACL и распределённые гарантии exactly-once не реализованы. Векторный поиск выполняется приложением на ограниченной выборке; логическая изоляция не аутентификация. Валидация не доказывает истинность. Две экспериментальные серии имеют разные задачи и метрики; выводы RESEARCH-02 ограничены восемью темами и измеренным стендом. Равный результат семантического и гибридного поиска не доказывает преимущество гибрида над семантическим.

Снимки DEMO-02 получены из исходного SDK по указанному SHA; снимки DEMO-01 совпадают с архивом прежней презентации. Числа тестов — результаты опубликованного SDK-05 и предыдущего локального запуска Codex, не новый запуск тестов SDK в этом чате.
