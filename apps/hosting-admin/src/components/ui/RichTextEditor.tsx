import React, { useEffect } from "react";
import {
  IconAlignCenter,
  IconAlignLeft,
  IconAlignRight,
  IconArrowBackUp,
  IconArrowForwardUp,
  IconBold,
  IconChevronDown,
  IconH1,
  IconH2,
  IconH3,
  IconH4,
  IconHighlight,
  IconItalic,
  IconList,
  IconListNumbers,
  IconPilcrow,
  IconStrikethrough,
  IconUnderline,
} from "@tabler/icons-react";
import Highlight from "@tiptap/extension-highlight";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import Underline from "@tiptap/extension-underline";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Menu as AntMenu } from "antd";
import styled, { css } from "styled-components";
import { Dropdown, Tooltip } from "../../components";

interface RichTextEditorProps {
  label?: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
  height?: string;
  placeholder?: string;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  label,
  name,
  value,
  onChange,
  error,
  required,
  height = "150px",
  placeholder = "Escribe aquí...",
}) => {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4] },
      }),
      Underline,
      Highlight,
      Link.configure({
        openOnClick: false,
        linkOnPaste: true,
      }),
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
      Placeholder.configure({
        placeholder,
      }),
    ],
    content: value || "",
    onUpdate: ({ editor: currentEditor }) => {
      onChange(currentEditor.getHTML());
    },
    editorProps: {
      attributes: {
        id: name,
        class: "tiptap-editor-content",
      },
    },
  });

  useEffect(() => {
    if (!editor) return;
    if (value !== editor.getHTML()) {
      editor.commands.setContent(value || "", false);
    }
  }, [value, editor]);

  if (!editor) return null;

  const headingMenu = (
    <AntMenu
      onClick={({ key }) => {
        if (key === "p") {
          editor.chain().focus().setParagraph().run();
        } else {
          editor
            .chain()
            .focus()
            .toggleHeading({ level: Number(key) as 1 | 2 | 3 | 4 })
            .run();
        }
      }}
      items={[
        {
          key: "p",
          label: "Texto normal",
          icon: <IconPilcrow size={15} stroke={1.75} />,
        },
        {
          key: "1",
          label: "Título 1",
          icon: <IconH1 size={15} stroke={1.75} />,
        },
        {
          key: "2",
          label: "Título 2",
          icon: <IconH2 size={15} stroke={1.75} />,
        },
        {
          key: "3",
          label: "Título 3",
          icon: <IconH3 size={15} stroke={1.75} />,
        },
        {
          key: "4",
          label: "Título 4",
          icon: <IconH4 size={15} stroke={1.75} />,
        },
      ]}
    />
  );

  const listMenu = (
    <AntMenu
      onClick={({ key }) => {
        if (key === "bullet") editor.chain().focus().toggleBulletList().run();
        if (key === "ordered") editor.chain().focus().toggleOrderedList().run();
      }}
      items={[
        {
          key: "bullet",
          label: "Lista con viñetas",
          icon: <IconList size={15} stroke={1.75} />,
        },
        {
          key: "ordered",
          label: "Lista numerada",
          icon: <IconListNumbers size={15} stroke={1.75} />,
        },
      ]}
    />
  );

  return (
    <Container>
      {label && (
        <Label htmlFor={name}>
          {label} {required && <span className="required">*</span>}
        </Label>
      )}

      <EditorWrapper $hasError={!!error}>
        <Toolbar>
          <ToolbarGroup>
            <Tooltip title="Deshacer">
              <ToolbarButton
                type="button"
                onClick={() => editor.chain().focus().undo().run()}
                disabled={!editor.can().undo()}
              >
                <IconArrowBackUp size={16} stroke={1.75} />
              </ToolbarButton>
            </Tooltip>
            <Tooltip title="Rehacer">
              <ToolbarButton
                type="button"
                onClick={() => editor.chain().focus().redo().run()}
                disabled={!editor.can().redo()}
              >
                <IconArrowForwardUp size={16} stroke={1.75} />
              </ToolbarButton>
            </Tooltip>
          </ToolbarGroup>

          <ToolbarGroup>
            <Dropdown overlay={headingMenu} trigger={["click"]}>
              <Tooltip title="Títulos">
                <ToolbarButton
                  type="button"
                  $active={editor.isActive("heading")}
                >
                  <IconH1 size={16} stroke={1.75} style={{ marginRight: 3 }} />
                  <IconChevronDown size={13} stroke={1.75} />
                </ToolbarButton>
              </Tooltip>
            </Dropdown>

            <Dropdown overlay={listMenu} trigger={["click"]}>
              <Tooltip title="Listas">
                <ToolbarButton
                  type="button"
                  $active={
                    editor.isActive("bulletList") ||
                    editor.isActive("orderedList")
                  }
                >
                  {editor.isActive("orderedList") ? (
                    <IconListNumbers
                      size={16}
                      stroke={1.75}
                      style={{ marginRight: 3 }}
                    />
                  ) : (
                    <IconList
                      size={16}
                      stroke={1.75}
                      style={{ marginRight: 3 }}
                    />
                  )}
                  <IconChevronDown size={13} stroke={1.75} />
                </ToolbarButton>
              </Tooltip>
            </Dropdown>
          </ToolbarGroup>

          <ToolbarGroup>
            <Tooltip title="Negrita">
              <ToolbarButton
                type="button"
                $active={editor.isActive("bold")}
                onClick={() => editor.chain().focus().toggleBold().run()}
              >
                <IconBold size={16} stroke={1.75} />
              </ToolbarButton>
            </Tooltip>
            <Tooltip title="Cursiva">
              <ToolbarButton
                type="button"
                $active={editor.isActive("italic")}
                onClick={() => editor.chain().focus().toggleItalic().run()}
              >
                <IconItalic size={16} stroke={1.75} />
              </ToolbarButton>
            </Tooltip>
            <Tooltip title="Subrayado">
              <ToolbarButton
                type="button"
                $active={editor.isActive("underline")}
                onClick={() => editor.chain().focus().toggleUnderline().run()}
              >
                <IconUnderline size={16} stroke={1.75} />
              </ToolbarButton>
            </Tooltip>
            <Tooltip title="Tachado">
              <ToolbarButton
                type="button"
                $active={editor.isActive("strike")}
                onClick={() => editor.chain().focus().toggleStrike().run()}
              >
                <IconStrikethrough size={16} stroke={1.75} />
              </ToolbarButton>
            </Tooltip>
            <Tooltip title="Resaltar">
              <ToolbarButton
                type="button"
                $active={editor.isActive("highlight")}
                onClick={() => editor.chain().focus().toggleHighlight().run()}
              >
                <IconHighlight size={16} stroke={1.75} />
              </ToolbarButton>
            </Tooltip>
          </ToolbarGroup>

          <ToolbarGroup>
            <Tooltip title="Alinear a la izquierda">
              <ToolbarButton
                type="button"
                $active={editor.isActive({ textAlign: "left" })}
                onClick={() =>
                  editor.chain().focus().setTextAlign("left").run()
                }
              >
                <IconAlignLeft size={16} stroke={1.75} />
              </ToolbarButton>
            </Tooltip>
            <Tooltip title="Alinear al centro">
              <ToolbarButton
                type="button"
                $active={editor.isActive({ textAlign: "center" })}
                onClick={() =>
                  editor.chain().focus().setTextAlign("center").run()
                }
              >
                <IconAlignCenter size={16} stroke={1.75} />
              </ToolbarButton>
            </Tooltip>
            <Tooltip title="Alinear a la derecha">
              <ToolbarButton
                type="button"
                $active={editor.isActive({ textAlign: "right" })}
                onClick={() =>
                  editor.chain().focus().setTextAlign("right").run()
                }
              >
                <IconAlignRight size={16} stroke={1.75} />
              </ToolbarButton>
            </Tooltip>
          </ToolbarGroup>
        </Toolbar>

        <EditorContainer
          $height={height}
          onClick={() => editor.chain().focus().run()}
        >
          <EditorContent editor={editor} />
        </EditorContainer>
      </EditorWrapper>

      {error && <ErrorText>{error}</ErrorText>}
    </Container>
  );
};

