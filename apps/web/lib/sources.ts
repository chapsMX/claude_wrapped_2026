import type { Source } from '@cwrapped/core';

/** Everything that changes between the claude.ai and the Claude Code Wrapped. */
export type SourceInfo = {
  id: Source;
  path: `/${Source}`;
  label: string;
  /** Name in the packaging title: "<name> Wrapped 2026". */
  title: string;
  /** Top line of the packaging front. */
  packLine: string;
  /** What one "chat" is called on the packaging. */
  chats: string;
  longest: string;
  first: string;
};

export const SOURCES: Record<Source, SourceInfo> = {
  'claude-ai': {
    id: 'claude-ai',
    path: '/claude-ai',
    label: 'claude.ai',
    title: 'Claude.ai',
    packLine: 'CLAUDE.AI YEARLY USAGE // 01',
    chats: 'chats',
    longest: 'chat_más_largo',
    first: 'primer_chat',
  },
  'claude-code': {
    id: 'claude-code',
    path: '/claude-code',
    label: 'Claude Code',
    title: 'Claude Code',
    packLine: 'CLAUDE CODE YEARLY USAGE // 01',
    chats: 'sesiones',
    longest: 'sesión_más_larga',
    first: 'primera_sesión',
  },
};

export const SOURCE_ORDER: Source[] = ['claude-ai', 'claude-code'];
