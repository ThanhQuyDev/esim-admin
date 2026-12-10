'use client';

import { guestName, isGuestId } from '../utils/guest';
import { Icons } from '@/components/icons';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { useChatStore } from '../utils/store';

/**
 * Silence one customer (vande-0612 #036): their messages stop ringing on this
 * computer, everyone else's still ring.
 */
function SoundToggleButton({ roomId }: { roomId: number | null }) {
  const muted = useChatStore((s) => roomId !== null && s.mutedRooms.includes(roomId));
  const toggleRoomMute = useChatStore((s) => s.toggleRoomMute);
  const label = muted ? 'Bật chuông cho khách này' : 'Tắt chuông cho khách này';

  return (
    <Button
      type='button'
      variant='ghost'
      size='icon'
      disabled={roomId === null}
      onClick={() => roomId !== null && toggleRoomMute(roomId)}
      className={`border-border/40 bg-background/60 hover:bg-muted/60 focus-visible:ring-primary/40 focus-visible:ring-offset-background size-8 rounded-full border transition focus-visible:ring-2 focus-visible:ring-offset-2 sm:size-10 ${
        muted ? 'text-muted-foreground' : 'text-primary'
      }`}
      aria-label={label}
      aria-pressed={muted}
      title={label}
      data-testid='chat-room-mute'
    >
      {muted ? (
        <Icons.notificationOff className='h-3.5 w-3.5 sm:h-4 sm:w-4' />
      ) : (
        <Icons.notification className='h-3.5 w-3.5 sm:h-4 sm:w-4' />
      )}
    </Button>
  );
}

/** Desktop notifications are the signal that survives a muted laptop (#070). */
function DesktopNotifyToggleButton() {
  const enabled = useChatStore((s) => s.desktopNotifyEnabled);
  const toggle = useChatStore((s) => s.toggleDesktopNotify);
  const label = enabled ? 'Tắt thông báo trên trình duyệt' : 'Bật thông báo trên trình duyệt';

  return (
    <Button
      type='button'
      variant='ghost'
      size='icon'
      onClick={toggle}
      className={`border-border/40 bg-background/60 hover:bg-muted/60 focus-visible:ring-primary/40 focus-visible:ring-offset-background size-8 rounded-full border transition focus-visible:ring-2 focus-visible:ring-offset-2 sm:size-10 ${
        enabled ? 'text-primary' : 'text-muted-foreground'
      }`}
      aria-label={label}
      title={label}
    >
      <Icons.laptop className='h-3.5 w-3.5 sm:h-4 sm:w-4' />
    </Button>
  );
}

export function ChatRoomHeader() {
  const selectedRoomId = useChatStore((s) => s.selectedRoomId);
  const rooms = useChatStore((s) => s.rooms);
  const connectionStatus = useChatStore((s) => s.connectionStatus);
  const userCache = useChatStore((s) => s.userCache);
  const clearSelection = useChatStore((s) => s.clearSelection);

  const activeRoom = rooms.find((r) => r.id === selectedRoomId);
  const user = activeRoom ? userCache[activeRoom.userId] : undefined;
  const guest = activeRoom ? isGuestId(activeRoom.userId) : false;
  const displayName =
    user?.email ??
    (guest
      ? guestName(activeRoom?.id)
      : activeRoom
        ? `Người dùng #${activeRoom.userId}`
        : `Phòng #${selectedRoomId}`);
  const subtitle = user
    ? `${user.firstName} ${user.lastName}`.trim() || `Phòng #${activeRoom?.id}`
    : activeRoom
      ? `Phòng #${activeRoom.id}`
      : 'Trò chuyện';
  const initials = user
    ? user.email.charAt(0).toUpperCase()
    : guest
      ? 'K'
      : activeRoom
        ? `U${activeRoom.userId}`
        : '?';

  return (
    <header className='flex flex-wrap items-center justify-between gap-3 sm:gap-4'>
      <div className='flex items-center gap-2 sm:gap-3'>
        <Button
          type='button'
          variant='ghost'
          size='icon'
          onClick={clearSelection}
          className='border-border/40 bg-background/60 text-muted-foreground hover:bg-muted/60 focus-visible:ring-primary/40 focus-visible:ring-offset-background size-8 shrink-0 rounded-full border transition focus-visible:ring-2 focus-visible:ring-offset-2 lg:hidden'
          aria-label='Quay lại danh sách trò chuyện'
        >
          <Icons.chevronLeft className='h-4 w-4' />
        </Button>
        <div className='relative'>
          <Avatar className='border-border/40 bg-card/80 text-foreground h-10 w-10 rounded-2xl border sm:h-12 sm:w-12 sm:rounded-3xl'>
            <AvatarFallback className='bg-primary/20 text-primary rounded-2xl text-sm font-semibold sm:rounded-3xl sm:text-base'>
              {initials}
            </AvatarFallback>
          </Avatar>
          <span
            className={`border-background absolute right-0 bottom-0 inline-flex h-3 w-3 rounded-full border-2 sm:h-3.5 sm:w-3.5 ${
              connectionStatus === 'connected' ? 'bg-green-500' : 'bg-red-500'
            }`}
            aria-label={connectionStatus === 'connected' ? 'Đang trực tuyến' : 'Đang ngoại tuyến'}
          />
        </div>
        <div>
          <p className='text-foreground text-sm font-semibold sm:text-base'>{displayName}</p>
        </div>
      </div>

      <div className='flex items-center gap-1.5 sm:gap-2'>
        <SoundToggleButton roomId={selectedRoomId} />
        <DesktopNotifyToggleButton />
        <Button
          type='button'
          variant='ghost'
          size='icon'
          className='border-border/40 bg-background/60 text-muted-foreground hover:bg-muted/60 focus-visible:ring-primary/40 focus-visible:ring-offset-background size-8 rounded-full border transition focus-visible:ring-2 focus-visible:ring-offset-2 sm:size-10'
          aria-label='Bắt đầu cuộc gọi thoại'
        >
          <Icons.phone className='h-3.5 w-3.5 sm:h-4 sm:w-4' />
        </Button>
        <Button
          type='button'
          variant='ghost'
          size='icon'
          className='border-border/40 bg-background/60 text-muted-foreground hover:bg-muted/60 focus-visible:ring-primary/40 focus-visible:ring-offset-background size-8 rounded-full border transition focus-visible:ring-2 focus-visible:ring-offset-2 sm:size-10'
          aria-label='Bắt đầu cuộc gọi video'
        >
          <Icons.video className='h-3.5 w-3.5 sm:h-4 sm:w-4' />
        </Button>
        <Button
          type='button'
          variant='ghost'
          size='icon'
          className='border-border/40 bg-background/60 text-muted-foreground hover:bg-muted/60 focus-visible:ring-primary/40 focus-visible:ring-offset-background size-8 rounded-full border transition focus-visible:ring-2 focus-visible:ring-offset-2 sm:size-10'
          aria-label='Mở menu cuộc trò chuyện'
        >
          <Icons.ellipsis className='h-3.5 w-3.5 sm:h-4 sm:w-4' />
        </Button>
      </div>
    </header>
  );
}
