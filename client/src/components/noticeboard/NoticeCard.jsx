import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

const NoticeCard = ({ notice, isAdmin, onEdit, onDelete, onView }) => {
  const [expanded, setExpanded] = useState(false);
  const { user } = useAuth();

  const hasViewed = notice.views?.some(v => v.user?._id === user?.id);

  const getPriorityColor = (priority) => {
    switch(priority) {
      case 'urgent':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'high':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default:
        return 'bg-green-100 text-green-800 border-green-200';
    }
  };

  const getPriorityIcon = (priority) => {
    switch(priority) {
      case 'urgent':
        return (
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        );
      case 'high':
        return (
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 10l7-7m0 0l7 7m-7-7v18" />
          </svg>
        );
      case 'medium':
        return (
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
        );
      default:
        return (
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const isCreator = notice.createdBy?._id === user?.id;

  return (
    <div 
      className={`border rounded-lg p-4 transition-shadow hover:shadow-md ${
        notice.isPinned ? 'border-indigo-300 bg-indigo-50' : 'border-gray-200'
      } ${!hasViewed ? 'border-l-4 border-l-blue-500' : ''}`}
      onClick={() => {
        if (!hasViewed && onView) {
          onView();
        }
      }}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center space-x-3 flex-1">
          {/* Priority Badge */}
          <div className={`flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(notice.priority)}`}>
            {getPriorityIcon(notice.priority)}
            <span className="capitalize">{notice.priority}</span>
          </div>

          {/* Pinned Badge */}
          {notice.isPinned && (
            <div className="flex items-center space-x-1 px-2 py-1 bg-indigo-100 text-indigo-800 rounded-full text-xs font-medium">
              <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                <path d="M5 5a2 2 0 012-2h6a2 2 0 012 2v2l3 3-3 3v2a2 2 0 01-2 2H7a2 2 0 01-2-2v-2l-3-3 3-3V5z" />
              </svg>
              <span>Pinned</span>
            </div>
          )}

          {/* Unread Indicator */}
          {!hasViewed && (
            <span className="text-xs text-blue-600 font-medium">New</span>
          )}
        </div>

        {/* Actions */}
        {(isAdmin || isCreator) && (
          <div className="flex items-center space-x-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              className="p-1 text-gray-500 hover:text-indigo-600 rounded-full hover:bg-indigo-50 transition-colors"
              title="Edit"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="p-1 text-gray-500 hover:text-red-600 rounded-full hover:bg-red-50 transition-colors"
              title="Delete"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        )}
      </div>

      {/* Title */}
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{notice.title}</h3>

      {/* Content */}
      <div className={`text-gray-700 mb-3 ${!expanded ? 'line-clamp-3' : ''}`}>
        {notice.content}
      </div>

      {/* Read More/Less */}
      {notice.content.length > 200 && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setExpanded(!expanded);
          }}
          className="text-sm text-indigo-600 hover:text-indigo-800 font-medium mb-3"
        >
          {expanded ? 'Show Less' : 'Read More'}
        </button>
      )}

      {/* Attachments */}
      {notice.attachments && notice.attachments.length > 0 && (
        <div className="mt-3 space-y-2">
          <p className="text-sm font-medium text-gray-700">Attachments:</p>
          {notice.attachments.map((file, index) => (
            <a
              key={index}
              href={file.fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-2 p-2 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              onClick={(e) => e.stopPropagation()}
            >
              <svg className="h-4 w-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
              </svg>
              <span className="text-sm text-gray-600">{file.fileName}</span>
            </a>
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="mt-4 flex items-center justify-between text-xs text-gray-500">
        <div className="flex items-center space-x-4">
          <span>Posted by {notice.createdBy?.name}</span>
          <span>{formatDate(notice.createdAt)}</span>
        </div>
        <div className="flex items-center space-x-2">
          <span>{notice.views?.length || 0} views</span>
          {notice.expiresAt && (
            <span>Expires: {new Date(notice.expiresAt).toLocaleDateString()}</span>
          )}
        </div>
      </div>
    </div>
  );
};

export default NoticeCard;