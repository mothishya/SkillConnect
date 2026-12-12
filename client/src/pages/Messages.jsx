import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Check, CheckCheck, Flag, MessageSquare, Paperclip, Send, X } from "lucide-react";
import { chatService } from "../services";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { useToast } from "../context/ToastContext";
import { errorMessage } from "../api";
import Avatar from "../components/Avatar";
import ReportModal from "../components/ReportModal";
import { EmptyState, ErrorState, Spinner } from "../components/States";
import { formatDate, formatTime, timeAgo } from "../utils/format";

function Thread({ convo, onSent }) {
  const { user } = useAuth();
  const { socket, subscribe, online, setUnreadMessages, refreshCounts } = useSocket();
  const toast = useToast();
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [sending, setSending] = useState(false);
  const [typing, setTyping] = useState(false);
  const [readAt, setReadAt] = useState(null);
  const [report, setReport] = useState(null);
  const listRef = useRef(null);
  const fileRef = useRef(null);
  const typingTimer = useRef(null);
  const stickBottom = useRef(true);

  const markRead = useCallback(() => {
    chatService.markRead(convo._id).then(() => refreshCounts()).catch(() => {});
  }, [convo._id, refreshCounts]);

  useEffect(() => {
    setLoading(true);
    setMessages([]);
    stickBottom.current = true;
    chatService.messages(convo._id).then((d) => {
      setMessages(d.messages);
      setHasMore(d.hasMore);
      setLoading(false);
      markRead();
    }).catch((e) => { toast.error(errorMessage(e)); setLoading(false); });
  }, [convo._id, markRead, toast]);

  useEffect(() => subscribe((evt, p) => {
    if (evt === "message:new" && p.conversationId === convo._id) {
      setMessages((m) => (m.some((x) => x._id === p.message._id) ? m : [...m, p.message]));
      if (String(p.message.sender) !== user._id) {
        setTyping(false);
        markRead();
        setUnreadMessages((c) => Math.max(0, c - 1));
      }
      onSent();
    }
    if (evt === "typing" && p.conversationId === convo._id) setTyping(p.isTyping);
    if (evt === "message:read" && p.conversationId === convo._id) setReadAt(p.at);
  }), [subscribe, convo._id, user._id, markRead, onSent, setUnreadMessages]);

  useLayoutEffect(() => {
    if (stickBottom.current && listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, typing]);

  const loadOlder = async () => {
    const el = listRef.current;
    const prevHeight = el.scrollHeight;
    stickBottom.current = false;
    const d = await chatService.messages(convo._id, messages[0]?.createdAt);
    setMessages((m) => [...d.messages, ...m]);
    setHasMore(d.hasMore);
    requestAnimationFrame(() => (el.scrollTop = el.scrollHeight - prevHeight));
  };

  const onType = (e) => {
    setText(e.target.value);
    socket?.emit("typing", { conversationId: convo._id, isTyping: true });
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => socket?.emit("typing", { conversationId: convo._id, isTyping: false }), 1500);
  };

  const send = async (e) => {
    e?.preventDefault();
    if (!text.trim() && !file) return;
    setSending(true);
    stickBottom.current = true;
    try {
      const r = await chatService.send(convo._id, text.trim(), file);
      setMessages((m) => (m.some((x) => x._id === r.message._id) ? m : [...m, r.message]));
      setText("");
      setFile(null);
      socket?.emit("typing", { conversationId: convo._id, isTyping: false });
      onSent();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const other = convo.user;
  const isOnline = online[other._id] ?? other.online;
  const lastMine = [...messages].reverse().find((m) => String(m.sender) === user._id);
  const lastMineRead = lastMine && (lastMine.readBy?.length > 1 || (readAt && new Date(readAt) >= new Date(lastMine.createdAt)));
  let lastDay = "";

  return (
    <div className="chat-pane">
      <div className="chat-head">
        <button className="btn btn-ghost btn-icon btn-sm menu-toggle" onClick={() => navigate("/messages")} aria-label="Back to conversations"><ArrowLeft /></button>
        <Avatar user={other} size={40} online={!!isOnline} />
        <div className="grow" style={{ flex: 1, minWidth: 0 }}>
          <Link to={`/students/${other._id}`}><strong>{other.name}</strong></Link>
          <div className="small muted">{typing ? <span className="typing">typing…</span> : isOnline ? "Online" : other.lastActiveAt ? `Last active ${timeAgo(other.lastActiveAt)}` : "Offline"}</div>
        </div>
      </div>
      <div className="chat-messages" ref={listRef} onScroll={(e) => { const el = e.currentTarget; stickBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; }}>
        {loading ? <div className="center-screen" style={{ minHeight: 200 }}><Spinner /></div> : (
          <>
            {hasMore && <button className="btn btn-outline btn-sm" style={{ alignSelf: "center" }} onClick={loadOlder}>Load earlier messages</button>}
            {!messages.length && <EmptyState icon={MessageSquare} title={`Say hi to ${other.name.split(" ")[0]}`}>Introduce yourself and suggest what you'd like to learn or teach.</EmptyState>}
            {messages.map((m) => {
              const mine = String(m.sender) === user._id;
              const day = formatDate(m.createdAt);
              const showDay = day !== lastDay;
              lastDay = day;
              return (
                <div key={m._id} style={{ display: "contents" }}>
                  {showDay && <div className="chat-day">{day}</div>}
                  <div className={`bubble ${mine ? "mine" : "theirs"}`}>
                    {m.attachment?.url && (m.attachment.kind === "image"
                      ? <a href={m.attachment.url} target="_blank" rel="noopener noreferrer"><img src={m.attachment.url} alt={m.attachment.name || "attachment"} /></a>
                      : <a href={m.attachment.url} target="_blank" rel="noopener noreferrer" className="row"><Paperclip size={14} /> {m.attachment.name || "Attachment"}</a>)}
                    {m.text && <div>{m.text}</div>}
                    <div className="meta">
                      {formatTime(m.createdAt)}
                      {mine && m._id === lastMine?._id && (lastMineRead ? <CheckCheck aria-label="Read" /> : <Check aria-label="Sent" />)}
                      {!mine && <button onClick={() => setReport({ targetType: "message", targetId: m._id, label: "message" })} style={{ border: 0, background: "none", cursor: "pointer", color: "inherit", padding: 0, display: "flex" }} aria-label="Report message" title="Report message"><Flag size={12} /></button>}
                    </div>
                  </div>
                </div>
              );
            })}
            {typing && <div className="bubble theirs typing">typing…</div>}
          </>
        )}
      </div>
      {file && (
        <div className="row small" style={{ padding: "8px 14px", borderTop: "1px solid var(--line)" }}>
          <Paperclip size={14} /> <span className="truncate" style={{ flex: 1 }}>{file.name}</span>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => setFile(null)} aria-label="Remove attachment"><X /></button>
        </div>
      )}
      <form className="chat-compose" onSubmit={send}>
        <input ref={fileRef} type="file" hidden accept="image/*,application/pdf,.doc,.docx,.ppt,.pptx,.txt" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f && f.size > 10 * 1024 * 1024) return toast.error("Files must be under 10 MB."); setFile(f || null); }} />
        <button type="button" className="btn btn-ghost btn-icon" onClick={() => fileRef.current.click()} aria-label="Attach a file"><Paperclip /></button>
        <textarea className="textarea" rows={1} placeholder="Write a message…" value={text} maxLength={4000} onChange={onType} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} aria-label="Message" />
        <button className="btn btn-primary btn-icon" disabled={sending || (!text.trim() && !file)} aria-label="Send">{sending ? <Spinner small /> : <Send />}</button>
      </form>
      {report && <ReportModal {...report} onClose={() => setReport(null)} />}
    </div>
  );
}

