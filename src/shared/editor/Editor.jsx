import "quill/dist/quill.snow.css";
import Quill from "quill";
import { forwardRef, useEffect, useLayoutEffect, useRef } from "react";

// Editor is an uncontrolled React component
const Editor = forwardRef(
  (
    {
      defaultValue,
      onTextChange,
      onSelectionChange,
      toolbarOptions,
      wrapperClass,
      placeholder = "Type Your Message....",
      value,
    },
    ref
  ) => {
    const containerRef = useRef(null);
    const defaultValueRef = useRef(defaultValue);
    const onTextChangeRef = useRef(onTextChange);
    const onSelectionChangeRef = useRef(onSelectionChange);

    useLayoutEffect(() => {
      onTextChangeRef.current = onTextChange;
      onSelectionChangeRef.current = onSelectionChange;
    });

    useEffect(() => {
      const container = containerRef.current;
      const editorContainer = container.appendChild(
        container.ownerDocument.createElement("div")
      );
      const quill = new Quill(editorContainer, {
        theme: "snow",
        modules: {
          toolbar: toolbarOptions,
        },
        placeholder,
      });

      ref.current = quill;

      if (defaultValueRef.current) {
        quill.setContents(defaultValueRef.current);
      }

      quill.on(Quill.events.TEXT_CHANGE, (...args) => {
        onTextChangeRef.current?.(...args);
      });

      quill.on(Quill.events.SELECTION_CHANGE, (...args) => {
        onSelectionChangeRef.current?.(...args);
      });

      return () => {
        ref.current = null;
        container.innerHTML = "";
      };
    }, [ref, toolbarOptions, placeholder]);

    useEffect(() => {
      const quill = ref.current;
      if (!quill || value === undefined) return;
      const next = value || "";
      if (!next && !quill.getText().trim()) return;
      if (quill.root.innerHTML !== next) {
        quill.clipboard.dangerouslyPasteHTML(next, "silent");
      }
    }, [ref, value]);

    return <div className={wrapperClass} ref={containerRef}></div>;
  }
);

Editor.displayName = "Editor";

export default Editor;
