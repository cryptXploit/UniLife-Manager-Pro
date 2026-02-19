import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const RequestsApproval = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [selectedRole, setSelectedRole] = useState({});
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [filter, setFilter] = useState('all'); // 'all', 'pending', 'approved', 'rejected'
  const { user } = useAuth();

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await api.get('/groups/join-requests');
      if (response.data.success) {
        setRequests(response.data.requests);
      }
    } catch (err) {
      console.error('Failed to fetch requests:', err);
      setError(err.response?.data?.message || 'Failed to fetch requests');
    } finally {
      setLoading(false);
    }
  };

  const confirmAction = (requestId, status) => {
    const request = requests.find(r => r._id === requestId);
    const actionType = status === 'approved' ? 'approve' : 'reject';
    const roleToAssign = selectedRole[requestId] || request?.requestedRole || 'student';
    
    setPendingAction({
      requestId,
      status,
      userName: request?.user.name,
      groupName: request?.group.name,
      roleToAssign: status === 'approved' ? roleToAssign : null
    });
    setShowConfirmModal(true);
  };

  const handleConfirmedAction = async () => {
    if (!pendingAction) return;

    const { requestId, status, roleToAssign } = pendingAction;
    
    setProcessingId(requestId);
    setError('');
    setShowConfirmModal(false);

    try {
      const response = await api.put(`/groups/join-request/${requestId}`, { 
        status,
        assignRole: roleToAssign 
      });
      
      if (response.data.success) {
        setRequests(requests.filter(req => req._id !== requestId));
      }
    } catch (err) {
      setError(err.response?.data?.message || `Failed to ${status} request`);
    } finally {
      setProcessingId(null);
      setPendingAction(null);
    }
  };

  const handleRoleChange = (requestId, role) => {
    setSelectedRole({
      ...selectedRole,
      [requestId]: role
    });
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

  const getStatusBadgeColor = (status) => {
    switch(status) {
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  const filteredRequests = requests.filter(req => {
    if (filter === 'all') return true;
    return req.status === filter;
  });

  // Only show for admins
  if (!user || !['admin', 'teacher', 'cr'].includes(user.role)) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="text-center py-12">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          <h3 className="mt-4 text-lg font-medium text-gray-900">Access Restricted</h3>
          <p className="mt-2 text-sm text-gray-500">You don't have permission to view this page.</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="bg-white rounded-xl shadow-lg p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-semibold text-gray-800">Requests Approval</h2>
            <p className="text-sm text-gray-500 mt-1">
              Approve or reject join requests from users
            </p>
          </div>
          <button 
            onClick={fetchRequests}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors flex items-center space-x-2"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span>Refresh</span>
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="border-b border-gray-200 mb-6">
          <nav className="-mb-px flex space-x-8">
            {['all', 'pending', 'approved', 'rejected'].map((filterType) => (
              <button
                key={filterType}
                onClick={() => setFilter(filterType)}
                className={`py-2 px-1 border-b-2 font-medium text-sm capitalize ${
                  filter === filterType
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {filterType}
                {filterType === 'pending' && requests.filter(r => r.status === 'pending').length > 0 && (
                  <span className="ml-2 bg-red-100 text-red-600 px-2 py-0.5 rounded-full text-xs">
                    {requests.filter(r => r.status === 'pending').length}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>
        
        {error && (
          <div className="mb-4 bg-red-50 border-l-4 border-red-500 p-4 rounded">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="text-center py-12">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
            </svg>
            <h3 className="mt-4 text-lg font-medium text-gray-900">No requests found</h3>
            <p className="mt-2 text-sm text-gray-500">
              {filter === 'all' 
                ? "There are no join requests to display." 
                : `No ${filter} requests found.`}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredRequests.map((request) => (
              <div
                key={request._id}
                className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow bg-white"
              >
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                  {/* User Info */}
                  <div className="flex-1">
                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0">
                        <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-semibold text-lg">
                          {request.user.name.charAt(0).toUpperCase()}
                        </div>
                      </div>
                      <div className="flex-1">
                        <h4 className="text-lg font-medium text-gray-800">{request.user.name}</h4>
                        <p className="text-sm text-gray-500">{request.user.email}</p>
                        <div className="flex flex-wrap items-center gap-2 mt-3">
                          <span className={`text-xs px-2 py-1 rounded-full ${getRoleBadgeColor(request.user.role)}`}>
                            Current Role: {request.user.role}
                          </span>
                          <span className="text-xs px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full">
                            Requesting: {request.requestedRole || 'student'}
                          </span>
                          <span className={`text-xs px-2 py-1 rounded-full ${getStatusBadgeColor(request.status)}`}>
                            Status: {request.status}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Group Info */}
                    <div className="mt-4 bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center space-x-2">
                        <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                        <span className="text-sm text-gray-600">
                          <span className="font-medium">Group:</span> {request.group.name}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 mt-2">
                        Requested: {new Date(request.requestedAt).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {/* Action Section - Only show for pending requests */}
                  {request.status === 'pending' && (
                    <div className="lg:w-72 space-y-3">
                      {/* Role Selection */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Approve as Role
                        </label>
                        <select
                          value={selectedRole[request._id] || request.requestedRole || 'student'}
                          onChange={(e) => handleRoleChange(request._id, e.target.value)}
                          className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                        >
                          <option value="student">Student</option>
                          <option value="teacher">Teacher</option>
                          <option value="cr">CR</option>
                        </select>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex space-x-2">
                        <button
                          onClick={() => confirmAction(request._id, 'approved')}
                          disabled={processingId === request._id}
                          className="flex-1 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:bg-green-400 flex items-center justify-center space-x-1"
                        >
                          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                          </svg>
                          <span>Approve</span>
                        </button>
                        <button
                          onClick={() => confirmAction(request._id, 'rejected')}
                          disabled={processingId === request._id}
                          className="flex-1 px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:bg-red-400 flex items-center justify-center space-x-1"
                        >
                          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                          <span>Reject</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Show status for non-pending requests */}
                  {request.status !== 'pending' && (
                    <div className="lg:w-48 flex items-center justify-center">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusBadgeColor(request.status)}`}>
                        {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && pendingAction && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-[60] flex items-center justify-center">
          <div className="relative p-5 border w-96 shadow-lg rounded-lg bg-white">
            <div className="text-center">
              <div className={`mx-auto flex items-center justify-center h-12 w-12 rounded-full mb-4 ${
                pendingAction.status === 'approved' ? 'bg-green-100' : 'bg-red-100'
              }`}>
                {pendingAction.status === 'approved' ? (
                  <svg className="h-6 w-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <svg className="h-6 w-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                )}
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {pendingAction.status === 'approved' ? 'Approve Request' : 'Reject Request'}
              </h3>
              <p className="text-sm text-gray-500 mb-2">
                Are you sure you want to {pendingAction.status} the request from{' '}
                <span className="font-medium text-gray-700">{pendingAction.userName}</span>?
              </p>
              <p className="text-sm text-gray-500 mb-2">
                for group: <span className="font-medium text-gray-700">{pendingAction.groupName}</span>
              </p>
              {pendingAction.status === 'approved' && (
                <p className="text-sm text-gray-500 mb-4">
                  They will be added as <span className="font-medium text-indigo-600">{pendingAction.roleToAssign}</span>
                </p>
              )}
              <div className="flex space-x-3">
                <button
                  onClick={handleConfirmedAction}
                  className={`flex-1 px-4 py-2 text-white rounded-lg transition-colors ${
                    pendingAction.status === 'approved' 
                      ? 'bg-green-600 hover:bg-green-700' 
                      : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  Yes, {pendingAction.status === 'approved' ? 'Approve' : 'Reject'}
                </button>
                <button
                  onClick={() => {
                    setShowConfirmModal(false);
                    setPendingAction(null);
                  }}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  No, Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default RequestsApproval;