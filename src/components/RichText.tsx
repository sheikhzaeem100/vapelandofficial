import type { ReactNode } from 'react';

/**
 * Lightweight renderer for admin-authored page bodies.
 * Supports "## Heading", "- bullet" and blank-line separated paragraphs.
 */
export function RichText({ body, className = '' }: { body: string; className?: string }) {
  const blocks = body.split(/\n{2,}/).filter((block) => block.trim().length > 0);

  return (
    <div className={`prose-site ${className}`}>
      {blocks.map((block, index) => {
        const lines = block.split('\n').map((line) => line.trim());
        if (lines[0]?.startsWith('## ')) {
          const heading = lines[0].slice(3);
          const rest = lines.slice(1);
          return (
            <section key={index}>
              <h2>{heading}</h2>
              <Body lines={rest} />
            </section>
          );
        }
        return <Body key={index} lines={lines} />;
      })}
    </div>
  );
}

function Body({ lines }: { lines: string[] }): ReactNode {
  const bullets = lines.filter((line) => line.startsWith('- '));
  const paragraphs = lines.filter((line) => line && !line.startsWith('- '));

  return (
    <>
      {paragraphs.map((paragraph, index) => (
        <p key={`p-${index}`}>{paragraph}</p>
      ))}
      {bullets.length > 0 && (
        <ul>
          {bullets.map((bullet, index) => (
            <li key={`b-${index}`}>{bullet.slice(2)}</li>
          ))}
        </ul>
      )}
    </>
  );
}
