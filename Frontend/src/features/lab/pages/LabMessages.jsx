import React, { useState, useEffect } from 'react';
import { 
  MessageSquare, Inbox, Send, Plus, ArrowLeft, Trash2, Reply, Search, Loader2, Circle, ArrowRight
} from 'lucide-react';
import Swal from 'sweetalert2';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { Link } from 'react-router-dom';
import { 
  getInbox, getSentMessages, getUnreadMessageCount, getMessageById, getMessageThread, sendMessage, deleteMessage, getColleagues, getLabProfile
} from '../services/labService';

function LabMessages() {
  const [currentTechId, setCurrentTechId] = useState('');
  const [currentTechPic, setCurrentTechPic] = useState('');
  const [activeTab, setActiveTab] = useState('inbox'); // 'inbox' or 'sent'
  const [view, setView] = useState('list'); // 'list', 'thread', 'compose'
  const [messages, setMessages] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [thread, setThread] = useState([]);
  const [replyBody, setReplyBody] = useState('');
  const [colleagues, setColleagues] = useState([]);

  const colleaguePics = React.useMemo(() => {
    const map = {};
    colleagues.forEach(c => {
      if (c.username && c.profilePic) {
        map[c.username] = c.profilePic;
      }
    });
    return map;
  }, [colleagues]);

  // Form states for Compose
  const [composeTo, setComposeTo] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeMessage, setComposeMessage] = useState('');
  const [errors, setErrors] = useState({});

  // Loading states
  const [loadingList, setLoadingList] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [sendingReply, setSendingReply] = useState(false);
  const [sendingCompose, setSendingCompose] = useState(false);

  // Fetch technician profile on mount to get current user identifier
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await getLabProfile();
        setCurrentTechId(data.labTechId || '');
        setCurrentTechPic(data.profilePic || '');
      } catch (err) {
        console.error("Error fetching lab profile for messages:", err);
      }
    };
    fetchProfile();
  }, []);

  // Fetch inbox or sent messages
  const fetchMessages = async () => {
    setLoadingList(true);
    try {
      if (activeTab === 'inbox') {
        const list = await getInbox();
        setMessages(list);
      } else {
        const list = await getSentMessages();
        setMessages(list);
      }
    } catch (err) {
      console.error("Error fetching messages:", err);
    } finally {
      setLoadingList(false);
    }
  };

  // Fetch unread count for UI sync
  const fetchUnreadCount = async () => {
    try {
      const data = await getUnreadMessageCount();
      setUnreadCount(data.count || 0);
    } catch (err) {
      console.error("Error fetching unread count:", err);
    }
  };

  // Fetch colleagues on mount for Compose list
  useEffect(() => {
    const fetchColleaguesList = async () => {
      try {
        const list = await getColleagues();
        setColleagues(list);
      } catch (err) {
        console.error("Error fetching colleagues:", err);
      }
    };
    fetchColleaguesList();
    fetchUnreadCount();
  }, []);

  const fetchMessagesQuietly = async () => {
    try {
      if (activeTab === 'inbox') {
        const list = await getInbox();
        setMessages(list);
      } else {
        const list = await getSentMessages();
        setMessages(list);
      }
    } catch (err) {
      console.error("Quiet error fetching messages:", err);
    }
  };

  const fetchThreadQuietly = async () => {
    if (!selectedMessage) return;
    try {
      const rootId = selectedMessage.parentMessageId || selectedMessage.id;
      const list = await getMessageThread(rootId);
      setThread(list);
    } catch (err) {
      console.error("Quiet error fetching thread:", err);
    }
  };

  // Reload messages when tab changes
  useEffect(() => {
    fetchMessages();
  }, [activeTab]);

  // Set up periodic polling for real-time messages & replies
  useEffect(() => {
    const interval = setInterval(() => {
      fetchMessagesQuietly();
      fetchThreadQuietly();
      fetchUnreadCount();
    }, 5000); // Poll every 5 seconds for a fast, responsive chat feel

    return () => {
      clearInterval(interval);
    };
  }, [activeTab, selectedMessage]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setView('list');
    setSelectedMessage(null);
  };

  const handleSelectMessage = async (msg) => {
    setLoadingThread(true);
    setView('thread');
    setSelectedMessage(msg);
    try {
      // Fetch full message details, marking it read if needed
      const detailed = await getMessageById(msg.id);
      setSelectedMessage(detailed);

      // Load whole thread
      const parentId = detailed.parentMessageId || detailed.id;
      const list = await getMessageThread(parentId);
      setThread(list);

      // Reset locally in list and unread badge count
      if (activeTab === 'inbox' && !msg.isRead) {
        fetchUnreadCount();
        setMessages(prev => prev.map(m => m.id === msg.id ? { ...m, isRead: true } : m));
        // Sync Sidebar unread count instantly
        window.dispatchEvent(new Event('labUnreadMessageCountUpdated'));
      }
    } catch (err) {
      console.error("Error loading thread details:", err);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Failed to retrieve message thread.'
      });
    } finally {
      setLoadingThread(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedMessage) return;
    const result = await Swal.fire({
      title: 'Delete this message?',
      text: 'This message will be removed from your view.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#061E8A',
      confirmButtonText: 'Yes, delete it'
    });

    if (result.isConfirmed) {
      try {
        await deleteMessage(selectedMessage.id);
        Swal.fire({
          icon: 'success',
          title: 'Deleted!',
          text: 'Message has been deleted.',
          showConfirmButton: false,
          timer: 1500
        });
        setSelectedMessage(null);
        setView('list');
        fetchMessages();
        fetchUnreadCount();
        window.dispatchEvent(new Event('labUnreadMessageCountUpdated'));
      } catch (err) {
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: 'Failed to delete the message.'
        });
      }
    }
  };

  const handleReplySubmit = async (e) => {
    e.preventDefault();
    if (!replyBody.trim() || !selectedMessage) return;

    setSendingReply(true);
    try {
      const originalSender = selectedMessage.senderUsername === currentTechId 
        ? selectedMessage.receiverUsername 
        : selectedMessage.senderUsername;
      const rootId = selectedMessage.parentMessageId || selectedMessage.id;
      
      const payload = {
        receiverUsername: originalSender,
        subject: selectedMessage.subject.startsWith('Re: ') ? selectedMessage.subject : 'Re: ' + selectedMessage.subject,
        body: replyBody.trim(),
        parentMessageId: rootId
      };

      const newMsg = await sendMessage(payload);
      setThread(prev => [...prev, newMsg]);
      setReplyBody('');
      
      // Update sidebar
      window.dispatchEvent(new Event('labUnreadMessageCountUpdated'));
    } catch (err) {
      console.error("Error sending reply:", err);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Failed to submit reply.'
      });
    } finally {
      setSendingReply(false);
    }
  };

  const handleComposeSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!composeTo) newErrors.to = 'Recipient is required';
    if (!composeMessage.trim()) newErrors.message = 'Message body is required';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setSendingCompose(true);
    try {
      const payload = {
        receiverUsername: composeTo,
        subject: composeSubject.trim() || null,
        body: composeMessage.trim(),
        parentMessageId: null
      };

      await sendMessage(payload);

      Swal.fire({
        icon: 'success',
        title: 'Message sent!',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000
      });

      // Clear fields
      setComposeTo('');
      setComposeSubject('');
      setComposeMessage('');
      setErrors({});

      // Set active tab to Sent and reload list
      setActiveTab('sent');
      setView('list');
      fetchMessages();

      // Update sidebar
      window.dispatchEvent(new Event('labUnreadMessageCountUpdated'));
    } catch (err) {
      console.error("Error sending compose message:", err);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: err.response?.data?.message || 'Failed to send message.'
      });
    } finally {
      setSendingCompose(false);
    }
  };

  const formatTimeAgo = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  // Filter messages based on search query
  const filteredMessages = messages.filter((msg) => {
    const name = activeTab === 'inbox' ? (msg.senderName || '') : (msg.receiverName || '');
    const subject = msg.subject || '';
    const query = searchQuery.toLowerCase();
    return (
      name.toLowerCase().includes(query) ||
      subject.toLowerCase().includes(query)
    );
  });

  return (
    <div className="flex flex-col h-screen bg-[#F8F9FB] font-['Poppins',sans-serif]">
      <Navbar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-auto p-8 flex flex-col">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-xs text-gray-400 font-medium mb-3">
            <Link to="/lab/dashboard" className="hover:text-[#061E8A] transition-colors">Dashboard</Link>
            <span>›</span>
            <span className="text-gray-600 font-semibold">Messages</span>
          </div>

          {/* Header */}
          <div className="flex items-center justify-between shrink-0 mb-6">
            <div>
              <h1 className="text-2xl font-extrabold text-[#061E8A] tracking-tight flex items-center gap-2">
                <MessageSquare className="text-[#061E8A]" size={26} />
                Messages
              </h1>
              <p className="text-sm text-gray-400 font-medium mt-0.5">
                Internal communication with doctors and hospital staff
              </p>
            </div>
            {view !== 'compose' && (
              <button
                onClick={() => { setView('compose'); setSelectedMessage(null); }}
                className="bg-[#061E8A] hover:bg-[#041357] text-white rounded-xl font-bold text-sm px-5 py-2.5 flex items-center gap-2 transition-all shadow-sm"
              >
                <Plus size={16} />
                New Message
              </button>
            )}
          </div>

          {/* Dual Panel Body */}
          <div className="flex flex-1 gap-6 overflow-hidden h-[calc(100vh-210px)]">
            
            {/* Left Panel */}
            <div className="w-[280px] flex flex-col gap-4 h-full shrink-0">
              
              {/* Tab Navigation */}
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => handleTabChange('inbox')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-[13px] transition-all ${
                    activeTab === 'inbox' ? 'bg-[#061E8A] text-white shadow-md' : 'bg-white text-gray-500 hover:bg-gray-50 border border-gray-100'
                  }`}
                >
                  <Inbox size={16} />
                  Inbox
                </button>
                <button
                  onClick={() => handleTabChange('sent')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-[13px] transition-all ${
                    activeTab === 'sent' ? 'bg-[#061E8A] text-white shadow-md' : 'bg-white text-gray-500 hover:bg-gray-50 border border-gray-100'
                  }`}
                >
                  <Send size={16} />
                  Sent
                </button>
              </div>

              {/* Search Bar */}
              <div className="relative shrink-0">
                <input
                  type="text"
                  placeholder="Search messages..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl shadow-sm focus:ring-2 focus:ring-[#061E8A] focus:border-transparent outline-none transition-all text-xs"
                />
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              </div>

              {/* Messages List Area */}
              <div className="flex-1 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-y-auto p-2">
                {loadingList ? (
                  <div className="flex items-center justify-center h-48">
                    <Loader2 className="animate-spin text-[#061E8A]" size={28} />
                  </div>
                ) : filteredMessages.length > 0 ? (
                  <div className="space-y-1">
                    {filteredMessages.map((msg) => {
                      const isUnread = activeTab === 'inbox' && !msg.isRead;
                      const nameToShow = activeTab === 'inbox' ? msg.senderName : msg.receiverName;
                      const isSelected = selectedMessage && selectedMessage.id === msg.id;

                      return (
                        <div
                          key={msg.id}
                          onClick={() => handleSelectMessage(msg)}
                          className={`flex gap-3 p-3.5 rounded-xl cursor-pointer transition-all hover:bg-blue-50/40 border-b border-gray-55 last:border-b-0 relative ${
                            isSelected ? 'bg-blue-50/70 border border-blue-100/50' : 'border border-transparent'
                          } ${isUnread ? 'border-l-4 border-l-[#061E8A]' : 'border-l-4 border-l-transparent'}`}
                        >
                          <div className="w-8 h-8 rounded-full shrink-0 overflow-hidden border border-blue-100/60 shadow-inner flex items-center justify-center">
                            {colleaguePics[activeTab === 'inbox' ? msg.senderUsername : msg.receiverUsername] ? (
                              <img 
                                src={colleaguePics[activeTab === 'inbox' ? msg.senderUsername : msg.receiverUsername]} 
                                alt={nameToShow} 
                                className="w-full h-full object-cover" 
                              />
                            ) : (
                              <div className="w-full h-full bg-blue-50 text-[#061E8A] flex items-center justify-center font-bold text-[13px] uppercase">
                                {nameToShow ? nameToShow.charAt(0) : '?'}
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-1 mb-0.5">
                              <span className={`text-[13px] truncate flex-1 ${isUnread ? 'font-bold text-gray-900' : 'font-semibold text-gray-700'}`}>
                                {nameToShow}
                              </span>
                              <span className="text-[9px] text-gray-400 font-medium shrink-0 pt-0.5">
                                {formatTimeAgo(msg.sentAt)}
                              </span>
                            </div>
                            <div className={`text-[11.5px] truncate mb-0.5 ${isUnread ? 'font-bold text-gray-800' : 'font-medium text-gray-500'}`}>
                              {msg.subject || '(No Subject)'}
                            </div>
                            <div className="text-[11px] text-gray-400 truncate leading-snug pr-4">
                              {msg.body}
                            </div>
                          </div>
                          {isUnread && (
                            <div className="absolute bottom-4 right-3">
                              <Circle className="fill-[#061E8A] text-[#061E8A]" size={6} />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-48 text-center text-gray-400 p-4 gap-2">
                    <MessageSquare size={36} className="text-gray-300 animate-pulse" />
                    <span className="text-xs font-semibold">
                      {activeTab === 'inbox' ? 'No messages in your inbox' : 'No sent messages'}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Right Panel */}
            <div className="flex-1 flex flex-col h-full bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              
              {view === 'list' && (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-8 gap-4">
                  <MessageSquare size={96} className="text-[#061E8A]/10" />
                  <p className="text-sm font-semibold text-gray-400">Select a message to read</p>
                </div>
              )}

              {view === 'thread' && selectedMessage && (
                <div className="flex-1 flex flex-col h-full overflow-hidden">
                  {/* Thread Header */}
                  <div className="flex items-center justify-between p-4 border-b border-gray-100 bg-gray-50/50 shrink-0">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => { setView('list'); setSelectedMessage(null); }}
                        className="flex items-center gap-1.5 text-gray-500 hover:text-gray-900 transition-colors text-xs font-bold"
                      >
                        <ArrowLeft size={16} />
                        Back
                      </button>
                      <div className="h-4 w-[1px] bg-gray-200"></div>
                      <div>
                        <h3 className="text-sm font-bold text-gray-800 leading-tight">
                          {selectedMessage.subject || '(No Subject)'}
                        </h3>
                        <div className="flex items-center gap-1 text-[11px] text-gray-400 font-medium mt-0.5">
                          <span>{selectedMessage.senderName}</span>
                          <ArrowRight size={10} className="text-gray-300 shrink-0" />
                          <span>{selectedMessage.receiverName}</span>
                          <span className="mx-1">•</span>
                          <span>{new Date(selectedMessage.sentAt).toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                    
                    <button
                      onClick={handleDelete}
                      className="p-2 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors"
                      title="Delete message"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  {/* Thread body */}
                  <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50/30">
                    {loadingThread ? (
                      <div className="flex items-center justify-center py-20">
                        <Loader2 className="animate-spin text-[#061E8A]" size={28} />
                      </div>
                    ) : (
                      thread.map((tMsg) => {
                        const isMine = tMsg.senderUsername === currentTechId;
                        const bubblePic = isMine ? currentTechPic : colleaguePics[tMsg.senderUsername];
                        const initials = isMine ? 'Y' : (tMsg.senderName ? tMsg.senderName.charAt(0) : '?');

                        return (
                          <div key={tMsg.id} className={`flex gap-3 max-w-[80%] ${isMine ? 'ml-auto flex-row-reverse' : 'mr-auto flex-row'}`}>
                            {/* Circular photo */}
                            <div className="w-8 h-8 rounded-full shrink-0 overflow-hidden border border-gray-200 shadow-inner flex items-center justify-center mt-1">
                              {bubblePic ? (
                                <img src={bubblePic} alt="avatar" className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full bg-blue-50 text-[#061E8A] flex items-center justify-center font-bold text-[12px] uppercase">
                                  {initials}
                                </div>
                              )}
                            </div>
                            
                            {/* Text content */}
                            <div className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                              <span className="text-[10px] text-gray-400 font-semibold mb-1 px-1">
                                {isMine ? 'You' : tMsg.senderName}
                              </span>
                              <div
                                className={`px-4 py-3 shadow-sm ${
                                  isMine
                                    ? 'bg-[#061E8A] text-white rounded-2xl rounded-tr-sm'
                                    : 'bg-white text-gray-800 border border-gray-150 rounded-2xl rounded-tl-sm'
                                } text-xs leading-relaxed whitespace-pre-wrap`}
                              >
                                {tMsg.body}
                              </div>
                              <span className="text-[8px] text-gray-400 font-semibold mt-1 px-1">
                                {new Date(tMsg.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Reply container */}
                  <div className="p-4 border-t border-gray-100 bg-white shrink-0">
                    <form onSubmit={handleReplySubmit} className="flex gap-3 items-end">
                      <textarea
                        rows={2}
                        value={replyBody}
                        onChange={(e) => setReplyBody(e.target.value)}
                        placeholder="Write a reply..."
                        className="flex-1 bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-xs outline-none focus:ring-2 focus:ring-[#061E8A]/20 focus:border-[#061E8A] resize-none"
                      ></textarea>
                      <button
                        type="submit"
                        disabled={!replyBody.trim() || sendingReply}
                        className="bg-[#061E8A] hover:bg-[#041357] disabled:opacity-50 text-white rounded-xl font-bold text-xs px-4 py-3 flex items-center gap-1.5 transition-all shrink-0 shadow-sm h-fit"
                      >
                        {sendingReply ? <Loader2 className="animate-spin" size={14} /> : <Reply size={14} />}
                        Reply
                      </button>
                    </form>
                  </div>
                </div>
              )}

              {view === 'compose' && (
                <div className="flex-1 flex flex-col h-full overflow-hidden p-6">
                  <div className="flex items-center gap-3 mb-6 shrink-0 border-b border-gray-100 pb-4">
                    <button
                      type="button"
                      onClick={() => setView('list')}
                      className="flex items-center gap-1 text-gray-500 hover:text-gray-900 transition-colors text-xs font-bold"
                    >
                      <ArrowLeft size={16} />
                      Back to Inbox
                    </button>
                    <div className="h-4 w-[1px] bg-gray-200"></div>
                    <h3 className="text-sm font-black text-gray-800 flex items-center gap-1.5 uppercase tracking-wider">
                      <Plus size={16} className="text-[#061E8A]" />
                      New Message
                    </h3>
                  </div>

                  <form onSubmit={handleComposeSubmit} className="flex-1 flex flex-col gap-4 overflow-y-auto pr-1">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-bold text-gray-600 uppercase tracking-wider">To *</label>
                      <select
                        value={composeTo}
                        onChange={(e) => {
                          setComposeTo(e.target.value);
                          if (e.target.value) setErrors(prev => ({ ...prev, to: null }));
                        }}
                        className={`bg-white border-2 rounded-xl px-4 py-3 text-[13px] font-medium outline-none transition-all shadow-sm ${
                          errors.to ? 'border-red-400 focus:border-red-500' : 'border-[#061E8A]/20 focus:border-[#061E8A]'
                        }`}
                      >
                        <option value="">Select recipient...</option>
                        {colleagues.map((c) => (
                          <option key={c.username} value={c.username}>
                            {c.name} ({c.labTechId})
                          </option>
                        ))}
                      </select>
                      {errors.to && <span className="text-xs text-red-500 font-semibold pl-1">{errors.to}</span>}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-bold text-gray-600 uppercase tracking-wider">Subject</label>
                      <input
                        type="text"
                        placeholder="Message subject..."
                        value={composeSubject}
                        onChange={(e) => setComposeSubject(e.target.value)}
                        className="bg-white border-2 border-[#061E8A]/20 focus:border-[#061E8A] rounded-xl px-4 py-3 text-[13px] font-medium outline-none transition-all shadow-sm"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5 flex-1 min-h-[180px]">
                      <label className="text-[11px] font-bold text-gray-600 uppercase tracking-wider">Message *</label>
                      <textarea
                        placeholder="Write your message here..."
                        value={composeMessage}
                        onChange={(e) => {
                          setComposeMessage(e.target.value);
                          if (e.target.value.trim()) setErrors(prev => ({ ...prev, message: null }));
                        }}
                        maxLength={2000}
                        rows={6}
                        className={`flex-1 bg-white border-2 rounded-xl px-4 py-3 text-[13px] font-medium outline-none transition-all shadow-sm resize-none ${
                          errors.message ? 'border-red-400 focus:border-red-500' : 'border-[#061E8A]/20 focus:border-[#061E8A]'
                        }`}
                      ></textarea>
                      <div className="flex justify-between items-center text-[10px] text-gray-400 font-semibold px-1 shrink-0">
                        <span>{errors.message && <span className="text-xs text-red-500 font-semibold">{errors.message}</span>}</span>
                        <span>{composeMessage.length}/2000</span>
                      </div>
                    </div>

                    <div className="flex gap-4 mt-2 shrink-0">
                      <button
                        type="submit"
                        disabled={sendingCompose}
                        className="flex-1 bg-[#061E8A] hover:bg-[#041357] disabled:opacity-50 text-white rounded-xl font-bold text-sm py-3.5 flex items-center justify-center gap-2 transition-all shadow-md"
                      >
                        {sendingCompose ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />}
                        Send Message
                      </button>
                      <button
                        type="button"
                        onClick={() => setView('list')}
                        className="px-6 py-3.5 border border-gray-200 hover:bg-gray-50 text-gray-500 rounded-xl font-bold text-sm transition-all"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default LabMessages;
