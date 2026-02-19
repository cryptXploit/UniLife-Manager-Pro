import React, { useState, useEffect } from 'react';
import api from '../../services/api';

const GroupMembers = ({ groupId, groupName, onClose }) => {
  const [members, setMembers] = useState({ 
    admins: [], 
    students: [], 
    all: [], 
    isCurrentUserAdmin: false,
    totalMembers: 0 
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [showAddMember, setShowAddMember] = useState(false);
  const [newMember, setNewMember] = useState({ userId: '', role: 'student' });

  useEffect(() => {
    fetchMembers();
  }, [groupId]);

  const fetchMembers = async () => {
    try {
      setLoading(true);
      setError('');
      console.log('Fetching members for group:', groupId); // Debug log
      
      const response = await api.get(`/groups/${groupId}/members`);
      console.log('Members response:', response.data); // Debug log
      
      if (response.data.success) {
        setMembers(response.data.members);
      }
    } catch (err) {
      console.error('Failed to fetch members:', err);
      setError(err.response?.data?.message || 'Failed to fetch members');
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    if (!window.confirm(`Are you sure you want to change this member's role to ${newRole}?`)) {
      return;
    }

    setProcessingId(userId);
    setError('');
    setSuccess('');

    try {
      const response = await api.put(`/groups/${groupId}/members/${userId}/role`, {
        role: newRole
      });
      
      if (response.data.success) {
        setSuccess('Role updated successfully');
        fetchMembers();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update role');
    } finally {
      setProcessingId(null);
    }
  };

  const handleRemoveMember = async (userId, userName) => {
    if (!window.confirm(`Are you sure you want to remove ${userName} from the group? This action cannot be undone.`)) {
      return;
    }

    setProcessingId(userId);
    setError('');
    setSuccess('');

    try {
      const response = await api.delete(`/groups/${groupId}/members/${userId}`);
      
      if (response.data.success) {
        setSuccess('Member removed successfully');
        fetchMembers();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove member');
    } finally {
      setProcessingId(null);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!newMember.userId) {
      setError('Please enter an email address');
      return;
    }

    setProcessingId('add');
    setError('');
    setSuccess('');

    try {
      const response = await api.post(`/groups/${groupId}/members`, {
        userId: newMember.userId,
        role: newMember.role
      });
      
      if (response.data.success) {
        setSuccess('Member added successfully');
        setShowAddMember(false);
        setNewMember({ userId: '', role: 'student' });
        fetchMembers();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add member');
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
        <div className="relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-lg bg-white">
          <div className="flex justify-center items-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-lg bg-white">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="text-xl font-semibold text-gray-800">
              Group Members - {groupName}
            </h3>
            <p className="text-sm text-gray-500 mt-1">
              Total Members: {members.totalMembers || members.all?.length || 0}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {error && (
          <div className="mb-4 bg-red-50 border-l-4 border-red-500 p-4 rounded">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {success && (
          <div className="mb-4 bg-green-50 border-l-4 border-green-500 p-4 rounded">
            <p className="text-sm text-green-700">{success}</p>
          </div>
        )}

        {/* Add Member Button - Only for admins */}
        {members.isCurrentUserAdmin && (
          <div className="mb-4">
            <button
              onClick={() => setShowAddMember(!showAddMember)}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors flex items-center space-x-2"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              <span>{showAddMember ? 'Cancel' : 'Add Member Directly'}</span>
            </button>
          </div>
        )}

        {/* Add Member Form */}
        {showAddMember && members.isCurrentUserAdmin && (
          <div className="mb-6 p-4 border border-indigo-200 rounded-lg bg-indigo-50">
            <h4 className="font-medium text-gray-800 mb-3">Add New Member</h4>
            <form onSubmit={handleAddMember} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  User Email
                </label>
                <input
                  type="email"
                  value={newMember.userId}
                  onChange={(e) => setNewMember({ ...newMember, userId: e.target.value })}
                  placeholder="Enter user email address"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Role
                </label>
                <select
                  value={newMember.role}
                  onChange={(e) => setNewMember({ ...newMember, role: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="student">Student</option>
                  <option value="teacher">Teacher</option>
                  <option value="cr">CR</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={processingId === 'add'}
                className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:bg-green-400"
              >
                {processingId === 'add' ? 'Adding...' : 'Add Member'}
              </button>
            </form>
          </div>
        )}

        {/* Members List */}
        <div className="space-y-6 max-h-[400px] overflow-y-auto pr-2">
          {/* Admins Section */}
          {members.admins && members.admins.length > 0 && (
            <div>
              <h4 className="text-sm font-medium text-gray-500 mb-2 uppercase tracking-wider">
                Administrators ({members.admins.length})
              </h4>
              <div className="space-y-2">
                {members.admins.map((member) => (
                  <div key={member.user._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="h-8 w-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 font-semibold text-xs">
                        {member.user.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-gray-800">{member.user.name}</p>
                        <p className="text-xs text-gray-500">{member.user.email}</p>
                        <span className="inline-block mt-1 text-xs px-2 py-0.5 bg-purple-100 text-purple-800 rounded-full">
                          {member.role.toUpperCase()}
                        </span>
                      </div>
                    </div>
                    {members.isCurrentUserAdmin && member.user._id !== members.currentUserRole?._id && (
                      <div className="flex space-x-2">
                        <select
                          value={member.role}
                          onChange={(e) => handleRoleChange(member.user._id, e.target.value)}
                          disabled={processingId === member.user._id}
                          className="text-xs border border-gray-300 rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="student">Student</option>
                          <option value="teacher">Teacher</option>
                          <option value="cr">CR</option>
                          <option value="admin">Admin</option>
                        </select>
                        <button
                          onClick={() => handleRemoveMember(member.user._id, member.user.name)}
                          disabled={processingId === member.user._id}
                          className="text-red-600 hover:text-red-800 p-1"
                          title="Remove member"
                        >
                          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Students Section */}
          {members.students && members.students.length > 0 && (
            <div>
              <h4 className="text-sm font-medium text-gray-500 mb-2 uppercase tracking-wider">
                Students ({members.students.length})
              </h4>
              <div className="space-y-2">
                {members.students.map((member) => (
                  <div key={member.user._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="h-8 w-8 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 font-semibold text-xs">
                        {member.user.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-gray-800">{member.user.name}</p>
                        <p className="text-xs text-gray-500">{member.user.email}</p>
                        <span className="inline-block mt-1 text-xs px-2 py-0.5 bg-gray-100 text-gray-800 rounded-full">
                          STUDENT
                        </span>
                      </div>
                    </div>
                    {members.isCurrentUserAdmin && (
                      <div className="flex space-x-2">
                        <select
                          value={member.role}
                          onChange={(e) => handleRoleChange(member.user._id, e.target.value)}
                          disabled={processingId === member.user._id}
                          className="text-xs border border-gray-300 rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="student">Student</option>
                          <option value="teacher">Teacher</option>
                          <option value="cr">CR</option>
                        </select>
                        <button
                          onClick={() => handleRemoveMember(member.user._id, member.user.name)}
                          disabled={processingId === member.user._id}
                          className="text-red-600 hover:text-red-800 p-1"
                          title="Remove member"
                        >
                          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {(!members.admins || members.admins.length === 0) && 
           (!members.students || members.students.length === 0) && (
            <p className="text-center text-gray-500 py-4">No members found</p>
          )}
        </div>

        {/* Close Button */}
        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default GroupMembers;