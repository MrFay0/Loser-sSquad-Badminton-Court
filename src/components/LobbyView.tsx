import React, { useState } from 'react';
import { Bot, Check, Copy, DoorOpen, Plus, Search, Swords, Users, X } from 'lucide-react';
import { Lang } from '../courtRules';
import { EquippedLoadout, PlayerProfile, getRankTier, getRankTierLabel } from '../shared/catalog';
import { BotDifficulty } from '../shared/gamePhysics';
import { CharacterPreviewCanvas } from './CharacterPreviewCanvas';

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
  const [joinCode, setJoinCode] = useState('');
  const [botDiff, setBotDiff] = useState<BotDifficulty>('medium');
  const [copied, setCopied] = useState(false);

  const tier = getRankTier(profile.rating);
  const copy =
    lang === 'bn'
      ? {
          onlineLabel: 'অনলাইন খেলোয়াড়',
          quickMatchTitle: 'র‍্যাঙ্কড অনলাইন PvP',
          quickMatchSub: 'অন্য খেলোয়াড়ের সাথে তাৎক্ষণিক ১v১ ম্যাচ শুরু করুন',
          findMatch: 'অনলাইন ম্যাচ খুঁজুন',
          searching: 'প্রতিপক্ষ খোঁজা হচ্ছে...',
          cancelSearch: 'বাতিল করুন',
          createPublic: 'পাবলিক রুম তৈরি',
          createPrivate: 'প্রাইভেট কোড রুম',
          joinPlaceholder: 'রুম কোড (৬ অক্ষর)',
          joinBtn: 'যোগ দিন',
          openRoomsTitle: 'সক্রিয় ওপেন রুম',
          noRooms: 'এখন কোনো ওপেন রুম নেই। নিজে রুম তৈরি করুন অথবা কুইক ম্যাচ খেলুন।',
          soloTitle: 'সলো প্র্যাকটিস (AI বট)',
          soloSub: 'অনলাইন ম্যাচের আগে আপনার স্ম্যাশ ও ড্যাশ অনুশীলন করুন',
          startSolo: 'প্র্যাকটিস ম্যাচ শুরু',
          editHero: 'ক্যারেক্টার সাজান',
          roomWait: 'ম্যাচ রুম',
          readyBtn: 'রেডি হন',
          readyDone: 'রেডি সম্পন্ন ✓',
          leaveRoom: 'রুম ছাড়ুন',
          waitOpp: 'অন্য খেলোয়াড়ের জন্য অপেক্ষা করা হচ্ছে...',
        }
      : {
          onlineLabel: 'Players Online',
          quickMatchTitle: 'Ranked Online PvP',
          quickMatchSub: 'Match instantly against live players on the server',
          findMatch: 'Find Online Match',
          searching: 'Searching for opponent...',
          cancelSearch: 'Cancel Queue',
          createPublic: 'Create Public Room',
          createPrivate: 'Create Private Room',
          joinPlaceholder: 'Enter 6-char room code',
          joinBtn: 'Join Room',
          openRoomsTitle: 'Open Match Rooms',
          noRooms: 'No public rooms waiting right now. Create one or start Quick Match.',
          soloTitle: 'Solo Practice vs AI Bot',
          soloSub: 'Warm up your smashes, drops, and dash timing anytime',
          startSolo: 'Start Solo Match',
          editHero: 'Customize Hero',
          roomWait: 'Match Room',
          readyBtn: 'Ready Up',
          readyDone: 'Ready ✓',
          leaveRoom: 'Leave Room',
          waitOpp: 'Waiting for opponent to join via code or lobby...',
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
      <div className="bg-[#0f1d36] border border-slate-700/80 rounded-2xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <div className="text-xs font-semibold text-emerald-400">
              {copy.roomWait} · {currentRoom.isPrivate ? 'Private' : 'Public'}
            </div>
            <div className="mt-1 flex items-center gap-3">
              <span className="text-2xl font-extrabold font-mono-num tracking-widest text-white">
                {currentRoom.code}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Code'}</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onLeaveRoom}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-rose-600/80 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
            <span>{copy.leaveRoom}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          {/* P1 Card */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 text-center">
            <div className="text-xs font-bold text-emerald-400">
              Player 1 · ELO {currentRoom.p1.rating}
            </div>
            <div className="text-lg font-extrabold text-white mt-0.5">{currentRoom.p1.displayName}</div>
            <CharacterPreviewCanvas equipped={currentRoom.p1.equipped} width={190} height={175} facing={1} />
            <div
              className={`mt-2 inline-block text-xs font-bold px-3 py-1 rounded-lg ${
                currentRoom.p1.ready ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'
              }`}
            >
              {currentRoom.p1.ready ? 'READY' : 'WAITING'}
            </div>
          </div>

          {/* P2 Card */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 text-center">
            {currentRoom.p2 ? (
              <>
                <div className="text-xs font-bold text-amber-400">
                  Player 2 · ELO {currentRoom.p2.rating}
                </div>
                <div className="text-lg font-extrabold text-white mt-0.5">{currentRoom.p2.displayName}</div>
                <CharacterPreviewCanvas equipped={currentRoom.p2.equipped} width={190} height={175} facing={-1} />
                <div
                  className={`mt-2 inline-block text-xs font-bold px-3 py-1 rounded-lg ${
                    currentRoom.p2.ready ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {currentRoom.p2.ready ? 'READY' : 'WAITING'}
                </div>
              </>
            ) : (
              <div className="h-[245px] flex flex-col items-center justify-center text-slate-400 gap-3">
                <Users className="w-10 h-10 text-slate-600" />
                <p className="text-sm max-w-xs">{copy.waitOpp}</p>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            disabled={!currentRoom.p2}
            onClick={onToggleReady}
            className={`px-8 py-3 rounded-xl font-extrabold text-sm cursor-pointer transition-colors disabled:opacity-40 ${
              mySlot?.ready
                ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
            }`}
          >
            {mySlot?.ready ? copy.readyDone : copy.readyBtn}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Player Fighter Showcase */}
      <div className="lg:col-span-4 bg-[#0f1d36] border border-slate-700/80 rounded-2xl p-5 flex flex-col items-center text-center">
        <div className="w-full flex items-center justify-between text-xs text-slate-300 font-semibold">
          <span>{getRankTierLabel(tier, lang)}</span>
          <span className="font-mono-num text-emerald-400">ELO {profile.rating}</span>
        </div>

        <CharacterPreviewCanvas equipped={profile.equipped} width={220} height={210} pose="smash" />

        <div className="text-lg font-extrabold text-white">{profile.displayName}</div>
        <div className="text-xs text-slate-400 mt-0.5 font-mono-num">
          Lv.{profile.level} · {profile.wins}W / {profile.losses}L · {profile.smashes} Smashes
        </div>

        <button
          type="button"
          onClick={onOpenLocker}
          className="mt-4 w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white cursor-pointer transition-colors"
        >
          {copy.editHero}
        </button>
      </div>

      {/* Right: Online PvP + Room Browser + Solo */}
      <div className="lg:col-span-8 space-y-5">
        {/* Online Matchmaking Card */}
        <div className="bg-[#0f1d36] border border-slate-700/80 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                <span
                  className={`w-2 h-2 rounded-full ${wsConnected ? 'bg-emerald-400' : 'bg-rose-400'}`}
                />
                <span>
                  {onlineCount} {copy.onlineLabel}
                </span>
              </div>
              <h2 className="mt-1 text-xl font-extrabold font-display text-white">{copy.quickMatchTitle}</h2>
              <p className="text-xs text-slate-300 mt-0.5">{copy.quickMatchSub}</p>
            </div>

            {queueSearching ? (
              <button
                type="button"
                onClick={onLeaveQueue}
                className="px-5 py-3 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-sm font-extrabold flex items-center gap-2 cursor-pointer"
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
                className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-sm font-extrabold flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Swords className="w-4 h-4" />
                <span>{copy.findMatch}</span>
              </button>
            )}
          </div>

          {queueSearching ? (
            <div className="mt-3 text-xs font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-xl px-4 py-2.5">
              {copy.searching}
            </div>
          ) : null}

          {roomError ? (
            <div className="mt-3 text-xs font-semibold text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-xl px-4 py-2">
              {roomError}
            </div>
          ) : null}

          {/* Room Actions Row */}
          <div className="mt-5 pt-5 border-t border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-3">
            <button
              type="button"
              disabled={!wsConnected}
              data-testid="create-public-room-btn"
              onClick={() => onCreateRoom(false)}
              className="md:col-span-3 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-emerald-400" />
              <span>{copy.createPublic}</span>
            </button>

            <button
              type="button"
              disabled={!wsConnected}
              data-testid="create-private-room-btn"
              onClick={() => onCreateRoom(true)}
              className="md:col-span-3 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <DoorOpen className="w-4 h-4 text-sky-400" />
              <span>{copy.createPrivate}</span>
            </button>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (joinCode.trim().length >= 4) {
                  onJoinRoomByCode(joinCode.trim());
                }
              }}
              className="md:col-span-6 flex gap-2"
            >
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder={copy.joinPlaceholder}
                maxLength={8}
                className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono-num uppercase text-white focus:outline-none focus:border-emerald-400"
              />
              <button
                type="submit"
                disabled={!wsConnected || joinCode.trim().length < 4}
                className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 text-xs font-extrabold cursor-pointer whitespace-nowrap"
              >
                {copy.joinBtn}
              </button>
            </form>
          </div>
        </div>

        {/* Open Rooms List */}
        <div className="bg-[#0f1d36] border border-slate-700/80 rounded-2xl p-5">
          <h3 className="text-sm font-bold text-white">{copy.openRoomsTitle}</h3>
          {openRooms.length === 0 ? (
            <p className="mt-2 text-xs text-slate-400">{copy.noRooms}</p>
          ) : (
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {openRooms.map((rm) => (
                <div
                  key={rm.id}
                  className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-bold text-white">{rm.hostName}</div>
                    <div className="text-xs text-slate-400 font-mono-num">
                      #{rm.code} · ELO {rm.hostRating}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onJoinRoomById(rm.id)}
                    className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                  >
                    {copy.joinBtn}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Solo Practice vs Bot */}
        <div className="bg-[#0f1d36] border border-slate-700/80 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Bot className="w-4 h-4 text-amber-400" />
              <span>{copy.soloTitle}</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">{copy.soloSub}</p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="inline-flex bg-slate-900 p-1 rounded-xl border border-slate-800">
              {(['easy', 'medium', 'hard'] as BotDifficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setBotDiff(d)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                    botDiff === d ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
            <button
              type="button"
              data-testid="start-solo-btn"
              onClick={() => onStartSolo(botDiff)}
              className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer whitespace-nowrap"
            >
              {copy.startSolo}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
