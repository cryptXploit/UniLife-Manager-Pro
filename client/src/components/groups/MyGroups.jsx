import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import GroupMembers from './GroupMembers';
import api from '../../services/api';

const MyGroups = ({ onViewNotices }) => {
  const [myGroups, setMyGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [showMembers, setShowMembers] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuth();

  useEffect(() => {
    fetchMyGroups();
  }, []);

  const fetchMyGroups = async () => {
    try {
      setLoading(true);
      setError('');
      console.log('Fetching groups for user:', user?.email); // Debug log
      
      const response = await api.get('/groups/my-groups');
      console.log('My groups response:', response.data); // Debug log
      
      if (response.data.success) {
        setMyGroups(response.data.groups);
      }
    } catch (error) {
      console.error('Failed to fetch groups:', error);
      setError(error.response?.data?.message || 'Failed to fetch groups');
    } finally {
      setLoading(false);
    }
  };

  const handleViewMembers = (group) => {
    setSelectedGroup(group);
    setShowMembers(true);
  };

  const getRoleBadgeColor = (role) => {
    switch(role) {
      case 'admin':
        return 'bg-purple-100 text-purple-800';
      case 'teacher':
        return 'bg-blue-100 text-blue-800';
      case 'cr':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getRoleDisplayName = (role) => {
    switch(role) {
      case 'admin':
        return 'Admin';
      case 'teacher':
        return 'Teacher';
      case 'cr':
        return 'CR';
      default:
        return 'Student';
    }
  };

  const getMemberCount = (group) => {
    return group.members?.length || 0;
  };

  return (
    <>
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-800">My Groups</h2>
          <button
            onClick={fetchMyGroups}
            className="p-2 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded-full transition-colors"
            title="Refresh"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>

        {error && (
          <div className="mb-4 bg-red-50 border-l-4 border-red-500 p-4 rounded">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          </div>
        ) : myGroups.length === 0 ? (
          <div className="text-center py-12">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <h3 className="mt-4 text-lg font-medium text-gray-900">No Groups Found</h3>
            <p className="mt-2 text-sm text-gray-500">
              You haven't joined any groups yet. Create a new group or request to join an existing one.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {myGroups.map((item, index) => {
              const group = item.group;
              const memberCount = getMemberCount(group);
              
              return (
                <div
                  key={index}
                  className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <h3 className="font-medium text-gray-800">{group.name}</h3>
                        {group.createdBy === user?.id && (
                          <span className="text-xs px-2 py-0.5 bg-purple-100 text-purple-800 rounded-full">
                            Creator
                          </span>
                        )}
                      </div>
                      
                      {group.description && (
                        <p className="text-sm text-gray-600 mt-1">{group.description}</p>
                      )}
                      
                      <div className="flex items-center mt-3 space-x-4">
                        <div className="flex items-center space-x-1">
                          <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                          </svg>
                          <span className="text-xs text-gray-500">
                            {memberCount} {memberCount === 1 ? 'member' : 'members'}
                          </span>
                        </div>
                        
                        <span className={`text-xs px-2 py-1 rounded-full ${getRoleBadgeColor(item.role)}`}>
                          Your role: {getRoleDisplayName(item.role)}
                        </span>
                      </div>

                      {/* Preview of members (first 3) */}
                      {group.members && group.members.length > 0 && (
                        <div className="mt-3 flex items-center">
                          <div className="flex -space-x-2">
                            {group.members.slice(0, 3).map((member, idx) => (
                              <div
                                key={idx}
                                className="h-6 w-6 rounded-full bg-indigo-100 border-2 border-white flex items-center justify-center text-xs font-medium text-indigo-600"
                                title={member.user?.name || 'Member'}
                              >
                                {member.user?.name?.charAt(0).toUpperCase() || 'U'}
                              </div>
                            ))}
                          </div>
                          {group.members.length > 3 && (
                            <span className="ml-2 text-xs text-gray-500">
                              +{group.members.length - 3} more
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => handleViewMembers(group)}
                      className="px-3 py-1 text-sm text-indigo-600 hover:text-indigo-800 border border-indigo-600 rounded-lg hover:bg-indigo-50 transition-colors flex items-center space-x-1"
    >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                        </svg>
                        <span>Manage Members</span>
                    </button>

                    <button
      onClick={() => onViewNotices(group)}
      className="px-3 py-1 text-sm text-green-600 hover:text-green-800 border border-green-600 rounded-lg hover:bg-green-50 transition-colors flex items-center space-x-1"
    >
      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
      </svg>
      <span>Notice Board</span>
    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Group Members Modal */}
      {showMembers && selectedGroup && (
        <GroupMembers
          groupId={selectedGroup._id}
          groupName={selectedGroup.name}
          onClose={() => {
            setShowMembers(false);
            setSelectedGroup(null);
            fetchMyGroups(); // Refresh to update member counts
          }}
        />
      )}
    </>
  );
};

export default MyGroups;