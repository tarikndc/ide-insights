import React from 'react';
import { Bell, Check, Inbox, Mail, AlertTriangle, Info, CheckCircle2, X, UserCheck } from 'lucide-react';
import { Notification } from '../types';

interface NotificationCenterProps {
  notifications: Notification[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  isOpen: boolean;
  onClose: () => void;
  onProfileClick?: () => void;
}

export default function NotificationCenter({
  notifications,
  onMarkRead,
  onMarkAllRead,
  isOpen,
  onClose,
  onProfileClick
}: NotificationCenterProps) {
  if (!isOpen) return null;

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="absolute right-0 mt-2 w-96 max-w-[calc(100vw-2rem)] bg-white rounded-xl shadow-2xl border border-gray-100 py-2 z-50 animate-in fade-in slide-in-from-top-3 duration-200">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-emerald-600" />
          <h3 className="font-semibold text-gray-800 text-sm">Notifications</h3>
          {unreadCount > 0 && (
            <span className="bg-emerald-50 text-emerald-700 text-xs px-2 py-0.5 rounded-full font-medium">
              {unreadCount} new
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              onClick={onMarkAllRead}
              className="text-xs text-gray-500 hover:text-emerald-600 font-medium cursor-pointer transition-colors"
            >
              Mark all as read
            </button>
          )}
          <button 
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 rounded-lg p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* List */}
      <div className="max-h-[350px] overflow-y-auto divide-y divide-gray-50">
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
            <Inbox className="w-10 h-10 text-gray-300 mb-2 stroke-[1.5]" />
            <p className="text-gray-500 text-sm font-medium">Your inbox is empty</p>
            <p className="text-gray-400 text-xs mt-1">Alerts about your requisitions appear here.</p>
          </div>
        ) : (
          notifications.map((n) => {
            if (n.id === 'profile-completion-reminder') {
              const match = n.title.match(/(\d+)%/);
              const percent = match ? parseInt(match[1]) : 0;
              return (
                <div 
                  key={n.id}
                  onClick={onProfileClick}
                  className="p-4 bg-amber-50/50 hover:bg-amber-50/80 border-b border-amber-100/55 transition-all cursor-pointer relative flex flex-col gap-2 group select-none"
                >
                  <div className="flex gap-3 items-start">
                    <div className="p-2 rounded-xl h-9 w-9 shrink-0 flex items-center justify-center bg-amber-100 text-[#f37021] border border-amber-200">
                      <UserCheck className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0 pr-2">
                      <div className="flex items-center justify-between gap-1">
                        <h4 className="font-extrabold text-[#004851] text-xs font-sans tracking-tight">
                          Identity Compliance: {percent}%
                        </h4>
                        <span className="bg-[#f37021] text-white text-[8px] font-bold font-mono px-1.5 py-0.5 rounded uppercase tracking-wider scale-90 origin-right">
                          Pending
                        </span>
                      </div>
                      <p className="text-slate-600 text-[11px] leading-relaxed font-sans">{n.message}</p>
                    </div>
                  </div>

                  {/* Progress bar inside notification */}
                  <div className="pl-12 pr-2 space-y-1">
                    <div className="flex justify-between text-[9px] font-mono text-slate-500 font-extrabold uppercase">
                      <span>Status: Incomplete</span>
                      <span>{percent}%</span>
                    </div>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden border border-slate-200/50">
                      <div 
                        className="bg-[#f37021] h-full rounded-full transition-all duration-500" 
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <div className="pt-1 flex justify-end">
                      <span className="text-[9.5px] font-extrabold font-mono text-[#004851] uppercase tracking-wider group-hover:underline flex items-center gap-1">
                        Complete Profile Details →
                      </span>
                    </div>
                  </div>
                </div>
              );
            }

            // Pick icon and colors based on notice title/content
            let Icon = Info;
            let iconColor = "text-blue-500 bg-blue-50";
            
            const lowerTitle = n.title.toLowerCase();
            const lowerMsg = n.message.toLowerCase();
            
            if (lowerTitle.includes('low stock') || lowerMsg.includes('drop')) {
              Icon = AlertTriangle;
              iconColor = "text-amber-600 bg-amber-50 border border-amber-200";
            } else if (lowerTitle.includes('approved') || lowerTitle.includes('issue')) {
              Icon = CheckCircle2;
              iconColor = "text-emerald-600 bg-emerald-50 border border-emerald-100";
            } else if (lowerTitle.includes('reject')) {
              Icon = X;
              iconColor = "text-rose-600 bg-rose-50 border border-rose-100";
            }

            return (
              <div 
                key={n.id} 
                className={`p-4 transition-colors relative flex gap-3 ${
                  n.read ? 'bg-white' : 'bg-emerald-50/20 hover:bg-emerald-50/40'
                }`}
              >
                <div className={`p-2 rounded-lg h-9 w-9 shrink-0 flex items-center justify-center ${iconColor}`}>
                  <Icon className="w-5 h-5" />
                </div>
                
                <div className="flex-1 min-w-0 pr-4">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <h4 className="font-semibold text-gray-800 text-sm truncate pr-2">
                      {n.title}
                    </h4>
                    {n.type === 'both' && (
                      <span className="inline-flex items-center gap-0.5 bg-gray-100 text-gray-600 text-[10px] px-1.5 py-0.5 rounded font-medium shrink-0">
                        <Mail className="w-2.5 h-2.5" /> Email Sent
                      </span>
                    )}
                  </div>
                  <p className="text-gray-600 text-xs leading-relaxed break-words">{n.message}</p>
                  <span className="text-[10px] text-gray-400 block mt-2 font-mono">
                    {new Date(n.date).toLocaleString()}
                  </span>
                </div>

                {!n.read && (
                  <button
                    onClick={() => onMarkRead(n.id)}
                    title="Mark as read"
                    className="absolute right-4 top-4 text-gray-400 hover:text-emerald-600 p-1 rounded-md hover:bg-gray-50 border border-transparent hover:border-gray-100 cursor-pointer transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