const Container = styled.div`
  width: 100%;
`;

const Label = styled.label`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    margin-bottom: ${theme.spacing.xs};
    font-weight: ${theme.font_weight.medium};
    color: ${theme.colors.fontPrimary};
    font-size: ${theme.font_sizes.sm};

    .required {
      color: ${theme.colors.error};
      margin-left: 4px;
    }
  `}
`;

const EditorWrapper = styled.div<{ $hasError: boolean }>`
  ${({ theme, $hasError }) => css`
    border-radius: ${theme.border_radius.md};
    border: 1px solid ${$hasError ? theme.colors.error : theme.colors.border};
    background: ${theme.colors.bgSecondary};
    overflow: hidden;
    display: flex;
    flex-direction: column;
    transition:
      border-color ${theme.transitions.fast},
      box-shadow ${theme.transitions.fast};

    &:focus-within {
      border-color: ${$hasError ? theme.colors.error : theme.colors.primary};
      box-shadow: 0 0 0 1px
        ${$hasError ? theme.colors.error : theme.colors.primary};
    }
  `}
`;

const Toolbar = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px;
    padding: 6px 8px;
    background: ${theme.colors.bgTertiary};
    border-bottom: 1px solid ${theme.colors.border};
  `}
`;

const ToolbarGroup = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: 2px;
    padding-right: 8px;
    border-right: 1px solid ${theme.colors.border};

    &:last-child {
      border-right: none;
      padding-right: 0;
    }
  `}
