import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import CreateNotice from './CreateNotice';
import NoticeCard from './NoticeCard';
import api from '../../services/api';

const NoticeBoard = ({ groupId, groupName }) => {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingNotice, setEditingNotice] = useState(null);
  const [filter, setFilter] = useState('all'); // all, pinned, urgent
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const { user } = useAuth();
  const { addNotification } = useNotifications();

  const isAdmin = user && ['admin', 'teacher', 'cr'].includes(user.role);

  useEffect(() => {
    fetchNotices();
  }, [groupId, page, filter]);

  const fetchNotices = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/notices/group/${groupId}`, {
        params: {
          page,
          limit: 20,
          pinned: filter === 'pinned' ? true : undefined
        }
      });

      if (response.data.success) {
        if (page === 1) {
          setNotices(response.data.notices);
        } else {
          setNotices(prev => [...prev, ...response.data.notices]);
        }
        setHasMore(response.data.notices.length === 20);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch notices');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNotice = async (noticeData) => {
  try {
    console.log('Creating notice with data:', noticeData);
    
    // Ensure groupId is included
    const dataToSend = {
      ...noticeData,
      groupId: groupId
    };

    const response = await api.post('/notices', dataToSend);
    console.log('Create notice response:', response.data);

    if (response.data.success) {
      setNotices(prev => [response.data.notice, ...prev]);
      setShowCreateForm(false);
      setError('');
      
      // Optional: Show success message
      alert('Notice posted successfully!');
    }
  } catch (err) {
    console.error('Failed to create notice:', err);
    console.error('Error response:', err.response?.data);
    
    // Show specific error message from server
    const errorMessage = err.response?.data?.message || 'Failed to create notice';
    setError(errorMessage);
    
    // Re-throw the error so CreateNotice knows submission failed
    throw new Error(errorMessage);
  }
};


  const handleUpdateNotice = async (noticeId, updatedData) => {
    try {
      const response = await api.put(`/notices/${noticeId}`, updatedData);

      if (response.data.success) {
        setNotices(prev =>
          prev.map(n => n._id === noticeId ? response.data.notice : n)
        );
        setEditingNotice(null);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update notice');
    }
  };

  const handleDeleteNotice = async (noticeId) => {
    if (!window.confirm('Are you sure you want to delete this notice?')) {
      return;
    }

    try {
      const response = await api.delete(`/notices/${noticeId}`);

      if (response.data.success) {
        setNotices(prev => prev.filter(n => n._id !== noticeId));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete notice');
    }
  };

  const handleMarkAsViewed = async (noticeId) => {
    try {
      await api.post(`/notices/${noticeId}/view`);
    } catch (err) {
      console.error('Failed to mark as viewed:', err);
    }
  };

  const loadMore = () => {
    if (hasMore && !loading) {
      setPage(prev => prev + 1);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-semibold text-gray-800">Notice Board</h2>
          <p className="text-sm text-gray-500 mt-1">{groupName}</p>
        </div>
        {isAdmin && (
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors flex items-center space-x-2"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            <span>Post Notice</span>
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          {['all', 'pinned', 'urgent'].map((filterType) => (
            <button
              key={filterType}
              onClick={() => {
                setFilter(filterType);
                setPage(1);
              }}
              className={`py-2 px-1 border-b-2 font-medium text-sm capitalize ${
                filter === filterType
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {filterType}
            </button>
          ))}
        </nav>
      </div>

      {/* Create Notice Form */}
      // In the render section where you use CreateNotice:
{showCreateForm && (
  <div className="mb-6">
    <CreateNotice
      onSubmit={handleCreateNotice}
      onCancel={() => setShowCreateForm(false)}
      groupId={groupId} // Make sure this is passed
    />
  </div>
)}

// Also in the edit modal:
{editingNotice && (
  <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
    <div className="relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-lg bg-white">
      <h3 className="text-lg font-medium text-gray-900 mb-4">Edit Notice</h3>
      <CreateNotice
        initialData={editingNotice}
        onSubmit={(data) => handleUpdateNotice(editingNotice._id, data)}
        onCancel={() => setEditingNotice(null)}
        groupId={groupId} // Add this
        isEdit
      />
    </div>
  </div>
)}
    </div>
  );
};

export default NoticeBoard;