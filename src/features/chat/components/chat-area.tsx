'use client';

import { guestName, isGuestId } from '../utils/guest';
import { FormEvent, useCallback, useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useChatStore } from '../utils/store';
import { ChatRoomHeader } from './chat-room-header';
import { ChatMessageBubble } from './chat-message-bubble';
import { chatDayLabel, startsNewDay } from '../utils/format';
import { ChatComposer } from './chat-composer';
import { Spinner } from '@/components/ui/spinner';
import type { ChatUploadResult } from '../api/upload';

/** "Nguyễn Văn A", else the e-mail: how the team knows each other. */
function personName(
  user: { firstName?: string | null; lastName?: string | null; email?: string | null } | undefined
): string | null {
  if (!user) return null;
  const full = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();
  return full || user.email || null;
}

export function ChatArea() {
  const messages = useChatStore((s) => s.messages);
  const selectedRoomId = useChatStore((s) => s.selectedRoomId);
  const isLoadingMessages = useChatStore((s) => s.isLoadingMessages);
  const hasMoreMessages = useChatStore((s) => s.hasMoreMessages);
  const draft = useChatStore((s) => s.draft);
  const setDraft = useChatStore((s) => s.setDraft);
  const sendMessage = useChatStore((s) => s.sendMessage);
  const loadMoreMessages = useChatStore((s) => s.loadMoreMessages);
  const myUserId = useChatStore((s) => s.myUserId);
  const roomOwnerId = useChatStore((s) => s.roomOwnerId);
  const react = useChatStore((s) => s.react);
  const userCache = useChatStore((s) => s.userCache);
  const replyTo = useChatStore((s) => s.replyTo);
  const setReplyTo = useChatStore((s) => s.setReplyTo);

  const shouldReduceMotion = useReducedMotion();
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const liveRegionRef = useRef<HTMLDivElement | null>(null);
  const prevMessageCountRef = useRef(0);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (!messagesContainerRef.current) return;
    const container = messagesContainerRef.current;

    // Only auto-scroll if new messages were added at the end (not prepended from pagination)
    if (messages.length > prevMessageCountRef.current) {
      const behavior = shouldReduceMotion ? 'auto' : 'smooth';
      const scrollToBottom = () => {
        container.scrollTo({ top: container.scrollHeight, behavior });
      };
      if (behavior === 'smooth') {
        requestAnimationFrame(scrollToBottom);
      } else {
        scrollToBottom();
      }
    }
    prevMessageCountRef.current = messages.length;
  }, [messages, shouldReduceMotion]);

  // Announce last message for screen readers
  useEffect(() => {
    if (!liveRegionRef.current || messages.length === 0) return;
    const lastMessage = messages[messages.length - 1];
    const senderInfo = userCache[lastMessage.senderId];
    const senderName = senderInfo
      ? (personName(senderInfo) ?? '')
      : isGuestId(lastMessage.senderId)
        ? guestName(lastMessage.chatRoomId)
        : `Người dùng #${lastMessage.senderId}`;
    liveRegionRef.current.textContent = `${senderName}: ${lastMessage.message}`;
  }, [messages, userCache]);

  const handleSubmit = useCallback(
    (e: FormEvent<HTMLFormElement>, attachment?: ChatUploadResult) => {
      e.preventDefault();
      if (!draft.trim() && !attachment) return;
      sendMessage(draft, attachment);
    },
    [draft, sendMessage]
  );

  const senderLabel = useCallback(
    (senderId: number | null) => {
      if (senderId === null) return 'Hệ thống';
      if (senderId === myUserId) return 'Bạn';
      if (isGuestId(senderId)) return guestName(selectedRoomId);
      // A colleague's reply carries their name, not "Người dùng #1"
      // (vande-0612 #036).
      return personName(userCache[senderId]) ?? `Người dùng #${senderId}`;
    },
    [myUserId, userCache, selectedRoomId]
  );

  /**
   * Scroll the quoted original into view and flash it (#073). The original may
   * be older than the loaded page — nothing to scroll to then, so the quote
   * simply does not move the view rather than jumping somewhere wrong.
   */
  const handleJumpToQuoted = useCallback((messageId: number) => {
    const target = document.getElementById(`chat-message-${messageId}`);
    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    target.classList.add('ring-primary/60', 'ring-2', 'rounded-xl');
    window.setTimeout(() => {
      target.classList.remove('ring-primary/60', 'ring-2', 'rounded-xl');
    }, 1600);
  }, []);

  // Infinite scroll — load older messages when scrolling to top
  const handleScroll = useCallback(() => {
    const container = messagesContainerRef.current;
    if (!container || isLoadingMessages || !hasMoreMessages) return;

    if (container.scrollTop < 100) {
      loadMoreMessages();
    }
  }, [isLoadingMessages, hasMoreMessages, loadMoreMessages]);

  if (!selectedRoomId) return null;

  return (
    <>
      <AnimatePresence initial={false} mode='wait'>
        <motion.div
          key={selectedRoomId}
          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
          animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
          transition={{ duration: 0.32, ease: 'easeOut' }}
          className='border-border/40 bg-background/80 flex min-h-0 flex-col gap-3 overflow-hidden rounded-2xl border p-3 backdrop-blur sm:gap-4 sm:p-4 lg:col-start-2 lg:col-end-3 lg:rounded-3xl'
        >
          <ChatRoomHeader />

          <div
            ref={messagesContainerRef}
            onScroll={handleScroll}
            className='[&::-webkit-scrollbar-thumb]:bg-muted relative min-h-0 flex-1 space-y-3 overflow-y-auto pr-2 sm:space-y-4 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full'
            aria-live='off'
            aria-label='Luồng tin nhắn'
          >
            {isLoadingMessages && messages.length === 0 && (
              <div className='flex items-center justify-center py-8'>
                <Spinner className='text-muted-foreground h-6 w-6' />
              </div>
            )}

            {hasMoreMessages && messages.length > 0 && (
              <div className='flex justify-center py-2'>
                <button
                  type='button'
                  onClick={loadMoreMessages}
                  disabled={isLoadingMessages}
                  className='text-muted-foreground hover:text-foreground text-xs transition disabled:opacity-50'
                >
                  {isLoadingMessages ? 'Đang tải...' : 'Tải tin nhắn cũ hơn'}
                </button>
              </div>
            )}

            <AnimatePresence initial={false}>
              {messages.flatMap((msg, i) => [
                // "Hôm nay", "Hôm qua" or the date, centred (vande-1411 #036).
                ...(startsNewDay(msg.createdAt, messages[i - 1]?.createdAt)
                  ? [
                      <div
                        key={`day-${msg.id}`}
                        className='flex justify-center py-1'
                        data-testid='chat-day'
                      >
                        <span className='bg-muted text-muted-foreground rounded-full px-3 py-0.5 text-xs font-medium'>
                          {chatDayLabel(msg.createdAt)}
                        </span>
                      </div>
                    ]
                  : []),
                <ChatMessageBubble
                  key={msg.id}
                  message={msg}
                  isOwn={msg.senderId === myUserId}
                  showStatus={!!msg.senderId && msg.senderId !== roomOwnerId}
                  senderName={senderLabel(msg.senderId)}
                  quoteAuthorName={msg.replyTo ? senderLabel(msg.replyTo.senderId) : undefined}
                  onReply={setReplyTo}
                  onJumpToQuoted={handleJumpToQuoted}
                  onReact={(emoji) => react(msg.id, emoji)}
                  viewerId={myUserId}
                />
              ])}
            </AnimatePresence>
          </div>

          <ChatComposer
            draft={draft}
            onDraftChange={setDraft}
            onSubmit={handleSubmit}
            replyTo={replyTo}
            replyToAuthorName={replyTo ? senderLabel(replyTo.senderId) : undefined}
            onCancelReply={() => setReplyTo(null)}
            mobileTools
          />
        </motion.div>
      </AnimatePresence>
      <div ref={liveRegionRef} className='sr-only' aria-live='polite' aria-atomic='true' />
    </>
  );
}
