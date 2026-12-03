import { projects } from "./scenarios.mjs";

const languages = ["en", "uk", "ru"];
const languageNames = ["English", "Українська", "Русский"];
const copy = {
  language: ["Language", "Мова", "Язык"],
  home: ["All demos", "Усі демо", "Все демо"],
  title: ["Try the portfolio", "Спробуйте портфоліо", "Попробуйте проекты"],
  intro: ["Open a project and explore real evaluation cases, recorded runs, and interactive tools.", "Відкрийте проєкт і перегляньте сценарії оцінювання, записи прогонів та інтерактивні інструменти.", "Откройте проект и посмотрите сценарии оценки, записи прогонов и интерактивные инструменты."],
  choose: ["Choose a scenario", "Виберіть сценарій", "Выберите сценарий"],
  hint: ["Interactive replay of a recorded or synthetic project case. It does not call an AI model or write changes.", "Інтерактивне відтворення записаного або синтетичного сценарію. Модель не викликається, зміни не записуються.", "Интерактивное воспроизведение записанного или синтетического сценария. Модель не вызывается, изменения не записываются."],
  native: ["Open the full demo", "Відкрити повне демо", "Открыть полное демо"],
  code: ["Code and local run", "Код і локальний запуск", "Код и локальный запуск"],
};
const url = new URL(window.location.href);
const requestedProject = url.searchParams.get("project") ?? "";
const projectId = Object.hasOwn(projects, requestedProject) ? requestedProject : "";
const project = projects[projectId];
const $ = (id) => document.getElementById(id);
let lang = Math.max(0, languages.indexOf(url.searchParams.get("lang")));
let chosen = 0;

function demoUrl(id) {
  const query = new URLSearchParams({ lang: languages[lang] });
  if (id) query.set("project", id);
  return `?${query}`;
}

function button(label, active, onClick) {
  const element = document.createElement("button");
  element.type = "button";
  element.textContent = label;
  element.setAttribute("aria-pressed", String(active));
  element.addEventListener("click", onClick);
  return element;
}

function link(label, href) {
  const element = document.createElement("a");
  element.textContent = label;
  element.href = href;
  return element;
}

function render() {
  document.documentElement.lang = languages[lang];
  document.title = project?.title ?? copy.title[lang];
  $("home").href = demoUrl("");
  $("home").textContent = copy.home[lang];
  $("language").setAttribute("aria-label", copy.language[lang]);
  $("language").replaceChildren(...languageNames.map((name, n) => button(name, n === lang, () => {
    lang = n;
    history.replaceState(null, "", demoUrl(projectId));
    render();
    $("language").children[n].focus();
  })));
  $("title").textContent = project?.title ?? copy.title[lang];
  $("intro").textContent = project?.intro[lang] ?? copy.intro[lang];
  $("board").hidden = !project;
  $("projects").replaceChildren();
  if (!project) {
    $("projects").append(...Object.entries(projects).map(([id, item]) => link(item.title, demoUrl(id))));
    return;
  }
  $("choose").textContent = copy.choose[lang];
  $("scenarios").replaceChildren(...project.cases.map((item, n) => button(item.labels[lang], n === chosen, () => {
    chosen = n;
    render();
    $("scenarios").children[n].focus();
  })));
  const item = project.cases[chosen];
  const heading = document.createElement("h2");
  heading.textContent = item.labels[lang];
  const description = document.createElement("p");
  description.textContent = item.results[lang];
  $("result").replaceChildren(heading, description);
  $("hint").textContent = copy.hint[lang];
  $("links").replaceChildren();
  for (const [label, href] of [
    ...(project.native ? [[copy.native[lang], project.native]] : []),
    [copy.code[lang], `https://github.com/vovkafor/${projectId}`],
  ]) {
    const li = document.createElement("li");
    li.append(link(label, href));
    $("links").append(li);
  }
}

render();
