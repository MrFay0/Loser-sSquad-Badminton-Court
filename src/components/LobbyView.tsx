import React, { useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Crosshair,
  DoorOpen,
  FlipHorizontal2,
  Play,
  Plus,
  Radio,
  Search,
  Shirt,
  Swords,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { Lang } from '../courtRules';
import {
  EquippedLoadout,
  PlayerProfile,
  getCatalogItem,
  getEquipmentPerks,
  getRankTier,
  getRankTierLabel,
} from '../shared/catalog';
import { BotDifficulty } from '../shared/gamePhysics';
import { CharacterPreviewCanvas } from './CharacterPreviewCanvas';
import { ItemPreviewGraphic } from './ItemPreviewGraphic';

export interface OpenRoomSummary {
  id: string;
  code: string;
  isPrivate: boolean;
  status: string;
  hostName: string;
  hostRating: number;
  hostEquipped: EquippedLoadout;
  playerCount: number;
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
  onlineCount: number;
  queueSearching: boolean;
  openRooms: OpenRoomSummary[];
  currentRoom: ActiveRoomState | null;
  roomError: string;
  myConnId: string | null;
  onJoinQueue: () => void;
  onLeaveQueue: () => void;
  onCreateRoom: (isPrivate: boolean) => void;
  onJoinRoomByCode: (code: string) => void;
  onJoinRoomById: (roomId: string) => void;
  onLeaveRoom: () => void;
  onToggleReady: () => void;
  onStartSolo: (difficulty: BotDifficulty) => void;
  onOpenLocker: () => void;
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  lang,
  profile,
  wsConnected,
  onlineCount,
  queueSearching,
  openRooms,
  currentRoom,
  roomError,
  myConnId,
  onJoinQueue,
  onLeaveQueue,
  onCreateRoom,
  onJoinRoomByCode,
  onJoinRoomById,
  onLeaveRoom,
  onToggleReady,
  onStartSolo,
  onOpenLocker,
}) => {
  const [matchMode, setMatchMode] = useState<'solo' | 'ranked'>('solo');
  const [joinCode, setJoinCode] = useState('');
  const [botDiff, setBotDiff] = useState<BotDifficulty>('medium');
  const [copied, setCopied] = useState(false);
  const [pose, setPose] = useState<'idle' | 'smash' | 'jump'>('smash');
  const [facing, setFacing] = useState<1 | -1>(1);

  const tier = getRankTier(profile.rating);
  const perks = getEquipmentPerks(profile.equipped);
  const equippedRacket = getCatalogItem(profile.equipped.racketId);
  const equippedJersey = getCatalogItem(profile.equipped.jerseyId);
  const equippedShoes = getCatalogItem(profile.equipped.shoesId);
  const equippedTrail = getCatalogItem(profile.equipped.trailId);

  const copy =
    lang === 'bn'
      ? {
          onlineLabel: 'অনলাইন খেলোয়াড়',
          modeSelector: 'ম্যাচ মোড নির্বাচন',
          modeSolo: 'সলো vs বট',
          modeRanked: 'র‍্যাঙ্কড PvP',
          startSolo: 'ম্যাচ শুরু করুন',
          findMatch: 'অনলাইন ম্যাচ খুঁজুন',
          searching: 'প্রতিপক্ষ খোঁজা হচ্ছে...',
          cancelSearch: 'ম্যাচমেকিং বাতিল',
          createPublic: 'পাবলিক রুম',
          createPrivate: 'প্রাইভেট রুম',
          joinPlaceholder: 'রুম কোড',
          joinBtn: 'যোগ দিন',
          openRoomsTitle: 'সক্রিয় ম্যাচ রুম',
          noRooms: 'কোনো পাবলিক রুম অপেক্ষায় নেই',
          editHero: 'কাস্টমাইজ করুন',
          roomWait: 'স্কোয়াড ম্যাচ রুম',
          readyBtn: 'রেডি হন',
          readyDone: 'রেডি সম্পন্ন ✓',
          leaveRoom: 'রুম ছাড়ুন',
          waitOpp: 'প্রতিপক্ষ যোগ দেওয়ার জন্য অপেক্ষা করা হচ্ছে...',
          loadoutTitle: 'সক্রিয় লোডআউট',
          arenaServer: 'ঢাকা নাইট সার্ভার',
        }
      : {
          onlineLabel: 'Players Online',
          modeSelector: 'SELECT MATCH MODE',
          modeSolo: 'SOLO VS AI',
          modeRanked: 'RANKED 1V1',
          startSolo: 'START MATCH',
          findMatch: 'FIND ONLINE MATCH',
          searching: 'MATCHMAKING...',
          cancelSearch: 'CANCEL QUEUE',
          createPublic: 'Public Room',
          createPrivate: 'Private Room',
          joinPlaceholder: 'ROOM CODE',
          joinBtn: 'JOIN',
          openRoomsTitle: 'OPEN LOBBIES',
          noRooms: 'No public rooms waiting right now',
          editHero: 'Customize Fighter',
          roomWait: 'VERSUS MATCH ROOM',
          readyBtn: 'READY UP',
          readyDone: 'READY ✓',
          leaveRoom: 'Leave Room',
          waitOpp: 'Waiting for opponent to join via code or lobby...',
          loadoutTitle: 'COMBAT LOADOUT',
          arenaServer: 'FLOODLIT STADIUM SERVER',
        };

  const handleCopyCode = () => {
    if (!currentRoom) return;
    void navigator.clipboard?.writeText(currentRoom.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (currentRoom) {
    const amP1 = currentRoom.p1.connId === myConnId || currentRoom.p1.playerId === profile.playerId;
    const mySlot = amP1 ? currentRoom.p1 : currentRoom.p2;
    return (
      <div className="h-full flex flex-col justify-between gap-4 bg-[#0a1324]/85 border border-white/10 rounded-xl p-5 backdrop-blur-md overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-3 shrink-0">
          <div className="flex items-center gap-4">
            <span className="px-2.5 py-1 rounded bg-emerald-500/15 border border-emerald-400/35 text-[11px] font-bold tracking-wider uppercase text-emerald-300">
              {copy.roomWait} · {currentRoom.isPrivate ? 'PRIVATE' : 'PUBLIC'}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xl font-extrabold font-mono-num tracking-widest text-white">
                {currentRoom.code}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onLeaveRoom}
            className="px-3.5 py-1.5 rounded bg-slate-800 hover:bg-rose-600/80 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
            <span>{copy.leaveRoom}</span>
          </button>
        </div>

        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div className="h-full bg-[#070d19]/70 border border-white/10 rounded-xl p-4 flex flex-col items-center justify-center text-center">
            <div className="text-xs font-bold text-emerald-400 tracking-wider uppercase">
              P1 · ELO {currentRoom.p1.rating}
            </div>
            <div className="text-lg font-extrabold text-white mt-0.5">{currentRoom.p1.displayName}</div>
            <CharacterPreviewCanvas equipped={currentRoom.p1.equipped} width={220} height={200} facing={1} />
            <div
              className={`mt-1 inline-block text-xs font-bold px-3 py-1 rounded ${
                currentRoom.p1.ready
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {currentRoom.p1.ready ? 'READY' : 'WAITING'}
            </div>
          </div>

          <div className="h-full bg-[#070d19]/70 border border-white/10 rounded-xl p-4 flex flex-col items-center justify-center text-center">
            {currentRoom.p2 ? (
              <>
                <div className="text-xs font-bold text-amber-400 tracking-wider uppercase">
                  P2 · ELO {currentRoom.p2.rating}
                </div>
                <div className="text-lg font-extrabold text-white mt-0.5">{currentRoom.p2.displayName}</div>
                <CharacterPreviewCanvas equipped={currentRoom.p2.equipped} width={220} height={200} facing={-1} />
                <div
                  className={`mt-1 inline-block text-xs font-bold px-3 py-1 rounded ${
                    currentRoom.p2.ready
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {currentRoom.p2.ready ? 'READY' : 'WAITING'}
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center text-slate-400 gap-3">
                <Users className="w-10 h-10 text-slate-600" />
                <p className="text-sm max-w-xs">{copy.waitOpp}</p>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-center shrink-0">
          <button
            type="button"
            disabled={!currentRoom.p2}
            onClick={onToggleReady}
            className={`px-10 py-3 rounded font-display font-black tracking-wider text-sm cursor-pointer transition-all disabled:opacity-40 ${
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
      {/* LEFT TACTICAL LAUNCH DECK (PUBG bottom-left mode + gold START button) */}
      <aside className="@xl:col-span-4 @4xl:col-span-3 flex flex-col justify-between gap-2 @4xl:gap-3 bg-[#0a1324]/80 border border-white/10 rounded-xl p-2 @4xl:p-4 backdrop-blur-md min-h-0 overflow-y-auto @4xl:overflow-visible">
        <div className="space-y-2 @4xl:space-y-3 min-h-0 flex-1 flex flex-col">
          <div className="flex items-center justify-between gap-1 text-[10px] @4xl:text-[11px] font-bold tracking-wider uppercase text-slate-400 border-b border-white/8 pb-1.5 @4xl:pb-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 text-emerald-400 min-w-0 truncate">
              <Radio className={`w-3.5 h-3.5 shrink-0 ${wsConnected ? 'animate-pulse' : 'text-rose-400'}`} />
              <span className="truncate">{copy.arenaServer}</span>
            </span>
            <span className="font-mono-num text-white shrink-0">{onlineCount} ON</span>
          </div>

          {/* Mode Selector Cards */}
          <div className="space-y-1.5 shrink-0">
            <div className="text-[10px] font-bold tracking-widest uppercase text-slate-400">
              {copy.modeSelector}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setMatchMode('solo')}
                className={`px-2 @4xl:px-3 py-1.5 @4xl:py-2 rounded text-left border transition-all cursor-pointer ${
                  matchMode === 'solo'
                    ? 'bg-amber-400/15 border-amber-400 text-amber-300'
                    : 'bg-[#070d19]/75 border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                <div className="flex items-center gap-1 text-[11px] @4xl:text-xs font-extrabold">
                  <Bot className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{copy.modeSolo}</span>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setMatchMode('ranked')}
                className={`px-2 @4xl:px-3 py-1.5 @4xl:py-2 rounded text-left border transition-all cursor-pointer ${
                  matchMode === 'ranked'
                    ? 'bg-emerald-500/15 border-emerald-400 text-emerald-300'
                    : 'bg-[#070d19]/75 border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                <div className="flex items-center gap-1 text-[11px] @4xl:text-xs font-extrabold">
                  <Swords className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{copy.modeRanked}</span>
                </div>
              </button>
            </div>
          </div>

          {/* Mode Sub-Config */}
          {matchMode === 'solo' ? (
            <div className="bg-[#070d19]/75 border border-white/8 rounded-lg p-2 @4xl:p-3 space-y-1.5 @4xl:space-y-2 shrink-0">
              <div className="text-[10px] @4xl:text-[11px] font-bold text-slate-300 uppercase tracking-wide">
                {lang === 'bn' ? 'বট ডিফিকাল্টি' : 'AI Difficulty'}
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(['easy', 'medium', 'hard'] as BotDifficulty[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setBotDiff(d)}
                    className={`py-1 @4xl:py-1.5 px-1 rounded text-[10px] @4xl:text-[11px] font-extrabold uppercase cursor-pointer transition-colors truncate ${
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
          ) : (
            <div className="bg-[#070d19]/75 border border-white/8 rounded-lg p-3 space-y-2.5 flex-1 min-h-0 flex flex-col">
              <div className="grid grid-cols-2 gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={!wsConnected}
                  data-testid="create-public-room-btn"
                  onClick={() => onCreateRoom(false)}
                  className="py-1.5 px-2 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-white flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{copy.createPublic}</span>
                </button>
                <button
                  type="button"
                  disabled={!wsConnected}
                  data-testid="create-private-room-btn"
                  onClick={() => onCreateRoom(true)}
                  className="py-1.5 px-2 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-white flex items-center justify-center gap-1 cursor-pointer"
                >
                  <DoorOpen className="w-3.5 h-3.5 text-sky-400" />
                  <span>{copy.createPrivate}</span>
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (joinCode.trim().length >= 4) {
                    onJoinRoomByCode(joinCode.trim());
                  }
                }}
                className="flex gap-1.5 shrink-0"
              >
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder={copy.joinPlaceholder}
                  maxLength={8}
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-xs font-mono-num uppercase text-white focus:outline-none focus:border-emerald-400"
                />
                <button
                  type="submit"
                  disabled={!wsConnected || joinCode.trim().length < 4}
                  className="px-2.5 py-1.5 rounded bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 text-[11px] font-extrabold cursor-pointer"
                >
                  {copy.joinBtn}
                </button>
              </form>

              <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1">
                <div className="text-[10px] font-bold tracking-wider uppercase text-slate-400">
                  {copy.openRoomsTitle} ({openRooms.length})
                </div>
                {openRooms.length === 0 ? (
                  <p className="text-[11px] text-slate-500">{copy.noRooms}</p>
                ) : (
                  openRooms.map((rm) => (
                    <div
                      key={rm.id}
                      className="bg-slate-900/90 border border-white/8 rounded px-2.5 py-1.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{rm.hostName}</div>
                        <div className="text-[10px] text-slate-400 font-mono-num">
                          #{rm.code} · {rm.hostRating}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onJoinRoomById(rm.id)}
                        className="px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-extrabold cursor-pointer shrink-0"
                      >
                        {copy.joinBtn}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {roomError ? (
            <div className="text-[11px] font-semibold text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded px-3 py-1.5 shrink-0">
              {roomError}
            </div>
          ) : null}
        </div>

        {/* PUBG-Style Giant Gold Launch CTA */}
        <div className="space-y-2 pt-2 border-t border-white/10 shrink-0">
          {matchMode === 'solo' ? (
            <button
              type="button"
              data-testid="start-solo-btn"
              onClick={() => onStartSolo(botDiff)}
              className="btn-tactile btn-sweep w-full py-3.5 px-5 rounded-lg bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 text-slate-950 font-display font-black tracking-widest text-sm uppercase flex items-center justify-center gap-2 cursor-pointer shadow-[0_10px_30px_-8px_rgba(245,158,11,0.55)]"
            >
              <Play className="w-4 h-4 fill-slate-950" />
              <span>{copy.startSolo}</span>
            </button>
          ) : queueSearching ? (
            <button
              type="button"
              onClick={onLeaveQueue}
              className="w-full py-3.5 px-5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-display font-black tracking-wider text-sm uppercase flex items-center justify-center gap-2 cursor-pointer"
            >
              <Search className="w-4 h-4 animate-spin" />
              <span>{copy.cancelSearch}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={!wsConnected}
              data-testid="quick-match-btn"
              onClick={onJoinQueue}
              className="btn-tactile btn-sweep w-full py-3.5 px-5 rounded-lg bg-gradient-to-r from-emerald-500 to-emerald-400 disabled:opacity-50 text-slate-950 font-display font-black tracking-widest text-sm uppercase flex items-center justify-center gap-2 cursor-pointer shadow-[0_10px_30px_-8px_rgba(16,185,129,0.5)]"
            >
              <Swords className="w-4 h-4" />
              <span>{copy.findMatch}</span>
            </button>
          )}

          {/* Secondary Quick Match / Solo quick switch button for testability & instant access */}
          {matchMode === 'solo' ? (
            <button
              type="button"
              disabled={!wsConnected}
              data-testid="quick-match-btn"
              onClick={() => {
                setMatchMode('ranked');
                onJoinQueue();
              }}
              className="w-full py-2 px-3 rounded bg-[#070d19]/90 hover:bg-slate-800 border border-white/10 text-emerald-300 text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Swords className="w-3.5 h-3.5" />
              <span>{copy.findMatch}</span>
            </button>
          ) : (
            <button
              type="button"
              data-testid="start-solo-btn"
              onClick={() => onStartSolo(botDiff)}
              className="w-full py-2 px-3 rounded bg-[#070d19]/90 hover:bg-slate-800 border border-white/10 text-amber-300 text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Bot className="w-3.5 h-3.5" />
              <span>{copy.startSolo} ({botDiff})</span>
            </button>
          )}
        </div>
      </aside>

      {/* CENTER HERO PODIUM STAGE (PUBG Center Character Platform) */}
      <section className="@xl:col-span-4 @4xl:col-span-6 relative flex flex-col items-center justify-between py-1 @4xl:py-2 min-h-0">
        {/* Floating Operator Nameplate */}
        <div className="w-full flex flex-wrap items-center justify-between gap-1.5 px-1 @4xl:px-2 shrink-0">
          <div className="bg-[#0a1324]/85 border border-white/10 rounded-lg px-2 @4xl:px-3.5 py-1 @4xl:py-2 backdrop-blur-md">
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] @4xl:text-[10px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                {getRankTierLabel(tier, lang)}
              </span>
              <span className="text-[11px] @4xl:text-xs font-mono-num font-bold text-amber-300">
                ELO {profile.rating}
              </span>
            </div>
            <div className="mt-0.5 text-sm @4xl:text-xl font-display font-black tracking-tight text-white">
              {profile.displayName}
            </div>
            <div className="text-[9px] @4xl:text-[11px] text-slate-400 font-mono-num">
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
              className="p-1 @4xl:p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              <FlipHorizontal2 className="w-3 h-3 @4xl:w-3.5 @4xl:h-3.5" />
            </button>
          </div>
        </div>

        {/* Center Illuminated Stage Canvas */}
        <div className="flex-1 w-full flex items-center justify-center min-h-0 py-0.5">
          <CharacterPreviewCanvas
            equipped={profile.equipped}
            width={340}
            height={300}
            pose={pose}
            facing={facing}
            podium
          />
        </div>

        <button
          type="button"
          onClick={onOpenLocker}
          className="shrink-0 px-3 py-1 @4xl:px-5 @4xl:py-2 rounded-lg bg-[#0a1324]/90 hover:bg-slate-800 border border-emerald-400/35 text-[11px] @4xl:text-xs font-bold uppercase tracking-wider text-emerald-300 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <Shirt className="w-3.5 h-3.5" />
          <span>{copy.editHero}</span>
        </button>
      </section>

      {/* RIGHT TACTICAL TELEMETRY & EQUIPPED GEAR PANEL */}
      <aside className="@xl:col-span-4 @4xl:col-span-3 flex flex-col justify-between gap-2 @4xl:gap-3 bg-[#0a1324]/80 border border-white/10 rounded-xl p-2 @4xl:p-4 backdrop-blur-md min-h-0">
        <div className="space-y-2 @4xl:space-y-3 overflow-y-auto pr-1">
          <div className="flex items-center justify-between gap-2 text-[10px] @4xl:text-[11px] font-bold tracking-wider uppercase text-slate-400 border-b border-white/8 pb-1.5 @4xl:pb-2">
            <span className="inline-flex items-center gap-1.5 text-amber-300 min-w-0 truncate">
              <Crosshair className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{copy.loadoutTitle}</span>
            </span>
            <span className="font-mono-num text-emerald-400 shrink-0">READY</span>
          </div>

          {/* Equipped Gear Summary Rows */}
          <div className="space-y-1.5 @4xl:space-y-2">
            {[
              { slot: lang === 'bn' ? 'র‍্যাকেট' : 'RACKET', item: equippedRacket },
              { slot: lang === 'bn' ? 'জার্সি' : 'UNIFORM', item: equippedJersey },
              { slot: lang === 'bn' ? 'জুতা' : 'FOOTWEAR', item: equippedShoes },
              { slot: lang === 'bn' ? 'শাটল ট্রেইল' : 'TRAIL FX', item: equippedTrail },
            ].map((row) => (
              <div
                key={row.slot}
                className="bg-[#070d19]/75 border border-white/8 rounded-lg px-2.5 @4xl:px-3 py-1.5 @4xl:py-2 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-[9px] @4xl:text-[10px] font-bold tracking-widest uppercase text-slate-500">
                    {row.slot}
                  </div>
                  <div className="text-[11px] @4xl:text-xs font-extrabold text-white truncate">
                    {row.item.name[lang]}
                  </div>
                </div>
                <div className="w-10 @4xl:w-11 shrink-0">
                  <ItemPreviewGraphic item={row.item} size="sm" className="!h-8 @4xl:!h-9" />
                </div>
              </div>
            ))}
          </div>

          {/* Combat Stat Bars */}
          <div className="bg-[#070d19]/75 border border-white/8 rounded-lg p-2.5 @4xl:p-3 space-y-2">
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

        <div className="pt-1.5 @4xl:pt-2 border-t border-white/8 text-[10px] @4xl:text-[11px] text-slate-400 flex items-center justify-between gap-2 shrink-0">
          <span className="truncate">{lang === 'bn' ? 'ম্যাচ ফরম্যাট' : 'Ruleset'}</span>
          <span className="font-mono-num font-bold text-slate-200 whitespace-nowrap shrink-0">15 PTS · WIN BY 2</span>
        </div>
      </aside>
    </div>
  );
};
