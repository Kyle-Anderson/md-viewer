import { marked } from "marked";
import DOMPurify from "dompurify";

marked.setOptions({
  gfm: true,
  breaks: false
});

export function createPreview(element: HTMLElement) {
  function render(markdownText: string): void {
    const html = marked.parse(markdownText || "") as string;

    element.innerHTML = DOMPurify.sanitize(html, {
      USE_PROFILES: { html: true },
      ADD_ATTR: ["target", "rel"]
    });

    element.querySelectorAll<HTMLAnchorElement>("a")
      .forEach(link => {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      });
  }

  return { render };
}
