import React from 'react';

interface MarkdownViewProps {
  content: string;
}

function renderInline(text: string): React.ReactNode[] {
  // Tokenize inline code, bold, italic
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('`') && tok.endsWith('`') && tok.length >= 2) {
      return (
        <code key={i} className="md-inline-code">
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length >= 4) {
      return <strong key={i}>{tok.slice(2, -2)}</strong>;
    }
    if (tok.startsWith('*') && tok.endsWith('*') && tok.length >= 2) {
      return <em key={i}>{tok.slice(1, -1)}</em>;
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });
}

export const MarkdownView: React.FC<MarkdownViewProps> = ({ content }) => {
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let inCode = false;
  let codeLang = '';
  let codeBuffer: string[] = [];

  const flushCode = (key: string) => {
    elements.push(
      <pre key={key} className="md-code-block">
        {codeLang && <span className="md-code-lang">{codeLang}</span>}
        <code>{codeBuffer.join('\n')}</code>
      </pre>
    );
    inCode = false;
    codeLang = '';
    codeBuffer = [];
  };

  lines.forEach((line, idx) => {
    if (line.trim().startsWith('```')) {
      if (!inCode) {
        inCode = true;
        codeLang = line.trim().slice(3).trim();
      } else {
        flushCode(`code-${idx}`);
      }
      return;
    }

    if (inCode) {
      codeBuffer.push(line);
      return;
    }

    if (line.startsWith('# ')) {
      elements.push(
        <h2 key={idx} className="md-h1">
          {renderInline(line.slice(2))}
        </h2>
      );
    } else if (line.startsWith('## ')) {
      elements.push(
        <h3 key={idx} className="md-h2">
          {renderInline(line.slice(3))}
        </h3>
      );
    } else if (line.startsWith('### ')) {
      elements.push(
        <h4 key={idx} className="md-h3">
          {renderInline(line.slice(4))}
        </h4>
      );
    } else if (line.startsWith('> ')) {
      elements.push(
        <blockquote key={idx} className="md-quote">
          {renderInline(line.slice(2))}
        </blockquote>
      );
    } else if (/^- \[(x| )\] /i.test(line)) {
      const checked = line[3].toLowerCase() === 'x';
      elements.push(
        <div key={idx} className={`md-check ${checked ? 'is-checked' : ''}`}>
          <span className="md-check-box">{checked ? '✓' : ''}</span>
          <span>{renderInline(line.slice(6))}</span>
        </div>
      );
    } else if (line.startsWith('- ') || line.startsWith('• ')) {
      elements.push(
        <div key={idx} className="md-bullet">
          <span className="md-dot">•</span>
          <span>{renderInline(line.slice(2))}</span>
        </div>
      );
    } else if (line.trim() === '') {
      elements.push(<div key={idx} className="md-spacer" />);
    } else {
      elements.push(
        <p key={idx} className="md-p">
          {renderInline(line)}
        </p>
      );
    }
  });

  if (inCode) {
    flushCode('code-end');
  }

  return <div className="md-preview">{elements}</div>;
};
