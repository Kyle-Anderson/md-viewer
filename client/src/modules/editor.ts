import {
  Compartment,
  EditorState
} from "@codemirror/state";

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

import {
  HighlightStyle,
  syntaxHighlighting
} from "@codemirror/language";

import { markdown } from "@codemirror/lang-markdown";
import { tags } from "@lezer/highlight";

interface EditorOptions {
  onChange: (value: string) => void;
}

export function createEditor(
  parent: HTMLElement,
  options: EditorOptions
) {
  // A compartment allows visual extensions to be replaced
  // without recreating the editor state.
  const themeCompartment = new Compartment();

  function createEditorTheme() {
    const editorTheme = EditorView.theme({
      "&": {
        height: "100%",
        fontSize: "13px",
        backgroundColor: "var(--canvas-default)",
        color: "var(--fg-default)"
      },

      ".cm-scroller": {
        fontFamily: "ui-monospace, Consolas, monospace",
        overflow: "auto"
      },

      ".cm-content": {
        padding: "16px 0",
        caretColor: "var(--fg-default)"
      },

      ".cm-line": {
        paddingLeft: "16px",
        paddingRight: "16px"
      },

      ".cm-gutters": {
        backgroundColor: "var(--canvas-subtle)",
        color: "var(--fg-muted)",
        border: "none"
      },

      ".cm-activeLine, .cm-activeLineGutter": {
        backgroundColor: "var(--canvas-subtle)"
      },

      ".cm-cursor": {
        borderLeftColor: "var(--fg-default)"
      },

      ".cm-selectionBackground, &.cm-focused .cm-selectionBackground": {
        backgroundColor: "var(--accent-subtle)"
      },

      "&.cm-focused": {
        outline: "none"
      },

      "&.cm-focused .cm-cursor": {
        borderLeftColor: "var(--accent-fg)"
      },

      ".cm-tooltip": {
        backgroundColor: "var(--canvas-default)",
        color: "var(--fg-default)",
        border: "1px solid var(--border-default)"
      },

      ".cm-tooltip-autocomplete > ul > li[aria-selected]": {
        backgroundColor: "var(--accent-subtle)",
        color: "var(--fg-default)"
      }
    }, {
      dark: document.documentElement.dataset.colorMode === "dark"
    });

    // Syntax colors are semantic palette variables rather than
    // fixed light-mode or dark-mode colors.
    const syntaxTheme = HighlightStyle.define([
      {
        tag: tags.heading,
        color: "var(--accent-fg)",
        fontWeight: "bold"
      },
      {
        tag: tags.strong,
        color: "var(--fg-default)",
        fontWeight: "bold"
      },
      {
        tag: tags.emphasis,
        color: "var(--fg-default)",
        fontStyle: "italic"
      },
      {
        tag: tags.link,
        color: "var(--accent-fg)",
        textDecoration: "underline"
      },
      {
        tag: tags.url,
        color: "var(--info-fg)"
      },
      {
        tag: tags.quote,
        color: "var(--fg-muted)",
        fontStyle: "italic"
      },
      {
        tag: tags.monospace,
        color: "var(--success-fg)"
      },
      {
        tag: tags.list,
        color: "var(--accent-fg)"
      },
      {
        tag: tags.processingInstruction,
        color: "var(--fg-subtle)"
      },
      {
        tag: tags.comment,
        color: "var(--fg-subtle)",
        fontStyle: "italic"
      }
    ]);

    return [
      editorTheme,
      syntaxHighlighting(syntaxTheme)
    ];
  }

  function createState(text: string): EditorState {
    return EditorState.create({
      doc: text,
      extensions: [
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

        themeCompartment.of(createEditorTheme())
      ]
    });
  }

  const view = new EditorView({
    state: createState(""),
    parent
  });

  // Reconfigure only the visual extensions when the application
  // appearance or palette changes. Document and history are retained.
  const observer = new MutationObserver(() => {
    view.dispatch({
      effects: themeCompartment.reconfigure(
        createEditorTheme()
      )
    });
  });

  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: [
      "data-color-mode",
      "data-color-palette"
    ]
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
