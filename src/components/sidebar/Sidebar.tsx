'use client';
import { useState } from 'react';
import { ChevronRight, ChevronDown, FileText, Folder, FolderOpen, PanelLeftClose } from 'lucide-react';

export type FileNode = {
  type: 'folder' | 'file';
  name: string;
  path: string;
  handle?: any; // FileSystemFileHandle
  children?: FileNode[];
  isImage?: boolean; // Used to hide media files from the navigation sidebar
};

export default function Sidebar({ tree, defaultOpen = false, onSelectFile, selectedFileHandle, onClose }: { tree: FileNode[], defaultOpen?: boolean, onSelectFile: (node: FileNode) => void, selectedFileHandle: any, onClose?: () => void }) {
  const [isRootOpen, setIsRootOpen] = useState(true);

  return (
    <div className="w-72 bg-gray-50 border-r border-gray-200 h-full overflow-auto p-4 dark:bg-gray-900 dark:border-gray-800">
      <div className="flex justify-between items-center mb-4">
        <button 
          onClick={() => setIsRootOpen(!isRootOpen)}
          className="flex items-center text-xs font-bold text-gray-500 hover:text-gray-800 dark:hover:text-gray-300 tracking-widest uppercase px-2 transition-colors"
        >
          <span className="mr-1">{isRootOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</span>
          Kho Tài Liệu
        </button>
        {onClose && (
           <button 
              onClick={onClose} 
              className="p-1 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-200 dark:hover:text-gray-300 dark:hover:bg-gray-800 transition"
              title="Đóng thanh điều hướng"
           >
              <PanelLeftClose size={18} />
           </button>
        )}
      </div>
      
      {isRootOpen && (
        <ul className="space-y-1 min-w-fit">
          {tree.map((node) => (
            <TreeNode key={node.path} node={node} defaultOpen={defaultOpen} onSelectFile={onSelectFile} selectedFileHandle={selectedFileHandle} />
          ))}
        </ul>
      )}
    </div>
  );
}

function TreeNode({ node, defaultOpen, onSelectFile, selectedFileHandle }: { node: FileNode, defaultOpen: boolean, onSelectFile: (node: FileNode) => void, selectedFileHandle: any }) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  
  // Since objects (FileSystemFileHandle) reference might change or differ, we can just compare names matching as a heuristic, or strictly compare if references are exactly the same
  const isActive = selectedFileHandle && node.handle === selectedFileHandle;

  if (node.type === 'file') {
    if (node.isImage) return null; // Hide images from the tree
    return (
      <li className="my-0.5 min-w-fit">
        <button
          onClick={() => {
             if (node.handle) onSelectFile(node);
          }}
          className={`flex items-center w-full px-2 py-1.5 text-sm rounded-md transition-colors text-left whitespace-nowrap min-w-max ${
            isActive 
              ? 'bg-blue-100 text-blue-700 font-medium dark:bg-blue-900/40 dark:text-blue-300' 
              : 'hover:bg-gray-200 text-gray-700 dark:text-gray-300 dark:hover:bg-gray-800'
          }`}
        >
          <FileText size={16} className={`mr-2 shrink-0 ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400'}`} />
          <span className="truncate">{node.name}</span>
        </button>
      </li>
    );
  }

  return (
    <li className="my-1 min-w-fit">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center w-full px-2 py-1.5 text-sm rounded-md hover:bg-gray-200 text-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 transition-colors text-left whitespace-nowrap min-w-max"
      >
        <span className="mr-1 text-gray-400 shrink-0">
          {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </span>
        {isOpen ? (
          <FolderOpen size={16} className="mr-2 text-blue-400 shrink-0" />
        ) : (
          <Folder size={16} className="mr-2 text-gray-400 shrink-0" />
        )}
        <span className="font-medium truncate">{node.name}</span>
      </button>
      {isOpen && node.children && (
        <ul className="mt-1 border-l border-gray-200 ml-[18px] dark:border-gray-700 pl-1">
          {node.children.map((child) => (
            <TreeNode key={child.path} node={child} defaultOpen={defaultOpen} onSelectFile={onSelectFile} selectedFileHandle={selectedFileHandle} />
          ))}
        </ul>
      )}
    </li>
  );
}
