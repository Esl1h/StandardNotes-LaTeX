import React from 'react';
import { type ToolDef } from '../latex/tools';

interface ToolbarProps {
  tools: ToolDef[];
  /** A locked note can be read, not edited. */
  editable: boolean;
  onTool: (tool: ToolDef) => void;
}

/** Tools grouped as the list orders them, a separator between groups. */
export const groupTools = (tools: ToolDef[]): ToolDef[][] => {
  const groups: ToolDef[][] = [];
  for (const tool of tools) {
    const last = groups[groups.length - 1];
    if (last && last[0].group === tool.group) {
      last.push(tool);
    } else {
      groups.push([tool]);
    }
  }
  return groups;
};

/** The formatting bar: the active engine's tools, which insert LaTeX. */
function Toolbar({ tools, editable, onTool }: ToolbarProps) {
  return (
    <div className="toolbar" role="toolbar" aria-label="LaTeX tools">
      {groupTools(tools).map((group) => (
        <div
          className="toolbar-group"
          role="group"
          aria-label={group[0].group}
          key={group[0].group}
        >
          {group.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                type="button"
                key={tool.id}
                className="tool"
                aria-label={tool.label}
                title={tool.label}
                disabled={!editable}
                // Keep the focus (and the selection) in the source editor.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => onTool(tool)}
              >
                {Icon ? (
                  <Icon size={15} aria-hidden="true" />
                ) : (
                  <span aria-hidden="true">{tool.glyph}</span>
                )}
              </button>
            );
          })}
        </div>
      ))}
      <div className="spacer" />
    </div>
  );
}

export default Toolbar;
