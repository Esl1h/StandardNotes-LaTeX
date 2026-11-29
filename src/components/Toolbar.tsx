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

/** The formatting bar: buttons that insert LaTeX into the source pane. */
function Toolbar({ tools, editable, onTool }: ToolbarProps) {
  return (
    <div className="toolbar" role="toolbar" aria-label="LaTeX tools">
      {groupTools(tools).map((group, index) => (
        <React.Fragment key={group[0].group}>
          {index > 0 && <span className="toolbar-separator" aria-hidden="true" />}
          <div className="toolbar-group" role="group" aria-label={group[0].group}>
            {group.map((tool) => (
              <button
                type="button"
                key={tool.id}
                className="tool"
                // A name that holds the visible glyph, for speech input (WCAG 2.5.3).
                aria-label={`${tool.glyph} ${tool.label}`}
                title={tool.label}
                disabled={!editable}
                // Keep the focus (and the selection) in the source editor.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => onTool(tool)}
              >
                <span aria-hidden="true">{tool.glyph}</span>
              </button>
            ))}
          </div>
        </React.Fragment>
      ))}
      <div className="spacer" />
    </div>
  );
}

export default Toolbar;
