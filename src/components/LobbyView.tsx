import React, { useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Crosshair,
  DoorOpen,
  FlipHorizontal2,
  Link2,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  Shirt,
  Swords,
  Users,
  Wifi,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import { Lang } from '../courtRules';
import {
  EquippedLoadout,
  OnlinePlayerPresence,
  PlayerProfile,
  getCatalogItem,
  getEquipmentPerks,
  getRankTier,
  getRankTierLabel,
} from '../shared/catalog';
import { BotDifficulty } from '../shared/gamePhysics';
import { CharacterPreviewCanvas } from './CharacterPreviewCanvas';
import { ItemPreviewGraphic } from './ItemPreviewGraphic';

export type WsConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'offline';

export interface OpenRoomSummary {
  id: string;
  code: string;
  isPrivate: boolean;
  status: string;
  hostName: string;
  hostRating: number;
  hostEquipped: EquippedLoadout;
  playerCount: number;
  source?: 'ws' | 'firestore';
}

export interface RoomSlotView {
  connId: string;
  playerId: string;
  displayName: string;
  rating: number;
  equipped: EquippedLoadout;
  ready: boolean;
}

export interface ActiveRoomState {
  id: string;
  code: string;
  isPrivate: boolean;
  status: 'waiting' | 'playing' | 'finished';
  p1: RoomSlotView;
  p2: RoomSlotView | null;
}

interface LobbyViewProps {
  lang: Lang;
  profile: PlayerProfile;
  wsConnected: boolean;
  wsStatus?: WsConnectionStatus;
  wsLatencyMs?: number | null;
  onlineCount: number;
  onlinePlayers?: OnlinePlayerPresence[];
  queueSearching: boolean;
  openRooms: OpenRoomSummary[];
  currentRoom: ActiveRoomState | null;
  roomError: string;
  noticeMsg?: string;
  myConnId: string | null;
  onJoinQueue: () => void;
  onLeaveQueue: () => void;
  onCreateRoom: (isPrivate: boolean) => void;
  onJoinRoomByCode: (code: string) => void;
  onJoinRoomById: (roomId: string, code?: string) => void;
  onChallengePlayer?: (player: OnlinePlayerPresence) => void;
  onReconnectWs?: () => void;
  onRefreshLobby?: () => void;
  onLeaveRoom: () => void;
  onToggleReady: () => void;
  onStartSolo: (difficulty: BotDifficulty) => void;
  onOpenLocker: () => void;
}

const STATUS_BADGE: Record<OnlinePlayerPresence['status'], { bn: string; en: string; cls: string }> = {
  lobby: {
    bn: 'লবিতে',
    en: 'Lobby',
    cls: 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300',
  },
  queue: {
    bn: 'কিউতে',
    en: 'In Queue',
    cls: 'bg-sky-500/15 border-sky-400/35 text-sky-300',
  },
  in_room: {
    bn: 'রুমে',
    en: 'In Room',
    cls: 'bg-amber-500/15 border-amber-400/35 text-amber-300',
  },
  in_match: {
    bn: 'ম্যাচে',
    en: 'In Match',
    cls: 'bg-rose-500/15 border-rose-400/35 text-rose-300',
  },
};

export const LobbyView: React.FC<LobbyViewProps> = ({
  lang,
  profile,
  wsConnected,
  wsStatus,
  wsLatencyMs,
  onlineCount,
  onlinePlayers = [],
  queueSearching,
  openRooms,
  currentRoom,
  roomError,
  noticeMsg,
  myConnId,
  onJoinQueue,
  onLeaveQueue,
  onCreateRoom,
  onJoinRoomByCode,
  onJoinRoomById,
  onChallengePlayer,
  onReconnectWs,
  onRefreshLobby,
  onLeaveRoom,
  onToggleReady,
  onStartSolo,
  onOpenLocker,
}) => {
  const [rightTab, setRightTab] = useState<'rooms' | 'players' | 'loadout'>('rooms');
  const [joinCode, setJoinCode] = useState('');
  const [botDiff, setBotDiff] = useState<BotDifficulty>('medium');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [pose, setPose] = useState<'idle' | 'smash' | 'jump'>('smash');
  const [facing, setFacing] = useState<1 | -1>(1);

  const effectiveStatus: WsConnectionStatus =
    wsStatus ?? (wsConnected ? 'connected' : 'offline');

  const otherOnlinePlayers = onlinePlayers.filter(
    (p) => p.playerId !== profile.playerId && p.connId !== myConnId
  );

  const tier = getRankTier(profile.rating);
  const perks = getEquipmentPerks(profile.equipped);
  const equippedRacket = getCatalogItem(profile.equipped.racketId);
  const equippedJersey = getCatalogItem(profile.equipped.jerseyId);
  const equippedShoes = getCatalogItem(profile.equipped.shoesId);
  const equippedTrail = getCatalogItem(profile.equipped.trailId);

  const copy =
    lang === 'bn'
      ? {
          onlineLabel: 'অনলাইন',
          startSolo: 'সলো ম্যাচ শুরু',
          findMatch: 'র‍্যাঙ্কড 1v1 খুঁজুন',
          searching: 'প্রতিপক্ষ খোঁজা হচ্ছে...',
          cancelSearch: 'কিউ বাতিল করুন',
          createPublic: 'পাবলিক রুম',
          createPrivate: 'প্রাইভেট রুম',
          joinPlaceholder: 'রুম কোড',
          joinBtn: 'যোগ দিন',
          openRoomsTitle: 'সক্রিয় রুম',
          noRooms: 'কোনো পাবলিক রুম অপেক্ষায় নেই — নতুন রুম খুলুন!',
          noPlayers: 'এখনো অন্য কোনো খেলোয়াড় অনলাইনে নেই',
          editHero: 'কাস্টমাইজ করুন',
          roomWait: 'স্কোয়াড ম্যাচ রুম',
          readyBtn: 'রেডি হন',
          readyDone: 'রেডি সম্পন্ন',
          leaveRoom: 'রুম ছাড়ুন',
          waitOpp: 'প্রতিপক্ষ যোগ দেওয়ার জন্য অপেক্ষা করা হচ্ছে... কোড শেয়ার করুন বা নিচ থেকে চ্যালেঞ্জ পাঠান।',
          loadoutTitle: 'সক্রিয় লোডআউট',
          arenaServer: 'এরিনা সার্ভার',
          tabRooms: 'রুম',
          tabPlayers: 'খেলোয়াড়',
          tabLoadout: 'লোডআউট',
          challengeBtn: 'চ্যালেঞ্জ',
          retryBtn: 'রিট্রাই',
          copyCode: 'কোড কপি',
          copyLink: 'লিংক কপি',
          inviteOnline: 'অনলাইন খেলোয়াড়কে ডাকুন',
        }
      : {
          onlineLabel: 'Online',
          startSolo: 'START SOLO MATCH',
          findMatch: 'FIND RANKED 1V1',
          searching: 'MATCHMAKING...',
          cancelSearch: 'CANCEL QUEUE',
          createPublic: 'Public Room',
          createPrivate: 'Private Room',
          joinPlaceholder: 'ROOM CODE',
          joinBtn: 'JOIN',
          openRoomsTitle: 'OPEN ROOMS',
          noRooms: 'No open rooms yet — create a public or private room!',
          noPlayers: 'No other players online right now. Open another tab or share your room link!',
          editHero: 'Customize Fighter',
          roomWait: 'VERSUS MATCH ROOM',
          readyBtn: 'READY UP',
          readyDone: 'READY',
          leaveRoom: 'Leave Room',
          waitOpp: 'Waiting for opponent — share this code or challenge an online player below.',
          loadoutTitle: 'COMBAT LOADOUT',
          arenaServer: 'ARENA SERVER',
          tabRooms: 'Rooms',
          tabPlayers: 'Players',
          tabLoadout: 'Loadout',
          challengeBtn: 'Challenge',
          retryBtn: 'Retry',
          copyCode: 'Copy Code',
          copyLink: 'Copy Link',
          inviteOnline: 'Challenge Online Players',
        };

  const handleCopyCode = () => {
    if (!currentRoom) return;
    void navigator.clipboard?.writeText(currentRoom.code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleCopyLink = () => {
    if (!currentRoom) return;
    const base = window.location.href.split('#')[0];
    const url = `${base}#/game/lobby?room=${encodeURIComponent(currentRoom.code)}`;
    void navigator.clipboard?.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  if (currentRoom) {
    const amP1 = currentRoom.p1.connId === myConnId || currentRoom.p1.playerId === profile.playerId;
    const mySlot = amP1 ? currentRoom.p1 : currentRoom.p2;
    return (
      <div className="h-full flex flex-col justify-between gap-3 bg-[#0a1324]/88 border border-white/10 rounded-xl p-3 @4xl:p-5 backdrop-blur-md overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5 shrink-0">
          <div className="flex flex-wrap items-center gap-2 @4xl:gap-3">
            <span className="px-2.5 py-1 rounded bg-emerald-500/15 border border-emerald-400/35 text-[10px] @4xl:text-[11px] font-bold tracking-wider uppercase text-emerald-300">
              {copy.roomWait} · {currentRoom.isPrivate ? 'PRIVATE' : 'PUBLIC'}
            </span>
            <div className="flex items-center gap-1.5">
              <span
                data-testid="active-room-code"
                className="text-lg @4xl:text-xl font-extrabold font-mono-num tracking-widest text-white"
              >
                {currentRoom.code}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-200 inline-flex items-center gap-1 cursor-pointer"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCode ? 'Copied' : copy.copyCode}</span>
              </button>
              <button
                type="button"
                onClick={handleCopyLink}
                className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-sky-300 inline-flex items-center gap-1 cursor-pointer"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Link2 className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Copied' : copy.copyLink}</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onLeaveRoom}
            className="px-3 py-1.5 rounded bg-slate-800 hover:bg-rose-600/80 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
            <span>{copy.leaveRoom}</span>
          </button>
        </div>

        <div className="flex-1 min-h-0 grid grid-cols-1 @xl:grid-cols-2 gap-3 @4xl:gap-5 items-stretch overflow-y-auto @xl:overflow-hidden">
          <div className="bg-[#070d19]/70 border border-white/10 rounded-xl p-3 flex flex-col items-center justify-center text-center min-h-0">
            <div className="text-[11px] font-bold text-emerald-400 tracking-wider uppercase font-mono-num">
              P1 · ELO {currentRoom.p1.rating}
            </div>
            <div className="text-base @4xl:text-lg font-extrabold text-white mt-0.5 truncate max-w-full">
              {currentRoom.p1.displayName}
            </div>
            <div className="flex-1 min-h-0 flex items-center justify-center">
              <CharacterPreviewCanvas equipped={currentRoom.p1.equipped} width={200} height={180} facing={1} />
            </div>
            <div
              className={`mt-1 inline-block text-xs font-bold px-3 py-0.5 rounded ${
                currentRoom.p1.ready
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {currentRoom.p1.ready ? 'READY' : 'WAITING'}
            </div>
          </div>

          <div className="bg-[#070d19]/70 border border-white/10 rounded-xl p-3 flex flex-col items-center justify-center text-center min-h-0 overflow-y-auto">
            {currentRoom.p2 ? (
              <>
                <div className="text-[11px] font-bold text-amber-400 tracking-wider uppercase font-mono-num">
                  P2 · ELO {currentRoom.p2.rating}
                </div>
                <div className="text-base @4xl:text-lg font-extrabold text-white mt-0.5 truncate max-w-full">
                  {currentRoom.p2.displayName}
                </div>
                <div className="flex-1 min-h-0 flex items-center justify-center">
                  <CharacterPreviewCanvas equipped={currentRoom.p2.equipped} width={200} height={180} facing={-1} />
                </div>
                <div
                  className={`mt-1 inline-block text-xs font-bold px-3 py-0.5 rounded ${
                    currentRoom.p2.ready
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {currentRoom.p2.ready ? 'READY' : 'WAITING'}
                </div>
              </>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 gap-2.5 px-2">
                <Users className="w-8 h-8 text-slate-500" />
                <p className="text-xs max-w-xs">{copy.waitOpp}</p>
                {onChallengePlayer && otherOnlinePlayers.length > 0 ? (
                  <div className="w-full max-w-xs mt-1 space-y-1.5 text-left">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      {copy.inviteOnline} ({otherOnlinePlayers.length})
                    </div>
                    <div className="max-h-28 overflow-y-auto space-y-1 pr-1">
                      {otherOnlinePlayers.map((pl) => (
                        <div
                          key={`${pl.playerId}-${pl.connId ?? 'fs'}`}
                          className="bg-slate-900/90 border border-white/10 rounded px-2.5 py-1 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">{pl.displayName}</div>
                            <div className="text-[10px] text-slate-400 font-mono-num">ELO {pl.rating}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onChallengePlayer(pl)}
                            className="px-2 py-1 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-black inline-flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            <Send className="w-3 h-3" />
                            <span>{copy.challengeBtn}</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-center gap-3 shrink-0">
          <button
            type="button"
            disabled={!currentRoom.p2}
            data-testid="room-ready-btn"
            onClick={onToggleReady}
            className={`px-8 py-2.5 rounded font-display font-black tracking-wider text-xs @4xl:text-sm cursor-pointer transition-all disabled:opacity-40 ${
              mySlot?.ready
                ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                : 'bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 hover:brightness-110'
            }`}
          >
            {mySlot?.ready ? copy.readyDone : copy.readyBtn}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full min-h-0 grid grid-cols-1 @xl:grid-cols-12 gap-2 @4xl:gap-4 items-stretch overflow-y-auto @xl:overflow-hidden">
      {/* LEFT LAUNCH DECK: Server Status, Solo vs AI, Ranked Queue */}
      <aside className="@xl:col-span-4 @4xl:col-span-3 flex flex-col justify-between gap-2 @4xl:gap-3 bg-[#0a1324]/82 border border-white/10 rounded-xl p-2.5 @4xl:p-4 backdrop-blur-md min-h-0">
        <div className="space-y-2.5 min-h-0 flex-1 flex flex-col">
          {/* Live Connection Status */}
          <div className="flex items-center justify-between gap-1.5 text-[10px] @4xl:text-[11px] font-bold tracking-wider uppercase border-b border-white/8 pb-1.5 shrink-0">
            <span
              data-testid="ws-connection-status"
              className={`inline-flex items-center gap-1.5 min-w-0 truncate ${
                effectiveStatus === 'connected'
                  ? 'text-emerald-400'
                  : effectiveStatus === 'reconnecting' || effectiveStatus === 'connecting'
                    ? 'text-amber-300'
                    : 'text-rose-400'
              }`}
            >
              {effectiveStatus === 'connected' ? (
                <Wifi className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="truncate">
                {effectiveStatus === 'connected'
                  ? wsLatencyMs != null
                    ? `LIVE · ${wsLatencyMs}ms`
                    : 'LIVE'
                  : effectiveStatus === 'reconnecting'
                    ? 'RECONNECTING'
                    : effectiveStatus === 'connecting'
                      ? 'CONNECTING'
                      : 'OFFLINE'}
              </span>
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              {effectiveStatus !== 'connected' && onReconnectWs ? (
                <button
                  type="button"
                  onClick={onReconnectWs}
                  className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[9px] font-extrabold text-amber-300 cursor-pointer"
                >
                  {copy.retryBtn}
                </button>
              ) : null}
              <span className="font-mono-num text-white whitespace-nowrap">{Math.max(1, onlineCount)} ON</span>
            </div>
          </div>

          {/* Solo AI Config */}
          <div className="bg-[#070d19]/75 border border-white/8 rounded-lg p-2.5 space-y-2 shrink-0">
            <div className="flex items-center justify-between text-[10px] @4xl:text-[11px] font-bold text-slate-300 uppercase tracking-wide">
              <span className="inline-flex items-center gap-1.5">
                <Bot className="w-3.5 h-3.5 text-amber-400" />
                <span>{lang === 'bn' ? 'সলো vs বট' : 'Solo vs AI'}</span>
              </span>
              <span className="text-[9px] text-slate-500 font-mono-num">15 PTS</span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(['easy', 'medium', 'hard'] as BotDifficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setBotDiff(d)}
                  className={`py-1 px-1 rounded text-[10px] font-extrabold uppercase cursor-pointer transition-colors ${
                    botDiff === d
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800/80 text-slate-300 hover:text-white'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {/* Quick PvP Summary Card */}
          <div className="bg-[#070d19]/75 border border-emerald-500/20 rounded-lg p-2.5 space-y-1.5 shrink-0">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wide text-emerald-300">
              <span className="inline-flex items-center gap-1.5">
                <Swords className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'অনলাইন PvP' : 'Online PvP'}</span>
              </span>
              <span className="font-mono-num text-white">{openRooms.length} rooms</span>
            </div>
            <p className="text-[10px] text-slate-400 leading-snug">
              {lang === 'bn'
                ? 'ডানদিকের রুম ও খেলোয়াড় ট্যাব থেকে রুম খুলুন বা চ্যালেঞ্জ পাঠান।'
                : 'Open a public/private room or challenge rivals directly from the right panel.'}
            </p>
          </div>

          {roomError ? (
            <div
              data-testid="room-error-banner"
              className="text-[11px] font-semibold text-rose-200 bg-rose-500/15 border border-rose-500/35 rounded px-2.5 py-1.5 shrink-0"
            >
              {roomError}
            </div>
          ) : null}
          {noticeMsg ? (
            <div className="text-[11px] font-semibold text-emerald-200 bg-emerald-500/15 border border-emerald-400/35 rounded px-2.5 py-1.5 shrink-0">
              {noticeMsg}
            </div>
          ) : null}
        </div>

        {/* Giant Tactical Launch Buttons */}
        <div className="space-y-1.5 pt-2 border-t border-white/10 shrink-0">
          <button
            type="button"
            data-testid="start-solo-btn"
            onClick={() => onStartSolo(botDiff)}
            className="btn-tactile btn-sweep w-full py-2.5 @4xl:py-3 px-4 rounded-lg bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 text-slate-950 font-display font-black tracking-widest text-xs @4xl:text-sm uppercase flex items-center justify-center gap-2 cursor-pointer shadow-[0_10px_28px_-10px_rgba(245,158,11,0.55)] whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-slate-950 shrink-0" />
            <span>{copy.startSolo}</span>
          </button>

          {queueSearching ? (
            <button
              type="button"
              onClick={onLeaveQueue}
              className="w-full py-2 @4xl:py-2.5 px-3 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-display font-black tracking-wider text-xs uppercase flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5 animate-spin shrink-0" />
              <span>{copy.cancelSearch}</span>
            </button>
          ) : (
            <button
              type="button"
              data-testid="quick-match-btn"
              onClick={onJoinQueue}
              className="btn-tactile w-full py-2 @4xl:py-2.5 px-3 rounded-lg bg-gradient-to-r from-emerald-500 to-emerald-400 hover:brightness-105 text-slate-950 font-display font-black tracking-wider text-xs uppercase flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Swords className="w-3.5 h-3.5 shrink-0" />
              <span>{copy.findMatch}</span>
            </button>
          )}
        </div>
      </aside>

      {/* CENTER HERO PODIUM STAGE */}
      <section className="@xl:col-span-4 @4xl:col-span-5 relative flex flex-col items-center justify-between py-1 min-h-0">
        <div className="w-full flex flex-wrap items-center justify-between gap-1.5 px-1 shrink-0">
          <div className="bg-[#0a1324]/85 border border-white/10 rounded-lg px-2.5 @4xl:px-3.5 py-1 @4xl:py-1.5 backdrop-blur-md">
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] @4xl:text-[10px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                {getRankTierLabel(tier, lang)}
              </span>
              <span className="text-[11px] font-mono-num font-bold text-amber-300">
                ELO {profile.rating}
              </span>
            </div>
            <div className="mt-0.5 text-sm @4xl:text-lg font-display font-black tracking-tight text-white">
              {profile.displayName}
            </div>
            <div className="text-[9px] @4xl:text-[10px] text-slate-400 font-mono-num">
              LV.{profile.level} · {profile.wins}W / {profile.losses}L · {profile.smashes} SMASHES
            </div>
          </div>

          <div className="flex items-center gap-1 bg-[#0a1324]/85 border border-white/10 rounded-lg p-1 backdrop-blur-md">
            {(['idle', 'smash', 'jump'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPose(p)}
                className={`px-1.5 @4xl:px-2 py-0.5 @4xl:py-1 rounded text-[9px] @4xl:text-[10px] font-extrabold uppercase cursor-pointer ${
                  pose === p ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {p}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setFacing((f) => (f === 1 ? -1 : 1))}
              aria-label="Rotate fighter direction"
              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              <FlipHorizontal2 className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div className="flex-1 w-full flex items-center justify-center min-h-0 py-0.5">
          <CharacterPreviewCanvas
            equipped={profile.equipped}
            width={320}
            height={280}
            pose={pose}
            facing={facing}
            podium
          />
        </div>

        <button
          type="button"
          onClick={onOpenLocker}
          className="shrink-0 px-3 py-1 @4xl:px-4 @4xl:py-1.5 rounded-lg bg-[#0a1324]/90 hover:bg-slate-800 border border-emerald-400/35 text-[11px] font-bold uppercase tracking-wider text-emerald-300 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <Shirt className="w-3.5 h-3.5" />
          <span>{copy.editHero}</span>
        </button>
      </section>

      {/* RIGHT PANEL: Always-visible Rooms, Online Players & Loadout Tabs */}
      <aside className="@xl:col-span-4 @4xl:col-span-4 flex flex-col gap-2 bg-[#0a1324]/82 border border-white/10 rounded-xl p-2.5 @4xl:p-3.5 backdrop-blur-md min-h-0">
        {/* Segmented Tab Switcher */}
        <div className="flex items-center justify-between gap-1 shrink-0">
          <div className="flex-1 grid grid-cols-3 gap-1 bg-[#070d19] p-0.5 rounded-lg border border-white/10">
            <button
              type="button"
              data-testid="lobby-tab-rooms"
              onClick={() => setRightTab('rooms')}
              className={`py-1 px-1.5 rounded text-[10px] font-extrabold uppercase cursor-pointer whitespace-nowrap truncate ${
                rightTab === 'rooms' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {copy.tabRooms} ({openRooms.length})
            </button>
            <button
              type="button"
              data-testid="lobby-tab-players"
              onClick={() => setRightTab('players')}
              className={`py-1 px-1.5 rounded text-[10px] font-extrabold uppercase cursor-pointer whitespace-nowrap truncate ${
                rightTab === 'players' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {copy.tabPlayers} ({otherOnlinePlayers.length})
            </button>
            <button
              type="button"
              data-testid="lobby-tab-loadout"
              onClick={() => setRightTab('loadout')}
              className={`py-1 px-1.5 rounded text-[10px] font-extrabold uppercase cursor-pointer whitespace-nowrap truncate ${
                rightTab === 'loadout' ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {copy.tabLoadout}
            </button>
          </div>
          {onRefreshLobby ? (
            <button
              type="button"
              onClick={onRefreshLobby}
              aria-label="Refresh rooms and players"
              className="p-1.5 rounded-lg bg-[#070d19] border border-white/10 hover:bg-slate-800 text-slate-300 cursor-pointer shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          ) : null}
        </div>

        {/* ROOMS TAB (Default — Always Accessible!) */}
        {rightTab === 'rooms' ? (
          <div className="flex-1 min-h-0 flex flex-col gap-2">
            <div className="grid grid-cols-2 gap-1.5 shrink-0">
              <button
                type="button"
                data-testid="create-public-room-btn"
                onClick={() => onCreateRoom(false)}
                className="py-2 px-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-[11px] font-extrabold text-emerald-200 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="truncate">{copy.createPublic}</span>
              </button>
              <button
                type="button"
                data-testid="create-private-room-btn"
                onClick={() => onCreateRoom(true)}
                className="py-2 px-2 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-[11px] font-extrabold text-sky-200 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <DoorOpen className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span className="truncate">{copy.createPrivate}</span>
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (joinCode.trim().length >= 4) {
                  onJoinRoomByCode(joinCode.trim().toUpperCase());
                }
              }}
              className="flex gap-1.5 shrink-0"
            >
              <input
                type="text"
                data-testid="join-room-code-input"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder={copy.joinPlaceholder}
                maxLength={8}
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-[#070d19] border border-white/15 text-xs font-mono-num uppercase text-white focus:outline-none focus:border-emerald-400"
              />
              <button
                type="submit"
                data-testid="join-room-code-btn"
                disabled={joinCode.trim().length < 4}
                className="px-3 py-1.5 rounded-lg bg-sky-400 hover:bg-sky-300 disabled:opacity-40 text-slate-950 text-[11px] font-black cursor-pointer shrink-0"
              >
                {copy.joinBtn}
              </button>
            </form>

            <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1">
              <div className="text-[10px] font-bold tracking-wider uppercase text-slate-400">
                {copy.openRoomsTitle} ({openRooms.length})
              </div>
              {openRooms.length === 0 ? (
                <div className="bg-[#070d19]/70 border border-dashed border-white/10 rounded-lg p-3 text-center text-[11px] text-slate-400">
                  {copy.noRooms}
                </div>
              ) : (
                openRooms.map((rm) => (
                  <div
                    key={rm.id}
                    data-testid={`open-room-${rm.code}`}
                    className="bg-[#070d19]/90 border border-white/10 hover:border-emerald-400/40 rounded-lg px-2.5 py-2 flex items-center justify-between gap-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{rm.hostName}</div>
                      <div className="text-[10px] text-slate-400 font-mono-num">
                        #{rm.code} · ELO {rm.hostRating} · {rm.playerCount}/2
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onJoinRoomById(rm.id, rm.code)}
                      className="px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-black cursor-pointer shrink-0"
                    >
                      {copy.joinBtn}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : null}

        {/* ONLINE PLAYERS TAB */}
        {rightTab === 'players' ? (
          <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1">
            {otherOnlinePlayers.length === 0 ? (
              <div className="bg-[#070d19]/70 border border-dashed border-white/10 rounded-lg p-4 text-center space-y-1.5">
                <Users className="w-6 h-6 text-slate-500 mx-auto" />
                <p className="text-[11px] text-slate-400">{copy.noPlayers}</p>
              </div>
            ) : (
              otherOnlinePlayers.map((pl) => {
                const badge = STATUS_BADGE[pl.status] ?? STATUS_BADGE.lobby;
                return (
                  <div
                    key={`${pl.playerId}-${pl.connId ?? 'fs'}`}
                    data-testid={`online-player-${pl.playerId}`}
                    className="bg-[#070d19]/90 border border-white/10 rounded-lg px-2.5 py-2 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-white truncate">{pl.displayName}</span>
                        <span className={`px-1.5 py-0.5 rounded border text-[9px] font-extrabold uppercase shrink-0 ${badge.cls}`}>
                          {badge[lang]}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono-num">
                        {getRankTierLabel(pl.tier, lang)} · ELO {pl.rating}
                      </div>
                    </div>
                    {pl.roomCode && pl.status === 'in_room' ? (
                      <button
                        type="button"
                        onClick={() => onJoinRoomByCode(pl.roomCode!)}
                        className="px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-black cursor-pointer shrink-0"
                      >
                        {copy.joinBtn}
                      </button>
                    ) : onChallengePlayer && pl.status !== 'in_match' ? (
                      <button
                        type="button"
                        data-testid={`challenge-btn-${pl.playerId}`}
                        onClick={() => onChallengePlayer(pl)}
                        className="px-2.5 py-1 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-black inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Send className="w-3 h-3" />
                        <span>{copy.challengeBtn}</span>
                      </button>
                    ) : null}
                  </div>
                );
              })
            )}
          </div>
        ) : null}

        {/* LOADOUT TAB */}
        {rightTab === 'loadout' ? (
          <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
            <div className="flex items-center justify-between text-[10px] font-bold tracking-wider uppercase text-amber-300">
              <span className="inline-flex items-center gap-1">
                <Crosshair className="w-3.5 h-3.5" />
                <span>{copy.loadoutTitle}</span>
              </span>
              <span className="font-mono-num text-emerald-400">READY</span>
            </div>
            <div className="space-y-1.5">
              {[
                { slot: lang === 'bn' ? 'র‍্যাকেট' : 'RACKET', item: equippedRacket },
                { slot: lang === 'bn' ? 'জার্সি' : 'UNIFORM', item: equippedJersey },
                { slot: lang === 'bn' ? 'জুতা' : 'FOOTWEAR', item: equippedShoes },
                { slot: lang === 'bn' ? 'শাটল ট্রেইল' : 'TRAIL FX', item: equippedTrail },
              ].map((row) => (
                <div
                  key={row.slot}
                  className="bg-[#070d19]/75 border border-white/8 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-[9px] font-bold tracking-widest uppercase text-slate-500">
                      {row.slot}
                    </div>
                    <div className="text-xs font-extrabold text-white truncate">
                      {row.item.name[lang]}
                    </div>
                  </div>
                  <div className="w-10 shrink-0">
                    <ItemPreviewGraphic item={row.item} size="sm" className="!h-8" />
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-[#070d19]/75 border border-white/8 rounded-lg p-2.5 space-y-2">
              <div className="text-[10px] font-bold tracking-widest uppercase text-slate-400 inline-flex items-center gap-1">
                <Zap className="w-3 h-3 text-emerald-400" />
                <span>{lang === 'bn' ? 'পারফরম্যান্স বোনাস' : 'GEAR MODIFIERS'}</span>
              </div>
              {[
                {
                  label: lang === 'bn' ? 'স্পিড' : 'Court Speed',
                  val: `+${Math.round((perks.speedMul - 1) * 100)}%`,
                  pct: Math.min(100, 35 + (perks.speedMul - 1) * 600),
                  color: 'bg-emerald-400',
                },
                {
                  label: lang === 'bn' ? 'পাওয়ার চার্জ' : 'Power Charge',
                  val: `+${Math.round((perks.powerGainMul - 1) * 100)}%`,
                  pct: Math.min(100, 30 + (perks.powerGainMul - 1) * 350),
                  color: 'bg-amber-400',
                },
                {
                  label: lang === 'bn' ? 'র‍্যাকেট রিচ' : 'Hit Reach',
                  val: `+${perks.reachBonus}px`,
                  pct: Math.min(100, 25 + perks.reachBonus * 8),
                  color: 'bg-sky-400',
                },
              ].map((st) => (
                <div key={st.label}>
                  <div className="flex justify-between text-[11px] font-semibold">
                    <span className="text-slate-300">{st.label}</span>
                    <span className="font-mono-num text-white">{st.val}</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div className={`h-full ${st.color}`} style={{ width: `${st.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        <div className="pt-1.5 border-t border-white/8 text-[10px] text-slate-400 flex items-center justify-between gap-2 shrink-0">
          <span className="truncate">{lang === 'bn' ? 'ম্যাচ ফরম্যাট' : 'Ruleset'}</span>
          <span className="font-mono-num font-bold text-slate-200 whitespace-nowrap shrink-0">15 PTS · WIN BY 2</span>
        </div>
      </aside>
    </div>
  );
};
