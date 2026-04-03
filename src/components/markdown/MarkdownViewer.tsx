import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import rehypeRaw from 'rehype-raw';
import 'highlight.js/styles/github-dark.css';
import { useState, useEffect, useRef } from 'react';

const MermaidChart = ({ chart }: { chart: string }) => {
  const [svg, setSvg] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerId = useRef(`mermaid-${Math.floor(Math.random() * 1000000)}`);

  useEffect(() => {
    let active = true;
    import('mermaid').then(m => {
      if (!active) return;
      const mermaid = m.default;
      mermaid.initialize({ startOnLoad: false, theme: 'default', securityLevel: 'loose' });
      
      // Render svg
      mermaid.render(containerId.current, chart)
        .then(result => {
           if (active) {
             setSvg(result.svg);
             setError('');
           }
        })
        .catch(err => {
           if (active) setError(err.message || 'Mã lỗi sơ đồ Mermaid');
        });
    });
    return () => { active = false; };
  }, [chart]);

  if (error) {
    return <div className="text-red-600 bg-red-50 dark:bg-red-900/40 p-4 rounded-xl text-sm border border-red-200 dark:border-red-800 font-mono"><b>Mermaid Error:</b><br/> {error}</div>;
  }
  if (!svg) {
    return <div className="text-gray-400 italic text-sm animate-pulse p-4">Đang kết xuất sơ đồ...</div>;
  }
  return (
    <>
      <div 
        className="mermaid-wrapper flex justify-center p-4 bg-white dark:bg-gray-800 rounded-xl overflow-x-auto my-6 border border-gray-100 dark:border-gray-700 shadow-sm cursor-zoom-in hover:shadow-md transition-all" 
        onClick={() => setIsFullscreen(true)}
        dangerouslySetInnerHTML={{ __html: svg }} 
        title="Nhấp để phóng to sơ đồ"
      />
      {isFullscreen && (
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 md:p-12 cursor-zoom-out animate-in fade-in duration-200"
          onClick={() => setIsFullscreen(false)}
        >
          <div 
            className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-[95vw] max-h-[95vh] overflow-auto p-4 md:p-8 shadow-2xl cursor-auto"
            onClick={(e) => e.stopPropagation()}
          >
             <div className="flex justify-end sticky top-0 md:-mt-4 md:-mr-4 mb-4">
                <button onClick={() => setIsFullscreen(false)} className="px-3 py-1.5 bg-gray-100 dark:bg-gray-800 hover:bg-red-500 hover:text-white rounded-lg transition-colors text-xs font-semibold uppercase tracking-wider">Đóng</button>
             </div>
             <div 
               className="flex justify-center min-w-fit [&>svg]:max-w-none" 
               dangerouslySetInnerHTML={{ __html: svg }} 
             />
          </div>
        </div>
      )}
    </>
  );
}

const LocalImage = ({ src, alt, onResolveImage, ...rest }: any) => {
  const [resolvedSrc, setResolvedSrc] = useState<string>(src);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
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

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img 
        src={resolvedSrc} 
        alt={alt} 
        {...rest} 
        className="cursor-zoom-in hover:shadow-lg transition-shadow rounded-lg"
        onClick={() => setIsFullscreen(true)}
        title="Nhấp để phóng to ảnh"
      />
      {isFullscreen && (
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 cursor-zoom-out animate-in fade-in duration-200"
          onClick={() => setIsFullscreen(false)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img 
             src={resolvedSrc} 
             alt={alt} 
             className="max-w-[95vw] max-h-[95vh] object-contain rounded-xl shadow-2xl cursor-auto" 
             onClick={(e) => e.stopPropagation()} 
          />
          <button 
             onClick={() => setIsFullscreen(false)} 
             className="absolute top-6 right-6 md:top-10 md:right-10 px-4 py-2 bg-black/50 text-white hover:bg-red-500 rounded-full transition-colors font-bold backdrop-blur-md"
          >
             Đóng
          </button>
        </div>
      )}
    </>
  );
}

export default function MarkdownViewer({ content, onLinkClick, onResolveImage }: { content: string, onLinkClick?: (href: string) => void, onResolveImage?: (src: string) => Promise<string | undefined> }) {
  return (
    <article className="prose prose-slate prose-base sm:prose-lg max-w-none w-full dark:prose-invert prose-headings:font-bold prose-a:text-blue-600 dark:prose-a:text-blue-400 prose-img:rounded-xl prose-pre:bg-[#0d1117] prose-pre:border prose-pre:border-gray-800">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, [rehypeHighlight, { detect: false, ignoreMissing: true }]]}
        components={{
          pre: (props: any) => {
            const { node, children, ...rest } = props;
            const firstChild = node?.children?.[0];
            const isMermaid = firstChild && firstChild.tagName === 'code' && firstChild.properties?.className?.includes('language-mermaid');
            
            if (isMermaid) {
               // Bỏ vòng bảo vệ <pre> bao bọc xung quanh đồ hoạ Mermaid
               return <div className="my-6">{children}</div>;
            }
            return <pre {...rest}>{children}</pre>;
          },
          code: (props: any) => {
            const {node, className, children, ...rest} = props;
            const isMatch = /language-(\w+)/.exec(className || '');
            
            if (isMatch && isMatch[1] === 'mermaid') {
               return <MermaidChart chart={String(children).replace(/\n$/, '')} />;
            }
            
            // Inline code will be targeted exclusively by globals.css :not(pre) > code
            return <code className={className} style={{ fontFamily: 'inherit' }} {...rest}>{children}</code>;
          },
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
