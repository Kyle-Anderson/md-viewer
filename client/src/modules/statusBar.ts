export function createStatusBar(element: HTMLElement) {
  function update(value: string): void {
    const lines = value ? value.split("\n").length : 1;

    const words = value.trim()
      ? value.trim().split(/\s+/).length
      : 0;

    const characters = value.length;

    element.replaceChildren();

    const values = [
      `${lines} lines`,
      `${words} words`,
      `${characters} characters`,
      "Markdown",
      "UTF-8"
    ];

    values.forEach((value, index) => {
      const item = document.createElement("span");

      item.textContent = value;

      if (index === 3) {
        item.classList.add("status-spacer");
      }

      element.append(item);
    });
  }

  return { update };
}
