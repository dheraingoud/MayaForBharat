// Runs inside the sandboxed app: moves every control on every page and reports the ones with no effect.
export const PROBE = `
const settle = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const setValue = (control, value, type) => {
  const prototype = control.tagName === "SELECT" ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(prototype, "value").set.call(control, value);
  control.dispatchEvent(new Event(type, { bubbles: true }));
};
const fieldOf = (control) => {
  const group = control.closest("[role=radiogroup]");
  if (group) return group;
  const parent = control.parentElement;
  const alone = parent.querySelectorAll("input, select, [role=radio]").length === 1 && parent.textContent.length < 80;
  return alone ? parent : control;
};
const picture = (field) => {
  field.setAttribute("data-probe", "");
  const copy = document.getElementById("root").cloneNode(true);
  field.removeAttribute("data-probe");
  copy.querySelectorAll("[data-probe], nav[aria-label]").forEach((node) => node.remove());
  const canvases = [...document.querySelectorAll("canvas")].map((canvas) => { try { return canvas.toDataURL(); } catch { return ""; } });
  return copy.innerHTML + canvases.join("");
};
const nameOf = (control) => {
  const group = control.closest("[role=radiogroup]");
  return (control.labels && control.labels[0] && control.labels[0].textContent) || control.getAttribute("aria-label") || (group && group.getAttribute("aria-label")) || "a control";
};
const change = (control) => {
  if (control.getAttribute("role") === "radio") return control.click();
  if (control.tagName === "SELECT") {
    const next = [...control.options].find((option) => option.value !== control.value);
    return next && setValue(control, next.value, "change");
  }
  setValue(control, control.value === (control.max || "100") ? control.min || "0" : control.max || "100", "input");
};
const hasRows = () => !!document.querySelector("#root li, #root tbody tr");
const emptyList = () => !hasRows() && !!document.querySelector("#root [data-empty]");
const controlsOnPage = () => [
  ...[...document.querySelectorAll("input[type=range], select")].filter((control) => !control.disabled && (control.tagName !== "SELECT" || hasRows())),
  ...[...document.querySelectorAll("[role=radiogroup]")].filter(() => !emptyList()).map((group) => group.querySelector('[role=radio][aria-checked="false"]')).filter(Boolean),
].slice(0, 8);

async function probe() {
  const issues = [];
  const names = [...document.querySelectorAll("nav[aria-label] a")].map((link) => link.textContent);
  for (let page = 0; page < Math.max(1, names.length); page++) {
    const link = document.querySelectorAll("nav[aria-label] a")[page];
    if (link) link.click();
    await settle(600);
    const first = picture(document.createElement("i"));
    await settle(600);
    if (first !== picture(document.createElement("i"))) continue;
    for (let index = 0; index < controlsOnPage().length; index++) {
      const control = controlsOnPage()[index];
      if (!control) break;
      const name = nameOf(control);
      const field = fieldOf(control);
      const before = picture(field);
      change(control);
      await settle(350);
      if (before === picture(fieldOf(control.isConnected ? control : field))) {
        issues.push('On page "' + (names[page] || "Home") + '", changing "' + name + '" has no effect. Make it change the chart or the result');
      }
    }
  }
  return issues.slice(0, 6);
}
`;
