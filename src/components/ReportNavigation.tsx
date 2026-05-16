'use client';

import { useState, useEffect, useCallback } from 'react';
import { cn } from '@/lib/utils';

interface TocItem {
  id: string;
  text: string;
  level: number;
}

interface ReportNavigationProps {
  content: string;
  className?: string;
}

export function ReportNavigation({ content, className }: ReportNavigationProps) {
  const [tocItems, setTocItems] = useState<TocItem[]>([]);
  const [activeId, setActiveId] = useState<string>('');

  // 解析Markdown标题生成目录
  useEffect(() => {
    const headings: TocItem[] = [];
    const regex = /^(#{1,3})\s+(.+)$/gm;
    let match;

    while ((match = regex.exec(content)) !== null) {
      const level = match[1].length;
      const text = match[2].trim();
      const id = text
        .toLowerCase()
        .replace(/[^\w\u4e00-\u9fa5]+/g, '-')
        .replace(/^-+|-+$/g, '');
      
      headings.push({ id, text, level });
    }

    setTocItems(headings);
  }, [content]);

  // 监听滚动更新活动标题
  useEffect(() => {
    const handleScroll = () => {
      const headingElements = document.querySelectorAll('.prose h1, .prose h2, .prose h3');
      let currentId = '';

      headingElements.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top <= 100) {
          currentId = el.id || el.textContent?.toLowerCase().replace(/[^\w\u4e00-\u9fa5]+/g, '-').replace(/^-+|-+$/g, '') || '';
        }
      });

      setActiveId(currentId);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToHeading = useCallback((id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveId(id);
    }
  }, []);

  if (tocItems.length === 0) {
    return null;
  }

  return (
    <nav className={cn('sticky top-4 max-h-[calc(100vh-2rem)] overflow-y-auto', className)}>
      <div className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-3">
        目录导航
      </div>
      <ul className="space-y-1 text-sm">
        {tocItems.map((item) => (
          <li key={item.id}>
            <button
              onClick={() => scrollToHeading(item.id)}
              className={cn(
                'w-full text-left py-1 px-2 rounded transition-colors hover:bg-slate-100 dark:hover:bg-slate-800',
                item.level === 1 && 'font-medium',
                item.level === 2 && 'pl-4',
                item.level === 3 && 'pl-6 text-xs',
                activeId === item.id
                  ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20'
                  : 'text-slate-600 dark:text-slate-400'
              )}
            >
              <span className="line-clamp-1">{item.text}</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
