const row = (labels, results) => ({ labels, results });
export const projects = {
  "design-qa-review": {
    title: "Design QA Review",
    intro: ["Trace an approved line from CopyDoc to Figma and the release page.", "Простежте погоджений текст від CopyDoc до Figma та сторінки релізу.", "Проследите согласованный текст от CopyDoc до Figma и страницы релиза."],
    native: "https://vovkafor.github.io/design-qa-review/",
    cases: [
      row(["Layout shift","Зсув позиції","Сдвиг позиции"], ["The title starts at x=750 px instead of x=698 px. The report shows both crops and the matched layer.","Заголовок починається на x=750 px замість x=698 px. У звіті є обидва фрагменти й відповідний шар.","Заголовок начинается на x=750 px вместо x=698 px. В отчёте есть оба фрагмента и соответствующий слой."]),
      row(["Missing footer","Відсутній футер","Отсутствует текст в подвале"], ["“Made for weekends away.” appears in the reference but is absent from the release page.","«Made for weekends away.» є в еталоні, але відсутній на сторінці релізу.","«Made for weekends away.» есть в эталоне, но отсутствует на странице релиза."]),
      row(["Corrected release","Виправлений реліз","Исправленный релиз"], ["The corrected page yields zero findings. Both generated copy checks pass.","Виправлена сторінка не має знахідок. Обидві згенеровані перевірки тексту проходять.","На исправленной странице замечаний нет. Обе сгенерированные проверки текста проходят."]),
    ],
  },
  "llm-release-gate": {
    title: "LLM Release Gate",
    intro: ["Compare the release gate outcomes for three regressions and one corrected candidate.", "Порівняйте рішення щодо трьох регресій і виправленого кандидата.", "Сравните решения для трёх регрессий и исправленного кандидата."],
    native: "https://vovkafor.github.io/llm-release-gate/",
    cases: [
      row(["Prompt","Промпт","Промпт"], ["Blocked. The answer says 12 concurrent requests; the cited runbook permits 4.","Заблоковано. Відповідь радить 12 паралельних запитів, а інструкція дозволяє 4.","Заблокировано. Ответ советует 12 параллельных запросов, а инструкция разрешает 4."]),
      row(["Retrieval","Пошук","Поиск"], ["Blocked. Retrieval from an outdated runbook recovered the labeled passage in only 1 of 8 answerable cases.","Заблоковано. Пошук із застарілою інструкцією знайшов потрібний фрагмент лише в 1 із 8 випадків.","Заблокировано. Поиск по устаревшей инструкции нашёл нужный фрагмент только в 1 из 8 случаев."]),
      row(["Citation","Цитата","Цитата"], ["Blocked. The response changes the quoted text. Only 2 of 10 reader checks pass.","Заблоковано. Цитату змінено. Пройшли лише 2 з 10 перевірок відповіді.","Заблокировано. Цитата изменена. Прошли только 2 из 10 проверок ответа."]),
      row(["Corrected","Виправлено","Исправлено"], ["Passed. Retrieval 8/8, reader checks 10/10.","Пройдено. Пошук 8/8, перевірки відповіді 10/10.","Пройдено. Поиск 8/8, проверки ответа 10/10."]),
    ],
  },
  "ops-rag": {
    title: "Ops RAG",
    intro: ["Change the incident date to see why the same checkout question needs a different answer.", "Змініть дату інциденту, щоб побачити, чому те саме питання потребує іншої відповіді.", "Измените дату инцидента и посмотрите, почему один и тот же вопрос требует другого ответа."],
    cases: [
      row(["March 3, 2026","3 березня 2026","3 марта 2026"], ["January runbook · Over 120 seconds: add two workers.","Січнева інструкція · понад 120 секунд: додати два воркери.","Январская инструкция · свыше 120 секунд: добавить два воркера."]),
      row(["June 1, 2026","1 червня 2026","1 июня 2026"], ["June runbook · Over 90 seconds: pause bulk imports and add one worker.","Червнева інструкція · понад 90 секунд: призупинити масовий імпорт і додати один воркер.","Июньская инструкция · свыше 90 секунд: приостановить массовый импорт и добавить один воркер."]),
      row(["Compare search","Порівняти пошук","Сравнить поиск"], ["Hybrid: 84.1% Hit@1 and 43/44 correct answers. Hybrid + rerank: 93.2% Hit@1 and 42/44 correct answers on the recorded synthetic evaluation.","Hybrid: Hit@1 84,1% і 43/44 правильні відповіді. Hybrid + rerank: Hit@1 93,2% і 42/44 правильні відповіді в синтетичній оцінці.","Hybrid: Hit@1 84,1% и 43/44 правильных ответа. Hybrid + rerank: Hit@1 93,2% и 42/44 правильных ответа в синтетической оценке."]),
    ],
  },
  "private-inference-pipeline": {
    title: "Private Inference Pipeline",
    intro: ["Choose a failure and inspect the job and budget outcome.", "Виберіть збій і перегляньте результат завдання та стан бюджету.", "Выберите сбой и проверьте результат задачи и состояние бюджета."],
    cases: [
      row(["Local worker crash","Збій локального воркера","Сбой локального воркера"], ["Local only → lease expires after crash → attempt 2 commits. No external route is used.","Локально → після збою спливає оренда → друга спроба зберігає результат. Зовнішній маршрут не використано.","Локально → после сбоя истекает аренда → вторая попытка сохраняет результат. Внешний маршрут не использован."]),
      row(["Provider 429","Відповідь 429","Ответ 429"], ["External budget reserved → 429 → retry delayed → success on attempt 2 → settle once.","Бюджет зарезервовано → 429 → відкладена спроба → успіх із другої спроби → єдине списання.","Бюджет зарезервирован → 429 → отложенный повтор → успех со второй попытки → одно списание."]),
      row(["External timeout","Зовнішній таймаут","Внешний таймаут"], ["Outcome uncertain. Keep the five-unit hold and reconcile before resubmitting.","Результат невідомий. Резерв у п’ять одиниць зберігається до звірення.","Результат неизвестен. Резерв в пять единиц сохраняется до сверки."]),
    ],
  },
  "local-workflow-agent": {
    title: "Local Workflow Agent",
    intro: ["Follow a reviewed edit through approval, a worker crash, and recovery on the synthetic site.", "Простежте зміну від погодження до збою воркера й відновлення на тестовому сайті.", "Проследите изменение от согласования до сбоя воркера и восстановления на тестовом сайте."],
    cases: [
      row(["Review scope","Перевірити обсяг","Проверить область"], ["The plan identifies selected records and tools. Approval authorizes preparation; the actual edits still need a separate review.","План визначає записи й інструменти. Погодження дозволяє підготовку, а самі зміни потребують окремої перевірки.","План определяет записи и инструменты. Согласование разрешает подготовку, а сами изменения требуют отдельной проверки."]),
      row(["Commit and stop","Запис і зупинка","Запись и остановка"], ["The site saves the approved write, but the agent stops before recording the step result.","Сайт зберігає погоджену зміну, але агент зупиняється до запису результату кроку.","Сайт сохраняет согласованное изменение, но агент останавливается до записи результата шага."]),
      row(["Resume and verify","Відновити й перевірити","Восстановить и проверить"], ["The new worker reconciles one saved write using the site receipt and verifies all four records.","Новий воркер звіряє один збережений запис за квитанцією сайту та перевіряє всі чотири записи.","Новый воркер сверяет одну сохранённую запись через квитанцию сайта и проверяет все четыре записи."]),
    ],
  },
  "routine-studio": {
    title: "Routine Studio",
    intro: ["Follow the discovered process, then try the inputs that stop the rehearsal.", "Перегляньте знайдений процес і спробуйте дані, на яких репетиція зупиняється.", "Посмотрите найденный процесс и попробуйте данные, на которых пробный прогон остановится."],
    native: "https://vovkafor.github.io/routine-studio/",
    cases: [
      row(["Discover","Знайти процес","Найти процесс"], ["Four distinct requests support one five-step workflow. An unrelated recording is excluded.","Чотири окремі заявки підтверджують процес із п’яти кроків. Сторонній запис відкинуто.","Четыре отдельные заявки подтверждают процесс из пяти шагов. Посторонняя запись исключена."]),
      row(["Complete request","Повна заявка","Полная заявка"], ["The rehearsal projects a prepared draft and applies zero changes.","Пробний прогін показує підготовлену чернетку й не застосовує змін.","Пробный прогон показывает подготовленный черновик и не применяет изменений."]),
      row(["Missing requester","Немає заявника","Нет заявителя"], ["The rehearsal asks for the requester and skips downstream steps.","Пробний прогін просить вказати заявника й пропускає наступні кроки.","Пробный прогон просит указать заявителя и пропускает дальнейшие шаги."]),
    ],
  },
  "support-desk-automation": {
    title: "Relay Desk",
    intro: ["Choose a ticket to see what the operator receives: a cited draft, a question, or a handoff.", "Виберіть звернення й подивіться, що отримає оператор: чернетку з цитатою, уточнення або передачу.", "Выберите обращение и посмотрите, что получает оператор: черновик с цитатой, уточнение или передачу."],
    cases: [
      row(["Download an invoice","Завантажити рахунок","Скачать счёт"], ["Draft the billing instructions using an approved knowledge base article and show its citation.","Підготувати вказівки щодо оплати зі схваленої статті й показати цитату.","Подготовить инструкции по оплате из утверждённой статьи и показать цитату."]),
      row(["Export a report","Експортувати звіт","Экспортировать отчёт"], ["Ask for the required export format before drafting instructions.","Уточнити потрібний формат експорту перед підготовкою інструкції.","Уточнить нужный формат экспорта перед подготовкой инструкции."]),
      row(["Duplicate charge","Подвійне списання","Двойное списание"], ["Escalate with the reason and conversation history for the payments team.","Передати команді платежів причину ескалації та історію розмови.","Передать команде платежей причину эскалации и историю разговора."]),
    ],
  },
};
