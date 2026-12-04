import { EditorState } from "@codemirror/state";

import {
  EditorView,
  drawSelection,
  highlightActiveLine,
  keymap,
  lineNumbers
} from "@codemirror/view";

import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab
} from "@codemirror/commands";

import { markdown } from "@codemirror/lang-markdown";
import { oneDark } from "@codemirror/theme-one-dark";

interface EditorOptions {
  onChange: (value: string) => void;
}

export function createEditor(
  parent: HTMLElement,
  options: EditorOptions
) {
  const lightTheme = EditorView.theme({
    "&": {
      height: "100%",
      fontSize: "13px",
      backgroundColor: "var(--canvas-default)",
      color: "var(--fg-default)"
    },

    ".cm-content": {
      fontFamily: "ui-monospace, Consolas, monospace",
      padding: "16px 0",
      caretColor: "var(--fg-default)"
    },

    ".cm-gutters": {
      backgroundColor: "var(--canvas-subtle)",
      color: "var(--fg-muted)",
      border: "none"
    },

    ".cm-activeLine, .cm-activeLineGutter": {
      backgroundColor: "var(--canvas-subtle)"
    },

    "&.cm-focused": {
      outline: "none"
    },

    ".cm-cursor": {
      borderLeftColor: "var(--fg-default)"
    }
  });

  function createState(text: string): EditorState {
    const extensions = [
      lineNumbers(),
      highlightActiveLine(),
      drawSelection(),
      history(),
      markdown(),

      keymap.of([
        ...defaultKeymap,
        ...historyKeymap,
        indentWithTab
      ]),

      EditorView.updateListener.of(update => {
        if (update.docChanged) {
          options.onChange(
            update.state.doc.toString()
          );
        }
      }),

      EditorView.lineWrapping,
      lightTheme
    ];

    if (
      document.documentElement.dataset.colorMode === "dark"
    ) {
      extensions.push(oneDark);
    }

    return EditorState.create({
      doc: text,
      extensions
    });
  }

  const view = new EditorView({
    state: createState(""),
    parent
  });

  // Reconfigure editor when application theme changes.
  const observer = new MutationObserver(() => {
    const text = view.state.doc.toString();
    const selection = view.state.selection.main;

    view.setState(createState(text));

    view.dispatch({
      selection: {
        anchor: Math.min(selection.anchor, text.length),
        head: Math.min(selection.head, text.length)
      }
    });
  });

  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-color-mode"]
  });

  return {
    getValue: () => view.state.doc.toString(),

    setValue(value: string): void {
      view.dispatch({
        changes: {
          from: 0,
          to: view.state.doc.length,
          insert: value
        }
      });
    },

    refresh(): void {
      view.requestMeasure();
    },

    destroy(): void {
      observer.disconnect();
      view.destroy();
    }
  };
}

export type MarkdownEditor = ReturnType<typeof createEditor>;
