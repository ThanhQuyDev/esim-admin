'use client';

import { Icons } from '@/components/icons';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';
import type { ChatMessage } from '../api/types';
import { chatTime } from '../utils/format';
import { ChatQuotePreview } from './chat-quote-preview';
import { ChatLinkifiedText } from './chat-linkified-text';
import { ReactionBar, ReactionPicker } from './chat-reactions';

interface ChatMessageBubbleProps {
  message: ChatMessage;
  isOwn: boolean;
  /**
   * Sent / received / seen, on every staff reply — another admin needs it too,
   * to see whether the customer read a colleague's answer (vande-0612 #036).
   */
  showStatus?: boolean;
  senderName: string;
  /** Display name for the author of a quoted message (#073). */
  quoteAuthorName?: string;
  /** Start a reply quoting this message; omitted where replying is unavailable. */
  onReply?: (message: ChatMessage) => void;
  /** Scroll to the quoted original. */
  onJumpToQuoted?: (messageId: number) => void;
  /** React to this message (vande-1411 #037). */
  onReact?: (emoji: string) => void;
  /** Who is looking, to highlight their own reaction. */
  viewerId?: number | null;
}

const BOT_SENDER_ID = 0;

export function ChatMessageBubble({
  message,
  isOwn,
  showStatus = isOwn,
  senderName,
  quoteAuthorName,
  onReply,
  onJumpToQuoted,
  onReact,
  viewerId = null
}: ChatMessageBubbleProps) {
  const shouldReduceMotion = useReducedMotion();
  // The time alone: the day is in the header above (vande-1411 #036).
  const time = chatTime(message.createdAt);
  const isBot = message.senderId === BOT_SENDER_ID;

  const displayName = isBot ? 'Hệ thống' : senderName;

  return (
    <motion.div
      id={`chat-message-${message.id}`}
      initial={shouldReduceMotion ? false : { opacity: 0, y: 12, scale: 0.98 }}
      animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 0 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      className='group/message flex flex-col gap-1 scroll-mt-4 target:rounded-xl'
      role='group'
      aria-label={`${displayName} lúc ${time}`}
      data-testid={`chat-message-${message.id}`}
    >
      <div
        className={cn(
          'relative max-w-[85%] rounded-xl border px-3 py-2 text-xs leading-relaxed sm:max-w-[82%] sm:rounded-2xl sm:px-4 sm:py-3 sm:text-sm',
          isBot
            ? 'border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40 mx-auto max-w-[90%] text-center'
            : isOwn
              ? // Light, not black: long replies on black were hard on the eyes
                // (vande-1411 #035). The storefront's own-message colour, faint.
                'ml-auto border-[#5353ff]/25 bg-[#eef0ff] text-foreground dark:border-[#5353ff]/40 dark:bg-[#5353ff]/20'
              : 'bg-muted border-transparent'
        )}
      >
        {/* A div: the reaction picker inside is a div, never valid in a <p>. */}
        <div
          className={cn(
            'flex items-center gap-1.5 font-medium sm:text-sm',
            isBot
              ? 'justify-center text-amber-700 dark:text-amber-300'
              : isOwn
                ? 'text-foreground/80'
                : 'text-foreground/80'
          )}
        >
          {isBot && <Icons.info className='inline-block h-3.5 w-3.5' />}
          <span className='truncate'>{displayName}</span>
          {/* Reply lives on the bubble itself, the way every messenger puts it —
              the admin picks the message being answered, not a menu (#073). */}
          {!isBot && onReply && (
            <button
              type='button'
              onClick={() => onReply(message)}
              data-testid={`chat-reply-${message.id}`}
              className={cn(
                // Always there on a phone or any touch screen, which has no hover
                // to reveal it (vande-0612 #035); revealed on hover elsewhere.
                'ml-auto shrink-0 rounded-full p-1 transition focus-visible:ring-2 focus-visible:outline-none sm:opacity-0 sm:group-focus-within/message:opacity-100 sm:group-hover/message:opacity-100 sm:focus-visible:opacity-100 [@media(hover:none)]:opacity-100',
                isOwn
                  ? 'text-muted-foreground hover:bg-background/70 hover:text-foreground focus-visible:ring-primary/40'
                  : 'text-muted-foreground hover:bg-background/70 hover:text-foreground focus-visible:ring-primary/40'
              )}
              aria-label={`Trả lời tin nhắn của ${displayName}`}
              title='Trả lời tin nhắn này'
            >
              <Icons.reply className='h-3.5 w-3.5' />
            </button>
          )}
          {/* Thả cảm xúc (vande-1411 #037). */}
          {!isBot && onReact && (
            <ReactionPicker onReact={onReact} testId={`chat-react-${message.id}`} />
          )}
        </div>

        {message.replyTo && (
          <ChatQuotePreview
            className='mt-1.5'
            data-testid={`chat-quote-${message.id}`}
            authorName={quoteAuthorName ?? 'Tin nhắn được trả lời'}
            quote={message.replyTo}
            tone={isOwn ? 'own' : 'default'}
            onJump={
              onJumpToQuoted && message.replyTo
                ? () => onJumpToQuoted(message.replyTo!.id)
                : undefined
            }
          />
        )}
        {message.fileUrl && message.fileType?.startsWith('image/') && (
          // Opens in place (v3 #006): a link to the Cloudinary file left the
          // admin, and on a phone the only way back was closing that tab.
          <Dialog>
            <DialogTrigger asChild>
              <button
                type='button'
                className='mt-2 block cursor-zoom-in overflow-hidden rounded-lg'
                aria-label={`Xem hình ảnh ${message.fileName ?? ''}`}
                data-testid={`chat-image-${message.id}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={message.fileUrl}
                  alt={message.fileName ?? 'Hình ảnh đính kèm'}
                  className='max-h-64 w-auto max-w-full object-cover'
                  loading='lazy'
                />
              </button>
            </DialogTrigger>
            {/* The close "x" was black on this black backdrop, so it could not
                be seen (doitac-1410 #076): a white round button instead. */}
            <DialogContent
              className='max-w-[95vw] border-none bg-black/90 p-2 sm:max-w-3xl [&>button]:top-3 [&>button]:right-3 [&>button]:z-10 [&>button]:rounded-full [&>button]:bg-white/20 [&>button]:p-2 [&>button]:text-white [&>button]:opacity-100 [&>button]:hover:bg-white/35 [&>button_svg]:size-5'
              data-testid='chat-image-viewer'
            >
              <DialogTitle className='sr-only'>
                {message.fileName ?? 'Hình ảnh đính kèm'}
              </DialogTitle>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={message.fileUrl}
                alt={message.fileName ?? 'Hình ảnh đính kèm'}
                className='mx-auto max-h-[85dvh] w-auto max-w-full object-contain'
              />
            </DialogContent>
          </Dialog>
        )}
        {message.fileUrl && message.fileType?.startsWith('video/') && (
          <video
            src={message.fileUrl}
            controls
            preload='metadata'
            className='mt-2 max-h-64 w-full rounded-lg'
            aria-label={message.fileName ?? 'Video đính kèm'}
          />
        )}
        {message.fileUrl &&
          !message.fileType?.startsWith('image/') &&
          !message.fileType?.startsWith('video/') && (
            <a
              href={message.fileUrl}
              target='_blank'
              rel='noopener noreferrer'
              className={cn(
                'mt-2 flex items-center gap-2 rounded-lg border px-2 py-1.5 text-xs underline-offset-2 hover:underline',
                isBot
                  ? 'border-amber-300 text-amber-800 dark:border-amber-700 dark:text-amber-200'
                  : isOwn
                    ? 'border-[#5353ff]/30 text-foreground'
                    : 'border-border/60 text-foreground'
              )}
            >
              <Icons.page className='h-4 w-4 shrink-0' />
              <span className='truncate'>{message.fileName ?? 'Tệp đính kèm'}</span>
            </a>
          )}
        {message.message && (
          <p
            className={cn(
              // Keep the line breaks typed with Shift+Enter (#005, test round 4):
              // they were stored, but HTML collapsed them into one line.
              'mt-1 text-[0.875rem] break-words whitespace-pre-wrap sm:text-[0.95rem]',
              isBot
                ? 'text-amber-900 dark:text-amber-100'
                : isOwn
                  ? 'text-foreground/90'
                  : 'text-foreground/90'
            )}
          >
            {/* URLs clickable, e.g. a destination link sent from the chat (#050). */}
            <ChatLinkifiedText text={message.message} />
          </p>
        )}
        <div className='mt-2 flex items-center justify-end gap-1.5 text-[0.65rem] sm:mt-3 sm:gap-2 sm:text-[0.7rem]'>
          <span
            className={cn('text-muted-foreground', isBot && 'text-amber-600 dark:text-amber-400')}
          >
            {time}
          </span>
          {/* Said in words, as Zalo does, for the admin only (vande-1411 #035):
              a bare tick did not tell sent from received from seen. */}
          {showStatus && <MessageStatus message={message} />}
        </div>
        {/* Reactions, one per person (vande-1411 #037). */}
        <ReactionBar reactions={message.reactions} viewerId={viewerId} onReact={onReact} />
      </div>
    </motion.div>
  );
}

/** "Đã gửi" → "Đã nhận" → "Đã xem" under the admin's own message (vande-1411 #035). */
function MessageStatus({ message }: { message: ChatMessage }) {
  const status = message.isRead ? 'read' : message.deliveredAt ? 'delivered' : 'sent';
  const label = status === 'read' ? 'Đã xem' : status === 'delivered' ? 'Đã nhận' : 'Đã gửi';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 font-medium',
        status === 'read' ? 'text-[#5353ff]' : 'text-muted-foreground'
      )}
      data-testid={`chat-status-${message.id}`}
      data-status={status}
    >
      {status === 'sent' ? (
        <Icons.check className='h-3 w-3 sm:h-3.5 sm:w-3.5' aria-hidden='true' />
      ) : (
        <Icons.checks className='h-3 w-3 sm:h-3.5 sm:w-3.5' aria-hidden='true' />
      )}
      {label}
    </span>
  );
}
