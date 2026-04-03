'use client';
import { useState, useEffect } from 'react';
import { get, set } from 'idb-keyval';
import Sidebar, { FileNode } from '@/components/sidebar/Sidebar';
import MarkdownViewer from '@/components/markdown/MarkdownViewer';
import { FolderSearch, Loader2, Menu, X, FolderOpen, RefreshCw, AlertCircle } from 'lucide-react';

export default function PageContent() {
  const [tree, setTree] = useState<FileNode[]>([]);
  const [content, setContent] = useState('');
  const [isLoadingTree, setIsLoadingTree] = useState(false);
  const [isLoadingFile, setIsLoadingFile] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [storedDirHandle, setStoredDirHandle] = useState<any>(null);
  const [hasPromptPermission, setHasPromptPermission] = useState(false);
  const [selectedNode, setSelectedNode] = useState<FileNode | null>(null); 

  // Responsive and Persistent default sidebar state
  useEffect(() => {
    const savedState = localStorage.getItem('isSidebarOpen');
    if (savedState !== null) {
      setIsSidebarOpen(savedState === 'true');
    } else if (window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  }, []);

  const handleSidebarToggle = (isOpen: boolean) => {
    setIsSidebarOpen(isOpen);
    localStorage.setItem('isSidebarOpen', String(isOpen));
  };

  // On Mount: Kiểm tra xem có handle cũ trong IndexedDB không
  useEffect(() => {
    const initDB = async () => {
      try {
        const handle = await get('savedDirHandle');
        if (handle) {
          setStoredDirHandle(handle);
          // Check quyền xem còn không
          // @ts-ignore
          const perm = await handle.queryPermission({ mode: 'read' });
          if (perm === 'granted') {
             // Đã có quyền, load luôn
             await parseDirectoryHandle(handle);
          } else {
             // Cần người dùng click để xin lại quyền
             setHasPromptPermission(true);
          }
        }
      } catch(err) {
        console.error("IndexedDB load error", err);
      }
    }
    initDB();
  }, []);

  // Hàm quét thư mục đệ quy
  const scanDirectory = async (dirHandle: any, currentPath: string = ''): Promise<FileNode[]> => {
    const children: FileNode[] = [];
    const IGNORED_ENTRIES = new Set(['.git', '.next', 'node_modules', '.DS_Store', '.vercel', 'dist', 'build', 'out']);
    
    // @ts-ignore
    for await (const entry of dirHandle.values()) {
      if (IGNORED_ENTRIES.has(entry.name)) continue;

      const itemPath = currentPath ? `${currentPath}/${entry.name}` : entry.name;
      
      if (entry.kind === 'directory') {
         const dirChildren = await scanDirectory(entry, itemPath);
         if (dirChildren.length > 0) {
            children.push({
               type: 'folder',
               name: entry.name,
               path: itemPath,
               children: dirChildren
            });
         }
      } else if (entry.kind === 'file') {
         const nameLower = entry.name.toLowerCase();
         const isMd = nameLower.endsWith('.md');
         const isImage = /\.(png|jpe?g|svg|gif|webp|bmp|ico)$/.test(nameLower);

         if (isMd || isImage) {
             children.push({
                type: 'file',
                name: entry.name,
                path: itemPath,
                handle: entry,
                isImage: isImage
             });
         }
      }
    }
    
    return children.sort((a, b) => {
      if (a.type === b.type) return a.name.localeCompare(b.name);
      return a.type === 'folder' ? -1 : 1;
    });
  }

  const parseDirectoryHandle = async (dirHandle: any) => {
     setIsLoadingTree(true);
     try {
       const fileNodes = await scanDirectory(dirHandle);
       setTree(fileNodes);
       setHasPromptPermission(false);
     } catch (err: any) {
        alert("Lỗi truy xuất (Có thể file đã bị xoá ngoài máy tính): " + err.message);
     }
     setIsLoadingTree(false);
  }

  // Xin lại quyền cho Handle cũ đang lưu trong IndexedDB
  const handleRestorePermission = async () => {
     if (!storedDirHandle) return;
     try {
       // @ts-ignore
       const perm = await storedDirHandle.requestPermission({ mode: 'read' });
       if (perm === 'granted') {
          await parseDirectoryHandle(storedDirHandle);
       }
     } catch(err) {
       console.log("Permission request failed", err);
     }
  }

  // Mở Pop-up OS để chọn một thư mục mới hoàn toàn
  const handleSelectNewFolder = async () => {
    try {
      // @ts-ignore
      if (!window.showDirectoryPicker) {
         alert("Trình duyệt không hỗ trợ File System Access API. Bạn hãy dùng Chrome/Edge qua localhost hoặc HTTPS.");
         return;
      }
      setContent('');
      setSelectedNode(null);

      // @ts-ignore
      const dirHandle = await window.showDirectoryPicker({ mode: 'read' });
      
      // Auto save vào IndexedDB cho lần sau
      await set('savedDirHandle', dirHandle);
      setStoredDirHandle(dirHandle);
      
      await parseDirectoryHandle(dirHandle);
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        alert("Lỗi hệ điều hành: " + err.message);
      }
    }
  };

  // Resolve path function for relative internal links
  const resolvePath = (basePath: string, relativeHref: string) => {
    // Decode if encoded (e.g., %20 to space)
    const decodedHref = decodeURIComponent(relativeHref);
    let stack = decodedHref.startsWith('/') ? [] : basePath.split('/').slice(0, -1);
    const parts = decodedHref.split('/');
    
    for (const p of parts) {
       if (p === '.' || p === '') continue;
       if (p === '..') stack.pop();
       else stack.push(p);
    }
    return stack.join('/');
  }

  // Find node by path recursively
  const findNodeByPath = (nodes: FileNode[], targetPath: string): FileNode | null => {
     for (const n of nodes) {
         // Some file systems have case-insensitive issues, but let's compare exactly first
         if (n.type === 'file' && n.path === targetPath) return n;
         if (n.children) {
             const found = findNodeByPath(n.children, targetPath);
             if (found) return found;
         }
     }
     return null;
  }

  // Handle clicking internal links in Markdown
  const handleInternalLinkClick = (href: string) => {
     if (!selectedNode) return;
     const targetPath = resolvePath(selectedNode.path, href);
     const targetNode = findNodeByPath(tree, targetPath);
     
     if (targetNode) {
        handleSelectFile(targetNode);
     } else {
        alert(`Không tìm thấy file: ${targetPath}`);
     }
  }

  // Handle resolving local images into blob URLs
  const handleResolveImage = async (src: string): Promise<string | undefined> => {
    if (!selectedNode || !src) return src;
    const targetPath = resolvePath(selectedNode.path, src);
    const targetNode = findNodeByPath(tree, targetPath);
    
    if (targetNode && targetNode.handle) {
       try {
         const file = await targetNode.handle.getFile();
         return URL.createObjectURL(file);
       } catch (err) {
         console.warn("Lỗi load ảnh cục bộ:", src, err);
       }
    }
    return src; // Fallback
  }

  // ĐỌC LIVE NỘI DUNG NGAY LÚC CLICK
  const handleSelectFile = async (node: FileNode) => {
     setIsLoadingFile(true);
     setSelectedNode(node);
     try {
       // getFile() sẽ connect trực tiếp xuống ổ cứng lúc này để lấy bản cập nhật mới nhất
       const file = await node.handle.getFile();
       const text = await file.text();
       setContent(text);
     } catch(err) {
       setContent("# Đã có lỗi xảy ra khi đọc file.\n File có thể đã bị di chuyển hoặc đổi tên. Hãy Refresh thư mục bên phải.");
     }
     setIsLoadingFile(false);
     if (window.innerWidth < 768) {
        handleSidebarToggle(false); // Mobile UX: auto-close on select
     }
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-white dark:bg-[#0a0a0a] text-gray-900 dark:text-gray-100 font-sans">
      {/* Header */}
      <header className="h-16 flex items-center px-4 md:px-6 border-b border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-[#0a0a0a]/80 backdrop-blur-md shrink-0 z-50 shadow-sm relative">
        <button 
          className="md:hidden mr-4 p-2 -ml-2 text-gray-500 hover:text-gray-900 dark:hover:text-gray-100 rounded-md"
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        >
          {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
        <h1 className="font-extrabold text-xl mr-auto sm:mr-8 bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent flex-[1] shrink-0">
          Docs Reader
        </h1>
        <div className="flex flex-1 items-center justify-end w-full space-x-3">
          {tree.length > 0 && storedDirHandle && (
             <button 
                onClick={() => parseDirectoryHandle(storedDirHandle)}
                title="Làm mới Cây Thư Mục"
                className="p-2 border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-800/50 transition-colors"
             >
                <RefreshCw size={18} className={isLoadingTree ? "animate-spin" : ""} />
             </button>
          )}

          <button 
            onClick={handleSelectNewFolder}
            disabled={isLoadingTree}
            className="px-5 py-2.5 h-[42px] flex items-center justify-center bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm md:text-base rounded-lg font-medium transition-all shadow-md active:scale-95 whitespace-nowrap"
          >
            {isLoadingTree ? <Loader2 size={18} className="animate-spin mr-2" /> : <FolderOpen size={18} className="mr-2" />}
            Mở Thư Mục
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden relative">
        {/* Nút Hamburger hiện ở cả hai (khi Sidebar đóng) */}
        {!isSidebarOpen && tree.length > 0 && (
           <button 
             onClick={() => handleSidebarToggle(true)}
             className="absolute top-4 left-4 z-50 p-2 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 transition-all"
           >
             <Menu size={20} />
           </button>
        )}

        {/* Lớp mờ (Mobile Overlay) */}
        {isSidebarOpen && (
          <div 
             className="md:hidden absolute inset-0 bg-black/20 dark:bg-black/40 z-30 transition-opacity"
             onClick={() => handleSidebarToggle(false)}
          />
        )}
        
        {/* Sidebar Wrapper */}
        <aside className={`
          absolute md:relative shrink-0 inset-y-0 left-0 z-40 overflow-hidden transition-all duration-300 ease-in-out
          ${isSidebarOpen ? 'w-72 translate-x-0 opacity-100' : 'w-0 -translate-x-full md:translate-x-0 opacity-0'}
        `}>
          <div className="w-72 h-full">
            <Sidebar tree={tree} onSelectFile={handleSelectFile} selectedFileHandle={selectedNode?.handle} onClose={() => handleSidebarToggle(false)} />
          </div>
        </aside>

        {/* Content Viewer */}
        <main className="flex-1 overflow-y-auto px-6 py-10 md:px-12 lg:px-20 min-h-full scroll-smooth">
           {hasPromptPermission && tree.length === 0 ? (
              <div className="flex h-[80%] flex-col items-center justify-center space-y-6 animate-in zoom-in-95 duration-500">
                 <div className="w-20 h-20 bg-yellow-50 dark:bg-yellow-900/30 rounded-full flex items-center justify-center border border-yellow-200 dark:border-yellow-800/50 text-yellow-500 dark:text-yellow-400">
                    <AlertCircle size={36} />
                 </div>
                 <div className="text-center space-y-3">
                   <h2 className="text-lg font-bold text-gray-800 dark:text-gray-200">Đã Tìm Thấy Thư Mục Cũ</h2>
                   <p className="text-gray-500 dark:text-gray-400 text-sm max-w-sm mx-auto">
                     Web đã ghi nhớ thư mục <b>{storedDirHandle?.name}</b> bạn mở lần trước. Trình duyệt cần bạn uỷ quyền để lấy File Live!
                   </p>
                 </div>
                 <button 
                   onClick={handleRestorePermission}
                   className="px-6 py-2.5 bg-yellow-500 hover:bg-yellow-600 text-white font-semibold rounded-lg shadow-sm transition-all"
                 >
                   Cho phép đọc lại ổ đĩa
                 </button>
              </div>
           ) : isLoadingFile ? (
              <div className="animate-pulse space-y-4 max-w-3xl mx-auto mt-4">
                 <div className="h-10 bg-gray-100 dark:bg-gray-800 rounded-lg w-2/3 mb-8"></div>
                 <div className="h-4 bg-gray-100 dark:bg-gray-800 rounded w-full"></div>
                 <div className="h-4 bg-gray-100 dark:bg-gray-800 rounded w-full"></div>
                 <div className="h-4 bg-gray-100 dark:bg-gray-800 rounded w-5/6"></div>
                 <div className="h-44 bg-gray-50 dark:bg-gray-900 rounded-xl w-full mt-8 border border-gray-100 dark:border-gray-800"></div>
              </div>
           ) : content ? (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-4xl mx-auto pb-20">
                <MarkdownViewer 
                  content={content} 
                  onLinkClick={handleInternalLinkClick} 
                  onResolveImage={handleResolveImage}
                />
              </div>
           ) : (
              <div className="flex h-[80%] flex-col items-center justify-center text-gray-400/80 dark:text-gray-500 space-y-6 animate-in zoom-in-95 duration-700">
                <div className="w-24 h-24 bg-gray-50 dark:bg-gray-900/50 rounded-full flex items-center justify-center shadow-[inset_0_2px_10px_rgba(0,0,0,0.05)] dark:shadow-none border border-gray-100 dark:border-gray-800/50 relative">
                  <div className="absolute inset-0 rounded-full bg-blue-500/10 animate-ping opacity-20"></div>
                  <FolderSearch size={40} className="text-gray-400/80 dark:text-gray-500 z-10" />
                </div>
                {tree.length > 0 
                  ? <p className="text-lg font-medium text-center">Bấm vào các file bên tay trái để hiện nội dung live nhé</p>
                  : (
                    <div className="text-center space-y-2">
                      <p className="text-xl font-semibold text-gray-600 dark:text-gray-300">Công cụ Đọc Markdown Cá Nhân</p>
                      <p className="text-base max-w-sm px-6 mx-auto">Vui lòng click <b className="text-blue-500 font-semibold">Mở Thư Mục</b> ở góc trên bên phải để bắt đầu.</p>
                      <p className="text-xs text-gray-400 pt-4 uppercase tracking-widest font-bold">File System Access API • Persistent Storage</p>
                    </div>
                  )
                }
              </div>
           )}
        </main>
      </div>
    </div>
  );
}
