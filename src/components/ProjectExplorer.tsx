import React, { useState, useEffect } from 'react';
import { Folder, FileText, Download, Copy, Check, ChevronRight, ChevronDown, Code, Terminal, Sparkles, ExternalLink } from 'lucide-react';
import JSZip from 'jszip';
import { ProjectFileNode } from '../types';

interface ProjectExplorerProps {
  initialSelectedPath?: string;
}

export const ProjectExplorer: React.FC<ProjectExplorerProps> = ({ initialSelectedPath }) => {
  const [fileTree, setFileTree] = useState<ProjectFileNode[]>([]);
  const [selectedFile, setSelectedFile] = useState<ProjectFileNode | null>(null);
  const [expandedDirs, setExpandedDirs] = useState<Record<string, boolean>>({
    'ANAYA-AI': true,
    'frontend': true,
    'backend': true,
    'android': true,
    'app': true,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isZipping, setIsZipping] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    fetchTree();
  }, []);

  const fetchTree = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/project-tree');
      const data = await res.json();
      if (data.files) {
        setFileTree(data.files);
        // Find initial file or README.md
        const defaultFile = findFile(data.files, initialSelectedPath || 'README.md') || findFirstFile(data.files);
        if (defaultFile) setSelectedFile(defaultFile);
      }
    } catch (e) {
      console.error('Failed to load project tree:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const findFile = (nodes: ProjectFileNode[], targetPath: string): ProjectFileNode | null => {
    for (const node of nodes) {
      if (node.type === 'file' && (node.path.endsWith(targetPath) || node.name === targetPath)) {
        return node;
      }
      if (node.children) {
        const found = findFile(node.children, targetPath);
        if (found) return found;
      }
    }
    return null;
  };

  const findFirstFile = (nodes: ProjectFileNode[]): ProjectFileNode | null => {
    for (const node of nodes) {
      if (node.type === 'file') return node;
      if (node.children) {
        const found = findFirstFile(node.children);
        if (found) return found;
      }
    }
    return null;
  };

  const toggleDir = (dirPath: string) => {
    setExpandedDirs((prev) => ({ ...prev, [dirPath]: !prev[dirPath] }));
  };

  const handleCopyCode = () => {
    if (selectedFile?.content) {
      navigator.clipboard.writeText(selectedFile.content);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  // ZIP exporter: recurses through tree and builds ANAYA-AI.zip
  const handleDownloadZip = async () => {
    setIsZipping(true);
    try {
      const zip = new JSZip();
      const rootFolder = zip.folder('ANAYA-AI');

      const addNodesToZip = (nodes: ProjectFileNode[], folder: any) => {
        for (const node of nodes) {
          if (node.type === 'directory') {
            const subFolder = folder.folder(node.name);
            if (node.children) {
              addNodesToZip(node.children, subFolder);
            }
          } else if (node.type === 'file' && node.content !== undefined) {
            folder.file(node.name, node.content);
          }
        }
      };

      addNodesToZip(fileTree, rootFolder);

      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ANAYA-AI-ecosystem.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Failed to generate ZIP:', e);
      alert('Failed to package zip file.');
    } finally {
      setIsZipping(false);
    }
  };

  const renderTree = (nodes: ProjectFileNode[], depth = 0) => {
    return nodes.map((node) => {
      if (node.type === 'directory') {
        const isExpanded = expandedDirs[node.name] ?? (depth < 2);
        return (
          <div key={node.path} className="select-none">
            <div
              onClick={() => toggleDir(node.name)}
              className="flex items-center gap-1.5 px-2 py-1 hover:bg-neutral-800/60 rounded-md cursor-pointer text-xs font-medium text-neutral-300 transition-colors"
              style={{ paddingLeft: `${depth * 14 + 8}px` }}
            >
              {isExpanded ? (
                <ChevronDown className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
              )}
              <Folder className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="truncate">{node.name}</span>
            </div>
            {isExpanded && node.children && (
              <div>{renderTree(node.children, depth + 1)}</div>
            )}
          </div>
        );
      }

      const isSelected = selectedFile?.path === node.path;
      return (
        <div
          key={node.path}
          onClick={() => setSelectedFile(node)}
          className={`flex items-center gap-1.5 px-2 py-1 rounded-md cursor-pointer text-xs transition-colors truncate ${
            isSelected
              ? 'bg-cyan-500/20 text-cyan-200 border-l-2 border-cyan-400 font-semibold'
              : 'text-neutral-400 hover:bg-neutral-800/40 hover:text-neutral-200'
          }`}
          style={{ paddingLeft: `${depth * 14 + 20}px` }}
        >
          <FileText className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
          <span className="truncate">{node.name}</span>
        </div>
      );
    });
  };

  return (
    <div className="flex flex-col lg:flex-row h-full w-full bg-neutral-950 overflow-hidden">
      {/* File Tree Explorer Sidebar */}
      <div className="w-full lg:w-72 border-r border-neutral-800/80 bg-neutral-900/60 flex flex-col shrink-0">
        {/* Header with download CTA */}
        <div className="p-3.5 border-b border-neutral-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Code className="w-4 h-4 text-cyan-400" />
            <span className="text-xs font-bold text-neutral-200 uppercase tracking-wider">
              ANAYA-AI Tree
            </span>
          </div>
          <button
            onClick={handleDownloadZip}
            disabled={isZipping || isLoading}
            className="flex items-center gap-1.5 px-2.5 py-1 bg-cyan-600 hover:bg-cyan-500 text-white rounded-md text-[11px] font-semibold transition-all shadow-sm cursor-pointer disabled:opacity-50"
            title="Download full project ZIP"
          >
            <Download className="w-3 h-3" />
            <span>{isZipping ? 'Packing...' : 'ZIP'}</span>
          </button>
        </div>

        {/* Tree List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
          {isLoading ? (
            <div className="p-4 text-xs text-neutral-500 text-center animate-pulse">
              Reading codebase hierarchy...
            </div>
          ) : (
            renderTree(fileTree)
          )}
        </div>

        {/* Footer info */}
        <div className="p-3 bg-neutral-950/70 border-t border-neutral-800/70 text-[11px] text-neutral-400 flex items-center justify-between">
          <span>Target: Web + Android</span>
          <span className="text-emerald-400 font-mono">100% Ready</span>
        </div>
      </div>

      {/* Code Viewer Panel */}
      <div className="flex-1 flex flex-col min-w-0 bg-neutral-950">
        {selectedFile ? (
          <>
            {/* File Header Bar */}
            <div className="h-11 bg-neutral-900/90 border-b border-neutral-800/80 px-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2 overflow-hidden">
                <FileText className="w-4 h-4 text-cyan-400 shrink-0" />
                <span className="text-xs font-mono text-neutral-200 truncate">
                  ANAYA-AI/{selectedFile.path}
                </span>
                {selectedFile.size !== undefined && (
                  <span className="text-[10px] text-neutral-500 font-mono shrink-0">
                    ({(selectedFile.size / 1024).toFixed(1)} KB)
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={handleCopyCode}
                  className="flex items-center gap-1 px-2.5 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded-md text-xs font-medium transition-colors cursor-pointer"
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-300">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-neutral-400" />
                      <span>Copy Code</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Code Content */}
            <div className="flex-1 overflow-auto p-4 bg-neutral-950">
              <pre className="font-mono text-xs text-neutral-300 leading-relaxed whitespace-pre font-normal selection:bg-cyan-500/30">
                <code>{selectedFile.content || '// Empty or binary file'}</code>
              </pre>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-neutral-500 p-8">
            <Terminal className="w-12 h-12 mb-3 text-neutral-700" />
            <p className="text-sm">Select a file from the tree to view its source code.</p>
          </div>
        )}
      </div>
    </div>
  );
};
