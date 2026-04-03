'use client';
import { useState } from 'react';
import { ChevronRight, ChevronDown, FileText, Folder } from 'lucide-react';

export type FileNode = {
  type: 'folder' | 'file';
  name: string;
  path: string;
  handle?: any; // FileSystemFileHandle
  children?: FileNode[];
};

export default function Sidebar({ tree, defaultOpen = true, onSelectFile, selectedFileHandle }: { tree: FileNode[], defaultOpen?: boolean, onSelectFile: (handle: any) => void, selectedFileHandle: any }) {
  return (
    <div className="w-72 bg-gray-50 border-r border-gray-200 h-full overflow-y-auto p-4 dark:bg-gray-900 dark:border-gray-800">
      <h2 className="text-xs font-bold text-gray-500 mb-4 tracking-widest uppercase px-2">Kho Tài Liệu</h2>
      <ul className="space-y-1">
        {tree.map((node) => (
          <TreeNode key={node.path} node={node} defaultOpen={defaultOpen} onSelectFile={onSelectFile} selectedFileHandle={selectedFileHandle} />
        ))}
      </ul>
    </div>
  );
}

function TreeNode({ node, defaultOpen, onSelectFile, selectedFileHandle }: { node: FileNode, defaultOpen: boolean, onSelectFile: (handle: any) => void, selectedFileHandle: any }) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  
  // Since objects (FileSystemFileHandle) reference might change or differ, we can just compare names matching as a heuristic, or strictly compare if references are exactly the same
  const isActive = selectedFileHandle && node.handle === selectedFileHandle;

  if (node.type === 'file') {
    return (
      <li className="my-0.5">
        <button
          onClick={() => {
             if (node.handle) onSelectFile(node.handle);
          }}
          className={`flex items-center w-full px-2 py-1.5 text-sm rounded-md transition-colors text-left ${
            isActive 
              ? 'bg-blue-100 text-blue-700 font-medium dark:bg-blue-900/40 dark:text-blue-300' 
              : 'text-gray-600 hover:bg-gray-200 dark:text-gray-400 dark:hover:bg-gray-800'
          }`}
        >
          <FileText size={16} className="mr-2 shrink-0 opacity-70" />
          <span className="truncate">{node.name}</span>
        </button>
      </li>
    );
  }

  return (
    <li className="my-0.5">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center w-full px-2 py-1.5 text-sm text-gray-700 font-medium rounded-md hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-gray-800 transition-colors text-left"
      >
        {isOpen ? <ChevronDown size={16} className="shrink-0 mr-1 opacity-70" /> : <ChevronRight size={16} className="shrink-0 mr-1 opacity-70" />}
        <Folder size={16} className="mr-2 text-yellow-500 shrink-0" />
        <span className="truncate">{node.name}</span>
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