export default function Messages() {
  const { conversationId } = useParams();
  const { user } = useAuth();
  const { online, subscribe } = useSocket();
  const [state, setState] = useState({ loading: true });

  const load = useCallback(() => {
    chatService.list().then((d) => setState({ conversations: d.conversations })).catch((e) => setState({ error: errorMessage(e) }));
  }, []);
  useEffect(load, [load]);
  useEffect(() => subscribe((evt) => evt === "message:new" && load()), [subscribe, load]);

  const active = state.conversations?.find((c) => c._id === conversationId);
  if (state.error) return <ErrorState message={state.error} onRetry={load} />;

  return (
    <div className={`card chat ${conversationId ? "has-active" : ""}`}>
      <div className="chat-list">
        <div className="card-head"><h2>Messages</h2></div>
        {state.loading ? <div className="card-body"><Spinner /></div> : state.conversations.length ? state.conversations.map((c) => (
          <Link key={c._id} to={`/messages/${c._id}`} className={`list-item ${c._id === conversationId ? "active" : ""}`} style={{ color: "inherit", textDecoration: "none" }}>
            <Avatar user={c.user} size={42} online={!!(online[c.user._id] ?? c.user.online)} />
            <div className="grow">
              <div className="row-between"><strong className="truncate">{c.user.name}</strong><span className="small muted">{c.lastMessage ? timeAgo(c.lastMessageAt) : ""}</span></div>
              <div className="row-between">
                <span className="small muted truncate">{c.lastMessage ? `${String(c.lastMessage.sender) === user._id ? "You: " : ""}${c.lastMessage.text || "📎 Attachment"}` : "No messages yet"}</span>
                {c.unread > 0 && c._id !== conversationId && <span className="badge badge-purple">{c.unread}</span>}
              </div>
            </div>
          </Link>
        )) : <EmptyState icon={MessageSquare} title="No conversations">Message one of your connections to start chatting.</EmptyState>}
      </div>
      {active ? <Thread key={active._id} convo={active} onSent={load} /> : (
        <div className="chat-pane center-screen" style={{ minHeight: 0 }}>
          {conversationId && !state.loading ? <EmptyState title="Conversation not found" /> : <EmptyState icon={MessageSquare} title="Select a conversation">Pick someone on the left to continue chatting.</EmptyState>}
        </div>
      )}
    </div>
  );
}
