'use client';
import { useState, useRef } from 'react';
import Sidebar, { FileNode } from '@/components/sidebar/Sidebar';
import MarkdownViewer from '@/components/markdown/MarkdownViewer';
import { FolderSearch, Loader2, Menu, X, FolderOpen } from 'lucide-react';

export default function PageContent() {
  const [tree, setTree] = useState<FileNode[]>([]);
  const [content, setContent] = useState('');
  const [isLoadingTree, setIsLoadingTree] = useState(false);
  const [isLoadingFile, setIsLoadingFile] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  const [selectedHandle, setSelectedHandle] = useState<any>(null); // File object
  const fileInputRef = useRef<HTMLInputElement>(null);

  const buildTreeFromFiles = (files: File[]): FileNode[] => {
    const rootNodes: FileNode[] = [];

    for (const file of files) {
      if (!file.name.toLowerCase().endsWith('.md') || file.name.startsWith('.')) continue;

      // webkitRelativePath contains the full path relative to the selected folder
      const parts = (file.webkitRelativePath || file.name).split('/');
      
      let currentLevel = rootNodes;
      let currentPath = '';

      for (let i = 0; i < parts.length; i++) {
          const part = parts[i];
          currentPath = currentPath ? `${currentPath}/${part}` : part;
          
          const isFile = i === parts.length - 1;

          if (isFile) {
              currentLevel.push({
                  type: 'file',
                  name: part,
                  path: currentPath,
                  handle: file
              });
          } else {
              let existingFolder = currentLevel.find(n => n.type === 'folder' && n.name === part);
              if (!existingFolder) {
                  existingFolder = {
                      type: 'folder',
                      name: part,
                      path: currentPath,
                      children: []
                  };
                  currentLevel.push(existingFolder);
              }
              currentLevel = existingFolder.children!;
          }
      }
    }

    // Đệ quy sắp xếp thư mục lên trên, file ở dưới
    const sortTree = (nodes: FileNode[]) => {
        nodes.sort((a, b) => {
            if (a.type === b.type) return a.name.localeCompare(b.name);
            return a.type === 'folder' ? -1 : 1;
        });
        for (const node of nodes) {
            if (node.children) sortTree(node.children);
        }
    };
    sortTree(rootNodes);

    return rootNodes;
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setIsLoadingTree(true);
    setContent('');
    setSelectedHandle(null);

    try {
      const filesInfo = e.target.files;
      if (!filesInfo || filesInfo.length === 0) {
         setIsLoadingTree(false);
         return;
      }
      
      const filesArray = Array.from(filesInfo);
      const fileNodes = buildTreeFromFiles(filesArray);
      
      if (fileNodes.length === 0) {
          alert('Không tìm thấy file Markdown (.md) nào trong thư mục bạn chọn!');
      }

      setTree(fileNodes);
    } catch (err: any) {
      alert("Có lỗi xảy ra: " + err.message);
    } finally {
      setIsLoadingTree(false);
    }
  };

  const handleSelectFile = async (file: File) => {
     setIsLoadingFile(true);
     setSelectedHandle(file);
     try {
       // file inherits from Blob, so we can read text directly
       const text = await file.text();
       setContent(text);
     } catch(err) {
       setContent("# Đã có lỗi xảy ra khi đọc file.\n File có thể đã bị di chuyển hoặc trình duyệt chặn quyền truy cập. Hãy Load lại thư mục.");
     }
     setIsLoadingFile(false);
     setIsSidebarOpen(false); // Mobile UX
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-white dark:bg-[#0a0a0a] text-gray-900 dark:text-gray-100 font-sans">
      {/* Input file ẩn, sử dụng webkitdirectory để chọn nguyên Folder thay vì File */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        style={{ display: 'none' }} 
        // @ts-ignore - React typings sometimes lack directory attributes
        webkitdirectory="true" 
        directory="true" 
        multiple 
      />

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
        <div className="flex flex-1 items-center justify-end w-full">
          <button 
            onClick={() => fileInputRef.current?.click()}
            disabled={isLoadingTree}
            className="px-5 py-2.5 h-[42px] flex items-center justify-center bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm md:text-base rounded-lg font-medium transition-all shadow-md active:scale-95 whitespace-nowrap"
          >
            {isLoadingTree ? <Loader2 size={18} className="animate-spin mr-2" /> : <FolderOpen size={18} className="mr-2" />}
            Chọn Thư Mục Của Bạn
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Sidebar Overlay (Mobile) */}
        {isSidebarOpen && (
          <div 
            className="absolute inset-0 bg-black/40 z-30 md:hidden backdrop-blur-sm"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}
        
        {/* Sidebar */}
        <aside className={`
          absolute md:static inset-y-0 left-0 z-40 transform transition-transform duration-300 ease-in-out
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}>
          <Sidebar tree={tree} onSelectFile={handleSelectFile} selectedFileHandle={selectedHandle} />
        </aside>

        {/* Content Viewer */}
        <main className="flex-1 overflow-y-auto px-6 py-10 md:px-12 lg:px-20 min-h-full scroll-smooth">
           {isLoadingFile ? (
              <div className="animate-pulse space-y-4 max-w-3xl mx-auto mt-4">
                 <div className="h-10 bg-gray-100 dark:bg-gray-800 rounded-lg w-2/3 mb-8"></div>
                 <div className="h-4 bg-gray-100 dark:bg-gray-800 rounded w-full"></div>
                 <div className="h-4 bg-gray-100 dark:bg-gray-800 rounded w-full"></div>
                 <div className="h-4 bg-gray-100 dark:bg-gray-800 rounded w-5/6"></div>
                 <div className="h-44 bg-gray-50 dark:bg-gray-900 rounded-xl w-full mt-8 border border-gray-100 dark:border-gray-800"></div>
                 <div className="h-4 bg-gray-100 dark:bg-gray-800 rounded w-full mt-8"></div>
              </div>
           ) : content ? (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-4xl mx-auto pb-20">
                <MarkdownViewer content={content} />
              </div>
           ) : (
              <div className="flex h-[80%] flex-col items-center justify-center text-gray-400/80 dark:text-gray-500 space-y-6 animate-in zoom-in-95 duration-700">
                <div className="w-24 h-24 bg-gray-50 dark:bg-gray-900/50 rounded-full flex items-center justify-center shadow-[inset_0_2px_10px_rgba(0,0,0,0.05)] dark:shadow-none border border-gray-100 dark:border-gray-800/50 relative">
                  <div className="absolute inset-0 rounded-full bg-blue-500/10 animate-ping opacity-20"></div>
                  <FolderSearch size={40} className="text-gray-400/80 dark:text-gray-500 z-10" />
                </div>
                {tree.length > 0 
                  ? <p className="text-lg font-medium text-center">Bấm vào các file bên tay trái để hiện nội dung nhé</p>
                  : (
                    <div className="text-center space-y-2">
                      <p className="text-xl font-semibold text-gray-600 dark:text-gray-300">Công cụ Đọc Markdown Cá Nhân</p>
                      <p className="text-base max-w-sm px-6 mx-auto">Vui lòng click <b className="text-blue-500 font-semibold">Chọn Thư Mục Của Bạn</b> ở góc trên bên phải để bắt đầu.</p>
                      <p className="text-xs text-gray-400 pt-4 uppercase tracking-widest font-bold">Webkit HTML5 • Secure • Mạng Đục Mạng Chéo Đều Xem Tốt</p>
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
