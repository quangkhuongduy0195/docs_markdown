import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import rehypeRaw from 'rehype-raw';
import 'highlight.js/styles/github-dark.css';
import { useState, useEffect } from 'react';

const LocalImage = ({ src, alt, onResolveImage, ...rest }: any) => {
  const [resolvedSrc, setResolvedSrc] = useState<string>(src);
  
  useEffect(() => {
    let active = true;
    let urlToRevoke = '';
    
    if (src && !src.startsWith('http') && !src.startsWith('data:') && onResolveImage) {
      onResolveImage(src).then((newSrc: string) => {
         if (active && newSrc && newSrc.startsWith('blob:')) {
            urlToRevoke = newSrc;
            setResolvedSrc(newSrc);
         } else if (active && newSrc) {
            setResolvedSrc(newSrc);
         }
      });
    } else {
      setResolvedSrc(src);
    }
    
    return () => { 
      active = false; 
      if (urlToRevoke) URL.revokeObjectURL(urlToRevoke);
    };
  }, [src, onResolveImage]);

  // eslint-disable-next-line @next/next/no-img-element
  return <img src={resolvedSrc} alt={alt} {...rest} />;
}

export default function MarkdownViewer({ content, onLinkClick, onResolveImage }: { content: string, onLinkClick?: (href: string) => void, onResolveImage?: (src: string) => Promise<string | undefined> }) {
  return (
    <article className="prose prose-slate prose-base sm:prose-lg max-w-none w-full dark:prose-invert prose-headings:font-bold prose-a:text-blue-600 dark:prose-a:text-blue-400 prose-img:rounded-xl prose-pre:bg-[#0d1117] prose-pre:border prose-pre:border-gray-800">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, [rehypeHighlight, { detect: false, ignoreMissing: true }]]}
        components={{
          a: ({ node, href, children, ...props }) => {
            if (href && href.endsWith('.md')) {
              return (
                <a 
                  href={href} 
                  {...props} 
                  onClick={(e) => {
                    e.preventDefault();
                    if (onLinkClick) onLinkClick(href);
                  }}
                  className="cursor-pointer hover:underline"
                >
                  {children}
                </a>
              );
            }
            return <a href={href} target={href?.startsWith('http') ? '_blank' : undefined} {...props}>{children}</a>;
          },
          img: (props: any) => {
             const {node, src, alt, ...rest} = props;
             return <LocalImage src={src} alt={alt} onResolveImage={onResolveImage} {...rest} />;
          }
        }}
      >
        {content}
      </ReactMarkdown>
    </article>
  );
}
