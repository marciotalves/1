import ReactMarkdown from 'react-markdown';
import React from 'react';
import remarkGfm from 'remark-gfm';

const emojiRegex = /(\u00a9|\u00ae|[\u2000-\u3300]|\ud83c[\ud000-\udfff]|\ud83d[\ud000-\udfff]|\ud83e[\ud000-\udfff])/g;

export function Markdown({ content, className }: { content: string, className?: string }) {
  return (
    <div className={className || "prose prose-sm max-w-none prose-neutral dark:prose-invert"}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          p: ({ children }) => (
            <p>
              {React.Children.map(children, child => {
                if (typeof child === 'string') {
                  const parts = child.split(emojiRegex);
                  return parts.map((part, i) => 
                    emojiRegex.test(part) ? (
                      <span key={i} className="floating-emoji">{part}</span>
                    ) : (
                      <React.Fragment key={i}>{part}</React.Fragment>
                    )
                  );
                }
                return child;
              })}
            </p>
          ),
          a: ({ node, ...props }) => (
            <a 
              {...props} 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-blue-500 hover:text-blue-400 hover:underline break-all"
              onClick={(e) => e.stopPropagation()}
            />
          )
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