`;

const ToolbarButton = styled.button<{ $active?: boolean }>`
  ${({ theme, $active }) => css`
    border: none;
    padding: 5px 6px;
    border-radius: ${theme.border_radius.xs};
    background: ${$active ? theme.colors.bgHover : "transparent"};
    color: ${$active ? theme.colors.primary : theme.colors.fontSecondary};
    cursor: pointer;
    transition: all ${theme.transitions.fast};
    display: inline-flex;
    align-items: center;
    justify-content: center;

    &:hover:not(:disabled) {
      background: ${theme.colors.bgHover};
      color: ${theme.colors.fontPrimary};
    }

    &:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }
  `}
`;

const EditorContainer = styled.div<{ $height: string }>`
  ${({ theme, $height }) => css`
    background: ${theme.colors.bgSecondary};
    color: ${theme.colors.fontPrimary};
    cursor: text;
    width: 100%;

    .tiptap-editor-content {
      min-height: ${$height};
      height: auto;
      padding: 12px 14px;
      outline: none;
      font-size: ${theme.font_sizes.sm};
      line-height: 1.6;
      word-break: break-word;

      p {
        margin: 0 0 0.45em;
      }

      p:last-child {
        margin-bottom: 0;
      }

      p.is-editor-empty:first-child::before {
        color: ${theme.colors.fontTertiary};
        content: attr(data-placeholder);
        float: left;
        height: 0;
        pointer-events: none;
      }

      h1,
      h2,
      h3,
      h4 {
        margin: ${theme.spacing.sm} 0 ${theme.spacing.xs};
        color: ${theme.colors.fontPrimary};
        line-height: 1.25;
      }

      ul,
      ol {
        padding-left: ${theme.spacing.lg};
        margin: 0 0 ${theme.spacing.sm};
      }

      mark {
        background-color: ${theme.colors.primaryAlpha};
        color: ${theme.colors.primary};
        border-radius: 2px;
        padding: 0 2px;
      }
    }
  `}
`;

const ErrorText = styled.span`
  ${({ theme }) => css`
    display: block;
    margin-top: ${theme.spacing.xs};
    color: ${theme.colors.error};
    font-size: ${theme.font_sizes.xs};
  `}
`;
